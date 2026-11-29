import * as THREE from "three";
import { makeCharacter } from "./player.js";
import { resolveCollisions, colliders } from "./world.js";

const ROBES = [0xe8e0cf, 0xdcd2be, 0xcfd6c4, 0xd9c9b0, 0xbfc6d4, 0xe6d8b8];
const HIJABS = [0x7a4a6f, 0x3f5d7a, 0x5a7a4a, 0x8a5a3a, 0x4a4a52, 0x9a6a8a, 0x2f5f5f];
const CAPS = [0xf4f1e6, 0xd9a441, 0x8a2f2f, 0x3a3f4a];

export class NPC {
  constructor(scene, kind, x, z, opts = {}) {
    this.kind = kind;
    const rnd = (a) => a[Math.floor(Math.random() * a.length)];
    if (kind === "woman") this.ch = makeCharacter({ robe: 0x8a8072 + Math.floor(Math.random() * 0x101010), hijab: rnd(HIJABS) });
    else if (kind === "boy") this.ch = makeCharacter({ robe: 0x7a9ac0, cap: rnd(CAPS) });
    else if (kind === "thief") this.ch = makeCharacter({ robe: 0x3a3f35, cap: null });
    else if (kind === "worker") this.ch = makeCharacter({ robe: 0xc08040, cap: 0xf4f1e6 });
    else this.ch = makeCharacter({ robe: rnd(ROBES), cap: rnd(CAPS) });
    this.ch.group.position.set(x, 0, z);
    scene.add(this.ch.group);
    this.pos = new THREE.Vector3(x, 0, z);
    this.yaw = Math.random() * Math.PI * 2;
    this.phase = Math.random() * 10;
    this.state = "idle";
    this.frozen = false;
    this.timer = Math.random() * 3;
    this.target = null;
    this.speed = kind === "thief" ? 8.4 : kind === "boy" ? 3.4 : 2.6;
    this.home = new THREE.Vector3(x, 0, z);
    this.facing = new THREE.Vector3(0, 0, 1);
    this.line = opts.line || null;
    this.name = opts.name || null;
    this.markerColor = opts.marker || null;
    if (this.markerColor) {
      this.marker = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.82, 16), new THREE.MeshBasicMaterial({ color: this.markerColor, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
      this.marker.rotation.x = -Math.PI / 2;
      this.marker.position.set(x, 0.07, z);
      scene.add(this.marker);
    }
    this.carried = opts.carried || null;
  }
  setMarkerColor(c) {
    if (this.marker) { this.marker.material.color.set(c); this.markerColor = c; }
  }
  hideMarker() { if (this.marker) this.marker.visible = false; }
  walkTo(x, z, dt, speedScale = 1) {
    const dx = x - this.pos.x, dz = z - this.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.4) return true;
    const sp = this.speed * speedScale;
    this.pos.x += (dx / d) * sp * dt;
    this.pos.z += (dz / d) * sp * dt;
    this.yaw = Math.atan2(dx, dz);
    this.phase += dt * 7;
    this.state = "walk";
    return false;
  }
  update(dt, t) {
    if (!this.frozen) {
      if (this.state === "walk" && this.target) {
      const done = this.walkTo(this.target.x, this.target.z, dt);
      if (done) { this.target = null; this.state = "idle"; this.timer = 1 + Math.random() * 3; }
      } else {
        this.timer -= dt;
        if (this.timer <= 0) {
          this.timer = 2 + Math.random() * 5;
          const a = Math.random() * Math.PI * 2;
          const r = 8 + Math.random() * 18;
          this.target = { x: this.home.x + Math.cos(a) * r, z: this.home.z + Math.sin(a) * r };
          this.state = "walk";
        }
      }
    }
    resolveCollisions(this.pos, 0.7);
    const walking = this.state === "walk";
    const sw = Math.sin(this.phase) * (walking ? 0.5 : 0.04);
    this.ch.legL.rotation.x = sw; this.ch.legR.rotation.x = -sw;
    this.ch.armL.rotation.x = -sw * 0.7; this.ch.armR.rotation.x = sw * 0.7;
    this.ch.group.position.copy(this.pos);
    this.ch.group.rotation.y = this.yaw;
    if (this.marker) this.marker.position.set(this.pos.x, 0.07, this.pos.z);
  }
  distTo(p) { return Math.hypot(this.pos.x - p.x, this.pos.z - p.z); }
}

