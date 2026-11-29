import * as THREE from "three";

const COL = {
  ground: 0xd8c9a3, road: 0x8f8778, sidewalk: 0xcfc3a4, water: 0x3e7fa5,
  sand: 0xe4d29b, trunk: 0x7a5a3a, leaf: 0x5f9e52, palm: 0x6aa84f,
  lamp: 0xfff2c8, dune: 0xdfce96,
};
const BUILD_COLORS = [0xd9b38c, 0xc98d6b, 0xbfae8f, 0xe0c9a6, 0xa8b5a2, 0xd6c1e0, 0xc4d0e2, 0xe6b8a2];

export const colliders = [];
export const zones = {
  mosque: { x: 0, z: -30, r: 24 },
  home: { x: -16, z: 30 },
  chest: { x: -13.5, z: 26 },
  marketStall: { x: 118, z: 12 },
  hungry: { x: 152, z: -34 },
  elder: { x: 108, z: 42 },
  elderDest: { x: 14, z: -12 },
  merchant: { x: 92, z: -6 },
  universityGate: { x: 58, z: -148 },
  secretDoor: { x: -44, z: -112 },
  pier: { x: 0, z: 182 },
  well: { x: -158, z: 112 },
  workers: { x: -108, z: -98 },
};
export const lamps = [];
let water = null, trashMeshes = [];

function windowTex(hex) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#" + hex.toString(16).padStart(6, "0");
  g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    g.fillStyle = Math.random() < 0.8 ? "#5b6470" : "#ffe9a8";
    g.fillRect(14 + x * 28, 12 + y * 30, 14, 18);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

function box(w, h, d, color, x, y, z, tex = null) {
  const mat = tex ? new THREE.MeshLambertMaterial({ map: tex }) : new THREE.MeshLambertMaterial({ color });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}
function addCollider(x, z, hw, hd) { colliders.push({ x, z, hw, hd }); }

function tree(x, z, s = 1) {
  const g = new THREE.Group();
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 4 * s, 6), new THREE.MeshLambertMaterial({ color: COL.trunk }));
  tr.position.y = 2 * s; g.add(tr);
  const lv = new THREE.Mesh(new THREE.SphereGeometry(2.6 * s, 7, 6), new THREE.MeshLambertMaterial({ color: COL.leaf }));
  lv.position.y = 4.8 * s; lv.scale.y = 1.15; g.add(lv);
  g.position.set(x, 0, z);
  return g;
}
function palm(x, z) {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 2.2, 5), new THREE.MeshLambertMaterial({ color: COL.trunk }));
    seg.position.set(i * 0.28, 1 + i * 2.0, 0);
    seg.rotation.z = -0.09 * i;
    g.add(seg);
  }
  for (let i = 0; i < 6; i++) {
    const fr = new THREE.Mesh(new THREE.ConeGeometry(0.55, 4.4, 4), new THREE.MeshLambertMaterial({ color: COL.palm }));
    fr.position.set(1.15, 10.6, 0);
    fr.rotation.z = Math.PI / 2 - 0.5;
    fr.rotation.y = (i / 6) * Math.PI * 2;
    g.add(fr);
  }
  g.position.set(x, 0, z);
  return g;
}
function lamp(x, z) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 5.4, 5), new THREE.MeshLambertMaterial({ color: 0x4a525c }));
  pole.position.y = 2.7; g.add(pole);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), new THREE.MeshLambertMaterial({ color: COL.lamp, emissive: 0x000000 }));
  bulb.position.y = 5.6; g.add(bulb);
  lamps.push(bulb);
  g.position.set(x, 0, z);
  return g;
}

function building(x, z, w, d, h, color) {
  const tex = windowTex(color);
  const b = box(w, h, d, color, x, h / 2, z, tex);
  return b;
}

