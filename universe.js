import { Vector3 as V, Quaternion, Euler, Ray, Sphere, PerspectiveCamera, CatmullRomCurve3 } from './assets/three.module.js?v=ce1fa418de16';

const TAU = 2 * Math.PI, UP = new V(0, 1, 0);
export const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
const follow = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
const rot = (pitch, yaw, roll = 0) => new Quaternion().setFromEuler(new Euler(pitch, yaw, roll, 'YXZ'));
export const HOBBIES = 5, SUN = 6, MOON = 7;
export const TURN = 1.27, CRUISE = 11, BOOST = 28;

export function framing(w, h) {
  const a = w / h;
  const portrait = a <= 1.1 && !(h <= 550 && a > 1);
  const stacked = (a <= 1.1 || w <= 700) && !(h <= 550 && a > 1);
  const tan = portrait ? .77 : .51 * clamp((1.64 / a) ** .5, .97, 1.23);
  const boom = portrait ? Math.max(3.5, 1.75 / a) : 3.42;
  const lift = boom * 2 * tan * (portrait ? .23 : .226);
  return { w, h, a, portrait, stacked, tan, boom, lift, fov: Math.atan(tan) * 360 / Math.PI };
}

// Authored in world units. Two launch arrangements keep all destinations in view
// on tall and wide screens. Once under way, the whole system stays in place.
export function buildSystem(view) {
  const {a, portrait, tan} = view;
  const spread = portrait ? clamp(a / .55, .76, 1.92) : clamp(a * tan / .867, .71, 1.28);
  const size = portrait ? clamp((a / .55) ** .55, .79, 1.24) : clamp((a / 1.7) ** .25, .89, 1.09);
  const coords = portrait ? [
    [-5.09, 5.03, -20, 2.17], [-1.72, 30.55, -64, 3.65], [19.96, 27.31, -85, 4.57],
    [7.43, .93, -37, 3.28], [7.09, -7.33, -29, 2.38],
    [-4.26, -1.32, -18, 1.48], [-2.64, 7.2, -53, 3.0]
  ] : [
    [-10.5, -.12, -20, 2.48], [-16.4, 16.52, -64, 3.86], [10.45, 18.85, -85, 4.56],
    [19.9, 4.7, -37, 3.98], [9.65, -4.45, -29, 2.13],
    [-5.06, -2.7, -18, 1.23], [-2.07, 2.89, -53, 3.09]
  ];
  const bodies = coords.map(([x, y, z, r], id) => ({
    id, p: new V(x * spread, y * (portrait ? 1 : tan / .51), z), r: r * size,
    yaw: 0, pitch: 0, phase: [.38, 2.13, .2, 1.49, .1, .64, 0][id]
  }));
  const sun = bodies[SUN], planets = bodies.slice(0, SUN);
  for (const b of planets) {
    const radius = b.p.clone().sub(sun.p);
    const tangent = new V(.055, 1, .235 + b.id * .036).cross(radius).setLength(radius.length());
    b.path = Array.from({ length: 256 }, (_, j) => {
      const a = j * TAU / 256;
      return sun.p.clone().addScaledVector(radius, Math.cos(a)).addScaledVector(tangent, Math.sin(a));
    });
  }
  return { planets, sun, bodies, home: new V(0, -view.lift, -view.boom), view };
}

export function orbitShape(id, view) {
  const radius = id === 3 ? 2.53 : 2.16;
  const tilt = view.stacked ? Math.acos(clamp(.117 / (radius * .144 * view.a), .605, .68)) : .72;
  return { radius, tilt, bank: [ .21, -.18, -.13, .28, -.14, -.19 ][id] * (view.stacked ? .32 : 1) };
}

export function moonOffset(orbit, angle, scale, out = new V()) {
  const x = Math.cos(angle) * orbit.radius * scale, y = Math.sin(angle) * orbit.radius * scale;
  const z = y * Math.sin(orbit.tilt), dy = y * Math.cos(orbit.tilt);
  const s = Math.sin(orbit.bank), c = Math.cos(orbit.bank);
  return out.set(x * c - dy * s, x * s + dy * c, z);
}

