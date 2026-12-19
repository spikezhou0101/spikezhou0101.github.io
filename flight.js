import { Vector3 } from './assets/three.module.js?v=ce1fa418de16';
import { Pilot, HOBBIES, buildSystem, framing, orbitShape, moonOffset, project, blocked, clamp, MOON, BOOST } from './universe.js?v=8bb4d1a95590';
import { AsteroidBelt, ImpactEffects } from './impacts.js?v=ea1386554fb3';
import { Debris } from './physics.js?v=53cf5a82ce89';
import { colors, visuals } from './render.js?v=ecdd00c689e7';

const TAU=2*Math.PI, symbols=['user','atom','study','science','globe','heart'];
const id=x=>document.getElementById(x);
const motion=matchMedia('(prefers-reduced-motion: reduce)');

function radar(ctx, pilot) {
  const {ship,system}=pilot;
  ctx.clearRect(0,0,240,240);
  ctx.save();ctx.translate(120,120);
  const circle=(x,y,r,fill,stroke)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}
  };
  ctx.lineWidth=2;
  circle(0,0,116,'#0c1737cc','#7fbaee85');
  for(const r of [38,76])circle(0,0,r,null,'#92b2ec44');
  ctx.beginPath();ctx.moveTo(-112,0);ctx.lineTo(112,0);ctx.moveTo(0,-112);ctx.lineTo(0,112);
  ctx.strokeStyle='#89c3ff45';ctx.stroke();
  ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,115,-2.24,-.90);ctx.closePath();ctx.fillStyle='#4fceff24';ctx.fill();
  for(const b of system.bodies){
    const v=b.p.clone().sub(ship.p).applyQuaternion(ship.q.clone().invert());
    const m=Math.hypot(v.x,v.z)||.01, k=96/(m+23), x=v.x*k, z=v.z*k;
    const y=z-clamp(v.y*k,-25,25)*.62;
    ctx.strokeStyle=colors[b.id];ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(x,y);ctx.stroke();
    circle(x,y,b===system.sun?5:7,colors[b.id],'#ffffffad');
  }
  ctx.fillStyle='#c1ffff';ctx.beginPath();ctx.moveTo(0,-16);ctx.lineTo(-10,12);
  ctx.lineTo(0,7);ctx.lineTo(10,12);ctx.closePath();ctx.fill();
  ctx.restore();
}

function targetButton(klass,tone,name,icon,fn) {
  const b=document.createElement('button');
  b.type='button';b.className=klass;
  b.style.setProperty('--tone',tone);
  b.innerHTML='<span>'+icon+name+'</span>';
  b.setAttribute('aria-label',name);
  b.onclick=fn;
  return b;
}

function place(button, point, mini) {
  const style=button.style;
  const radius=Math.max(mini?13:17,point.r);
  style.setProperty('--d',(radius*2).toFixed(1)+'px');
  style.setProperty('--x',point.x.toFixed(2)+'px');
  style.setProperty('--y',point.y.toFixed(2)+'px');
  style.zIndex=String(Math.max(1,Math.round(1200-point.d*4)));
  button.hidden=false;
}