function mosque() {
  const g = new THREE.Group();
  const stone = 0xe8dcc0, domeC = 0x2f9e8f, trim = 0xd9a441;
  g.add(box(34, 9, 22, stone, 0, 4.5, 0));
  addCollider(0, 0, 17, 11);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(7, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: domeC }));
  dome.position.y = 9; g.add(dome);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.8, 3.4, 6), new THREE.MeshLambertMaterial({ color: trim }));
  spire.position.y = 17.4; g.add(spire);
  for (const mx of [-19, 19]) {
    const min = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 22, 8), new THREE.MeshLambertMaterial({ color: stone }));
    min.position.set(mx, 11, 0); g.add(min);
    addCollider(mx, 0, 2, 2);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2, 3.6, 8), new THREE.MeshLambertMaterial({ color: domeC }));
    cap.position.set(mx, 23.8, 0); g.add(cap);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.5, 6, 5), new THREE.MeshLambertMaterial({ color: trim }));
    tip.position.set(mx, 26, 0); g.add(tip);
  }
  const court = new THREE.Mesh(new THREE.PlaneGeometry(30, 24), new THREE.MeshLambertMaterial({ color: 0xe2d5b8 }));
  court.rotation.x = -Math.PI / 2; court.position.set(0, 0.03, 19); g.add(court);
  for (const px of [-8, 0, 8]) g.add(box(1.2, 5, 1.2, stone, px, 2.5, 27));
  g.add(box(20, 1.2, 1.2, stone, 0, 5.4, 27));
  const fountain = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 1, 10), new THREE.MeshLambertMaterial({ color: 0x9fb8c8 }));
  fountain.position.set(0, 0.5, 21); g.add(fountain);
  const wt = new THREE.Mesh(new THREE.CircleGeometry(2.3, 10), new THREE.MeshLambertMaterial({ color: COL.water }));
  wt.rotation.x = -Math.PI / 2; wt.position.set(0, 1.03, 21); g.add(wt);
  addCollider(0, 21, 3, 3);
  g.position.set(0, 0, -30);
  return g;
}

function stall(x, z, cloth) {
  const g = new THREE.Group();
  g.add(box(4.6, 0.3, 2.6, 0x8a6b48, 0, 1.1, 0));
  for (const [cx, cz] of [[-2, -1], [2, -1], [-2, 1], [2, 1]]) g.add(box(0.24, 2.4, 0.24, 0x7a5a3a, cx, 1.2, cz));
  const top = box(5.4, 0.16, 3.4, cloth, 0, 2.9, 0);
  g.add(top);
  g.position.set(x, 0, z);
  addCollider(x, z, 2.6, 1.6);
  return g;
}

function house(x, z, rot = 0) {
  const g = new THREE.Group();
  const c = BUILD_COLORS[Math.floor(Math.random() * BUILD_COLORS.length)];
  g.add(box(10, 5.4, 8, c, 0, 2.7, 0));
  g.add(box(11, 0.5, 9, 0xb08050, 0, 5.65, 0));
  const door = box(1.6, 3, 0.2, 0x6b4a2a, 0, 1.5, 4.05);
  g.add(door);
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  addCollider(x, z, 5.6, 4.6);
  return g;
}

