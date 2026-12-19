import { Vector3 as V, Plane, Sphere, Raycaster } from './assets/three.module.js?v=ce1fa418de16';
import { clamp } from './universe.js?v=8bb4d1a95590';

const rel = new V(), diff = new V();
// Radii and velocities are measured in the same world as the ship.
export function collide(a, b, bounce = .78) {
  const r = a.r + b.r;
  diff.subVectors(a.p, b.p);
  const d2 = diff.lengthSq();
  if (d2 >= r * r) return 0;
  const dist = Math.sqrt(d2);
  if (dist < .00001) diff.set(1, 0, 0);
  else diff.divideScalar(dist);
  const ia = a.invMass || 0, ib = b.invMass || 0, sum = ia + ib;
  if (sum === 0) return 0;
  const move = (r - dist + .0001) / sum;
  a.p.addScaledVector(diff, move * ia);
  if (ib) b.p.addScaledVector(diff, -move * ib);
  rel.copy(a.v);
  if (b.v) rel.sub(b.v);
  const speed = -rel.dot(diff);
  if (speed <= 0) return 0;
  const impulse = (1 + bounce) * speed / sum;
  a.v.addScaledVector(diff, ia * impulse);
  if (ib) b.v.addScaledVector(diff, -ib * impulse);
  return speed;
}

export function populate(view) {
  // The innermost debris field has layers at launch and along the flight corridor.
  const items = view.portrait ? [
    ['probe',.151,.217,15,.026], ['bot',.204,.727,6.2,.033],
    ['ore',.009,.712,6.1,.036], ['rock',.982,.575,10,.022],
    ['crate',.383,.5,13,.016], ['rock',.58,.111,18,.011],
    ['ore',.89,.165,32,.011], ['crate',.467,.59,21,.012],
    ['rock',.065,.439,22,.014], ['probe',.644,.356,27,.011]
  ] : [
    ['probe',.129,.241,13,.039], ['bot',.864,.694,6.3,.051],
    ['ore',.027,.783,5.3,.085], ['rock',.997,.817,5.5,.089],
    ['crate',.376,.485,11,.021], ['rock',.787,.16,15,.016],
    ['ore',.071,.378,19,.017], ['crate',.452,.562,11.7,.016],
    ['rock',.247,.787,15,.025], ['probe',.614,.48,23,.016],
    ['ore',.935,.526,14,.022], ['rock',.091,.722,12,.016],
    ['rock',.343,.443,20,.008], ['rock',.347,.125,32,.009]
  ];
  const objects = items.map(([kind, u, v, depth, size], i) => {
    const height = 2 * view.tan * depth;
    const p = new V((u - .5) * height * view.a, (.5 - v) * height, -depth);
    const r = height * size * (view.portrait ? 1 : clamp(view.a / 1.5, .83, 1.14));
    return { kind, p, home: p.clone(), r, v: new V(), angle: i * 2.13,
      invMass: 1 / ((.28 + r) ** 2), spin: 0, phase: i * 7.36, rest: 0 };
  });
  // A pair of loose stones crosses the launch corridor, so a straight flight
  // can encounter debris before reaching the more distant belt.
  for(const [x,y,z,r] of [[-.31,-.31,-13.45,.273],[.325,.26,-21,.291]]){
    const p=new V(x,-view.lift+y,z);
    objects.push({kind:'rock',p,home:p.clone(),r,v:new V(),invMass:3.1,
      angle:z,spin:0,phase:-z,rest:0});
  }
  return objects;
}

function pointerRay(camera, x, y, view) {
  const cast = new Raycaster();
  cast.setFromCamera({x: x / view.w * 2 - 1, y: 1 - y / view.h * 2}, camera);
  return cast.ray;
}

export class Debris {
  constructor(system, onHit) {
    this.bodies = system.bodies;
    this.items = populate(system.view);
    this.onHit = onHit;
    this.held = null;
    this.time = 0;
  }

  pick(camera, view, x, y) {
    const ray = pointerRay(camera, x, y, view);
    let order = Infinity, item = null;
    const sphere = new Sphere(), hit = new V();
    for (const b of [...this.bodies, ...this.items]) {
      const minSize = 20 * camera.position.distanceTo(b.p) / (view.h * camera.projectionMatrix.elements[5]);
      sphere.set(b.p, b.kind ? Math.max(b.r * 1.1, minSize) : b.r);
      if (ray.intersectSphere(sphere, hit)) {
        const d = ray.origin.distanceToSquared(hit);
        if (d < order) { item = b.kind ? b : null; order = d }
      }
    }
    return item;
  }

  grab(item, camera, view, x, y) {
    const plane = new Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new V()), item.p);
    const at = pointerRay(camera, x, y, view).intersectPlane(plane, new V());
    if (!at) return;
    item.v.setScalar(0);
    this.held = { item, plane, delta: item.p.clone().sub(at), goal: item.p.clone() };
  }

  move(camera, view, x, y) {
    if (!this.held) return;
    const {plane, goal, delta} = this.held;
    const pt = pointerRay(camera, x, y, view).intersectPlane(plane, new V());
    if (pt) goal.copy(pt).add(delta);
  }

  drop(cancel = false) {
    if (!this.held) return;
    const {item, goal} = this.held;
    if (cancel) item.v.setScalar(0);
    else {
      item.v.addScaledVector(goal.clone().sub(item.p), 7).clampLength(0, 17);
      item.spin = Math.min(6, item.v.length() * .82);
      item.rest = 3.5;
    }
    this.held = null;
  }

  step(dt, ship, interrupt=true, still=false) {
    if(!still)this.time += dt;
    const spring = new V();
    for (const b of this.items) {
      const grabbed = b === this.held?.item;
      if (grabbed) {
        spring.subVectors(this.held.goal, b.p).multiplyScalar(26).clampLength(0, 42);
        b.v.lerp(spring, 1 - Math.exp(-dt * 35));
      } else {
        b.rest -= dt;
        const t = this.time + b.phase;
        spring.set(Math.cos(t * .64), Math.sin(t * 1.14), Math.sin(t * .68))
          .multiplyScalar(b.r * .21).add(b.home).sub(b.p);
        const returning = b.rest <= 0;
        b.v.multiplyScalar(Math.exp(-dt * (returning ? 1.14 : .66)));
        b.v.addScaledVector(spring, dt * (returning ? .73 : .085)).clampLength(0, 23);
      }
      b.p.addScaledVector(b.v, dt);
      b.spin *= Math.exp(-dt * 1.2);
      b.angle += dt * (still?0:(b.kind === 'bot' ? 0 : .14) + b.spin);
      const hit = other => {
        const speed = collide(b, other, other === ship ? .66 : .75);
        if (speed < (other===ship?.1:.72)) return;
        b.spin = clamp(speed * .8, 0, 7);
        b.rest = 2.65;
        if (other===ship && interrupt)ship.v.multiplyScalar(.83);
        if (speed>1.7||other===ship)this.onHit(b.p,{body:b,other,speed,pilot:other===ship});
      };
      for (const p of this.bodies) hit(p);
      if (ship) hit(ship);
    }
    for (let i = 0; i < this.items.length; i++) {
      for (let j = i + 1; j < this.items.length; j++) {
        const a = this.items[i], b = this.items[j];
        const speed = collide(a, b);
        if (speed > 1.4) {
          a.spin = -speed * .5; b.spin = speed * .5; a.rest = b.rest = 2;
          this.onHit(b.p,{body:b,other:a,speed});
        }
      }
    }
  }
}
