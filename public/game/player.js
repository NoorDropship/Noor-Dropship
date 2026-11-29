import * as THREE from "three";
import { resolveCollisions } from "./world.js";

function limb(w, h, d, color) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
  m.geometry.translate(0, -h / 2, 0);
  return m;
}

export function makeCharacter({ robe = 0xf4ecd8, head = 0xd9a06b, hijab = null, cap = null }) {
  const g = new THREE.Group();
  const legL = limb(0.34, 0.75, 0.34, 0x3a3f4a); legL.position.set(-0.2, 0.75, 0); g.add(legL);
  const legR = limb(0.34, 0.75, 0.34, 0x3a3f4a); legR.position.set(0.2, 0.75, 0); g.add(legR);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.6), new THREE.MeshLambertMaterial({ color: robe }));
  body.position.y = 1.32; g.add(body);
  const armL = limb(0.24, 0.95, 0.24, robe); armL.position.set(-0.62, 1.85, 0); g.add(armL);
  const armR = limb(0.24, 0.95, 0.24, robe); armR.position.set(0.62, 1.85, 0); g.add(armR);
  const headM = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.62), new THREE.MeshLambertMaterial({ color: head }));
  headM.position.y = 2.2; g.add(headM);
  if (hijab != null) {
    const drape = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.85, 0.78), new THREE.MeshLambertMaterial({ color: hijab }));
    drape.position.y = 2.22; g.add(drape);
    const veil = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.5, 0.3), new THREE.MeshLambertMaterial({ color: hijab }));
    veil.position.set(0, 1.95, -0.28); g.add(veil);
  } else if (cap != null) {
    const capM = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.16, 8), new THREE.MeshLambertMaterial({ color: cap }));
    capM.position.y = 2.58; g.add(capM);
  }
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.72, 10), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.26, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.05; g.add(shadow);
  return { group: g, legL, legR, armL, armR, body, head: headM };
}

export class Player {
  constructor(scene) {
    this.ch = makeCharacter({ robe: 0xf4f1e6, cap: 0xf4f1e6 });
    this.ch.body.material.color.set(0xf7f4ea);
    scene.add(this.ch.group);
    this.pos = new THREE.Vector3(-8, 0, 6);
    this.yaw = 0; this.speed = 0; this.phase = 0;
    this.run = false; this.calm = 0;
    this.keys = {}; this.joy = { x: 0, y: 0 };
    this.camYaw = Math.PI; this.camPitch = 0.42; this.camDist = 11;
    this.drag = null;
    this.marker = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.7, 16), new THREE.MeshBasicMaterial({ color: 0xffd97a, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    this.marker.rotation.x = -Math.PI / 2; this.marker.position.y = 0.07;
    this.marker.visible = false;
    scene.add(this.marker);
  }
  setMarker(x, z) { this.marker.visible = true; this.marker.position.set(x, 0.07, z); }
  hideMarker() { this.marker.visible = false; }
  update(dt, camera) {
    const k = this.keys;
    let mx = (k["d"] || k["arrowright"] ? 1 : 0) - (k["a"] || k["arrowleft"] ? 1 : 0);
    let mz = (k["s"] || k["arrowdown"] ? 1 : 0) - (k["w"] || k["arrowup"] ? 1 : 0);
    mx += this.joy.x; mz += this.joy.y;
    const len = Math.hypot(mx, mz);
    const run = this.run || k["shift"];
    const base = (run ? 10.5 : 6.2) * (this.calm > 0 ? 1.1 : 1);
    if (len > 0.15) {
      const nx = mx / Math.max(1, len), nz = mz / Math.max(1, len);
      const cy = this.camYaw;
      const wx = nx * Math.cos(cy) - nz * Math.sin(cy);
      const wz = nx * Math.sin(cy) + nz * Math.cos(cy);
      this.pos.x += wx * base * dt;
      this.pos.z += wz * base * dt;
      const targetYaw = Math.atan2(wx, wz);
      let d = targetYaw - this.yaw;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      this.yaw += d * Math.min(1, dt * 12);
      this.phase += dt * (run ? 11 : 7.5);
      this.speed = base;
    } else {
      this.speed = 0;
      this.phase += dt * 1.2;
    }
    resolveCollisions(this.pos);
    const sw = Math.sin(this.phase) * (this.speed > 0 ? 0.55 : 0.05);
    this.ch.legL.rotation.x = sw; this.ch.legR.rotation.x = -sw;
    this.ch.armL.rotation.x = -sw * 0.8; this.ch.armR.rotation.x = sw * 0.8;
    this.ch.group.position.copy(this.pos);
    this.ch.group.rotation.y = this.yaw;

    const cx = this.pos.x - Math.sin(this.camYaw) * this.camDist * Math.cos(this.camPitch);
    const cz = this.pos.z - Math.cos(this.camYaw) * this.camDist * Math.cos(this.camPitch);
    const cy = this.pos.y + 2 + this.camDist * Math.sin(this.camPitch);
    camera.position.lerp(new THREE.Vector3(cx, cy, cz), Math.min(1, dt * 6));
    camera.lookAt(this.pos.x, this.pos.y + 2.2, this.pos.z);
  }
}