export function gallery(planet, view) {
  const {a, stacked} = view;
  const ring = planet.id === 3;
  const size = stacked ? Math.min(ring ? .058 : .069, (ring ? .134 : .148) * a)
                       : Math.min(ring ? .112 : .135, (ring ? .074 : .086) * a);
  const tan = stacked ? .85 : .7;
  const d = planet.r * Math.hypot(1, 1 / (2 * size * tan));
  const q = rot(-.02, [ .12, -.12, .06, -.08, .12, .1 ][planet.id]);
  const p = new V(0, 0, d).applyQuaternion(q).add(planet.p);
  return { p, q, fov: Math.atan(tan) * 360 / Math.PI,
           x: stacked ? .5 : (view.w > 1080 ? .267 : .255), y: stacked ? .286 : .507 };
}

export function setCamera(camera, pose, view) {
  camera.position.copy(pose.p);
  camera.quaternion.copy(pose.q);
  camera.fov = pose.fov;
  camera.setViewOffset(view.w, view.h, (.5 - pose.x) * view.w, (.5 - pose.y) * view.h, view.w, view.h);
  camera.updateMatrixWorld(true);
}

// All DOM hit targets, including moons, use the same frustum as WebGL.
const eye = new V();
export function project(camera, body, view) {
  eye.copy(body.p).applyMatrix4(camera.matrixWorldInverse);
  const d = -eye.z;
  if (d < camera.near || d > camera.far) return null;
  eye.applyMatrix4(camera.projectionMatrix);
  const r = view.h * camera.projectionMatrix.elements[5] * .5 * body.r /
            Math.sqrt(Math.max(.0001, d * d - body.r * body.r));
  return { x: (1 + eye.x) * view.w / 2, y: (1 - eye.y) * view.h / 2, d, r };
}

export function blocked(camera, target, obstacles) {
  const dir = target.p.clone().sub(camera.position);
  const distance = dir.length();
  const cast = new Ray(camera.position, dir.normalize()), hit = new V();
  return obstacles.some(b => b !== target &&
    cast.intersectSphere(new Sphere(b.p, b.r), hit) && camera.position.distanceTo(hit) < distance - target.r);
}

function aim(from, to) {
  const dir = to.clone().sub(from).normalize();
  return rot(Math.asin(clamp(dir.y, -.98, .98)), Math.atan2(-dir.x, -dir.z));
}

// Route around solid bodies. Test the spline itself, not just its control polygon.
export function route(from, to, bodies, padding = .85) {
  const points = [from.clone(), to.clone()];
  let curve;
  for (let iter = 0; iter < 14; iter++) {
    curve = new CatmullRomCurve3(points);
    const sectors = points.length - 1, sample = new V();
    let worst = 0, obstacle, index, closest;
    const n = Math.max(96, 40 * sectors);
    for (let j = 1; j < n; j++) {
      curve.getPoint(j / n, sample);
      for (const b of bodies) {
        const radius = b.r * 1.14 + padding;
        const gap = radius - b.p.distanceTo(sample);
        if (gap > worst && from.distanceTo(b.p) >= radius && to.distanceTo(b.p) >= radius) {
          worst = gap; obstacle = b; index = Math.floor(j / n * sectors); closest = sample.clone();
        }
      }
    }
    if (!obstacle) break;
    const dir = closest.sub(obstacle.p);
    if (dir.length() < .01) {
      dir.subVectors(points[index + 1], points[index]).cross(UP);
      if (!dir.lengthSq()) dir.set(1, 0, 0);
    }
    const waypoint = obstacle.p.clone().add(dir.setLength(obstacle.r * 1.31 + padding + 1.04));
    points.splice(index + 1, 0, waypoint);
  }
  return curve;
}

function chase(ship, view, drift, orbit = {x:0,y:0,z:1}) {
  const q = rot(ship.pitch, ship.yaw, ship.bank * .118);
  q.multiply(rot(orbit.y, orbit.x));
  const p = new V(drift.x - ship.bank * .22, view.lift + drift.y, view.boom + ship.thrust * .27)
    .multiplyScalar(orbit.z).applyQuaternion(q).add(ship.p);
  return { p, q, fov: view.fov + ship.thrust * 4.8, x: .5, y: .5 };
}

