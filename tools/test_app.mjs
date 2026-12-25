// 測試 index.html 的程式：node tools/test_app.mjs。不需要安裝套件；用假的瀏覽器物件、模擬日期和記憶體裡的 localStorage。
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const root = new URL("../", import.meta.url);
const html = fs.readFileSync(new URL("index.html", root), "utf8").replace(/\r\n/g, "\n");
const code = [...html.matchAll(/<script>\n([\s\S]*?)<\/script>/g)].map(m => m[1]);
const NAMES = html.match(/\/\* 測試用：(.+?) \*\//)?.[1] ?? "S, ACT, spoken, DAILY, loadRound";
export const roundWords = n => JSON.parse(fs.readFileSync(new URL(`rounds/${String(n).padStart(3, "0")}.json`, root), "utf8")).words;

/* 開一個「分頁」。store 是 localStorage 的內容，clock.now 是現在時間 */
function open(store = {}, day = "2026-01-10", opt = {}) {
  const clock = {now: +new Date(day + "T10:00:00")}, els = {}, said = [];
  const el = () => ({innerHTML: "", textContent: "", hidden: false, classList: {toggle() {}}, focus() {}, scrollIntoView() {}, addEventListener() {}, append() {}, setAttribute() {}, removeAttribute() {}, click() {}});
  class FakeDate extends Date { constructor(...a) { a.length ? super(...a) : super(clock.now); } static now() { return clock.now; } }
  const on = {};
  const ctx = {
    console, Date: FakeDate, Blob, Response, URL, structuredClone, AbortSignal, setTimeout: () => 0, clearTimeout() {},
    location: {hash: opt.hash ?? "#today"},
    localStorage: {getItem: k => Object.hasOwn(store, k) ? store[k] : null, removeItem: k => { delete store[k]; },
      setItem: (k, v) => { if (opt.full?.(k, v)) throw Error("QuotaExceeded"); store[k] = String(v); }},
    document: {hidden: false, querySelector: q => els[q] ??= el(), querySelectorAll: () => [], getElementById: () => null, createElement: el, addEventListener: (t, f) => { (on[t] ??= []).push(f); }},
    SpeechSynthesisUtterance: class { constructor(t) { this.text = t; } },
    speechSynthesis: {getVoices: () => [], cancel() {}, speak: u => said.push(u.text)},
    fetch: async p => { if (opt.offline?.(p)) throw Error("offline"); const f = new URL(p, root); return fs.existsSync(f) ? {ok: true, status: 200, json: async () => JSON.parse(fs.readFileSync(f, "utf8"))} : {ok: false, status: 404}; },
    addEventListener: (t, f) => { (on[t] ??= []).push(f); }, scrollTo() {}
  };
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(code[0], ctx);
  vm.runInContext(code[1].replace(/\}\s*$/, `;globalThis.app = {${NAMES}};\n}`), ctx);
  const app = ctx.app;
  return {app, store, clock, els, said, on, today: () => els["#v-today"].innerHTML,
    setDay: d => { clock.now = +new Date(d + "T10:00:00"); }, get: k => JSON.parse(store["vocab." + k] ?? "null")};
}
const settle = () => new Promise(r => setTimeout(r, 15)); // 等載入單字檔

const tests = {
  "發音：每輪單字用第一個詞性的音": async () => {
    const {app} = open(), n = fs.readdirSync(new URL("rounds", root)).length;
    for (let i = 1; i <= n; i++) await app.loadRound(i);
    const say = (w, accent) => { app.S.voice.accent = accent; return app.spoken(app.DAILY.get(w)); };
    assert.equal(say("conduct", "us"), "conducked"); assert.equal(say("conduct", "uk"), "conducked");
    assert.equal(say("content", "us"), "konntent");
    assert.equal(say("complex", "us"), "commplecks"); assert.equal(say("complex", "uk"), "complex");
    assert.equal(say("wind", "us"), "wind");
    assert.equal(app.spoken({w: "conduct", pos: ["n.", "v."]}), "conduct"); // 字典詞條的第一個詞性是名詞
    assert.equal(app.spoken({w: "constructor", pos: ["n."]}), "constructor");
  },
};
const only = process.argv[2]; let bad = 0;
for (const [name, f] of Object.entries(tests)) {
  if (only && !name.includes(only)) continue;
  try { await f(); console.log("通過  " + name); } catch (e) { bad++; console.log("失敗  " + name + "\n" + e.stack); }
}
process.exit(bad ? 1 : 0);
