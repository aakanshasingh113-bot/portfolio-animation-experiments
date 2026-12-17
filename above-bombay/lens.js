import * as T from 'three';
// Render linear light into HDR when available. Reconstruct eye-space distance from
// depth and estimate occlusion on two scales around the local tangent plane.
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
  const uniforms = {
    rgb: { value: target.texture },
    depth: { value: target.depthTexture },
    size: { value: size },
    near: { value: 0 },
    inside: { value: 0 },
    power: { value: 1 },
  };
  const fx = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
 varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
 uniform sampler2D rgb,depth;uniform vec2 size;uniform float near,inside,power;varying vec2 coord;
 float zAt(vec2 p){float z=texture2D(depth,p).x;return near/(1.-z+near/5400.*z);}
 void main(){
 vec2 p=coord;vec3 c=texture2D(rgb,p).rgb;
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
 c*=mix(vec3(1.105,1.095,1.065),vec3(1.02,1.07,1.12),inside);
 // Gentle highlight shoulder and restrained colour response.
 c=max(c-.006,vec3(0.));
 c=c*(1.23+c*.41)/(1.+c*(.81+c*.37));
 c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.91);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(rand-.5)*.011;
 }`,
  });
  scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), fx));
  renderer.info.autoReset = false;
  return (world, eye, amount, quality) => {
    renderer.info.reset();
    renderer.getDrawingBufferSize(size);
    if (size.x !== target.width || size.y !== target.height)
      target.setSize(size.x, size.y);
    uniforms.near.value = eye.near;
    uniforms.inside.value = amount;
    uniforms.power.value = quality < 0.65 ? 0.66 : 1;
    renderer.setRenderTarget(target);
    renderer.render(world, eye);
    renderer.setRenderTarget(null);
    renderer.render(scene, cam);
  };
}
