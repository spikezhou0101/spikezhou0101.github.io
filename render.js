import {SEGMENTS} from './comets.js?v=323fd6f3589e';
import {ROCK_COUNT,scatter} from './impacts.js?v=ea1386554fb3';
import { HOBBIES, SUN, MOON, project, clamp, moonOffset, orbitShape } from './universe.js?v=8bb4d1a95590';
import {landmarks,floating,formulaCar} from './toys.js?v=e8811cc9523f';
import * as T from './assets/three.module.js?v=ce1fa418de16';

export const colors=['#78caff','#60efc6','#ff9764','#ffce89','#c49bff','#88e5ff','#ffa73f','#cdd5ed'];
const types=['terra','jade','ember','dune','iris','frost','sun','moon'];
const rad=Math.PI*2;
const tilt=[.3,-.36,.12,.32,-.35,-.255,0,0];

function craft() {
  const ship=new T.Group();
  const paint=(color,shininess=28)=>new T.MeshPhongMaterial({color,specular:0x9daaba,shininess,flatShading:true,side:T.DoubleSide});
  const white=paint(0xe7eef8), gray=paint(0x768797), base=paint(0x263448), black=paint(0x071827), copper=paint(0xff5907), glass=paint(0x1376ad,57);
  const lit=(color)=>new T.MeshBasicMaterial({color});
  const ice=lit(0xafffff), blue=lit(0x1cdcff), orange=lit(0xff7538);
  function part(geo,mat,x,y,z){
    const o=new T.Mesh(geo,mat);
    o.position.set(x,y,z); ship.add(o);return o;
  }
  function box(x,y,z,w,l,h,mat,rot=0){
    const o=part(new T.BoxGeometry(w,l,h),mat,x,y,z);o.rotation.z=rot;return o;
  }
  function pod(x,y,z,top,bottom,len,mat){
    return part(new T.CylinderGeometry(top,bottom,len,10),mat,x,y,z);
  }
  function panel(pts,z,thickness,mat){
    const shape=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)));
    return part(new T.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false}),mat,0,0,z);
  }
  // Cross-sections [longitudinal position, half-width, height] form the fuselage and canopy.
  function loft(layers,mat,z=0) {
    const geo=new T.BufferGeometry(),vertices=[],indices=[];
    const profile=[[-1,0],[-.68,.68],[0,1],[.68,.68],[1,0],[.52,-.45],[-.52,-.45]];
    layers.forEach(([y,w,h],i)=>{
      profile.forEach(([dx,dz],j)=>{
        vertices.push(dx*w,y,h*dz);
        const a=i*7+j,b=i*7+(j+1)%7;
        if(i>0)indices.push(a-7,b-7,b,b,a,a-7);
      });
    });
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();
    return part(geo,mat,0,0,z);
  }
  for(const d of [-1,1]){
    const wing=(pts,z,h,m)=>panel(pts.map(([x,y])=>[d*x,y]),z,h,m);
    wing([[6,24],[18,4],[43,-23],[43,-33],[20,-27],[6,-31]],-3,3,base);
    wing([[7,23],[20,2],[42,-23],[40,-29],[20,-25],[8,-26]],0,1.5,white);
    wing([[17,6],[20,1],[41,-23],[39,-25],[19,-5]],1.6,1,copper);
    wing([[22,-15],[37,-23],[25,-23]],1.6,1,gray);
    wing([[7,26],[21,-1],[15,-29],[6,-30]],1.5,3.4,gray);
    wing([[8,23],[17,1],[13,-26],[9,-20]],5,1.3,white);
    box(d*42,-26,1,2.2,16,2.5,gray);
    box(d*42,-20,2.6,2,5,1,d===1?blue:orange);
    const x=d*17;
    pod(x,-23,3,5,6.2,22,base);
    pod(x,-20,3,6,6.6,17,white);
    pod(x,-7,3,1.4,6,10,gray);
    pod(x,-27,3,6.8,6.8,3,copper);
    pod(x,-35,3,6.2,5,5,gray);
    pod(x,-39,3,5.4,6.1,4,black);
    pod(x,-41.2,3,5.6,5.5,2.2,blue);
    pod(x,-42.5,3,4.5,4.8,1.2,ice);
    box(x,-17,9,2.7,13,1,base);
    for(let j=0;j<4;j++)box(x,j*2.7-22,9.5,3.6,1.1,1,gray);
    const fin=box(d*11,-27,9,2,15,8,base,d*-.14);fin.rotation.y=d*.32;
    box(d*12,-28,13,1.8,11,1,copper,d*-.14);
  }
  loft([[-36,6,3],[-25,11,6],[0,12,8],[21,7.6,8],[49,.3,1]],white,2);
  loft([[1,6,.1],[5,6.4,4],[16,5.7,6],[26,3.8,3],[32,1,0]],black,8.3);
  loft([[6,5,1],[15,5,4.8],[23,3.4,2.7],[30,.5,0]],glass,9.5);
  box(0,-15,9,7,19,2,base);
  for(let j=0;j<5;j++) box(0,-22+3.2*j,10.4,5,1,1,gray);
  box(0,-2,10.1,5,2,1,orange);
  pod(0,-34,1,5,5.5,7,black);
  pod(0,-38,1,4.4,4.2,2,blue);
  function bubble(x,y,z,w,l,h,mat){
    const o=part(new T.SphereGeometry(1,22,16),mat,x,y,z);o.scale.set(w,l,h);return o;
  }
  bubble(0,4,4.1,13.9,42,10,white);
  bubble(0,31,4.1,10.5,14.6,7.4,copper);
  bubble(0,12,12,11.5,19,7,base);
  bubble(0,12.9,13.5,9.78,16.45,7.6,paint(0x0577b2,44));
  bubble(-4.5,17,20,1.35,5.35,.82,ice);
  bubble(4.4,2.5,18,1.4,1.9,.72,blue);
  for(const d of [-1,1]){
    const x=d*19.5;
    pod(x,-15,4,7.1,8.9,29,white);
    bubble(x,-.8,4,7.2,11.5,7.17,copper);
    pod(x,-21,4,8.3,8.6,5,copper);
    pod(x,-31,4,8.8,8.2,6,base);
    pod(x,-35,4,7.5,7.6,3,blue);
    box(x,-10,11.55,5.1,11,1,base);
    for(let i=0;i<3;i++)box(x,-13+i*3,12.3,4,.78,.8,ice);
    box(40*d,-24,3,3.6,14.3,4,copper);
  }
  // Spine, heat fins and recessed running lights read from the chase camera.
  const dorsal=box(0,-17,12.87,7.3,19,1.85,base);
  dorsal.rotation.x=.15;
  for(let i=0;i<5;i++){
    const hatch=box(0,-11.2-i*3.1,15.12-i*.48,5.5,.97,.85,i===4?blue:gray);
    hatch.rotation.x=.15;
  }
  for(const d of [-1,1]){
    const stripe=box(d*7.78,-19,11.21,1.92,22.1,1.05,copper,-d*.055);
    stripe.rotation.x=.16;
    const fin=box(d*23.5,-27.5,12,1.69,12,11.85,base,-d*.14);
    fin.rotation.y=d*.41;
    const trim=box(d*25.85,-27.5,17.5,2.05,12.7,1.5,copper,-d*.14);
    trim.rotation.y=d*.41;
    pod(d*17,-40.1,3,6.41,6.06,1.27,gray);
    box(d*41.3,-30,4.96,2.96,3.31,1.87,d<0?orange:blue);
  }
  return mergeParts(ship);
}

