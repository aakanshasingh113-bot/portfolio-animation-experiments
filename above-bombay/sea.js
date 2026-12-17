import { maps, applySurfaces } from './assets.js';
// Analytic horizon: intersect each eye ray with an infinite sea, in site coordinates.
// The noise atlas stores independent wave slopes, cloud density and a sparkle mask.
export function sea(T, scene) {
  let seed = 29;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const data = Uint8Array.from({ length: 256 * 256 * 4 }, () =>
    Math.floor(rand() * 256),
  );
  const atlas = new T.DataTexture(data, 256, 256);
  atlas.wrapS = atlas.wrapT = T.RepeatWrapping;
  atlas.magFilter = T.LinearFilter;
  atlas.minFilter = T.LinearMipMapLinearFilter;
  atlas.generateMipmaps = true;
  atlas.needsUpdate = true;
  const U = {
    land: { value: maps.sky },
    t: { value: 0 },
    night: { value: 0 },
    rain: { value: 0 },
    gold: { value: 0 },
    sun: { value: new T.Vector3() },
    haze: { value: new T.Color() },
    atlas: { value: atlas },
    eye: { value: new T.Matrix4() },
  };
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: U,
      depthWrite: false,
      vertexShader: `
    uniform mat4 eye;
    varying vec3 ray;
    void main(){
      gl_Position=vec4(position.xy,1.,1.);
      vec3 d=vec3((position.x+projectionMatrix[2].x)/projectionMatrix[0].x,(position.y+projectionMatrix[2].y)/projectionMatrix[1].y,-1.);
      ray=mat3(eye)*d;
    }`,
      fragmentShader: `
    uniform float t,night,rain,gold;
    uniform vec3 sun,haze;
    uniform sampler2D atlas,land;
    varying vec3 ray;
    float shape(vec2 p){
      vec2 i=floor(p),f=fract(p);
      return texture2D(atlas,(i+f*f*(3.-2.*f)+.5)/256.).b-.5;
    }
    vec3 skyAt(vec3 d){
      float h=max(.0,d.y);
      float halo=max(.0,dot(sun,d));
      float sunlit=(1.-rain)*(1.-night)*smoothstep(.0,.06,h);
      vec3 top=mix(vec3(.135,.355,.59),vec3(.093,.168,.31),gold);
      top=mix(top,vec3(.125,.166,.19),rain);
      top=mix(top,vec3(.002,.005,.023),night);
      vec3 base=mix(haze,top,1.-exp(-h*mix(8.5,7.,rain)));
      vec3 warm=mix(vec3(1.,.91,.72),vec3(1.,.54,.23),gold);
      base+=warm*(pow(halo,9.)*.49+pow(halo,240.)*.84)*sunlit;
      base+=sunlit*vec3(3.,2.,1.1)*(1.-smoothstep(.006,.0085,length(d-sun)));
      vec2 p=d.xz*vec2(2.4,3.6)/(h+.06);
      p.x+=t*.012;
      mat2 R=mat2(1.72,1.21,-1.21,1.72);
      float n=shape(p);
      n+=.56*shape(R*p+5.);
      p=R*R*p;
      n+=.33*shape(p+t*.015)+.18*shape(R*p)+.11*shape(R*R*p)+.07*shape(R*R*R*p);
      float clouds=smoothstep(.02-rain*.64,.58-rain*.26,n)*smoothstep(.007,.15,h);
      vec3 cloud=mix(mix(vec3(.98,.90,.82),vec3(1.,.56,.31),gold),vec3(.036,.046,.088),night);
      cloud=mix(cloud,vec3(.325,.352,.372)*(1.-.88*night),rain);
      cloud*=1.-(.26+.52*rain)*smoothstep(.15-rain*.39,.78,n);
      base=mix(base,cloud,clouds*.83);
      vec2 s=d.xz/(.1+h)*140.;
      float star=step(.998,texture2D(atlas,(floor(s)+.5)/256.,-10.).r)*(1.-smoothstep(.04,.19,length(fract(s)-.5)));
      return base+star*night*(1.-rain)*smoothstep(.1,.4,h)*.5;
    }
    vec2 slope(vec2 p){
      return texture2D(atlas,p/256.).rg-.5;
    }
    vec3 water(vec3 d){
      float dist=-cameraPosition.y/min(d.y,-.0001);
      vec2 p=cameraPosition.xz+d.xz*dist;
      vec2 q=p*vec2(.84,2.76);
      vec2 wind=vec2(.42,-.68)*t*(1.+rain*.55);
      vec2 sw=slope(p*.065+wind*.17);
      vec2 waves=slope(q*.27+sw+wind*.46)+slope(q*.68-sw-wind*.84)*.77;
      waves+=slope(q*1.78+wind*1.4+sw)*.71+slope(q*4.4-wind*2.5)*.76;
      waves+=sw*.17;
      vec3 N=normalize(vec3(waves.x*.082,1.,waves.y*.142)*(1.+vec3(.8,0.,.8)*rain));
      float h=clamp(dot(-d,N),.0,1.);
      float f=.042+.958*pow(1.-h,4.);
      vec3 bottom=mix(vec3(.016,.065,.083),vec3(.022,.068,.078),rain);
      bottom*=1.-.42*gold;
      bottom*=1.-.965*night;
      bottom*=.93+.18*sw.x+.26*waves.y;
      float a=max(.0,reflect(d,N).y);
      vec3 refl=mix(haze,mix(vec3(.21,.42,.67),vec3(.004,.011,.03),night),smoothstep(.0,.82,a));
      vec3 seaColor=mix(bottom,refl,.83*f);
      float glint=clamp(dot(reflect(d,N),sun),0.,1.);
      vec3 light=mix(vec3(1.,.89,.65),vec3(1.,.48,.15),gold);
      seaColor+=light*(1.-rain)*(1.-night)*(.24*pow(glint,33.)+1.2*pow(glint,255.)+4.*pow(glint,1500.));
      // Same plan curve as the promenade mesh. Approximate its normal distance.
      float x=clamp(p.x,-1300.,1800.),r=x+430.;
      float shore=x< -430.?-92.+.00145*r*r+.0000000028*r*r*r*r:x<0.?65.-157.*(x/430.)*(x/430.)*(3.+2.*x/430.):65.+min(480.,x*x*.0011);
      float ds=x< -430.?.0029*r+.0000000112*r*r*r:x<0.?-942.*x*(1.+x/430.)/(430.*430.):x<660.?.0022*x:0.;
      float b=max(0.,(p.y-shore)*inversesqrt(1.+ds*ds));
      float edge=b+waves.y*3.1+sw.x*6.+sin(t*1.4+p.x*.17)*1.6;
      float foam=(1.-smoothstep(6.,14.+rain*5.,edge))*(.38+.35*waves.y);
      seaColor=mix(seaColor,vec3(.7,.79,.75)*(1.-night*.95),clamp(foam,.0,.8));
      seaColor+=vec3(.75,.32,.09)*night*exp(-b*.028)*pow(max(.0,.5+.47*sin(p.x*.227+.8*waves.x)),9.)*.39;
      float fog=dist*mix(.00061,.002,rain);
      return mix(seaColor,haze,1.-exp(-fog*fog));
    }
    void main(){
      vec3 d=normalize(ray);
      vec3 color;
      if(d.y<0.)color=water(d);
      else color=skyAt(d);
      // Project a far city plate on a cylinder outside the real 3D foreground.
      vec2 eye=cameraPosition.xz; vec2 dir=normalize(d.xz);
      float a=dot(eye,dir);
      float tFar=sqrt(max(0.,2350.*2350.-dot(eye,eye)+a*a))-a;
      vec2 farPos=eye+dir*tFar;
      float u=atan(farPos.x,-farPos.y);
      float v=(cameraPosition.y+d.y*tFar/length(d.xz)-85.)/1900.+.51;
      vec3 farTown=texture2D(land,vec2(.39+u*.55,clamp(v,.01,.99))).rgb;
      float inland=1.-smoothstep(1.42,1.89,abs(u));
      float cover=inland*smoothstep(.24,.4,v)*(1.-smoothstep(.78,.99,v));
      farTown=mix(farTown,haze,.22+.5*rain+.19*gold);
      farTown*=vec3(1.+gold*.18,1.-.14*gold,1.-.32*gold);
      color=mix(color,farTown,cover*(1.-night)*(.96-.29*rain));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = 500;
  sky.onBeforeRender = (renderer, sc, camera) =>
    U.eye.value.copy(camera.matrixWorld);
  scene.add(sky);

  // Camera-relative rain is masked in world coordinates around the building.
  const vertices = [];
  for (let i = 0; i < 6800; i++) {
    const x = rand() * 57 - 28.5,
      z = rand() * 57 - 28.5,
      y = rand() * 35;
    vertices.push(x, y, z, x, y, z);
  }
  const drops = new T.BufferGeometry();
  drops.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  const streaks = new T.LineSegments(
    drops,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: U,
      vertexShader: `
    uniform float t,rain,night;
    varying float opacity;
    void main(){
      vec3 span=vec3(57.,35.,57.);
      vec3 v=vec3(2.9,-13.-position.y*.12,-1.9);
      vec3 p=mod(position+t*v-cameraPosition+span*.5,span)-span*.5+cameraPosition;
      opacity=rain*(1.-.65*night)*.235*(1.-smoothstep(10.,28.,distance(p,cameraPosition)));
      if ((abs(p.x)<16.8 && abs(p.z)<13.35) || p.y<0.) opacity=0.;
      gl_Position=projectionMatrix*viewMatrix*vec4(p+v*.022*mod(float(gl_VertexID),2.),1.);
    }`,
      fragmentShader: `varying float opacity;
    void main(){gl_FragColor=vec4(.87,.91,1.,opacity);}`,
    }),
  );
  streaks.frustumCulled = false;
  scene.add(streaks);
  // Small launches, moving on parallel lanes. Slow turn at each end of a lane.
  const hullMaterial = new T.MeshLambertMaterial({
    color: 0x304047,
    side: T.DoubleSide,
  });
  const deckMaterial = new T.MeshLambertMaterial({ color: 0xf8f0e1 });
  const wakeCanvas = document.createElement('canvas');
  wakeCanvas.width = 256;
  wakeCanvas.height = 128;
  const ctx = wakeCanvas.getContext('2d');
  for (let i = 0; i < 6200; i++) {
    const k = rand(),
      x = k * 256,
      s = rand() > 0.5 ? 1 : -1;
    const y =
      64 + s * (6 + k * (43 + rand() * 12)) * (rand() > 0.89 ? rand() : 1);
    ctx.fillStyle = 'rgba(246,248,240,' + 0.24 * (1 - k) + ')';
    ctx.fillRect(x, y, rand() * 9 + 2, rand() * 2 + 0.6);
  }
  const wakeMaterial = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(wakeCanvas),
    transparent: true,
    depthWrite: false,
    opacity: 0.66,
  });
  const boats = [];
  const add = (g, geo, mat, x, y, z) => {
    const mesh = new T.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };
  const cabin = new T.BoxGeometry(4, 1.2, 2.1),
    roof = new T.BoxGeometry(4.75, 0.19, 2.48);
  const hull = new T.SphereGeometry(
    1,
    12,
    6,
    0,
    Math.PI * 2,
    Math.PI * 0.5,
    Math.PI * 0.5,
  );
  const deck = new T.SphereGeometry(1, 12, 4),
    wake = new T.PlaneGeometry(46, 21);
  const signal = new T.MeshBasicMaterial({ color: 0xffdb97 });
  for (let i = 0; i < 7; i++) {
    const g = new T.Group();
    add(g, hull, hullMaterial, 0.4, 0.86, 0).scale.set(5.6, 1.86, 1.59);
    add(g, deck, deckMaterial, 0.4, 0.86, 0).scale.set(5.59, 0.35, 1.59);
    add(g, cabin, hullMaterial, -0.6, 1.57, 0);
    add(g, roof, deckMaterial, -0.6, 2.2, 0);
    add(g, cabin, deckMaterial, -0.51, 2.94, 0).scale.set(0.044, 1.25, 0.08);
    add(g, cabin, signal, -0.51, 3.68, 0).scale.set(0.078, 0.22, 0.15);
    const trail = add(g, wake, wakeMaterial, -27, 0.05, 0);
    trail.rotation.x = -Math.PI * 0.5;
    trail.rotation.z = Math.PI;
    g.scale.setScalar([1.75, 0.93, 0.76, 1.8, 0.96, 0.86, 1.42][i]);
    scene.add(g);
    boats.push(g);
  }
  // Four gulls circling below the approach, in a single dynamic mesh.
  const wings = new T.BufferGeometry();
  const flock = new T.Float32BufferAttribute(
    new Float32Array(4 * 2 * 3 * 6 * 3),
    3,
  );
  wings.setAttribute('position', flock);
  const gulls = new T.Mesh(
    wings,
    new T.MeshBasicMaterial({ color: 0x394049, side: T.DoubleSide }),
  );
  gulls.frustumCulled = false;
  scene.add(gulls);
  function fly(t) {
    let index = 0;
    for (let i = 0; i < 4; i++) {
      const a = t * 0.038 + i * 0.07;
      const x = -210 + 220 * Math.sin(a),
        z = 235 + 82 * Math.cos(a) + Math.sin(i * 12.37) * 48;
      const y = 67 + 17 * Math.sin(a * 3.5 + i * 0.7);
      const ang = Math.atan2(-82 * Math.sin(a), 220 * Math.cos(a));
      let c = Math.cos(ang),
        s = Math.sin(ang);
      const flap =
        Math.sin(10 * t + i * 3) * Math.max(0, Math.sin(t * 0.66 + i)) * 0.43;
      function pt([u, v, w]) {
        flock.setXYZ(index++, x + c * u - s * w, y + v, z + s * u + c * w);
      }
      for (let side of [-1, 1]) {
        const pairs = [
          [
            [0.41, 0.02, 0],
            [-0.31, 0, 0],
          ],
          [
            [0.24, 0.17 + flap * 0.29, 0.3 * side],
            [-0.1, 0.13 + flap * 0.29, 0.3 * side],
          ],
          [
            [0.13, 0.19 + flap * 0.64, 0.62 * side],
            [-0.1, 0.12 + flap * 0.64, 0.62 * side],
          ],
          [
            [-0.19, 0.04 + flap, side],
            [-0.2, 0.04 + flap, side],
          ],
        ];
        for (let j = 0; j < 3; j++) {
          pt(pairs[j][0]);
          pt(pairs[j][1]);
          pt(pairs[j + 1][1]);
          pt(pairs[j][0]);
          pt(pairs[j + 1][1]);
          pt(pairs[j + 1][0]);
        }
      }
    }
    flock.needsUpdate = true;
  }
  return (seconds, camera, night, rain, sun, horizon, golden) => {
    gulls.visible = rain < 0.6 && night < 0.62;
    if (gulls.visible) fly(seconds);
    U.t.value = seconds;
    U.night.value = night;
    U.rain.value = rain;
    U.gold.value = golden;
    U.sun.value.copy(sun);
    U.haze.value.copy(horizon);
    streaks.visible = rain > 0.005;
    wakeMaterial.opacity = 0.62 * (1 - night * 0.88);
    boats.forEach((g, i) => {
      const a = i * 2.51 + 0.12 + seconds * (0.005 + i * 0.00081);
      g.position.set(
        -250 + 418 * Math.sin(a),
        Math.sin(seconds * 1.32 + i) * 0.1,
        195 + 157 * i + (i ? 55 : 12) * Math.cos(a),
      );
      g.rotation.y = Math.atan2((i ? 55 : 12) * Math.sin(a), 418 * Math.cos(a));
      g.rotation.z = Math.cos(seconds * 1.45 + i) * 0.017;
    });
  };
}
