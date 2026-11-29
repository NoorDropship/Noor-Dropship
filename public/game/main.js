import * as THREE from "three";
import { buildWorld } from "./world.js";
import { Player } from "./player.js";
import { NPCManager } from "./npc.js";
import { DayCycle, PRAYERS } from "./daycycle.js";
import { Quests } from "./quests.js";
import { HUD } from "./hud.js";
import { loadSave, writeSave, clearSave, save } from "./save.js";
import { setLang, lang, t } from "./i18n.js";
import { initAudio, startPad, pling } from "./audio.js";

const canvas = document.getElementById("game");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 700);
camera.position.set(0, 30, 60);

loadSave();
setLang(save.lang || "en");
applyStaticText();

const world = buildWorld(scene);
const player = new Player(scene);
player.pos.set(zones0().home.x + 6, 0, zones0().home.z + 8);
const npcs = new NPCManager(scene, world.zones);
const hud = new HUD();
const day = new DayCycle(scene, (p) => hud.toast(`🕌 ${lang === "bn" ? p.nameBn : p.name}`, ""));
const quests = new Quests(scene, npcs, hud, world.getTrash());

function zones0() { return world.zones; }

hud.stats(save);

npcs.onThiefSpawn = () => hud.toast(t("thiefSpawn"), "bad");
npcs.onThiefEscaped = () => hud.toast(t("thiefEscaped"), "bad");

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const keys = {};
window.addEventListener("keydown", (e) => {
  keys[e.key.toLowerCase()] = true;
  player.keys = keys;
  if (e.key.toLowerCase() === "e") doInteract();
  if (e.key.toLowerCase() === "p") doPray();
});
window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; player.keys = keys; });

let dragging = false, lastX = 0, lastY = 0;
canvas.addEventListener("mousedown", (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
window.addEventListener("mousemove", (e) => {
  if (!dragging) return;
  player.camYaw -= (e.clientX - lastX) * 0.006;
  player.camPitch = Math.max(0.12, Math.min(1.15, player.camPitch + (e.clientY - lastY) * 0.004));
  lastX = e.clientX; lastY = e.clientY;
});
window.addEventListener("mouseup", () => { dragging = false; });
canvas.addEventListener("touchstart", (e) => {
  const tch = e.touches[0];
  if (tch.clientX > window.innerWidth * 0.45) { dragging = true; lastX = tch.clientX; lastY = tch.clientY; }
}, { passive: true });
canvas.addEventListener("touchmove", (e) => {
  if (!dragging) return;
  const tch = e.touches[0];
  player.camYaw -= (tch.clientX - lastX) * 0.007;
  player.camPitch = Math.max(0.12, Math.min(1.15, player.camPitch + (tch.clientY - lastY) * 0.005));
  lastX = tch.clientX; lastY = tch.clientY;
}, { passive: true });
canvas.addEventListener("touchend", () => { dragging = false; });

const joyBase = document.getElementById("joyBase");
const joyKnob = document.getElementById("joyKnob");
let joyId = null;
joyBase.addEventListener("touchstart", (e) => { joyId = e.changedTouches[0].identifier; e.preventDefault(); }, { passive: false });
window.addEventListener("touchmove", (e) => {
  if (joyId == null) return;
  for (const tch of e.changedTouches) {
    if (tch.identifier !== joyId) continue;
    const r = joyBase.getBoundingClientRect();
    let dx = tch.clientX - (r.left + r.width / 2), dy = tch.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy), max = r.width / 2;
    if (d > max) { dx = (dx / d) * max; dy = (dy / d) * max; }
    joyKnob.style.left = 38 + dx + "px";
    joyKnob.style.top = 38 + dy + "px";
    player.joy.x = dx / max; player.joy.y = dy / max;
  }
}, { passive: true });
window.addEventListener("touchend", (e) => {
  for (const tch of e.changedTouches) if (tch.identifier === joyId) {
    joyId = null; player.joy.x = 0; player.joy.y = 0;
    joyKnob.style.left = "38px"; joyKnob.style.top = "38px";
  }
});
document.getElementById("btnAct").addEventListener("click", doInteract);
document.getElementById("btnPray").addEventListener("click", doPray);
const btnRun = document.getElementById("btnRun");
btnRun.addEventListener("click", () => { player.run = !player.run; btnRun.style.background = player.run ? "#d9a44188" : "#0c0f14cc"; });

let praying = false;
async function doPray() {
  if (praying) return;
  praying = true;
  const inMosque = Math.hypot(player.pos.x - world.zones.mosque.x, player.pos.z - world.zones.mosque.z) < world.zones.mosque.r;
  const p = day.nextPrayer();
  await hud.prayer(lang === "bn" ? p.nameBn : p.name, inMosque);
  save.noor += inMosque ? 15 : 8;
  save.barakah = Math.min(100, save.barakah + (inMosque ? 4 : 2));
  player.calm = 70;
  hud.buff(t("calm"), 70);
  hud.stats(save);
  pling();
  praying = false;
}

function doInteract() {
  if (!document.getElementById("hud") || hud.el.hud.classList.contains("hidden")) return;
  const p = player.pos;
  if (npcs.thief && npcs.thief.distTo(p) < 3.4) {
    const th = npcs.catchThief();
    if (th) {
      thud();
      save.money += 15; save.barakah = Math.min(100, save.barakah + 10); save.noor += 4;
      hud.toast(t("thiefCaught"), "good");
      hud.stats(save);
      pling();
    }
    return;
  }
  if (Math.hypot(p.x - world.zones.chest.x, p.z - world.zones.chest.z) < 3.4) {
    quests.depositChest();
    return;
  }
  quests.interact(p, day);
}

window.addEventListener("cob-marker", (e) => {
  if (e.detail) player.setMarker(e.detail.x, e.detail.z);
  else player.hideMarker();
});

function applyStaticText() {
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const v = t(el.getAttribute("data-i18n"));
    if (v) el.textContent = v;
  });
  const bl = document.getElementById("btnLang");
  if (bl) bl.textContent = lang === "en" ? "বাংলা" : "English";
}