export function buildWorld(scene) {
  const S = 260;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(S * 2.4, S * 2.4), new THREE.MeshLambertMaterial({ color: COL.ground }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const desert = new THREE.Mesh(new THREE.PlaneGeometry(140, S * 2.4), new THREE.MeshLambertMaterial({ color: COL.sand }));
  desert.rotation.x = -Math.PI / 2; desert.position.set(-S - 40, 0.02, 0);
  scene.add(desert);

  water = new THREE.Mesh(new THREE.PlaneGeometry(S * 2.4, 120), new THREE.MeshLambertMaterial({ color: COL.water }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, 0.06, S + 66);
  scene.add(water);

  const roadMat = new THREE.MeshLambertMaterial({ color: COL.road });
  for (const rx of [-160, -80, 0, 80, 160]) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(12, S * 2), roadMat);
    r.rotation.x = -Math.PI / 2; r.position.set(rx, 0.01, 0);
    scene.add(r);
  }
  for (const rz of [-160, -80, 0, 80, 160]) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(S * 2, 12), roadMat);
    r.rotation.x = -Math.PI / 2; r.position.set(0, 0.011, rz);
    scene.add(r);
  }

  scene.add(mosque());

  const blockCs = [-200, -120, -40, 40, 120, 200];
  for (const bx of blockCs) for (const bz of blockCs) {
    if (Math.abs(bx) > 170 && bz > 100) continue;
    if (bx > 60 && bz > -80 && bz < 90 && Math.random() < 0.7) continue;
    const n = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const w = 10 + Math.random() * 12, d = 10 + Math.random() * 12;
      const h = 8 + Math.random() * (Math.abs(bx) < 100 && Math.abs(bz) < 100 ? 16 : 8);
      const px = bx + (Math.random() - 0.5) * 34;
      const pz = bz + (Math.random() - 0.5) * 34;
      if (Math.hypot(px, pz + 30) < 40) continue;
      const c = BUILD_COLORS[Math.floor(Math.random() * BUILD_COLORS.length)];
      scene.add(building(px, pz, w, d, h, c));
      addCollider(px, pz, w / 2, d / 2);
    }
  }

  const stallCloths = [0xc0564e, 0x4e7ec0, 0x58a06a, 0xd09048];
  for (let i = 0; i < 9; i++) {
    const sx = 96 + (i % 3) * 26 + (Math.random() - 0.5) * 6;
    const sz = -20 + Math.floor(i / 3) * 22 + (Math.random() - 0.5) * 6;
    scene.add(stall(sx, sz, stallCloths[i % 4]));
  }
  scene.add(stall(zones.marketStall.x, zones.marketStall.z, 0xd09048));

  for (let i = 0; i < 7; i++) {
    scene.add(house(-140 + (i % 3) * 30 + (Math.random() - 0.5) * 8, -60 + Math.floor(i / 3) * 42, Math.random() * 0.4 - 0.2));
  }
  scene.add(house(zones.home.x, zones.home.z, Math.PI));

  const uni = box(46, 16, 20, 0xbfc6d4, 60, 8, -190);
  scene.add(uni); addCollider(60, -190, 23, 10);
  scene.add(box(4, 8, 1.2, 0xe8dcc0, zones.universityGate.x, 4, zones.universityGate.z));
  scene.add(box(10, 1, 1.2, 0x2f6f8f, zones.universityGate.x, 8.4, zones.universityGate.z));

  const pier = box(6, 0.6, 26, 0x8a6b48, zones.pier.x, 0.4, zones.pier.z + 10);
  scene.add(pier);
  for (const px of [-2.4, 2.4]) for (let i = 0; i < 4; i++)
    scene.add(box(0.35, 2, 0.35, 0x6b4a2a, zones.pier.x + px, 0.4, zones.pier.z + 2 + i * 7));
  for (const [bx, bz, c] of [[-26, 205, 0xd09048], [22, 215, 0x4e7ec0], [-40, 228, 0x58a06a]]) {
    const boat = new THREE.Group();
    boat.add(box(6, 1.2, 12, c, 0, 0.6, 0));
    boat.add(box(2.4, 1.6, 2.4, 0xf4ecd8, 0, 1.8, -3));
    boat.position.set(bx, 0.35, bz);
    scene.add(boat);
  }

  for (let i = 0; i < 26; i++) {
    const tx = -230 + Math.random() * 460, tz = -230 + Math.random() * 380;
    if (Math.abs(tx % 80) < 10 || Math.abs(tz % 80) < 10) continue;
    if (Math.hypot(tx, tz + 30) < 46) continue;
    scene.add(tree(tx, tz, 0.8 + Math.random() * 0.6));
  }
  for (let i = 0; i < 10; i++) scene.add(palm(-215 - Math.random() * 30, -160 + Math.random() * 300));
  for (let i = 0; i < 6; i++) {
    const dune = new THREE.Mesh(new THREE.SphereGeometry(14 + Math.random() * 10, 9, 7), new THREE.MeshLambertMaterial({ color: COL.dune }));
    dune.position.set(-260 - Math.random() * 40, -3, -140 + i * 55);
    dune.scale.y = 0.32;
    scene.add(dune);
  }

  const well = new THREE.Group();
  const wb = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 2.2, 9), new THREE.MeshLambertMaterial({ color: 0xa8a29e }));
  wb.position.y = 1.1; well.add(wb);
  const wr = new THREE.Mesh(new THREE.CircleGeometry(1.9, 9), new THREE.MeshLambertMaterial({ color: COL.water }));
  wr.rotation.x = -Math.PI / 2; wr.position.y = 2.15; well.add(wr);
  well.position.set(zones.well.x, 0, zones.well.z);
  scene.add(well);
  addCollider(zones.well.x, zones.well.z, 2.6, 2.6);

  for (let i = 0; i < 2; i++) {
    const scaffold = box(8, 1, 8, 0x9a7b4f, zones.workers.x + i * 14, 3 + i * 4, zones.workers.z);
    scene.add(scaffold);
    scene.add(box(0.5, 8 + i * 4, 0.5, 0x7a5a3a, zones.workers.x - 3.5 + i * 14, (8 + i * 4) / 2, zones.workers.z + 3.5));
    scene.add(box(0.5, 8 + i * 4, 0.5, 0x7a5a3a, zones.workers.x + 3.5 + i * 14, (8 + i * 4) / 2, zones.workers.z - 3.5));
  }
  scene.add(box(14, 10, 12, 0xc98d6b, zones.workers.x + 30, 5, zones.workers.z - 16));
  addCollider(zones.workers.x + 30, zones.workers.z - 16, 7, 6);

  const lampPos = [];
  for (const rx of [-160, -80, 0, 80, 160]) for (const rz of [-120, -40, 40, 120]) lampPos.push([rx + 8, rz]);
  for (const rz of [-160, -80, 0, 80, 160]) for (const rx of [-120, -40, 40, 120]) lampPos.push([rx, rz + 8]);
  for (const [lx, lz] of lampPos) scene.add(lamp(lx, lz));

  const doorG = new THREE.Group();
  doorG.add(box(3.4, 4.6, 0.5, 0x6b4a2a, 0, 2.3, 0));
  doorG.add(box(1.2, 0.4, 0.7, 0xd9a441, 0.4, 1.6, 0.2));
  doorG.position.set(zones.secretDoor.x, 0, zones.secretDoor.z);
  scene.add(doorG);

  const chest = new THREE.Group();
  chest.add(box(2.4, 1.4, 1.6, 0x8a5a2a, 0, 0.7, 0));
  chest.add(box(2.5, 0.5, 1.7, 0xd9a441, 0, 1.55, 0));
  chest.add(box(0.3, 0.4, 0.1, 0xffe9a8, 0, 1.4, 0.86));
  chest.position.set(zones.chest.x, 0, zones.chest.z);
  scene.add(chest);

  for (let i = 0; i < 40; i++) {
    const px = -180 + Math.random() * 360, pz = 168 + Math.random() * 60;
    if (Math.abs(px) > 240) continue;
    const trash = new THREE.Mesh(new THREE.SphereGeometry(0.5, 6, 5), new THREE.MeshLambertMaterial({ color: 0x7a8a6a }));
    trash.position.set(px, 0.35, pz);
    trash.visible = false;
    trashMeshes.push(trash);
    scene.add(trash);
  }

  return {
    colliders, zones, lamps,
    getTrash() { return trashMeshes; },
    updateWorld(t) {
      const s = Math.sin(t * 0.8) * 0.05;
      water.position.y = 0.06 + s;
      for (const tr of trashMeshes) if (tr.visible) tr.position.y = 0.35 + Math.sin(t * 2 + tr.position.x) * 0.08;
    },
  };
}

export function resolveCollisions(pos, r = 0.8) {
  for (const c of colliders) {
    const dx = pos.x - c.x, dz = pos.z - c.z;
    const ox = c.hw + r - Math.abs(dx), oz = c.hd + r - Math.abs(dz);
    if (ox > 0 && oz > 0) {
      if (ox < oz) pos.x = c.x + Math.sign(dx || 1) * (c.hw + r);
      else pos.z = c.z + Math.sign(dz || 1) * (c.hd + r);
    }
  }
  pos.x = Math.max(-288, Math.min(288, pos.x));
  pos.z = Math.max(-288, Math.min(320, pos.z));
}