export class NPCManager {
  constructor(scene, zones) {
    this.scene = scene;
    this.npcs = [];
    this.thief = null;
    this.thiefTimer = 70 + Math.random() * 60;
    this.onThiefCaught = null;
    this.onThiefEscaped = null;
    const spots = [];
    for (let i = 0; i < 60; i++) {
      const x = -170 + Math.random() * 340, z = -170 + Math.random() * 300;
      let ok = true;
      for (const c of colliders) if (Math.abs(x - c.x) < c.hw + 2 && Math.abs(z - c.z) < c.hd + 2) { ok = false; break; }
      if (ok) spots.push([x, z]);
    }
    spots.forEach(([x, z], i) => {
      const r = Math.random();
      const kind = r < 0.42 ? "man" : r < 0.78 ? "woman" : "boy";
      this.npcs.push(new NPC(scene, kind, x, z));
    });
    this.elder = new NPC(scene, "man", zones.elder.x, zones.elder.z, { marker: 0xffd97a, name: "elder" });
    this.npcs.push(this.elder);
    this.hungry = new NPC(scene, "man", zones.hungry.x, zones.hungry.z, { marker: 0xffd97a, name: "hungry" });
    this.hungry.ch.body.material.color.set(0x9a8a7a);
    this.npcs.push(this.hungry);
    this.merchant = new NPC(scene, "woman", zones.merchant.x, zones.merchant.z, { marker: 0xffd97a, name: "merchant" });
    this.npcs.push(this.merchant);
    this.stranger = new NPC(scene, "woman", 0, 0, { name: "stranger" });
    this.stranger.hideMarker();
    this.stranger.ch.group.visible = false;
    this.npcs.push(this.stranger);
    this.workers = [];
    for (let i = 0; i < 3; i++) {
      const w = new NPC(scene, "worker", zones.workers.x + 6 + i * 7, zones.workers.z + 8 + (i % 2) * 3, { marker: 0xffd97a, name: "worker" });
      this.workers.push(w);
      this.npcs.push(w);
    }
  }
  spawnThief(playerPos) {
    if (this.thief) return;
    const a = Math.random() * Math.PI * 2;
    const th = new NPC(this.scene, "thief", playerPos.x + Math.cos(a) * 14, playerPos.z + Math.sin(a) * 14, {});
    this.thief = th;
    this.npcs.push(th);
  }
  catchThief() {
    if (!this.thief) return null;
    const th = this.thief;
    this.scene.remove(th.ch.group);
    if (th.marker) this.scene.remove(th.marker);
    this.npcs = this.npcs.filter((n) => n !== th);
    this.thief = null;
    return th;
  }
  update(dt, t, playerPos, quests) {
    for (const n of this.npcs) {
      if (n === this.thief) continue;
      n.update(dt, t);
    }
    if (this.thief) {
      const th = this.thief;
      const dx = th.pos.x - playerPos.x, dz = th.pos.z - playerPos.z;
      const d = Math.hypot(dx, dz) || 1;
      let tx = th.pos.x + (dx / d) * 2, tz = th.pos.z + (dz / d) * 2;
      th.pos.x = Math.max(-250, Math.min(250, tx));
      th.pos.z = Math.max(-250, Math.min(250, tz));
      th.yaw = Math.atan2(dx, dz);
      th.phase += dt * 12;
      th.state = "walk";
      const sw = Math.sin(th.phase) * 0.6;
      th.ch.legL.rotation.x = sw; th.ch.legR.rotation.x = -sw;
      th.ch.armL.rotation.x = -sw; th.ch.armR.rotation.x = sw;
      th.ch.group.position.copy(th.pos);
      th.ch.group.rotation.y = th.yaw;
      if (!th.marker) {
        th.marker = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.82, 16), new THREE.MeshBasicMaterial({ color: 0xe07a7a, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
        th.marker.rotation.x = -Math.PI / 2;
        this.scene.add(th.marker);
      }
      th.marker.position.set(th.pos.x, 0.07, th.pos.z);
      if (Math.hypot(th.pos.x, th.pos.z) > 240) {
        this.catchThief();
        if (this.onThiefEscaped) this.onThiefEscaped();
      }
    } else {
      this.thiefTimer -= dt;
      if (this.thiefTimer <= 0 && quests && !quests.thiefActive()) {
        this.thiefTimer = 90 + Math.random() * 80;
        this.spawnThief(playerPos);
        if (this.onThiefSpawn) this.onThiefSpawn();
      }
    }
  }
  nearest(pos, maxD, filter = null) {
    let best = null, bd = maxD;
    for (const n of this.npcs) {
      if (filter && !filter(n)) continue;
      const d = n.distTo(pos);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }
}
