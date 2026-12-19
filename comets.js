import {Vector3 as V,Ray,Sphere} from './assets/three.module.js?v=ce1fa418de16';
import {project,clamp} from './universe.js?v=8bb4d1a95590';

export const SEGMENTS=18;
const TAU=2*Math.PI;
const lerp=(a,b,t)=>a+(b-a)*t;

// The visible sky remains available while flying, turning and browsing a
// planet. Pick fresh waypoints inside its frustum instead of looping lanes.
export function skyWindow(pilot,moons=[]){
  const {view,camera,detail,ship,system,focus,departed}=pilot;
  const {w,h,stacked}=view;
  const short=h<=550&&w>h, pad=clamp(w*.032,23,48);
  const x0=pad,y0=short?63:stacked?90:Math.max(104,.037*h+78);
  const x1=lerp(w-pad,stacked?w-pad:w*.492-pad,detail);
  const y1=lerp(h-(short?61:stacked?110:Math.max(98,.044*h+66)),
          stacked?h*.51-27:h-(short?38:80),detail);
  const W=Math.max(40,x1-x0),H=Math.max(40,y1-y0);
  const solids=detail<.94?system.bodies.slice():[system.planets[focus]].filter(Boolean);
  if(detail>.75)for(const m of moons)if(m.owner===focus)solids.push(m);
  solids.push(ship);
  const zones=[];
  for(const body of solids){
    const p=project(camera,body,view);
    if(!p)continue;
    const r=clamp(p.r+13,17,.34*Math.min(w,h));
    zones.push({x:p.x,y:p.y,r});
    if(body!==ship&&body!==system.sun){
      const isMoon=body.owner!==undefined;
      if(detail<.55||isMoon)zones.push({x:p.x,y:p.y+p.r+(isMoon?22:27),r:isMoon?30:47});
    }
  }
  if(departed&&detail<.4)zones.push({x:pad+48,y:y1-40,r:77});
  return {x0,y0,W,H,zones,solids,camera,view};
}

// Convert a projected point to a physical point on a camera-space depth plane,
// accounting for the off-axis frustum while a chapter is open.
function place(window,u,v,d,out){
  const {camera,view,x0,y0,W,H}=window,m=camera.projectionMatrix.elements;
  const nx=2*(x0+W*u)/view.w-1,ny=1-2*(y0+H*v)/view.h;
  return out.set((nx+m[8])*d/m[0],(ny+m[9])*d/m[5],-d)
    .applyQuaternion(camera.quaternion).add(camera.position);
}

const cast=new Ray(),sphere=new Sphere(),hit=new V();
function clearDepth(window,point,depth){
  const origin=window.camera.position;
  cast.origin.copy(origin);cast.direction.subVectors(point,origin);
  const length=cast.direction.length();
  cast.direction.normalize();
  let safe=depth;
  for(const b of window.solids){
    sphere.set(b.p,b.r*1.12);
    if(cast.intersectSphere(sphere,hit)){
      const d=depth*hit.distanceTo(origin)/length;
      if(d<depth*1.18)safe=Math.min(safe,d*.76);
    }
  }
  return clamp(safe,.28,depth);
}

export class ShootingStar {
  constructor(random=Math.random){
    this.rand=random;
    this.p=new V();
    this.points=Array.from({length:SEGMENTS+1},()=>new V());
    this.path=[];
    this.time=0;this.heading=0;
    this.phase=this.rand()*TAU;
    this.turn=1.1+this.rand()*1.6;
    this.speed=.85+this.rand()*.53;
    this.t=0;
  }

  alternative(win,initial=false){
    const {x0,y0,W,H,zones}=win;
    let best=null,score=-Infinity;
    for(let i=0;i<42;i++){
      const u=.04+.92*this.rand(),v=.055+.89*this.rand();
      const x=x0+u*W,y=y0+v*H;
      let room=Math.min(75,u*W,v*H,(1-u)*W,(1-v)*H);
      for(const z of zones)room=Math.min(room,Math.hypot(z.x-x,z.y-y)-z.r);
      const distance=initial?1:Math.hypot(u-this.u,v-this.v);
      const value=room+Math.min(distance,.6)*68;
      if(value>score){score=value;best={u,v}}
      if(room>21&&distance>.39)break;
    }
    return best;
  }