const vertex=`
varying vec3 vEye;
varying vec3 vN;
varying vec3 vP;
varying vec2 vUv;
void main(){
 vUv=uv;vP=position;
 vN=normalize(normalMatrix * normal);
 vec4 mv=modelViewMatrix*vec4(position,1.);
 vEye=-mv.xyz; gl_Position=projectionMatrix*mv;
}`;
const fragment=`
uniform sampler2D globe;
uniform vec3 lightDir;
uniform vec3 tint;
uniform float kind;
uniform float theme;
uniform float seconds;
uniform float dim;
uniform float spin;
varying vec3 vEye;
varying vec3 vN;
varying vec3 vP;
varying vec2 vUv;
float s(float threshold,float n){return smoothstep(threshold-.015,threshold+.015,n);}
float rock(vec3 p,vec3 center,float size) {
 float d=length(p-normalize(center))/size;
 return .09*s(.97,d)*(1.-s(1.13,d))-.22*(1.-s(.99,d))+.08*(1.-s(.64,d));
}
void main(){
 vec3 n=normalize(vN);
 vec3 viewDir=normalize(vEye);
 float nz=clamp(dot(n,viewDir),0.,1.);
 float edge=1.-nz;
 vec2 uv=vUv+vec2(spin,0.);
 vec3 grain=texture2D(globe,uv).rgb;
 vec3 p=normalize(vP);
 float t=spin*6.283;
 p.xz=mat2(cos(t),sin(t),-sin(t),cos(t))*p.xz;
 float a=sin(p.x*7.+p.y*4.+sin(p.z*6.))*cos(p.y*6.-p.z*5.+cos(p.x*4.));
 float b=sin(p.x*15.+sin(p.z*14.)+p.y*9.)*cos(p.y*17.+sin(p.x*9.));
 float value=a+.22*b+.2*sin(9.*p.z);
 float wave=p.y+.033*sin(p.x*6.+p.z*4.)+.017*sin(p.z*10.-p.x*9.)+.012*b;
 float rings=sin(wave*14.+.45*sin(wave*10.));
 vec3 c=tint;
 if(kind==6.){
   float bubbles=sin(11.*p.x+1.1*sin(9.*p.y+seconds*.4))*cos(9.*p.y+sin(9.*p.z));
   c=mix(vec3(1.,.54,.07),vec3(1.,.87,.198),smoothstep(.1,.79,nz));
   c=mix(c,vec3(1.,.956,.42),s(.40,bubbles+.13*a)*.65);
   c+=vec3(.17,.155,.25)*(1.-smoothstep(.028,.22,edge));
   c+=vec3(.17,.31,.34)*smoothstep(.6,.96,edge);
   c+=.094*(grain-.5);
   gl_FragColor=vec4(c*dim,1.);return;
 } else if(kind==0.){
   float land=value+.25*sin(p.z*6.-p.y*3.)+.03;
   c=mix(vec3(.04,.41,.96),vec3(.01,.74,.97),.43+wave*.32+.2*a);
   c=mix(c,vec3(.12,.91,.95),s(.061,land));
   c=mix(c,vec3(.98,.865,.483),s(.134,land));
   c=mix(c,vec3(.246,.825,.385),s(.216,land));
   c=mix(c,vec3(.605,.935,.272),s(.41,land));
   c=mix(c,vec3(.87,1.,.98),s(.886,abs(p.y)+.06*value));
 }else if(kind==1.){
   c=mix(vec3(.052,.58,.63),vec3(.16,.906,.723),s(.0,value));
   c=mix(c,vec3(.53,.98,.81),s(.54,value));
   c=mix(c,vec3(.035,.36,.51),1.-s(-.5,value));
   c=mix(c,vec3(.812,1.,.868),s(.90,value));
 }else if(kind==2. || kind==7.){
   if(kind==2.)c=mix(vec3(.98,.327,.174),vec3(1.,.596,.261),s(-.07,cos(wave*19.)+.52*value)*.51+.17*a);
   else c=vec3(.796,.827,.974)+.108*value;
   c+=rock(p,vec3(-.46,.37,.6),.31)+rock(p,vec3(.42,-.52,.9),.255)+rock(p,vec3(.6,-.11,1.),.112)+rock(p,vec3(.56,.53,.3),.186)+rock(p,vec3(-.2,.76,-.61),.226)+rock(p,vec3(-.74,-.53,-.58),.29)+rock(p,vec3(-.24,-.44,.58),.144)+rock(p,vec3(.81,.2,-.23),.16);
 }else if(kind==3.){
   c=mix(vec3(1.,.53,.16),vec3(1.,.74,.32),s(-.52,rings));
   c=mix(c,vec3(1.,.9,.57),s(.38,rings));
   c=mix(c,vec3(1.,.41,.21),s(.8,cos(wave*23.+.6))*s(.37,rings));
   c=mix(c,vec3(1.,.96,.68),s(.93,cos(wave*36.)));
 }else if(kind==4.){
   c=mix(vec3(.423,.17,.827),vec3(.788,.326,.959),s(-.7,rings));
   c=mix(c,vec3(.958,.51,.885),s(.34,rings));
   c=mix(c,vec3(1.,.79,.97),s(.968,cos(wave*22.+.9)));
 }else if(kind==5.){
   c=mix(vec3(.13,.49,.89),vec3(.28,.79,1.),s(-.35,value));
   c=mix(c,vec3(.64,.929,.99),s(.14,value));
   c=mix(c,vec3(.93,.98,1.),s(.51,abs(wave)+.18*value));
   float side=abs(p.y);
   if(side<.176){
     float longitude=atan(vP.x,vP.z);
     float mark=step(0.,sin(longitude*22.));
     c=mix(vec3(.98,.33,.17),vec3(.985,.987,1.),mark);
     if(side<.132)c=vec3(.144,.209,.354);
     if(side<.014 && mark>.5)c=vec3(1.,.83,.35);
     if(abs(side-.115)<.009)c=vec3(.83,.91,1.);
   }
 }
 if(kind==7. && theme>=0.){
   if(theme<.5){
     float flag=mod(floor(uv.x*12.)+floor(uv.y*7.),2.);
     c=mix(vec3(.08,.126,.26),vec3(1.,.97,.887),flag);
     if(abs(p.y)>.65)c=vec3(1.,.406,.133);
   }else if(theme<1.5){
     vec3 q=abs(p);
     float nearest=max(q.x+1.618*q.y,max(q.y+1.618*q.z,q.z+1.618*q.x));
     c=mix(vec3(.98,.99,1.),vec3(.09,.145,.253),s(1.78,nearest));
   }else if(theme<2.5){
     c=mix(vec3(.204,.59,1.),vec3(.89,.999,1.),s(-.03,wave+.21*value));
   }else{
     c=mix(vec3(.999,.921,.776),vec3(.13,.137,.219),s(.13,sin(p.y*8.+value)*.49+value*.39));
     if(length(p-vec3(.36,.55,.731))<.18)c=vec3(.982,.241,.17);
   }
 }
 c+=.045*(grain-.46);
 vec3 L=normalize(lightDir*.63+vec3(-.39,.61,.18)+viewDir*.735);
 float d=dot(n,L),day=smoothstep(-.17,.125,d);
 vec3 shade=mix(vec3(.42,.43,.68),vec3(.85,.87,.985),day);
 shade+=.23*max(0.,d)+.06*s(.62,d);
 c=c*shade+vec3(.031,.024,.088)*(1.-day);
 c+=pow(edge,2.0)*tint*(.31+.21*day);
 c+=pow(edge,5.)*vec3(.38,.43,.57);
 c+=pow(max(0.,dot(n,normalize(L+viewDir))),18.)*.11;
 if(kind==7.) c=mix(c,c*tint*1.19,.39);
 if(kind==3.)c*=1.-.22*(1.-smoothstep(.08,.14,abs(p.y+.22*p.z-.48)));
 gl_FragColor=vec4(c*dim,1.);
}`;
function makeRing(){
 const g=new T.RingGeometry(1.21,1.939,176,1);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`varying vec2 pos;void main(){pos=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 pos;
 void main(){
 float r=(length(pos)-1.21)/.729;
 if((r>.63&&r<.70)||(r>.899&&r<.94))discard;
 vec3 c=mix(vec3(1.,.55,.32),vec3(1.,.889,.55),smoothstep(.09,.26,r));
 if(r>.70)c=vec3(1.,.694,.40);
 if((r>.43&&r<.59)||r>.93)c=vec3(1.,.973,.774);
 if(pos.x>.45 && pos.y>.0)c*=vec3(.72,.46,.75)+.35*smoothstep(.67,1.1,abs(pos.y));
 gl_FragColor=vec4(c,.945);
 }`});
 const mesh=new T.Mesh(g,m);
 mesh.rotation.order='ZXY';mesh.rotation.z=.32;mesh.rotation.x=-1.198;
 return mesh;
}

