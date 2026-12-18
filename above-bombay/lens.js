import * as T from 'three';
// Render linear light into HDR when available. Reconstruct eye-space distance from
// depth and estimate occlusion on two scales around the local tangent plane.
// Then composite up to two photographic plates by projective re-mapping (plates.js).
export function lens(renderer) {
  const hdr = renderer.extensions.has('EXT_color_buffer_float');
  const target = new T.WebGLRenderTarget(1, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(1, 1),
    samples: 0,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const size = new T.Vector2(),
    scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const slot = () => ({
    photo: { value: null },
    ref: { value: null },
    refDepth: { value: null },
    vp: { value: new T.Matrix4() },
    nf: { value: new T.Vector2(0.05, 5400) },
    k: { value: new T.Vector4() }, // weight, trust, sky weight, mirror
  });
  const A = slot(),
    B = slot();
  const uniforms = {
    rgb: { value: target.texture },
    depth: { value: target.depthTexture },
    size: { value: size },
    near: { value: 0 },
    far: { value: 5400 },
    inside: { value: 0 },
    power: { value: 1 },
    world: { value: new T.Matrix4() },
    proj: { value: new T.Vector4() },
    time: { value: 0 },
    relight: { value: 0 },
    wet: { value: 0 },
    lodNow: { value: 3 },
    pA: A.photo, rA: A.ref, dA: A.refDepth, vA: A.vp, nA: A.nf, kA: A.k,
    pB: B.photo, rB: B.ref, dB: B.refDepth, vB: B.vp, nB: B.nf, kB: B.k,
  };
  const fx = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
 varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
 uniform sampler2D rgb,depth;uniform vec2 size;uniform float near,far,inside,power,time,relight,wet,lodNow;
 uniform mat4 world;uniform vec4 proj;
 uniform sampler2D pA,rA,dA,pB,rB,dB;uniform mat4 vA,vB;uniform vec2 nA,nB;uniform vec4 kA,kB;
 varying vec2 coord;
 float zAt(vec2 p){float z=texture2D(depth,p).x;return near/(1.-z+near/far*z);}
 vec3 toLin(vec3 c){return pow(max(c,0.),vec3(2.2));}
 vec3 toSrgb(vec3 c){return pow(max(c,0.),vec3(1./2.2));}
 // One plate: returns colour in display space, alpha = coverage.
 float plate(sampler2D photo,sampler2D ref,sampler2D refDepth,mat4 vp,vec2 nf,vec4 k,vec3 P,vec3 nowB,bool sky,inout vec3 col){
  float trust=k.y;
  vec4 c=vp*vec4(P,1.);
  if(c.w<=nf.x)return 0.;
  vec2 uv=c.xy/c.w*.5+.5;
  vec2 e=min(uv,1.-uv);
  float m=mix(sky?.22:.07,.0004,trust);
  float edge=smoothstep(0.,m,e.x)*smoothstep(0.,m,e.y);
  // Where a photograph ends inside the view (landscape rooms on a portrait
  // screen, the portrait set on a tablet) let its edge run on a little and
  // dissolve into the live scene instead of stopping on a hard line.
  float runOn=smoothstep(-.06,0.,e.x)*smoothstep(-.06,0.,e.y);
  edge=mix(edge,runOn,k.w<1.5?1.:trust);
  float wt=sky?k.z:k.x;
  if(edge<=0.||wt<=0.)return 0.;
  float seen=1.;
  if(sky){
   vec2 ts=1./vec2(textureSize(refDepth,0));
   // Only where the plate camera also saw open sky (dilated, so a photographed
   // silhouette that differs from the model never leaks into the sky).
   seen=smoothstep(.97,1.,trust);
   if(seen<1.){
    float zmin=1.;
    for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++)zmin=min(zmin,texture2D(refDepth,uv+vec2(i,j)*ts*7.).x);
    seen=max(seen,step(.99999,zmin));
   }
  }else{
  // Did the plate camera see this surface? Best match over a 3x3 neighbourhood
  // of the low-resolution reference depth, so silhouettes do not tear. Close to
  // the plate pose the test relaxes (trust), so the untouched photograph shows.
  vec2 ts=1./vec2(textureSize(refDepth,0));
  float err=1e9,ds=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
   float zs=texture2D(refDepth,uv+vec2(i,j)*ts).x;
   float d=nf.x/(1.-zs+nf.x/nf.y*zs);
   float e=abs(c.w-d);
   if(e<err){err=e;ds=d;}
  }
  float tol=(.035+.3*trust+(k.w>1.5?.3:0.))*ds+.06;
  seen=max(1.-smoothstep(tol,tol*2.5,err),smoothstep(.6,1.,trust));
  if(seen<=0.)return 0.;
  }
  // Living water: a slow, small refraction of the photographed sea surface.
  if(P.y<.9&&P.z>66.){
   float k=clamp(c.w/900.,0.,1.);
   vec2 w=vec2(sin(P.x*.071+time*1.07)+sin(P.z*.113-time*.83+P.x*.03),
               cos(P.z*.067+time*.91)+sin(P.x*.051-P.z*.029-time*1.31));
   uv+=w*mix(.0009,.00035,k)*vec2(.6,1.);
  }
  // Beyond the frame, continue the photograph as a mirror image (soft run-on).
  uv=1.-abs(1.-abs(uv));
  vec3 ph=toLin(texture2D(photo,(k.w>.5&&k.w<1.5)?vec2(1.-uv.x,uv.y):uv).rgb);
  vec3 rb=textureLod(ref,uv,3.5).rgb;
  vec3 ratio=(nowB+.012)/(rb+.012);
  // Skies take the change in brightness, but only part of the rendered tint.
  if(sky)ratio=mix(vec3(dot(ratio,vec3(.2126,.7152,.0722))),ratio,.45);
  ratio=ratio/(1.+max(0.,max(ratio.r,max(ratio.g,ratio.b))-1.)*.55);
  ph*=mix(vec3(1.),ratio,relight);
  float a=edge*seen*wt;
  col=mix(col,toSrgb(ph),a);
  return a;
 }
 void main(){
 vec2 p=coord;vec3 raw=texture2D(rgb,p).rgb;vec3 c=raw;
 vec2 h=.58/size;
 vec3 avg=.25*(texture2D(rgb,p+h).rgb+texture2D(rgb,p-h).rgb+texture2D(rgb,p+vec2(h.x,-h.y)).rgb+texture2D(rgb,p-vec2(h.x,-h.y)).rgb);
 c=mix(c,avg,.41*smoothstep(.03,.24,length(avg-c)));
 float z=zAt(p);float rand=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float ao=0.;
 if(z<1700.){
 float radius=clamp(mix(28.,.45,inside)*size.y/z,4.,52.);
 vec2 axis=vec2(cos(rand*3.14),sin(rand*3.14));
 for(int i=0;i<8;i++){
 float r=1.5+pow(float(i)/8.,2.)*radius;vec2 xy=r*axis/size;float metric=r*z/size.y;
 vec2 d=(z-vec2(zAt(p+xy),zAt(p-xy)))/metric;
 vec2 a=d*inversesqrt(1.+d*d)*(1.-smoothstep(vec2(3.),vec2(14.),abs(d)));
 ao+=max(0.,a.x+a.y-.08);
 axis=mat2(-.7374,.67549,-.67549,-.7374)*axis;
 }
 }
 c*=exp(-ao*.123*power);
 // Photographic grade shared with the plates: warm afternoon white balance,
 // filmic shoulder, slightly deeper blacks and restrained saturation.
 c*=mix(vec3(1.12,1.07,1.0),vec3(1.07,1.04,1.0),inside);
 c=max(c-.008,vec3(0.));
 c=c*(1.23+c*.41)/(1.+c*(.81+c*.37));
 c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.93);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 if(kA.x+kA.z+kB.x+kB.z>0.){
  vec2 ndc=p*2.-1.;
  vec3 V=vec3((ndc.x+proj.z)/proj.x*z,(ndc.y+proj.w)/proj.y*z,-z);
  vec3 P=(world*vec4(V,1.)).xyz;
  vec3 nowB=textureLod(rgb,p,lodNow).rgb;
  bool sky=z>far*.97;
  vec3 col=gl_FragColor.rgb;
  if(kA.x+kA.z>0.)plate(pA,rA,dA,vA,nA,kA,P,nowB,sky,col);
  if(kB.x+kB.z>0.)plate(pB,rB,dB,vB,nB,kB,P,nowB,sky,col);
  gl_FragColor.rgb=col;
 }
 gl_FragColor.rgb+=(rand-.5)*.009;
 }`,
  });
  scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), fx));
  renderer.info.autoReset = false;
  const fill = (s, pl) => {
    if (pl) s.k.value.set(pl.weight, pl.trust, pl.sky, pl.mirror ? 1 : pl.flight && pl.p < 7 ? 2 : 0);
    else s.k.value.set(0, 0, 0, 0);
    if (!pl) {
      s.photo.value = s.ref.value = s.refDepth.value = null;
      return;
    }
    s.photo.value = pl.tex;
    s.ref.value = pl.rt.texture;
    s.refDepth.value = pl.rt.depthTexture;
    s.vp.value.copy(pl.vp);
    s.nf.value.set(pl.near, pl.far);
  };
  const render = (world, eye, amount, quality, shots = [], env = {}) => {
    renderer.info.reset();
    renderer.getDrawingBufferSize(size);
    if (size.x !== target.width || size.y !== target.height)
      target.setSize(size.x, size.y);
    uniforms.near.value = eye.near;
    uniforms.far.value = eye.far;
    uniforms.inside.value = amount;
    uniforms.power.value = quality < 0.65 ? 0.66 : 1;
    uniforms.world.value.copy(eye.matrixWorld);
    const m = eye.projectionMatrix.elements;
    // x' = P00 x + P20 z ; for view z = -d, ndc.x = (P00 x - P20 d)/d
    uniforms.proj.value.set(m[0], m[5], m[8], m[9]);
    uniforms.time.value = env.time || 0;
    uniforms.relight.value = env.relight || 0;
    uniforms.wet.value = env.wet || 0;
    uniforms.lodNow.value = Math.max(0, Math.log2(size.x / 384)) + 3.5;
    fill(A, shots.length > 1 ? shots[0] : null);
    fill(B, shots.length ? shots[shots.length - 1] : null);
    renderer.setRenderTarget(target);
    renderer.render(world, eye);
    renderer.setRenderTarget(null);
    renderer.render(scene, cam);
  };
  return render;
}