document.getElementById("btnLang").addEventListener("click", () => {
  save.lang = lang === "en" ? "bn" : "en";
  setLang(save.lang);
  applyStaticText();
  writeSave();
});

document.getElementById("btnReset").addEventListener("click", () => {
  clearSave();
  location.reload();
});

document.getElementById("btnStart").addEventListener("click", () => {
  initAudio();
  startPad();
  document.getElementById("menu").classList.add("hidden");
  hud.show();
  document.getElementById("touchUI").classList.remove("hidden");
});

setInterval(writeSave, 10000);
document.addEventListener("visibilitychange", () => { if (document.hidden) writeSave(); });

let last = performance.now();
let promptT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const running = !document.getElementById("menu").classList.contains("hidden");
  if (!running) return;

  day.update(dt, world.lamps);
  world.updateWorld(now / 1000);
  if (player.calm > 0) player.calm -= dt;
  player.update(dt, camera);
  npcs.update(dt, now / 1000, player.pos, quests);
  quests.update(dt, player, day, npcs);
  hud.updateBuffs();
  hud.clock(day.clockStr());
  const np = day.nextPrayer();
  const hh = String(Math.floor(np.h)).padStart(2, "0");
  const mm = String(Math.round((np.h % 1) * 60)).padStart(2, "0");
  hud.nextPrayer(lang === "bn" ? np.nameBn : np.name, `${hh}:${mm}`);

  promptT -= dt;
  if (promptT <= 0) {
    promptT = 0.15;
    const p = player.pos;
    let msg = null;
    if (npcs.thief && npcs.thief.distTo(p) < 3.4) msg = "[E] " + (lang === "bn" ? "ধরো!" : "Catch!");
    else if (Math.hypot(p.x - world.zones.chest.x, p.z - world.zones.chest.z) < 3.4) msg = "[E] 🕋 " + t("hajjChest") + ` (${save.hajj}/1000)`;
    else {
      for (const [id, def] of Object.entries(quests.givers())) {
        if (quests.q[id].state !== "offer") continue;
        const px = def.npc ? def.npc.pos : def.pos;
        if (px && Math.hypot(p.x - px.x, p.z - px.z) < 5) { msg = "[E] 💬"; break; }
      }
    }
    hud.prompt(msg);
  }

  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