// Bake fixed components by paint so a detailed ship costs only a few draw calls.
function mergeParts(root) {
  const merged = new T.Group(), batches = new Map();
  root.updateMatrixWorld();
  root.traverse(part => {
    if (!part.isMesh) return;
    if (!batches.has(part.material)) batches.set(part.material, {p:[], n:[]});
    const {p,n} = batches.get(part.material);
    const geo = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry;
    geo.applyMatrix4(part.matrixWorld);
    p.push(...geo.attributes.position.array);
    n.push(...geo.attributes.normal.array);
    geo.dispose();part.geometry.dispose();
  });
  for (const [material,{p,n}] of batches) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    merged.add(new T.Mesh(geo, material));
  }
  return merged;
}

const rgb = c => new T.Vector3(...[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255));
const V = T.Vector3;
function randomGenerator(seed) {
  return () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
}

function falloff() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d'), g = ctx.createRadialGradient(64,64,0,64,64,64);
  for (const [k,a] of [[0,1],[.12,.86],[.26,.55],[.49,.175],[.72,.05],[1,0]]) {
    g.addColorStop(k,'rgba(255,255,255,'+a+')');
  }
  ctx.fillStyle = g;ctx.fillRect(0,0,128,128);
  return new T.CanvasTexture(c);
}

