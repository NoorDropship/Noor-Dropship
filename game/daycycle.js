import * as THREE from "three";
import { adhan } from "./audio.js";

export const PRAYERS = [
  { name: "Fajr", nameBn: "ফজর", h: 5 },
  { name: "Dhuhr", nameBn: "যোহর", h: 12 },
  { name: "Asr", nameBn: "আসর", h: 16 },
  { name: "Maghrib", nameBn: "মাগরিব", h: 18.5 },
  { name: "Isha", nameBn: "ইশা", h: 19.75 },
];

const DAY_LEN = 24 * 22;
const SKY_KEYS = [
  [0, 0x0a1020], [4.5, 0x0a1020], [5.5, 0xd98a5a], [7, 0x9fc8e8], [12, 0xbfe0f2],
  [16, 0xc2dcee], [17.8, 0xf0b070], [19, 0x8a5a7a], [20.2, 0x1a2038], [24, 0x0a1020],
];
const SUN_KEYS = [
  [0, 0x1a2340], [4.5, 0x1a2340], [6, 0xffc890], [12, 0xfff4e0], [17, 0xffd9a0], [19, 0xe07a5a], [20.2, 0x1a2340], [24, 0x1a2340],
];
const AMB_KEYS = [
  [0, 0x141a28], [4.5, 0x141a28], [6, 0x8a94a8], [12, 0xc8d0dc], [17, 0xb0a898], [19, 0x6a5a6a], [20.2, 0x1a2030], [24, 0x141a28],
];

function lerpKeys(keys, h) {
  for (let i = 0; i < keys.length - 1; i++) {
    if (h >= keys[i][0] && h <= keys[i + 1][0]) {
      const f = (h - keys[i][0]) / (keys[i + 1][0] - keys[i][0] || 1);
      return new THREE.Color(keys[i][1]).lerp(new THREE.Color(keys[i + 1][1]), f);
    }
  }
  return new THREE.Color(keys[keys.length - 1][1]);
}

export class DayCycle {
  constructor(scene, onAdhan) {
    this.time = 4.6;
    this.scene = scene;
    this.onAdhan = onAdhan;
    this.lastPrayerIdx = -1;
    this.golden = 0;
    this.sun = new THREE.DirectionalLight(0xfff4e0, 1.0);
    this.sun.position.set(60, 90, 40);
    scene.add(this.sun);
    this.amb = new THREE.AmbientLight(0xc8d0dc, 0.7);
    scene.add(this.amb);
    this.hemi = new THREE.HemisphereLight(0xbfd8f0, 0x8a7a5a, 0.5);
    scene.add(this.hemi);
    scene.background = new THREE.Color(0xbfe0f2);
    scene.fog = new THREE.Fog(0xbfe0f2, 120, 330);
  }
  hour() { return this.time % 24; }
  nextPrayer() {
    const h = this.hour();
    for (const p of PRAYERS) if (p.h > h) return p;
    return PRAYERS[0];
  }
  update(dt, lamps) {
    this.time += (dt * 24) / DAY_LEN;
    const h = this.hour();
    const sky = lerpKeys(SKY_KEYS, h);
    const sunC = lerpKeys(SUN_KEYS, h);
    const ambC = lerpKeys(AMB_KEYS, h);
    if (this.golden > 0) {
      this.golden -= dt;
      sky.lerp(new THREE.Color(0xffe9a8), Math.min(0.35, this.golden * 0.4));
      sunC.lerp(new THREE.Color(0xffd97a), Math.min(0.5, this.golden * 0.5));
    }
    this.scene.background.copy(sky);
    this.scene.fog.color.copy(sky);
    this.sun.color.copy(sunC);
    this.sun.intensity = h > 5 && h < 20 ? 0.4 + 0.75 * Math.sin(((h - 5) / 15) * Math.PI) : 0.06;
    this.amb.color.copy(ambC);
    this.amb.intensity = 0.45 + 0.3 * Math.max(0, Math.sin(((h - 5) / 15) * Math.PI));
    const ang = ((h - 6) / 24) * Math.PI * 2;
    this.sun.position.set(Math.cos(ang) * 120, Math.max(12, Math.sin(ang) * 140), 60);
    const night = h < 5.2 || h > 19.2;
    for (const l of lamps) l.material.emissive.set(night ? 0xffe9a8 : 0x000000);
    for (let i = 0; i < PRAYERS.length; i++) {
      const p = PRAYERS[i];
      if (Math.abs(h - p.h) < 0.03 && this.lastPrayerIdx !== i) {
        this.lastPrayerIdx = i;
        this.golden = 1.4;
        adhan();
        if (this.onAdhan) this.onAdhan(p);
      }
    }
  }
  clockStr() {
    const h = Math.floor(this.hour());
    const m = Math.floor((this.hour() - h) * 60);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }
}