function mixShot(a, b, k) {
  return { p: a.p.clone().lerp(b.p, k), q: a.q.clone().slerp(b.q, k),
    x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, fov: a.fov + (b.fov - a.fov) * k };
}

function mount(shot, pivot) {
  return { ...shot, p: shot.p.clone().sub(pivot).applyQuaternion(shot.q.clone().invert()) };
}

// Blend the boom in ship-local coordinates. A turn through 180° then sweeps
// around the pilot instead of passing through the cockpit or losing the ship.
function transit(f, ship, view, stop, raw, returning) {
  const end = mount(stop, f.dest.p);
  const cruise = {p:new V(0, view.lift, view.boom+ship.thrust*.43), q:f.heading,
                  x:.5, y:.5, fov:view.fov+ship.thrust*5};
  const rig = returning ? mixShot(f.mount, end, smooth(raw)) :
    raw < .45 ? mixShot(f.mount, cruise, smooth(raw / .42)) :
    mixShot(cruise, end, smooth((raw - .54) / .46));
  rig.p.applyQuaternion(rig.q).add(ship.p);
  return rig;
}

function shortenBoom(shot, pivot, bodies) {
  const arm = shot.p.clone().sub(pivot);
  let distance = arm.length();
  if (!distance) return;
  arm.normalize();
  for (const b of bodies) {
    const to = b.p.clone().sub(pivot), axial = to.dot(arm);
    if (axial <= 0 || axial > distance + b.r + 1) continue;
    const radius = b.r * 1.1 + .22;
    const sq = radius * radius - (to.lengthSq() - axial * axial);
    if (sq <= 0) continue;
    distance = Math.min(distance, Math.max(1.25, axial - Math.sqrt(sq)));
  }
  shot.p.copy(pivot).addScaledVector(arm, distance);
}

function park(b) {
  const p = new V(b.id === 3 ? 1.68 : 1.42, -2.28, .18).multiplyScalar(b.r).add(b.p);
  return { p, q: rot(.28, .94, -.11) };
}

export class Pilot {
  constructor(system) {
    this.system = system;
    this.view = system.view;
    this.camera = new PerspectiveCamera(55, this.view.a, .045, 860);
    this.ship = { p: system.home.clone(), v: new V(), q: new Quaternion(), yaw: 0, pitch: 0,
                  bank: 0, thrust: 0, r: .46 };
    this.mode = 'free';
    this.departed = false;
    this.focus = -1;
    this.drift = new V();
    this.orbit = new V(0,0,1);
    this.time = 0;
    this.detail = 0;
    this.shot = chase(this.ship, this.view, this.drift);
    setCamera(this.camera, this.shot, this.view);
  }

  start(id, reduce = false) {
    const {ship, view, system} = this;
    const back = id < 0;
    const world = system.planets[id];
    const dest = back ? { p: new V(0, -view.lift, -view.boom), q: new Quaternion() } : park(world);
    const shot = back ? {p: new V(), q: new Quaternion(), fov: view.fov, x: .5, y: .5} : gallery(world, view);
    const course = route(ship.p, dest.p, system.bodies);
    const length = course.getLength();
    this.flight = {
      mount: mount(this.shot, ship.p), endShot: shot, dest, course,
      duration: reduce ? .01 : (back ? 1.08 : clamp(.99 + length / 91, 1.12, 2.36)),
      age: 0, previous: ship.q.clone(), fromDetail: this.detail,
      heading: aim(ship.p, dest.p)
    };
    this.mode = back ? 'return' : 'auto';
    this.focus = id;
    this.drift.set(0, 0, 0);
    this.orbit.set(0, 0, 1);
  }