function halo(map, color, side, opacity = 1) {
  const o = new T.Sprite(new T.SpriteMaterial({
    map, color, transparent:true, blending:T.AdditiveBlending, opacity, depthWrite:false
  }));
  o.scale.set(side,side,1);
  return o;
}

// The skydome follows translation only. Looking over either wing changes the
// actual viewing direction through the nebula; local stars have their own depth.
function firmament(scene, loader) {
  const sky = new T.Group();
  const panorama = loader.load('assets/panorama.png');
  panorama.wrapS = T.RepeatWrapping;
  const dome = new T.Mesh(new T.SphereGeometry(680,48,32),new T.ShaderMaterial({
    depthWrite:false, side:T.BackSide,
    uniforms:{map:{value:panorama}},
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D map;
      varying vec3 dir;
      const float pi=3.14159265;
      void main(){
        vec3 d=normalize(dir);
        float v=.5+asin(clamp(d.y,-1.,1.))/pi;
        float u=.5+atan(d.x,-d.z)/(2.*pi);
        vec3 a=texture2D(map,vec2(u,v)).rgb;
        float join=smoothstep(.409,.498,abs(u-.5));
        vec3 b=texture2D(map,vec2(fract(u+.5),v)).rgb;
        vec3 c=mix(a,b,join);
        float stripe=.5+.5*sin(d.x*3.4+d.z*2.3);
        vec3 dust=texture2D(map,vec2(fract(u+.37),v-.22*d.x-.1)).rgb;
        c+=vec3(dust.b*.115,dust.g*.13,dust.r*.35)*stripe;
        c = mix(c,c*vec3(1.29,.92,1.18),smoothstep(.07,.49,d.x));
        c*=.88;
        c+=vec3(.009,.013,.049);
        gl_FragColor=vec4(c,1.);
      }`
  }));
  dome.renderOrder=-100;
  sky.add(dome);
  const rng = randomGenerator(1819);
  const geo = new T.BufferGeometry(), positions = [], params = [];
  for (let i=0;i<5200;i++){
    const az = rng()*rad, y = rng()*2-1, r = Math.sqrt(1-y*y);
    positions.push(425*Math.cos(az)*r,425*y,425*Math.sin(az)*r);
    const star = i%48===0;
    params.push(star ? 7+rng()*10 : 1+rng()**3*3, rng()*6.28, rng());
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('params',new T.Float32BufferAttribute(params,3));
  const points = new T.Points(geo,new T.ShaderMaterial({
    uniforms:{seconds:{value:0},dpi:{value:1}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute vec3 params;uniform float seconds,dpi;
      varying vec3 data;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        data=vec3(params.x,params.z,.68+.31*sin(params.y+seconds*(.32+params.z)));
        gl_PointSize=params.x*dpi;
      }`,
    fragmentShader:`varying vec3 data;
      void main(){
        vec2 p=abs(gl_PointCoord*2.-1.);
        float r=length(p),light=1.-smoothstep(.08,.97,r);
        if(data.x>5.){
          float sparkle=(1.-smoothstep(.0,.115,min(p.x,p.y)))*(1.-smoothstep(.0,.98,r));
          light=light*.24+sparkle+1.-smoothstep(.04,.32,r);
        }
        vec3 c=mix(vec3(.36,.6,1.),vec3(1.,.79,.66),data.y);
        gl_FragColor=vec4(c*1.3,light*data.z);
      }`
  }));
  points.renderOrder = -98;
  sky.add(points);
  scene.add(sky);
  return (cam,time,dpi)=>{
    sky.position.copy(cam.position);
    points.material.uniforms.seconds.value=time;
    points.material.uniforms.dpi.value=dpi;
  };
}