  retarget(win){
    this.target=this.alternative(win);
    this.t=3+this.rand()*6;
    this.speedGoal=.71+this.rand()*.88;
  }

  step(win,dt,hold=false){
    const {x0,y0,W,H,camera,view,zones}=win;
    const pixels=clamp(Math.min(view.w,view.h)*.052,20,48);
    const spacing=clamp(Math.min(view.w,view.h)*.0092,3.1,7.6);
    if(!this.target){
      Object.assign(this,this.alternative(win,true));this.retarget(win);
      this.heading=Math.atan2((this.target.v-this.v)*H,(this.target.u-this.u)*W);
      for(let i=0;i<=SEGMENTS;i++){
        this.path.push({u:this.u-i*spacing*Math.cos(this.heading)/W,
          v:this.v-i*spacing*Math.sin(this.heading)/H});
      }
    }

    if(!hold&&dt>0){
      this.time+=dt;this.t-=dt;
      const x=x0+this.u*W,y=y0+this.v*H;
      if(this.t<=0||Math.hypot((this.target.u-this.u)*W,(this.target.v-this.v)*H)<22)this.retarget(win);
      let dx=(this.target.u-this.u)*W,dy=(this.target.v-this.v)*H;
      const len=Math.max(.01,Math.hypot(dx,dy));dx/=len;dy/=len;
      const noseX=x+Math.cos(this.heading)*pixels*.7,noseY=y+Math.sin(this.heading)*pixels*.7;
      // Deflect smoothly before crossing another star, a label or the pilot.
      for(const z of zones){
        const ax=noseX-z.x,ay=noseY-z.y,d=Math.max(Math.hypot(ax,ay),1);
        const strength=clamp((z.r+22-d)/42)*1.56;
        dx+=ax/d*strength;dy+=ay/d*strength;
      }
      const edge=Math.min(48,.2*W,.22*H);
      dx+=2.1*(clamp(1-this.u*W/edge)-clamp(1-(1-this.u)*W/edge));
      dy+=2.1*(clamp(1-this.v*H/edge)-clamp(1-(1-this.v)*H/edge));
      const desired=Math.atan2(dy,dx)+.23*Math.sin(this.time*.79+this.phase);
      const change=desired-this.heading;
      this.heading+=clamp(Math.atan2(Math.sin(change),Math.cos(change)),-dt*this.turn,dt*this.turn);
      this.speed=lerp(this.speed,this.speedGoal,1-Math.exp(-dt*.67));
      this.u+=Math.cos(this.heading)*pixels*this.speed*dt/W;
      this.v+=Math.sin(this.heading)*pixels*this.speed*dt/H;
      if(this.u<0||this.u>1){this.heading=Math.PI-this.heading;this.u=clamp(this.u);this.retarget(win)}
      if(this.v<0||this.v>1){this.heading*=-1;this.v=clamp(this.v);this.retarget(win)}
      const prev=this.path[0];
      if(Math.hypot((this.u-prev.u)*W,(this.v-prev.v)*H)>=spacing){
        this.path.unshift({u:this.u,v:this.v});this.path.pop();
      }
    }

    const x=x0+this.u*W,y=y0+this.v*H;
    const depth=12+5*Math.sin(this.time*.4+this.phase);
    place(win,this.u,this.v,depth,this.p);
    const d=clearDepth(win,this.p,depth);
    place(win,this.u,this.v,d,this.p);
    this.r=clamp(Math.min(view.w,view.h)*.0064,3.1,5.1)*2*d/(view.h*camera.projectionMatrix.elements[5]);
    this.points[0].copy(this.p);
    for(let j=1;j<=SEGMENTS;j++){
      const node=this.path[j-1];
      place(win,node.u,node.v,d*(1+.18*j/SEGMENTS),this.points[j]);
    }
    zones.push({x,y,r:49});
    return {x,y,angle:this.heading+Math.PI,length:spacing*SEGMENTS};
  }
}