export function createFlight(ui) {
  const surface=id('space'), stage=visuals(id('world')), targets=id('targets');
  const velocity=id('speed'), meter=id('meterFill'),stick=id('stick'), knob=stick.firstElementChild;
  const scope=id('radar'),scopeButton=scope.parentElement, sight=id('sight');
  const ctx=scope.getContext('2d');
  const input=new Set(), mouse={mx:0,my:0};
  let pilot, debris, belt, view, moons, labels=[], moonLabels=[], orbitAngles=[], driftYaw=0, driftPitch=0;
  let arrivalMoon=0, frameReady=false;
  let time=0, last=0, lastImpact=-5, pointer=null, hover=null, needHome=false, zoom=1, overShip=false;
  const frozen=()=>ui.paused()||document.hidden;
  const pad={x:0,y:0,throttle:0};
  const controls=new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowLeft','ArrowRight',
    'ArrowUp','ArrowDown','ShiftLeft','ShiftRight','Space']);

  function release() {
    input.clear();
    if(pointer&&surface.hasPointerCapture(pointer.id))surface.releasePointerCapture(pointer.id);
    pointer=null;pad.x=pad.y=pad.throttle=0;stick.hidden=true;
    debris?.drop(true);
    hover=null;overShip=false;surface.style.cursor='';
  }

  const impacts=new ImpactEffects();
  function effects(p,contact) {
    const impact=impacts.sample(time,p,contact);
    if(!motion.matches&&impact)stage.burst(impact);
    if(time-lastImpact>.22){ui.sound('hit');lastImpact=time}
  }

  function create() {
    release();
    const system=buildSystem(view);
    pilot=new Pilot(system);
    debris=new Debris(system,effects);
    belt=new AsteroidBelt(system,effects);
    needHome=false;zoom=1;
    moons=[];orbitAngles=system.planets.map(b=>b.phase);
    for(const b of system.planets){
      const entries=ui.data()[b.id].moons;
      entries.forEach((_,i)=>moons.push({
        owner:b.id,index:i,n:entries.length,id:MOON,p:new Vector3(),r:0
      }));
    }
    stage.resize(view,system);
    refresh();
  }

  function resize() {
    const next=framing(Math.max(1,surface.clientWidth),Math.max(1,surface.clientHeight));
    if(view&&next.w===view.w&&next.h===view.h)return;
    view=next;
    frameReady=false;
    if(!pilot||(pilot.mode==='free'&&!pilot.departed)){
      create();
    }else{
      release();
      pilot.view=view;
      for(const b of moonLabels)b.cap=0;
      for(const b of labels)b.caption=null;
      needHome=true;
      stage.resize(view,pilot.system);
    }
  }

  function refresh() {
    const group=document.createDocumentFragment();
    labels=ui.data().map(({title},i)=>{
      const b=targetButton('planet',colors[i],title,ui.icon(symbols[i]),()=>go(i));
      b.classList.toggle('done',ui.visited(i));group.append(b);
      return b;
    });
    moonLabels=[];
    if(pilot?.mode==='visit'){
      const index=pilot.focus;
      moonLabels=ui.data()[index].moons.map(({name},i)=>{
        const emblem=index===HOBBIES?ui.icon(['flag','ball','slopes','brush'][i]):'<b>0'+(i+1)+'</b>';
        const b=targetButton('sat',colors[index],name,emblem,()=>ui.read(i));
        b.hidden=true;group.append(b);return b;
      });
    }
    targets.replaceChildren(group);
    if(pilot?.mode==='auto')ui.autopilot(pilot.focus);
    if(pilot)positionLabels();
  }

  function go(i,moonIndex=0) {
    if(!Number.isInteger(i)||!pilot.system.planets[i])return;
    arrivalMoon=ui.data()[i].moons[moonIndex]?moonIndex:0;
    if(pilot.mode==='visit'&&pilot.focus===i){ui.read(arrivalMoon);return}
    release();
    driftYaw=driftPitch=0;
    if(pilot.mode==='visit')ui.mapMode();
    zoom=1;
    pilot.start(i,motion.matches);
    ui.autopilot(i);ui.sound('fly');refresh();
  }

  function back() {
    if(pilot.mode==='return')return;
    release();ui.autopilot(-1);ui.mapMode();
    if(!pilot.departed&&pilot.mode==='free'){create();return}
    zoom=1;
    pilot.start(-1,motion.matches);ui.sound('back');refresh();
  }

  function handle(event) {
    if(!event)return;
    if(event.type==='approach')go(event.id);
    if(event.type==='boundary')back();
    if(event.type==='bump')effects(event.p);
    if(event.type==='home'){
      if(needHome)create();
      else refresh();
    }
    if(event.type==='land'){
      ui.autopilot(-1);ui.land(event.id,arrivalMoon);ui.sound('land');refresh();
    }
  }

  // Caption placement is screen-space only. The circular hit areas themselves
  // never move away from the corresponding 3D objects.
  function arrangeNames(planets) {
    const {h,w}=view, landscape=h<=550&&w>h;
    const upper=landscape?42:view.stacked?61:Math.max(63,.037*h+55);
    const lower=h-(landscape?45:view.stacked?89:Math.max(79,.044*h+49));
    const occupied=[];
    const hits=(a,b)=>Math.abs(a.x-b.x)<a.rx+b.rx&&Math.abs(a.y-b.y)<a.ry+b.ry;
    if(pilot.departed){
      const side=landscape?65:w<=560?70:clamp(.14*h,90,154);
      const bottom=landscape?55:w<=560?94:.09*h+45;
      occupied.push({x:Math.max(.034*w,15)+side/2,y:h-bottom-side/2,rx:side/2+5,ry:side/2+5});
    }
    const ship=project(pilot.camera,pilot.ship,view);
    if(ship)occupied.push({x:ship.x,y:ship.y,rx:ship.r*1.13,ry:ship.r*.68});
    for(const {pt,button} of planets.sort((a,b)=>a.pt.d-b.pt.d)){
      const {rx,ry}=button.caption;
      const r=Math.max(17,pt.r),space=landscape?3:w<700?5:9;
      const cx=clamp(pt.x,rx+3,w-rx-3);
      const candidates=[
        [cx,pt.y+r+space+ry],
        [cx,pt.y-r*1.37-space-ry],
        [pt.x+r+space+rx,pt.y],
        [pt.x-r-space-rx,pt.y],
        [cx,clamp(pt.y+r+space+ry,upper+ry,lower-ry)]
      ];
      let pos=null;
      const home=!pilot.departed&&Math.hypot(pilot.orbit.x,pilot.orbit.y)<.055;
      if(home){
        const y=candidates[0][1];
        let x=cx;
        if(ship&&Math.abs(y-ship.y)<ry+ship.r*.75&&Math.abs(cx-ship.x)<rx+ship.r*1.11){
          x=ship.x+Math.sign(cx-ship.x)*(rx+ship.r*1.11);
        }
        pos={x:clamp(x,rx+3,w-rx-3),y,rx,ry};
      }
      for(const [x,y] of candidates){
        if(pos)break;
        const area={x,y,rx,ry};
        if(x<rx||x>w-rx||y<upper+ry||y>lower-ry||occupied.some(b=>hits(area,b)))continue;
        if(planets.some(o=>o.pt!==pt&&Math.hypot(Math.max(0,Math.abs(o.pt.x-x)-rx),Math.max(0,Math.abs(o.pt.y-y)-ry))<o.pt.r*.9))continue;
        pos=area;break;
      }
      const show=Boolean(pos);
      button.classList.toggle('noName',!show);
      pos??={x:cx,y:clamp(candidates[0][1],upper+ry,lower-ry),rx,ry};
      if(show)occupied.push(pos);
      button.style.setProperty('--labelX',(pos.x-pt.x).toFixed(1)+'px');
      button.style.setProperty('--labelY',(pos.y-pt.y).toFixed(1)+'px');
    }
  }

  function positionLabels() {
    const {mode,focus,system,camera}=pilot;
    const planets=[];
    for(const [i,button] of labels.entries()){
      if(mode!=='free'){button.hidden=true;continue}
      const b=system.planets[i],pt=project(camera,b,view);
      if(!pt||pt.x<0||pt.x>view.w||pt.y<0||pt.y>view.h||blocked(camera,b,system.bodies)){
        button.hidden=true;continue;
      }
      place(button,pt,false);
      if(!button.caption){
        const label=button.firstElementChild;
        button.caption={rx:label.offsetWidth/2+4,ry:label.offsetHeight/2+3};
      }
      planets.push({pt,button});
    }
    if(planets.length) arrangeNames(planets);
    if(mode!=='visit')return;
    for(const m of moons){
      if(m.owner!==focus)continue;
      const button=moonLabels[m.index];if(!button)continue;
      const active=m.index===ui.current();
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',String(active));
      const pt=project(camera,m,view);
      if(!pt){button.hidden=true;continue}
      place(button,pt,true);
      const center=project(camera,system.planets[m.owner],view);
      const topSafe=view.h<=550?48:view.stacked?70:86;
      const above=pt.y<center.y-center.r*.7 && pt.y-Math.max(pt.r,13)>topSafe+38;
      button.classList.toggle('above',above);
      const limit=view.stacked?view.w:(view.w<=1080?view.w*.51:view.w*.52);
      if(!button.cap)button.cap=button.firstElementChild.offsetWidth/2+7;
      const dx=clamp(pt.x,button.cap,limit-button.cap)-pt.x;
      button.style.setProperty('--slide',dx.toFixed(1)+'px');
    }
  }

  function orbits(dt) {
    const {system,mode,focus,detail}=pilot;
    const hold=pointer?.kind==='spin'||targets.matches(':focus-within,:hover');
    const shapes=system.planets.map(b=>{
      if(!motion.matches&&!(mode==='visit'&&hold)){
        orbitAngles[b.id]+=dt*(mode==='visit'?.123:.205+b.id*.021);
      }
      return orbitShape(b.id,view);
    });
    for(const m of moons){
      const host=system.planets[m.owner],angle=orbitAngles[m.owner]+TAU*m.index/m.n;
      const k=m.owner===focus?detail:0;
      m.r=host.r*(.086+k*(view.stacked?.169:.112));
      moonOffset(shapes[m.owner],angle,host.r,m.p).add(host.p);
    }
    if(mode==='visit'&&!pointer){
      const b=system.planets[focus];
      b.yaw+=dt*driftYaw;b.pitch=clamp(b.pitch+dt*driftPitch,-1.3,1.3);
      driftYaw*=Math.exp(-dt*4.6);driftPitch*=Math.exp(-dt*4.6);
    }
  }

  const key=(...names)=>+names.some(n=>input.has(n));
  function axes() {
    return {
      power:clamp(key('KeyW')-key('KeyS')+pad.throttle,-1,1),
      turn:clamp(key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')+pad.x,-1,1),
      rise:key('KeyE')-key('KeyQ'),tilt:clamp(key('ArrowUp')-key('ArrowDown')-pad.y,-1,1),
      brake:key('Space'),boost:key('ShiftLeft','ShiftRight')||pad.throttle>.955,
      mx:mouse.mx,my:mouse.my, zoom, look:pointer?.kind==='orbit'?pointer.orbit:null
    };
  }

  window.addEventListener('keydown',e=>{
    if(frozen()||e.metaKey||e.ctrlKey||e.altKey)return;
    const code=e.code;
    if(code==='KeyM'){if(!e.repeat)ui.menu();return}
    if(code==='Escape'||code==='KeyR'){if(!e.repeat)back();return}
    if(pilot.mode==='visit'){
      if(code==='ArrowRight'||code==='ArrowLeft'){
        const n=moonLabels.length;
        ui.read((ui.current()+(code==='ArrowRight'?1:n-1)+n)%n);e.preventDefault();
      }
      return;
    }
    if(code==='Space'&&e.target.closest?.('button:focus-visible'))return;
    if(!controls.has(code))return;
    e.preventDefault();if(pilot.mode==='free')input.add(code);
  });
  window.addEventListener('keyup',e=>input.delete(e.code));
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',()=>{release();last=0});

  function onShip(x,y) {
    const pt=project(pilot.camera,pilot.ship,view);
    if(!pt)return false;
    return Math.hypot((x-pt.x)/pt.r,(y-pt.y)/(pt.r*.72))<1.12;
  }
  surface.addEventListener('contextmenu',e=>{if(!e.target.closest('button'))e.preventDefault()});
  surface.addEventListener('wheel',e=>{
    if(frozen()||pilot.mode!=='free')return;
    e.preventDefault();
    zoom=clamp(zoom*Math.exp(clamp(e.deltaY*(e.deltaMode===1?15:1),-240,240)*.0012),.79,1.64);
  },{passive:false});

  surface.addEventListener('pointerdown',e=>{
    if(pointer||(e.button!==0&&e.button!==2)||frozen()||e.target.closest('button'))return;
    if(pilot.mode!=='free'&&pilot.mode!=='visit')return;
    const {clientX:x,clientY:y}=e;
    const kind=pilot.mode==='visit'?'spin':'pilot';
    pointer={id:e.pointerId,kind,x,y,startX:x,startY:y,drag:false,t:e.timeStamp};
    if(kind==='spin'){driftYaw=driftPitch=0}
    else if(e.button===2||onShip(x,y)){
      pointer.kind='orbit';
      pointer.orbit={x:pilot.orbit.x,y:pilot.orbit.y};
      input.clear();hover=null;
    }else{
      const b=debris.pick(pilot.camera,view,x,y);
      if(b){
        pointer.kind='item';pointer.item=b;hover=b;
        debris.grab(b,pilot.camera,view,x,y);
      }
    }
    surface.setPointerCapture(e.pointerId);surface.style.cursor='grabbing';
    e.preventDefault();
  });

  surface.addEventListener('pointermove',e=>{
    const x=e.clientX,y=e.clientY;
    if(frozen())return;
    if(!pointer){
      if(e.pointerType==='mouse'&&!motion.matches){
        mouse.mx=x/view.w-.5;mouse.my=.5-y/view.h;
      }
      if(pilot.mode==='free'&&!e.target.closest('button')){
        overShip=onShip(x,y);
        hover=overShip?null:debris.pick(pilot.camera,view,x,y);
        surface.style.cursor=overShip||hover?'grab':'';
      }else{
        hover=null;surface.style.cursor=pilot.mode==='visit'?'grab':'';
      }
      return;
    }
    if(e.pointerId!==pointer.id)return;
    const dx=x-pointer.startX,dy=y-pointer.startY,d=Math.hypot(dx,dy);
    if(d>3)pointer.drag=true;
    if(pointer.kind==='orbit'){
      const sensitivity=Math.PI*2/Math.max(390,Math.min(view.w,860));
      const a=pointer.orbit.x-(x-pointer.x)*sensitivity;
      pointer.orbit.x=Math.atan2(Math.sin(a),Math.cos(a));
      pointer.orbit.y=clamp(pointer.orbit.y-(y-pointer.y)*sensitivity,-1.37,1.32);
    }
    if(pointer.kind==='item')debris.move(pilot.camera,view,x,y);
    if(pointer.kind==='spin'){
      const b=pilot.system.planets[pilot.focus];
      const frame=Math.max(.012,(e.timeStamp-pointer.t)/1000);
      const sy=(x-pointer.x)*.012,sp=(y-pointer.y)*.012;
      b.yaw+=sy;b.pitch=clamp(b.pitch+sp,-1.3,1.3);
      driftYaw=motion.matches?0:clamp(sy/frame,-5,5);
      driftPitch=motion.matches?0:clamp(sp/frame,-4,4);
    }
    if(pointer.kind==='pilot'&&pointer.drag){
      stick.hidden=false;stick.style.left=pointer.startX+'px';stick.style.top=pointer.startY+'px';
      const r=Math.max(50,d);
      pad.x=dx/r;pad.y=dy/r;pad.throttle=clamp(d/97);
      knob.style.transform='translate('+pad.x*36+'px,'+pad.y*36+'px)';
    }
    pointer.x=x;pointer.y=y;pointer.t=e.timeStamp;
  });

  function end(e) {
    if(!pointer||pointer.id!==e.pointerId)return;
    const cancelled=e.type!=='pointerup';
    if(pointer.kind==='item'){
      debris.drop(cancelled);
      if(!pointer.drag&&!cancelled) {
        const b=pointer.item;
        b.v.set(b.p.x>0?-2.8:2.8,2.5,-2.1).applyQuaternion(pilot.camera.quaternion);
        b.spin=4.5;effects(b.p,{body:b,tap:true,speed:4});
      }
    }
    pointer=null;hover=null;overShip=false;surface.style.cursor='';
    stick.hidden=true;pad.x=pad.y=pad.throttle=0;
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(name,end);
  surface.addEventListener('pointerleave',()=>{if(!pointer){hover=null;overShip=false;mouse.mx=mouse.my=0}});

  function animate(now) {
    requestAnimationFrame(animate);
    // A deep link can open a modal before the first frame. Draw the backdrop once.
    if(document.hidden||(frameReady&&ui.paused())){last=now;return}
    const dt=last&&!ui.paused()?clamp((now-last)*.001,0,.11):0;
    frameReady=true;
    last=now;time+=dt;
    const control=axes();
    const count=Math.max(1,Math.ceil(dt*90));
    for(let i=0;i<count;i++){
      const event=pilot.step(dt/count,control,motion.matches);
      handle(event);
      const activeShip=pilot.mode==='free'||(pilot.mode==='auto'&&!motion.matches&&pilot.detail<.55);
      belt.step(dt/count,activeShip?pilot.ship:null,motion.matches);
      if(activeShip&&(!motion.matches||pilot.departed||pointer||debris.items.some(d=>d.rest>0))){
        debris.step(dt/count,pilot.ship,pilot.mode==='free',motion.matches);
      }
    }
    orbits(dt);
    positionLabels();
    const {ship,mode,departed}=pilot;
    scopeButton.hidden=sight.hidden=mode!=='free'||!departed;
    if(!scopeButton.hidden)radar(ctx,pilot);
    const speed=ship.v.length();
    velocity.textContent=String(Math.min(999,Math.round(speed*7.2))).padStart(3,'0');
    meter.style.transform='scaleX('+clamp(speed/BOOST,.035,1)+')';
    const meteors=ui.update(dt,ship.thrust,pilot,moons);
    stage.draw({pilot,belt,moons,meteors,props:debris.items,hover,current:ui.current(),time:motion.matches?0:time,dt});
  }

  resize();window.addEventListener('resize',resize);
  requestAnimationFrame(animate);
  return { go,back,reset:back,refresh,release };
}