// Luminous flecks are in a periodic world volume. Only the far edges of the
// volume wrap. Their velocity across the frame conveys acceleration and yaw.
function starDust(scene) {
  const rng=randomGenerator(61), values=[],ends=[];
  for(let i=0;i<1550;i++){
    const p=[rng()*48,rng()*48,rng()*48];values.push(...p,...p);
    ends.push(0,1);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(values,3));
  geometry.setAttribute('end',new T.Float32BufferAttribute(ends,1));
  const mat=new T.ShaderMaterial({
    uniforms:{velocity:{value:new V()},fade:{value:1}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute float end;uniform vec3 velocity;varying float a;
      void main(){
        vec3 q=mod(position-cameraPosition+vec3(24.),vec3(48.))-vec3(24.);
        float d=length(q);
        a=smoothstep(1.35,4.,d)*(1.-smoothstep(10.,24.,d))*(.95-.71*end);
        vec3 p=q+cameraPosition+end*(velocity*.036+vec3(.015,-.009,.01));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`uniform float fade; varying float a;
      void main(){gl_FragColor=vec4(.57,.84,1.,a*fade);}`
  });
  const cloud=new T.LineSegments(geometry,mat);cloud.frustumCulled=false;scene.add(cloud);
  return (v,k)=>{mat.uniforms.velocity.value.copy(v).clampLength(0,36);mat.uniforms.fade.value=k};
}

function asteroids(scene) {
  const mesh=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),
    new T.MeshPhongMaterial({flatShading:true,shininess:8,specular:0x101323}),ROCK_COUNT);
  const matrix=new T.Matrix4(),q=new T.Quaternion();
  for(let i=0;i<ROCK_COUNT;i++){
    mesh.setColorAt(i,new T.Color([0x777aaa,0x5c5783,0x68658d,0x8382a9,0xa695ae][i%5]));
  }
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled=false;scene.add(mesh);
  return (field,detail)=>{
    mesh.visible=detail<.93;
    if(!mesh.visible)return;
    for(const [i,b] of field.rocks.entries()){
      matrix.compose(b.p,q.copy(field.q).multiply(b.turn),b.scale);
      mesh.setMatrixAt(i,matrix);
    }
    mesh.instanceMatrix.needsUpdate=true;
  };
}

function curveLine(scene,points,color,opacity) {
  const geo=new T.BufferGeometry().setFromPoints(points);
  const mat=new T.LineBasicMaterial({color,transparent:true,depthWrite:false,opacity});
  const line=new T.LineLoop(geo,mat);
  scene.add(line);return line;
}

function propulsion(model,map) {
  const jets=[];
  const flame=new T.CylinderGeometry(1,.02,1,18,8,true);
  flame.translate(0,-.5,0);
  for(const dir of [-1,1]) {
    const core=halo(map,0x21dfff,39,1.1);core.position.set(17*dir,-45,3);
    const shine=halo(map,0x529bff,72,.53);shine.position.set(17*dir,-51,3);
    const plume=new T.Mesh(flame,new T.ShaderMaterial({
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
      vertexShader:`varying float h;varying vec2 tc;
        void main(){h=uv.y;tc=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying float h;
        void main(){
          vec3 col=mix(vec3(.015,.21,.99),vec3(.16,.98,1.),h);
          col=mix(col,vec3(1.),smoothstep(.65,.94,h));
          gl_FragColor=vec4(col,h*h*.78);
        }`
    }));
    plume.position.set(dir*17,-43,3);model.add(plume,core,shine);
    jets.push({core,shine,plume});
  }
  return (t,power)=>{
    for(const [i,{core,shine,plume}] of jets.entries()){
      const v=.95+.074*Math.sin(t*19+i);
      plume.scale.set(5.4, (38+power*58)*v,5.4);
      core.material.opacity=v+.24*power;
      shine.material.opacity=.43*v+.33*power;
    }
  };
}

