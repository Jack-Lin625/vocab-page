// 測試 index.html 的程式：node tools/test_app.mjs。不需要安裝套件；用假的瀏覽器物件、模擬日期和記憶體裡的 localStorage。
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const root = new URL("../", import.meta.url);
const html = fs.readFileSync(new URL("index.html", root), "utf8").replace(/\r\n/g, "\n");
const code = [...html.matchAll(/<script>\n([\s\S]*?)<\/script>/g)].map(m => m[1]);
const NAMES = "S, ACT, spoken, DAILY, loadRound, B, isEntry, parseBackup, mergeBackup, backupData, readBackup, fromLocal, get D() { return D; }";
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
    document: {hidden: false, querySelector: q => els[q] ??= el(), querySelectorAll: () => [], getElementById: () => null, createElement: el, body: el(), addEventListener: (t, f) => { (on[t] ??= []).push(f); }},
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
  "備份：匯出再匯入到空的瀏覽器，內容相同": async () => {
    const a = open(sample()); const text = JSON.stringify(a.app.backupData());
    const b = open({}); await b.app.readBackup(file(text)); assert.equal(b.app.B.bad, false);
    assert.deepEqual(b.store, {}, "確認前不能寫入");
    b.app.ACT.backupApply();
    for (const k of ["book", "daily", "voice", "score"]) assert.deepEqual(b.get(k), a.get(k), k);
    assert.equal(b.app.S.voice.accent, "uk"); assert.equal(b.app.D.done.length, 2);
    const before = {...b.store}; await b.app.readBackup(file(text)); b.app.ACT.backupApply(); assert.deepEqual(b.store, before, "重複匯入不變");
  },
  "備份：合併保留現有收藏和標記": async () => {
    const text = JSON.stringify(open(sample()).app.backupData());
    const mine = {"vocab.book": JSON.stringify({allocate: {status: "review", at: 9}, comply: {status: "known", at: 8}}), "vocab.last": '"comply"', "vocab.cache": "{}"};
    const b = open({...mine}); await b.app.readBackup(file(text));
    b.app.ACT.toggle("vendor"); // 預覽後才收藏的字也要留著
    b.app.ACT.backupApply(); const book = b.get("book");
    assert.deepEqual(Object.keys(book).sort(), ["allocate", "comply", "difficulty", "vendor"]);
    assert.equal(book.allocate.status, "review"); assert.equal(b.store["vocab.last"], mine["vocab.last"]); assert.equal(b.store["vocab.cache"], "{}");
  },
  "備份：背到一半的進度": async () => {
    const day = (done, cur, words = {}) => ({book: {}, voice: {accent: "us", rate: "normal"}, score: {right: 0, total: 0}, daily: {done: done.map(r => ({r, on: "2026-01-0" + r, right: 20, total: 20})), words, cur}});
    const cur = (r, card = 0) => ({r, on: "2026-01-09", phase: "cards", card, queue: [], right: 0}), {app} = open(), go = (a, b) => app.mergeBackup(a, b).data.daily;
    assert.equal(go(day([1], cur(2, 5)), day([1], cur(2, 9))).cur.card, 5, "兩邊都有時保留這裡的");
    assert.equal(go(day([1], cur(2)), day([1, 2, 3], null)).cur, null, "備份已背完就不再接著背");
    assert.equal(go(day([], null), day([1], cur(2, 7))).cur.card, 7);
    assert.equal(go(day([1, 2, 3], null), day([1], cur(2))).cur, null, "這裡已背完，不接備份的舊進度");
    const w = go(day([1], cur(2), {scene: {r: 2, on: "2026-01-09", ok: false}}), day([1], cur(2), {warm: {r: 2, on: "2026-01-09", ok: true}})).words;
    assert.deepEqual(Object.keys(w), ["scene"], "同一輪不混用兩邊的作答");
  },
  "備份：壞掉的檔案不改資料": async () => {
    const good = JSON.stringify(open(sample()).app.backupData()), broken = f => { const j = JSON.parse(good); f(j); return JSON.stringify(j); };
    const files = ["", "{", good.slice(0, -20), "[]", "null", '{"a":1}', "\u0000\u0001", broken(j => { j.app = "x"; }), broken(j => { j.version = 2; }), broken(j => { delete j.at; }),
      broken(j => { delete j.data; }), broken(j => { delete j.data.book; }), broken(j => { j.data.book = []; }), broken(j => { j.data.book.allocate = null; }), broken(j => { j.data.book.allocate.status = "toString"; }),
      broken(j => { j.data.book.difficulty.entry.ex = "x"; }), broken(j => { j.data.book.difficulty.entry.w = "other"; }), broken(j => { delete j.data.book.difficulty.entry.pos; }),
      broken(j => { j.data.daily.done = {}; }), broken(j => { j.data.daily.done.push(j.data.daily.done[0]); }), broken(j => { j.data.daily.done[0].on = "2026-02-30"; }), broken(j => { j.data.daily.words.warm.ok = 1; }),
      broken(j => { j.data.daily.cur = {}; }), broken(j => { j.data.voice.accent = "fr"; }), broken(j => { j.data.score.right = -1; }), good.replace('"allocate"', '"__proto__"')];
    const b = open(sample()), before = {...b.store};
    for (const [i, t] of files.entries()) { await b.app.readBackup(file(t)); assert.equal(b.app.B.bad, true, "檔案 " + i); assert.equal(b.app.B.file, null); b.app.ACT.backupApply(); assert.deepEqual(b.store, before, "檔案 " + i); }
  },
  "備份：寫到一半空間不足要復原": async () => {
    const text = JSON.stringify(open(sample()).app.backupData());
    for (const key of ["vocab.book", "vocab.daily", "vocab.voice", "vocab.score"]) {
      const opt = {}, b = open({"vocab.book": '{"comply":{"status":"known","at":8}}', "vocab.score": '{"right":1,"total":1}'}, "2026-01-10", opt), before = {...b.store};
      await b.app.readBackup(file(text)); let hit = false; opt.full = k => k === key && !hit && (hit = true);
      b.app.ACT.backupApply(); assert.equal(hit, true); assert.equal(b.app.B.bad, true); assert.deepEqual(b.store, before, key);
      assert.deepEqual(Object.keys(b.app.S.book), ["comply"]);
    }
  },
  "備份：字典和每輪單字的詞條都能通過檢查": async () => {
    const {app} = open(); let n = 0;
    for (const c of ["a", "q", "x"]) for (const [w] of JSON.parse(fs.readFileSync(new URL(`dict/${c}.json`, root), "utf8"))) { assert.ok(app.isEntry(JSON.parse(JSON.stringify(await app.fromLocal(w))), w), w); n++; }
    for (const f of fs.readdirSync(new URL("rounds", root))) await app.loadRound(parseInt(f));
    for (const [w, e] of app.DAILY) assert.ok(app.isEntry(JSON.parse(JSON.stringify(e)), w), w);
    assert.ok(n > 1000);
  },
};
const file = text => ({name: "b.json", size: text.length, text: async () => text});
/* 一份有收藏、兩輪進度、設定的資料 */
function sample() {
  const words = {}; for (const r of [1, 2]) for (const e of roundWords(r)) words[e.w] = {r, on: "2026-01-0" + r, ok: true};
  const e = {src: "ai", core: "", syn: [], ant: [], fam: [], root: [], tip: "", ...roundWords(1)[0]};
  return {"vocab.book": JSON.stringify({allocate: {status: "known", at: 1}, difficulty: {status: "new", at: 2, entry: e}}), "vocab.voice": '{"accent":"uk","rate":"slow"}', "vocab.score": '{"right":3,"total":5}',
    "vocab.daily": JSON.stringify({done: [1, 2].map(r => ({r, on: "2026-01-0" + r, right: 20, total: 20})), words, cur: null})};
}
const only = process.argv[2]; let bad = 0;
for (const [name, f] of Object.entries(tests)) {
  if (only && !name.includes(only)) continue;
  try { await f(); console.log("通過  " + name); } catch (e) { bad++; console.log("失敗  " + name + "\n" + e.stack); }
}
process.exit(bad ? 1 : 0);
