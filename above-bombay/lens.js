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
    now: { value: null }, // reference view re-captured under the current light
    skyFill: { value: null }, // the photograph's sky alone, premultiplied, mipmapped
    k: { value: new T.Vector4() }, // weight, mirror, relight, -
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
    cover: { value: 0 },
    pA: A.photo, rA: A.ref, dA: A.refDepth, vA: A.vp, nA: A.nf, kA: A.k, wA: A.now, sA: A.skyFill,
    pB: B.photo, rB: B.ref, dB: B.refDepth, vB: B.vp, nB: B.nf, kB: B.k, wB: B.now, sB: B.skyFill,
  };
  const fx = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
 varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
 uniform sampler2D rgb,depth;uniform vec2 size;uniform float near,far,inside,power,time,relight,wet,cover;
 uniform mat4 world;uniform vec4 proj;
 uniform sampler2D pA,rA,dA,wA,sA,pB,rB,dB,wB,sB;uniform mat4 vA,vB;uniform vec2 nA,nB;uniform vec4 kA,kB;
 varying vec2 coord;
 float zAt(vec2 p){float z=texture2D(depth,p).x;return near/(1.-z+near/far*z);}
 vec3 toLin(vec3 c){return pow(max(c,0.),vec3(2.2));}
 vec3 toSrgb(vec3 c){return pow(max(c,0.),vec3(1./2.2));}
 // One photograph re-projected onto the scene. Returns its colour (display
 // space) premultiplied by how well it suits this pixel, in .a that suitability,
 // and in frame how far inside the picture the pixel falls. The depth test only
 // chooses between photographs; it never lets the 3D render through.
 vec4 plate(sampler2D photo,sampler2D ref,sampler2D refDepth,sampler2D now,sampler2D skyFill,mat4 vp,vec2 nf,vec4 k,vec3 P,bool sky,out float frame,out float saw){
  frame=0.;saw=0.;
  vec4 c=vp*vec4(P,1.);
  if(c.w<=nf.x)return vec4(0.);
  vec2 uv=c.xy/c.w*.5+.5;
  vec2 e=min(uv,1.-uv);
  // Beyond its edge a photograph continues as a soft mirror image.
  frame=smoothstep(-.15,0.,e.x)*smoothstep(-.15,0.,e.y);
  if(frame<=0.)return vec4(0.);
  float zs=texture2D(refDepth,clamp(uv,0.,1.)).x;
  float d=nf.x/(1.-zs+nf.x/nf.y*zs);
  float seen=1.-smoothstep(.08,.3,abs(c.w-d)/max(d,1.));
  // Living water: a slow, small refraction of the photographed sea surface.
  if(P.y<.9&&P.z>66.){
   float q=clamp(c.w/900.,0.,1.);
   vec2 w=vec2(sin(P.x*.071+time*1.07)+sin(P.z*.113-time*.83+P.x*.03),
               cos(P.z*.067+time*.91)+sin(P.x*.051-P.z*.029-time*1.31));
   uv+=w*mix(.0009,.00035,q)*vec2(.6,1.);
  }
  uv=1.-abs(1.-abs(uv));
  vec2 tuv=k.y>.5?vec2(1.-uv.x,uv.y):uv;
  vec3 ph=texture2D(photo,tuv).rgb;
  // Open sky where this photograph shows a building: fill from its own sky.
  if(sky&&seen<1.){
   vec4 f=vec4(0.);
   for(int l=2;l<9;l++){f=textureLod(skyFill,tuv,float(l));if(f.a>.08)break;}
   if(f.a>.0001)ph=mix(f.rgb/f.a,ph,seen);
   seen=1.;
  }
  if(k.z>0.){
   // Relight: how the light changed at this spot of the plate's own view.
   vec3 r0=textureLod(ref,uv,2.5).rgb,r1=textureLod(now,uv,2.5).rgb;
   vec3 ratio=(r1+.012)/(r0+.012);
   ratio=ratio/(1.+max(0.,max(ratio.r,max(ratio.g,ratio.b))-1.)*.55);
   ph=toSrgb(toLin(ph)*mix(vec3(1.),ratio,k.z));
  }
  float s=k.x*frame*mix(.04,1.,seen);
  frame*=k.x;
  saw=frame*seen;
  return vec4(ph*s,s);
 }
 void main(){
 vec2 p=coord;vec3 raw=texture2D(rgb,p).rgb;vec3 c=raw;
 float z=zAt(p);float rand=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 if(cover<.999){
 vec2 h=.58/size;
 vec3 avg=.25*(texture2D(rgb,p+h).rgb+texture2D(rgb,p-h).rgb+texture2D(rgb,p+vec2(h.x,-h.y)).rgb+texture2D(rgb,p-vec2(h.x,-h.y)).rgb);
 c=mix(c,avg,.41*smoothstep(.03,.24,length(avg-c)));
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
 }
 // Photographic grade shared with the plates: warm afternoon white balance,
 // filmic shoulder, slightly deeper blacks and restrained saturation.
 c*=mix(vec3(1.12,1.07,1.0),vec3(1.07,1.04,1.0),inside);
 c=max(c-.008,vec3(0.));
 c=c*(1.23+c*.41)/(1.+c*(.81+c*.37));
 c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.93);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 if(cover>0.){
  vec2 ndc=p*2.-1.;
  vec3 V=vec3((ndc.x+proj.z)/proj.x*z,(ndc.y+proj.w)/proj.y*z,-z);
  vec3 P=(world*vec4(V,1.)).xyz;
  float fa=0.,fb=0.,sa=0.,sb=0.;
  vec4 acc=vec4(0.);
  bool sky=z>far*.97;
  if(kA.x>0.)acc+=plate(pA,rA,dA,wA,sA,vA,nA,kA,P,sky,fa,sa);
  if(kB.x>0.)acc+=plate(pB,rB,dB,wB,sB,vB,nB,kB,P,sky,fb,sb);
  float a=cover*smoothstep(0.,.03,fa+fb);
  if(acc.a>0.)gl_FragColor.rgb=mix(gl_FragColor.rgb,acc.rgb/acc.a,a);
 }
 gl_FragColor.rgb+=(rand-.5)*.009;
 }`,
  });
  scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), fx));
  renderer.info.autoReset = false;
  // Build, once per photograph, its sky alone (buildings masked out by the
  // reference depth). Its mip chain then fills any gap with nearby sky colour.
  const skyScene = new T.Scene(),
    skyMat = new T.ShaderMaterial({
      uniforms: { photo: { value: null }, refDepth: { value: null } },
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:
        'uniform sampler2D photo,refDepth;varying vec2 v;void main(){float m=step(.99999,texture2D(refDepth,v).x);gl_FragColor=vec4(texture2D(photo,v).rgb*m,m);}',
    });
  skyScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), skyMat));
  const makeSky = (pl) => {
    pl.skyRT = new T.WebGLRenderTarget(256, Math.max(64, Math.round(256 / pl.aspect)), {
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    });
    skyMat.uniforms.photo.value = pl.tex;
    skyMat.uniforms.refDepth.value = pl.rt.depthTexture;
    renderer.setRenderTarget(pl.skyRT);
    renderer.render(skyScene, cam);
    renderer.setRenderTarget(null);
    pl.skyTex = pl.tex;
  };
  const fill = (s, pl) => {
    if (!pl || !pl.tex) {
      s.k.value.set(0, 0, 0, 0);
      s.photo.value = s.ref.value = s.refDepth.value = s.now.value = s.skyFill.value = null;
      return;
    }
    s.k.value.set(pl.weight, pl.mirror ? 1 : 0, pl.relight || 0, 0);
    if (pl.skyTex !== pl.tex) makeSky(pl);
    s.skyFill.value = pl.skyRT.texture;
    s.photo.value = pl.tex;
    s.ref.value = pl.rt.texture;
    s.refDepth.value = pl.rt.depthTexture;
    s.now.value = pl.relight ? pl.rtNow.texture : pl.rt.texture;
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
    uniforms.cover.value = env.cover || 0;
    fill(A, shots[0]);
    fill(B, shots[1]);
    renderer.setRenderTarget(target);
    renderer.render(world, eye);
    renderer.setRenderTarget(null);
    renderer.render(scene, cam);
  };
  return render;
}