function impactParticles(scene,map) {
  const particles=[],limit=220;
  const shards=new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false}),limit);
  shards.frustumCulled=false;shards.count=0;
  shards.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(shards);
  const glints=Array.from({length:5},()=>{
    const glow=halo(map,0xffac40,1);
    glow.visible=false;scene.add(glow);
    return {glow,life:0};
  });
  const q=new T.Quaternion(),matrix=new T.Matrix4(),axis=new V(0,1,0),scale=new V(),color=new T.Color();
  let cursor=0;
  return {
    burst(impact){
      particles.push(...scatter(impact));
      if(particles.length>limit)particles.splice(0,particles.length-limit);
      const flash=glints[cursor++%glints.length];
      flash.life=.21;flash.glow.position.copy(impact.point);
      flash.glow.material.color.setHex(impact.stone?0xff9222:0x77edff);
      flash.glow.scale.setScalar(.65+impact.force*.82);flash.v=impact.velocity;
    },
    step(dt){
      for(const f of glints)if(f.life>0){
        f.life-=dt;f.glow.visible=f.life>0;
        f.glow.position.addScaledVector(f.v,dt);
        f.glow.material.opacity=clamp(f.life/.2)*.85;
      }
      let count=0;
      for(const p of particles){
        p.life-=dt;
        if(p.life<=0)continue;
        const k=p.life/p.max;
        p.p.addScaledVector(p.direction,p.speed*dt).addScaledVector(p.carry,dt);
        p.speed*=Math.exp(-dt*1.9);
        q.setFromUnitVectors(axis,p.direction);
        const width=p.width*(.2+.8*k);
        scale.set(width,p.length*(.11+.89*k),width);
        matrix.compose(p.p,q,scale);
        shards.setMatrixAt(count,matrix);
        shards.setColorAt(count,color.setHex(p.color).multiplyScalar(Math.min(1.65,k*3)));
        particles[count++]=p;
      }
      particles.length=shards.count=count;
      if(count){shards.instanceMatrix.needsUpdate=true;shards.instanceColor.needsUpdate=true}
    }
  };
}

function sunRays(group,map) {
  const flare=halo(map,0xffad33,10,.86);
  const core=halo(map,0xff942e,4.1,.94);
  const beam=halo(map,0xffba63,1,.56);beam.scale.set(9,.14,1);
  const nova=new T.Group();
  const rays = new T.InstancedMesh(new T.ConeGeometry(.085,.29,4),new T.MeshBasicMaterial({color:0xffb534}),18);
  const dummy=new T.Object3D();
  for(let i=0;i<18;i++){
    const a=i*rad/18;
    dummy.position.set(-Math.sin(a)*1.017,Math.cos(a)*1.017,0);
    dummy.rotation.z=a;dummy.scale.y=i%2===0?1.24:.74;dummy.updateMatrix();
    rays.setMatrixAt(i,dummy.matrix);
  }
  nova.add(rays);group.add(flare,core,beam,nova);
  return (camera,time,fade)=>{
    nova.quaternion.copy(camera.quaternion);
    nova.rotateZ(time*.055);
    flare.material.opacity=(.82+.06*Math.sin(time*1.8))*fade;
    beam.material.opacity=.57*fade;core.material.opacity=.9*fade;
    rays.visible=fade>.62;
  };
}


// The head and the ribbon are real geometry in the sky. The only DOM layer
// is a keyboard-accessible button following the projected centre of the head.
function comets(scene,map) {
  const head=new T.IcosahedronGeometry(1,1),pool=[];
  const tangent=new V(),side=new V(),toward=new V();
  function build(){
    const shine=halo(map,0xffffff,9,.96);
    const core=new T.Mesh(head,new T.MeshBasicMaterial({color:0xfffcf8}));
    const positions=new T.BufferAttribute(new Float32Array((SEGMENTS+1)*6),3);
    positions.setUsage(T.DynamicDrawUsage);
    const geo=new T.BufferGeometry(),uv=[],indices=[];
    for(let j=0;j<=SEGMENTS;j++){
      const k=j*2;
      uv.push(0,j/SEGMENTS,1,j/SEGMENTS);
      if(j>0)indices.push(k-2,k-1,k,k,k-1,k+1);
    }
    geo.setAttribute('position',positions);
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);
    const tail=new T.Mesh(geo,new T.ShaderMaterial({
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
      uniforms:{tone:{value:new V()}},
      vertexShader:`varying vec2 tc;
        void main(){tc=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 tc;uniform vec3 tone;
        void main(){
          float core=1.-smoothstep(.0,.46,abs(tc.x-.5));
          float fade=pow(1.-tc.y,1.63);
          vec3 c=mix(tone,vec3(1.),pow(fade,5.)*.82+core*.19);
          gl_FragColor=vec4(c,fade*(.22+core*.85));
        }`
    }));
    const root=new T.Group();tail.frustumCulled=false;
    root.add(tail,core,shine);scene.add(root);
    return {root,core,tail,shine,positions};
  }
  return (list,camera)=>{
    for(const o of pool)o.root.visible=false;
    for(const [i,{track,tone,held}] of list.entries()){
      const {root,core,tail,shine,positions}=pool[i]??=build();
      root.visible=true;
      const {points,r}=track;
      core.position.copy(track.p);shine.position.copy(track.p);
      core.scale.setScalar(r*(held?1.3:1));
      shine.scale.setScalar(r*(held?12:9));shine.material.color.setHex(tone);
      const uniform=tail.material.uniforms.tone.value,color=shine.material.color;
      uniform.set(color.r,color.g,color.b);
      for(let j=0;j<=SEGMENTS;j++){
        const v=points[j];
        tangent.subVectors(points[Math.min(SEGMENTS,j+1)],points[Math.max(0,j-1)]);
        toward.subVectors(camera.position,v);
        side.crossVectors(tangent,toward);
        if(side.lengthSq()<1e-9)side.set(1,0,0).applyQuaternion(camera.quaternion);
        side.setLength(r*(1.03-.82*j/SEGMENTS));
        positions.setXYZ(j*2,v.x-side.x,v.y-side.y,v.z-side.z);
        positions.setXYZ(j*2+1,v.x+side.x,v.y+side.y,v.z+side.z);
      }
      positions.needsUpdate=true;
    }
  };
}

