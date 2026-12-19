import { Euler, Vector3 as V, Quaternion } from './assets/three.module.js?v=ce1fa418de16';
import { clamp } from './universe.js?v=8bb4d1a95590';
import { collide } from './physics.js?v=53cf5a82ce89';

export const ROCK_COUNT=480;
function seeded(seed){
  return ()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
}

// The render instances and the collision tests use these very same world
// positions. A struck fragment leaves the belt, tumbles and slowly settles.
export class AsteroidBelt {
  constructor(system,onHit){
    this.center=system.sun.p;
    this.onHit=onHit;
    this.q=new Quaternion();
    this.angle=new Euler(.28,0,.055,'ZXY');
    this.pending=new V();
    this.time=0;
    const rng=seeded(14865);
    this.rocks=Array.from({length:ROCK_COUNT},()=>{
      const theta=rng()*2*Math.PI, radius=27+(rng()+rng()-1)*4.7;
      const r=.065+rng()**4*.41;
      const local=new V(Math.cos(theta)*radius,(rng()+rng()-1)*3.2,Math.sin(theta)*radius);
      const turn=new Quaternion().setFromEuler(new Euler(rng()*6,rng()*6,rng()*6));
      const scale=new V(r,r*(.55+rng()*.45),r*(.62+rng()*.49));
      return {local,turn,scale,r:r*.93,kind:'rock',p:new V(),v:new V(),free:0,invMass:1};
    });
    this.step(0,null);
  }
  step(dt,ship,still=false){
    if(!still)this.time+=dt;
    this.angle.y=this.time*.004;
    this.q.setFromEuler(this.angle);
    const target=this.pending;
    const near=ship&&Math.abs(ship.p.distanceTo(this.center)-27)<8;
    for(const b of this.rocks){
      target.copy(b.local).applyQuaternion(this.q).add(this.center);
      if(b.free>0){
        b.free-=dt;
        const damp=b.free>4?.86:2.4;
        b.v.multiplyScalar(Math.exp(-damp*dt));
        if(b.free<=4)b.v.addScaledVector(target.sub(b.p),dt*3.1);
        b.p.addScaledVector(b.v,dt);
        b.turn.multiply(new Quaternion().setFromEuler(new Euler(.97*dt,b.free*dt,dt*.58)));
      }else{
        if(dt>0)b.v.subVectors(target,b.p).divideScalar(dt);
        b.p.copy(target);
      }
      if((near||b.free>0)&&ship&&b.p.distanceToSquared(ship.p)<(b.r+ship.r)**2){
        const speed=collide(b,ship,.77);
        if(speed>.09){
          b.free=6.4;
          b.v.clampLength(0,26);
          this.onHit(b.p,{body:b,other:ship,speed,pilot:true});
        }
      }
    }
  }
}

// One roll per contact, never per render frame. A cooldown prevents a resting
// pair or a dense group of rocks from producing a continuous flash.
export class ImpactEffects {
  constructor(random=Math.random){
    this.random=random;
    this.cooldowns=new WeakMap();
    this.last=-Infinity;
    this.hasStruck=false;
  }
  sample(now,point,{body,other,speed=3,pilot=false,tap=false}={}){
    const stone=body?.kind==='rock'||body?.kind==='ore'||other?.kind==='rock'||other?.kind==='ore';
    if(body&&now<(this.cooldowns.get(body)??0))return null;
    if(body)this.cooldowns.set(body,now+.21+this.random()*.19);
    if(now-this.last<.038)return null;
    const direction=new V(0,.2,1), velocity=new V();
    if(body&&other){
      direction.subVectors(body.p,other.p);
      if(direction.lengthSq()<1e-6)direction.set(0,1,0);
      direction.normalize();
      point=body.p.clone().addScaledVector(direction,-body.r);
      if(pilot&&other.v)velocity.copy(other.v).clampLength(0,59).multiplyScalar(.89);
    }
    if(stone&&!tap){
      if(this.hasStruck && this.random()>=clamp(.57+speed*.023,.62,.96))return null;
      this.hasStruck=true;
    }
    this.last=now;
    return {point:point.clone(),direction,velocity,speed,stone,force:clamp(speed/17,.14,1)};
  }
}

export function scatter(impact,random=Math.random){
  const {point,direction,velocity,stone,force}=impact;
  const normal=direction.clone().normalize();
  const u=normal.clone().cross(Math.abs(normal.y)>.9?new V(1,0,0):new V(0,1,0)).normalize();
  const v=normal.clone().cross(u);
  const hot=stone?[0xff721c,0xff8832,0xffca54,0xffe4a5,0xffffff]:[0x92fbff,0x40a1ff,0xe6feff,0xff974a];
  const count=Math.floor((stone?19:8)+random()*(stone?21:10)+force*14);
  return Array.from({length:count},()=>{
    const a=random()*Math.PI*2;
    const out=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a))
      .addScaledVector(normal,random()*1.45-.55).normalize();
    const speed=(.85+random()*4.1)*(.75+force*.66);
    const life=.24+random()*.36+force*.09;
    return {
      p:point.clone().addScaledVector(out,random()*.047),
      direction:out, carry:velocity, speed, life, max:life,
      width:.0065+random()*.013, length:.063+random()*.177,
      color:hot[Math.floor(random()*hot.length)]
    };
  });
}