  step(dt, input = {}, reduce = false) {
    const {ship, system, view} = this;
    let event;
    this.time += reduce ? 0 : dt;
    if (this.mode === 'free') {
      const {turn = 0, tilt = 0, rise = 0, power = 0, boost = false, brake = false} = input;
      if (turn || tilt || rise || power) this.departed = true;
      ship.yaw -= turn * TURN * dt;
      ship.pitch = clamp(ship.pitch + tilt * .93 * dt, -1.4, 1.4);
      ship.bank = follow(ship.bank, turn * (reduce ? .15 : .49), 5.8, dt);
      ship.q.copy(rot(ship.pitch, ship.yaw, -ship.bank));
      const speed = boost ? BOOST : CRUISE;
      const desired = new V(0, 0, -power).applyQuaternion(ship.q);
      desired.y += rise * .8;
      desired.clampLength(0, 1).multiplyScalar(brake ? 0 : speed);
      ship.v.lerp(desired, 1 - Math.exp(-dt * (brake ? 13 : desired.lengthSq() ? 3.9 : 2.3)));
      if (ship.v.lengthSq() < .0001) ship.v.setScalar(0);
      ship.p.addScaledVector(ship.v, dt);
      ship.thrust = follow(ship.thrust, clamp(ship.v.length() / BOOST), 6, dt);
      for (const b of system.planets) {
        if (ship.p.distanceTo(b.p) < b.r * 1.52 + 1.06) {
          event = {type: 'approach', id: b.id};
          break;
        }
      }
      const dir = ship.p.clone().sub(system.sun.p), distance = dir.length();
      if (distance < system.sun.r + 1.6) {
        dir.normalize();
        ship.p.copy(system.sun.p).addScaledVector(dir, system.sun.r + 1.62);
        ship.v.addScaledVector(dir, Math.max(0, -1.6 * ship.v.dot(dir)));
        event = {type:'bump', p:ship.p.clone()};
      }
      if (distance > 128) event = {type: 'boundary'};
      const level = reduce || this.departed ? 0 : 1;
      this.drift.x = follow(this.drift.x, level * ((input.mx || 0) * .29 + .09 * Math.sin(.38 * this.time)), 3.8, dt);
      this.drift.y = follow(this.drift.y, level * ((input.my || 0) * .16 + .052 * Math.sin(this.time * .57)), 3.8, dt);
      if (input.look) {
        this.orbit.x = input.look.x;
        this.orbit.y = clamp(input.look.y,-1.37,1.32);
      } else {
        this.orbit.x = follow(this.orbit.x, 0, 5.2, dt);
        this.orbit.y = follow(this.orbit.y, 0, 5.2, dt);
      }
      this.orbit.z = follow(this.orbit.z, clamp(input.zoom ?? 1,.79,1.64), 5.5, dt);
      this.shot = chase(ship, view, this.drift, this.orbit);
    } else if (this.mode === 'visit') {
      this.shot = gallery(system.planets[this.focus], view);
    } else {
      const f = this.flight, returning = this.mode === 'return';
      const raw = clamp((f.age += dt) / f.duration);
      const t = smooth(raw), fade = smooth((raw - .57) / .43);
      const last = ship.p.clone();
      f.course.getPointAt(t, ship.p);
      ship.v.subVectors(ship.p, last).multiplyScalar(dt > 0 ? 1 / dt : 0);
      ship.thrust = Math.sin(Math.PI * raw);
      const target = f.course.getPointAt(Math.min(t + .033, 1));
      const facing = returning ? f.dest.q : aim(ship.p, target);
      ship.q.copy(f.previous).slerp(facing, smooth(raw * 3.9)).slerp(f.dest.q, fade);
      ship.bank = 0;
      this.detail = returning ? (1 - t) * f.fromDetail : (1 - smooth(raw * 3)) * f.fromDetail + fade;
      const stop = returning ? f.endShot : gallery(system.planets[this.focus], view);
      this.shot = transit(f, ship, view, stop, raw, returning);
      if (raw >= 1) {
        ship.p.copy(f.dest.p);ship.q.copy(f.dest.q);ship.v.setScalar(0);
        ship.thrust = ship.pitch = ship.yaw = ship.bank = 0;
        this.mode = returning ? 'free' : 'visit';
        this.detail = returning ? 0 : 1;
        this.departed = false;
        event = {type: returning ? 'home' : 'land', id: this.focus};
        this.shot = stop;
      }
    }
    shortenBoom(this.shot, ship.p, system.bodies);
    setCamera(this.camera, this.shot, view);
    return event;
  }
}