function gpu(canvas, gl) {
  canvas.classList.add('webgl');
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false});
  const scene=new T.Scene(),loader=new T.TextureLoader(),map=falloff();
  scene.background=new T.Color(0x06082a);
  const key=new T.DirectionalLight(0xffebc7,2.06);key.position.set(-4,7,4);
  const rim=new T.DirectionalLight(0x739dff,2.4);rim.position.set(4,-1,-6);
  scene.add(key,rim,new T.HemisphereLight(0xfff6ff,0x696bd0,1.86));
  const tex=types.map(f=>{const m=loader.load('assets/'+f+'.webp');m.wrapS=T.RepeatWrapping;return m});
  const hero=new T.Group(),model=craft(),engine=propulsion(model,map);
  model.scale.setScalar(.011);
  hero.add(model);scene.add(hero);
  const sky=firmament(scene,loader),dust=starDust(scene),belt=asteroids(scene);
  const sparks=impactParticles(scene,map),streaks=comets(scene,map);
  const ball=new T.SphereGeometry(1,72,52), pebble=new T.SphereGeometry(1,26,18);
  const worlds=[],satellites=[],props=new Map(),tracks=[],orbits=[];
  const marker=halo(map,0x50edff,2.9,.78);scene.add(marker);
  let flare,system,dpi;
  function globe(b) {
    const {id} = b;
    const m=new T.ShaderMaterial({
      vertexShader:vertex,fragmentShader:fragment,
      uniforms:{globe:{value:tex[id]},kind:{value:id},theme:{value:b.owner===HOBBIES?b.index:-1},seconds:{value:0},spin:{value:0},dim:{value:1},
        tint:{value:rgb(colors[id])},lightDir:{value:new V()}}
    });
    const disk=new T.Mesh(id===MOON?pebble:ball,m);
    disk.rotation.z=tilt[id];
    const holder=new T.Group(),root=new T.Group();
    holder.add(disk);root.add(holder);scene.add(root);
    if(id===SUN) flare=sunRays(root,map);
    const glow=halo(map,id===MOON?0xd7eaff:colors[id],id===MOON?4:4.36);
    if(id!==SUN) root.add(glow);
    let race;
    if(id<SUN){
      holder.add(landmarks(id));
      if(id===HOBBIES){
        const axis=new T.Group(),car=formulaCar();race=new T.Group();
        axis.rotation.z=tilt[id];
        car.position.z=1.016;car.scale.setScalar(.89);
        race.add(car);axis.add(race);holder.add(axis);
      }
      if(id===3)holder.add(makeRing());
    }
    return {root,holder,race,glow,u:m.uniforms};
  }
  function updateGlobe(obj,b,pilot,time,active) {
    const {id,p,r}=b;
    const {camera,focus,detail}=pilot;
    const {root,holder,race,u,glow}=obj;
    if(race)race.rotation.y=time*.53-.35;
    const selected=(id===MOON?b.owner:id)===focus;
    const dim=selected?1:1-.73*detail;
    root.visible=selected||detail<.94;
    if(!root.visible)return;
    root.position.copy(p);root.scale.setScalar(r);
    glow.material.opacity=(id===MOON?(active?.92:.28):.51)*dim;
    if(id<SUN) {
      const idle=.16*Math.sin(time*.177+id*1.4);
      holder.rotation.set(.09+.05*Math.sin(time*.18+id)+b.pitch,
        b.yaw+idle+(id===0?.23:id===3?-.08:0),-.067*Math.sin(time*.14+id*19),'YXZ');
    }
    u.seconds.value=time;u.dim.value=dim;
    u.spin.value=.126*id+time*(id===MOON?.011:id===SUN?.004:.00073);
    u.lightDir.value.subVectors(system.sun.p,p).normalize().transformDirection(camera.matrixWorldInverse);
    if(id===SUN)flare(camera,time,dim);
    if(id===MOON) {
      u.tint.value.copy(rgb(active?colors[b.owner]:colors[MOON]));
      glow.material.color.set(active?colors[b.owner]:colors[MOON]);
    }
  }
  function paths(sys,view) {
    for(const x of [...tracks,...orbits]){
      scene.remove(x);x.geometry.dispose();x.material.dispose();
    }
    tracks.length=0;orbits.length=0;
    for(const b of sys.planets) {
      const line=curveLine(scene,b.path,0x89acfc,.18);
      tracks.push(line);
      const shape=orbitShape(b.id,view);
      const dots=Array.from({length:144},(_,j)=>moonOffset(shape,j*rad/144,b.r));
      const path=curveLine(scene,dots,colors[b.id],.4);
      path.position.copy(b.p);orbits.push(path);
    }
    system=sys;
  }
  function showProps(list,hover,detail,t) {
    for(const collection of props.values())for(const mesh of collection)mesh.visible=false;
    marker.visible=false;
    if(detail>.9)return;
    const used={};
    for(const b of list) {
      const i=used[b.kind]||0;
      used[b.kind]=i+1;
      if(!props.has(b.kind))props.set(b.kind,[]);
      const cache=props.get(b.kind);
      if(!cache[i]){
        const obj=cache[0]?cache[0].clone():floating(b.kind);
        cache.push(obj);scene.add(obj);
      }
      const o=cache[i];
      o.position.copy(b.p);o.scale.setScalar(b.r);o.visible=true;
      if(b.kind==='bot')o.rotation.set(.1*Math.sin(t),-.4+.39*Math.sin(t*.6),.14*Math.sin(t*.94)+b.spin*.33);
      else if(b.kind==='probe')o.rotation.set(.28*Math.cos(t*.3),.28*Math.sin(t*.44),.38*Math.sin(t*.63+1.32)+b.spin*.31);
      else o.rotation.set(.41+.28*Math.sin(t+b.phase),b.angle,.38*Math.cos(t*.29+b.phase),'ZXY');
      if(hover===b){
        marker.visible=true;marker.position.copy(b.p);marker.scale.setScalar(b.r*4.2);
      }
    }
  }
  return {
    burst:sparks.burst,
    resize(view,sys) {
      dpi=Math.min(devicePixelRatio||1,1.85,Math.sqrt(2850000/(view.w*view.h)));
      renderer.setPixelRatio(dpi);renderer.setSize(view.w,view.h,false);
      paths(sys,view);
    },
    draw({pilot,belt:field,moons,meteors,props,hover,current,time,dt}) {
      const {camera,ship,focus,detail}=pilot;
      sky(camera,time,dpi);
      dust(ship.v,1-detail*.85);
      belt(field,detail);
      for(const b of system.bodies) {
        const id=b.id;
        updateGlobe(worlds[id]??=globe(b),b,pilot,time,false);
        if(id<SUN){
          tracks[id].material.opacity=(1-detail)*.186;
          orbits[id].material.opacity=id===focus?.14+.4*detail:.119*(1-detail);
        }
      }
      for(const [i,m] of moons.entries()){
        updateGlobe(satellites[i]??=globe(m),m,pilot,time,focus===m.owner&&m.index===current);
      }
      showProps(props,hover,detail,time);
      hero.position.copy(ship.p);hero.quaternion.copy(ship.q);
      const wave=Math.sin(time*1.74)*.028;
      model.position.y=wave;
      model.rotation.set(-Math.PI/2+.326+wave-.089*ship.thrust,.012*Math.cos(time*.84),
          .044*Math.sin(.71*time),'YZX');
      engine(time,ship.thrust);
      sparks.step(dt);streaks(meteors,camera);
      renderer.render(scene,camera);
    }
  };
}

