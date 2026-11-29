const KEY = "cob_save_v1";
export const save = { money: 30, barakah: 20, noor: 0, hajj: 0, hajjDone: false, questsDone: [], lang: "en" };
export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) Object.assign(save, JSON.parse(raw));
  } catch {}
  return save;
}
export function writeSave() {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {}
}
export function clearSave() {
  try { localStorage.removeItem(KEY); } catch {}
  Object.assign(save, { money: 30, barakah: 20, noor: 0, hajj: 0, hajjDone: false, questsDone: [] });
}
