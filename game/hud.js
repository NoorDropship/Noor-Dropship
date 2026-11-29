import { t } from "./i18n.js";

export class HUD {
  constructor() {
    this.el = {
      hud: document.getElementById("hud"),
      barakahFill: document.getElementById("barakahFill"),
      barakahVal: document.getElementById("barakahVal"),
      noorFill: document.getElementById("noorFill"),
      noorVal: document.getElementById("noorVal"),
      moneyVal: document.getElementById("moneyVal"),
      hajjFill: document.getElementById("hajjFill"),
      hajjVal: document.getElementById("hajjVal"),
      clock: document.getElementById("clock"),
      prayerNext: document.getElementById("prayerNext"),
      buffRow: document.getElementById("buffRow"),
      questList: document.getElementById("questList"),
      toasts: document.getElementById("toasts"),
      prompt: document.getElementById("prompt"),
      dialog: document.getElementById("dialog"),
      dialogText: document.getElementById("dialogText"),
      dialogChoices: document.getElementById("dialogChoices"),
      prayerOverlay: document.getElementById("prayerOverlay"),
      prayerTitle: document.getElementById("prayerTitle"),
      prayerSeq: document.getElementById("prayerSeq"),
      prayerBar: document.querySelector("#prayerBar i"),
      epilogue: document.getElementById("epilogue"),
      questPanel: document.getElementById("questPanel"),
    };
    this.markerTarget = null;
    this.buffs = [];
    document.getElementById("qpToggle").addEventListener("click", () => {
      const l = this.el.questList;
      l.style.display = l.style.display === "none" ? "block" : "none";
    });
    document.getElementById("epClose").addEventListener("click", () => this.el.epilogue.classList.add("hidden"));
  }
  show() { this.el.hud.classList.remove("hidden"); }
  stats(save) {
    this.el.barakahFill.style.width = save.barakah + "%";
    this.el.barakahVal.textContent = save.barakah;
    this.el.noorFill.style.width = Math.min(100, save.noor) + "%";
    this.el.noorVal.textContent = save.noor;
    this.el.moneyVal.textContent = save.money;
    this.el.hajjFill.style.width = Math.min(100, (save.hajj / 1000) * 100) + "%";
    this.el.hajjVal.textContent = Math.floor((save.hajj / 1000) * 100) + "%";
  }
  clock(str) { this.el.clock.textContent = str; }
  nextPrayer(name, time) { this.el.prayerNext.textContent = `${name} ${time}`; }
  buff(name, secs) {
    const existing = this.buffs.find((b) => b.name === name);
    if (existing) existing.until = performance.now() / 1000 + secs;
    else {
      const el = document.createElement("span");
      el.className = "buff";
      el.textContent = name;
      this.el.buffRow.appendChild(el);
      this.buffs.push({ name, until: performance.now() / 1000 + secs, el });
    }
  }
  updateBuffs() {
    const now = performance.now() / 1000;
    this.buffs = this.buffs.filter((b) => {
      if (b.until < now) { b.el.remove(); return false; }
      return true;
    });
  }
  quest(id, title, step) {
    let li = document.getElementById("q_" + id);
    if (!li) {
      li = document.createElement("li");
      li.id = "q_" + id;
      this.el.questList.appendChild(li);
    }
    li.className = "active";
    li.innerHTML = "";
    const tt = document.createElement("span");
    tt.textContent = title;
    const st = document.createElement("span");
    st.className = "step";
    st.textContent = step || "";
    li.appendChild(tt); li.appendChild(st);
  }
  stepQuest(id, step) {
    const li = document.getElementById("q_" + id);
    if (li) { const s = li.querySelector(".step"); if (s) s.textContent = step; }
  }
  completeQuest(id) {
    const li = document.getElementById("q_" + id);
    if (li) li.className = "done";
  }
  setMarker(xz, zNum) {
    const tgt = zNum === undefined ? xz : (xz == null ? null : { x: xz, z: zNum });
    this.markerTarget = tgt;
    const ev = new CustomEvent("cob-marker", { detail: tgt });
    window.dispatchEvent(ev);
  }
  toast(msg, cls = "") {
    const d = document.createElement("div");
    d.className = "toast " + cls;
    d.textContent = msg;
    this.el.toasts.appendChild(d);
    setTimeout(() => d.remove(), 4000);
  }
  prompt(msg) {
    if (!msg) { this.el.prompt.classList.add("hidden"); return; }
    this.el.prompt.textContent = msg;
    this.el.prompt.classList.remove("hidden");
  }
  dialog(title, text, choices) {
    this.el.dialogText.innerHTML = `<b>${title}</b><br>${text}`;
    this.el.dialogChoices.innerHTML = "";
    for (const c of choices) {
      const b = document.createElement("button");
      b.textContent = c.label;
      b.addEventListener("click", c.fn);
      this.el.dialogChoices.appendChild(b);
    }
    this.el.dialog.classList.remove("hidden");
  }
  closeDialog() { this.el.dialog.classList.add("hidden"); }
  epilogue() { this.el.epilogue.classList.remove("hidden"); }
  async prayer(name, jamaah) {
    return new Promise((res) => {
      this.el.prayerTitle.textContent = name + (jamaah ? " · " + t("prayJamaah") : "");
      this.el.prayerSeq.textContent = "";
      this.el.prayerBar.style.width = "0%";
      this.el.prayerOverlay.classList.remove("hidden");
      const steps = ["🤲", "🕋", "🤲", "ﷻ", "🤲"];
      let i = 0;
      const total = 4200;
      const t0 = performance.now();
      const iv = setInterval(() => {
        const f = (performance.now() - t0) / total;
        this.el.prayerBar.style.width = Math.min(100, f * 100) + "%";
        if (i < steps.length) { this.el.prayerSeq.textContent += steps[i] + "  "; i++; }
        if (f >= 1) {
          clearInterval(iv);
          this.el.prayerOverlay.classList.add("hidden");
          res();
        }
      }, 700);
    });
  }
}