// Keep the same navigation, depth sorting and content on devices without WebGL2.
function simplified(canvas) {
  const ctx=canvas.getContext('2d');
  let view;
  function disk(p,tone) {
    if(!p || p.r<.3 || p.r>view.h*5)return;
    const {x,y,r}=p;
    const fill=ctx.createRadialGradient(x-r*.29,y-r*.38,.08*r,x,y,r);
    fill.addColorStop(0,'#fcfdff');fill.addColorStop(.4,tone);
    fill.addColorStop(.92,'#1f224a');fill.addColorStop(1,tone);
    ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,rad);ctx.fill();
  }
  return {
    burst(){},
    resize(v){
      view=v;
      const d=Math.min(devicePixelRatio||1,1.5);
      canvas.width=v.w*d;canvas.height=v.h*d;ctx.setTransform(d,0,0,d,0,0);
    },
    draw({pilot,moons,props}){
      ctx.clearRect(0,0,view.w,view.h);
      const places=[...pilot.system.bodies,...moons,...props,pilot.ship]
        .map(b=>({b,p:project(pilot.camera,b,view)})).filter(o=>o.p).sort((a,b)=>b.p.d-a.p.d);
      for(const {b,p} of places){
        if(b===pilot.ship){
          ctx.save();ctx.translate(p.x,p.y);ctx.rotate(pilot.ship.bank);
          ctx.scale(p.r,p.r);
          ctx.fillStyle='#edfbff';ctx.beginPath();ctx.moveTo(0,-.65);ctx.lineTo(1,.33);
          ctx.lineTo(0,.15);ctx.lineTo(-1,.33);ctx.fill();
          ctx.fillStyle='#ffab35';ctx.fillRect(-.16,-.24,.32,.52);
          ctx.fillStyle='#74f2ff';for(const x of [-.4,.27])ctx.fillRect(x,.2,.125,.48);
          ctx.restore();
        }else{
          disk(p,colors[b.id]||'#e69d79');
          if(b.id===3){
            ctx.strokeStyle='#ffda8d';ctx.lineWidth=p.r*.23;ctx.beginPath();
            ctx.ellipse(p.x,p.y,p.r*1.72,p.r*.44,-.27,0,rad);ctx.stroke();
          }
        }
      }
    }
  };
}

export function visuals(canvas) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});
  return gl ? gpu(canvas,gl) : simplified(canvas);
}
