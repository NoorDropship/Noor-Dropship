import * as THREE from "three";
import { t } from "./i18n.js";
import { save } from "./save.js";
import { pling, fanfare, thud } from "./audio.js";
import { zones } from "./world.js";

const HAJJ_GOAL = 1000;

function itemMesh(color, shape = "box") {
  const g = shape === "cyl" ? new THREE.CylinderGeometry(0.45, 0.45, 0.9, 8) : new THREE.BoxGeometry(0.8, 0.5, 0.55);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, emissive: 0x332200 }));
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.15, 16), new THREE.MeshBasicMaterial({ color: 0xffd97a, transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = -0.2;
  m.add(halo);
  return m;
}

export class Quests {
  constructor(scene, npcs, hud, trashAll) {
    this.scene = scene;
    this.npcs = npcs;
    this.hud = hud;
    this._trash = trashAll;
    this.q = {};
    for (const id of ["wallet", "feed", "escort", "deliver", "secret", "trash", "water"]) this.q[id] = { state: "offer", step: 0, t: 0 };
    this.strangerTimer = 45;
    this.strangerActive = false;
    this.jug = null; this.bread = null; this.parcel = null; this.walletItem = null;
    this.walletPos = new THREE.Vector3(-34, 0.5, -2);
    this.walletTaken = false;

    this.walletItem = itemMesh(0x8a5a2a);
    this.walletItem.position.copy(this.walletPos);
    this.walletItem.visible = false;
    scene.add(this.walletItem);

    this.trash = [];
    this.trashCollected = 0;
    this.doorCoins = null;
  }
  thiefActive() { return this.npcs.thief != null; }
  isDone(id) { return this.q[id].state === "done"; }

  offerAt(id, pos, maxD = 6) {
    return this.q[id].state === "offer" && Math.hypot(pos.x - this.npcsAt(id).pos.x, pos.z - this.npcsAt(id).pos.z) < maxD;
  }
  npcsAt(id) {
    if (id === "feed") return this.npcs.merchant;
    if (id === "escort") return this.npcs.elder;
    if (id === "deliver") return this.npcs.merchant;
    return null;
  }

  start(id) {
    const q = this.q[id];
    q.state = "active"; q.step = 0; q.t = 0;
    pling();
    if (id === "wallet") { this.walletItem.visible = true; this.hud.quest(id, t("qWallet"), t("qWallet1")); this.hud.setMarker(this.walletPos.x, this.walletPos.z); }
    if (id === "feed") { this.hud.quest(id, t("qFeed"), t("qFeed1")); this.hud.setMarker(zones.marketStall.x, zones.marketStall.z); }
    if (id === "escort") { this.npcs.elder.frozen = true; this.npcs.elder.setMarkerColor(0x7ee08a); this.hud.quest(id, t("qEscort"), t("qEscort1")); }
    if (id === "deliver") {
      this.parcel = itemMesh(0x9a6b3a);
      this.parcel.position.set(zones.merchant.x, 1.6, zones.merchant.z);
      this.scene.add(this.parcel);
      this.hud.quest(id, t("qDeliver"), t("qDeliver1"));
      this.hud.setMarker(zones.universityGate.x, zones.universityGate.z);
    }
    if (id === "secret") { this.hud.quest(id, t("qSecret"), t("qSecret1")); this.hud.setMarker(zones.secretDoor.x, zones.secretDoor.z); }
    if (id === "trash") {
      this.trashCollected = 0;
      this.hud.quest(id, t("qTrash"), t("qTrash1") + " (0/6)");
      this.hud.setMarker(zones.pier.x, zones.pier.z);
    }
    if (id === "water") {
      this.hud.quest(id, t("qWater"), t("qWater1"));
      this.hud.setMarker(zones.well.x, zones.well.z);
    }
  }
  complete(id, reward = 0, barakah = 8, hajj = 0, noor = 0) {
    this.q[id].state = "done";
    save.money += reward;
    save.barakah = Math.min(100, save.barakah + barakah);
    save.noor += noor;
    if (hajj) { save.hajj = Math.min(HAJJ_GOAL, save.hajj + hajj); this.hud.toast(`+${hajj}🪙 ${t("hajjDep")}`, "good"); }
    fanfare();
    this.hud.toast(`✓ ${t("questDone")} ${reward ? "+" + reward + "🪙" : ""}`, "good");
    this.hud.completeQuest(id);
    this.hud.setMarker(null);
    this.hud.stats(save);
    if (save.hajj >= HAJJ_GOAL && !save.hajjDone) {
      save.hajjDone = true;
      this.hud.epilogue();
    }
  }
  fail(id) {
    this.q[id].state = "offer";
    this.q[id].step = 0;
    this.hud.toast(t("timeUp"), "bad");
    this.hud.setMarker(null);
    if (id === "escort") { this.npcs.elder.frozen = false; this.npcs.elder.setMarkerColor(0xffd97a); }
  }

  interact(playerPos, day) {
    for (const [id, def] of Object.entries(this.givers())) {
      const n = def.npc;
      if (n && Math.hypot(playerPos.x - n.pos.x, playerPos.z - n.pos.z) < 5 && this.q[id].state === "offer") {
        def.offer();
        return true;
      }
    }
    return false;
  }
  givers() {
    return {
      wallet: { npc: null, pos: this.walletPos, offer: () => this.offerWallet() },
      feed: { npc: this.npcs.merchant, offer: () => this.offerFeed() },
      escort: { npc: this.npcs.elder, offer: () => this.offerEscort() },
      deliver: { npc: this.npcs.merchant, offer: () => this.offerDeliver() },
      secret: { npc: null, pos: zones.secretDoor, offer: () => this.offerSecret() },
      trash: { npc: null, pos: { x: zones.pier.x, z: zones.pier.z }, offer: () => this.offerTrash() },
      water: { npc: this.npcs.workers[0], offer: () => this.offerWater() },
    };
  }
  offerWallet() {
    this.hud.dialog(t("qWallet"), t("dlgWalletOwner"), [
      { label: t("qWalletReturn"), fn: () => { this.hud.closeDialog(); this.start("wallet"); } },
      { label: t("qWalletKeep"), fn: () => {
        this.hud.closeDialog();
        save.money += 30; save.barakah = Math.max(0, save.barakah - 15);
        this.hud.toast(t("barakahDown") + "15", "bad");
        this.hud.stats(save);
        this.q.wallet.state = "done";
        this.hud.completeQuest("wallet");
      } },
    ]);
  }
  offerFeed() {
    this.hud.dialog(t("qFeed"), t("dlgHungry"), [
      { label: t("qFeed1"), fn: () => { this.hud.closeDialog(); if (save.money >= 10) { save.money -= 10; this.hud.stats(save); this.start("feed"); } else this.hud.toast(t("needMoney"), "bad"); } },
      { label: t("qChoiceDecline"), fn: () => this.hud.closeDialog() },
    ]);
  }
  offerEscort() {
    this.hud.dialog(t("qEscort"), t("dlgElder"), [
      { label: t("start"), fn: () => { this.hud.closeDialog(); this.start("escort"); } },
      { label: t("qChoiceDecline"), fn: () => this.hud.closeDialog() },
    ]);
  }
  offerDeliver() {
    this.hud.dialog(t("qDeliver"), t("dlgMerchant"), [
      { label: t("start"), fn: () => { this.hud.closeDialog(); this.start("deliver"); } },
      { label: t("qChoiceDecline"), fn: () => this.hud.closeDialog() },
    ]);
  }
  offerSecret() {
    this.hud.dialog(t("qSecret"), t("dlgDoor"), [
      { label: t("qChoiceGive"), fn: () => {
        this.hud.closeDialog();
        if (save.money < 20) { this.hud.toast(t("needMoney"), "bad"); return; }
        save.money -= 20; this.hud.stats(save);
        this.start("secret");
      } },
      { label: t("qChoiceDecline"), fn: () => this.hud.closeDialog() },
    ]);
  }
  offerTrash() {
    this.hud.dialog(t("qTrash"), t("qTrash1"), [
      { label: t("start"), fn: () => {
        this.hud.closeDialog();
        this.start("trash");
        let placed = 0;
        for (const tr of this.trashMeshes()) {
          if (placed >= 6) break;
          tr.visible = true;
          this.trash.push(tr);
          placed++;
        }
      } },
      { label: t("qChoiceDecline"), fn: () => this.hud.closeDialog() },
    ]);
  }
  trashMeshes() {
    return this._trash;
  }
  offerWater() {
    this.hud.dialog(t("qWater"), t("dlgWorker"), [
      { label: t("start"), fn: () => { this.hud.closeDialog(); this.start("water"); } },
      { label: t("qChoiceDecline"), fn: () => this.hud.closeDialog() },
    ]);
  }

  update(dt, player, day, npcs) {
    const p = player.pos;
    const q0 = Object.values(this.q);
    for (const q of q0) if (q.state === "active") q.t += dt;

    if (this.walletItem.visible && Math.hypot(p.x - this.walletPos.x, p.z - this.walletPos.z) < 2.2) {
      this.walletItem.visible = false;
      this.hud.setMarker(zones.mosque.x + 10, zones.mosque.z + 20);
      this.q.wallet.step = 1;
      this.hud.quest("wallet", t("qWallet"), t("qWallet1"));
      pling();
      this._walletOwner = npcs.nearest({ x: zones.mosque.x + 10, z: zones.mosque.z + 20 }, 40, (n) => n.kind === "man");
      if (this._walletOwner) this._walletOwner.setMarkerColor(0x7ee08a);
    }
    if (this.q.wallet.step === 1 && this._walletOwner && Math.hypot(p.x - this._walletOwner.pos.x, p.z - this._walletOwner.pos.z) < 4) {
      this._walletOwner.hideMarker();
      save.hajj += 25;
      this.complete("wallet", 10, 12, 0, 6);
      this.hud.toast("+25🪙 " + t("hajjDep"), "good");
      this.hud.stats(save);
    }

    if (this.q.feed.state === "active" && this.q.feed.step === 0 && Math.hypot(p.x - zones.marketStall.x, p.z - zones.marketStall.z) < 4) {
      this.bread = itemMesh(0xd0a060);
      this.bread.position.set(zones.marketStall.x, 1.7, zones.marketStall.z);
      this.scene.add(this.bread);
      this.q.feed.step = 1;
      this.hud.quest("feed", t("qFeed"), t("qFeed2"));
      this.hud.setMarker(zones.hungry.x, zones.hungry.z);
      pling();
    }
    if (this.q.feed.step === 1 && this.bread && Math.hypot(p.x - this.bread.position.x, p.z - this.bread.position.z) < 2.2) {
      this.scene.remove(this.bread); this.bread = null;
      this.q.feed.step = 2;
    }
    if (this.q.feed.step === 2 && Math.hypot(p.x - zones.hungry.x, p.z - zones.hungry.z) < 4) {
      this.npcs.hungry.hideMarker();
      this.npcs.hungry.ch.body.material.color.set(0xd8cfc0);
      this.complete("feed", 15, 14, 20, 8);
    }

    if (this.q.escort.state === "active") {
      const el = this.npcs.elder;
      const dP = el.distTo(p);
      const dD = Math.hypot(el.pos.x - zones.elderDest.x, el.pos.z - zones.elderDest.z);
      if (dP < 7) {
        if (dD > 2.5) el.walkTo(zones.elderDest.x, zones.elderDest.z, dt, 1);
      } else if (dP > 26) {
        this.fail("escort");
      }
      if (dD <= 2.5 && dP < 8) {
        el.frozen = false;
        el.hideMarker();
        this.hud.quest("escort", t("qEscort"), t("qEscort2"));
        this.complete("escort", 30, 10, 25, 6);
      }
    }

    if (this.q.deliver.state === "active" && this.parcel) {
      if (Math.hypot(p.x - this.parcel.position.x, p.z - this.parcel.position.z) < 2.2) {
        this.scene.remove(this.parcel);
        this.parcel = null;
        this.q.deliver.step = 1;
        this.q.deliver.t = 0;
        this.hud.toast("📦 ✓");
        pling();
      } else if (this.q.deliver.step === 1) {
        this.q.deliver.t += dt;
        if (this.q.deliver.t > 75) this.fail("deliver");
        if (Math.hypot(p.x - zones.universityGate.x, p.z - zones.universityGate.z) < 5) this.complete("deliver", 45, 8, 30, 5);
      }
    }

    if (this.q.secret.state === "active" && Math.hypot(p.x - zones.secretDoor.x, p.z - zones.secretDoor.z) < 4) {
      const watcher = npcs.nearest(p, 9);
      if (watcher) {
        this.fail("secret");
        this.hud.toast(t("qSecretFail"), "bad");
      } else {
        this.complete("secret", 0, 10, 0, 20);
        this.hud.toast(t("giveDone"), "good");
      }
    }

    if (this.q.trash.state === "active") {
      for (const tr of [...this.trash]) {
        if (Math.hypot(p.x - tr.position.x, p.z - tr.position.z) < 2.4) {
          tr.visible = false;
          this.trash = this.trash.filter((x) => x !== tr);
          this.trashCollected++;
          pling();
          this.hud.quest("trash", t("qTrash"), t("qTrash1") + ` (${this.trashCollected}/6)`);
          if (this.trashCollected >= 6) this.complete("trash", 40, 10, 25, 6);
        }
      }
    }

    if (this.q.water.state === "active") {
      if (this.q.water.step === 0 && Math.hypot(p.x - zones.well.x, p.z - zones.well.z) < 4) {
        if (!this.jugMesh) {
          this.jugMesh = itemMesh(0x5aa7e0, "cyl");
          this.scene.add(this.jugMesh);
        }
        this.jugMesh.position.set(p.x, 1.4, p.z);
        this.jug = true;
        this.q.water.step = 1;
        this.hud.quest("water", t("qWater"), t("qWater2"));
        pling();
      } else if (this.q.water.step === 1 && this.jugMesh) {
        this.jugMesh.position.set(p.x, 1.4, p.z);
        for (const w of this.npcs.workers) {
          if (!w.done && Math.hypot(p.x - w.pos.x, p.z - w.pos.z) < 4) {
            w.done = true; w.hideMarker();
            this.hud.toast("💧 ✓");
            pling();
          }
        }
        if (this.npcs.workers.every((w) => w.done)) this.complete("water", 30, 9, 20, 5);
      }
    }

    this.strangerTimer -= dt;
    if (this.strangerTimer <= 0 && !this.strangerActive) {
      this.strangerTimer = 100 + Math.random() * 80;
      const a = Math.random() * Math.PI * 2;
      const st = this.npcs.stranger;
      st.ch.group.visible = true;
      st.pos.set(p.x + Math.cos(a) * 10, 0, p.z + Math.sin(a) * 10);
      st.setMarkerColor(0xffd97a);
      if (st.marker) st.marker.visible = true;
      this.strangerActive = true;
      this.hud.toast("❓ " + t("qChoice"), "");
    }
    if (this.strangerActive) {
      const st = this.npcs.stranger;
      if (Math.hypot(p.x - st.pos.x, p.z - st.pos.z) < 4.5) {
        this.strangerActive = false;
        this.hud.dialog(t("qChoice"), t("dlgStranger"), [
          { label: t("qChoiceGive"), fn: () => {
            this.hud.closeDialog();
            if (save.money >= 20) {
              save.money -= 20; save.barakah = Math.min(100, save.barakah + 8); save.noor += 12;
              this.hud.toast(t("giveDone"), "good");
            } else this.hud.toast(t("needMoney"), "bad");
            st.ch.group.visible = false;
            if (st.marker) st.marker.visible = false;
            this.hud.stats(save);
          } },
          { label: t("qChoiceDecline"), fn: () => {
            this.hud.closeDialog();
            save.barakah = Math.max(0, save.barakah - 1);
            st.ch.group.visible = false;
            if (st.marker) st.marker.visible = false;
            this.hud.stats(save);
          } },
        ]);
      } else if (Math.hypot(p.x - st.pos.x, p.z - st.pos.z) > 60) {
        this.strangerActive = false;
        st.ch.group.visible = false;
        if (st.marker) st.marker.visible = false;
      }
    }
  }
  depositChest() {
    if (save.money <= 0) { this.hud.toast(t("needMoney"), "bad"); return; }
    save.hajj = Math.min(HAJJ_GOAL, save.hajj + save.money);
    this.hud.toast(t("hajjDep") + ` +${save.money}🪙`, "good");
    save.money = 0;
    this.hud.stats(save);
    pling();
    if (save.hajj >= HAJJ_GOAL && !save.hajjDone) {
      save.hajjDone = true;
      this.hud.epilogue();
    }
  }
  carrySlow() { return this.q.water.step === 1 && this.jugMesh ? 0.85 : 1; }
}
