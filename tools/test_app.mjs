// 測試 index.html 的程式：node tools/test_app.mjs。列出 60 天模擬的每日數字：node tools/test_app.mjs sim。不需要安裝套件；用假的瀏覽器物件、模擬日期和記憶體裡的 localStorage。
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {build} from "./build_sw.mjs";

const root = new URL("../", import.meta.url);
const html = fs.readFileSync(new URL("index.html", root), "utf8").replace(/\r\n/g, "\n");
const scripts = h => [...h.matchAll(/<script>\n([\s\S]*?)<\/script>/g)].map(m => m[1]);
const NAMES = "get FX() { return FX; }, get PL() { return PL; }, weakStats, planMake, BUILTIN, get LX() { return LX; }, get EQ() { return EQ; }, earPages, earVoice, talkCut, get RX() { return RX; }, get RQ() { return RQ; }, readPages, readTick, uh, toIpa, get MX() { return MX; }, get MQ() { return MQ; }, mockPages, mockTick, mockClock, MOCK_MS, S, storySlip, F, fiveLeft, fiveTick, weekDays, markReview, get E() { return E; }, get W() { return W; }, EX, paceNow, freshWords, forecast, todayPlan, studyDays, ACT, spoken, DAILY, loadRound, B, isEntry, parseBackup, mergeBackup, backupData, readBackup, fromLocal, T, RV, ROUNDS, markMiss, missWords, infoOf, P, FIGHT, BOSSES, bossOpen, blitzOpts, alike, meaning, loadNear, SETS, get G() { return G; }, sameSound, soundsOf, listenOpts, startSet, addDays, dueAll, dueToday, reviewed, statsData, roundNo, render, get D() { return D; }, get V() { return V; }, get M() { return M; }, get X() { return X; }, Q, STAR, starOf, pickToeic, lookup, getEntry, sameSpell, MK, makeWords, makeReady, makePrompt, TALK, talkCut, talkList, talkNote, sentencesOf, get Y() { return Y; }, get L() { return L; }, BK, BANKS, bankFind, bankRange, bankHit, rowOf, setMark, listEntry, bankType, loadBank, fillEntry";
const files = {}; // 同一個單字檔只讀一次
export const roundWords = n => structuredClone(files[n] ??= JSON.parse(fs.readFileSync(new URL(`rounds/${String(n).padStart(3, "0")}.json`, root), "utf8")).words);

let toeicList; /* 全部多益單字，依官方排名 */
const toeicAll = () => toeicList ??= fs.readdirSync(new URL("toeic", root)).sort().flatMap(f => JSON.parse(fs.readFileSync(new URL("toeic/" + f, root), "utf8")).words);
const compile = (h, names) => { const [a, b] = scripts(h); return [new vm.Script(a), new vm.Script(b.replace(/\}\s*$/, `;globalThis.app = {${names}};\n}`))]; }, scriptsNow = compile(html, NAMES);

/* 開一個「分頁」。store 是 localStorage 的內容，clock.now 是現在時間 */
function open(store = {}, day = "2026-01-10", opt = {}) {
  const clock = {now: +new Date(day + "T10:00:00")}, els = {}, said = [], rates = [], uttered = [], timers = new Map(); let timerId = 0;
  const el = () => ({innerHTML: "", textContent: "", hidden: false, classList: {toggle() {}}, focus() {}, scrollIntoView() {}, querySelector: () => null, addEventListener() {}, append() {}, setAttribute() {}, removeAttribute() {}, click() {}});
  class FakeDate extends Date { constructor(...a) { a.length ? super(...a) : super(clock.now); } static now() { return clock.now; } }
  const on = {}, api = {cancels: 0};
  const ctx = {
    console, Date: FakeDate, Blob, Response, URL, structuredClone, AbortSignal, AbortController, setTimeout: (f, ms) => { if (!opt.timers) return 0; const id = ++timerId; timers.set(id, {f, ms}); return id; }, clearTimeout: id => { timers.delete(id); }, setInterval: () => 1, clearInterval() {}, performance: {now: () => clock.mono ?? clock.now}, // 計時器不會自己跑，測試時用 tick() 觸發
    location: {hash: opt.hash ?? "#today"},
    localStorage: {getItem: k => Object.hasOwn(store, k) ? store[k] : null, removeItem: k => { delete store[k]; },
      setItem: (k, v) => { if (opt.full?.(k, v)) throw Error("QuotaExceeded"); store[k] = String(v); }},
    document: {hidden: false, querySelector: q => els[q] ??= el(), querySelectorAll: () => [], getElementById: () => null, createElement: el, body: el(), addEventListener: (t, f) => { (on[t] ??= []).push(f); }},
    CSS: {escape: s => s}, SpeechSynthesisUtterance: class { constructor(t) { this.text = t; } },
    speechSynthesis: opt.mute ? undefined : {getVoices: () => opt.voices ?? [], cancel() { api.cancels++; }, speak: u => { said.push(u.text); rates.push(u.rate); uttered.push(u); opt.speak?.(u); }},
    fetch: async p => { p = p.split("?")[0]; const made = opt.round?.(p); if (made) return {ok: true, status: 200, json: async () => made}; if (opt.offline?.(p)) throw Error("offline"); const f = new URL(p, root); return fs.existsSync(f) ? {ok: true, status: 200, json: async () => JSON.parse(fs.readFileSync(f, "utf8"))} : {ok: false, status: 404}; },
    addEventListener: (t, f) => { (on[t] ??= []).push(f); }, scrollTo() {}
  };
  ctx.window = ctx; vm.createContext(ctx); if (opt.random) vm.runInContext("Math", ctx).random = opt.random;
  for (const s of opt.scripts ?? scriptsNow) s.runInContext(ctx);
  const app = ctx.app;
  return Object.assign(api, {app, uttered, timers, ctx, store, clock, els, said, rates, quiz: () => els["#v-quiz"].innerHTML, on, today: () => els["#v-today"].innerHTML,
    tick: () => on.visibilitychange.forEach(f => f()), wait: ms => { clock.now += ms; }, setDay: d => { clock.now = +new Date(d + "T10:00:00"); }, get: k => JSON.parse(store["vocab." + k] ?? "null")});
}
const settle = () => new Promise(r => setImmediate(r)); // 等載入單字檔（假的 fetch 不用真的等網路）

const tests = {
  "版本：改過網站的檔案後，有執行 node tools/build_sw.mjs": () => {
    assert.ok(build().ok, "檔案改過，但版本號和指紋沒有更新，使用者拿不到新版。請執行 node tools/build_sw.mjs");
    const add = f => new Map([[f, Buffer.concat([fs.readFileSync(new URL(f, root)), Buffer.from(" ")])]]), {n} = build();
    for (const f of ["index.html", "sw.js", "rounds/001.json", "toeic/001.json", "stories/001.json", "mock/001.json", "read/001.json", "listen/001.json", "lists/words.json", "lists/tsl.json", "dict/near.json", "dict/x.json", "manifest.webmanifest", "icons/icon-192.png", "vendor/tailwindcss-browser-4.1.13.js"]) { const r = build(add(f)); assert.equal(r.ok, f === "sw.js", f); if (f !== "sw.js") assert.equal(r.n, n + 1, f); }
  },
  "發音：每輪單字用第一個詞性的音": async () => {
    const {app} = open(), n = fs.readdirSync(new URL("rounds", root)).length;
    for (let i = 1; i <= n; i++) await app.loadRound(i);
    const say = (w, accent) => { app.S.voice.accent = accent; return app.spoken(app.DAILY.get(w)); };
    assert.equal(say("conduct", "us"), "conducked"); assert.equal(say("conduct", "uk"), "conducked");
    assert.equal(say("content", "us"), "konntent");
    assert.equal(say("complex", "us"), "commplecks"); assert.equal(say("complex", "uk"), "complex");
    assert.equal(say("wind", "us"), "wind"); assert.equal(say("refuse", "us"), "re-fuse"); assert.equal(say("combine", "uk"), "kombine"); assert.equal(say("extract", "us"), "ickstract"); assert.equal(say("construct", "us"), "constrruct"); assert.equal(say("implement", "us"), "implimment"); assert.equal(say("reject", "us"), "rijject"); assert.equal(say("graduate", "us"), "gradueight"); assert.equal(say("recall", "us"), "ricaul");
    assert.equal(app.spoken({w: "résumé", pos: ["n."]}), "rezza-may"); assert.equal(app.spoken({w: "conduct", pos: ["n.", "v."]}), "conduct"); // 字典詞條的第一個詞性是名詞
    assert.equal(app.spoken({w: "constructor", pos: ["n."]}), "constructor");
  },
  "備份：匯出再匯入到空的瀏覽器，內容相同": async () => {
    const a = open(sample()); const text = JSON.stringify(a.app.backupData());
    const b = open({}); await b.app.readBackup(file(text)); assert.equal(b.app.B.bad, false);
    assert.deepEqual(b.store, {}, "確認前不能寫入");
    b.app.ACT.backupApply();
    for (const k of ["book", "daily", "review", "voice", "score"]) assert.deepEqual(b.get(k), a.get(k), k);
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
    const day = (done, cur, words = {}) => ({book: {}, review: {}, voice: {accent: "us", rate: "normal"}, score: {right: 0, total: 0}, daily: {done: done.map(r => ({r, on: "2026-01-0" + r, right: 20, total: 20})), words, cur}});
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
    for (const key of ["vocab.book", "vocab.daily", "vocab.review", "vocab.voice", "vocab.score", "vocab.miss", "vocab.game"]) {
      const opt = {}, b = open({"vocab.book": '{"comply":{"status":"known","at":8}}', "vocab.score": '{"right":1,"total":1}', "vocab.daily": JSON.stringify({done: [], words: {}, cur: null})}, "2026-01-10", opt), before = {...b.store};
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
  "複習：隔 1、3、7、14 天，全部答對就完成": async () => {
    const p = await learned(1, "2026-01-10"); assert.equal(p.app.dueToday().length, 0, "完成當天不複習");
    for (const day of ["2026-01-11", "2026-01-14", "2026-01-21", "2026-02-04"]) {
      p.setDay(p.app.addDays(day, -1)); assert.equal(p.app.dueAll().length, 0, day + " 前一天不該到期");
      p.setDay(day); assert.equal(p.app.dueToday().length, 20, day); assert.equal(await review(p), 20); assert.equal(p.app.dueToday().length, 0);
    }
    assert.ok(Object.values(p.get("review")).every(x => x.s === 4 && x.due === null)); p.setDay("2030-01-01"); assert.equal(p.app.dueAll().length, 0);
  },
  "複習：答錯回到隔 1 天": async () => {
    const p = await learned(1, "2026-01-10");
    p.setDay("2026-01-11"); await review(p); p.setDay("2026-01-14");
    await review(p, w => w !== "shoot"); assert.deepEqual({...p.app.V.shoot}, {s: 0, due: "2026-01-15", last: "2026-01-14"}); assert.equal(p.app.V.announce.due, "2026-01-21");
    p.setDay("2026-01-15"); assert.deepEqual([...p.app.dueToday()], ["shoot"]); await review(p); assert.equal(p.app.V.shoot.due, "2026-01-18");
    for (const d of ["2026-01-18", "2026-01-25"]) { p.setDay(d); await review(p); }
    p.setDay("2026-02-08"); assert.equal(p.app.V.shoot.s, 3); await review(p, w => w !== "shoot"); assert.equal(p.app.V.shoot.s, 0, "14 天那次答錯也要重來");
  },
  "複習：漏掉幾天，間隔從實際複習日算": async () => {
    const p = await learned(1, "2026-01-10"); p.setDay("2026-01-20"); assert.equal(p.app.dueToday().length, 20);
    await review(p); assert.equal(p.app.V.shoot.due, "2026-01-23"); assert.equal(p.app.V.shoot.s, 1);
  },
  "複習：每天最多 30 字，逾期最久的先，其餘順延": async () => {
    const p = open(old([1, 2, 3], r => "2026-01-0" + r), "2026-01-10"); await settle();
    assert.equal(p.app.dueAll().length, 60); assert.equal(p.app.dueToday().length, 30); assert.match(p.today(), /今日待複習 <span[^>]*>30<\/span>[\s\S]*另外 30 字順延/);
    const first = [...p.app.dueToday()]; assert.deepEqual(first.map(w => p.app.D.words[w].r), [...Array(20).fill(1), ...Array(10).fill(2)]);
    assert.equal(await review(p, (w, i) => i % 2), 30); assert.equal(p.app.dueToday().length, 0, "今天額度用完"); assert.match(p.today(), /今天的複習完成了/);
    const again = open(p.store, "2026-01-10"); assert.equal(again.app.dueToday().length, 0, "重新整理不會多給額度");
    p.setDay("2026-01-11"); const next = [...p.app.dueToday()]; assert.equal(next.length, 30); assert.ok(next.slice(0, 10).every(w => p.app.D.words[w].r === 2)); assert.ok(next.slice(10).every(w => p.app.D.words[w].r === 3), "順延的先，昨天答錯的後");
    assert.equal(await review(p), 30); assert.equal(p.app.dueAll().length, 15, "剩昨天答錯的 15 字");
  },
  "複習：先複習才能開始新的一輪，背到一半的可以接著背": async () => {
    const p = await learned(1, "2026-01-10"); p.setDay("2026-01-11"); await home(p);
    assert.match(p.today(), /id="dayGo" disabled/); p.app.ACT.dayStart(); assert.equal(p.app.D.cur, null);
    await review(p); assert.doesNotMatch(p.today(), /id="dayGo" disabled/); p.app.ACT.dayStart(); assert.equal(p.app.D.cur.r, 2);
    p.app.ACT.dayPause(); p.setDay("2026-01-14"); await home(p); assert.doesNotMatch(p.today(), /id="dayGo" disabled/); p.app.ACT.dayStart(); assert.equal(p.app.T.on, true);
  },
  "複習：到期的字超過每天上限時，今天不開新的一輪": async () => {
    const p = open(old([1, 2], r => "2026-01-0" + r), "2026-01-10"); await settle();
    const shut = () => { assert.match(p.today(), /今天不開新的一輪/); assert.doesNotMatch(p.today(), /id="dayGo"/); p.app.ACT.dayStart(); assert.equal(p.app.D.cur, null); };
    assert.match(p.today(), /今天複習完還會剩 10 字/); shut();
    assert.equal(await review(p), 30); assert.match(p.today(), /今天的複習做完了，但還有 10 字到期沒複習/); shut();
    p.setDay("2026-01-11"); await home(p); assert.match(p.today(), /複習完上面的單字，就可以開始這一輪/); assert.match(p.today(), /id="dayGo" disabled/);
    assert.equal(await review(p), 10); assert.match(p.today(), /id="dayGo" >開始/); p.app.ACT.dayStart(); assert.equal(p.app.D.cur.r, 3);
    // 背到一半時就算積壓超過上限，也可以接著背
    p.app.ACT.dayStep(1); p.app.ACT.dayPause(); p.setDay("2026-01-20"); await home(p); assert.equal(p.app.dueAll().length, 40); assert.doesNotMatch(p.today(), /今天不開新的一輪/);
    await review(p); assert.equal(p.app.dueAll().length, 10); assert.match(p.today(), /id="dayGo" >繼續/); p.app.ACT.dayStart(); assert.equal(p.app.T.on, true); finish(p); assert.equal(p.app.D.done.at(-1).r, 3);
  },
  "最後一輪：只有 9 個字也能看卡、考克漏字、完成並排進複習": async () => {
    const words = roundWords(1).slice(0, 9), before = [...Array(90)].map((_, i) => i + 1), done = before.map(r => ({r, on: "2026-01-01", end: "2026-01-01", right: 20, total: 20}));
    const st = {"vocab.daily": JSON.stringify({done, words: {}, cur: null}), "vocab.review": "{}"};
    const round = f => f.includes("091") ? {round: 91, words: structuredClone(words)} : null;
    const p = open(st, "2026-01-10", {round}); await settle();
    p.app.ACT.dayStart(); assert.equal(p.app.D.cur.r, 91); assert.match(p.today(), /1 \/ 9/);
    for (let i = 0; i < 8; i++) { assert.equal(p.app.D.cur.phase, "cards"); p.app.ACT.dayStep(1); }
    assert.equal(p.app.D.cur.phase, "cards"); assert.match(p.today(), /9 \/ 9/); p.app.ACT.dayStep(1);
    assert.notEqual(p.app.D.cur.phase, "cards"); assert.match(p.today(), /已答對 <b[^>]*>0 \/ 9/);
    let n = 0; const asked = new Set(); // 第一題故意答錯，當輪要再考一次
    while (p.app.D.cur) { const q = p.app.T.q; asked.add(q.e.w); p.app.ACT.dayPick(n ? q.a : q.opts.find(o => o !== q.a)); p.app.ACT.dayNext(); assert.ok(++n <= 10); }
    assert.equal(n, 10); assert.deepEqual([...asked].sort(), words.map(e => e.w).sort());
    const d = p.app.D.done.at(-1); assert.deepEqual([d.r, d.right, d.total, d.end], [91, 8, 9, "2026-01-10"]);
    assert.equal(Object.keys(p.get("review")).length, 9); assert.equal(p.app.dueToday().length, 0);
    p.setDay("2026-01-11"); await home(p); assert.equal(p.app.dueToday().length, 9); assert.equal(await review(p), 9); assert.match(p.today(), /還沒準備好/);
  },
  "模擬 60 天：全部答對，積壓不會一直增加": async () => { checkSim(await simulate(60, 0, 1), "全部答對"); },
  "模擬 60 天：答錯 20%，積壓不會一直增加": async () => { for (const seed of [1, 2, 3]) checkSim(await simulate(60, .2, seed), "種子 " + seed); },
  "模擬 365 天：答錯 20%，積壓不會一直增加": async () => { checkSim(await simulate(365, .2, 1), "365 天"); },
  "升級：第 1 輪上線版（cd70f45）存下的收藏、進度、設定都保留": async () => {
    for (const stage of ["背完", "單字卡", "克漏字"]) {
      const st = await liveData(stage), before = {...st}; assert.ok(!("vocab.review" in st)); assert.equal(Object.keys(st).length, 6, "六種舊資料都要有");
      const p = open(st, "2026-01-12"); await settle();
      for (const k in before) assert.equal(st[k], before[k], stage + "：開啟後 " + k + " 不變");
      assert.deepEqual(Object.keys(p.app.S.book).sort(), ["allocate", "comply", "difficulty"]); assert.equal(p.app.S.book.comply.status, "known"); assert.equal(p.app.S.book.allocate.status, "review"); assert.equal(p.app.S.book.difficulty.entry.w, "difficulty");
      assert.deepEqual({...p.app.S.voice}, {accent: "uk", rate: "slow"}); assert.deepEqual({...p.app.S.score}, {right: 1, total: 2}); assert.equal(p.app.S.word, "comply"); assert.ok(p.app.S.cache.comply);
      if (stage === "背完") {
        const done = JSON.parse(before["vocab.daily"]).done; assert.deepEqual(p.get("daily").done, done); assert.equal(done[0].right, 17); assert.ok(!("end" in done[0]));
        assert.equal(p.app.dueToday().length, 20, "用原本完成日補排"); assert.ok(Object.values(p.app.V).every(x => x.due === "2026-01-11"));
        assert.equal(await review(p), 20); assert.equal(st["vocab.daily"], before["vocab.daily"]); p.app.ACT.dayStart(); assert.equal(p.app.D.cur.r, 2);
      } else {
        assert.ok(!("vocab.review" in st), "還沒背完不排複習"); p.app.ACT.dayStart(); assert.equal(p.app.D.cur.r, 1);
        if (stage === "單字卡") { assert.equal(p.app.D.cur.card, 5); assert.match(p.today(), /6 \/ 20/); } else assert.match(p.today(), /已答對 <b[^>]*>7 \/ 20/);
        finish(p); assert.equal(p.app.D.done.length, 1); assert.equal(Object.keys(p.app.V).length, 20);
      }
      for (const k of ["book", "voice", "score", "last", "cache"]) assert.equal(st["vocab." + k], before["vocab." + k], stage + "：使用後 " + k + " 不變");
      const q = open({}); await q.app.readBackup(file(JSON.stringify(p.app.backupData()))); assert.equal(q.app.B.bad, false, q.app.B.msg); q.app.ACT.backupApply(); for (const k of ["book", "daily", "voice", "score"]) assert.deepEqual(q.get(k), p.get(k), "備份 " + k);
    }
  },
  "複習：舊資料升級用原本的完成日期，原資料不變": async () => {
    const st = old([1, 2], r => "2026-01-0" + r); const d = JSON.parse(st["vocab.daily"]);
    for (const w in d.words) if (d.words[w].r === 2) { d.words[w].on = "2026-01-03"; break; } // 跨午夜，隔天才完成
    st["vocab.daily"] = JSON.stringify(d); st["vocab.book"] = '{"comply":{"status":"known","at":1}}'; const before = {...st};
    const p = open(st, "2026-01-02"); assert.equal(Object.keys(p.app.V).length, 40);
    assert.equal(p.app.V.shoot.due, "2026-01-02"); assert.equal(p.app.V.warm.due, "2026-01-04");
    for (const k in before) assert.equal(st[k], before[k], k); assert.deepEqual(Object.keys(st).sort(), [...Object.keys(before), "vocab.review"].sort());
    await review(p); const saved = st["vocab.review"]; open(st, "2026-01-02"); assert.equal(st["vocab.review"], saved, "再開一次不會重排");
    const empty = {}; open(empty); assert.deepEqual(empty, {}, "新使用者不寫入資料");
  },
  "複習：斷線可重試，單字檔沒有的字略過": async () => {
    const st = old([1], () => "2026-01-01"), d = JSON.parse(st["vocab.daily"]); d.words.zzz = {r: 1, on: "2026-01-01", ok: true}; st["vocab.daily"] = JSON.stringify(d);
    let off = true; const p = open(st, "2026-01-10", {offline: f => off && f.includes("001")}); await settle();
    p.app.ACT.reviewStart(); await settle(); assert.match(p.today(), /沒有載入成功/); off = false; p.app.ACT.dayReload(); await settle();
    assert.equal(await review(p), 20); assert.equal(p.app.RV.on, false); assert.equal(p.app.dueToday().length, 0);
  },
  "複習：全部輪次背完、下一輪還沒有時，仍可複習": async () => {
    const n = fs.readdirSync(new URL("rounds", root)).length, p = open(old([...Array(n)].map((_, i) => i + 1), () => "2026-01-01"), "2026-01-10"); await settle();
    assert.match(p.today(), /今日待複習/); assert.match(p.today(), /還沒準備好/); assert.equal(await review(p), 30);
  },
  "複習：備份包含複習紀錄，取較新的一份": async () => {
    const p = await learned(1, "2026-01-10"), older = JSON.stringify(p.app.backupData()); p.setDay("2026-01-11"); await review(p, w => w !== "shoot"); const newer = JSON.stringify(p.app.backupData()), now = p.store["vocab.review"];
    await p.app.readBackup(file(older)); p.app.ACT.backupApply(); assert.equal(p.store["vocab.review"], now, "舊備份不能蓋掉新進度");
    const q = open({}); await q.app.readBackup(file(older)); q.app.ACT.backupApply(); await q.app.readBackup(file(newer)); q.app.ACT.backupApply(); assert.deepEqual(q.get("review"), JSON.parse(now));
    const j = JSON.parse(newer); j.data.review.shoot.due = "明天"; await q.app.readBackup(file(JSON.stringify(j))); assert.equal(q.app.B.bad, true);
  },
  "複習：四個階段輪流考 quiz2、quiz，新的一輪只考 quiz": async () => {
    const all = roundWords(1).map((e, i) => ({...e, quiz2: second(e, i)})), round = f => f.includes("001") ? {round: 1, words: structuredClone(all)} : null, by = new Map(all.map(e => [e.w, e]));
    const p = open({}, "2026-01-10", {round}); await settle(); p.app.ACT.dayStart(); for (let i = 0; i < 20; i++) p.app.ACT.dayStep(1);
    while (p.app.D.cur) { const e = by.get(p.app.T.q.e.w); same(p, e.quiz, e.quiz2); p.app.ACT.dayNext(); }
    for (const [s, day] of ["2026-01-11", "2026-01-14", "2026-01-21", "2026-02-04"].entries()) {
      p.setDay(day); await home(p); p.app.ACT.reviewStart(); await settle(); let n = 0;
      while (p.app.RV.on) { const e = by.get(p.app.T.q.e.w); assert.equal(p.app.V[e.w].s, s); same(p, ...(s % 2 ? [e.quiz, e.quiz2] : [e.quiz2, e.quiz])); p.app.ACT.dayNext(); n++; }
      assert.equal(n, 20, day);
    }
    assert.ok(Object.values(p.get("review")).every(x => x.s === 4 && Object.keys(x).join() === "s,due,last"), "複習紀錄的格式不變");
  },
  "複習：答錯回到階段 0，隔天考 quiz2；部分單字沒有 quiz2 時考 quiz": async () => {
    const all = roundWords(1).map((e, i) => { const {quiz2, ...x} = e; return i % 2 ? x : {...x, quiz2: second(e, i)}; }), round = f => f.includes("001") ? {round: 1, words: structuredClone(all)} : null, by = new Map(all.map(e => [e.w, e]));
    const p = open(old([1], () => "2026-01-10"), "2026-01-11", {round}); await settle();
    const turn = async (day, wrong) => { p.setDay(day); await home(p); p.app.ACT.reviewStart(); await settle(); let n = 0;
      while (p.app.RV.on) { const e = by.get(p.app.T.q.e.w), z = p.app.V[e.w].s % 2 === 0 && e.quiz2 || e.quiz; same(p, z, z === e.quiz ? null : e.quiz, wrong); p.app.ACT.dayNext(); n++; } return n; };
    assert.equal(await turn("2026-01-11"), 20); assert.equal(await turn("2026-01-14", true), 20); assert.ok(Object.values(p.app.V).every(x => x.s === 0)); assert.equal(await turn("2026-01-15"), 20);
  },
  "第二題：收藏、舊進度和舊備份的格式不變": async () => {
    const all = roundWords(1).map((e, i) => ({...e, quiz2: second(e, i)})), round = f => f.includes("001") ? {round: 1, words: structuredClone(all)} : null;
    const text = JSON.stringify(open(sample()).app.backupData()), st = {...sample()}, before = {...st}, p = open(st, "2026-01-10", {round}); await settle();
    for (const k in before) assert.equal(st[k], before[k], k); assert.equal(await review(p), 30); assert.equal(st["vocab.daily"], before["vocab.daily"]);
    p.app.ACT.toggle("purchase"); const e = p.get("book").purchase.entry; assert.ok(e.quiz); assert.ok(!("quiz2" in e), "收藏不存第二題");
    const q = open({}, "2026-01-10", {round}); await q.app.readBackup(file(text)); assert.equal(q.app.B.bad, false); q.app.ACT.backupApply(); assert.deepEqual(q.get("daily"), JSON.parse(before["vocab.daily"])); assert.equal(await review(q), 30);
  },
  "我會了：標記後跳下一張，回到那張可以取消，重新整理後還在": async () => {
    const p = open({}); await settle(); p.app.ACT.dayStart(); const [a, b] = roundWords(1).map(e => e.w);
    assert.match(p.today(), /這個字我會了/); p.app.ACT.dayKnown(a); assert.equal(p.app.D.cur.card, 1); assert.deepEqual(p.get("daily").cur.known, [a]);
    p.app.ACT.dayKnown(b); p.app.ACT.dayStep(-1); assert.match(p.today(), /已標記會了，按這裡取消/);
    const q = open(p.store); await settle(); q.app.ACT.dayStart(); assert.equal(q.app.D.cur.card, 1); assert.deepEqual([...q.app.D.cur.known], [a, b]);
    q.app.ACT.dayKnown(b); assert.equal(q.app.D.cur.card, 1, "取消時留在原地"); assert.match(q.today(), /這個字我會了/); q.app.ACT.dayStep(-1); q.app.ACT.dayKnown(a);
    assert.ok(!("known" in q.get("daily").cur), "全部取消後和沒標記過一樣");
    while (q.app.D.cur.card < 19) q.app.ACT.dayStep(1); const last = roundWords(1)[19].w; q.app.ACT.dayKnown(last);
    assert.equal(q.app.D.cur.phase, "cards", "最後一張留在原地"); assert.match(q.today(), /按這裡取消/); q.app.ACT.dayStep(1); assert.equal(q.app.D.cur.phase, "quiz");
    q.app.ACT.dayKnown(last); assert.deepEqual([...q.app.D.cur.known], [last], "開始考之後不能改標記"); assert.equal(q.app.D.cur.queue.length, 20, "標記的字也要考");
  },
  "我會了：答對從階段 2 開始，答錯、取消、沒標記的從階段 0 開始": async () => {
    const p = open({}); await settle(); p.app.ACT.dayStart(); const w = roundWords(1).map(e => e.w);
    for (let i = 0; i < 4; i++) p.app.ACT.dayKnown(w[i]); p.app.ACT.dayStep(-1); p.app.ACT.dayKnown(w[3]);
    finish(p, x => x !== w[1] && x !== w[5]);
    const V = p.get("review"), fresh = {s: 0, due: "2026-01-11", last: null}, known = {s: 2, due: "2026-01-17", last: null};
    for (const [i, x] of w.entries()) assert.deepEqual(V[x], i === 0 || i === 2 ? known : fresh, x);
    assert.match(p.today(), /2 個字已經會，7 天後再複習；18 個字要從頭複習/); const q = open(p.store); await settle(); assert.match(q.today(), /2 個字已經會/, "重新整理後結果還在");
    q.setDay("2026-01-11"); await home(q); assert.equal(await review(q), 18); q.setDay("2026-01-17"); await home(q); assert.ok(q.app.dueToday().includes(w[0]));
    await review(q, x => x !== w[2]); assert.deepEqual(q.get("review")[w[0]], {s: 3, due: "2026-01-31", last: "2026-01-17"}); assert.equal(q.get("review")[w[2]].s, 0);
  },
  "我會了：考到一半重新整理、跨午夜完成": async () => {
    const p = open({}); await settle(); p.app.ACT.dayStart(); const w = roundWords(1).map(e => e.w); w.slice(0, 8).forEach(x => p.app.ACT.dayKnown(x));
    while (p.app.D.cur.phase === "cards") p.app.ACT.dayStep(1);
    for (let i = 0; i < 10; i++) { p.app.ACT.dayPick(p.app.T.q.a); p.app.ACT.dayNext(); }
    const q = open(p.store); q.setDay("2026-01-11"); await settle(); finish(q); assert.equal(q.app.D.done[0].on, "2026-01-10"); assert.equal(q.app.D.done[0].end, "2026-01-11");
    const V = q.get("review"); for (const [i, x] of w.entries()) assert.deepEqual(V[x], i < 8 ? {s: 2, due: "2026-01-18", last: null} : {s: 0, due: "2026-01-12", last: null}, x);
  },
  "我會了：沒有標記時和原本相同，背到一半的標記可以備份": async () => {
    const p = await learned(1, "2026-01-10"); assert.ok(Object.values(p.get("review")).every(x => x.s === 0 && x.due === "2026-01-11")); assert.match(p.today(), /0 個字已經會[\s\S]*20 個字要從頭複習/);
    p.setDay("2026-01-11"); await review(p); p.app.ACT.dayStart(); const w = roundWords(2)[0].w; p.app.ACT.dayKnown(w);
    const j = p.app.backupData(), q = open({}); await q.app.readBackup(file(JSON.stringify(j))); q.app.ACT.backupApply(); assert.deepEqual(q.get("daily").cur.known, [w]);
    j.data.daily.cur.known = "x"; await q.app.readBackup(file(JSON.stringify(j))); assert.equal(q.app.B.bad, true);
  },
  "常錯字：每日一輪答錯會累計，同一輪重考又錯只算一次": async () => {
    const p = open({}); await settle(); p.app.ACT.dayStart(); while (p.app.D.cur.phase === "cards") p.app.ACT.dayStep(1);
    const bad = p.app.T.q.e.w; let n = 0; // 同一個字錯 3 次，其他都對
    while (p.app.D.cur) { const q = p.app.T.q; p.app.ACT.dayPick(q.e.w === bad && n++ < 3 ? q.opts.find(o => o !== q.a) : q.a); p.app.ACT.dayNext(); }
    assert.equal(n, 4); assert.deepEqual(p.get("miss"), {[bad]: {n: 1, on: "2026-01-10", ok: []}}, "重考答對也不算");
    p.setDay("2026-01-11"); await review(p, w => w !== bad); assert.deepEqual(p.get("miss")[bad], {n: 2, on: "2026-01-11", ok: []}); assert.equal(Object.keys(p.get("miss")).length, 1);
    p.setDay("2026-01-12"); await home(p); await review(p); assert.deepEqual(p.get("miss")[bad].ok, ["2026-01-12"]);
  },
  "常錯字：在不同的 3 天答對才移出，中間答錯重新計算": async () => {
    const p = open({}), e = {...roundWords(1)[0], src: "ai"}, w = e.w, {markMiss, DAILY} = p.app; await settle(); assert.ok(DAILY.has(w));
    const go = (day, ok) => { p.setDay(day); markMiss(e, ok); return p.get("miss")?.[w]; };
    markMiss(e, true); assert.equal(p.get("miss"), null, "沒錯過的字答對不會加入");
    go("2026-01-01", false); go("2026-01-01", true); assert.equal(go("2026-01-01", true).ok.length, 1, "同一天只算一次"); assert.equal(go("2026-01-02", true).ok.length, 2);
    assert.deepEqual(go("2026-01-03", false), {n: 2, on: "2026-01-03", ok: []}); go("2026-01-04", true); go("2026-01-05", true); assert.ok(go("2026-01-05", true)); assert.equal(go("2026-01-09", true), undefined);
    assert.deepEqual(go("2026-01-10", false), {n: 1, on: "2026-01-10", ok: []}, "移出後再錯，從 1 次算起");
    p.app.markMiss({w: "constructor", src: "local"}, false); assert.equal(p.get("miss").constructor.n, 1);
  },
  "常錯字：清單依次數排序，可以看單字卡、發音、開始練習": async () => {
    const [a, b] = roundWords(1), miss = {[a.w]: {n: 1, on: "2026-01-05", ok: ["2026-01-06"]}, [b.w]: {n: 4, on: "2026-01-02", ok: []}, conduct: {n: 2, on: "2026-01-03", ok: []}};
    const r = [...Array(HAVE)].findIndex((_, i) => roundWords(i + 1).some(e => e.w === "conduct")) + 1, st = {...old([1, r], () => "2026-01-01"), "vocab.miss": JSON.stringify(miss)};
    const p = open(st, "2026-01-10", {hash: "#wordbook"}), book = () => p.els["#v-wordbook"].innerHTML; assert.match(book(), /常錯字 3/); p.app.ACT.bookTab("miss"); await settle(); await settle();
    const at = [b.w, "conduct", a.w].map(w => book().indexOf(`朗讀 ${w}"`)); assert.ok(at.every(x => x > 0) && at[0] < at[1] && at[1] < at[2]); assert.match(book(), /錯 4 次/); assert.ok(book().includes(b.zh)); assert.match(book(), /已在 1 天答對，再 2 天就移出/);
    assert.match(book(), /data-say="conducked"/, "發音用 SAY"); p.app.ACT.missCard(b.w); assert.ok(book().includes(b.col[0][0]) && book().includes("例句")); p.app.ACT.missCard(""); assert.match(book(), /開始練習[\s\S]*拼字<[\s\S]*聽音選字<[\s\S]*克漏字</);
    const before = [st["vocab.daily"], st["vocab.review"]]; p.app.ACT.missGo("cloze"); assert.equal(p.ctx.location.hash, "quiz"); p.ctx.location.hash = "#quiz"; p.on.hashchange[0](); await settle();
    const q = p.app.S.quiz; assert.ok(Object.hasOwn(miss, q.w)); p.app.ACT.pick(q.opts.find(o => o !== q.w)); assert.equal(p.get("miss")[q.w].n, miss[q.w].n + 1); assert.deepEqual([st["vocab.daily"], st["vocab.review"]], before);
    const none = open({}, "2026-01-10", {hash: "#wordbook"}); none.app.ACT.bookTab("miss"); assert.match(none.els["#v-wordbook"].innerHTML, /目前沒有常錯字/); assert.deepEqual(none.store, {});
  },
  "常錯字：載入失敗可以重試，查不到的字不會卡住": async () => {
    let off = true; const st = {...old([1], () => "2026-01-01"), "vocab.miss": JSON.stringify({[roundWords(1)[0].w]: {n: 1, on: "2026-01-02", ok: []}, qqzzq: {n: 1, on: "2026-01-02", ok: []}})};
    const p = open(st, "2026-01-10", {hash: "#wordbook", offline: () => off}), book = () => p.els["#v-wordbook"].innerHTML; p.app.ACT.bookTab("miss"); await settle(); await settle(); assert.match(book(), /沒有載入成功/);
    off = false; p.app.ACT.missReload(); await settle(); await settle(); assert.doesNotMatch(book(), /沒有載入成功|載入中/); assert.match(book(), /找不到這個字的資料/); assert.ok(book().includes(roundWords(1)[0].zh));
  },
  "常錯字：備份包含清單，舊備份仍可匯入，合併取較新的": async () => {
    const x = (n, on, ok = []) => ({n, on, ok}), a = open({...sample(), "vocab.miss": JSON.stringify({warm: x(3, "2026-01-05"), shoot: x(1, "2026-01-02", ["2026-01-09"])})}), j = JSON.parse(JSON.stringify(a.app.backupData()));
    const b = open({}); await b.app.readBackup(file(JSON.stringify(j))); assert.equal(b.app.B.bad, false, b.app.B.msg); b.app.ACT.backupApply(); assert.deepEqual(b.get("miss"), a.get("miss")); assert.equal(b.app.missWords()[0], "warm");
    await b.app.readBackup(file(JSON.stringify(b.app.backupData()))); b.app.ACT.backupApply(); assert.deepEqual(b.get("miss"), a.get("miss"), "重複匯入不變");
    const mine = {warm: x(4, "2026-01-08"), shoot: x(2, "2026-01-08"), scene: x(1, "2026-01-08")}, c = open({"vocab.miss": JSON.stringify(mine)}); await c.app.readBackup(file(JSON.stringify(j))); c.app.ACT.backupApply();
    assert.deepEqual(c.get("miss"), {...mine, shoot: j.data.miss.shoot});
    const older = structuredClone(j); delete older.data.miss; const d = open({"vocab.miss": JSON.stringify(mine)}); await d.app.readBackup(file(JSON.stringify(older))); assert.equal(d.app.B.bad, false, d.app.B.msg); d.app.ACT.backupApply(); assert.deepEqual(d.get("miss"), mine, "舊備份不會清掉清單"); assert.equal(d.app.D.done.length, 2);
    for (const f of [m => { m.warm.n = 0; }, m => { m.warm.on = "x"; }, m => { m.warm.ok = null; }, m => { m.warm.ok = ["2026-01-01", "2026-01-01"]; }, m => { m.warm.entry = {}; }]) { const k = structuredClone(j); f(k.data.miss); await d.app.readBackup(file(JSON.stringify(k))); assert.equal(d.app.B.bad, true); }
  },
  "練習：舊的 #quiz 網址能用，預設是克漏字，導覽列只有 6 個連結": () => {
    const p = open({}, "2026-01-10", {hash: "#quiz"}); assert.match(p.quiz(), /克漏字<\/button>[\s\S]*拼字<\/button>[\s\S]*聽音選字<\/button>/); assert.match(p.quiz(), /全部字庫/); assert.ok(p.app.S.quiz); p.app.ACT.pick(p.app.S.quiz.w); assert.equal(p.get("score").right, 1);
    const nav = html.match(/<nav[\s\S]*?<\/nav>/)[0]; assert.equal(nav.match(/<a /g).length, 6); assert.match(nav, /href="#quiz"[^>]*>練習</);
  },
  "拼字：10 題，忽略大小寫和前後空白，結束列出答錯的字，不改複習進度": async () => {
    const st = old([1, 2], () => "2026-01-01"), p = open(st, "2026-01-10", {hash: "#quiz"}), before = [st["vocab.daily"], st["vocab.review"]]; p.app.ACT.mode("spell"); assert.match(p.quiz(), /共 40 個字/);
    await p.app.ACT.setStart(); const s = p.app.P.set; assert.equal(s.list.length, 10); assert.equal(new Set(s.list.map(q => q.e.w)).size, 10); const bad = [];
    for (let i = 0; i < 10; i++) {
      const e = s.list[i].e, h = p.quiz(); assert.ok(!new RegExp(`\\b${e.w}\\b`, "i").test(h), "作答前不能露出單字"); assert.ok(h.includes(`${e.w.length} 個字母`)); assert.match(h, new RegExp(`第一個字母是 <b[^>]*>${e.w[0]}<`));
      const v = i === 3 ? "wrongx" : i === 5 ? "" : `  ${i % 2 ? e.w.toUpperCase() : e.w[0].toUpperCase() + e.w.slice(1)} `; if (i === 3 || i === 5) bad.push(e.w);
      if (v) p.app.ACT.setPick(v); else p.app.ACT.setGiveUp(); assert.equal(s.ok, !bad.includes(e.w)); p.app.ACT.setPick(e.w); assert.equal(s.pick, v, "不能重複作答");
      assert.ok(p.quiz().includes(`>${e.w}</p>`)); assert.match(p.quiz(), /例句/); if (i === 3) assert.match(p.quiz(), /你打的是[\s\S]*wrongx/); p.app.ACT.setNext();
    }
    assert.match(p.quiz(), /答對 8 題，共 10 題/); for (const w of bad) assert.ok(p.quiz().includes(`>${w}</b>`)); assert.deepEqual(Object.keys(p.get("miss")).sort(), bad.sort());
    assert.deepEqual([st["vocab.daily"], st["vocab.review"]], before); assert.ok(!("vocab.score" in st), "不算進克漏字答對率");
  },
  "拼字：片語、撇號、送出空白": async () => {
    const book = Object.fromEntries(["carry out"].map(w => [w, {status: "new", at: 1, entry: {w, src: "local", zh: "執行", pos: ["v."], us: "", uk: "", core: "", ex: [], col: [], syn: [], ant: [], fam: [], root: [], tip: ""}}]));
    const p = open({"vocab.book": JSON.stringify(book)}, "2026-01-10", {hash: "#quiz"}); p.app.ACT.mode("spell"); p.app.ACT.setSrc("book"); assert.match(p.quiz(), /不到 10 個/); await p.app.ACT.setStart();
    assert.match(p.quiz(), /8 個字母/); const send = v => { p.els["#spellIn"] = {value: v, focus() {}}; p.on.submit[0]({target: {id: "spellForm"}, preventDefault() {}}); };
    send("   "); assert.equal(p.app.P.set.pick, null, "空白不算作答"); send(" Carry   OUT "); assert.equal(p.app.P.set.ok, true);
    p.app.ACT.mode("listen"); await p.app.ACT.setStart(); assert.match(p.quiz(), /都沒有音標/);
  },
  "練習：沒有單字時說明原因，載入失敗可以重試": async () => {
    const p = open({}, "2026-01-10", {hash: "#quiz"}); for (const m of ["spell", "listen"]) { p.app.ACT.mode(m); for (const [k, r] of [["learned", /還沒有背過的單字/], ["miss", /常錯字清單是空的/], ["book", /單字本還是空的/]]) { p.app.ACT.setSrc(k); assert.match(p.quiz(), r); assert.doesNotMatch(p.quiz(), /data-act="setStart"/); } }
    p.app.ACT.src("miss"); p.app.ACT.mode("cloze"); assert.match(p.quiz(), /常錯字清單是空的/); assert.deepEqual(p.store, {});
    let off = true; const q = open(old([1], () => "2026-01-01"), "2026-01-10", {hash: "#quiz", offline: () => off}); q.app.ACT.mode("spell"); await q.app.ACT.setStart(); assert.match(q.quiz(), /沒有載入成功/); off = false; await q.app.ACT.setStart(); assert.equal(q.app.P.set.list.length, 10);
  },
  "聽音選字：自動播放、重播、慢速，用 SAY 的唸法": async () => {
    const r = [...Array(HAVE)].findIndex((_, i) => roundWords(i + 1).some(e => e.w === "conduct")) + 1, st = {...old([r], () => "2026-01-01"), "vocab.miss": JSON.stringify({conduct: {n: 1, on: "2026-01-02", ok: []}})}, p = open(st, "2026-01-10", {hash: "#wordbook"});
    p.app.ACT.bookTab("miss"); p.app.ACT.missGo("listen"); p.ctx.location.hash = "#quiz"; p.on.hashchange.forEach(f => f()); await settle(); await settle();
    assert.deepEqual(p.said, ["conducked"]); p.app.ACT.setPlay(); p.app.ACT.setPlay("slow"); assert.deepEqual(p.said, Array(3).fill("conducked")); assert.deepEqual(p.rates, [1, 1, .6]);
    const o = p.app.P.set.list[0].opts; assert.equal(o.length, 4); assert.ok(o.includes("conduct")); p.app.ACT.setPick("conduct"); assert.equal(p.app.P.set.ok, true); assert.deepEqual(p.get("miss").conduct.ok, ["2026-01-10"]); assert.match(p.quiz(), /例句/);
  },
  "聽音選字：選項沒有同音字": async () => {
    const {app} = open(), e = (w, us, uk = us) => ({w, us, uk}); await settle();
    for (const [a, b] of [[e("principle", "/ˈprɪnsəpl/"), e("principal", "/ˈprɪnsəpəl/")], [e("affect", "/əˈfekt/"), e("effect", "/ɪˈfekt/")], [e("metal", "/ˈmetl/"), e("medal", "/ˈmedl/")], [e("whether", "/ˈhwɛðɝ/"), e("weather", "/ˈweðər/")], [e("presence", "/ˈprezns/"), e("presents", "/ˈprezənts/")], [e("sauce", "/sɔːs/"), e("source", "/sɔːrs/", "/sɔːs/")], [e("writer", "/ˈraɪtər/"), e("rider", "/ˈraɪdər/")]]) assert.ok(app.sameSound(a, b), a.w);
    for (const [a, b] of [[e("price", "/praɪs/"), e("prize", "/praɪz/")], [e("ship", "/ʃɪp/"), e("sheep", "/ʃiːp/")], [e("pain", "/peɪn/"), e("pen", "/pen/")]]) assert.ok(!app.sameSound(a, b), a.w);
    for (let i = 1; i <= HAVE; i++) await app.loadRound(i); // 全部單字都載入，是最容易碰到同音字的情況
    for (let i = 1; i <= HAVE; i += 6) for (const x of roundWords(i)) { const o = app.listenOpts(x); assert.equal(new Set(o).size, 4, x.w); assert.ok(o.includes(x.w)); const y = o.map(w => app.DAILY.get(w) ?? app.infoOf(w)); for (const a of y) for (const b of y) assert.ok(a === b || !app.sameSound(a, b), `${a.w} / ${b.w}`); }
  },
  "聽音選字：沒有語音、播放失敗時有說明，不會卡住": async () => {
    const st = () => old([1], () => "2026-01-01"), a = open(st(), "2026-01-10", {hash: "#quiz", mute: true}); a.app.ACT.mode("listen"); assert.match(a.quiz(), /不能播放語音/); await a.app.ACT.setStart(); assert.match(a.quiz(), /改做拼字/); a.app.ACT.mode("spell"); await a.app.ACT.setStart(); assert.equal(a.app.P.set.list.length, 10);
    const b = open(st(), "2026-01-10", {hash: "#quiz"}); b.app.ACT.mode("listen"); assert.match(b.quiz(), /找不到這台裝置的語音/); await b.app.ACT.setStart(); for (let i = 0; i < 10; i++) b.app.ACT.setNext(); assert.match(b.quiz(), /跳過 10 題/); assert.equal(b.get("miss"), null);
    const c = open(st(), "2026-01-10", {hash: "#quiz", voices: [{lang: "en-US"}], speak: u => u.onerror({error: "synthesis-failed"})}); c.app.ACT.mode("listen"); assert.doesNotMatch(c.quiz(), /找不到這台裝置/); await c.app.ACT.setStart(); assert.match(c.quiz(), /沒有播放成功[\s\S]*跳過這題/);
  },
  "快答：計分、連對、最高分，答錯計入常錯字，答對不算，不改複習進度": async () => {
    const [a, b] = roundWords(1), miss = {[a.w]: {n: 1, on: "2026-01-02", ok: ["2026-01-03"]}}, st = {...old([1, 2], () => "2026-01-01"), "vocab.miss": JSON.stringify(miss)}, p = await blitz(st), before = [st["vocab.daily"], st["vocab.review"]], g = p.app.P.blitz;
    assert.equal(g.state, "ask"); let score = 0;
    for (let i = 0; i < 8; i++) { p.wait(300); assert.ok(p.quiz().includes(`>${g.e.w}</h2>`)); score += 10 + Math.min(i * 2, 10); p.app.ACT.blitzPick(g.e.w); assert.equal(g.score, score); assert.equal(g.combo, i + 1); }
    assert.deepEqual(p.get("miss"), miss, "答對不更新常錯字"); p.wait(300); const bad = g.e, w = bad.w, was = p.get("miss")[w]?.n ?? 0; p.app.ACT.blitzPick(g.opts.find(o => o !== g.e).w);
    assert.equal(g.combo, 0); assert.equal(g.score, score); assert.equal(p.get("miss")[w].n, was + 1); assert.match(p.quiz(), /答錯。/);
    for (let i = 0; i < 60; i++) { p.wait(300); p.app.ACT.blitzPick(g.e === bad ? g.opts.find(o => o !== g.e).w : g.e.w); } assert.equal(p.get("miss")[w].n, was + 1, "同一場同一個字只算錯一次"); assert.equal(g.top, Math.max(g.top, 8));
    const open1 = g.e.w; p.wait(60000); p.tick(); assert.equal(g.state, "end"); if (open1 !== w && open1 !== a.w) assert.ok(!p.get("miss")[open1], "時間到還沒作答的不算錯"); assert.match(p.quiz(), /新的最高分/); assert.ok(p.quiz().includes(`>${w}</b>`)); assert.deepEqual(p.get("game").blitz, {best: g.score, combo: g.top});
    assert.deepEqual([st["vocab.daily"], st["vocab.review"]], before); const best = p.get("game");
    await p.app.ACT.blitzStart(); p.wait(300); p.app.ACT.blitzPick(p.app.P.blitz.e.w); p.wait(60000); p.tick(); assert.doesNotMatch(p.quiz(), /新的最高分/); assert.deepEqual(p.get("game"), best, "分數較低不會蓋掉");
    assert.match((await blitz(st, false)).quiz(), new RegExp(`最高分 <b[^>]*>${best.blitz.best}<`), "重新整理後紀錄還在");
  },
  "快答：用實際時間計時，切到背景、調時鐘、時間到才按都不能多出時間": async () => {
    const start = async () => { const p = await blitz(old([1], () => "2026-01-01")); return [p, p.app.P.blitz]; };
    let [p, g] = await start(); p.wait(59000); p.tick(); assert.equal(g.state, "ask"); assert.equal(p.els["#blitzLeft"].textContent, 1); p.wait(1000); p.tick(); assert.equal(g.state, "end", "計時器一次都沒跑，回來時也要結束");
    [p, g] = await start(); p.wait(60001); p.app.ACT.blitzPick(g.e.w); assert.equal(g.state, "end"); assert.equal(g.total, 0, "時間到才按的不算"); assert.equal(p.get("miss"), null);
    [p, g] = await start(); p.clock.mono = p.clock.now + 60000; p.clock.now -= 3600000; p.tick(); assert.equal(g.state, "end", "系統時間調回去"); [p, g] = await start(); p.clock.mono = p.clock.now; p.clock.now += 60000; p.tick(); assert.equal(g.state, "end", "睡眠時單調時鐘停住");
    [p, g] = await start(); p.app.ACT.blitzPick(g.e.w); assert.equal(g.total, 0, "剛換題的連點不算");
    [p, g] = await start(); p.ctx.location.hash = "#lookup"; p.wait(61000); p.tick(); assert.equal(g.state, "end", "到其他頁面時間照走"); p.ctx.location.hash = "#quiz"; p.on.hashchange.forEach(f => f()); assert.match(p.quiz(), /時間到/);
  },
  "快答：中途結束、換方式、重新整理、載入時離開": async () => {
    const st = old([1], () => "2026-01-01"), p = await blitz(st), g = p.app.P.blitz; p.wait(300); p.app.ACT.blitzPick(g.e.w); p.wait(300); const w = g.e.w; p.app.ACT.blitzPick(g.opts.find(o => o.w !== w).w);
    p.app.ACT.blitzQuit(); assert.match(p.quiz(), /還沒有紀錄/); assert.equal(p.get("game"), null, "中途結束不記最高分"); assert.equal(p.get("miss")[w].n, 1, "答錯的已經記下"); p.wait(60000); p.tick(); assert.equal(p.get("game"), null);
    const q = await blitz(p.store, false); assert.match(q.quiz(), /data-act="blitzStart"/); assert.equal(q.app.P.blitz, null);
    const run = q.app.ACT.blitzStart(); q.app.ACT.mode("cloze"); await run; assert.equal(q.app.P.blitz, null); q.app.ACT.mode("blitz"); const again = q.app.ACT.blitzStart(); q.ctx.location.hash = "#today"; await again; assert.equal(q.app.P.blitz, null, "載入時離開就不開始計時");
  },
  "快答：沒有字、字太少、載入失敗時說明原因": async () => {
    const p = open({}, "2026-01-10", {hash: "#quiz"}); p.app.ACT.mode("blitz"); for (const [k, r] of [["learned", /還沒有背過的單字/], ["miss", /常錯字清單是空的/], ["book", /單字本還是空的/]]) { p.app.ACT.setSrc(k); assert.match(p.quiz(), r); assert.doesNotMatch(p.quiz(), /data-act="blitzStart"/); await p.app.ACT.blitzStart(); assert.equal(p.app.P.blitz.state, "few"); p.app.ACT.blitzQuit(); }
    const miss = ws => JSON.stringify(Object.fromEntries(ws.map(w => [w, {n: 1, on: "2026-01-02", ok: []}]))), w = roundWords(1).map(e => e.w), some = async ws => { const p = open({...old([1], () => "2026-01-01"), "vocab.miss": miss(ws)}, "2026-01-10", {hash: "#quiz"}); p.app.ACT.mode("blitz"); p.app.ACT.setSrc("miss"); return p; };
    const three = await some(w.slice(0, 3)); assert.match(three.quiz(), /只有 3 個字，至少要 4 個字/); assert.doesNotMatch(three.quiz(), /data-act="blitzStart"/);
    const odd = await some([...w.slice(0, 3), "qqzzq"]); await odd.app.ACT.blitzStart(); assert.match(odd.quiz(), /可以出題的只有 3 個字/);
    const four = await some(w.slice(0, 4)); await four.app.ACT.blitzStart(); let last; for (let i = 0; i < 40; i++) { const g = four.app.P.blitz; assert.notEqual(g.e.w, last, "同一個字不連續出現"); last = g.e.w; assert.equal(g.opts.length, 4); four.wait(300); four.app.ACT.blitzPick(last); }
    for (const part of ["near", "rounds"]) { let off = true; const q = await blitz(old([1], () => "2026-01-01"), true, {offline: f => off && f.includes(part)}); assert.match(q.quiz(), /沒有載入成功/); off = false; await q.app.ACT.blitzStart(); assert.equal(q.app.P.blitz.state, "ask"); }
  },
  "快答：四個選項的意思都不相近，選項不會露出英文": async () => {
    const {app} = open(); for (let i = 1; i <= HAVE; i++) await app.loadRound(i); assert.ok(await app.loadNear()); const e = w => app.DAILY.get(w);
    for (const [a, b] of [["wage", "salary"], ["purchase", "buy"], ["recommend", "urge"], ["conflict", "dispute"], ["context", "circumstance"], ["reasonable", "reasonably"], ["photo", "photograph"], ["terrible", "horrible"]]) if (e(a) && e(b)) { assert.ok(app.alike(e(a), e(b)), a + "/" + b); assert.ok(app.alike(e(b), e(a))); }
    assert.ok(!app.alike(e("purchase"), e("wind"))); assert.equal(app.meaning(e("glass")), "玻璃；玻璃杯；眼鏡"); for (const x of app.DAILY.values()) { assert.ok(app.meaning(x), x.w); assert.doesNotMatch(app.meaning(x), new RegExp(x.w, "i")); }
    for (let i = 1; i <= HAVE; i += 5) for (const x of roundWords(i)) { const o = app.blitzOpts(e(x.w)); assert.equal(o.length, 4, x.w); assert.ok(o.some(y => y.w === x.w)); for (const a of o) for (const b of o) assert.ok(a === b || !app.alike(a, b), a.w + "/" + b.w); }
  },
  "遊戲紀錄：備份包含紀錄，合併取較高的，舊備份仍可匯入": async () => {
    const a = open({...sample(), "vocab.game": '{"blitz":{"best":200,"combo":5}}'}), j = JSON.parse(JSON.stringify(a.app.backupData())), go = async (st, x) => { const b = open(st); await b.app.readBackup(file(JSON.stringify(x))); assert.equal(b.app.B.bad, false, b.app.B.msg); b.app.render(); b.app.ACT.backupApply(); return b; };
    assert.deepEqual((await go({}, j)).get("game"), {...a.get("game"), fight: {win: 0, combo: 0, boss: {}}}); assert.deepEqual((await go({"vocab.game": '{"blitz":{"best":100,"combo":9}}'}, j)).get("game").blitz, {best: 200, combo: 9});
    const older = structuredClone(j); delete older.data.game; const c = await go({"vocab.game": '{"blitz":{"best":100,"combo":9}}'}, older); assert.deepEqual(c.get("game").blitz, {best: 100, combo: 9}, "舊備份不會清掉紀錄"); assert.equal(c.app.D.done.length, 2); delete older.data.miss; await go({}, older);
    const F = (win, combo, boss) => JSON.stringify({blitz: {best: 1, combo: 1}, fight: {win, combo, boss}}), k = structuredClone(j); k.data.game = JSON.parse(F(3, 9, {1: 2, 2: 1})); assert.deepEqual((await go({"vocab.game": F(5, 4, {1: 1, 3: 4})}, k)).get("game").fight, {win: 5, combo: 9, boss: {1: 2, 2: 1, 3: 4}}); assert.deepEqual((await go({}, k)).get("game"), k.data.game); delete k.data.game.fight; await go({}, k);
    for (const v of [null, [], {}, {blitz: {best: -1, combo: 0}}, {blitz: {best: 1, combo: "x"}}, {...j.data.game, fight: {win: 1, combo: 1, boss: {x: 1}}}, {...j.data.game, fight: {}}]) { const k = structuredClone(j); k.data.game = v; const b = open({}); await b.app.readBackup(file(JSON.stringify(k))); assert.equal(b.app.B.bad, true, JSON.stringify(v)); }
  },
  "打怪：連對加傷害、答錯扣血、打贏存紀錄，照練習的規則更新常錯字，不改複習進度": async () => {
    const x = roundWords(1)[0].w, st = {...old([1, 2], () => "2026-01-01"), "vocab.miss": JSON.stringify({[x]: {n: 1, on: "2026-01-02", ok: ["2026-01-03", "2026-01-04"]}})}, p = await fight(st), before = [st["vocab.daily"], st["vocab.review"]], f = p.app.P.fight, F = p.app.FIGHT;
    assert.equal(f.hp, F.mob.hp); assert.equal(f.me, F.me); let hp = f.hp, n = 0; const seen = new Set(), miss = {};
    hit(p, false); assert.equal(f.me, F.me - F.mob.atk); assert.equal(f.hp, hp); assert.equal(p.get("miss")[f.q.e.w].n, f.q.e.w === x ? 2 : 1); miss[f.q.e.w] = 1; const again = f.me; p.app.ACT.setPick("zzz"); assert.equal(f.me, again, "不能重複作答"); p.app.ACT.fightNext();
    while (f.win === null) { seen.add(f.q.type); const e = f.q.e; hit(p); hp -= F.hit + Math.min(n++ * F.extra, F.extraMax); assert.equal(f.hp, Math.max(0, hp)); if (e.w === x && !miss[x]) assert.ok(!Object.hasOwn(p.get("miss"), x), "第 3 天答對就移出"); if (f.win === null) p.app.ACT.fightNext(); }
    assert.equal(f.win, true); assert.deepEqual([...seen].sort(), ["cloze", "listen", "spell"]); assert.deepEqual(p.get("game").fight, {win: 1, combo: n, boss: {}}, "分出勝負當下就存"); p.app.ACT.fightNext(); assert.match(p.quiz(), /打倒/); assert.deepEqual([st["vocab.daily"], st["vocab.review"]], before);
    const q = await fight(p.store, null); assert.match(q.quiz(), /打倒 <b[^>]*>1<\/b> 隻一般怪/);
  },
  "打怪：輸了可以馬上重來，不扣學習進度": async () => {
    const st = old([1], () => "2026-01-01"), p = await fight(st), before = [st["vocab.daily"], st["vocab.review"]], F = p.app.FIGHT; let n = 0;
    while (p.app.P.fight.win === null) { hit(p, false); n++; if (p.app.P.fight.win === null) p.app.ACT.fightNext(); } assert.equal(n, Math.ceil(F.me / F.mob.atk)); assert.equal(p.app.P.fight.win, false); p.app.ACT.fightNext(); assert.match(p.quiz(), /輸給[\s\S]*再挑戰一次/); assert.equal(p.get("game").fight.win, 0);
    await p.app.ACT.fightStart("0"); assert.equal(p.app.P.fight.me, F.me); assert.equal(p.app.P.fight.hp, F.mob.hp); assert.equal(p.app.P.fight.state, "ask"); assert.deepEqual([st["vocab.daily"], st["vocab.review"]], before);
  },
  "打怪：每背完 10 輪開放一隻魔王，優先考常錯字，不夠用背過的字補足": async () => {
    const rounds = n => [...Array(n)].map((_, i) => i + 1), on = () => "2026-01-01", nine = await fight(old(rounds(9), on), null); assert.equal(nine.app.bossOpen(), 0); assert.match(nine.quiz(), /再背完 1 輪開放/); await nine.app.ACT.fightStart("1"); assert.equal(nine.app.P.fight, null, "還沒開放不能打");
    const w = rounds(10).map(r => roundWords(r)[3].w), m = ws => JSON.stringify(Object.fromEntries(ws.map((x, i) => [x, {n: i + 1, on: "2026-01-02", ok: []}]))), other = roundWords(20)[0].w;
    const p = await fight({...old(rounds(10), on), "vocab.miss": m([...w, other, "constructor"])}, 1), f = p.app.P.fight; assert.equal(f.hp, p.app.FIGHT.boss.hp); const first = f.list.slice(0, 20).map(e => e.w); for (const x of w) assert.ok(first.includes(x), x); assert.ok(f.list.every(e => Object.hasOwn(p.app.D.words, e.w)), "沒背過的常錯字不考"); assert.equal(new Set(first).size, 20);
    while (f.win === null) { hit(p); if (f.win === null) p.app.ACT.fightNext(); } assert.deepEqual(p.get("game").fight.boss, {1: 1}); p.app.ACT.fightNext(); await p.app.ACT.fightStart("1"); assert.equal(p.app.P.fight.boss, 1); p.app.ACT.fightQuit(); assert.match(p.quiz(), /已打倒 1 次/);
    const many = await fight({...old(rounds(HAVE), on), "vocab.miss": m(rounds(30).map(r => roundWords(r)[5].w))}, 9); assert.deepEqual([...many.app.P.fight.list].slice(0, 20).map(e => e.w).sort(), rounds(30).slice(10).map(r => roundWords(r)[5].w).sort(), "常錯字很多時考錯最多次的 20 個"); many.app.ACT.fightQuit(); assert.doesNotMatch(many.quiz(), /再背完/);
    const none = await fight(old(rounds(10), on), 1); assert.equal(none.app.P.fight.state, "ask", "沒有常錯字也能打"); assert.ok(none.app.P.fight.list.length >= 20);
  },
  "打怪：沒有語音時略過聽力，播放失敗或聽不到就換題，不算答錯": async () => {
    const st = () => old([1, 2], () => "2026-01-01"); for (const opt of [{mute: true}, {voices: []}]) { const p = await fight(st(), 0, opt); for (let i = 0; i < 4; i++) { assert.notEqual(p.app.P.fight.q.type, "listen"); hit(p); p.app.ACT.fightNext(); } p.app.ACT.fightQuit(); assert.match(p.quiz(), /找不到這台裝置的語音/); }
    const c = await fight(st(), 0, {speak: u => u.onerror({error: "synthesis-failed"})}); for (let i = 0; i < 7; i++) { assert.notEqual(c.app.P.fight.q.type, "listen"); hit(c); c.app.ACT.fightNext(); } assert.equal(c.get("miss"), null);
    const p = await fight(st()), f = p.app.P.fight; while (f.q.type !== "listen") { hit(p); p.app.ACT.fightNext(); } assert.equal(p.said.at(-1), p.app.spoken(f.q.e)); assert.match(p.quiz(), /聽不到，這場不考聽力/); const [n, me] = [f.n, f.me]; p.app.ACT.setNext(); assert.notEqual(f.q.type, "listen"); assert.deepEqual([f.n, f.me], [n, me]); assert.equal(p.get("miss"), null);
  },
  "打怪：沒有背過的字、字很少、載入失敗都不會卡住": async () => {
    const p = await fight({}, null); assert.match(p.quiz(), /還沒有背過的單字/); assert.doesNotMatch(p.quiz(), /data-act="fightStart"/); await p.app.ACT.fightStart("0"); assert.equal(p.app.P.fight.state, "bad"); assert.match(p.quiz(), /還沒有背過的單字/);
    for (const k of [1, 3]) { const d = {done: [{r: 1, on: "2026-01-01", right: k, total: k}], words: Object.fromEntries(roundWords(1).slice(0, k).map(e => [e.w, {r: 1, on: "2026-01-01", ok: true}])), cur: null}, q = await fight({"vocab.daily": JSON.stringify(d)}); let last; while (q.app.P.fight.win === null) { const w = q.app.P.fight.q.e.w; if (k > 1) assert.notEqual(w, last); last = w; hit(q); if (q.app.P.fight.win === null) q.app.ACT.fightNext(); } assert.equal(q.app.P.fight.win, true); }
    let off = true; const q = await fight(old([1], () => "2026-01-01"), 0, {offline: () => off}); assert.match(q.quiz(), /沒有載入成功/); off = false; await q.app.ACT.fightStart("0"); assert.equal(q.app.P.fight.state, "ask");
  },
  "打怪：中途離開、換頁、重新整理": async () => {
    const st = old([1], () => "2026-01-01"), p = await fight(st), f = p.app.P.fight; hit(p, false); const w = f.q.e.w; p.ctx.location.hash = "#lookup"; p.on.hashchange.forEach(g => g()); p.ctx.location.hash = "#quiz"; p.on.hashchange.forEach(g => g()); assert.equal(p.app.P.fight, f, "換頁回來接著打"); assert.match(p.quiz(), /data-act="fightNext"/);
    const q = await fight(p.store, null); assert.equal(q.app.P.fight, null); assert.match(q.quiz(), /data-act="fightStart"/); assert.equal(q.get("miss")[w].n, 1, "答錯的已經記下"); assert.equal(q.get("game"), null);
    p.app.ACT.fightQuit(); assert.match(p.quiz(), /data-act="fightStart"/); p.app.ACT.fightNext(); p.app.ACT.setPick("x"); assert.equal(p.app.P.fight, null); const run = p.app.ACT.fightStart("0"); p.app.ACT.mode("spell"); await run; assert.equal(p.app.P.fight, null); await p.app.ACT.setStart(); p.app.ACT.setPick(p.app.P.set.list[0].e.w); assert.equal(p.app.P.set.right, 1, "打怪後拼字照常");
  },
  "學習統計：輪數、字數、各階段、未來 7 天和常錯字都和紀錄相同": async () => {
    const words = {}, review = {}, add = (w, r, x) => { words[w] = {r, on: "2026-01-01", ok: true}; if (x) review[w] = x; };
    roundWords(1).forEach((e, i) => add(e.w, 1, i < 6 ? {s: 0, due: "2026-01-11", last: null} : i < 9 ? {s: 1, due: "2026-01-13", last: "2026-01-10"} : i < 11 ? {s: 2, due: "2026-01-17", last: null} : i < 12 ? {s: 3, due: "2026-01-18", last: "2026-01-04"} : i < 15 ? {s: 0, due: "2026-01-09", last: null} : {s: 4, due: null, last: "2026-01-09"}));
    roundWords(2).slice(0, 4).forEach(e => add(e.w, 2)); review.gone = {s: 0, due: "2026-01-11", last: null}; // 背到一半的第 2 輪不算背完；沒有背過紀錄的字不會被複習，也不算
    const miss = Object.fromEntries(Array.from({length: 12}, (_, i) => ["w" + String.fromCharCode(97 + i), {n: i + 1, on: "2026-01-09", ok: []}]));
    const store = {"vocab.daily": JSON.stringify({done: [{r: 1, on: "2026-01-01", end: "2026-01-01", right: 20, total: 20}], words, cur: {r: 2, on: "2026-01-10", phase: "quiz", card: 19, queue: roundWords(2).slice(4).map(e => e.w), right: 4}}), "vocab.review": JSON.stringify(review), "vocab.miss": JSON.stringify(miss)}, before = {...store};
    const a = open(store); await settle(); const s = a.app.statsData(), h = a.today().slice(a.today().indexOf('id="stats"'));
    assert.equal(s.rounds, 1); assert.equal(s.words, 20); assert.deepEqual([...s.stages], [9, 3, 2, 1, 5]);
    assert.deepEqual([...s.days].map(x => [x.day, x.n]), [["2026-01-11", 6], ["2026-01-12", 0], ["2026-01-13", 3], ["2026-01-14", 0], ["2026-01-15", 0], ["2026-01-16", 0], ["2026-01-17", 2]]);
    assert.match(h, /明天 1\/11（日）/); assert.match(h, /目前有 <b class="tabular-nums">12<\/b> 個，下面是最常錯的 10 個/); assert.deepEqual([...h.matchAll(/錯 (\d+) 次/g)].map(m => +m[1]), [12, 11, 10, 9, 8, 7, 6, 5, 4, 3]);
    assert.deepEqual(store, before, "看統計不會寫入任何資料");
    a.app.ACT.reviewStart(); assert.ok(!a.today().includes('id="stats"'), "作答中不顯示");
  },
  "學習統計：沒有資料、只有常錯字、載入失敗、全部輪次背完": async () => {
    let a = open(); await settle(); assert.match(a.today(), /背完第一輪後，這裡會顯示學習統計/); assert.doesNotMatch(a.today(), /NaN|undefined/);
    a = open({"vocab.miss": '{"allocate":{"n":2,"on":"2026-01-09","ok":[]}}'}); await settle(); assert.match(a.today(), /背完 <b[^>]*>0<\/b> 輪/); assert.match(a.today(), /錯 2 次/); assert.doesNotMatch(a.today(), /未來 7 天/);
    a = open(sample(), "2026-01-10", {offline: () => true}); await settle(); assert.match(a.today(), /沒有載入成功/); assert.match(a.today(), /背完 <b[^>]*>2<\/b> 輪，共 <b[^>]*>40<\/b> 個字/); assert.match(a.today(), /目前沒有常錯字/);
    const words = {}, done = [], review = {}, last = fs.readdirSync(new URL("rounds", root)).length; for (let r = 1; r <= last; r++) { done.push({r, on: "2025-01-01", end: "2025-01-01", right: 20, total: 20}); for (const e of roundWords(r)) { words[e.w] = {r, on: "2025-01-01", ok: true}; review[e.w] = {s: 4, due: null, last: "2026-01-01"}; } }
    a = open({"vocab.daily": JSON.stringify({done, words, cur: null}), "vocab.review": JSON.stringify(review)}); await settle(); assert.match(a.today(), /還沒準備好/); assert.equal(a.app.statsData().words, 1809); assert.deepEqual([...a.app.statsData().stages], [0, 0, 0, 0, 1809]); assert.deepEqual([...a.app.statsData().days].map(x => x.n), [0, 0, 0, 0, 0, 0, 0]);
  },
  "模擬 60 天：每輪標記 0、8、15 個字，全部答對": async () => { await knownSim(0, 1); },
  "模擬 60 天：每輪標記 0、8、15 個字，答錯 20%（種子 1）": async () => { await knownSim(.2, 1); },
  "模擬 60 天：每輪標記 0、8、15 個字，答錯 20%（種子 2）": async () => { await knownSim(.2, 2); },
  "快篩：一頁 20 個字，沒評分前不顯示中文，評分、修改、清除都會存下來": async () => {
    const p = open({}, "2026-01-10", {hash: "#toeic"}); await settle(); const all = toeicAll().map(e => e.w), box = () => p.els["#v-toeic"].innerHTML, rows = () => [...box().matchAll(/data-row="([^"]+)"/g)].map(m => m[1].replace("&#39;", "'"));
    assert.deepEqual(rows(), all.slice(0, 20)); assert.deepEqual(p.store, {}, "只是打開不寫入資料");
    for (const e of toeicAll().slice(0, 20)) assert.ok(!box().includes(e.zh + "<"), e.w + " 還沒評分就顯示中文");
    for (const t of ["完全沒看過", "看過但想不起意思", "大概知道但不確定", "知道意思", "很熟而且會用"]) assert.ok(box().includes(t), t);
    const [a, b] = all, zh = toeicAll()[0].zh; p.app.ACT.rateOpen(a); assert.ok(!box().includes(`>${zh}<`), "先評分再看中文");
    p.app.ACT.rate("3|" + a); assert.equal(p.get("toeic").stars[a].s, 3); assert.equal(rows()[0], a, "評完留在原位"); assert.match(box(), new RegExp(`已評 <b[^>]*>1</b> / ${all.length}`));
    p.app.ACT.rateOpen(a); assert.ok(box().includes(`>${zh}<`)); p.app.ACT.rate("5|" + a); assert.ok(box().includes(`>${zh}<`), "看過中文後還能改"); assert.equal(p.get("toeic").stars[a].s, 5);
    p.app.ACT.rate("1|" + b); const q = open(p.store, "2026-01-11", {hash: "#toeic"}); await settle(); assert.equal(q.app.starOf(a), 5); assert.equal(q.app.starOf(b), 1);
    assert.match(q.els["#v-toeic"].innerHTML, new RegExp(`data-row="${all[2]}"`)); assert.ok(!q.els["#v-toeic"].innerHTML.includes(`data-row="${a}"`), "下次從還沒評的字接著評");
    q.app.ACT.rateFilter("5"); assert.ok(q.els["#v-toeic"].innerHTML.includes(`data-row="${a}"`)); assert.ok(!q.els["#v-toeic"].innerHTML.includes(`data-row="${b}"`)); q.app.ACT.rateClear(a);
    assert.deepEqual(Object.keys(q.get("toeic").stars), [b]); assert.equal(q.app.starOf(a), 0); assert.ok(!q.els["#v-toeic"].innerHTML.includes(`>${zh}<`), "清除後又看不到中文");
  },
  "快篩：數字鍵評分後跳到下一個字，星等數量和換頁正確": async () => {
    const p = open({}, "2026-01-10", {hash: "#toeic"}); await settle(); const all = toeicAll().map(e => e.w), box = () => p.els["#v-toeic"].innerHTML;
    const key = (k, more = {}) => p.on.keydown.forEach(f => f({key: k, target: {closest: () => null}, preventDefault() {}, ...more}));
    for (const k of ["1", "2", "3", "4", "5", "6", "0"]) key(k); key("1", {repeat: true}); key("1", {ctrlKey: true});
    assert.deepEqual(all.slice(0, 6).map(p.app.starOf), [1, 2, 3, 4, 5, 0]); assert.equal(p.app.Q.at, all[5]);
    for (let i = 5; i < 20; i++) key("2"); assert.equal(p.app.Q.at, all[19], "最後一個字留在原地"); assert.equal(p.app.starOf(all[20]), 0);
    p.app.ACT.ratePage("1"); assert.ok(box().includes(`data-row="${all[20]}"`)); assert.ok(!box().includes(`data-row="${all[0]}"`));
    for (const [f, n] of [["none", all.length - 20], ["all", all.length], ["1", 1], ["2", 16], ["5", 1]]) assert.match(box(), new RegExp(`data-v="${f}" aria-pressed="[a-z]+"><span>[^<]+</span><span[^>]*>${n} 字`), f);
    p.app.ACT.rateFilter("all"); for (let i = 1; i < all.length / 20; i++) p.app.ACT.ratePage("1"); assert.equal((box().match(/data-row/g)).length, all.length % 20 || 20); assert.ok(box().includes(`data-row="${all.at(-1)}"`));
    for (const w of all) p.app.ACT.rate("4|" + w); p.app.ACT.rateFilter("none"); assert.match(box(), new RegExp(`${all.length} 個字都評完了`));
  },
  "快篩：單字載入失敗可以重試，評分不受影響": async () => {
    let off = true; const st = {"vocab.toeic": JSON.stringify({stars: {client: {s: 2, at: 1}}})}, before = st["vocab.toeic"], p = open(st, "2026-01-10", {hash: "#toeic", offline: f => off && f.includes("toeic/007")}); await settle();
    assert.match(p.els["#v-toeic"].innerHTML, /沒有載入成功/); off = false; p.app.ACT.dayReload(); await settle(); assert.match(p.els["#v-toeic"].innerHTML, /已評 <b[^>]*>1</); assert.equal(st["vocab.toeic"], before);
  },
  "備份：包含多益評分，舊備份沒有這項也能匯入，兩邊都有時取最近評的": async () => {
    const st = {...sample(), "vocab.toeic": JSON.stringify({stars: {client: {s: 2, at: 10}, "résumé": {s: 5, at: 20}, "o'clock": {s: 1, at: 30}}})}, a = open(st), text = JSON.stringify(a.app.backupData());
    const b = open({}); await b.app.readBackup(file(text)); assert.equal(b.app.B.bad, false, b.app.B.msg); b.app.ACT.backupApply(); assert.deepEqual(b.get("toeic").stars, a.get("toeic").stars);
    const c = open({"vocab.toeic": JSON.stringify({stars: {client: {s: 4, at: 15}, "résumé": {s: 1, at: 5}}})}); await c.app.readBackup(file(text)); c.app.ACT.backupApply(); assert.deepEqual(Object.fromEntries(Object.entries(c.get("toeic").stars).map(([w, d]) => [w, d.s])), {client: 4, "résumé": 5, "o'clock": 1});
    const j = JSON.parse(text); delete j.data.toeic; const before = c.store["vocab.toeic"]; await c.app.readBackup(file(JSON.stringify(j))); assert.equal(c.app.B.bad, false, c.app.B.msg); c.app.ACT.backupApply(); assert.equal(c.store["vocab.toeic"], before, "舊備份不影響評分");
    for (const f of [t => { t.stars.client.s = 6; }, t => { t.stars.client.s = 0; }, t => { t.stars.client = 3; }, t => { t.stars = []; }]) { const k = JSON.parse(text); f(k.data.toeic); await c.app.readBackup(file(JSON.stringify(k))); assert.equal(c.app.B.bad, true); assert.match(c.app.B.msg, /多益單字/); }
  },
  "多益：1、2、3 顆星混合時，星數少的先、同星數依官方排名，4、5 顆星不會選到": async () => {
    const all = toeicAll().map(e => e.w), star = i => [3, 5, 1, 4, 2][i % 5], p = open(rated((w, i) => star(i))); await settle();
    const by = n => all.filter((w, i) => star(i) === n), want = [...by(1), ...by(2), ...by(3)]; let day = "2026-01-10"; const got = [];
    const last = Math.ceil(want.length / 20); for (let r = 1; r <= last; r++, day = p.app.addDays(day, 40)) {
      p.setDay(day); await home(p); while (p.app.dueToday().length) { await review(p); p.setDay(day = p.app.addDays(day, 1)); await home(p); }
      assert.match(p.today(), new RegExp(`多益第 ${r} 輪`)); const l = await toeicRound(p); assert.deepEqual(l, want.slice(got.length, got.length + 20), "第 " + r + " 輪"); got.push(...l);
    }
    assert.deepEqual(got, want); assert.deepEqual([...p.app.X.done.map(d => d.r)], Array.from({length: last}, (_, i) => i + 1)); assert.equal(p.app.D.done.length, 0);
    p.setDay("2035-01-01"); while (p.app.dueAll().length) { await home(p); await review(p); p.setDay(p.app.addDays(new Date(p.clock.now).toISOString().slice(0, 10), 1)); } await home(p); assert.match(p.today(), /沒有要背的多益單字了/); assert.ok(!/id="dayGo"/.test(p.today()));
    assert.ok(Object.keys(p.app.V).every(w => star(all.indexOf(w)) <= 3), "4、5 顆星不進複習"); assert.ok(p.app.SETS.learned[1]().every(w => star(all.indexOf(w)) <= 3), "也不進練習和遊戲");
  },
  "多益：不到 20 個字時，還有字沒評就先請我評，全部評完才用剩下的字": async () => {
    const p = open(rated((w, i) => i < 19 ? 2 : i < 150 ? 5 : 0)); await settle(); const all = toeicAll().map(e => e.w);
    assert.match(p.today(), /先繼續評多益單字/); assert.match(p.today(), /有 19 個/); assert.match(p.today(), new RegExp(`還有 ${all.length - 150} 個字沒評`)); p.app.ACT.dayStart(); assert.equal(p.app.X.cur, null);
    p.app.ACT.rate("4|" + all[150]); p.app.render(); assert.match(p.today(), new RegExp(`還有 ${all.length - 151} 個字沒評`)); p.app.ACT.rate("1|" + all[399]); p.app.render(); assert.match(p.today(), /id="dayGo" >開始/, "湊滿 20 個就能開"); p.app.ACT.rate("5|" + all[399]);
    for (const w of all.slice(150)) p.app.ACT.rate("5|" + w); p.app.render(); const l = await toeicRound(p); assert.deepEqual(l, all.slice(0, 19)); assert.deepEqual([p.app.X.done[0].total, p.app.X.done[0].right], [19, 19]); assert.match(p.today(), /19 個字背完了/);
  },
  "多益：全部 5 顆星、全部 1 顆星、完全沒評": async () => {
    let p = open(rated(() => 5)); await settle(); assert.match(p.today(), /沒有要背的多益單字了/); p.app.ACT.dayStart(); assert.equal(p.app.X.cur, null); p.app.ACT.course("ngsl"); await settle(); p.app.ACT.dayStart(); assert.equal(p.app.D.cur.r, 1);
    p = open(rated(() => 1)); await settle(); assert.deepEqual(await toeicRound(p), toeicAll().slice(0, 20).map(e => e.w));
    p = open({}); await settle(); assert.match(p.today(), /NGSL 第 1 輪/, "預設 NGSL"); p.app.ACT.course("toeic"); await settle(); assert.match(p.today(), /先繼續評多益單字/); const q = open(p.store); await settle(); assert.match(q.today(), /先繼續評多益單字/, "記住上次的選擇");
  },
  "多益：背到一半或背完後改成 5 顆星、清除評分，那一輪和複習都不變": async () => {
    const p = open(rated(() => 2)); await settle(); p.app.ACT.dayStart(); const list = [...p.app.X.cur.list], store = JSON.stringify(p.get("toeic").cur);
    p.app.ACT.rate("5|" + list[3]); p.app.ACT.rateClear(list[4]); p.app.ACT.rate("1|" + toeicAll()[100].w); assert.equal(JSON.stringify(p.get("toeic").cur), store);
    while (p.app.X.cur.phase === "cards") p.app.ACT.dayStep(1); for (let i = 0; i < 7; i++) { p.app.ACT.dayPick(p.app.T.q.a); p.app.ACT.dayNext(); }
    const q = open(p.store, "2026-01-11"); await settle(); assert.match(q.today(), /克漏字還剩 13 題/); assert.ok(!/data-act="course"/.test(q.today()), "背到一半不能換"); for (const w of list) q.app.ACT.rate("5|" + w); await home(q); finish(q);
    assert.deepEqual(q.get("toeic").done, [{r: 1, on: "2026-01-10", end: "2026-01-11", right: 20, total: 20}]); assert.deepEqual(Object.keys(q.app.V).sort(), [...list].sort()); assert.ok(list.every(w => q.app.V[w].s === 0 && q.app.V[w].due === "2026-01-12"));
    const v = q.store["vocab.review"]; q.app.ACT.rate("4|" + list[0]); q.app.ACT.rateClear(list[1]); assert.equal(q.store["vocab.review"], v);
    q.setDay("2026-01-12"); await home(q); assert.equal(q.app.dueToday().length, 20); assert.equal(await review(q), 20); assert.ok(!q.app.pickToeic().list.some(w => list.includes(w)), "清除評分的字不會再背一次");
  },
  "多益：和 NGSL 合計一天一輪，到期的字沒複習完不能開": async () => {
    const p = open(rated(() => 1)); await settle(); await toeicRound(p); assert.ok(!/id="dayGo"/.test(p.today())); p.app.ACT.course("ngsl"); p.app.ACT.dayStart(); assert.equal(p.app.D.cur, null, "今天背過多益就不能再背 NGSL");
    let q = open(p.store); await settle(); assert.match(q.today(), /多益第 1 輪/); assert.match(q.today(), /今天的 20 個字背完了/); q.app.ACT.dayStart(); assert.equal(q.app.D.cur, null);
    p.setDay("2026-01-11"); await home(p); for (const k of ["ngsl", "toeic"]) { p.app.ACT.course(k); await settle(); assert.match(p.today(), /id="dayGo" disabled/); p.app.ACT.dayStart(); assert.equal(p.app.D.cur ?? p.app.X.cur, null, k); }
    await review(p); p.app.ACT.course("ngsl"); await settle(); p.app.ACT.dayStart(); assert.equal(p.app.D.cur.r, 1); finish(p); p.app.ACT.course("toeic"); p.app.ACT.dayStart(); assert.equal(p.app.X.cur, null, "今天背過 NGSL 就不能再背多益");
  },
  "多益：和 NGSL 交替背到多益全部背完，兩邊的輪次都不跳號也不重複": async () => {
    const p = open(rated((w, i) => i % 3 + 1)); await settle(); let day = "2026-01-10"; const seen = [], n = Math.ceil(toeicAll().length / 20), sum = n * 20 + toeicAll().length;
    for (let i = 0; i < n * 2;) {
      p.setDay(day); await home(p); if (p.app.dueToday().length) await review(p);
      if (!p.app.dueAll().length) { const k = i % 2 ? "toeic" : "ngsl"; p.app.ACT.course(k); await settle(); p.app.ACT.dayStart(); const c = k === "toeic" ? p.app.X.cur : p.app.D.cur; assert.equal(c.r, (i >> 1) + 1, day); finish(p); seen.push(...Object.entries((k === "toeic" ? p.app.X : p.app.D).words).filter(([, d]) => d.r === c.r).map(x => x[0])); i++; }
      day = p.app.addDays(day, 1);
    }
    const all = Array.from({length: n}, (_, i) => i + 1); assert.deepEqual([...p.app.D.done.map(d => d.r)], all); assert.deepEqual([...p.app.X.done.map(d => d.r)], all); assert.equal(seen.length, sum); assert.equal(new Set(seen).size, sum);
    assert.deepEqual(Object.keys(p.app.X.words).sort(), toeicAll().map(e => e.w).sort()); assert.deepEqual(Object.keys(p.app.D.words).sort(), all.flatMap(roundWords).map(e => e.w).sort());
    const s = p.app.statsData(); assert.deepEqual([s.rounds, s.toeic, s.words], [n * 2, n, sum]); await home(p); assert.match(p.today(), new RegExp(`NGSL ${n} 輪，多益 ${n} 輪`)); assert.equal(p.app.bossOpen(), Math.min(9, Math.floor(n * 2 / 10)));
  },
  "多益：複習輪流考 quiz2、quiz，答錯回到隔 1 天並進常錯字，「我會了」一樣有效": async () => {
    const p = open(rated(() => 3)); await settle(); p.app.ACT.dayStart(); const by = new Map(toeicAll().map(e => [e.w, e])), [a, b] = p.app.X.cur.list; p.app.ACT.dayKnown(b);
    finish(p, w => w !== a); assert.deepEqual(p.get("miss"), {[a]: {n: 1, on: "2026-01-10", ok: []}}); assert.equal(p.app.V[b].s, 2); assert.equal(p.app.V[b].due, "2026-01-17"); assert.match(p.today(), /1 個字已經會/);
    for (const [s, day] of ["2026-01-11", "2026-01-14"].entries()) { p.setDay(day); await home(p); p.app.ACT.reviewStart(); await settle(); let n = 0; while (p.app.RV.on) { const e = by.get(p.app.T.q.e.w); same(p, ...(s ? [e.quiz, e.quiz2] : [e.quiz2, e.quiz]), s && e.w === a); p.app.ACT.dayNext(); n++; } assert.equal(n, 19); }
    assert.equal(p.app.V[a].s, 0); assert.equal(p.app.M[a].n, 2);
  },
  "多益：練習、快答、打怪、常錯字都有背過的多益單字": async () => {
    const p = open(rated((w, i) => i < 20 ? 1 : 5)); await settle(); const list = await toeicRound(p, w => w !== "fax"), q = open(p.store, "2026-01-10", {hash: "#quiz", voices: [{lang: "en-US"}]});
    for (const m of ["spell", "listen"]) { q.app.ACT.mode(m); await q.app.ACT.setStart(); assert.equal(q.app.P.set.state, "ask", m); assert.equal(q.app.P.set.list.length, 10); for (const x of q.app.P.set.list) { assert.ok(list.includes(x.e.w)); if (x.opts) { assert.equal(new Set(x.opts).size, 4); assert.ok(!x.opts.some(w => toeicAll().some((e, i) => i >= 20 && e.w === w && !q.app.BUILTIN.has(w))), "5 顆星的字不出現在選項（內建單字除外）"); } } }
    q.app.ACT.mode("blitz"); await q.app.ACT.blitzStart(); assert.equal(q.app.P.blitz.state, "ask"); assert.ok(q.app.P.blitz.list.every(e => list.includes(e.w))); q.app.ACT.blitzQuit();
    q.app.ACT.mode("battle"); await q.app.ACT.fightStart("0"); assert.equal(q.app.P.fight.state, "ask"); for (let i = 0; i < 3; i++) { hit(q); q.app.ACT.fightNext(); }
    const m = open(p.store, "2026-01-10", {hash: "#wordbook"}); m.app.ACT.bookTab("miss"); await settle(); await settle(); assert.match(m.els["#v-wordbook"].innerHTML, /傳真/);
  },
  "多益：résumé、café 打 resume、cafe 也算對，字母數正確，查單字查得到": async () => {
    const {app} = open(), ok = app.sameSpell; for (const [v, w] of [["resume", "résumé"], ["Résumé", "résumé"], ["re\u0301sume\u0301", "résumé"], ["cafe", "café"], ["o’clock", "o'clock"]]) assert.ok(ok(v, w), v); assert.ok(!ok("resum", "résumé")); assert.ok(!ok("coffee", "café"));
    const p = open(rated(w => w === "résumé" ? 1 : 5)); await settle(); await toeicRound(p); const q = open(p.store, "2026-01-10", {hash: "#quiz"}); q.app.ACT.mode("spell"); await q.app.ACT.setStart(); assert.match(q.quiz(), /6 個字母/); assert.match(q.quiz(), />r _ _ _ _ _</);
    q.app.ACT.setPick("resume"); assert.equal(q.app.P.set.ok, true); assert.equal(q.app.P.set.right, 1);
    for (const [w, want, zh] of [["résumé", "résumé", /履歷/], ["Café", "café", /咖啡/], ["resume", "resume", /履歷/], ["cafe", "cafe", /咖啡/], ["naïve", "naive", /天真/], ["fax", "fax", /傳真/], ["e-book", "e-book", /電子書/]]) {
      const l = open({}, "2026-01-10", {hash: "#lookup"}); await l.app.lookup(w); assert.equal(l.app.S.word, want); assert.match(l.els["#v-lookup"].innerHTML, zh, w); if (w === "résumé") assert.match(l.els["#v-lookup"].innerHTML, /多益字表第 26 名/); assert.equal(open(l.store).app.S.word, want, "重新整理後還在"); }
  },
  "多益：單字載入失敗可以重試，也可以改背 NGSL；跨午夜背完後可以接著背另一種": async () => {
    let off = true; const p = open(rated(() => 1), "2026-01-10", {offline: f => off && f.includes("toeic/003")}); await settle(); assert.match(p.today(), /沒有載入成功/); p.app.ACT.course("ngsl"); await settle(); assert.match(p.today(), /NGSL 第 1 輪/);
    p.app.ACT.course("toeic"); off = false; p.app.ACT.dayReload(); await settle(); assert.match(p.today(), /多益第 1 輪/); p.app.ACT.dayStart(); while (p.app.X.cur.phase === "cards") p.app.ACT.dayStep(1);
    p.setDay("2026-01-11"); finish(p); assert.match(p.today(), /看新的一輪/); p.app.ACT.dayMore(); assert.match(p.today(), /多益第 2 輪/); p.app.ACT.course("ngsl"); await settle(); p.app.ACT.dayStart(); assert.equal(p.app.D.cur.r, 1);
  },
  "備份：多益的進度匯出再匯入相同，兩台裝置各背不同的字時都保留": async () => {
    const a = open({...sample(), ...rated((w, i) => i % 3 + 1)}, "2026-01-10"); await settle(); while (a.app.dueAll().length) { await review(a); a.setDay(a.app.addDays(new Date(a.clock.now).toISOString().slice(0, 10), 1)); await home(a); } await toeicRound(a); const text = JSON.stringify(a.app.backupData());
    const put = async (p, t) => { await p.app.readBackup(file(t)); assert.equal(p.app.B.bad, false, p.app.B.msg); p.app.ACT.backupApply(); assert.equal(p.app.B.bad, false, p.app.B.msg); };
    const b = open({}); await put(b, text); for (const k of ["toeic", "daily", "review"]) assert.deepEqual(b.get(k), a.get(k), k); const before = {...b.store}; await put(b, text); assert.deepEqual(b.store, before, "重複匯入不變");
    const c = open(rated((w, i) => i >= 100 ? 1 : 0), "2026-01-09"); await settle(); const mine = await toeicRound(c); await put(c, text); const t = c.get("toeic"); assert.deepEqual(t.done.map(d => d.r).sort(), [1, 2]); assert.equal(Object.keys(t.words).length, 40); assert.ok(mine.every(w => t.words[w].r === 1)); assert.ok(Object.keys(t.words).every(w => c.app.V[w])); const once = c.store["vocab.toeic"]; await put(c, text); assert.equal(c.store["vocab.toeic"], once);
    // 背到一半的那輪
    const d = open(rated(() => 2)); await settle(); d.app.ACT.dayStart(); while (d.app.X.cur.phase === "cards") d.app.ACT.dayStep(1); d.app.ACT.dayPick(d.app.T.q.a); d.app.ACT.dayNext(); const half = JSON.stringify(d.app.backupData());
    const e = open({}); await put(e, half); assert.deepEqual(e.get("toeic"), d.get("toeic")); await home(e); finish(e); assert.equal(e.app.X.done[0].total, 20); const full = JSON.stringify(e.app.backupData()); await put(e, half); assert.equal(e.app.X.cur, null, "已經背完，不接舊的一半"); await put(d, full); assert.equal(d.app.X.cur, null); assert.deepEqual(d.get("toeic").words, e.get("toeic").words);
    const n = open({}); await settle(); n.app.ACT.dayStart(); await put(n, half); assert.equal(n.app.X.cur, null, "這裡 NGSL 背到一半，不再接多益的一半"); assert.equal(n.app.D.cur.r, 1);
    for (const f of [x => { x.cur.list = []; }, x => { x.cur.list[0] = x.cur.list[1]; }, x => { x.cur.queue = ["zzz"]; }, x => { x.pick = "x"; }, x => { x.done = {}; }, x => { delete x.cur.list; }]) { const k = JSON.parse(half); f(k.data.toeic); await e.app.readBackup(file(JSON.stringify(k))); assert.equal(e.app.B.bad, true, f + ""); }
  },
  "升級：線上版（abe1bbe）背完、背到一半的進度和備份都能接著用": async () => {
    const src = execFileSync("git", ["show", "abe1bbe:index.html"], {cwd: root, encoding: "utf8", maxBuffer: 1e8}).replace(/\r\n/g, "\n"), scripts = compile(src, "S, ACT, T, B, RV, backupData, readBackup, dueToday, dueAll, addDays, get D() { return D; }, get V() { return V; }");
    for (const stage of ["背完", "單字卡", "克漏字"]) {
      const o = open({}, "2026-01-10", {scripts}); await settle(); o.app.ACT.dayStart(); finish(o, w => w !== "shoot"); o.setDay("2026-01-11"); await home(o); await review(o); o.app.ACT.dayStart(); o.app.ACT.dayKnown(roundWords(2)[0].w);
      if (stage !== "單字卡") while (o.app.D.cur.phase === "cards") o.app.ACT.dayStep(1); if (stage === "克漏字") for (let i = 0; i < 5; i++) { o.app.ACT.dayPick(o.app.T.q.a); o.app.ACT.dayNext(); } if (stage === "背完") finish(o);
      const text = JSON.stringify(o.app.backupData()), before = {...o.store}, p = open(o.store, "2026-01-12"); await settle(); assert.deepEqual(o.store, before, "開啟後資料完全沒變");
      if (stage !== "背完") { assert.ok(!/data-act="course"/.test(p.today())); finish(p); } assert.deepEqual([...p.app.D.done.map(d => d.r)], [1, 2]); assert.equal(Object.keys(p.app.V).length, 40); assert.equal(p.app.V[roundWords(2)[0].w].s, 2);
      const q = open(rated(() => 1), "2026-01-12"), kept = q.store["vocab.toeic"]; await q.app.readBackup(file(text)); assert.equal(q.app.B.bad, false, q.app.B.msg); q.app.ACT.backupApply(); assert.equal(q.store["vocab.toeic"], kept); assert.deepEqual(q.get("daily"), JSON.parse(before["vocab.daily"])); assert.deepEqual(q.get("review"), JSON.parse(before["vocab.review"]));
      // 新的備份拿回線上版也能匯入，多益的部分會略過
      const back = open({}, "2026-01-12", {scripts}); await back.app.readBackup(file(JSON.stringify(p.app.backupData()))); assert.equal(back.app.B.bad, false, back.app.B.msg);
    }
  },
  "升級：200 字版（b3e9477）評完、背到一半，升級到 600 字後評分、進度、那一輪和複習都不變，備份互通": async () => {
    const src = execFileSync("git", ["show", "b3e9477:index.html"], {cwd: root, encoding: "utf8", maxBuffer: 1e8}).replace(/\r\n/g, "\n"), scripts = compile(src, "S, ACT, T, B, RV, backupData, readBackup, dueToday, dueAll, addDays, starOf, pickToeic, get D() { return D; }, get V() { return V; }, get X() { return X; }");
    const all = toeicAll().map(e => e.w), had = all.slice(0, 200), fresh = all.slice(200), put = async (p, t) => { await p.app.readBackup(file(t)); assert.equal(p.app.B.bad, false, p.app.B.msg); p.app.ACT.backupApply(); assert.equal(p.app.B.bad, false, p.app.B.msg); };
    for (const stage of ["單字卡", "克漏字", "背完"]) {
      // 在舊版評完 200 字、背完一輪（錯一題）、複習一次，再開第 2 輪
      const z = open({}, "2026-01-10", {scripts, hash: "#toeic"}); await settle(); for (const [i, w] of had.entries()) z.app.ACT.rate(`${i % 5 + 1}|${w}`); const o = open(z.store, "2026-01-10", {scripts}); await settle(); assert.equal(Object.keys(o.get("toeic").stars).length, 200);
      await toeicRound(o, w => w !== had[0]); o.setDay("2026-01-11"); await home(o); await review(o); o.app.ACT.dayStart(); assert.equal(o.app.X.cur.r, 2); const list = [...o.app.X.cur.list]; o.app.ACT.dayKnown(list[1]);
      if (stage !== "單字卡") while (o.app.X.cur.phase === "cards") o.app.ACT.dayStep(1); else for (let i = 0; i < 3; i++) o.app.ACT.dayStep(1);
      if (stage === "克漏字") for (let i = 0; i < 5; i++) { o.app.ACT.dayPick(o.app.T.q.a); o.app.ACT.dayNext(); } if (stage === "背完") finish(o);
      const text = JSON.stringify(o.app.backupData()), before = {...o.store}, next = [...o.app.pickToeic().list].map(e => e.w ?? e);
      // 換成新版：打開今日和快篩都不會動到資料
      const p = open(o.store, "2026-01-11"); await settle(); const f = open(o.store, "2026-01-11", {hash: "#toeic"}); await settle(); assert.deepEqual(o.store, before, "開啟後資料完全沒變");
      assert.match(f.els["#v-toeic"].innerHTML, new RegExp(`已評 <b[^>]*>200</b> / ${toeicAll().length}`)); assert.deepEqual(had.map(f.app.starOf), had.map((w, i) => i % 5 + 1)); assert.ok(fresh.every(w => f.app.starOf(w) === 0), "新單字沒有評分");
      assert.deepEqual([...f.els["#v-toeic"].innerHTML.matchAll(/data-row="([^"]+)"/g)].map(m => m[1]), fresh.slice(0, 20), "從新單字接著評"); assert.match(f.els["#v-toeic"].innerHTML, new RegExp(`data-v="none" aria-pressed="true"><span>還沒評</span><span[^>]*>${fresh.length} 字`));
      assert.deepEqual([...p.app.pickToeic().list].map(e => e.w ?? e), next, "沒評新單字之前，下一輪選的字和舊版相同");
      if (stage !== "背完") { assert.deepEqual([...p.app.X.cur.list], list); const was = JSON.parse(before["vocab.toeic"]).cur; assert.ok(stage === "單字卡" ? was.card === 4 : was.queue.length === 15); assert.ok(p.today().includes(stage === "單字卡" ? `上次看到第 ${was.card + 1} 張單字卡` : `克漏字還剩 ${was.queue.length} 題`)); for (const w of fresh.slice(0, 5)) p.app.ACT.rate("1|" + w); assert.deepEqual([...p.app.X.cur.list], list, "評新單字不影響正在背的那一輪"); await home(p); finish(p); }
      assert.deepEqual([...p.app.X.done.map(d => [d.r, d.total])], [[1, 20], [2, 20]]); assert.deepEqual(Object.keys(p.app.V).sort(), [...new Set([...Object.keys(JSON.parse(before["vocab.review"])), ...list])].sort()); for (const [w, d] of Object.entries(JSON.parse(before["vocab.review"]))) assert.deepEqual(p.get("review")[w], d, "原本的複習不變");
      // 舊備份匯入新版：全新的裝置拿回一樣的資料；已經評過新單字的裝置，新的評分留著
      const q = open({}, "2026-01-11"); await put(q, text); for (const k of ["toeic", "review", "miss"]) assert.deepEqual(q.get(k), JSON.parse(before["vocab." + k]), k);
      const r = open({"vocab.toeic": JSON.stringify({stars: {[fresh[0]]: {s: 2, at: 5}}})}, "2026-01-11"); await put(r, text); assert.equal(r.app.starOf(fresh[0]), 2); assert.equal(Object.keys(r.get("toeic").stars).length, 201);
      // 新單字的評分匯出再匯入（包含中間有空格的 ice cream），舊版也讀得進去
      for (const [i, w] of fresh.entries()) f.app.ACT.rate(`${i % 5 + 1}|${w}`); const full = JSON.stringify(f.app.backupData()), s = open({}, "2026-01-11"); await put(s, full); assert.deepEqual(s.get("toeic"), f.get("toeic")); assert.equal(Object.keys(s.get("toeic").stars).length, toeicAll().length); assert.ok(s.app.starOf("ice cream") > 0); const once = {...s.store}; await put(s, full); assert.deepEqual(s.store, once, "重複匯入不變");
      const back = open({}, "2026-01-11", {scripts}); await put(back, full); assert.deepEqual(back.get("toeic").stars, f.get("toeic").stars);
    }
  },
  "填空劇情：全部答對看到好結局，一次只出現一段，不影響複習、每日一輪、評分和答對率": async () => {
    const seed = {...sample(), "vocab.toeic": JSON.stringify({pick: "ngsl", stars: {briefcase: {s: 2, at: 1}}, done: [], words: {}, cur: null})}, p = open({...seed}, "2026-01-10", {hash: "#quiz"}); await settle();
    const keep = {...p.store}; p.app.ACT.mode("story"); await settle(); assert.match(p.quiz(), /The Grey Briefcase/); assert.deepEqual(p.store, keep, "還沒開始就不寫入");
    p.app.ACT.storyOpen("1"); const d = p.app.P.story.d;
    for (const [i, x] of d.parts.entries()) {
      const a = blank(x); assert.equal(optsIn(p).length, 4); assert.deepEqual([...optsIn(p)].sort(), [a, ...x.opts.map(o => o[0])].sort());
      assert.equal((p.quiz().match(/<section/g) ?? []).length, i + 1, "只看得到目前這一段"); assert.ok(!p.quiz().includes(x.zh) && !p.quiz().includes(x.why), "作答前沒有中文和解說");
      p.app.ACT.storyNext(); assert.equal(p.app.P.story.i, i, "還沒作答不能往下"); p.app.ACT.storyPick(a); p.app.ACT.storyPick(x.opts[0][0]); assert.equal(p.app.P.story.run.picks.length, i + 1, "只能答一次");
      assert.match(p.quiz(), /答對了/); for (const o of x.opts) assert.ok(p.quiz().includes(esc(o[3])), "每個選項都有解說"); assert.ok(!p.quiz().includes(esc(x.zh)), "中文預設收起來"); p.app.ACT.storyShow("z" + i); assert.ok(p.quiz().includes(esc(x.zh))); assert.doesNotMatch(p.quiz(), /劇情走偏了/); p.app.ACT.storyNext();
    }
    assert.match(p.quiz(), /好結局/); assert.match(p.quiz(), /答對 10 題，共 10 題/); assert.deepEqual(p.get("story"), {cur: {}, done: {1: {n: 1, best: 10, good: true, bad: false, on: "2026-01-10"}}, mine: []});
    for (const k in keep) assert.equal(p.store[k], keep[k], k + " 沒有變"); assert.equal(p.store["vocab.review"], keep["vocab.review"]);
  },
  "填空劇情：關鍵選擇填錯才有分支劇情，答錯加入常錯字，6 題是遺憾結局、7 題是好結局": async () => {
    for (const right of [6, 7]) {
      const p = await story({}), d = p.app.P.story.d, keys = d.parts.map((x, i) => x.turn ? i : -1).filter(i => i >= 0); assert.equal(keys.length, 3); let miss = 0;
      const wrong = [...keys, 4, 8, 9, 0].filter((x, i, l) => l.indexOf(x) === i).slice(0, 10 - right);
      for (const [i, x] of d.parts.entries()) { p.app.ACT.storyPick(wrong.includes(i) ? x.opts[i % 3][0] : blank(x)); if (wrong.includes(i)) { miss++; assert.match(p.quiz(), /答錯了，你選的是/); assert.equal(p.quiz().includes("劇情走偏了"), wrong.filter(w => w <= i).some(w => d.parts[w].turn)); assert.equal(p.get("miss")[x.w].n, 1); } p.app.ACT.storyNext(); }
      assert.equal(p.app.P.story.end, right >= 7 ? "good" : "bad"); assert.equal(Object.keys(p.get("miss")).length, miss); assert.equal((p.quiz().match(/劇情走偏了/g) ?? []).length, wrong.filter(i => d.parts[i].turn).length); assert.equal(p.get("score"), null); assert.equal(p.get("review"), null); assert.equal(p.get("daily"), null);
    }
  },
  "填空劇情：離開或重新整理後接著看，選項順序不變；重新開始和重玩都從頭；故事改版後從換掉的那格接著": async () => {
    const p = await story({}), d = p.app.P.story.d; for (let i = 0; i < 3; i++) { p.app.ACT.storyPick(i === 1 ? d.parts[1].opts[2][0] : blank(d.parts[i])); p.app.ACT.storyNext(); }
    const order = optsIn(p); p.app.render(); assert.deepEqual(optsIn(p), order); p.app.ACT.storyList(); assert.match(p.quiz(), /看到第 4 段，共 10 段/);
    const q = await story(p.store); assert.equal(q.app.P.story.i, 3); assert.deepEqual(optsIn(q), order); assert.match(q.quiz(), /劇情走偏了/); assert.ok(q.quiz().includes(esc(d.parts[1].opts[2][0])), "記得選過的答案");
    q.app.ACT.storyPick(blank(d.parts[3])); const r = await story(q.store); assert.equal(r.app.P.story.i, 4, "答完就重新整理，從下一段接著"); r.app.ACT.storyRestart("1"); assert.equal(r.app.P.story.i, 0); assert.deepEqual(r.get("story").cur[1].picks, []);
    const old = await story({"vocab.story": JSON.stringify({cur: {1: {at: 5, picks: [blank(d.parts[0]), "zebra", blank(d.parts[2])]}}, done: {}, mine: []})}); assert.equal(old.app.P.story.i, 1); assert.equal(old.app.P.story.run.picks.length, 1);
    const bad = await story({"vocab.story": '{"cur":{"1":{"at":"x"},"__proto__":3},"done":[],"mine":[{"id":"m1"},null]}'}); assert.equal(bad.app.P.story.i, 0);
    const at = new Set(); for (let s = 0; s < 60; s++) { const x = await story({"vocab.story": JSON.stringify({cur: {1: {at: s * 1000, picks: []}}, done: {}, mine: []})}); at.add(optsIn(x).indexOf(blank(d.parts[0]))); } assert.equal(at.size, 4, "答案會出現在四個位置");
  },
  "填空劇情：載入失敗有說明，可以重試；沒有網路也能做自己的故事": async () => {
    const opt = {hash: "#quiz", offline: f => f.startsWith("stories/")}, p = open({}, "2026-01-10", opt); await settle(); p.app.ACT.mode("story"); await settle(); assert.match(p.quiz(), /沒有載入成功/); assert.match(p.quiz(), /用自己的單字做故事/);
    opt.offline = null; p.app.ACT.storyReload(); await settle(); assert.match(p.quiz(), /The Grey Briefcase/);
  },
  "填空劇情：點單字查意思和收藏；變化形顯示原形；字典沒有存時多益單字照樣查得到": async () => {
    const p = await story({}); await p.app.ACT.storyLook("worked"); const box = () => p.els["#storyLook"].innerHTML; assert.match(box(), /data-act="storyKeep" data-v="work"/); assert.match(box(), /工作/); await p.app.ACT.storyKeep("work"); assert.equal(p.get("book").work.entry.w, "work"); assert.ok(p.app.isEntry(p.get("book").work.entry, "work"));
    await p.app.ACT.storyLook("man’s"); assert.match(box(), />man</); await p.app.ACT.storyLook("Zzqqxv"); assert.match(box(), /字典沒有收錄/); await p.app.ACT.storyKeep("briefcase"); assert.ok(p.get("book").briefcase.entry.quiz, "用單字檔的詞條");
    assert.equal(p.get("cache"), null, "不影響查過的單字"); const q = await story({}, {offline: f => f.startsWith("dict/")}); await q.app.ACT.storyLook("house"); assert.match(q.els["#storyLook"].innerHTML, /需要網路/); await q.app.ACT.storyLook("briefcase"); assert.match(q.els["#storyLook"].innerHTML, /公事包/);
  },
  "填空劇情：自己的單字，輸入和三種來源，prompt 包含單字、類型和格式": async () => {
    const toeic = toeicAll().map(e => e.w), p = open({"vocab.miss": JSON.stringify({allocate: {n: 2, on: "2026-01-09", ok: []}}), "vocab.book": '{"comply":{"status":"new","at":1}}', "vocab.toeic": JSON.stringify({pick: "ngsl", stars: Object.fromEntries(toeic.slice(0, 5).map((w, i) => [w, {s: i + 1, at: 1}])), done: [], words: {}, cur: null})}, "2026-01-10", {hash: "#quiz"}); await settle(); p.app.ACT.mode("story"); await settle(); p.app.ACT.storyMake();
    const MK = p.app.MK, n = () => p.app.makeWords(); await p.app.ACT.makeSrc("miss"); assert.deepEqual([...MK.list], ["allocate"]); await p.app.ACT.makeSrc("book"); assert.deepEqual([...MK.list], ["comply"]); await p.app.ACT.makeSrc("toeic"); assert.deepEqual([...MK.list].sort(), toeic.slice(0, 3).sort(), "只有 1～3 顆星");
    p.app.ACT.makeWord("allocate"); p.app.ACT.makeWord("comply"); p.app.ACT.makeWord("allocate"); assert.deepEqual([...n().good], ["comply"]);
    MK.text = "Ice Cream, lease,lease\nwarranty、refund"; assert.deepEqual([...n().good], ["ice cream", "lease", "warranty", "refund"]); assert.equal(p.app.makeReady(), false); MK.text += ",invoice"; assert.equal(p.app.makeReady(), true); MK.text = "a b c d e f g h i j k"; assert.equal(p.app.makeReady(), false); MK.text = "one two three four 五"; assert.equal(p.app.makeReady(), false);
    MK.text = "lease warranty refund invoice résumé"; p.app.ACT.makeKind("fantasy"); const t = p.app.makePrompt(); for (const x of ["lease, warranty, refund, invoice, résumé", "奇幻", '"kind": "fantasy"', "剛好 5 段", '"turn"', '"opts"', "只回傳一個 JSON"]) assert.ok(t.includes(x), x);
    let got = ""; p.ctx.navigator = {clipboard: {writeText: async x => { got = x; }}}; await p.app.ACT.makeCopy(); assert.equal(got, t); assert.match(p.els["#toast"].textContent, /已複製/); p.ctx.navigator = {}; await p.app.ACT.makeCopy(); assert.match(p.els["#toast"].textContent, /沒有複製成功/); assert.match(p.quiz(), /id="makePrompt"/);
    assert.doesNotMatch(html, /sk-ant-|api\.anthropic\.com/);
  },
  "填空劇情：貼上的 JSON 有錯時用中文說明，不會保存": async () => {
    const p = open({}, "2026-01-10", {hash: "#quiz"}); await settle(); p.app.ACT.mode("story"); await settle(); p.app.ACT.storyMake(); const good = JSON.stringify(mine()), broken = f => { const j = mine(); f(j); return JSON.stringify(j); };
    const list = [["", /還沒有貼上/], ["hello", /找不到 JSON/], ["{", /不完整/], [good.slice(0, -30), /格式有誤|不完整/], [good.replace('"kind"', "kind"), /第 1 行/], ["[1]", /找不到 JSON/], ["{}", /kind 要是/], ['{"a":1}', /parts 要有/], ["{" + "x".repeat(200001) + "}", /太長/],
      [broken(j => { j.kind = "constructor"; }), /kind 要是/], [broken(j => { j.title = "標題"; }), /title/], [broken(j => { j.parts.length = 4; }), /現在有 4 段/], [broken(j => { j.parts = {}; }), /parts 要有/], [broken(j => { j.parts[1] = null; }), /第 2 段的格式不對/], [broken(j => { j.parts[0].s = "no blank"; }), /第 1 段要剛好有一個 \[答案\]，現在有 0 個/], [broken(j => { j.parts[0].s += " [two]"; }), /現在有 2 個/], [broken(j => { j.parts[0].s = "中文 [lease]"; }), /英文內文/],
      [broken(j => { delete j.parts[2].zh; }), /第 3 段缺少中文翻譯/], [broken(j => { j.parts[2].w = j.parts[1].w; }), /已經當過答案/], [broken(j => { j.parts[2].w = "__proto__"; }), /要是英文單字/], [broken(j => { j.parts[2].opts.pop(); }), /三個錯誤選項/], [broken(j => { j.parts[2].opts[0] = "x"; }), /三個錯誤選項/], [broken(j => { j.parts[2].opts[0][0] = j.parts[2].opts[1][0]; }), /四個選項要都不同/], [broken(j => { j.parts[2].opts[0][1] = "adv."; }), /詞性要和答案相同/], [broken(j => { j.parts[2].opts[0][3] = "no"; }), /缺少中文意思或說明/], [broken(j => { j.parts[2].opts[0][0] = "<b>x</b>"; }), /只能是英文單字/],
      [broken(j => { delete j.parts[0].turn; }), /現在有 2 段/], [broken(j => { j.parts[4].turn = j.parts[0].turn; }), /最後一段不能有/], [broken(j => { j.parts[0].turn = "x"; }), /分支劇情/], [broken(j => { delete j.end; }), /缺少結局/], [broken(j => { j.end.bad.zh = "no"; }), /遺憾結局（end.bad）缺少中文翻譯/], [broken(j => { j.end.good.s = "a [b]"; }), /不能有方括號/]];
    for (const [t, why] of list) { p.app.MK.json = t; p.app.ACT.storyCheck(); assert.ok(p.app.MK.bad.length, t.slice(0, 50)); assert.match(p.app.MK.bad.join("\n"), why); assert.match(p.quiz(), /沒有保存/); assert.equal(p.app.MK.json, t, "貼上的內容留著"); assert.equal(p.get("story"), null); assert.doesNotMatch(p.app.MK.bad.join(""), /undefined|\[object|null/); }
    for (const t of [good, "這是故事：\n```json\n" + good + "\n```\n希望你喜歡", JSON.stringify(mine(), null, 2)]) { p.app.MK.json = t; p.app.ACT.storyCheck(); assert.deepEqual([...p.app.MK.bad], []); assert.equal(p.get("story").mine.length, 1, "同一篇不重複保存"); }
    const full = open({}, "2026-01-10", {hash: "#quiz", full: k => k === "vocab.story"}); await settle(); full.app.MK.json = good; full.app.ACT.mode("story"); full.app.ACT.storyMake(); full.app.ACT.storyCheck(); assert.match(full.quiz(), /儲存空間不足，沒有保存/); assert.equal(full.app.Y.mine.length, 0);
  },
  "填空劇情：自己的故事可以玩、重玩、刪除；裡面的 HTML 只當文字顯示": async () => {
    const x = '<img src=x onerror="alert(1)">', y = "<script>alert(1)</script>", j = mine(); j.title += x; j.zh += y; for (const q of j.parts) { q.s = x + q.s + y; q.zh += x; q.mean += x; q.why += y; for (const o of q.opts) { o[2] += x; o[3] += y; } if (q.turn) { q.turn.s += x; q.turn.zh += y; } } j.end.good.s += x; j.end.bad.zh += y; j.extra = x;
    const p = open({}, "2026-01-10", {hash: "#quiz"}); await settle(); p.app.ACT.mode("story"); await settle(); p.app.ACT.storyMake(); const safe = () => { const h = p.quiz() + (p.els["#storyLook"]?.innerHTML ?? "") + (p.els["#v-wordbook"]?.innerHTML ?? ""); assert.doesNotMatch(h, /<img|<script|<[^>]*\sonerror=/i); }; p.app.MK.json = JSON.stringify(j); p.app.ACT.storyCheck(); safe();
    const id = p.get("story").mine[0].id; assert.equal(p.get("story").mine[0].story.extra, undefined); p.app.ACT.storyList(); safe(); assert.match(p.quiz(), /自己的故事/); p.app.ACT.storyOpen(id);
    for (const [i, q] of p.app.P.story.d.parts.entries()) { safe(); p.app.ACT.storyPick(i < 2 ? q.opts[0][0] : blank(q)); for (const k of ["z", "t"]) p.app.ACT.storyShow(k + i); safe(); p.app.ACT.storyNext(); p.app.ACT.storyShow("w" + i); safe(); } assert.equal(p.app.P.story.end, "bad", "5 題要對 4 題"); p.app.ACT.storyShow("end"); safe(); await settle();
    const m = p.get("miss"); assert.deepEqual(Object.keys(m).sort(), ["blorptastic", "lease"]); assert.equal(m.blorptastic.entry.w, "blorptastic", "字典沒有的字留下解釋"); assert.equal(m.lease.entry, undefined); assert.ok(p.app.isEntry(m.blorptastic.entry, "blorptastic")); p.app.S.tab = "miss"; p.ctx.location.hash = "#wordbook"; p.app.render(); safe(); p.app.S.missCard = "blorptastic"; p.app.render(); safe(); p.ctx.location.hash = "#quiz";
    p.app.ACT.storyRestart(id); assert.equal(p.app.P.story.i, 0); p.app.ACT.storyDrop(id); assert.match(p.quiz(), /不能復原/); assert.equal(p.get("story").mine.length, 1, "確認前不刪"); p.app.ACT.storyList(); p.app.ACT.storyDrop(id); p.app.ACT.storyDropYes(id); assert.deepEqual(p.get("story"), {cur: {}, done: {}, mine: []}); assert.doesNotMatch(p.quiz(), /自己的故事/);
  },
  "填空劇情：備份匯出再匯入相同，合併取較好的，舊備份和有問題的備份": async () => {
    const m = {id: "mabc", at: 3, story: mine()}, mk = (cur, done, l = [m]) => ({"vocab.story": JSON.stringify({cur, done, mine: l})}), run = {at: 1, picks: ["briefcase"]}, end = (n, best, good, bad, on = "2026-01-05") => ({n, best, good, bad, on});
    const put = async (p, t) => { await p.app.readBackup(file(t)); assert.equal(p.app.B.bad, false, p.app.B.msg); p.app.ACT.backupApply(); }, text = s => JSON.stringify(open({...sample(), ...s}).app.backupData());
    const full = text(mk({1: run, mabc: {at: 2, picks: []}}, {2: end(2, 6, false, true)})), a = open({}); await put(a, full); assert.deepEqual(a.get("story"), JSON.parse(full).data.story); const once = {...a.store}; await put(a, full); assert.deepEqual(a.store, once, "重複匯入不變");
    const b = open(mk({}, {1: end(1, 9, true, false), 2: end(1, 8, true, false, "2026-01-09")}, [])); await put(b, full); assert.deepEqual(b.get("story"), {cur: {mabc: {at: 2, picks: []}}, done: {1: end(1, 9, true, false), 2: end(2, 8, true, true, "2026-01-09")}, mine: [m]}, "看完的不接回舊進度");
    const old = JSON.parse(full); delete old.data.story; const c = open(mk({1: run}, {})); await put(c, JSON.stringify(old)); assert.deepEqual(c.get("story"), {cur: {1: run}, done: {}, mine: [m]}, "舊備份不影響這裡的紀錄");
    for (const f of [s => { s.mine[0].story.parts[0].s = "x"; }, s => { s.mine[0].id = "x<"; }, s => { s.mine.push(s.mine[0]); }, s => { s.done[2].best = 11; }, s => { s.cur[1].picks = [1]; }, s => { s.cur["<b>"] = run; }, s => { s.mine = {}; }]) { const j = JSON.parse(full); f(j.data.story); const p = open({}); await p.app.readBackup(file(JSON.stringify(j))); assert.match(p.app.B.msg, /填空劇情/); assert.deepEqual(p.store, {}); }
  },
  "升級：400 字版（a994bb2）評完、背到一半，升級後評分、進度、那一輪和複習都不變，備份互通": async () => {
    const src = execFileSync("git", ["show", "a994bb2:index.html"], {cwd: root, encoding: "utf8", maxBuffer: 1e8}).replace(/\r\n/g, "\n"), scripts = compile(src, "S, ACT, T, B, RV, backupData, readBackup, dueToday, dueAll, addDays, starOf, pickToeic, get D() { return D; }, get V() { return V; }, get X() { return X; }"), all = toeicAll().slice(0, 400).map(e => e.w); // 舊版只有前 400 字
    for (const stage of ["單字卡", "克漏字", "背完"]) {
      const z = open({}, "2026-01-10", {scripts, hash: "#toeic"}); await settle(); for (const [i, w] of all.entries()) z.app.ACT.rate(`${i % 5 + 1}|${w}`); const o = open(z.store, "2026-01-10", {scripts}); await settle(); await toeicRound(o, w => w !== all[0]); o.setDay("2026-01-11"); await home(o); await review(o); o.app.ACT.dayStart(); const list = [...o.app.X.cur.list];
      if (stage !== "單字卡") while (o.app.X.cur.phase === "cards") o.app.ACT.dayStep(1); else for (let i = 0; i < 3; i++) o.app.ACT.dayStep(1); if (stage === "克漏字") for (let i = 0; i < 5; i++) { o.app.ACT.dayPick(o.app.T.q.a); o.app.ACT.dayNext(); } if (stage === "背完") finish(o);
      const text = JSON.stringify(o.app.backupData()), before = {...o.store}, p = open(o.store, "2026-01-11"); await settle(); assert.deepEqual(o.store, before, "開啟後資料完全沒變"); assert.deepEqual(all.map(p.app.starOf), all.map((_, i) => i % 5 + 1));
      // 玩完一篇故事（錯一題），原本的資料只有常錯字多一個字
      const g = open(o.store, "2026-01-11", {hash: "#quiz"}); await settle(); g.app.ACT.mode("story"); await settle(); g.app.ACT.storyOpen("1"); for (const [i, x] of g.app.P.story.d.parts.entries()) { g.app.ACT.storyPick(i ? blank(x) : x.opts[0][0]); g.app.ACT.storyNext(); } assert.equal(g.app.P.story.end, "good");
      for (const k of Object.keys(before)) if (k !== "vocab.miss") assert.equal(o.store[k], before[k], k); assert.deepEqual(Object.keys(o.store).filter(k => !(k in before)), ["vocab.story"]); const miss = JSON.parse(before["vocab.miss"]); assert.deepEqual(Object.keys(g.get("miss")).sort(), [...new Set([...Object.keys(miss), "briefcase"])].sort());
      const q = open(o.store, "2026-01-11"); await settle(); if (stage !== "背完") { assert.deepEqual([...q.app.X.cur.list], list); await home(q); finish(q); } assert.deepEqual([...q.app.X.done.map(d => [d.r, d.total])], [[1, 20], [2, 20]]); for (const [w, d] of Object.entries(JSON.parse(before["vocab.review"]))) assert.deepEqual(q.get("review")[w], d, "原本的複習不變");
      // 舊備份匯入新版；新備份（含故事）匯入舊版
      const put = async (x, t) => { await x.app.readBackup(file(t)); assert.equal(x.app.B.bad, false, x.app.B.msg); x.app.ACT.backupApply(); assert.equal(x.app.B.bad, false); }, r = open({}, "2026-01-11"); await put(r, text); for (const k of ["toeic", "review", "miss", "daily"]) assert.deepEqual(r.get(k), JSON.parse(before["vocab." + k] ?? JSON.stringify(r.get(k))), k);
      const back = open({}, "2026-01-11", {scripts}); await put(back, JSON.stringify(q.app.backupData())); assert.deepEqual(back.get("toeic"), q.get("toeic")); assert.deepEqual(back.get("review"), q.get("review"));
    }
  },
  "三種難度：單字庫列出全部答案，用過的標成已使用，作答前沒有中文；填錯走分支、加入常錯字，紀錄和簡單分開": async () => {
    const seed = {...sample(), "vocab.story": JSON.stringify({cur: {}, done: {1: {n: 3, best: 9, good: true, bad: false, on: "2026-01-05"}}, mine: []})}, p = open({...seed}, "2026-01-10", {hash: "#quiz"}); await settle(); p.app.ACT.mode("story"); await settle(); assert.match(p.quiz(), /最多答對：簡單 9 題，共 10 題，看過 1 種結局/); const keep = {...p.store};
    p.app.ACT.storyLevel("bank"); p.app.ACT.storyOpen("1"); const d = p.app.P.story.d, all = d.parts.map(blank).sort(); let order;
    for (const [i, x] of d.parts.entries()) {
      const b = bankIn(p); assert.deepEqual(b.map(x => x.v).sort(), all, "整篇的答案都在"); assert.deepEqual(b.map(x => x.v), order ??= b.map(x => x.v), "順序不變"); assert.deepEqual(b.filter(x => x.used).map(x => x.v).sort(), d.parts.slice(0, i).map(blank).sort(), "填好的才算用過");
      assert.equal(optsIn(p).length, 10); noZh(p, d, i); assert.ok(!p.quiz().includes(esc(d.zh)), "中文標題看完才顯示"); assert.equal((p.quiz().match(/<section/g) ?? []).length, i + 1);
      if (i) { p.app.ACT.storyPick(blank(d.parts[0])); assert.equal(p.app.P.story.run.picks.length, i, "用過的不能再選"); } p.app.ACT.storyPick(x.opts[0][0]); p.app.ACT.storySpell(blank(x)); assert.equal(p.app.P.story.run.picks.length, i, "只能選單字庫裡的字");
      const no = [1, 4, 5, 6].includes(i), bad = d.parts[i + 1]; p.app.ACT.storyPick(no ? blank(bad) : blank(x)); assert.match(p.quiz(), no ? /答錯了，你選的是/ : /答對了/); assert.ok(p.quiz().includes(esc(x.why)) && p.quiz().includes(x.mean)); if (no) { assert.ok(!p.quiz().includes(esc(bad.why)), "不能先講後面的答案"); assert.match(p.quiz(), /要填在後面的空格/); assert.equal(p.get("miss")[x.w].n, 1); }
      p.app.ACT.storyNext();
    }
    assert.equal(p.app.P.story.end, "bad"); assert.match(p.quiz(), /答對 6 題，共 10 題/); assert.equal((p.quiz().match(/劇情走偏了/g) ?? []).length, [1, 4, 5, 6].filter(i => d.parts[i].turn).length); assert.ok(p.quiz().includes(esc(d.zh)));
    assert.deepEqual(p.get("story"), {cur: {}, done: JSON.parse(seed["vocab.story"]).done, mine: [], level: "bank", bank: {1: {n: 1, best: 6, good: false, bad: true, on: "2026-01-10"}}}); assert.equal(Object.keys(p.get("miss")).length, 4);
    for (const k in keep) if (k !== "vocab.story") assert.equal(p.store[k], keep[k], k); p.app.ACT.storyList(); assert.match(p.quiz(), /最多答對：簡單 9 題、單字庫 6 題，共 10 題，看過 2 種結局/);
  },
  "三種難度：拼字只給第一個字母和字數，大小寫不影響，打成原形可以再試，不會可以看答案": async () => {
    const p = await story({"vocab.story": '{"cur":{},"done":{},"mine":[],"level":"spell"}'}), d = p.app.P.story.d, say = v => p.app.ACT.storySpell(v); assert.equal(d.parts[4].w, "contradict"); assert.equal(blank(d.parts[4]), "contradicted");
    assert.doesNotMatch(p.quiz(), /briefcase/i, "標題裡的答案也要遮住"); assert.match(p.quiz(), /The Grey ＿＿＿/);
    for (const [i, x] of d.parts.entries()) {
      const a = blank(x), h = p.quiz(); assert.equal(optsIn(p).length, 0); noZh(p, d, i); assert.ok(h.includes(`${a.length} 個字母，第一個字母是 <b class="font-en text-xl">${a[0].toLowerCase()}</b>`)); assert.ok(!h.split('id="storyNow"')[1].toLowerCase().includes(a.toLowerCase()), "畫面上不能有答案"); p.app.ACT.storyPick(a); assert.equal(p.app.P.story.run.picks.length, i);
      if (i === 4) { const s = {...p.store}; for (const v of ["contradict", "CONTRADICT "]) { say(v); assert.equal(p.app.P.story.run.picks.length, i); assert.equal(p.els["#storyAgain"].hidden, false); assert.match(p.els["#storyAgain"].textContent, /變化形.*不算答錯/); assert.deepEqual(p.store, s, "提示時不記錄"); } p.app.render(); assert.match(p.quiz(), /value="CONTRADICT"/); assert.match(p.quiz(), /請再試一次/); }
      if (i === 6) { say('<img src=x onerror="a">'); assert.doesNotMatch(p.quiz(), /<img/); assert.match(p.quiz(), /你打的是/); } else if (i === 7) { p.app.ACT.storyGiveUp(); assert.match(p.quiz(), /正確答案是/); assert.doesNotMatch(p.quiz(), /你打的是 <span class="font-en"><\/span>/); } else if (i === 8) { say(x.opts[1][0]); assert.ok(p.quiz().includes(esc(x.opts[1][3])), "剛好打成選項時附上說明"); assert.ok(!p.quiz().includes(esc(x.opts[0][3]))); assert.match(p.quiz(), /劇情走偏了/); } else { say(i % 2 ? ` ${a.toUpperCase()} ` : a); assert.match(p.quiz(), /答對了/); assert.equal(p.app.P.story.run.picks[i], a); }
      assert.ok(p.quiz().includes(esc(x.why))); p.app.ACT.storyNext();
    }
    assert.match(p.quiz(), /好結局/); assert.deepEqual(p.get("story"), {cur: {}, done: {}, mine: [], spell: {1: {n: 1, best: 7, good: true, bad: false, on: "2026-01-10"}}, level: "spell"}); assert.deepEqual(Object.keys(p.get("miss")).sort(), [6, 7, 8].map(i => d.parts[i].w).sort()); for (const k of ["review", "daily", "score"]) assert.equal(p.get(k), null);
    // 打到一半時展開前面的中文、收藏單字，內容都要留著；送出表單和空白
    p.app.ACT.storyRestart("1"); assert.equal(p.app.P.story.run.level, "spell"); const fire = (t, e) => p.on[t].forEach(f => f(e)); p.els["#storyAgain"] = undefined; fire("input", {target: {id: "storyIn", value: "brie", getAttribute: () => null}}); p.app.render(); assert.match(p.quiz(), /value="brie"/);
    p.els["#storyIn"] = {value: "  ", focus() {}}; const send = () => fire("submit", {target: {id: "storyForm"}, preventDefault() {}}); send(); assert.equal(p.app.P.story.run.picks.length, 0); assert.match(p.els["#toast"].textContent, /請先打出單字/); p.els["#storyIn"].value = "Briefcase"; send(); assert.deepEqual([...p.app.P.story.run.picks], ["briefcase"]);
  },
  "三種難度：記住上次的選擇，看到一半的保留當時的難度，重新開始才換；自己的故事也能用": async () => {
    const m = mine(); m.parts[3].s = "ice cream? [Ice cream] is good."; m.parts[3].w = "ice cream"; m.title = "An Ice Cream (Lease)"; const p = await story({}), d = p.app.P.story.d; p.app.ACT.storyPick(blank(d.parts[0])); assert.equal(p.get("story").cur[1].level, undefined, "簡單的格式和以前相同"); assert.equal(p.get("story").level, undefined);
    p.app.ACT.storyList(); p.app.ACT.storyLevel("constructor"); assert.equal(p.get("story").level, undefined); p.app.ACT.storyLevel("spell"); const q = await story(p.store); assert.equal(q.app.Y.level, "spell"); assert.equal(optsIn(q).length, 4, "接著看還是簡單"); assert.equal(q.app.P.story.i, 1);
    q.app.ACT.storyList(); assert.match(q.quiz(), /data-v="spell" aria-pressed="true"/); assert.match(q.quiz(), /重新開始（拼字）/); q.app.ACT.storyRestart("1"); assert.match(q.quiz(), /id="storyForm"/); q.app.ACT.storySpell("zzz"); q.app.ACT.storyList(); q.app.ACT.storyLevel("easy"); assert.match(q.quiz(), /看到第 2 段，共 10 段，難度：拼字/); const r = await story(q.store); assert.match(r.quiz(), /id="storyForm"/); assert.equal(r.app.P.story.i, 1); assert.deepEqual([...r.app.P.story.run.picks], ["zzz"]);
    const key = k => q.on.keydown.forEach(f => f({key: k, target: {closest: () => null}})); q.app.ACT.storyLevel("bank"); q.app.ACT.storyOpen("2"); key("1"); assert.equal(q.app.P.story.run.picks.length, 0, "數字鍵只用在簡單");
    q.app.MK.json = JSON.stringify(m); q.app.ACT.storyMake(); q.app.ACT.storyCheck(); assert.match(q.quiz(), /data-act="storyLevel"/); const id = q.get("story").mine[0].id;
    for (const l of ["easy", "bank", "spell"]) { q.app.ACT.storyList(); q.app.ACT.storyLevel(l); q.app.ACT.storyOpen(id); if (l !== "easy") assert.doesNotMatch(q.quiz(), /An Ice Cream|Lease/); if (l === "bank") assert.ok(q.quiz().includes(">ice cream<"), "句首的大寫不洩漏位置"); for (const x of q.app.P.story.d.parts) { const a = blank(x); if (l === "spell") q.app.ACT.storySpell(a.toLowerCase()); else q.app.ACT.storyPick(a); q.app.ACT.storyNext(); } assert.equal(q.app.P.story.end, "good", l); assert.match(q.quiz(), /An Ice Cream \(Lease\)/); }
    const y = q.get("story"); for (const o of [y.done, y.bank, y.spell]) assert.equal(o[id].best, 5); q.app.ACT.storyRestart(id); assert.equal(q.app.P.story.run.level, "spell", "看完重玩用同一種"); q.app.ACT.storyDropYes(id); const z = q.get("story"); assert.deepEqual([z.mine, z.done, z.bank, z.spell], [[], {}, undefined, undefined]);
  },
  "三種難度：24 篇都能用單字庫和拼字全部答對，每篇的單字都不同": async () => {
    const p = await story({}); for (const l of ["bank", "spell"]) for (let n = 1; n <= 24; n++) { p.app.ACT.storyList(); p.app.ACT.storyLevel(l); p.app.ACT.storyRestart(String(n)); const d = p.app.P.story.d; assert.equal(new Set(d.parts.map(x => blank(x).toLowerCase())).size, 10); for (const x of d.parts) { assert.ok(!p.quiz().includes(esc(x.zh)) && !p.quiz().includes(esc(x.why))); if (l === "bank") { assert.equal(bankIn(p).length, 10); assert.ok(bankIn(p).every(b => b.t === b.t.toLowerCase()), "不能有大寫"); p.app.ACT.storyPick(blank(x)); } else p.app.ACT.storySpell(blank(x).normalize("NFD").replace(/\p{M}/gu, "")); p.app.ACT.storyNext(); } assert.equal(p.get("story")[l][n].best, 10, `${l} ${n}`); }
    assert.deepEqual(p.get("story").done, {}); assert.equal(p.get("miss"), null);
  },
  "三種難度：備份匯出再匯入相同，三種紀錄分開合併，舊備份和有問題的備份": async () => {
    const e = (n, best, good, bad, on = "2026-01-05") => ({n, best, good, bad, on}), y = {cur: {3: {at: 1, picks: ["Zzz", ""], level: "spell"}, 4: {at: 2, picks: []}}, done: {1: e(1, 9, true, false)}, mine: [], bank: {1: e(2, 5, false, true)}, spell: {2: e(1, 8, true, false)}, level: "bank"}, st = y => ({"vocab.story": JSON.stringify(y)});
    const put = async (p, t) => { await p.app.readBackup(file(t)); assert.equal(p.app.B.bad, false, p.app.B.msg); p.app.ACT.backupApply(); }, text = JSON.stringify(open({...sample(), ...st(y)}).app.backupData()), a = open({}); await put(a, text); assert.deepEqual(a.get("story"), y); const once = {...a.store}; await put(a, text); assert.deepEqual(a.store, once);
    const b = open(st({cur: {}, done: {}, mine: [], bank: {1: e(1, 7, true, false, "2026-01-09")}, spell: {3: e(1, 4, false, true)}, level: "spell"})); await put(b, text); assert.deepEqual(b.get("story"), {cur: {4: y.cur[4]}, done: y.done, mine: [], bank: {1: e(2, 7, true, true, "2026-01-09")}, spell: {2: y.spell[2], 3: e(1, 4, false, true)}, level: "bank"}, "拼字看完的不接回拼字的舊進度");
    const o = JSON.parse(text); delete o.data.story.bank; delete o.data.story.spell; delete o.data.story.level; o.data.story.cur = {}; const c = open(st({...y, done: {}})); await put(c, JSON.stringify(o)); assert.deepEqual(c.get("story"), y, "沒有難度的舊備份只補簡單"); 
    for (const f of [s => { s.level = "x"; }, s => { s.bank = []; }, s => { s.spell[2].best = 11; }, s => { s.bank["<b>"] = s.bank[1]; }, s => { s.cur[3].level = "easy2"; }]) { const j = JSON.parse(text); f(j.data.story); const p = open({}); await p.app.readBackup(file(JSON.stringify(j))); assert.match(p.app.B.msg, /填空劇情/); assert.deepEqual(p.store, {}); }
    const w = await story(st({...y, level: "x", bank: {1: {}, 2: e(1, 3, false, true)}, spell: 5})); assert.deepEqual(Object.keys(w.app.Y).sort(), ["bank", "cur", "done", "mine"], "壞掉的略過"); assert.deepEqual(Object.keys(w.app.Y.bank), ["2"]);
  },
  "升級：三種難度之前（f843aa2）看到一半，升級後故事進度、評分、每日一輪和複習都不變，備份互通": async () => {
    const git = f => execFileSync("git", ["show", "f843aa2:" + f], {cwd: root, encoding: "utf8", maxBuffer: 1e8}).replace(/\r\n/g, "\n"), scripts = compile(git("index.html"), "S, ACT, T, B, P, RV, backupData, readBackup, dueToday, dueAll, addDays, starOf, get D() { return D; }, get V() { return V; }, get X() { return X; }"), all = toeicAll().map(e => e.w), was = Array.from({length: 24}, (_, i) => JSON.parse(git(`stories/${String(i + 1).padStart(3, "0")}.json`)));
    const stars = Object.fromEntries(all.map((w, i) => [w, {s: i % 5 + 1, at: 1}])), o = open({"vocab.toeic": JSON.stringify({pick: "toeic", stars, done: [], words: {}, cur: null})}, "2026-01-10", {scripts, round: f => f.startsWith("stories/") ? was[+f.slice(8, 11) - 1] : null}); await settle(); await toeicRound(o, w => w !== all[0]); o.setDay("2026-01-11"); await home(o); await review(o); o.app.ACT.dayStart(); for (let i = 0; i < 3; i++) o.app.ACT.dayStep(1);
    // 在舊版看完第 1 篇，其他 23 篇各看到不同的地方，有對有錯
    o.ctx.location.hash = "#quiz"; o.app.ACT.mode("story"); await settle(); for (let n = 1; n <= 24; n++) { o.app.ACT.storyOpen(String(n)); was[n - 1].parts.slice(0, n === 1 ? 10 : n % 10).forEach((x, i) => { o.app.ACT.storyPick((i + n) % 3 ? blank(x) : x.opts[i % 3][0]); o.app.ACT.storyNext(); }); }
    const text = JSON.stringify(o.app.backupData()), before = {...o.store}, y = JSON.parse(before["vocab.story"]); assert.equal(Object.keys(y.cur).length, 23); assert.equal(Object.keys(y.done).length, 1);
    const p = open(o.store, "2026-01-11", {hash: "#quiz"}); await settle(); p.app.ACT.mode("story"); await settle(); assert.deepEqual(o.store, before, "開啟後資料完全沒變"); assert.deepEqual(all.map(p.app.starOf), all.map((_, i) => i % 5 + 1)); assert.match(p.quiz(), /data-v="easy" aria-pressed="true"/); assert.match(p.quiz(), /最多答對：簡單 \d+ 題/);
    for (let n = 2; n <= 24; n++) { p.app.ACT.storyOpen(String(n)); assert.equal(p.app.P.story.i, n % 10, `第 ${n} 篇接著看`); assert.equal(optsIn(p).length, 4); } assert.deepEqual(o.store, before, "接著看不改資料");
    // 用另外兩種難度各看完一篇，只有故事和常錯字會變
    for (const l of ["bank", "spell"]) { p.app.ACT.storyList(); p.app.ACT.storyLevel(l); p.app.ACT.storyOpen("1"); for (const x of p.app.P.story.d.parts) { if (l === "bank") p.app.ACT.storyPick(blank(x)); else p.app.ACT.storySpell(blank(x)); p.app.ACT.storyNext(); } } for (const k in before) if (!["vocab.miss", "vocab.story"].includes(k)) assert.equal(p.store[k], before[k], k); assert.deepEqual(p.get("story"), {...y, bank: p.get("story").bank, spell: p.get("story").spell, level: "spell"}); assert.equal(p.get("story").bank[1].best, 10);
    const put = async (x, t) => { await x.app.readBackup(file(t)); assert.equal(x.app.B.bad, false, x.app.B.msg); x.app.ACT.backupApply(); assert.equal(x.app.B.bad, false); }, r = open({}, "2026-01-11"); await put(r, text); for (const k of ["toeic", "review", "miss", "story"]) assert.deepEqual(r.get(k), JSON.parse(before["vocab." + k]), k);
    const s = open({}, "2026-01-11"); await put(s, JSON.stringify(p.app.backupData())); assert.deepEqual(s.get("story"), p.get("story")); const back = open({}, "2026-01-11", {scripts}); await put(back, JSON.stringify(p.app.backupData())); assert.deepEqual(back.get("story").done, y.done, "新備份舊版也讀得進去"); assert.deepEqual(back.get("toeic"), p.get("toeic"));
    p.ctx.location.hash = "#today"; await home(p); finish(p); assert.deepEqual([...p.app.X.done.map(d => [d.r, d.total])], [[1, 20], [2, 20]]); for (const [w, d] of Object.entries(JSON.parse(before["vocab.review"]))) assert.deepEqual(p.get("review")[w], d, "原本的複習不變");
  },
  "朗讀：24 篇送去朗讀的文字沒有方括號，作答前沒有答案，稱呼不會斷句，替代拼法只影響朗讀": async () => {
    const all = await spokenAll(), p = await story({}), {talkCut, sentencesOf} = p.app, list = storyAll(), join = l => l.join(" "), bare = s => s.toLowerCase().replace(/[^a-z0-9]/g, "");
    for (const d of all) {
      assert.equal(d.rows.length, 25); for (const {what, list: l} of d.rows) {
        const at = `${d.n} ${what}`; assert.ok(l.length, at); for (const t of l) if (t !== null) { assert.doesNotMatch(t, /[[\]\u0001<>]|[\u3400-\u9fff]/, at); assert.match(t, /\p{L}/u, at); assert.ok(t.length <= 160, at); assert.doesNotMatch(t, /\b(Dr|Mr|Mrs|Ms)\b|é/, at); }
        const n = +what.match(/\d+/)?.[0], x = list[d.n - 1].parts[n - 1];
        assert.equal(l.filter(t => t === null).length, /作答前/.test(what) ? 1 : 0, at);
        if (/作答前/.test(what)) { const said = ` ${join(l.filter(Boolean)).toLowerCase().replace(/[^\p{L}]+/gu, " ")} `; for (const w of [blank(x), x.w]) assert.ok(!said.includes(` ${w.toLowerCase()} `), `${at} 唸出 ${w}`); }
        if (/作答後/.test(what)) assert.equal(bare(join(l)), bare(join([...talkCut(x.s)])), at);
      }
      for (const [i, x] of list[d.n - 1].parts.entries()) { const full = x.s.replace(/[[\]]/g, ""), cut = [...sentencesOf(full)]; assert.equal(cut.join(" "), full, "切開再接起來不變"); for (const t of cut) assert.doesNotMatch(t, /\b(Dr|Mr|Mrs|Ms)\.$/, `${d.n}-${i + 1}`); const slow = [...talkCut(x.s, {slow: true, hide: true})]; assert.ok(slow.every(t => t === null || t.length <= 100)); }
    }
    const say = s => join([...talkCut(s)]);
    assert.deepEqual([...sentencesOf('"Is it Dr. Reed?" he asked. "Yes. It is 9:40 at 3.5 St. James Road." J. K. left at 5 p.m. Friday... Then 48,000 came!')], ['"Is it Dr. Reed?" he asked.', '"Yes.', 'It is 9:40 at 3.5 St. James Road."', "J. K. left at 5 p.m. Friday...", "Then 48,000 came!"]);
    assert.equal(say("Mr. Ito, Ms. Vale, Mrs. Lee and both Dr. Chens."), "Mister Eetoe, Miz Vale, Missis Lee and both Doctor Chens."); assert.equal(say("One résumé."), "One rezza-may."); assert.equal(say("He read it. He can read. Did he read it? They read."), "He red it. He can read. Did he read it? They read."); assert.equal(say("She used it. He used to live here."), "She yewsed it. He used to live here.");
    assert.deepEqual([...talkCut('He wrote "[Sincerely], Leo Park" here.', {hide: true})], ["He wrote", null, 'Leo Park" here.']); assert.deepEqual([...talkCut("This is an [apple].", {hide: true})], ["This is", null], "an 會洩漏開頭"); assert.deepEqual([...talkCut("This is an [apple].", {hide: true, an: true})], ["This is an", null]);
    assert.ok([...talkCut("word ".repeat(300) + "x".repeat(500))].every(t => t.length <= 160 && t)); p.app.render(); assert.doesNotMatch(p.quiz(), /Eetoe|yewsed/);
  },
  "朗讀：一句一句播放，空格停頓，作答後唸完整句子；連按從頭開始，停止、換段、離開、換頁和切換分頁都會停": async () => {
    const p = await story({}, talkOpt), {app} = p, d = app.P.story.d, now = () => p.uttered.at(-1), end = u => u.onend?.({}), n = () => p.said.length; assert.equal(n(), 0, "簡單不自動播放"); assert.match(p.quiz(), /data-act="talk" data-v="p0"/); assert.match(p.quiz(), /data-act="talkStop"/);
    const want = [...app.talkList(app.P.story, "p0")]; app.ACT.talk("p0"); assert.equal(n(), 1); assert.equal(app.talkNote("p0"), "朗讀中"); now().onstart(); end(now()); assert.equal(n(), 2); end(now()); assert.equal(n(), 2, "空格停頓"); assert.equal(app.talkNote("p0"), "空格"); assert.equal(waits(p), 1); fireTimer(p); assert.equal(n(), 3); end(now()); while (app.TALK.on) end(now()); assert.deepEqual(p.said, want.filter(Boolean)); assert.equal(waits(p), 0); assert.equal(app.talkNote("p0"), "");
    // 連按：舊的那一句傳回來的事件都不算數
    app.ACT.talk("p0"); const a = now(); app.ACT.talk("p0"); const b = now(), k = n(); a.onend({}); a.onerror({error: "synthesis-failed"}); a.onstart({}); assert.equal(n(), k); assert.ok(app.TALK.on); assert.equal(app.TALK.i, 0); end(b); assert.equal(n(), k + 1); end(b); assert.equal(n(), k + 1, "同一句唸完只算一次"); assert.equal(waits(p), 1);
    const stops = async (what, f) => { app.ACT.talk("p" + (app.P.story?.i ?? 0)); assert.ok(app.TALK.on, what); const u = now(), c = p.cancels, m = n(); await f(); assert.equal(app.TALK.on, false, what); assert.ok(p.cancels > c, what); assert.equal(waits(p), 0, what); u.onend({}); assert.equal(n(), m, what + "後不能再唸"); };
    await stops("停止", () => app.ACT.talkStop()); await stops("作答", () => app.ACT.storyPick(d.parts[0].opts[0][0])); const full = [...app.talkList(app.P.story, "p0")]; assert.ok(!full.includes(null)); assert.match(full.join(" "), /grey briefcase on her desk/); await stops("換段", () => app.ACT.storyNext());
    await stops("分頁切到背景", () => { p.ctx.document.hidden = true; p.tick(); p.ctx.document.hidden = false; }); await stops("重新整理", () => p.on.pagehide.forEach(f => f())); await stops("查單字發音", () => { const m = n(); p.on.click.forEach(f => f({target: {closest: q => q === "[data-say]" ? {dataset: {say: "x"}} : null}})); assert.equal(p.said.length, m + 1); p.said.pop(); });
    await stops("換頁", () => { p.ctx.location.hash = "#today"; p.on.hashchange.forEach(f => f()); }); p.ctx.location.hash = "#quiz"; app.render(); await stops("其他分頁改了故事", () => p.on.storage.forEach(f => f({key: "vocab.story"}))); app.ACT.storyOpen("1"); await stops("換練習方式", () => app.ACT.mode("cloze")); app.ACT.mode("story"); app.ACT.storyOpen("1"); await stops("離開", () => app.ACT.storyList());
    // 分支和結局也有播放；還沒看到的地方不能唸
    app.ACT.storyOpen("1"); assert.deepEqual([...app.talkList(app.P.story, "p5")], []); assert.deepEqual([...app.talkList(app.P.story, "t1")], []); app.ACT.talk("p9"); app.ACT.talk("e"); app.ACT.talk("zz"); assert.equal(app.TALK.on, false); app.ACT.storyPick(d.parts[1].opts[0][0]); assert.match(p.quiz(), /data-act="talk" data-v="t1"/); app.ACT.talk("t1"); assert.match(p.said.at(-1), /Nora went out the wrong door/); for (const x of d.parts.slice(2)) { app.ACT.storyNext(); app.ACT.storyPick(blank(x)); } app.ACT.storyNext(); assert.match(p.quiz(), /data-act="talk" data-v="e"/); app.ACT.talk("e"); assert.ok(app.TALK.on);
  },
  "朗讀：語速和腔調會記住，播放中改設定就重唸；選聲音時不用中文語音": async () => {
    const vs = [{lang: "zh-TW", name: "zh", localService: true}, {lang: "en-US", name: "net", localService: false}, {lang: "en-US", name: "us", localService: true}, {lang: "en-AU", name: "au", localService: true}], p = await story({}, {...talkOpt, voices: vs}), {app} = p, now = () => p.uttered.at(-1);
    app.ACT.talk("p0"); assert.equal(now().voice.name, "us"); assert.equal(now().rate, 1); const n = p.said.length; app.ACT.speed("slow"); assert.equal(p.said.length, n + 1); assert.equal(now().rate, .6); assert.equal(app.TALK.i, 0); assert.equal(p.get("voice").rate, "slow"); assert.match(p.quiz(), /data-act="speed" data-v="slow" aria-pressed="true"/);
    app.ACT.accent("uk"); assert.equal(now().voice.name, "us", "沒有英式就用其他英文"); assert.match(p.els["#toast"].textContent, /沒有安裝英式語音/); app.ACT.talkStop(); app.ACT.speed("normal"); assert.equal(app.TALK.on, false, "沒在播放就不會自己開始"); const q = await story(p.store, {...talkOpt, voices: [...vs, {lang: "en_GB", name: "gb"}]}); assert.deepEqual(q.get("voice"), {accent: "uk", rate: "normal"}); q.app.ACT.talk("p0"); assert.equal(q.uttered.at(-1).voice.name, "gb");
    const off = await story({}, {...talkOpt, voices: vs.slice(0, 2)}); off.ctx.navigator = {onLine: false}; off.app.ACT.talk("p0"); assert.equal(off.uttered.at(-1).voice.name, "net", "只有這個就試試看"); off.uttered.at(-1).onerror({error: "network"}); assert.match(off.app.talkNote("p0"), /播放失敗/);
    // 網路語音唸到一半失敗：從那一句改用裝置內建的，之後也用內建的
    const net = await story({"vocab.voice": '{"accent":"uk","rate":"normal"}'}, {...talkOpt, voices: [vs[2], {lang: "en-GB", name: "gb", localService: false}]}); net.app.ACT.talk("p0"); const u = net.uttered[0]; assert.equal(u.voice.name, "gb"); u.onend({}); net.uttered[1].onerror({error: "network"}); assert.equal(net.said.length, 3); assert.equal(net.said[2], net.said[1]); assert.equal(net.uttered[2].voice.name, "us"); assert.ok(net.app.TALK.on); assert.match(net.els["#toast"].textContent, /改用裝置內建/); net.app.ACT.talk("p0"); assert.equal(net.uttered.at(-1).voice.name, "us"); net.uttered.at(-1).onerror({error: "x"}); assert.equal(net.app.TALK.on, false, "不會一直重試");
  },
  "朗讀失敗：沒有語音、中途失敗、沒有回應，都用中文說明，可以看文字接著玩，不算答錯": async () => {
    const lv = {"vocab.story": '{"cur":{},"done":{},"mine":[],"level":"listen"}'};
    for (const [opt, why] of [[{mute: true}, /不支援語音朗讀/], [{voices: [{lang: "zh-TW"}]}, /沒有英文語音/]]) {
      const p = await story({...lv}, {timers: true, ...opt}), {app} = p, d = app.P.story.d; assert.equal(p.said.length, 0); assert.equal(app.TALK.on, false); assert.match(p.quiz(), why); assert.match(p.quiz(), /請按「看文字」接著玩，不算答錯/); const at = p.store["vocab.story"]; app.ACT.talk("p0"); assert.match(p.els["#toast"].textContent, why); assert.equal(p.store["vocab.story"], at); assert.equal(p.get("miss"), null);
      for (const x of d.parts) { app.ACT.storyText("p" + app.P.story.i); assert.match(p.quiz(), /aria-label="空格"/); app.ACT.storyPick(blank(x)); app.ACT.storyNext(); } assert.equal(p.get("story").listen[1].best, 10); assert.match(p.quiz(), /看過文字的有 10 格，共 10 格/); app.ACT.storyText("e"); assert.ok(p.quiz().includes("Thank"));
    }
    const p = await story({...lv}, talkOpt), {app} = p, now = () => p.uttered.at(-1); assert.ok(app.TALK.on, "聽力自動播放"); now().onstart({}); now().onend({}); now().onerror({error: "synthesis-failed"}); assert.equal(app.TALK.on, false); assert.match(app.talkNote("p0"), /播放失敗，沒有唸完.*看文字/); assert.equal(p.get("story").cur[1].picks.length, 0); assert.equal(p.get("miss"), null); app.render(); assert.match(p.quiz(), /播放失敗/); assert.equal(optsIn(p).length, 4);
    app.ACT.talk("p0"); assert.equal(app.talkNote("p0"), "朗讀中", "可以再試一次"); fireTimer(p); assert.match(app.talkNote("p0"), /播放失敗/); app.ACT.talk("p0"); now().onstart({}); assert.equal(waits(p), 1); fireTimer(p); assert.match(app.talkNote("p0"), /播放失敗/, "唸到一半沒有回應"); app.ACT.talk("p0"); now().onerror({error: "interrupted"}); assert.equal(app.TALK.on, false); assert.equal(app.talkNote("p0"), "", "被中斷只是停止");
    const t = await story({...lv}, {...talkOpt, speak: () => { throw Error("x"); }}); assert.equal(t.app.TALK.on, false); assert.match(t.app.talkNote("p0"), /播放失敗/); app.ACT.storyPick(blank(app.P.story.d.parts[0])); assert.match(p.quiz(), /答對了/);
  },
  "聽力：先不顯示英文，看過文字會記下來，作答後才有完整內容；分支和結局也先聽；成績分開記，可以接著玩": async () => {
    const seed = {...sample(), "vocab.story": JSON.stringify({cur: {}, done: {1: {n: 3, best: 9, good: true, bad: false, on: "2026-01-05"}}, mine: [], bank: {1: {n: 1, best: 6, good: false, bad: true, on: "2026-01-05"}}})}, home = open({...seed}, "2026-01-10", {hash: "#quiz", ...talkOpt}); await settle(); home.app.ACT.mode("story"); await settle(); assert.match(home.quiz(), />聽力</); home.app.ACT.storyLevel("listen"); let p = await story(home.store, talkOpt); const keep = {...p.store}, d = p.app.P.story.d, wrong = [1, 4], look = [0, 1, 6], text = s => s.replace(/<[^>]*>/g, "").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&"), words = s => s.replace(/ an? \[/i, " [").replace(/\[.+?\]/, "|").split("|").map(t => t.trim()).filter(t => t.length > 12);
    for (const [i, x] of d.parts.entries()) {
      const now = () => p.quiz().split('id="storyNow"')[1], h = text(p.quiz()); for (const t of words(x.s)) assert.ok(!h.includes(t), `第 ${i + 1} 段先不顯示英文`); noZh(p, d, i); assert.ok(!p.quiz().includes(esc(d.zh))); assert.equal(optsIn(p).length, 4); assert.deepEqual(optsIn(p).sort(), [blank(x), ...x.opts.map(o => o[0])].sort()); assert.ok(p.app.TALK.on, "換段自動播放"); assert.ok([...p.app.TALK.list].includes(null)); assert.ok(i || !p.quiz().includes("grey"), "其他地方也沒有");
      const said = p.said.length; p.app.ACT.talk("p" + i); assert.equal(p.said.length, said + 1, "可以重複播放");
      if (look.includes(i)) { p.app.ACT.storyText("p" + i); p.app.ACT.storyText("p" + i); assert.deepEqual(p.get("story").cur[1].seen, look.filter(n => n <= i)); assert.match(now(), /aria-label="空格"/); assert.ok(words(x.s).every(t => text(now()).includes(t))); assert.ok(!text(now()).includes(x.zh)); assert.equal(optsIn(p).length, 4); assert.ok(p.app.TALK.on, "看文字不打斷朗讀"); }
      const no = wrong.includes(i); p.app.ACT.storyPick(no ? x.opts[1][0] : blank(x)); assert.ok(text(now()).includes(x.s.replace(/[[\]]/g, "")), "完整英文"); assert.ok(p.quiz().includes(esc(x.zh)), "中文"); assert.ok(p.quiz().includes(esc(x.why)) && x.opts.every(o => p.quiz().includes(esc(o[3]))), "解說");
      if (no && x.turn) { assert.match(p.quiz(), /劇情走偏了/); assert.ok(!text(p.quiz()).includes(x.turn.s) && !p.quiz().includes(esc(x.turn.zh)), "分支先聽"); p.app.ACT.talk("t" + i); assert.ok(p.app.TALK.on); p.app.ACT.storyText("t" + i); assert.ok(text(p.quiz()).includes(x.turn.s)); p.app.ACT.storyShow("t" + i); assert.ok(p.quiz().includes(esc(x.turn.zh))); assert.deepEqual(p.get("story").cur[1].seen, [0, 1], "只算空格"); }
      if (i === 2) { p.app.ACT.storyNext(); const s = {...p.store}; p = await story(p.store, talkOpt); assert.deepEqual(p.store, s); assert.equal(p.app.P.story.i, 3); assert.deepEqual([...p.app.P.story.run.seen], [0, 1]); assert.match(p.quiz(), /難度：聽力/); } else p.app.ACT.storyNext();
    }
    const e = d.end.good; assert.equal(p.app.P.story.end, "good"); assert.ok(p.app.TALK.on, "結局自動播放"); assert.ok(!text(p.quiz()).includes(e.s)); assert.match(p.quiz(), /答對 8 題，共 10 題/); assert.match(p.quiz(), /看過文字的有 3 格，共 10 格：第 1、2、7 格/); p.app.ACT.storyText("e"); assert.ok(text(p.quiz()).includes(e.s)); p.app.ACT.storyShow("end"); assert.ok(p.quiz().includes(esc(e.zh)));
    const y = JSON.parse(seed["vocab.story"]); assert.deepEqual(p.get("story"), {...y, level: "listen", listen: {1: {n: 1, best: 8, good: true, bad: false, on: "2026-01-10"}}}); for (const k in keep) if (!["vocab.story", "vocab.miss"].includes(k)) assert.equal(p.store[k], keep[k], k); assert.deepEqual(Object.keys(p.get("miss")).sort(), wrong.map(i => d.parts[i].w).sort());
    p.app.ACT.storyList(); assert.match(p.quiz(), /最多答對：簡單 9 題、單字庫 6 題、聽力 8 題/); p.app.ACT.storyOpen("2"); const key = k => p.on.keydown.forEach(f => f({key: k, target: {closest: () => null}})); key("1"); assert.equal(p.app.P.story.run.picks.length, 1, "數字鍵可以選"); for (const l of ["easy", "bank", "spell"]) { p.app.ACT.storyList(); p.app.ACT.storyLevel(l); p.app.ACT.storyRestart("3"); const n = p.said.length; assert.equal(p.app.TALK.on, false, l + " 不自動播放"); p.app.ACT.storyText("p0"); assert.equal(p.get("story").cur[3].seen, undefined); assert.equal(p.said.length, n); }
  },
  "聽力：備份匯出再匯入相同，舊備份和有問題的備份；自己的故事也能用": async () => {
    const e = (n, best, good, bad, on = "2026-01-05") => ({n, best, good, bad, on}), y = {cur: {3: {at: 1, picks: ["refund"], level: "listen", seen: [0, 1]}}, done: {1: e(1, 9, true, false)}, mine: [], listen: {1: e(2, 5, false, true)}, level: "listen"}, st = y => ({"vocab.story": JSON.stringify(y)}), put = async (p, t) => { await p.app.readBackup(file(t)); assert.equal(p.app.B.bad, false, p.app.B.msg); p.app.ACT.backupApply(); };
    const text = JSON.stringify(open({...sample(), ...st(y)}).app.backupData()), a = open({}); await put(a, text); assert.deepEqual(a.get("story"), y); const once = {...a.store}; await put(a, text); assert.deepEqual(a.store, once, "重複匯入不變");
    const b = open(st({cur: {}, done: {}, mine: [], listen: {1: e(1, 7, true, false, "2026-01-09"), 3: e(1, 4, false, true)}})); await put(b, text); assert.deepEqual(b.get("story"), {cur: {}, done: y.done, mine: [], listen: {1: e(2, 7, true, true, "2026-01-09"), 3: e(1, 4, false, true)}, level: "listen"});
    const o = JSON.parse(text); o.data.story = {cur: {}, done: {}, mine: [], bank: {2: e(1, 3, false, true)}, level: "bank"}; const c = open(st(y)); await put(c, JSON.stringify(o)); assert.deepEqual(c.get("story"), {...y, bank: {2: e(1, 3, false, true)}, level: "bank"}, "沒有聽力的舊備份不影響聽力");
    for (const f of [s => { s.listen[1].best = 11; }, s => { s.listen = []; }, s => { s.cur[3].seen = ["0"]; }, s => { s.cur[3].seen = Array(11).fill(0); }, s => { s.cur[3].seen = 1; }]) { const j = JSON.parse(text); f(j.data.story); const p = open({}); await p.app.readBackup(file(JSON.stringify(j))); assert.match(p.app.B.msg, /填空劇情/); assert.deepEqual(p.store, {}); }
    const q = await story({...st({cur: {}, done: {}, mine: [], level: "listen"})}, talkOpt); q.app.MK.json = JSON.stringify(mine()); q.app.ACT.storyMake(); q.app.ACT.storyCheck(); const id = q.get("story").mine[0].id; q.app.ACT.storyOpen(id); for (const x of q.app.P.story.d.parts) { assert.ok(!q.quiz().includes("She saw")); assert.deepEqual([...q.app.TALK.list].slice(0, 2), ["She saw", null], "自己的故事不唸 a、an"); q.app.ACT.storyPick(blank(x)); q.app.ACT.storyNext(); } assert.equal(q.get("story").listen[id].best, 5); assert.match(q.quiz(), /5 格都沒有看文字/); q.app.ACT.storyDropYes(id); assert.equal(q.get("story").listen, undefined);
  },
  "升級：聽力之前（3a206c8）三種難度都有紀錄、看到一半，升級後全部不變，舊備份可以匯入": async () => {
    const git = f => execFileSync("git", ["show", "3a206c8:" + f], {cwd: root, encoding: "utf8", maxBuffer: 1e8}).replace(/\r\n/g, "\n"), scripts = compile(git("index.html"), "S, ACT, T, B, P, RV, backupData, readBackup, dueToday, dueAll, addDays, starOf, get D() { return D; }, get V() { return V; }, get X() { return X; }"), all = toeicAll().map(e => e.w), was = Array.from({length: 24}, (_, i) => JSON.parse(git(`stories/${String(i + 1).padStart(3, "0")}.json`)));
    const stars = Object.fromEntries(all.map((w, i) => [w, {s: i % 5 + 1, at: 1}])), o = open({"vocab.toeic": JSON.stringify({pick: "toeic", stars, done: [], words: {}, cur: null})}, "2026-01-10", {scripts, round: f => f.startsWith("stories/") ? was[+f.slice(8, 11) - 1] : null}); await settle(); await toeicRound(o, w => w !== all[0]); o.setDay("2026-01-11"); await home(o); await review(o); o.app.ACT.dayStart(); for (let i = 0; i < 3; i++) o.app.ACT.dayStep(1);
    o.ctx.location.hash = "#quiz"; o.app.ACT.mode("story"); await settle(); const LV = ["easy", "bank", "spell"], step = (x, l) => { if (l === "spell") o.app.ACT.storySpell(blank(x)); else o.app.ACT.storyPick(blank(x)); o.app.ACT.storyNext(); }; for (const l of LV) { o.app.ACT.storyList(); o.app.ACT.storyLevel(l); o.app.ACT.storyRestart("1"); was[0].parts.forEach(x => step(x, l)); } for (let n = 2; n <= 24; n++) { const l = LV[n % 3]; o.app.ACT.storyList(); o.app.ACT.storyLevel(l); o.app.ACT.storyOpen(String(n)); was[n - 1].parts.slice(0, n % 10).forEach(x => step(x, l)); }
    const text = JSON.stringify(o.app.backupData()), before = {...o.store}, y = JSON.parse(before["vocab.story"]); assert.deepEqual([y.done, y.bank, y.spell].map(x => x[1].best), [10, 10, 10]); assert.equal(Object.keys(y.cur).length, 23);
    const p = open(o.store, "2026-01-11", {hash: "#quiz", ...talkOpt}); await settle(); p.app.ACT.mode("story"); await settle(); assert.deepEqual(o.store, before, "開啟後資料完全沒變"); assert.deepEqual(all.map(p.app.starOf), all.map((_, i) => i % 5 + 1)); assert.match(p.quiz(), /最多答對：簡單 10 題、單字庫 10 題、拼字 10 題/); for (let n = 2; n <= 24; n++) { p.app.ACT.storyOpen(String(n)); assert.equal(p.app.P.story.i, n % 10); assert.equal(p.app.P.story.run.level ?? "easy", LV[n % 3]); p.app.ACT.talk("p" + n % 10); } p.app.ACT.storyList(); assert.deepEqual(o.store, before, "接著看和朗讀都不改資料");
    p.app.ACT.storyLevel("listen"); p.app.ACT.storyOpen("1"); for (const x of p.app.P.story.d.parts) { p.app.ACT.storyPick(blank(x)); p.app.ACT.storyNext(); } assert.deepEqual(p.get("story"), {...y, listen: p.get("story").listen, level: "listen"}); assert.equal(p.get("story").listen[1].best, 10); for (const k in before) if (k !== "vocab.story") assert.equal(p.store[k], before[k], k);
    const put = async (x, t) => { await x.app.readBackup(file(t)); assert.equal(x.app.B.bad, false, x.app.B.msg); x.app.ACT.backupApply(); assert.equal(x.app.B.bad, false); }, r = open({}, "2026-01-11"); await put(r, text); for (const k of ["toeic", "review", "miss", "story"]) assert.deepEqual(r.get(k), JSON.parse(before["vocab." + k] ?? JSON.stringify(r.get(k))), k); const s = open({}, "2026-01-11"); await put(s, JSON.stringify(p.app.backupData())); assert.deepEqual(s.get("story"), p.get("story"));
    p.ctx.location.hash = "#today"; await home(p); finish(p); assert.deepEqual([...p.app.X.done.map(d => [d.r, d.total])], [[1, 20], [2, 20]]); for (const [w, d] of Object.entries(JSON.parse(before["vocab.review"]))) assert.deepEqual(p.get("review")[w], d, "原本的複習不變");
  },
  "多益：背完前 200 字後接著評新單字，新的一輪選到新單字並排進複習；ice cream 拼字、查單字正常": async () => {
    const all = toeicAll().map(e => e.w), words = {}, review0 = {}, done = []; for (let r = 1; r <= 10; r++) { const on = open().app.addDays("2025-06-01", r * 10); done.push({r, on, end: on, right: 20, total: 20}); for (const w of all.slice(r * 20 - 20, r * 20)) { words[w] = {r, on, ok: true}; review0[w] = {s: 4, due: null, last: "2025-12-01"}; } }
    const p = open({...rated((w, i) => i < 200 ? 1 : 0, {done, words}), "vocab.review": JSON.stringify(review0)}); await settle(); assert.match(p.today(), /先繼續評多益單字/); assert.match(p.today(), new RegExp(`還有 ${all.length - 200} 個字沒評`));
    for (const w of [...all.slice(200, 219), "ice cream"]) p.app.ACT.rate("2|" + w); p.app.render(); const l = await toeicRound(p); assert.deepEqual(l, [...all.slice(200, 219), "ice cream"]); assert.equal(p.app.X.done.at(-1).r, 11); assert.ok(l.every(w => p.app.V[w].s === 0 && p.app.V[w].due === "2026-01-11"));
    const ok = p.app.sameSpell; assert.ok(ok("Ice  Cream", "ice cream")); assert.ok(!ok("ice", "ice cream"));
    const q = open({}, "2026-01-10", {hash: "#lookup"}); await q.app.lookup("ice cream"); assert.equal(q.app.S.word, "ice cream"); assert.match(q.els["#v-lookup"].innerHTML, /冰淇淋|冰激凌/);
  },
  "模擬 60 天：NGSL 和多益交替，全部答對": async () => { checkMix(await simulate(60, 0, 1, false, 0, true)); },
  "模擬 60 天：NGSL 和多益交替，答錯 20%": async () => { for (const seed of [1, 2, 3]) checkMix(await simulate(60, .2, seed, false, 0, true)); },
  "模擬 60 天：NGSL 和多益交替，每輪標記 8 個，答錯 20%": async () => { checkMix(await simulate(60, .2, 1, false, 8, true)); },
  "考試倒數：沒填不顯示，可以修改、留空和刪除，名稱裡的 HTML 只當文字": async () => {
    const p = open({}); await settle(); assert.ok(!/距離|還有 <span/.test(p.today())); assert.match(p.today(), /設定考試日期/); assert.match(p.today(), /id="dayGo" >開始/); assert.equal(p.get("exam"), null);
    setExam(p, "多益<b>", "2026-02-09"); assert.deepEqual(p.get("exam"), {name: "多益<b>", date: "2026-02-09"}); assert.match(p.today(), /距離多益&lt;b&gt;還有 <span class="tabular-nums">30<\/span> 天/);
    p.app.ACT.examEdit(); assert.match(p.today(), /value="多益&lt;b&gt;"/); p.app.ACT.examCancel(); setExam(p, "", "2026-01-11"); assert.match(p.today(), /距離考試還有 <span class="tabular-nums">1<\/span> 天/);
    setExam(p, "期中考", ""); assert.match(p.today(), /還沒填日期/); assert.ok(!p.today().includes("距離")); const q = open({...p.store}); await settle(); assert.match(q.today(), /期中考/);
    setExam(p, "", ""); assert.equal(p.get("exam"), null); assert.match(p.today(), /設定考試日期/); setExam(p, "多益", "2026-03-01"); p.app.ACT.examDrop(); assert.ok(!("vocab.exam" in p.store)); assert.match(p.today(), /設定考試日期/); assert.deepEqual(Object.keys(p.store), []);
    p.app.ACT.examEdit(); p.els["#examName"] = {value: "", focus() {}}; p.els["#examDate"] = {value: "", validity: {badInput: true}, focus() {}}; p.app.ACT.examSave(); assert.match(p.today(), /日期不完整/); assert.equal(p.get("exam"), null);
    for (const bad of ['"x"', '{"name":1,"date":"2026-01-01"}', '{"name":"a","date":"2026-02-30"}', "[]"]) { const r = open({"vocab.exam": bad, "vocab.days": '{"a":1}'}); await settle(); assert.match(r.today(), /設定考試日期/, bad); }
  },
  "考試倒數：跨日、跨年、閏年、考試當天和日期已過，不顯示負數": async () => {
    const p = open({"vocab.exam": '{"name":"多益","date":"2027-01-02"}'}, "2026-12-30"); await settle(); const at = async d => { p.setDay(d); p.tick(); await settle(); return p.today(); }, days = t => +t.match(/還有 <span class="tabular-nums">(-?\d+)<\/span> 天/)?.[1];
    assert.equal(days(p.today()), 3); assert.equal(days(await at("2026-12-31")), 2); assert.equal(days(await at("2027-01-01")), 1); p.clock.now = +new Date("2027-01-01T23:59:59"); p.tick(); assert.equal(days(p.today()), 1);
    p.clock.now = +new Date("2027-01-02T00:00:01"); p.tick(); assert.match(p.today(), /今天是多益/); assert.match(p.today(), /今天不用背新的單字/); assert.ok(!p.today().includes("距離")); assert.match(p.today(), /id="dayGo" >開始/, "還是可以開");
    for (const d of ["2027-01-03", "2028-05-01"]) { const t = await at(d); assert.match(t, /多益的日期已經過了/); assert.match(t, /2027 年 1 月 2 日/); assert.match(t, /改成下一次的日期，或刪除/); assert.ok(!/距離|-\d+ ?<\/span> 天|還有 <span/.test(t)); assert.match(t, /data-act="examDrop"/); }
    for (const [a, b, n] of [["2028-02-28", "2028-03-01", 2], ["2027-02-28", "2027-03-01", 1], ["2026-03-07", "2026-11-02", 240]]) { const q = open({"vocab.exam": JSON.stringify({name: "", date: b})}, a); await settle(); assert.equal(days(q.today()), n, a); }
  },
  "考試倒數：考前 7 天建議只複習，仍然可以開新的一輪；第 8 天還建議背新的": async () => {
    for (const [date, rest] of [["2026-01-18", false], ["2026-01-17", true], ["2026-01-11", true]]) {
      const p = open({...old([1], () => "2026-01-05"), "vocab.exam": JSON.stringify({name: "", date})}); await settle(); assert.equal(p.today().includes("建議只複習，不開新的一輪"), rest, date); assert.match(p.today(), /複習 20 字/); assert.equal(/再背新的一輪（20 個字）/.test(p.today()), !rest);
      await review(p); if (rest) assert.match(p.today(), /今天的份量已經完成/); p.app.ACT.dayStart(); assert.equal(p.app.D.cur.r, 2); p.app.ACT.dayPause(); assert.match(p.today(), /把背到一半的那輪背完/); assert.match(p.today(), /還能背 <b class="text-2xl tabular-nums">20<\/b> 個新的字/);
    }
  },
  "考試倒數：紀錄不到 7 天說明是預設值，滿 7 天用最近的速度": async () => {
    const at = async (rounds, day, on) => { const p = open({...old(rounds, on), "vocab.exam": '{"name":"","date":"2026-06-01"}'}, day); await settle(); return p; };
    let p = await at([1], "2026-01-07", () => "2026-01-02"); assert.equal(p.app.paceNow().guess, true); assert.match(p.today(), /紀錄還不到 7 天，這是用預設值估計的/); p = open({"vocab.exam": '{"name":"","date":"2026-06-01"}'}); await settle(); assert.match(p.today(), /紀錄還不到 7 天/);
    p = await at([1, 2, 3, 4], "2026-01-09", r => "2026-01-0" + r * 2); const q = p.app.paceNow(); assert.deepEqual([q.n, q.days, q.rounds, q.wrong, q.guess], [7, 4, 4, 0, undefined], "第 2～8 天，今天還沒背不算"); assert.match(p.today(), /依最近 7 天估計：背了 4 天、4 輪，新單字第一次作答答錯 0%/);
    p = await at([1, 2], "2026-06-01", r => "2026-01-0" + r); p.app.EX.edit = false; assert.deepEqual([p.app.paceNow().n, p.app.paceNow().rounds], [28, 0], "只看最近 28 天"); assert.equal(p.app.forecast(60, p.app.paceNow()).words, 0);
    const slow = (await at([1, 2], "2026-01-29", r => r === 1 ? "2026-01-01" : "2026-01-28")).app, fast = slow.forecast(100, {study: 1, round: 1, wrong: 0}).words, now = slow.forecast(100, slow.paceNow()).words; assert.ok(now > 0 && now < fast / 5, `${now} ${fast}`);
    const again = slow.forecast(100, slow.paceNow()); assert.deepEqual(JSON.parse(JSON.stringify(again)), JSON.parse(JSON.stringify(slow.forecast(100, slow.paceNow()))), "同樣的紀錄每次結果相同");
  },
  "考試倒數：背不完時先建議多益 1～3 顆星，再來 NGSL；背得完也會說": async () => {
    const see = async (store, date) => { const p = open({...store, "vocab.exam": JSON.stringify({name: "", date})}); await settle(); return p; };
    let p = await see(rated((w, i) => i < 300 ? i % 5 + 1 : 0), "2026-02-10"); assert.deepEqual({...p.app.freshWords()}, {cur: 0, ngsl: 1809, toeic: 180, unrated: toeicAll().length - 300}); assert.match(p.today(), /考前背不完：<\/b>還有 1989 個字沒背/); assert.match(p.today(), /建議先做<a class="underline text-brand" href="#toeic">多益單字快篩<\/a>，再背多益 1～3 顆星的 180 個字，再背 NGSL。/); assert.match(p.today(), new RegExp(`還有 ${toeicAll().length - 300} 個多益單字沒評分`));
    p = await see(rated((w, i) => 1), "2026-01-20"); assert.match(p.today(), new RegExp(`建議先背多益 1～3 顆星的 ${toeicAll().length} 個字，再背 NGSL。時間大約只夠背其中 \\d+ 個`)); p = await see(rated(() => 5), "2026-02-10"); assert.match(p.today(), /建議先背 NGSL/);
    p = await see({...old(Array.from({length: 90}, (_, i) => i + 1), () => "2025-01-01"), ...rated(() => 5)}, "2026-12-01"); assert.equal(p.app.freshWords().ngsl, 9); p.app.V; const f = p.app.forecast(300, {study: 1, round: 1, wrong: 0}); assert.equal(f.words, 9);
    assert.equal(fs.readdirSync(new URL("rounds", root)).reduce((n, _, i) => n + roundWords(i + 1).length, 0), 1809);
  },
  "考試倒數：多益還沒評分時先建議快篩，再建議背 NGSL；評完就不再建議，考前 7 天不建議": async () => {
    const see = async (store, date) => { const p = open({...store, "vocab.exam": JSON.stringify({name: "", date})}); await settle(); return p.today().match(/<section id="exam"[\s\S]*?<\/section>/)[0].replace(/<[^>]+>/g, ""); };
    let t = await see({}, "2026-02-10"); assert.match(t, new RegExp(`今天的建議：做多益單字快篩（還有 ${toeicAll().length} 個字沒評分），再背新的一輪（20 個字）`)); assert.match(t, /建議先做多益單字快篩，再背 NGSL。/); assert.ok(t.indexOf("快篩") < t.indexOf("NGSL"));
    t = await see({}, "2029-01-01"); assert.match(t, /建議先做多益單字快篩，再背 NGSL。/, "背得完也先建議快篩"); assert.doesNotMatch(t, /考前背不完/);
    t = await see(rated((w, i) => i < 20 ? 5 : 0), "2026-02-10"); assert.match(t, new RegExp(`今天的建議：做多益單字快篩（還有 ${toeicAll().length - 20} 個字沒評分）`));
    t = await see(rated(() => 5), "2026-02-10"); assert.doesNotMatch(t, /快篩/); assert.match(t, /建議先背 NGSL/); t = await see(rated(() => 1), "2026-02-10"); assert.doesNotMatch(t, /快篩/);
    t = await see({}, "2026-01-17"); assert.doesNotMatch(t, /建議先做/);
  },
  "單字庫：字表的字數、去掉重複、每個字都有詞性和中文，有單字卡的都找得到": async () => {
    const read = f => JSON.parse(fs.readFileSync(new URL(`lists/${f}.json`, root), "utf8")), rows = read("words"), ceec = read("ceec"), all = new Set(rows.map(r => r[0])), lists = [...Object.values(ceec), read("ngsl"), read("tsl")];
    assert.equal(rows.length, 6685); assert.equal(all.size, rows.length); assert.deepEqual(lists.map(l => l.length), [1024, 1034, 1014, 1022, 1007, 1024, 2809, 1250]); assert.deepEqual(new Set(lists.flat()), all); for (const l of lists) assert.equal(new Set(l).size, l.length);
    const {p} = await bank(); for (const [w, pos, us, , zh, card] of rows) { assert.ok(pos && /^\/.+\/$/.test(us) && /[\u4e00-\u9fff]/.test(zh), w); assert.ok(p.app.isEntry(p.app.listEntry(w), w), w); if (card) assert.ok(JSON.parse(fs.readFileSync(new URL(card + ".json", root), "utf8")).words.some(e => e.w === w), w); }
    assert.ok(fs.statSync(new URL("lists/words.json", root)).size < 600000, "清單檔要小");
  },
  "單字庫：選字表、字母、標記和隨機抽字，選擇會記住；只載入清單檔": async () => {
    const {p, asked} = await bank(), {BK, ACT} = p.app, ceec = JSON.parse(fs.readFileSync(new URL("lists/ceec.json", root), "utf8")), ngsl = JSON.parse(fs.readFileSync(new URL("lists/ngsl.json", root), "utf8")), a = w => w[0].toLowerCase();
    assert.ok(!asked.some(f => f.startsWith("dict/")), "看清單不下載字典"); assert.deepEqual([...BK.list].sort(), ceec[1].filter(w => a(w) === "a").sort());
    ACT.bankOn("ngsl"); ACT.bankAbc(""); assert.deepEqual([...BK.list].sort(), [...new Set([...ceec[1], ...ngsl])].sort(), "兩張字表都有的字只算一次"); ACT.bankAbc("c"); assert.ok(BK.list.length && BK.list.every(w => a(w) === "c"));
    const range = new Set(BK.list); for (const n of [20, 50]) { ACT.bankDraw(String(n)); assert.equal(BK.list.length, n); assert.equal(new Set(BK.list).size, n); assert.ok(BK.list.every(w => range.has(w))); } const first = [...BK.list].join(); ACT.bankDraw("50"); assert.notEqual([...BK.list].join(), first, "再抽一次會換字");
    ACT.bankAll(); const [x, y] = BK.list; ACT.bankNo(x); ACT.bankYes(y); assert.equal(BK.list[0], x, "標記後清單不會移動"); ACT.bankMark("no"); assert.deepEqual([...BK.list], [x]); ACT.bankDraw("20"); assert.deepEqual([...BK.list], [x], "不夠 20 個就全部"); ACT.bankMark("yes"); assert.deepEqual([...BK.list], [y]); ACT.bankMark("none"); assert.ok(!BK.list.includes(x) && BK.list.length === range.size - 2); ACT.bankMark("no"); ACT.bankOn("ngsl"); ACT.bankOn("1"); assert.equal(BK.list.length, 0); assert.match(p.els["#bankList"].innerHTML, /請先選字表/); ACT.bankNos(); assert.deepEqual([...BK.list], [x]);
    ACT.bankShow("en"); const q = open({...p.store}, "2026-01-10", {hash: "#words"}); assert.equal(q.app.BK.show, "en"); assert.equal(q.app.BK.on.length, 8); assert.equal(q.app.BK.to, "z"); for (const bad of ['{"on":["9"]}', '{"on":["1"],"from":"z","to":"a","show":"en"}', "3", "{"]) assert.equal(open({"vocab.bank": bad}).app.BK.show, "both");
  },
  "單字庫：搜尋英文、中文和其他寫法，跨所有字表，HTML 只當文字": async () => {
    const {p} = await bank(), {BK, bankType, bankFind} = p.app; bankType("Abandon"); assert.equal(BK.list[0], "abandon"); assert.match(p.app.rowOf("abandon"), /高中 \d 級/); assert.ok(bankFind("放棄").includes("abandon")); assert.ok(bankFind("resume").length); for (const r of BK.rows.filter(r => r[6])) for (const a of r[6].split(" / ")) assert.ok(bankFind(a).includes(r[0]), a);
    bankType("<img src=x>"); assert.equal(BK.list.length, 0); assert.match(p.els["#bankList"].innerHTML, /找不到這個字/); p.app.render(); assert.ok(!p.els["#v-words"].innerHTML.includes("<img")); bankType(""); assert.ok(BK.list.length > 20);
  },
  "單字庫：只看英文、只看中文，點一下顯示另一邊；發音跟著顯示；有單字卡的標出來": async () => {
    const {p} = await bank(), {BK, ACT, rowOf} = p.app, w = "ability", row = BK.by.get(w); assert.ok(rowOf(w).includes(row[4]) && rowOf(w).includes(`data-say="${w}"`));
    ACT.bankShow("en"); assert.ok(!rowOf(w).includes(row[4]) && rowOf(w).includes(`data-say="${w}"`)); ACT.bankFlip(w); assert.ok(rowOf(w).includes(row[4])); ACT.bankFlip(w); assert.ok(!rowOf(w).includes(row[4]));
    ACT.bankShow("zh"); const html = rowOf(w); assert.ok(html.includes(row[4]) && !html.includes("data-say") && !html.replace(/data-(v|w)="[^"]*"/g, "").includes(w), "還沒點之前看不到也聽不到答案"); ACT.bankFlip(w); assert.ok(rowOf(w).includes(`data-say="${w}"`));
    const card = BK.rows.find(r => r[5]), none = BK.rows.find(r => !r[5]); assert.match(rowOf(card[0]), /單字卡<\/button>/); assert.doesNotMatch(rowOf(none[0]), /單字卡/);
    for (const kind of ["rounds/", "toeic/"]) { const r = BK.rows.find(r => r[5]?.startsWith(kind)); await ACT.bankCard(r[0]); assert.ok(p.els["#bankCard"].innerHTML.includes("常見搭配詞"), r[0]); assert.equal(p.els["#bankMain"].hidden, true); ACT.bankBack(); assert.equal(p.els["#bankMain"].hidden, false); }
  },
  "單字庫：單字卡離線載入失敗可以再試；清單載入失敗也可以再試": async () => {
    let off = false; const {p} = await bank({}, {offline: () => off}); off = true; const w = p.app.BK.rows.find(r => r[5] === "rounds/050")[0]; await p.app.ACT.bankCard(w); assert.match(p.els["#bankCard"].innerHTML, /沒有載入成功/); off = false; await p.app.ACT.bankCard(w); assert.match(p.els["#bankCard"].innerHTML, /常見搭配詞/);
    let no = true; const q = open({}, "2026-01-10", {hash: "#words", offline: f => no && f.startsWith("lists/")}); await until(() => q.app.BK.bad); assert.match(q.els["#v-words"].innerHTML, /單字庫沒有載入成功/); no = false; q.app.ACT.bankReload(); await until(() => q.app.BK.rows); assert.equal(q.app.BK.rows.length, 6685); assert.equal([...q.app.BK.tags.values()].reduce((n, s) => n + s.size, 0), 10184);
  },
  "單字庫：標記不改變複習、評分和每日一輪；不會的加進單字本，改掉後移出，原本收藏的不動": async () => {
    const start = {...old([1, 2], () => "2026-01-05"), ...rated((w, i) => i % 5 + 1), "vocab.book": '{"abandon":{"status":"known","at":5}}', "vocab.score": '{"right":3,"total":5}', "vocab.miss": '{"zebra":{"n":1,"on":"2026-01-05","ok":[]}}'}, {p} = await bank(start), {ACT, BK} = p.app, same = ["daily", "review", "toeic", "score", "miss", "game", "story", "days"].map(k => "vocab." + k), before = same.map(k => p.store[k]);
    const r1 = roundWords(1)[0].w, plain = BK.rows.find(r => !r[5])[0]; assert.ok(BK.by.has(r1)); assert.ok(BK.by.has("abandon"));
    for (const w of [r1, plain, "abandon"]) ACT.bankNo(w); await settle(); await settle(); assert.deepEqual(Object.values(p.get("marks")).map(m => m.k), [0, 0, 0]); assert.equal(p.get("book")[r1].status, "new"); assert.equal(p.get("book")[plain].status, "new"); assert.deepEqual(p.get("book").abandon, {status: "known", at: 5}, "原本就收藏的不動");
    ACT.bankYes(r1); assert.ok(!(r1 in p.get("book"))); assert.equal(p.get("marks")[r1].k, 1); p.wait(1000); ACT.bankNo("abandon"); assert.ok(!("abandon" in p.get("marks")), "再按一次取消"); assert.deepEqual(p.get("book").abandon, {status: "known", at: 5});
    p.app.S.book[plain].status = "review"; ACT.bankYes(plain); assert.equal(p.app.S.book[plain]?.status, "review", "整理過的不移出"); assert.ok(plain in p.get("book")); for (const w of BK.rows.slice(100, 160).map(r => r[0])) { ACT.bankNo(w); ACT.bankYes(w); } assert.deepEqual(same.map(k => p.store[k]), before);
    p.app.setMark("沒有這個字", 0); assert.ok(!("沒有這個字" in p.get("marks")));
  },
  "單字庫：同一個字在不同字表裡標記共用，換分頁也同步": async () => {
    const {p} = await bank(), {BK, ACT} = p.app, w = BK.rows.find(([w]) => BK.tags.get(w).has("1") && BK.tags.get(w).has("ngsl") && w.length > 3)[0]; ACT.bankNo(w); ACT.bankMark("no"); for (const k of ["1", "ngsl"]) { BK.on = [k]; ACT.bankAbc(w[0].toLowerCase()); assert.deepEqual([...BK.list], [w], k); }
    assert.equal(Object.keys(p.get("marks")).length, 1); p.store["vocab.marks"] = JSON.stringify({[w]: {k: 1, at: 9}}); p.on.storage.forEach(f => f({key: "vocab.marks"})); assert.match(p.app.rowOf(w), /data-act="bankYes"[^>]*aria-pressed="true"/);
  },
  "單字庫：加進單字本的字，有單字卡的補上例句，沒有的翻到背面才查字典": async () => {
    const {p, asked} = await bank(), {BK, ACT} = p.app, card = BK.rows.find(r => r[5] === "rounds/040")[0], none = "ability"; assert.ok(!BK.by.get(none)[5]); ACT.bankNo(card); ACT.bankNo(none); await until(() => p.get("book")[card].entry.ex.length > 0); assert.equal(p.get("book")[none].entry.src, "list"); assert.ok(!asked.some(f => f.startsWith("dict/a")));
    const zh = BK.by.get(none)[4]; assert.equal(await p.app.fillEntry(none), true); const e = p.get("book")[none].entry; assert.notEqual(e.src, "list"); assert.equal(e.zh, zh); assert.ok(p.app.isEntry(e, none)); assert.ok(asked.some(f => f.startsWith("dict/a")));
    const r = await (async () => { ACT.bankNo("absent"); return p.app.getEntry("absent"); })(); assert.notEqual(r.entry.src, "list", "查單字時用完整的內容");
  },
  "單字庫：標記可以匯出匯入，合併時保留最近標記的；舊備份、有問題的備份、舊版網頁": async () => {
    const put = async (p, t) => { await p.app.readBackup(file(t)); assert.equal(p.app.B.bad, false, p.app.B.msg); p.app.ACT.backupApply(); assert.equal(p.app.B.bad, false); }, {p: a} = await bank(sample()); a.app.ACT.bankNo("ability"); a.app.ACT.bankYes("able"); await settle(); const text = JSON.stringify(a.app.backupData()), b = open({}); await put(b, text); assert.deepEqual(b.get("marks"), a.get("marks")); assert.deepEqual(b.get("book"), a.get("book")); assert.equal(b.app.L.able.k, 1); const before = {...b.store}; await put(b, text); assert.deepEqual(b.store, before, "重複匯入不變");
    const at = a.get("marks").able.at, c = open({"vocab.marks": JSON.stringify({able: {k: 0, at: at + 5}, ability: {k: 1, at: 1}, about: {k: 1, at: 2}})}); await put(c, text); assert.deepEqual(c.get("marks"), {able: {k: 0, at: at + 5}, ability: a.get("marks").ability, about: {k: 1, at: 2}});
    const was = JSON.parse(text); delete was.data.marks; const d = open({"vocab.marks": '{"able":{"k":1,"at":3}}'}); await put(d, JSON.stringify(was)); assert.deepEqual(d.get("marks"), {able: {k: 1, at: 3}}, "舊備份不會清掉標記"); const e = open({}); await put(e, JSON.stringify(was)); assert.ok(!("vocab.marks" in e.store)); assert.ok(!("marks" in open({}).app.backupData().data));
    for (const m of [[], {able: {k: 2, at: 1}}, {able: {k: 1}}, {able: 1}, {"": {k: 1, at: 1}}]) { const j = JSON.parse(text); j.data.marks = m; await b.app.readBackup(file(JSON.stringify(j))); assert.equal(b.app.B.bad, true); assert.deepEqual(b.store, before); }
    const o = open({}, "2026-01-10", {scripts: compile(liveOf("165b9d2"), "ACT, B, readBackup")}); await o.app.readBackup(file(text)); assert.equal(o.app.B.bad, false, "舊版網頁也能匯入新的備份"); o.app.ACT.backupApply(); assert.deepEqual(o.get("book"), a.get("book"));
  },
  "考試倒數：估計和實際模擬 60 天相同，每天不超過 30 字，積壓也相近": async () => {
    for (const [wrong, seeds, near] of [[0, [1], 0], [.2, [1, 2, 3], .12]]) {
      const f = open().app.forecast(67, {study: 1, round: 1, wrong}), real = await Promise.all(seeds.map(s => simulate(60, wrong, s))), sum = real.map(r => r.filter(x => x.r).length), avg = sum.reduce((a, b) => a + b) / sum.length;
      assert.ok(Math.abs(f.rounds - avg) <= avg * near, `估計 ${f.rounds} 輪，實際 ${sum}`); assert.equal(f.words, f.rounds * 20); if (!wrong) assert.deepEqual([...f.rest].slice(0, 60), real[0].map(x => x.left)); assert.ok(Math.max(...f.rest) <= 80);
    }
  },
  "考試倒數：備份匯出再匯入，這裡已經有設定就保留；舊備份、有問題的備份、舊版網頁": async () => {
    const a = open({...sample(), "vocab.exam": '{"name":"多益","date":"2026-03-15"}', "vocab.days": '["2026-01-01","2026-01-02"]'}), text = JSON.stringify(a.app.backupData()), b = open({}), put = async (p, t) => { await p.app.readBackup(file(t)); assert.equal(p.app.B.bad, false, p.app.B.msg); p.app.ACT.backupApply(); assert.equal(p.app.B.bad, false); };
    await put(b, text); assert.deepEqual(b.get("exam"), a.get("exam")); assert.deepEqual(b.get("days"), a.get("days")); assert.deepEqual({...b.app.E}, a.get("exam")); const before = {...b.store}; await put(b, text); assert.deepEqual(b.store, before);
    const c = open({"vocab.exam": '{"name":"期中","date":"2026-02-01"}', "vocab.days": '["2026-01-05"]'}); await put(c, text); assert.equal(c.get("exam").name, "期中"); assert.deepEqual(c.get("days"), ["2026-01-01", "2026-01-02", "2026-01-05"]);
    const was = JSON.parse(text); delete was.data.exam; delete was.data.days; const d = open({"vocab.exam": '{"name":"期中","date":""}'}); await put(d, JSON.stringify(was)); assert.deepEqual(d.get("exam"), {name: "期中", date: ""}); const e = open({}); await put(e, JSON.stringify(was)); assert.ok(!("vocab.exam" in e.store) && !("vocab.days" in e.store));
    for (const f of [j => { j.data.exam = {name: "x", date: "2026-02-30"}; }, j => { j.data.exam = {date: "2026-02-01"}; }, j => { j.data.exam = []; }, j => { j.data.days = ["x"]; }]) { const j = JSON.parse(text); f(j); await b.app.readBackup(file(JSON.stringify(j))); assert.equal(b.app.B.bad, true); assert.deepEqual(b.store, before); }
    const o = open({}, "2026-01-10", {scripts: compile(liveOf("af158bb"), "ACT, B, readBackup")}); await o.app.readBackup(file(text)); assert.equal(o.app.B.bad, false, "舊版網頁也能匯入新的備份"); o.app.ACT.backupApply(); assert.deepEqual(o.get("daily"), a.get("daily"));
  },
  "5 分鐘模式：先出到期的複習字，再出常錯字；複習照原本的規則，常錯字只影響常錯字": async () => {
    const store = {...old([1], () => "2026-01-05"), "vocab.miss": JSON.stringify({briefcase: {n: 3, on: "2026-01-05", ok: []}, zebra: {n: 1, on: "2026-01-05", ok: []}, [roundWords(1)[0].w]: {n: 1, on: "2026-01-05", ok: []}})}, p = open(store), o = open({...store}); await settle(); await settle(); assert.match(p.today(), /先複習到期的 20 個字，有剩的時間再練常錯字/);
    await five(p); const seen = []; for (let i = 0; i < 20; i++) { const q = p.app.T.q; assert.equal(q.five, "review"); seen.push(q.e.w); assert.equal(q.z, q.e.quiz2); p.app.ACT.dayPick(i ? q.a : q.opts.find(x => x !== q.a)); assert.match(p.today(), i ? /答對了，3 天後再複習/ : /答錯了，明天再複習一次/); p.app.ACT.dayNext(); await settle(); await settle(); }
    let k = 0; await review(o, () => k++ > 0); assert.deepEqual(p.get("review"), o.get("review"), "和今日待複習完全相同"); assert.deepEqual(p.get("days"), ["2026-01-10"]); const v = p.store["vocab.review"];
    const left = []; while (p.app.F.state !== "end") { await settle(); const q = p.app.T.q; if (!q) continue; assert.equal(q.five, "miss"); left.push(q.e.w); if (q.spell) { assert.match(p.today(), /id="spellForm"/); p.app.ACT.setPick(q.e.w); } else p.app.ACT.dayPick(q.opts.find(x => x !== q.a)); p.app.ACT.dayNext(); await settle(); await settle(); }
    assert.deepEqual(left, ["briefcase", "zebra"], "複習過的字不重複出"); assert.equal(p.store["vocab.review"], v, "常錯字不影響複習"); assert.equal(p.get("miss").briefcase.n, 4); assert.deepEqual(p.get("miss").zebra.ok, ["2026-01-10"]); assert.equal(p.get("score"), null); assert.equal(p.get("toeic"), null);
    assert.match(p.today(), /答對 20 題，共 22 題/); assert.match(p.today(), /複習 20 個字，常錯字 2 個/); assert.match(p.today(), /都練完了，所以提早結束/); p.app.ACT.fiveQuit(); assert.match(p.today(), /今日待複習/);
  },
  "5 分鐘模式：時間到就在這一題後結束，切換頁面照樣計時，中途離開都保留": async () => {
    const p = open(old([1, 2], () => "2026-01-05")); await settle(); await five(p); const one = async () => { p.app.ACT.dayPick(p.app.T.q.a); p.app.ACT.dayNext(); await settle(); await settle(); }; for (let i = 0; i < 3; i++) await one();
    p.wait(5 * 60000 - 1000); p.app.fiveTick(); assert.match(p.els["#fiveLeft"].innerHTML, /0:01/); p.wait(1500); p.app.fiveTick(); assert.match(p.els["#fiveLeft"].innerHTML, /時間到，答完這一題就結束/); assert.equal(p.app.F.state, "ask"); assert.ok(p.app.T.q);
    p.app.ACT.dayPick(p.app.T.q.a); assert.match(p.today(), /看結果/); p.app.ACT.dayNext(); assert.equal(p.app.F.state, "end"); assert.match(p.today(), /時間到，答對 4 題，共 4 題/); assert.match(p.today(), /今天還有 26 個到期的字/); assert.equal(p.app.reviewed(), 4);
    await five(p); await one(); await one(); const keep = {...p.store}, q = open({...p.store}); await settle(); assert.deepEqual(q.store, keep, "關掉重開"); assert.equal(q.app.reviewed(), 6); assert.match(q.today(), /今天已複習 6 字/); p.app.ACT.fiveQuit(); assert.match(p.today(), /答對 2 題，共 2 題/); p.app.ACT.fiveQuit(); assert.equal(p.app.F.on, false); assert.deepEqual(p.store, keep);
    await five(p); p.app.ACT.fiveQuit(); assert.match(p.today(), /今日待複習/, "一題都沒答就直接回今日"); await five(p); p.app.ACT.dayPick(p.app.T.q.a); p.app.ACT.dayPick(p.app.T.q.opts[0]); assert.equal(p.app.reviewed(), 7, "同一題只算一次");
    const m = open(old([1, 2, 3], () => "2026-01-05")); await settle(); await five(m); for (let i = 0; m.app.F.state !== "end" && i < 40; i++) { m.app.ACT.dayPick(m.app.T.q.a); m.app.ACT.dayNext(); await settle(); await settle(); } assert.equal(m.app.reviewed(), 30, "一樣受每天 30 字的上限"); assert.equal(m.app.dueAll().length, 30);
  },
  "5 分鐘模式：沒有字、出不了題、載入失敗都用中文說明，跨日照常": async () => {
    const p = open({}); await settle(); assert.match(p.today(), /現在沒有字可以練：沒有到期的單字，也沒有常錯字/); assert.ok(!p.today().includes('data-act="fiveStart"')); await p.app.ACT.fiveStart(); assert.equal(p.app.F.state, "end"); assert.match(p.today(), /沒有可以練的字/);
    const q = open({"vocab.miss": '{"zzzqq":{"n":1,"on":"2026-01-01","ok":[]}}'}); await settle(); await q.app.ACT.fiveStart(); assert.match(q.today(), /沒有題目或中文解釋，不能出題/);
    const opt = {offline: f => f.startsWith("rounds/")}, r = open(old([1], () => "2026-01-05"), "2026-01-10", opt); await settle(); await r.app.ACT.fiveStart(); assert.match(r.today(), /沒有載入成功，請確認網路後再試一次/); assert.match(r.today(), /再練 5 分鐘/); opt.offline = null; await r.app.ACT.fiveStart(); assert.equal(r.app.F.state, "ask");
    const n = open(old([1], () => "2026-01-05"), "2026-12-31"); n.clock.now = +new Date("2026-12-31T23:58:00"); await settle(); await five(n); n.app.ACT.dayPick(n.app.T.q.a); n.app.ACT.dayNext(); await settle(); n.wait(3 * 60000); const w = n.app.T.q.e.w; n.app.ACT.dayPick(n.app.T.q.a); assert.deepEqual([n.get("review")[w].last, n.get("review")[w].due], ["2027-01-01", "2027-01-04"]); assert.deepEqual(n.get("days"), ["2026-12-31", "2027-01-01"]);
  },
  "這週背了幾天：週一到週日，中斷不歸零，舊紀錄也算": async () => {
    const at = async (days, day, more = {}) => { const p = open({"vocab.days": JSON.stringify(days), ...more}, day); await settle(); return p; }; // 2026-01-05 是週一
    assert.equal((await at(["2026-01-04", "2026-01-05", "2026-01-07"], "2026-01-11")).app.weekDays(), 2); assert.equal((await at(["2026-01-05"], "2026-01-12")).app.weekDays(), 0); assert.equal((await at(["2026-12-28", "2027-01-01"], "2027-01-03")).app.weekDays(), 2, "跨年"); assert.equal((await at([], "2026-01-10", old([1, 2], r => "2026-01-0" + (r + 4)))).app.weekDays(), 2);
    const p = open({}, "2026-01-07"); await settle(); assert.match(p.today(), /這週背了 <b class="tabular-nums">0<\/b> 天/); p.app.ACT.dayStart(); assert.equal(p.get("days"), null, "只看單字卡不算"); finish(p); assert.deepEqual(p.get("days"), ["2026-01-07"]); p.setDay("2026-01-10"); await home(p); await review(p); assert.deepEqual(p.get("days"), ["2026-01-07", "2026-01-10"]); assert.match(p.today(), /這週背了 <b class="tabular-nums">2<\/b> 天/); assert.ok(!/連續/.test(p.today()));
  },
  "故事答錯：四種難度都讓背過的字回到第一階段，隔天複習；沒背過的只進常錯字；答對不變": async () => {
    for (const level of ["easy", "bank", "spell", "listen"]) {
      const words = storyAll()[0].parts.map(x => x.w), [far, end, due, same, never] = words, p = await story(toeicPast(words.slice(0, 4).concat(words[5]), {[far]: {s: 2, due: "2026-01-15", last: "2026-01-08"}, [end]: {s: 4, due: null, last: "2026-01-02"}, [due]: {s: 1, due: "2026-01-09", last: "2026-01-06"}, [same]: {s: 1, due: "2026-01-13", last: "2026-01-10"}, [words[5]]: {s: 3, due: "2026-01-20", last: "2026-01-06"}}), talkOpt); p.app.ACT.storyList(); p.app.ACT.storyLevel(level); p.app.ACT.storyRestart("1");
      const before = p.get("review"), done = p.app.reviewed(); playWrong(p, level, 5); const v = p.get("review"), slip = "2026-01-10";
      assert.deepEqual(v[far], {s: 0, due: "2026-01-11", last: "2026-01-08", slip}, level); assert.deepEqual(v[end], {s: 0, due: "2026-01-11", last: "2026-01-02", slip}); assert.deepEqual(v[due], {s: 0, due: "2026-01-09", last: "2026-01-06", slip}, "今天到期的還是今天"); assert.ok(p.app.dueToday().includes(due)); assert.deepEqual(v[same], {s: 0, due: "2026-01-11", last: "2026-01-10", slip});
      assert.ok(!(never in v)); assert.equal(p.get("miss")[never].n, 1); assert.deepEqual(v[words[5]], before[words[5]], "答對不會延後"); assert.equal(p.app.reviewed(), done, "不佔今天的 30 字"); assert.equal(p.get("days"), null);
      const next = p.quiz().match(/id="slipNext">明天要複習：<b[^>]*>([^<]+)/)[1].split("、"); assert.deepEqual(next.sort(), [far, end, same].sort()); assert.match(p.quiz(), new RegExp(`今天就到期，請先複習：<b[^>]*>${due}<`));
      p.setDay("2026-01-11"); const q = open({...p.store}, "2026-01-11"); await settle(); assert.deepEqual([...q.app.dueToday()].sort(), [far, end, due, same].sort());
    }
  },
  "故事答錯：同一個字一天最多影響一次，隔天可以再影響；沒有背過的字時結局有說明": async () => {
    const words = storyAll()[0].parts.map(x => x.w), w = words[0], p = await story(toeicPast([w], {[w]: {s: 1, due: "2026-01-10", last: "2026-01-07"}})); playWrong(p, "easy", 1); assert.deepEqual(p.get("review")[w], {s: 0, due: "2026-01-10", last: "2026-01-07", slip: "2026-01-10"});
    p.ctx.location.hash = "#today"; await home(p); await review(p); const v = p.get("review")[w]; assert.deepEqual(v, {s: 1, due: "2026-01-13", last: "2026-01-10", slip: "2026-01-10"}); p.ctx.location.hash = "#quiz"; p.app.ACT.storyRestart("1"); playWrong(p, "easy", 1); assert.deepEqual(p.get("review")[w], v, "今天已經影響過"); assert.equal(p.get("miss")[w].n, 2, "常錯字照原本的規則累計"); assert.ok(!p.quiz().includes("slipNext"));
    p.setDay("2026-01-11"); p.app.ACT.storyRestart("1"); playWrong(p, "easy", 1); assert.deepEqual(p.get("review")[w], {s: 0, due: "2026-01-12", last: "2026-01-10", slip: "2026-01-11"}); p.setDay("2026-01-12"); p.ctx.location.hash = "#today"; await home(p); await review(p); assert.deepEqual(p.get("review")[w], {s: 1, due: "2026-01-15", last: "2026-01-12"}, "隔天複習後不留記號");
    const n = await story({}); playWrong(n, "easy", 2); assert.equal(n.get("review"), null); assert.match(n.quiz(), /都沒有排進明天的複習/); const c = await story({"vocab.toeic": JSON.stringify({pick: "toeic", stars: {}, done: [], words: {[w]: {r: 1, on: "2026-01-10", ok: true}}, cur: {r: 1, on: "2026-01-10", phase: "quiz", card: 19, queue: [words[1]], right: 1, list: [w, words[1]]}})}); playWrong(c, "easy", 2); assert.equal(c.get("review"), null, "背到一半的那輪還不算背過");
    const y = await story(toeicPast([w], {[w]: {s: 2, due: "2027-01-05", last: "2026-12-29"}})); y.setDay("2026-12-31"); playWrong(y, "easy", 1); assert.equal(y.get("review")[w].due, "2027-01-01", "跨年"); const b = open({}, "2026-12-31"), text = JSON.stringify(y.app.backupData()); await b.app.readBackup(file(text)); b.app.ACT.backupApply(); assert.deepEqual(b.get("review"), y.get("review"));
    const o = open(toeicPast([w], {[w]: {s: 2, due: "2027-01-05", last: "2026-12-29"}}), "2026-12-31"); await o.app.readBackup(file(text)); o.app.ACT.backupApply(); assert.equal(o.get("review")[w].s, 0, "合併時保留答錯過的那份");
  },
  "模擬 60 天：每天看故事答錯 3 個背過的字，答錯 20%，積壓不會一直增加": async () => {
    for (const seed of [1, 2, 3]) checkSim(await simulate(60, .2, seed, false, 0, false, (p, random) => { const l = Object.keys(p.app.V); for (let i = 0; i < 3 && l.length; i++) p.app.storySlip(l[random() * l.length | 0]); }), "種子 " + seed);
  },
  "升級：考試倒數之前（af158bb）背完、背到一半、四種難度都有紀錄，升級後進度、成績和評分完全不變，舊備份可以匯入": async () => {
    const all = toeicAll().map(e => e.w), scripts = compile(liveOf("af158bb"), "S, ACT, T, B, P, RV, backupData, readBackup, dueToday, dueAll, addDays, starOf, get D() { return D; }, get V() { return V; }, get X() { return X; }"), o = open({"vocab.toeic": JSON.stringify({pick: "toeic", stars: Object.fromEntries(all.map((w, i) => [w, {s: i % 5 + 1, at: 1}])), done: [], words: {}, cur: null})}, "2026-01-10", {scripts, ...talkOpt}); await settle();
    await toeicRound(o, w => w !== all[0]); o.setDay("2026-01-11"); await home(o); await review(o); o.app.ACT.dayStart(); for (let i = 0; i < 3; i++) o.app.ACT.dayStep(1); o.ctx.location.hash = "#quiz"; o.app.ACT.mode("story"); await settle();
    const list = storyAll(); for (const [n, l] of ["easy", "bank", "spell", "listen"].entries()) { o.app.ACT.storyList(); o.app.ACT.storyLevel(l); for (const [id, k] of [["1", 10], [String(n + 2), 4]]) { o.app.ACT.storyRestart(id); for (const x of list[id - 1].parts.slice(0, k)) { if (l === "spell") o.app.ACT.storySpell(blank(x)); else o.app.ACT.storyPick(blank(x)); o.app.ACT.storyNext(); } } }
    const before = {...o.store}, text = JSON.stringify(o.app.backupData()), y = JSON.parse(before["vocab.story"]); assert.deepEqual([y.done, y.bank, y.spell, y.listen].map(x => x[1].best), [10, 10, 10, 10]); assert.equal(Object.keys(y.cur).length, 4);
    const p = open(o.store, "2026-01-11", {...talkOpt}); await settle(); for (const v of ["quiz", "toeic", "wordbook", "backup", "today"]) { p.ctx.location.hash = "#" + v; p.on.hashchange.forEach(f => f()); await settle(); } assert.deepEqual(o.store, before, "開啟和換頁後資料完全沒變"); assert.deepEqual(all.map(p.app.starOf), all.map((_, i) => i % 5 + 1)); assert.match(p.today(), /第 4 張單字卡/); assert.match(p.today(), /這週背了 <b class="tabular-nums">2<\/b> 天/, "舊紀錄也算");
    setExam(p, "多益", "2026-06-01"); for (const k in before) assert.equal(p.store[k], before[k], k); p.app.ACT.dayStart(); finish(p); assert.deepEqual([...p.app.X.done.map(d => [d.r, d.total])], [[1, 20], [2, 20]]); for (const [w, d] of Object.entries(JSON.parse(before["vocab.review"]))) assert.deepEqual(p.get("review")[w], d, "原本的複習不變");
    const r = open({}, "2026-01-11"); await r.app.readBackup(file(text)); assert.equal(r.app.B.bad, false, r.app.B.msg); r.app.ACT.backupApply(); for (const k of ["toeic", "review", "miss", "story"]) assert.deepEqual(r.get(k), JSON.parse(before["vocab." + k] ?? "{}"), k);
  },
  ...Object.fromEntries([["0b67537", 400, "單字庫版"], ["dbd4eb7", 600, "模擬題版"]].map(([rev, size, name]) => [`升級：多益 ${size} 字的${name}（${rev}）評完、標過會和不會、背到一半，升級後全部不變，備份互通`, async () => {
    const names = "S, ACT, T, B, BK, L, RV, rowOf, backupData, readBackup, dueToday, dueAll, addDays, starOf, pickToeic, get D() { return D; }, get V() { return V; }, get X() { return X; }", scripts = compile(liveOf(rev), names), all = toeicAll().map(e => e.w), had = all.slice(0, size), fresh = all.slice(size), [no, yes, both] = [fresh[0], fresh.at(-1), had[7]], mock = {"vocab.mock": JSON.stringify({cur: {f2: {at: 1, qs: Array.from({length: 46}, (_, i) => "2." + (i + 1)), picks: {"2.1": 0, "2.3": 2}, i: 3}}, done: {f1: {n: 2, best: 41, at: 1, picks: {"1.1": 1, "1.2": 0}}}, q: {"1.1": {k: 0, at: 1}, "1.2": {k: 1, at: 1}}})};
    const put = async (p, t) => { await p.app.readBackup(file(t)); assert.equal(p.app.B.bad, false, p.app.B.msg); p.app.ACT.backupApply(); assert.equal(p.app.B.bad, false, p.app.B.msg); };
    for (const stage of ["單字卡", "克漏字"]) {
      // 舊版：全部評完、背完一輪（錯一題）、複習一次、開第 2 輪，再到單字庫標記新舊單字
      const o = open({...rated((w, i) => i < size ? i % 5 + 1 : 0), ...(size === 600 ? mock : {}), "vocab.score": '{"right":3,"total":5}', "vocab.exam": '{"name":"多益","date":"2026-03-15"}'}, "2026-01-10", {scripts}); await settle(); await toeicRound(o, w => w !== had[0]); o.setDay("2026-01-11"); await home(o); await review(o); o.app.ACT.dayStart(); const list = [...o.app.X.cur.list];
      if (stage === "單字卡") for (let i = 0; i < 3; i++) o.app.ACT.dayStep(1); else { while (o.app.X.cur.phase === "cards") o.app.ACT.dayStep(1); for (let i = 0; i < 5; i++) { o.app.ACT.dayPick(o.app.T.q.a); o.app.ACT.dayNext(); } }
      const m = open(o.store, "2026-01-11", {scripts, hash: "#words"}); await until(() => m.app.BK.rows); await settle(); m.app.ACT.bankNo(no); m.app.ACT.bankYes(yes); m.app.ACT.bankNo(both); await settle(); await settle();
      assert.deepEqual([no, yes, both].map(w => m.get("marks")[w].k), [0, 1, 0]); assert.equal(m.get("book")[no].status, "new"); const before = {...o.store}, text = JSON.stringify(m.app.backupData());
      // 換成新版：每一頁都打開過，資料完全沒變
      const p = open(o.store, "2026-01-11"); await settle(); for (const v of ["words", "toeic", "wordbook", "quiz", "backup", "today"]) { p.ctx.location.hash = "#" + v; p.on.hashchange.forEach(f => f()); await settle(); } assert.deepEqual(o.store, before, "開啟和換頁後資料完全沒變");
      assert.deepEqual(had.map(p.app.starOf), had.map((_, i) => i % 5 + 1)); assert.ok(fresh.every(w => p.app.starOf(w) === 0), "新單字沒有評分，標記不會變成評分"); assert.deepEqual([...p.app.X.cur.list], list);
      // 標過的新單字：標記還在，也有單字卡了
      const b = open(o.store, "2026-01-11", {hash: "#words"}); await until(() => b.app.BK.rows); await settle(); for (const [w, a] of [[no, "bankNo"], [yes, "bankYes"], [both, "bankNo"]]) assert.match(b.app.rowOf(w), new RegExp(`data-act="${a}"[^>]*aria-pressed="true"`), w); assert.match(b.app.BK.by.get(no)[5], new RegExp(`^toeic/0${size / 20 + 1}`)); await b.app.ACT.bankCard(no); assert.match(b.els["#bankCard"].innerHTML, /常見搭配詞/);
      // 快篩從新單字接著評，標記不變；背完那一輪
      const f = open(o.store, "2026-01-11", {hash: "#toeic"}); await settle(); assert.deepEqual([...f.els["#v-toeic"].innerHTML.matchAll(/data-row="([^"]+)"/g)].map(m => m[1]), fresh.slice(0, 20)); for (const [i, w] of fresh.entries()) f.app.ACT.rate(`${i % 5 + 1}|${w}`); for (const k in before) if (k !== "vocab.toeic") assert.equal(o.store[k], before[k], k);
      const q = open(o.store, "2026-01-11"); await settle(); assert.deepEqual([...q.app.X.cur.list], list, "評新單字不影響正在背的那一輪"); await home(q); finish(q); assert.deepEqual([...q.app.X.done.map(d => [d.r, d.total])], [[1, 20], [2, 20]]); for (const [w, d] of Object.entries(JSON.parse(before["vocab.review"]))) assert.deepEqual(q.get("review")[w], d, "原本的複習不變"); for (const k of ["vocab.marks", "vocab.book", "vocab.score", "vocab.exam", "vocab.mock"]) assert.equal(o.store[k], before[k], k);
      // 舊備份匯入新版，新備份匯入舊版
      const r = open({}, "2026-01-11"); await put(r, text); for (const k of ["toeic", "review", "miss", "marks", "book", "exam", "mock"]) assert.deepEqual(r.get(k), JSON.parse(before["vocab." + k] ?? "null") ?? r.get(k), k);
      const back = open({}, "2026-01-11", {scripts}); await put(back, JSON.stringify(q.app.backupData())); for (const k of ["toeic", "review", "marks", "book", ...(size === 600 ? ["mock"] : [])]) assert.deepEqual(back.get(k), q.get(k), k);
    }
  }])),
  "音標：字典美式重音的 /ə/ 顯示成 /ʌ/，標錯的不轉換，英式、存下來的詞條和字典檔都不變": async () => {
    const {app, store} = open(), {uh} = app, V = "aeiouæɑɒɔəɛɜɝɚɪʊʌ", weak = new RegExp(`[ˈˌ][^${V}ˈˌ/]*ə(?![ʊuː])`); let yes = 0, no = 0;
    for (const c of "abcdefghijklmnopqrstuvwxyz") for (const [w, us] of JSON.parse(fs.readFileSync(new URL(`dict/${c}.json`, root), "utf8"))) {
      const to = uh(us, w); if (to === us) { if (weak.test(us)) no++; continue; }
      yes++; assert.ok(weak.test(us) && !weak.test(to), w); assert.equal(to.replace(/ʌ/g, "ə"), us, w + " 只換 ə"); assert.doesNotMatch(us, /əj[^ə]|ə\(|\\|ʌ/, w); assert.doesNotMatch(to, /[ˈˌ]nʌs/.test(to) && /ness/.test(w) ? /./ : /$^/, w);
    }
    assert.deepEqual([yes, no], [3943, 1434]);
    for (const [w, a, b] of [["cut", "/ˈkət/", "/ˈkʌt/"], ["onion", "/ˈənjən/", "/ˈʌnjən/"], ["unanswered", "/ˌəˈnænsɝd/", "/ˌʌˈnænsɝd/"], ["company", "/ˈkəmpəˌni/", "/ˈkʌmpəˌni/"], ["about", "/əˈbaʊt/", 0], ["reasonableness", "/ˈrizənəˌbəlnəs/", 0], ["the", "/ˈðə/", 0], ["ago", "/əˈgəj/", 0], ["go", "/ˈɡəj/", 0], ["x", "/ˈf\\\\ːdə(r)/", 0], ["", "/ˈkət/", 0], ["a", "", 0]]) assert.equal(uh(a, w), b || a, w);
    const e = await app.fromLocal("cutlery"), raw = JSON.stringify(e); assert.match(e.us, /ˈkət/); assert.equal(app.toIpa(e), e.us.replace("ˈkət", "ˈkʌt")); assert.equal(JSON.stringify(e), raw);
    app.S.voice.accent = "uk"; assert.equal(app.toIpa({w: "cut", us: "/ˈkət/", uk: "/ˈkət/"}), "/ˈkət/", "英式照原樣"); assert.equal(app.toIpa({w: "cut", us: "/ˈkət/", uk: ""}), "/ˈkʌt/"); assert.ok(!Object.values(store).join().includes("ʌ"));
  },
  "模擬題：題庫和站內單字、單字題的答案優先是站內的字": () => {
    const list = new Map(JSON.parse(fs.readFileSync(new URL("lists/words.json", root), "utf8")).map(r => [r[0], r])); let n = 0;
    for (const d of mockSets()) for (const q of [...d.p5, ...d.p6.flatMap(p => p.qs)]) { n++; assert.ok(q.w.every(w => list.has(w))); if (q.t === "單字") assert.ok(q.w.length && list.has(q.w[0]), q.opts[q.a][0]); }
    assert.equal(n, 46 * +html.match(/^const MOCKS = (\d+)/m)[1], "回數和檔案數相同");
  },
  "模擬題：整回計時，交卷前不洩漏答案，離開後接著做，結果有各考點答對率，可以只重做錯題": async () => {
    const store = {}, p = await mock(store), {ACT} = p.app, a = id => p.app.MQ.get(id).q.a; assert.match(p.quiz(), /第 1 回[\s\S]*46 題。還沒做過/); assert.match(p.quiz(), /不換算多益分數/);
    ACT.mockTimed("f1"); assert.match(p.quiz(), /剩下 <b[^>]*>20:00/); assert.equal(p.app.mockPages(p.get("mock").cur.f1.qs).length, 34);
    const step = ms => { for (; ms > 0; ms -= 1000) { p.wait(1000); p.app.mockTick(); } }; step(1000); step(60000); assert.match(p.quiz() + p.els["#mockLeft"].innerHTML, /18:59|19:00/);
    ACT.mockPick(`1.1:${(a("1.1") + 1) % 4}`); assert.doesNotMatch(p.quiz(), /答對了|答錯了|正確答案|考點/); ACT.mockPick(`1.1:${a("1.1")}`); assert.equal(p.get("mock").cur.f1.picks["1.1"], a("1.1"), "交卷前可以改"); assert.deepEqual(p.get("mock").q, {}, "交卷前不記對錯");
    ACT.mockStep("1"); ACT.mockPick(`1.2:${(a("1.2") + 1) % 4}`); const left = p.get("mock").cur.f1.left;
    p.ctx.location.hash = "#today"; p.on.hashchange.forEach(f => f()); step(300000); p.on.pagehide.forEach(f => f()); assert.ok(left - p.get("mock").cur.f1.left <= 1000, "離開不計時");
    const q = await mock(store, "2026-01-12"); assert.match(q.quiz(), /做到一半：已答 2 題/); q.app.ACT.mockOpen("f1"); assert.match(q.quiz(), /2 \/ 46/); assert.match(q.quiz(), /aria-pressed="true"/);
    for (let i = 3; i <= 40; i++) q.app.ACT.mockPick(`1.${i}:${a(`1.${i}`)}`); q.app.ACT.mockCheck(); assert.match(q.quiz(), /還有 6 題沒有作答/); q.app.ACT.mockTo("30"); assert.match(q.quiz(), /31～34 \/ 46/); assert.doesNotMatch(q.quiz(), /正確答案|中文翻譯/);
    q.app.ACT.mockEnd(); assert.match(q.quiz(), /答對 39 題，共 46 題/); assert.match(q.quiz(), /6 題沒有作答/); const sum = [...q.quiz().matchAll(/text-right">(\d+) \/ (\d+)<\/td><td class="text-right">(\d+)%/g)].map(m => m.slice(1).map(Number)); assert.equal(sum.length, 7); assert.deepEqual([0, 1].map(k => sum.reduce((s, x) => s + x[k], 0)), [39, 46]); for (const [r, n, x] of sum) assert.equal(x, Math.round(r / n * 100)); assert.doesNotMatch(q.quiz(), /分數|990/);
    const m = q.get("mock"); assert.equal(m.cur.f1, undefined); assert.deepEqual([m.done.f1.n, m.done.f1.best], [1, 39]); assert.equal(Object.values(m.q).filter(x => !x.k).length, 7);
    q.app.ACT.mockShow("1.2"); assert.match(q.quiz(), /你的答案/); assert.match(q.quiz(), /考點：/);
    q.app.ACT.mockRedo(); assert.equal(q.get("mock").cur.x.qs.length, 7); const x = q.get("mock").cur.x.qs; for (const k of x.slice(0, 5)) q.app.ACT.mockPick(`${k}:${a(k)}`); assert.match(q.quiz(), /答對了/);
    const z = await mock(store, "2026-01-13"); assert.match(z.quiz(), /最近一次答錯的有 2 題/); assert.match(z.quiz(), /接著重做（已答 5 \/ 7）/); z.app.ACT.mockLast("f1"); assert.match(z.quiz(), /答對 39 題，共 46 題[\s\S]*上次的結果/);
    assert.deepEqual(Object.keys(store).filter(k => !["vocab.mock"].includes(k)), [], "不影響其他紀錄");
  },
  "模擬題：時間到自動交卷；頁面隱藏或裝置睡著不扣時間；重新開始要再確認": async () => {
    const p = await mock(), {ACT} = p.app; ACT.mockTimed("f2"); p.ctx.document.hidden = true; for (let i = 0; i < 99; i++) { p.wait(60000); p.app.mockTick(); } p.ctx.document.hidden = false; p.app.mockTick(); assert.equal(p.app.MX.cur.f2.left, p.app.MOCK_MS); p.wait(9e6); p.app.mockTick(); assert.equal(p.app.MOCK_MS - p.app.MX.cur.f2.left, 2000);
    ACT.mockHome(); ACT.mockAsk("f2"); assert.match(p.quiz(), /確定放棄做到一半的/); assert.ok(p.get("mock").cur.f2); ACT.mockDrop("f2"); assert.deepEqual(p.get("mock").cur, {});
    ACT.mockTimed("f2"); for (let i = 0; i < 1201 && p.app.MX.cur.f2; i++) { p.wait(1000); p.app.mockTick(); } assert.match(p.quiz(), /時間到，答對 0 題，共 46 題/); assert.match(p.quiz(), /用了 20 分 0 秒/);
  },
  "模擬題：練單一題型，選完馬上有解說；短文其他空格不洩漏答案；單字可以看單字卡和收藏": async () => {
    const p = await mock(), {ACT} = p.app, all = [...p.app.MQ.values()]; let n = 0;
    for (const [i, t] of ["詞性", "時態語態", "介系詞", "連接詞", "代名詞", "單字", "選句"].entries()) {
      ACT.mockOpen("t" + i); const c = p.app.MX.cur["t" + i]; assert.deepEqual([...c.qs].sort(), all.filter(x => x.q.t === t).map(x => x.id).sort()); const pages = p.app.mockPages(c.qs);
      for (const ids of pages) {
        for (const id of ids) { const x = p.app.MQ.get(id), before = p.quiz(); if (x.q.zh) assert.ok(!before.includes(esc(x.q.zh))); if (x.p) { assert.ok(!before.includes(esc(x.p.zh))); assert.ok(!/<mark/.test(before) || ids.length > 1); }
          const pick = (x.q.a + (n % 2)) % 4; ACT.mockPick(`${id}:${pick}`); const h = p.quiz(); assert.match(h, n++ % 2 ? /答錯了/ : /答對了/); for (const o of x.q.opts) for (const s of [o[0], o[1], o[2]]) assert.ok(h.includes(esc(s)), s); assert.ok(h.includes(esc(x.q.tip))); ACT.mockPick(`${id}:${(pick + 1) % 4}`); assert.equal(c.picks[id], pick, "看過答案不能改"); }
        ACT.mockStep("1");
      }
      assert.match(p.quiz(), new RegExp(`共 ${c.qs.length} 題`)); ACT.mockHome();
    }
    assert.equal(n, 46 * mockSets().length); ACT.mockOpen("t0"); ACT.mockEnd(); assert.match(p.quiz(), /練單一題型/, "沒有作答就結束，回到首頁"); ACT.mockOpen("t0"); const id = p.app.MX.cur.t0.qs[0]; ACT.mockPick(id + ":0"); const w = p.app.MQ.get(id).q.w.find(w => p.app.MQ && toeicAll().concat(...Array.from({length: 90}, (_, i) => roundWords(i + 1))).some(e => e.w === w));
    await ACT.mockWord(w); await until(() => /看單字卡/.test(p.els["#mockLook"].innerHTML)); await ACT.storyKeep(w); assert.ok(p.get("book")[w]); assert.match(p.quiz(), /已收藏/); await ACT.mockCard(w); assert.match(p.quiz(), /常見搭配詞/); ACT.mockCardClose(); assert.match(p.quiz(), /這題的單字/); ACT.mockEnd(); assert.match(p.quiz(), /共 1 題/);
  },
  "模擬題：短文整篇練習，還沒作答的空格不顯示答案；鍵盤 1～4 作答": async () => {
    const p = await mock(), {ACT} = p.app; ACT.mockOpen("p6"); assert.ok(p.quiz().includes(`1～4 / ${16 * mockSets().length}`)); const ids = p.app.mockPages(p.app.MX.cur.p6.qs)[0]; ACT.mockPick(`${ids[0]}:0`); assert.equal((p.quiz().match(/<mark/g) ?? []).length, 1); assert.doesNotMatch(p.quiz(), /短文的中文翻譯/); for (const id of ids.slice(1)) ACT.mockPick(id + ":0"); assert.match(p.quiz(), /短文的中文翻譯/);
    ACT.mockHome(); ACT.mockOpen("t5"); const key = k => p.on.keydown.forEach(f => f({key: k, target: {closest: () => null}, preventDefault() {}})); key("3"); assert.equal(p.app.MX.cur.t5.picks[p.app.MX.cur.t5.qs[0]], 2);
  },
  "模擬題：備份匯出再匯入、兩台合併、舊備份、有問題的備份、舊版網頁": async () => {
    const p = await mock(); p.app.ACT.mockOpen("t2"); p.app.ACT.mockPick(p.app.MX.cur.t2.qs[0] + ":0"); p.app.ACT.mockOpen("f1"); p.app.ACT.mockEnd(); p.app.ACT.mockTimed("f2"); const text = JSON.stringify(p.app.backupData()), d = p.get("mock"); assert.deepEqual(JSON.parse(text).data.mock, d);
    const {parseBackup, mergeBackup, backupData} = open().app, plain = x => JSON.parse(JSON.stringify(x)); assert.ok(!("mock" in backupData().data), "沒做過就不寫進備份");
    const q = open({}, "2026-01-10", {hash: "#backup"}); await q.app.readBackup(file(text)); assert.match(q.els["#v-backup"].innerHTML, /4[67] 題的對錯、1 回的成績，並接上 2 份做到一半的/); q.app.ACT.backupApply(); assert.deepEqual(q.get("mock"), d);
    const bare = parseBackup(text); delete bare.data.mock; const r = mergeBackup(plain(q.app.backupData().data), bare.data); assert.deepEqual(plain(r.data.mock), d, "舊備份沒有這項，保留這裡的");
    const mine = {cur: {}, done: {f1: {n: 3, best: 30, at: 1, picks: {"1.1": 1}}}, q: {"1.1": {k: 1, at: 9e15}, "1.2": {k: 1, at: 1}}}, k = mergeBackup({...plain(open().app.backupData().data), mock: mine}, parseBackup(text).data).data.mock; assert.deepEqual([k.done.f1.n, k.done.f1.best, k.q["1.1"].k, k.q["1.2"].k], [3, 30, 1, 0]);
    for (const bad of [[], {cur: {}, done: {}}, {...d, cur: {f1: {}}}, {...d, cur: {zz: d.cur.f2}}, {...d, q: {"1.1": {k: 2, at: 1}}}, {...d, cur: {f2: {...d.cur.f2, left: 1e9}}}, {...d, cur: {f2: {...d.cur.f2, picks: {"2.1": 4}}}}]) { const j = JSON.parse(text); j.data.mock = bad; assert.throws(() => parseBackup(JSON.stringify(j)), /模擬題/); }
    const old = open({}, "2026-01-10", {hash: "#backup", scripts: compile(liveOf("b8850a3"), "B, ACT, readBackup")}); await old.app.readBackup(file(text)); assert.equal(old.app.B.bad, false); old.app.ACT.backupApply(); assert.ok(!old.app.B.bad, "舊版網頁可以匯入新備份");
    const broken = await mock({"vocab.mock": "{\"cur\":1}"}); assert.match(broken.quiz(), /還沒做過/);
  },
  "模擬題：載入失敗可以再試；另一個分頁做完時跟著更新": async () => {
    let off = true; const p = open({}, "2026-01-10", {hash: "#quiz", offline: f => off && f.startsWith("mock/")}); p.app.ACT.mode("mock"); await until(() => /模擬題沒有載入成功/.test(p.quiz())); off = false; p.app.ACT.mockReload(); await until(() => /練單一題型/.test(p.quiz()));
    p.app.ACT.mockOpen("f1"); p.store["vocab.mock"] = JSON.stringify({cur: {}, done: {f1: {n: 1, best: 40, at: 5, picks: {}}}, q: {}}); p.on.storage.forEach(f => f({key: "vocab.mock"})); assert.match(p.quiz(), /做過 1 次，最多答對 40 題/);
  },
  "匯入：模擬題、閱讀、聽力還開著就匯入，匯入的紀錄都在，做到一半的作答和剩下的時間不變；空間不足時也不遺失": async () => {
    const plain = x => JSON.parse(JSON.stringify(x)), inc = {cur: {x: {at: 1, qs: ["1.7", "1.8"], picks: {"1.7": 2}, i: 1}}, done: {f1: {n: 4, best: 30, at: 7, picks: {"1.2": 1}}}, q: {"3.5": {k: 0, at: 7}, "1.9": {k: 1, at: 7}}}, lost = [];
    const kinds = {
      mock: [mock, p => { p.app.ACT.mockTimed("f2"); p.app.ACT.mockPick("2.1:3"); for (let i = 0; i < 3; i++) { p.wait(1000); p.app.mockTick(); } return p.app.MX.cur.f2; }, "f2", p => { p.app.ACT.mode("mock"); p.app.ACT.mockOpen("f2"); }],
      read: [reading, p => { p.app.ACT.readTimed("f1"); p.app.ACT.readPick("1.1:2"); for (let i = 0; i < 3; i++) { p.wait(1000); p.app.readTick(); } return p.app.RX.cur.f1; }, "f1", p => { p.app.ACT.mode("read"); p.app.ACT.readOpen("f1"); }],
      listen: [earing, p => { p.app.ACT.earOpen("p1.3"); p.app.ACT.earPlay(); p.uttered.at(-1).onstart({}); p.app.ACT.earPick(p.app.LX.cur["p1.3"].qs[0] + ":1"); return p.app.LX.cur["p1.3"]; }, "p1.3", p => { p.app.ACT.mode("ear"); p.app.ACT.earOpen("p1.3"); }]};
    for (const [k, [start, answer, key, again]] of Object.entries(kinds)) for (const full of [false, true]) {
      const p = await start(), c = plain(answer(p)), j = plain(p.app.backupData()), name = k + (full ? "，空間不足" : ""); j.data[k] = inc; assert.equal(Object.keys(c.picks).length, 1); if (k !== "listen") assert.equal(c.left % 60000, 57000, "剩下的時間");
      p.ctx.location.hash = "#backup"; p.on.hashchange.forEach(f => f()); await p.app.readBackup(file(JSON.stringify(j))); assert.equal(p.app.B.bad, false, p.app.B.msg);
      const ls = p.ctx.localStorage, set = ls.setItem; if (full) ls.setItem = (x, v) => { if (x === "vocab." + k && v.includes('"3.5"')) throw Error("QuotaExceeded"); set(x, v); };
      p.app.ACT.backupApply(); ls.setItem = set; assert.equal(p.app.B.bad, full, name); assert.deepEqual(p.get(k).cur[key], c, name + "：做到一半的不變");
      const has = () => { const d = p.get(k); return d.q["3.5"]?.k === 0 && d.q["1.9"]?.k === 1 && d.done.f1?.best === 30 && d.cur.x?.picks["1.7"] === 2; }; if (has() === full) lost.push(name);
      p.ctx.location.hash = "#quiz"; p.on.hashchange.forEach(f => f()); again(p); p.on.pagehide.forEach(f => f()); assert.deepEqual(p.get(k).cur[key].picks, c.picks, name + "：接著做"); if (has() === full) lost.push(name + "，接著做以後");
    }
    assert.deepEqual(lost, [], "匯入的紀錄被舊紀錄蓋掉");
  },
  "升級：模擬題之前（b8850a3）評完、標過會和不會、背到一半，升級後全部不變，備份互通": async () => {
    const all = toeicAll().map(e => e.w), base = {...rated((w, i) => i % 5 + 1), "vocab.marks": JSON.stringify({ability: {k: 1, at: 5}, able: {k: 0, at: 6}}), "vocab.exam": '{"name":"多益","date":"2026-03-01"}', "vocab.score": '{"right":3,"total":5}'};
    const p = open(base, "2026-01-10", {scripts: compile(liveOf("b8850a3"), "S, ACT, T, B, backupData, get X() { return X; }, get D() { return D; }")}); await settle(); p.app.ACT.course("toeic"); await settle(); p.app.ACT.dayStart(); for (let i = 0; i < 3; i++) p.app.ACT.dayStep(1); p.app.ACT.toggle(p.app.X.cur.list[0]); const text = JSON.stringify(p.app.backupData());
    const before = {...p.store}, q = open(p.store, "2026-01-10"); await settle(); assert.deepEqual({...q.store}, before, "升級後 localStorage 完全沒變"); assert.equal(q.app.X.cur.card, 3); assert.equal(Object.keys(q.app.X.stars).length, all.length); assert.deepEqual(JSON.parse(JSON.stringify(q.app.backupData().data)), JSON.parse(text).data);
    q.app.ACT.mode("mock"); q.ctx.location.hash = "#quiz"; q.on.hashchange.forEach(f => f()); await until(() => q.app.MQ); q.app.ACT.mockOpen("t1"); q.app.ACT.mockPick(q.app.MX.cur.t1.qs[0] + ":1"); const {["vocab.mock"]: m, ...rest} = q.store; assert.ok(m); assert.deepEqual(rest, before, "做模擬題不影響其他紀錄");
    const n = open({}, "2026-01-10", {hash: "#backup"}); await n.app.readBackup(file(text)); n.app.ACT.backupApply(); assert.deepEqual(n.get("toeic").stars, JSON.parse(before["vocab.toeic"]).stars); assert.equal(n.store["vocab.mock"], undefined);
  },
  "閱讀：單獨練一組，做完前可以改、不洩漏答案；解說標出答案在文章的哪一句；重做錯題": async () => {
    const store = {}, p = await reading(store), {ACT} = p.app, sets = readSets()[0].sets; assert.match(p.quiz(), /第 1 回[\s\S]*54 題。還沒做過/); assert.match(p.quiz(), /不換算多益分數/); let no = 0;
    for (const [i, s] of sets.entries()) {
      const key = `s1.${i + 1}`, ids = s.qs.map(() => `1.${++no}`); ACT.readOpen(key); assert.deepEqual([...p.app.RX.cur[key].qs], ids);
      for (const [d, x] of s.docs.entries()) { ACT.readTab(String(d)); for (const t of x.text.split("\n\n")) assert.ok(p.quiz().includes(esc(t).replace(/\[(\d)\]/g, "<b>[$1]</b>")), t); } ACT.readTab("q");
      for (const [k, id] of ids.entries()) { const q = s.qs[k], bad = (q.a + 1) % 4; ACT.readPick(`${id}:${bad}`); if (k) ACT.readPick(`${id}:${q.a}`); assert.equal(p.get("read").cur[key].picks[id], k ? q.a : bad, "對答案前可以改"); }
      assert.doesNotMatch(p.quiz(), /答對了|答錯了|正確答案|<mark|中文翻譯|題型：/); for (const x of [...s.docs, ...s.qs]) assert.ok(!p.quiz().includes(esc(x.zh)));
      ACT.readStep("1"); assert.match(p.quiz(), new RegExp(`答對 ${ids.length - 1} 題，共 ${ids.length} 題`)); assert.match(p.quiz(), /你的答案/); assert.equal(p.get("read").done[key].best, ids.length - 1);
      for (const [k, q] of s.qs.entries()) { assert.ok(p.quiz().includes(esc(q.zh))); for (const o of q.opts) for (const t of o) assert.ok(p.quiz().includes(esc(t)), t);
        for (const [j, [d, t]] of q.at.entries()) { ACT.readFind(`${d}|${ids[k]}-${j}`); const m = [...p.quiz().matchAll(/<mark tabindex="-1" data-ev="([^"]+)">(.*?)<\/mark><span class="rd-no" lang="zh-Hant">第 (.*?) 題/g)].find(m => m[1].split(" ").includes(`${ids[k]}-${j}`)); assert.ok(m, t); assert.equal(m[2].replace(/<b>|<\/b>/g, ""), esc(t)); assert.ok(m[3].split("、").includes(ids[k].split(".")[1])); assert.ok(p.quiz().includes(esc(s.docs[d].zh).slice(0, 40))); } }
      ACT.readHome();
    }
    assert.equal(no, 54); assert.match(p.quiz(), /最近一次答錯的有 15 題/); ACT.readAgain(); const x = p.get("read").cur.x.qs; assert.equal(x.length, 15); for (const id of x.slice(0, 5)) ACT.readPick(`${id}:${p.app.RQ.get(id).q.a}`), ACT.readStep("1");
    const q = await reading(store, "2026-01-11"); assert.match(q.quiz(), /接著重做（已答 5 \/ 15）/); q.app.ACT.readOpen("x"); q.app.ACT.readEnd(); assert.match(q.quiz(), /答對 5 題，共 5 題/); assert.equal(Object.values(q.get("read").q).filter(x => !x.k).length, 10); assert.deepEqual(Object.keys(store), ["vocab.read"], "不影響其他紀錄");
  },
  "閱讀：整回計時 55 分鐘，離開不計時、回來接著做，交卷有各題型的答對率；時間到自動交卷": async () => {
    const store = {}, p = await reading(store), {ACT} = p.app, a = id => p.app.RQ.get(id).q.a, step = (p, ms) => { for (; ms > 0; ms -= 1000) { p.wait(1000); p.app.readTick(); } };
    ACT.readTimed("f1"); assert.match(p.quiz(), /剩下 <b[^>]*>55:00/); assert.equal(p.app.readPages(p.get("read").cur.f1.qs).length, 15); step(p, 61000); assert.match(p.els["#readLeft"].innerHTML, /5[34]:\d\d/); ACT.readPick(`1.1:${a("1.1")}`); ACT.readStep("1"); ACT.readPick(`1.3:${a("1.3")}`);
    const left = p.get("read").cur.f1.left; p.ctx.location.hash = "#today"; p.on.hashchange.forEach(f => f()); step(p, 300000); p.on.pagehide.forEach(f => f()); assert.ok(left - p.get("read").cur.f1.left <= 1000, "離開不計時");
    const q = await reading(store, "2026-01-12"); assert.match(q.quiz(), /做到一半：已答 2 題/); q.app.ACT.readOpen("f1"); assert.match(q.quiz(), /3～4 \/ 54/); q.ctx.document.hidden = true; step(q, 60000); q.ctx.document.hidden = false; assert.ok(left - q.app.RX.cur.f1.left <= 3000, "頁面隱藏不計時");
    for (const x of [...q.app.RQ.values()].slice(0, 50)) if (!["1.2", "1.10"].includes(x.id)) { const i = q.app.readPages(q.app.RX.cur.f1.qs).findIndex(l => l.includes(x.id)); q.app.ACT.readTo(`${i}|${x.id}`); q.app.ACT.readPick(`${x.id}:${a(x.id)}`); }
    q.app.ACT.readCheck(); assert.match(q.quiz(), /還有 6 題沒有作答/); q.app.ACT.readEnd(); assert.match(q.quiz(), /答對 48 題，共 54 題/); assert.match(q.quiz(), /6 題沒有作答/);
    const sum = [...q.quiz().matchAll(/text-right">(\d+) \/ (\d+)<\/td><td class="text-right">(\d+)%/g)].map(m => m.slice(1).map(Number)); assert.equal(sum.length, 6); assert.deepEqual([0, 1].map(k => sum.reduce((s, x) => s + x[k], 0)), [48, 54]);
    const m = q.get("read"); assert.equal(m.cur.f1, undefined); assert.deepEqual([m.done.f1.n, m.done.f1.best], [1, 48]); q.app.ACT.readLook("5"); assert.match(q.quiz(), /<mark/); q.app.ACT.readStep("1"); q.app.ACT.readBack(); q.app.ACT.readRedo(); assert.equal(q.get("read").cur.x.qs.length, 6);
    q.app.ACT.readHome(); q.app.ACT.readLast("f1"); assert.match(q.quiz(), /上次的結果/); q.app.ACT.readHome(); q.app.ACT.readTimed("f1"); q.app.ACT.readHome(); q.app.ACT.readAsk("f1"); assert.match(q.quiz(), /確定放棄做到一半的/); assert.ok(q.get("read").cur.f1); q.app.ACT.readDrop("f1"); assert.equal(q.get("read").cur.f1, undefined);
    q.app.ACT.readTimed("f1"); for (let i = 0; i < 3301 && q.app.RX.cur.f1; i++) { q.wait(1000); q.app.readTick(); } assert.match(q.quiz(), /時間到，答對 0 題，共 54 題/); assert.match(q.quiz(), /用了 55 分 0 秒/); assert.deepEqual([q.get("read").done.f1.n, q.get("read").done.f1.best], [2, 48]);
  },
  "閱讀：備份匯出再匯入、兩台合併、舊備份、有問題的備份、舊版網頁；載入失敗可以再試；另一個分頁跟著更新": async () => {
    const plain = x => JSON.parse(JSON.stringify(x)), p = await reading(), {ACT} = p.app; assert.ok(!("read" in p.app.backupData().data), "沒做過就不寫進備份"); ACT.readOpen("s1.3"); ACT.readStep("1"); ACT.readHome(); ACT.readTimed("f1"); ACT.readPick("1.1:0"); ACT.readHome(); const text = JSON.stringify(p.app.backupData()), d = p.get("read"); assert.deepEqual(JSON.parse(text).data.read, d);
    const q = open({}, "2026-01-10", {hash: "#backup"}); await q.app.readBackup(file(text)); assert.match(q.els["#v-backup"].innerHTML, /會新增或更新 2 題的對錯、1 份成績，並接上 1 份做到一半的/); q.app.ACT.backupApply(); assert.deepEqual(q.get("read"), d); assert.equal(q.get("mock"), null);
    const {parseBackup, mergeBackup} = open().app, bare = parseBackup(text); delete bare.data.read; assert.deepEqual(plain(mergeBackup(plain(q.app.backupData().data), bare.data).data.read), d, "舊備份沒有這項，保留這裡的");
    const mine = {cur: {}, done: {"s1.3": {n: 3, best: 2, at: 1, picks: {"1.5": 1}}}, q: {"1.5": {k: 1, at: 9e15}, "1.6": {k: 1, at: 1}}}, k = mergeBackup({...plain(open().app.backupData().data), read: mine}, parseBackup(text).data).data.read; assert.deepEqual([k.done["s1.3"].n, k.done["s1.3"].best, k.q["1.5"].k, k.q["1.6"].k], [3, 2, 1, 0]);
    for (const bad of [[], {cur: {}, done: {}}, {...d, cur: {f1: {}}}, {...d, cur: {t0: d.cur.f1}}, {...d, cur: {f1: {...d.cur.f1, left: 55 * 60000 + 1}}}, {...d, cur: {f1: {...d.cur.f1, picks: {"1.1": 4}}}}, {...d, q: {"1.1": {k: 2, at: 1}}}]) { const j = JSON.parse(text); j.data.read = bad; assert.throws(() => parseBackup(JSON.stringify(j)), /閱讀題/); }
    const old = open({}, "2026-01-10", {hash: "#backup", scripts: compile(liveOf("5ae240a"), "B, ACT, readBackup")}); await old.app.readBackup(file(text)); assert.equal(old.app.B.bad, false); old.app.ACT.backupApply(); assert.ok(!old.app.B.bad, "舊版網頁可以匯入新備份");
    const broken = await reading({"vocab.read": "{\"cur\":1}"}); assert.match(broken.quiz(), /還沒做過/);
    let off = true; const n = open({}, "2026-01-10", {hash: "#quiz", offline: f => off && f.startsWith("read/")}); n.app.ACT.mode("read"); await until(() => /閱讀題沒有載入成功/.test(n.quiz())); off = false; n.app.ACT.readReload(); await until(() => /單獨練一組/.test(n.quiz()));
    n.app.ACT.readOpen("f1"); n.store["vocab.read"] = JSON.stringify({cur: {}, done: {f1: {n: 1, best: 40, at: 5, picks: {}}}, q: {}}); n.on.storage.forEach(f => f({key: "vocab.read"})); assert.match(n.quiz(), /做過 1 次，最多答對 40 題/);
  },
  "升級：多益 1250 名版（5ae240a）評分、標記、複習、背到一半、模擬題紀錄和做到一半的，升級後全部不變、接著做，備份互通": async () => {
    const cwd = root, show = f => execFileSync("git", ["show", "5ae240a:" + f], {cwd, encoding: "utf8", maxBuffer: 1e8}).replace(/\r\n/g, "\n"); for (const f of ["mock/001.json", "mock/002.json"]) assert.equal(fs.readFileSync(new URL(f, root), "utf8").replace(/\r\n/g, "\n"), show(f), "第 1、2 回沒有改");
    const all = toeicAll().map(e => e.w), scripts = compile(liveOf("5ae240a"), "S, ACT, T, B, backupData, readBackup, get MQ() { return MQ; }, get MX() { return MX; }, get X() { return X; }"), base = {...rated((w, i) => i % 5 + 1), "vocab.marks": JSON.stringify({ability: {k: 1, at: 5}, able: {k: 0, at: 6}}), "vocab.exam": '{"name":"多益","date":"2026-03-01"}', "vocab.score": '{"right":3,"total":5}'};
    const o = open(base, "2026-01-10", {scripts, hash: "#quiz"}); await settle(); o.app.ACT.mode("mock"); await until(() => o.app.MQ); const {ACT} = o.app; ACT.mockOpen("f1"); ACT.mockPick("1.1:0"); ACT.mockEnd(); ACT.mockHome(); ACT.mockTimed("f2"); for (let i = 1; i <= 9; i++) { ACT.mockPick(`2.${i}:${i % 4}`); ACT.mockStep("1"); } ACT.mockHome(); ACT.mockOpen("t3"); ACT.mockPick(o.app.MX.cur.t3.qs[0] + ":2"); ACT.mockStep("1"); ACT.mockHome(); ACT.mockOpen("p6"); ACT.mockPick(o.app.MX.cur.p6.qs[0] + ":1"); ACT.mockHome(); ACT.mockWrong(); ACT.mockHome();
    o.ctx.location.hash = "#today"; o.on.hashchange.forEach(f => f()); ACT.course("toeic"); await settle(); ACT.dayStart(); for (let i = 0; i < 3; i++) ACT.dayStep(1); const before = {...o.store}, text = JSON.stringify(o.app.backupData()), was = o.get("mock"); assert.equal(Object.keys(was.cur).length, 4);
    const p = open(o.store, "2026-01-10"); await settle(); for (const v of ["words", "toeic", "wordbook", "quiz", "backup", "today"]) { p.ctx.location.hash = "#" + v; p.on.hashchange.forEach(f => f()); await settle(); } p.ctx.location.hash = "#quiz"; p.on.hashchange.forEach(f => f()); for (const [m, re] of [["mock", /練單一題型/], ["read", /單獨練一組/]]) { p.app.ACT.mode(m); await until(() => re.test(p.quiz())); } assert.deepEqual({...p.store}, before, "升級、每一頁和兩種練習都打開過，資料完全沒變");
    assert.deepEqual(JSON.parse(JSON.stringify(p.app.backupData().data)), JSON.parse(text).data); assert.equal(p.app.X.cur.card, 3); assert.deepEqual(all.map(p.app.starOf), all.map((_, i) => i % 5 + 1));
    // 四份做到一半的都從原來的地方接著做
    p.app.ACT.mode("mock"); for (const key of ["f2", "t3", "p6", "x"]) { p.app.ACT.mockOpen(key); const c = p.get("mock").cur[key]; assert.deepEqual([c.qs, c.picks, c.i], [was.cur[key].qs, was.cur[key].picks, was.cur[key].i], key); p.app.ACT.mockHome(); } p.app.ACT.mockOpen("f2"); assert.match(p.quiz(), /10 \/ 46/); p.app.ACT.mockPick("2.10:1"); p.app.ACT.mockEnd(); assert.match(p.quiz(), /共 46 題/); assert.deepEqual(p.get("mock").done.f1, was.done.f1); p.app.ACT.mockHome(); p.app.ACT.mockLast("f1"); assert.match(p.quiz(), /上次的結果/);
    p.app.ACT.mode("read"); p.app.ACT.readOpen("s1.1"); p.app.ACT.readStep("1"); for (const k in before) if (k !== "vocab.mock") assert.equal(p.store[k], before[k], k);
    const n = open({}, "2026-01-10"); await n.app.readBackup(file(text)); n.app.ACT.backupApply(); for (const k of ["toeic", "marks", "exam", "mock"]) assert.deepEqual(n.get(k), JSON.parse(before["vocab." + k]), k); assert.equal(n.store["vocab.read"], undefined);
    const back = open({}, "2026-01-10", {scripts}); await back.app.readBackup(file(JSON.stringify(p.app.backupData()))); assert.equal(back.app.B.bad, false, back.app.B.msg); back.app.ACT.backupApply(); for (const k of ["toeic", "marks", "exam", "mock"]) assert.deepEqual(back.get(k), p.get(k), "新備份匯入舊版 " + k);
  },
  "多益聽力：三個 Part 的練習，作答前不顯示聽到的內容，真的有聲音才能作答；對答案後有解說、逐字稿、翻譯和標出的句子；重做錯題": async () => {
    const store = {}, p = await earing(store), {app} = p, {ACT} = app, d = earSets()[0], c = key => p.get("listen").cur[key]; assert.match(p.quiz(), /94 題，大約 40 分鐘。還沒做過/); let no = 0;
    ACT.earOpen("p1.2"); assert.equal(app.TALK.on, false, "按了開始才播放"); assert.match(p.quiz(), /開始播放後才能作答/);
    for (const [i, q] of d.p2.entries()) {
      const id = `1.${++no}`, bad = i % 5 === 0 ? (q.a + 1) % 3 : q.a, all = [[q.q, q.zh], ...q.opts].flat(); if (!i) ACT.earPlay(); assert.ok(app.TALK.on, "按下一題就播放");
      ACT.earPick(`${id}:${bad}`); assert.equal(c("p1.2").picks[id], undefined, "還沒有聲音不能作答"); assert.match(p.quiz(), /earPick" data-v="[^"]+" aria-pressed="false" disabled/); for (const t of all) assert.ok(!p.quiz().includes(esc(t)), t); assert.deepEqual([...p.quiz().matchAll(/data-act="earPick"[^>]*>([^<]*)</g)].map(m => m[1]), ["A", "B", "C"]);
      earTo(p); assert.deepEqual(p.said.splice(0), [...app.talkCut(q.q, {an: true}), ...q.opts.flatMap((o, k) => ["ABC"[k], ...app.talkCut(o[0], {an: true})])]); assert.match(p.els["#earPanel"].innerHTML, /重播這一題/); assert.equal(c("p1.2").heard, id); ACT.earPlay(); assert.ok(app.TALK.on, "可以重播"); p.uttered.at(-1).onstart({}); p.said.length = 0;
      ACT.earPick(`${id}:${bad}`); assert.equal(app.TALK.on, false); for (const t of all) assert.ok(p.quiz().includes(esc(t)), t); assert.match(p.quiz(), bad === q.a ? /答對了/ : /答錯了，正確答案是/); ACT.earPick(`${id}:${q.a}`); assert.equal(c("p1.2").picks[id], bad, "看過答案不能改"); ACT.earNext();
    }
    assert.match(p.quiz(), /答對 20 題，共 25 題/); assert.equal(p.get("listen").done["p1.2"].best, 20); ACT.earHome();
    for (const part of [3, 4]) { ACT.earOpen("p1." + part); ACT.earPlay(); for (const [i, s] of d["p" + part].entries()) {
      const ids = s.qs.map(() => `1.${++no}`); p.said.length = 0; for (const u = p.uttered.at(-1); u;) { p.said.push(u.text); break; } p.uttered.at(-1).onstart({}); for (const q of s.qs) { assert.ok(p.quiz().includes(esc(q.q))); for (const o of q.opts) { assert.ok(p.quiz().includes(esc(o[0]))); assert.ok(!p.quiz().includes(esc(o[1]))); } } for (const l of s.lines) assert.ok(!p.quiz().includes(esc(l[2]))); assert.ok(!p.quiz().includes(esc(s.title))); assert.doesNotMatch(p.quiz(), /<mark|逐字稿和翻譯/);
      const who = []; earTo(p, () => { const x = app.TALK.list[app.TALK.i]; if (x.t) { who.push(x.who); assert.ok(p.els["#earPanel"].innerHTML.includes(x.who === "W" ? "女聲" : "男聲")); } return false; }); assert.deepEqual([...new Set(who)].sort(), [...new Set(s.lines.map(l => l[0]))].sort()); assert.deepEqual(p.said, s.lines.flatMap(l => [...app.talkCut(l[1], {an: true})]));
      ACT.earPick(`${ids[0]}:${(s.qs[0].a + 1) % 4}`); if (i) ACT.earPick(`${ids[0]}:${s.qs[0].a}`); ACT.earPick(`${ids[1]}:${s.qs[1].a}`); ACT.earShow(); assert.doesNotMatch(p.quiz(), /正確答案/, "整組做完才對答案"); assert.match(p.quiz(), /還有 1 題沒有作答/); ACT.earPick(`${ids[2]}:${s.qs[2].a}`); ACT.earShow(); assert.match(p.quiz(), /逐字稿和翻譯/);
      for (const l of s.lines) assert.ok(p.quiz().includes(esc(l[2]))); for (const [k, q] of s.qs.entries()) { for (const o of q.opts) for (const t of o) assert.ok(p.quiz().includes(esc(t)), t); for (const [j, [, t]] of q.at.entries()) { const m = [...p.quiz().matchAll(/data-ev="([^"]+)">(.*?)<\/mark>/g)].find(m => m[1].split(" ").includes(`${ids[k]}-${j}`)); assert.equal(m?.[2], esc(t)); } } ACT.earNext();
    } const n = part === 3 ? 39 : 30; assert.match(p.quiz(), new RegExp(`答對 ${n - 1} 題，共 ${n} 題`)); ACT.earHome(); }
    assert.equal(no, 94); assert.match(p.quiz(), /最近一次答錯的有 7 題/); ACT.earAgain(); assert.equal(c("x").qs.length, 7); ACT.earPlay(); p.uttered.at(-1).onstart({}); ACT.earPick(`1.1:${d.p2[0].a}`); ACT.earEnd(); assert.match(p.quiz(), /答對 1 題，共 1 題/); assert.equal(Object.values(p.get("listen").q).filter(x => !x.k).length, 6); assert.deepEqual(Object.keys(store), ["vocab.listen"], "不影響其他紀錄");
  },
  "多益聽力：模擬整回照順序、每段只播一次、自動接下一段，中途離開再接著做，交卷後才對答案": async () => {
    const store = {}; let p = await earing(store), d = earSets()[0], qs = [...d.p2, ...d.p3.flatMap(s => s.qs), ...d.p4.flatMap(s => s.qs)], a = id => qs[id.split(".")[1] - 1].a, heard = [], n = 0; p.app.ACT.earOpen("f1"); assert.equal(p.app.TALK.on, false, "由使用者按開始"); assert.match(p.els["#earPanel"]?.innerHTML || p.quiz(), /開始/); p.app.ACT.earPlay();
    const cur = () => p.get("listen").cur.f1, watch = () => { const {app} = p, x = app.TALK.list[app.TALK.i]; if (x.t && x.say !== "作答時間") heard.push(x.t); const c = cur(); if (x.ms >= 5000) { for (const id of app.earPages(c.qs)[c.i]) if (c.picks[id] === undefined && !["1.3", "1.94"].includes(id)) { app.ACT.earPick(`${id}:${id === "1.30" ? (a(id) + 1) % 4 : a(id)}`); n++; } assert.equal(app.TALK.on, true, "作答不打斷"); assert.doesNotMatch(p.quiz(), /正確答案|答對了|答錯了|逐字稿/); app.ACT.earPlay(); assert.equal(app.TALK.i > 0, false); } return c.i; };
    // 播完之後不能重播：畫面沒有按鈕
    earTo(p, () => { const x = p.app.TALK.list[p.app.TALK.i]; if (x.heard) return true; heard.push(x.t); return false; }); fireTimer(p); assert.match(p.els["#earPanel"].innerHTML, /作答時間/); assert.doesNotMatch(p.els["#earPanel"].innerHTML, /earPlay/); p.app.ACT.earPick("1.1:" + a("1.1")); assert.equal(p.uttered.at(-1).rate, 1);
    assert.equal(cur().i, 0); fireTimer(p); assert.equal(cur().i, 1, "自動接下一題"); assert.ok(p.app.TALK.on); assert.equal(p.said.at(-1), "Number 2");
    // 第 2 題播到一半離開，重開以後從這一題的開頭播；播完才離開的不重播
    p.uttered.at(-1).onstart({}); p.uttered.at(-1).onend({}); p.ctx.location.hash = "#today"; p.on.hashchange.forEach(f => f()); assert.equal(p.app.TALK.on, false); p = await earing(store, "2026-01-12"); assert.match(p.quiz(), /做到一半：已答 1 題/); p.app.ACT.earOpen("f1"); assert.equal(p.app.TALK.on, false); assert.match(p.quiz(), /2 \/ 94/); assert.match(p.quiz(), /接著播放/); p.app.ACT.earPick("1.2:0"); assert.equal(cur().picks["1.2"], undefined); p.app.ACT.earPlay(); assert.equal(p.said[0], "Number 2");
    earTo(p, () => p.app.TALK.list[p.app.TALK.i].ms === 5000); p.app.ACT.earPick("1.2:" + a("1.2")); p.app.ACT.earHome(); p = await earing(store, "2026-01-13"); p.app.ACT.earOpen("f1"); assert.doesNotMatch(p.quiz(), /data-act="earPlay"/, "已經播完的不能重播"); assert.match(p.quiz(), /不等了，下一題/); p.app.ACT.earNext(); assert.equal(cur().i, 2); assert.ok(p.app.TALK.on);
    const played = []; for (let i = 0; i < 5000 && p.app.P.ear.view === "play"; i++) { const {app} = p, x = app.TALK.list[app.TALK.i], c = cur(); if (x.t) { played.push(x.t); const u = p.uttered.at(-1); u.onstart({}); u.onend({}); } else { if (x.ms >= 5000) { for (const id of app.earPages(c.qs)[c.i]) if (cur().picks[id] === undefined && !["1.3", "1.94"].includes(id)) app.ACT.earPick(`${id}:${id === "1.30" ? (a(id) + 1) % 4 : a(id)}`); assert.ok(app.TALK.on, "作答不打斷"); assert.doesNotMatch(p.quiz(), /正確答案|答對了|答錯了|逐字稿/); } fireTimer(p); } }
    const lines = [...d.p2.slice(2).flatMap((q, i) => [`Number ${i + 3}`, ...p.app.talkCut(q.q, {an: true}), ...q.opts.flatMap((o, k) => ["ABC"[k], ...p.app.talkCut(o[0], {an: true})])]), ...[...d.p3, ...d.p4].flatMap((s, i) => { const k = 26 + i * 3; return [`Questions ${k} through ${k + 2} refer to the following ${s.kind ?? "conversation"}.`, ...s.lines.flatMap(l => [...p.app.talkCut(l[1], {an: true})]), ...s.qs.flatMap((q, j) => [...p.app.talkCut(`Number ${k + j}. ${q.q}`, {an: true})])]; })]; assert.deepEqual(played, lines, "順序正確，每段只播一次");
    assert.match(p.quiz(), /全部播完了/); assert.match(p.quiz(), /有 2 題沒有作答，交卷後算答錯：第 3、94 題/); assert.equal(p.app.TALK.on, false); assert.deepEqual(p.get("listen").q, {}); p.app.ACT.earHome(); p = await earing(store, "2026-01-13"); assert.match(p.quiz(), /已答 92 題/); p.app.ACT.earOpen("f1"); assert.match(p.quiz(), /不等了|檢查作答/); p.app.ACT.earNext(); p.app.ACT.earEnd(); assert.match(p.quiz(), /答對 91 題，共 94 題/); assert.match(p.quiz(), /2 題沒有作答/);
    const sum = [...p.quiz().matchAll(/text-right">(\d+) \/ (\d+)</g)].map(m => +m[2]); assert.deepEqual(sum.slice(0, 3), [25, 39, 30]); assert.equal(sum.slice(3).reduce((x, y) => x + y), 94); const m = p.get("listen"); assert.deepEqual([m.done.f1.n, m.done.f1.best, m.cur.f1], [1, 91, undefined]);
    p.app.ACT.earLook("30"); assert.match(p.quiz(), /逐字稿和翻譯/); p.app.ACT.earPlay(); assert.ok(p.app.TALK.on, "交卷後可以重播"); p.app.ACT.earResult(); assert.equal(p.app.TALK.on, false); p.app.ACT.earRedo(); assert.deepEqual(p.get("listen").cur.x.qs, ["1.3", "1.30", "1.94"]); p.app.ACT.earHome(); p.app.ACT.earLast("f1"); assert.match(p.quiz(), /上次的結果/); p.app.ACT.earHome(); p.app.ACT.earOpen("f1"); p.app.ACT.earHome(); p.app.ACT.earAsk("f1"); assert.match(p.quiz(), /確定放棄做到一半的/); p.app.ACT.earDrop("f1"); assert.equal(p.get("listen").cur.f1, undefined);
  },
  "多益聽力播放失敗：中途失敗、沒有回應、被打斷、切到背景，都能從這一段重播，不算錯也不會跳過": async () => {
    const p = await earing(), {app} = p, now = () => p.uttered.at(-1), panel = () => p.els["#earPanel"].innerHTML, cur = () => p.get("listen").cur.f1; app.ACT.earOpen("f1"); app.ACT.earPlay();
    for (const [what, f, why] of [["失敗", () => now().onerror({error: "synthesis-failed"}), /播放失敗/], ["iPhone 沒有回應", () => fireTimer(p), /播放失敗/], ["唸到一半沒有回應", () => { now().onstart({}); fireTimer(p); }, /播放失敗/], ["被別的 App 打斷", () => now().onerror({error: "interrupted"}), /播放中斷了/], ["切到背景", () => { p.ctx.document.hidden = true; p.tick(); p.ctx.document.hidden = false; p.tick(); }, /播放中斷了/]]) {
      const u = now(); f(); assert.equal(app.TALK.on, false, what); assert.equal(waits(p), 0, what); assert.match(panel(), why, what); assert.match(panel(), /不算答錯/); assert.match(panel(), /data-act="earPlay"[^>]*>[\s\S]*重播這一題/, what); u.onend({}); assert.equal(app.TALK.on, false, "舊的通知不算數"); assert.deepEqual([cur().i, cur().heard, Object.keys(cur().picks).length], [0, undefined, 0], what); assert.deepEqual(p.get("listen").q, {}); app.render(); assert.match(p.quiz(), why); app.ACT.earPlay(); assert.ok(app.TALK.on); assert.equal(p.said.at(-1), "Number 1", "從這一段的開頭"); assert.doesNotMatch(panel(), /播放失敗|播放中斷/);
    }
    // 播完以後、作答時間被打斷：不重播，按下一題接著做
    earTo(p, () => app.TALK.list[app.TALK.i].ms === 5000); p.ctx.document.hidden = true; p.tick(); p.ctx.document.hidden = false; assert.match(panel(), /已經暫停。這一段已經播完/); assert.equal(cur().i, 0); app.ACT.earPick("1.1:0"); assert.equal(cur().picks["1.1"], 0); app.ACT.earNext(); assert.equal(cur().i, 1); assert.ok(app.TALK.on); app.ACT.earHome(); assert.equal(app.TALK.on, false);
    // 練習：自己按停止不算中斷；播到一半改速度就重播；網路語音失敗改用裝置內建的，還是男女分開
    app.ACT.earOpen("p1.3"); app.ACT.earPlay(); now().onstart({}); app.ACT.earStop(); assert.doesNotMatch(panel(), /中斷/); app.ACT.earPlay(); app.ACT.earSpeed("0.8"); assert.ok(app.TALK.on); assert.equal(app.TALK.i, 0); assert.equal(now().rate, 0.8); assert.equal(p.get("listen").rate, 0.8); app.ACT.mode("story"); assert.equal(app.TALK.on, false); assert.equal(app.TALK.ear, null);
    const net = await earing({}, "2026-01-10", {voices: [{lang: "en-US", name: "Google US English", localService: false}, {lang: "en-US", name: "Microsoft Zira", localService: true}, {lang: "en-US", name: "Microsoft David", localService: true}, {lang: "en-GB", name: "Google UK English Male", localService: false}]}); net.app.ACT.earOpen("p1.3"); net.app.ACT.earPlay(); assert.ok(["Microsoft Zira", "Microsoft David"].includes(net.uttered.at(-1).voice.name), "先用裝置內建的");
    const only = await earing({}, "2026-01-10", {voices: [{lang: "en-US", name: "Google US English", localService: false}, {lang: "en-GB", name: "Alex", localService: true}]}); only.app.ACT.earOpen("p1.4"); only.app.ACT.earPlay(); assert.equal(only.uttered[0].voice.name, "Google US English"); only.uttered[0].onerror({error: "network"}); assert.equal(only.said[1], only.said[0]); assert.equal(only.uttered[1].voice.name, "Alex"); assert.ok(only.app.TALK.on);
  },
  "多益聽力的聲音：兩種不同的聲音分男女，只有一種時用音調分開；沒有英文語音時說明原因，不能開始": async () => {
    const v = (name, lang = "en-US", localService = true) => ({name, lang, localService}), pick = async (voices, accent = "us") => { const p = await earing({"vocab.voice": JSON.stringify({accent, rate: "slow"})}, "2026-01-10", {voices}), {W, M} = {W: p.app.earVoice("W"), M: p.app.earVoice("M")}; return [W.v?.name, W.pitch, M.v?.name, M.pitch]; };
    assert.deepEqual(await pick([v("Microsoft Hanhan", "zh-TW"), v("Microsoft David"), v("Microsoft Zira")]), ["Microsoft Zira", 1, "Microsoft David", 1]); assert.deepEqual(await pick([v("Albert"), v("Samantha"), v("Fred"), v("Eddy (English (US))"), v("Daniel", "en-GB"), v("Moira", "en-IE")]), ["Samantha", 1, "Daniel", 1], "iPhone：不用機器人的聲音"); assert.deepEqual(await pick([v("Samantha"), v("Daniel", "en-GB"), v("Kate", "en-GB")], "uk"), ["Kate", 1, "Daniel", 1]);
    assert.deepEqual(await pick([v("Samantha")]), ["Samantha", 1, "Samantha", 0.7]); assert.deepEqual(await pick([v("David")]), ["David", 1.3, "David", 1]); assert.deepEqual(await pick([v("English United States"), v("English India", "en_IN")]), ["English United States", 1.3, "English India", 0.7]); assert.deepEqual(await pick([v("English United States")]), ["English United States", 1.3, "English United States", 0.7]); assert.deepEqual(await pick([v("English US"), v("en female")]), ["en female", 1, "English US", 0.7]); assert.deepEqual(await pick([]), [undefined, 1.3, undefined, 0.7]);
    for (const [opt, why] of [[{mute: true}, /不支援語音朗讀/], [{voices: [v("zh", "zh-TW")]}, /沒有英文語音/]]) { const p = await earing({}, "2026-01-10", opt); assert.match(p.quiz(), why); assert.match(p.quiz(), /有英文語音才能作答/); for (const m of p.quiz().matchAll(/<button[^>]*data-act="earOpen"[^>]*>/g)) assert.match(m[0], /disabled/); for (const key of ["f1", "p1.2", "x"]) p.app.ACT.earOpen(key); p.app.ACT.earAgain(); assert.equal(p.get("listen"), null); assert.match(p.quiz(), why); }
    // 清單是空的、播放也沒有聲音：不能作答，能再試
    const p = await earing({}, "2026-01-10", {voices: []}); p.app.ACT.earOpen("p1.2"); p.app.ACT.earPlay(); fireTimer(p); p.app.ACT.earPick("1.1:0"); assert.deepEqual(p.get("listen").cur["p1.2"].picks, {}); assert.match(p.els["#earPanel"].innerHTML, /播放失敗/);
    // 做到一半換到沒有語音的裝置
    const q = await earing(p.store, "2026-01-10", {voices: []}); q.app.ACT.earOpen("p1.2"); q.ctx.speechSynthesis.getVoices = () => [v("zh", "zh-TW")]; q.app.ACT.earPlay(); assert.match(q.els["#earPanel"].innerHTML, /沒有英文語音/); assert.equal(q.app.TALK.on, false);
  },
  "多益聽力：語音沒有開始就立刻結束，當作播放失敗，不會無聲跳過題目；只是沒通知開始的，照常作答": async () => {
    for (const key of ["f1", "p1.3"]) { const p = await earing(), {ACT, TALK} = p.app; ACT.earOpen(key); ACT.earPlay(); p.uttered.at(-1).onend({}); assert.equal(TALK.on, false); assert.match(p.els["#earPanel"].innerHTML, /播放失敗，沒有唸完[\s\S]*不算答錯/); assert.match(p.els["#earPanel"].innerHTML, /重播這一/); assert.equal(p.get("listen").cur[key].i, 0); assert.deepEqual(p.get("listen").cur[key].picks, {}); assert.equal(p.said.length, 1); ACT.earPlay(); assert.equal(TALK.on, true); p.uttered.at(-1).onstart({}); p.uttered.at(-1).onend({}); assert.equal(TALK.on, true, "重播後正常"); }
    const p = await earing(), {ACT, TALK} = p.app; ACT.earOpen("p1.2"); ACT.earPlay(); p.wait(p.said[0].length * 10 + 40); p.uttered.at(-1).onend({}); assert.equal(TALK.on, true); ACT.earPick("1.1:0"); assert.equal(p.get("listen").cur["p1.2"].picks["1.1"], 0);
  },
  "多益聽力：備份匯出再匯入、兩台合併、舊備份、有問題的備份、版本 61 互通；載入失敗可以再試；另一個分頁跟著更新": async () => {
    const plain = x => JSON.parse(JSON.stringify(x)), p = await earing(), {ACT} = p.app; assert.ok(!("listen" in p.app.backupData().data), "沒做過就不寫進備份"); ACT.earOpen("p1.2"); ACT.earPlay(); p.uttered.at(-1).onstart({}); ACT.earPick("1.1:0"); ACT.earHome(); ACT.earOpen("f1"); ACT.earPlay(); p.uttered.at(-1).onstart({}); ACT.earPick("1.1:1"); ACT.earHome(); const text = JSON.stringify(p.app.backupData()), d = p.get("listen"); assert.deepEqual(JSON.parse(text).data.listen, d);
    const q = open({}, "2026-01-10", {hash: "#backup"}); await q.app.readBackup(file(text)); assert.match(q.els["#v-backup"].innerHTML, /多益聽力[\s\S]*會新增或更新 1 題的對錯、0 份成績，並接上 2 份做到一半的/); q.app.ACT.backupApply(); assert.deepEqual(q.get("listen"), d); assert.equal(q.get("read"), null);
    const {parseBackup, mergeBackup} = open().app, bare = parseBackup(text); delete bare.data.listen; assert.deepEqual(plain(mergeBackup(plain(q.app.backupData().data), bare.data).data.listen), d, "舊備份沒有這項，保留這裡的");
    for (const bad of [[], {cur: {}, done: {}}, {...d, cur: {s1: d.cur.f1}}, {...d, cur: {f1: {...d.cur.f1, seen: ["x"]}}}, {...d, cur: {f1: {...d.cur.f1, heard: 3}}}, {...d, rate: 5}, {...d, q: {"1.1": {k: 2, at: 1}}}]) { const j = JSON.parse(text); j.data.listen = bad; assert.throws(() => parseBackup(JSON.stringify(j)), /聽力題/); }
    const scripts = compile(liveOf("1a8c93a"), "B, ACT, readBackup, backupData"), old = open({"vocab.score": '{"right":1,"total":2}'}, "2026-01-10", {hash: "#backup", scripts}); await old.app.readBackup(file(text)); assert.equal(old.app.B.bad, false, "版本 61 可以匯入新備份"); old.app.ACT.backupApply(); assert.ok(!old.app.B.bad); const back = open(p.store); await back.app.readBackup(file(JSON.stringify(old.app.backupData()))); assert.equal(back.app.B.bad, false); back.app.ACT.backupApply(); assert.deepEqual(back.get("listen"), d); assert.deepEqual(back.get("score"), {right: 1, total: 2});
    const broken = await earing({"vocab.listen": "{\"cur\":1}"}); assert.match(broken.quiz(), /還沒做過/);
    let off = true; const n = open({}, "2026-01-10", {hash: "#quiz", offline: f => off && f.startsWith("listen/")}); n.app.ACT.mode("ear"); await until(() => /聽力題沒有載入成功/.test(n.quiz())); off = false; n.app.ACT.earReload(); await until(() => /模擬整回/.test(n.quiz()));
    n.app.ACT.earOpen("f1"); n.store["vocab.listen"] = JSON.stringify({cur: {}, done: {f1: {n: 1, best: 40, at: 5, picks: {}}}, q: {}}); n.on.storage.forEach(f => f({key: "vocab.listen"})); assert.match(n.quiz(), /做過 1 次，最多答對 40 題/);
  },
  "升級：版本 61（1a8c93a）評分、標記、複習、背到一半、模擬題和閱讀做到一半的，升級後全部不變、接著做，備份互通": async () => {
    const names = "S, ACT, T, B, backupData, readBackup, get MQ() { return MQ; }, get MX() { return MX; }, get RQ() { return RQ; }", scripts = compile(liveOf("1a8c93a"), names), base = {...sample(), ...rated((w, i) => i % 5 + 1), "vocab.marks": JSON.stringify({ability: {k: 1, at: 5}, able: {k: 0, at: 6}}), "vocab.exam": '{"name":"多益","date":"2026-03-01"}'};
    const o = open(base, "2026-01-10", {scripts, hash: "#quiz"}); await settle(); const {ACT} = o.app; ACT.mode("mock"); await until(() => o.app.MQ); ACT.mockOpen("f1"); ACT.mockPick("1.1:0"); ACT.mockEnd(); ACT.mockHome(); ACT.mockTimed("f3"); for (let i = 1; i <= 4; i++) { ACT.mockPick(`3.${i}:${i % 4}`); ACT.mockStep("1"); } ACT.mode("read"); await until(() => o.app.RQ); ACT.readOpen("s1.1"); ACT.readStep("1"); ACT.readHome(); ACT.readTimed("f1"); ACT.readPick("1.1:2"); ACT.readHome(); const before = {...o.store}, text = JSON.stringify(o.app.backupData());
    const p = open(o.store, "2026-01-10", earOpt); await settle(); for (const v of ["words", "toeic", "wordbook", "quiz", "backup", "today", "quiz"]) { p.ctx.location.hash = "#" + v; p.on.hashchange.forEach(f => f()); await settle(); } for (const [m, re] of [["mock", /練單一題型/], ["read", /單獨練一組/], ["ear", /模擬整回/]]) { p.app.ACT.mode(m); await until(() => re.test(p.quiz())); } assert.deepEqual({...p.store}, before, "升級、每一頁都打開過，資料完全沒變"); assert.deepEqual(JSON.parse(JSON.stringify(p.app.backupData().data)), JSON.parse(text).data);
    p.app.ACT.earOpen("p1.2"); p.app.ACT.earPlay(); p.uttered.at(-1).onstart({}); p.app.ACT.earPick("1.1:0"); p.app.ACT.earHome(); const {["vocab.listen"]: l, ...rest} = p.store; assert.ok(l); assert.deepEqual(rest, before, "做聽力不影響其他紀錄"); p.app.ACT.mode("mock"); p.app.ACT.mockOpen("f3"); assert.match(p.quiz(), /5 \/ 46/); p.app.ACT.mode("read"); p.app.ACT.readOpen("f1"); assert.deepEqual(p.get("read").cur.f1.picks, {"1.1": 2}); p.app.ACT.readHome();
    const n = open({}, "2026-01-10"); await n.app.readBackup(file(text)); assert.equal(n.app.B.bad, false); n.app.ACT.backupApply(); const b61 = open({}, "2026-01-10", {scripts}); await b61.app.readBackup(file(JSON.stringify(p.app.backupData()))); assert.equal(b61.app.B.bad, false, b61.app.B.msg); b61.app.ACT.backupApply(); for (const k of ["toeic", "marks", "exam", "mock", "read", "book", "daily", "review"]) { assert.deepEqual(n.get(k), JSON.parse(before["vocab." + k]), k); assert.deepEqual(b61.get(k), p.get(k), "新備份匯入版本 61 " + k); }
  },
  "聽力第 2、3 回：首頁分開列出三回，弱點分析每個聽力題型都能排名；第 1 回都做過時，今日練習改出第 2、3 回": async () => {
    const d = earSets(); assert.equal(d.length, 3); const p = await earing(); assert.deepEqual([...p.quiz().matchAll(/data-act="earOpen" data-v="(p[^"]+)"/g)].map(m => m[1]), [1, 2, 3].flatMap(n => [2, 3, 4].map(k => `p${n}.${k}`))); assert.equal([...p.quiz().matchAll(/<h4[^>]*>第 [123] 回<\/h4>/g)].length, 6); p.app.ACT.earOpen("p3.4"); assert.match(p.quiz(), /第 3 回 Part 4 練習/); assert.equal(p.get("listen").cur["p3.4"].qs[0], "3.65");
    const all = [...planBank().values()].filter(x => x.store === "listen"); assert.equal(all.length, 282); const old = +new Date("2026-01-05T10:00:00"), done = (k, l) => ({"vocab.listen": JSON.stringify({cur: {}, done: {}, q: Object.fromEntries(l.map((x, i) => [x.id, {k, at: old + i}]))})});
    const w = await planning(done(0, all)); assert.equal([...w.quiz().split("聽力的題型</h3>")[1].split("</table>")[0].matchAll(/題數還不夠/g)].length, 0, "每種題型都至少 8 題");
    const q = await planning(done(1, all.filter(x => x.id.startsWith("1.")))); for (const min of [10, 20, 30]) { const l = q.app.planMake(min).steps.filter(x => x.src === "ear").flatMap(x => x.qs); assert.ok(l.length); assert.ok(l.every(id => /^[23]\./.test(id)), l.join()); }
  },
  "閱讀第 2、3 回：首頁分開列出三回，名稱有回數；每一組都能做、標出答案；弱點分析每種題型都能排名，第 1 回都做過時今日練習改出第 2、3 回": async () => {
    const d = readSets(); assert.equal(d.length, 3); const p = await reading(), {ACT} = p.app, h = p.quiz(); assert.deepEqual([...h.matchAll(/data-act="readOpen" data-v="(s[^"]+)"/g)].map(m => m[1]), [1, 2, 3].flatMap(n => Array.from({length: 15}, (_, i) => `s${n}.${i + 1}`))); assert.equal([...h.matchAll(/<h4[^>]*>第 [123] 回<\/h4>/g)].length, 6); assert.deepEqual([...h.matchAll(/data-act="readTimed" data-v="(f\d)"/g)].map(m => m[1]), ["f1", "f2", "f3"]);
    for (const r of d.slice(1)) { let no = 0; for (const [i, s] of r.sets.entries()) { const key = `s${r.read}.${i + 1}`, ids = s.qs.map(() => `${r.read}.${++no}`); ACT.readOpen(key); assert.deepEqual([...p.app.RX.cur[key].qs], ids); assert.ok(p.quiz().includes(`第 ${r.read} 回 第 ${i + 1} 組　題目`)); ACT.readTab("q"); for (const [k, id] of ids.entries()) ACT.readPick(`${id}:${s.qs[k].a}`);
      assert.doesNotMatch(p.quiz(), /答對了|答錯了|正確答案|<mark|中文翻譯|題型：/); ACT.readStep("1"); assert.match(p.quiz(), new RegExp(`答對 ${ids.length} 題，共 ${ids.length} 題`)); assert.ok(p.quiz().includes(`第 ${r.read} 回 第 ${i + 1} 組`));
      for (const [k, q] of s.qs.entries()) for (const [j, [n, t]] of q.at.entries()) { ACT.readFind(`${n}|${ids[k]}-${j}`); const m = [...p.quiz().matchAll(/<mark tabindex="-1" data-ev="([^"]+)">(.*?)<\/mark>/g)].find(m => m[1].split(" ").includes(`${ids[k]}-${j}`)); assert.ok(m, `${ids[k]} ${t}`); assert.equal(m[2].replace(/<\/?b>/g, ""), esc(t)); } ACT.readHome(); } assert.equal(no, 54); }
    ACT.readTimed("f3"); ACT.readPick("3.1:0"); ACT.readCheck(); assert.match(p.quiz(), /第 3 回　檢查作答/); ACT.readEnd(); assert.match(p.quiz(), /共 54 題/); assert.match(p.quiz(), /第 3 回 第 15 組/); ACT.readHome(); assert.deepEqual(Object.keys(p.get("read").done).filter(k => k[0] === "f"), ["f3"]);
    const all = [...planBank().values()].filter(x => x.store === "read"); assert.equal(all.length, 162); const old = +new Date("2026-01-05T10:00:00"), done = (k, l) => ({"vocab.read": JSON.stringify({cur: {}, done: {}, q: Object.fromEntries(l.map((x, i) => [x.id, {k, at: old + i}]))})});
    const w = await planning(done(0, all)); assert.equal([...w.quiz().split("閱讀的題型</h3>")[1].split("</table>")[0].matchAll(/題數還不夠/g)].length, 0, "每種題型都至少 8 題");
    const q = await planning(done(1, all.filter(x => x.id.startsWith("1.")))); let n = 0; for (const min of [10, 20, 30]) { const l = q.app.planMake(min).steps.filter(x => x.src === "read").flatMap(x => x.qs); n += l.length; assert.ok(l.every(id => /^[23]\./.test(id)), l.join()); } assert.ok(n);
  },
  "弱點分析：用固定的紀錄，和人工算的答對率相同；同名的題型分開，不到 8 題不排名，最弱 3 項在最上面": async () => {
    // 人工算：文法詞性 10 題錯 4 = 60%、介系詞 8 題錯 2 = 75%、連接詞 7 題全錯（不夠）；閱讀細節 10 題錯 5 = 50%、主旨 5 題全錯（不夠）；聽力細節 8 題錯 1 = 88%、主旨 10 題錯 1 = 90%
    const store = planQ({mock: [["詞性", 10, 4], ["介系詞", 8, 2], ["連接詞", 7, 7]], read: [["細節", 10, 5], ["主旨", 5, 5]], listen: [["細節", 8, 1], ["主旨", 10, 1]]}), p = await planning(store), row = (name, h) => { const i = p.quiz().indexOf(`${h}的題型</h3>`), t = p.quiz().slice(i).split("</table>")[0].split("<tr").find(x => x.includes(`>${name}<span`)); return [...t.matchAll(/<td[^>]*>(.*?)<\/td>/g)].map(m => m[1].replace(/<[^>]+>/g, "")); };
    assert.deepEqual(row("詞性", "文法"), ["10 / 57", "4", "60%"]); assert.deepEqual(row("介系詞", "文法"), ["8 / 35", "2", "75%"]); assert.deepEqual(row("連接詞", "文法"), ["7 / 34", "7", "題數還不夠"]); assert.deepEqual(row("細節", "閱讀"), ["10 / 54", "5", "50%"]); assert.deepEqual(row("主旨", "閱讀"), ["5 / 19", "5", "題數還不夠"]); assert.deepEqual(row("細節", "聽力"), ["8 / 90", "1", "88%"]); assert.deepEqual(row("主旨", "聽力"), ["10 / 36", "1", "90%"]); assert.deepEqual(row("單字", "文法"), ["0 / 57", "0", "題數還不夠"]);
    const top = p.quiz().split("</ol>")[0]; assert.deepEqual([...top.matchAll(/text-xl font-bold">([^<]+)</g)].map(m => m[1]), ["閱讀　細節", "文法　詞性", "文法　介系詞"]); assert.ok(p.quiz().indexOf("最弱的題型") < p.quiz().indexOf("各 Part")); assert.equal([...top.matchAll(/data-act="weakGo"/g)].length, 3); assert.match(top, /答對率 <b[^>]*>50%<\/b>　做過 10 題，錯 5 題/);
    // 各 Part：從題庫檔案另外算一次
    const all = planBank(), q = {mock: p.get("mock").q, read: p.get("read").q, listen: p.get("listen").q}; for (let n = 2; n <= 7; n++) { const l = [...all.values()].filter(x => x.part === n), did = l.filter(x => q[x.store][x.id]), bad = did.filter(x => !q[x.store][x.id].k); const t = p.quiz().split("各 Part")[1].split("</table>")[0].split("<tr").find(x => x.includes(`>Part ${n}<`)); assert.deepEqual([...t.matchAll(/<td[^>]*>(.*?)<\/td>/g)].map(m => m[1].replace(/<[^>]+>/g, "")).slice(0, 2), [`${did.length} / ${l.length}`, String(bad.length)], "Part " + n); }
    assert.match(p.quiz(), /每題只保存最近一次的結果/); assert.match(p.quiz(), /不是歷次的平均/); assert.match(p.quiz(), /不換算多益分數/); assert.deepEqual(p.store, {...store}, "看分析不會寫入任何資料");
    // 全對的不算弱點；題庫裡沒有的題號不算；沒有紀錄時說明
    const good = await planning(planQ({mock: [["詞性", 10, 0]]})); assert.match(good.quiz(), /最近一次都答對了/); assert.doesNotMatch(good.quiz(), /weakGo/); const gone = await planning({"vocab.mock": JSON.stringify({cur: {}, done: {}, q: {"99.1": {k: 0, at: 1}}})}); assert.match(gone.quiz(), /還沒有作答紀錄/); const few = await planning(planQ({mock: [["詞性", 3, 3]]})); assert.match(few.quiz(), /還沒有做過 8 題以上的題型/); assert.doesNotMatch(few.quiz(), /weakGo/);
  },
  "弱點分析：「練這個」先出做錯的，再出還沒做過的，只有這個題型；可以接著練，做完有結果，不動其他做到一半的": async () => {
    const store = planQ({mock: [["詞性", 10, 4]], read: [["細節", 10, 5]], listen: [["細節", 9, 3]]}); { const m = JSON.parse(store["vocab.mock"]); m.cur.t0 = {at: 5, qs: ["1.1", "1.2"], picks: {}, i: 1}; store["vocab.mock"] = JSON.stringify(m); } const p = await planning(store), all = planBank(), bad = Object.entries(p.get("mock").q).filter(x => !x[1].k).sort((a, b) => a[1].at - b[1].at).map(x => x[0]);
    await p.app.ACT.weakGo("mock|詞性"); let s = p.get("plan").cur.weak; assert.equal(p.app.P.mode, "mock"); assert.deepEqual(s.steps[0].qs.slice(0, 4), bad, "做錯的在最前面，最早答錯的先"); assert.ok(s.steps[0].qs.filter(id => all.get("mock" + id).t === "詞性").length >= 10); for (const id of s.steps[0].qs) if (all.get("mock" + id).part === 5) assert.equal(all.get("mock" + id).t, "詞性");
    p.app.ACT.mockPick(`${bad[0]}:${all.get("mock" + bad[0]).a}`); assert.equal(p.get("mock").q[bad[0]].k, 1); p.app.ACT.mockHome(); assert.match(p.quiz(), /接著練/); await p.app.ACT.weakGo("mock|詞性"); assert.equal(p.get("plan").cur.weak.at, s.at); assert.equal(p.get("plan").cur.weak.steps[0].picks[bad[0]], all.get("mock" + bad[0]).a); p.app.ACT.mockEnd(); assert.match(p.quiz(), /答對 1 題，共 1 題/); assert.match(p.quiz(), /還有 \d+ 題沒做，不算答錯/); assert.deepEqual(p.get("mock").cur, {t0: {at: 5, qs: ["1.1", "1.2"], picks: {}, i: 1}}, "原本做到一半的不變"); p.app.ACT.planHome("weak"); assert.match(p.quiz(), /弱點分析/);
    for (const id of ["read|細節", "ear|細節"]) { await p.app.ACT.weakGo(id); s = p.get("plan").cur.weak; assert.equal(s.type, id); unsplit(s, all); assert.ok(s.steps.every(x => x.src === id.split("|")[0])); assert.equal(p.app.P.mode, id.split("|")[0]); p.app.ACT.mode("weak"); }
  },
  "今天練什麼：沒有紀錄時每個 Part 都有；作答照原本的規則寫回，不影響各回最高分；做完有各題型結果和建議": async () => {
    const all = planBank(); for (const min of [10, 20, 30]) { const p = await planning({}, "2026-01-10"); p.app.ACT.planMin(String(min)); await p.app.ACT.planNew(); const s = p.get("plan").cur.day; assert.deepEqual([...new Set(s.steps.flatMap(x => x.qs.map(id => all.get(x.src + id).part)))].sort(), [2, 3, 4, 5, 6, 7], min + " 分鐘"); unsplit(s, all); assert.ok(s.est >= min - 2 && s.est <= min + 3, `${min}：${s.est}`); assert.match(p.quiz(), /分成 \d 個部分/); assert.equal(p.get("plan").min, min); }
    const p = await planning({"vocab.mock": JSON.stringify({cur: {}, done: {f1: {n: 2, best: 40, at: 5, picks: {}}}, q: {}})}); p.ctx.location.hash = "#today"; await p.app.ACT.planNew(); assert.equal(p.ctx.location.hash, "#quiz"); const s = p.get("plan").cur.day; assert.deepEqual(["mock", "read", "listen"].map(k => Object.keys(p.get(k)?.q ?? {}).length), [0, 0, 0], "還沒作答不寫入");
    const wrong = new Set(s.steps.map(x => x.src + x.qs[0])); doPlan(p, all, (k) => wrong.has(k)); const ids = s.steps.flatMap(x => x.qs.map(id => x.src + id)), q = {mock: p.get("mock").q, read: p.get("read").q, ear: p.get("listen").q}; assert.equal(Object.values(q).reduce((n, x) => n + Object.keys(x).length, 0), ids.length); for (const k of ids) { const x = all.get(k); assert.equal(q[x.src][x.id].k, +!wrong.has(k), k); }
    assert.deepEqual(p.get("mock").done, {f1: {n: 2, best: 40, at: 5, picks: {}}}); for (const k of ["read", "listen"]) assert.deepEqual([p.get(k).done, p.get(k).cur], [{}, {}]); assert.match(p.quiz(), new RegExp(`答對 ${ids.length - wrong.size} 題，共 ${ids.length} 題`)); assert.match(p.quiz(), /下次建議/); assert.match(p.quiz(), new RegExp(`這次答錯的 ${wrong.size} 題，之後會優先再出`)); assert.equal([...p.quiz().matchAll(/text-right">(\d+) \/ (\d+)</g)].reduce((n, m) => n + +m[2], 0), ids.length);
    // 從結果看解說，再回到結果；重新整理後從今日頁也看得到
    for (const [i, x] of s.steps.entries()) { p.app.ACT.planLook("day|" + i); assert.equal(p.app.P.mode, x.src); assert.match(p.quiz(), /回結果/); assert.doesNotMatch(p.quiz(), /Redo/); p.app.ACT.planResult("day"); assert.match(p.quiz(), /下次建議/); }
    const r = open(p.store, "2026-01-10", earOpt); await until(() => /今天練什麼/.test(r.today())); assert.match(r.today(), /今天做完一份了/); await r.app.ACT.planLast(); assert.match(r.quiz(), /下次建議/); assert.equal(JSON.stringify(r.app.backupData().data.plan), r.store["vocab.plan"]);
  },
  "今天練什麼的挑題：做錯的先出、再來弱點題型、最後是沒做過的；同一組不拆開，今天做過的不出": async () => {
    const all = planBank(), old = +new Date("2026-01-05T10:00:00"), p = await planning(planQ({mock: [["詞性", 10, 4], ["介系詞", 8, 2]], read: [["細節", 10, 5]], listen: [["細節", 9, 3]]}, old)), q = k => p.get(k === "ear" ? "listen" : k)?.q ?? {}, weak = p.app.weakStats().weak.map(r => r.id);
    for (const min of [10, 20, 30]) { const s = p.app.planMake(min); unsplit(s, all); for (const src of ["mock", "read", "ear"]) { // 每一類裡：分成一組一組，看順序
        const units = groups(s.steps.filter(x => x.src === src).flatMap(x => [...x.qs]), src, all), tier = units.map(u => u.some(id => q(src)[id]?.k === 0) ? 0 : u.some(id => weak.includes(`${src}|${all.get(src + id).t}`)) ? 1 : 2); assert.deepEqual(tier, [...tier].sort(), `${min} ${src}：${tier}`); if (units.length) assert.equal(tier[0], 0, src + " 第一個是做錯的"); for (const u of units) assert.ok(u.some(id => q(src)[id]?.k !== 1), "全部答對的不再出"); } }
    const few = await planning(planQ({mock: [["詞性", 3, 3]]}, old)), s = few.app.planMake(10); assert.deepEqual([...s.steps.find(x => x.src === "mock")?.qs.slice(0, 3) ?? []].length, 3); assert.ok(s.steps.some(x => x.src === "ear"), "紀錄很少：也有聽力");
    // 今天剛做過的（不管對錯）不出，整組都不出
    const now = +new Date("2026-01-10T08:00:00"), t = await planning(planQ({mock: [["詞性", 20, 20]], read: [["細節", 54, 54]], listen: [["細節", 90, 90]]}, now)), done = new Set(["mock", "read", "listen"].flatMap(k => Object.keys(t.get(k).q).map(id => (k === "listen" ? "ear" : k) + id))); for (const min of [10, 20, 30]) for (const x of t.app.planMake(min).steps) for (const id of x.qs) assert.ok(!done.has(x.src + id), id);
    t.setDay("2026-01-11"); assert.ok(t.app.planMake(10).steps.some(x => x.qs.some(id => done.has(x.src + id))), "隔天就會再出");
  },
  "今天練什麼：全部答對、全部答錯、題目快用完、題目用完，都照實說明，不用重複的題目湊數": async () => {
    const all = planBank(), old = +new Date("2026-01-05T10:00:00"), fill = (k, but = () => false) => { const o = {}; for (const n of ["mock", "read", "listen"]) o["vocab." + n] = JSON.stringify({cur: {}, done: {}, q: Object.fromEntries([...all.values()].filter(x => x.store === n && !but(x)).map((x, i) => [x.id, {k, at: old + i}]))}); return o; };
    const right = await planning(fill(1)); await right.app.ACT.planNew(); assert.match(right.quiz(), /沒有可以出的題目/); assert.match(right.quiz(), /最近一次都答對了，或是這幾天剛練過/); assert.equal(right.get("plan"), null, "沒有題目就不存");
    const bad = await planning(fill(0)); for (const min of [10, 20, 30]) { const s = bad.app.planMake(min); unsplit(s, all); assert.ok(s.est >= min - 2 && s.est <= min + 2); assert.ok(s.steps.some(x => x.src === "ear") && s.steps.some(x => x.src !== "ear")); } const l = bad.app.planMake(30); assert.deepEqual([...l.steps.find(x => x.src === "mock").qs].slice(0, 2), ["1.1", "1.2"], "最早答錯的先");
    const left = new Set(["mock6.1", "mock6.2", "mock6.3"]), end = await planning(fill(1, x => left.has(x.src + x.id))); await end.app.ACT.planMin("30"); await end.app.ACT.planNew(); const s = end.get("plan").cur.day; assert.deepEqual(s.steps.map(x => x.qs), [["6.1", "6.2", "6.3"]]); assert.match(end.quiz(), /能出的題目只有 3 題，大約 2 分鐘，不到 30 分鐘/); 
    const noEar = await planning(fill(1, x => x.store !== "listen")); const n = noEar.app.planMake(20); assert.ok(n.steps.length && n.steps.every(x => x.src !== "ear")); assert.match(n.notes.join(), /這次沒有聽力/); assert.ok(n.est >= 18, "時間給其他的");
  },
  "今天練什麼：沒有英文語音改出閱讀和文法並說明；做到一半才沒有聲音，可以換掉還沒做的聽力": async () => {
    const all = planBank(); for (const [opt, why] of [[{mute: true}, /不支援語音朗讀/], [{voices: [{lang: "zh-TW", name: "zh", localService: true}]}, /沒有英文語音/]]) { const p = await planning({}, "2026-01-10", opt); p.ctx.location.hash = "#today"; p.app.render(); await until(() => /今天練什麼/.test(p.today())); assert.match(p.today(), why); assert.match(p.today(), /只會出閱讀和文法/); await p.app.ACT.planNew(); const s = p.get("plan").cur.day; assert.deepEqual([...new Set(s.steps.flatMap(x => x.qs.map(id => all.get(x.src + id).part)))].sort(), [5, 6, 7]); assert.match(p.quiz(), why); assert.match(p.quiz(), /改出閱讀和文法，沒有聽力/); }
    // 語音清單是空的：等 1.5 秒；晚一點才載入的就照常出聽力
    for (const late of [false, true]) { const p = await planning({}, "2026-01-10", {voices: []}), job = p.app.ACT.planNew(); await until(() => [...p.timers.values()].some(t => t.ms === 1500)); if (late) p.ctx.speechSynthesis.getVoices = () => earOpt.voices; [...p.timers.values()].find(t => t.ms === 1500).f(); await job; assert.equal(p.get("plan").cur.day.steps.some(x => x.src === "ear"), late); if (!late) assert.match(p.quiz(), /沒有可以用的語音/); }
    // 播放失敗：播放列有按鈕，換成閱讀和文法，做過的保留
    const p = await planning(); await p.app.ACT.planNew(); p.app.ACT.planGo("day"); while (p.app.P.mode !== "ear") stepPlan(p, all, () => false); const before = p.get("plan").cur.day, i = before.steps.findIndex(x => !x.end); p.app.ACT.earPlay(); p.uttered.at(-1).onerror({error: "synthesis-failed"}); assert.match(p.els["#earPanel"].innerHTML, /data-act="planSwap"/); stepPlan(p, all, () => false); const seen = p.get("plan").cur.day.steps[i].seen; assert.ok(seen.length); p.app.ACT.planSwap("day"); const s = p.get("plan").cur.day; assert.ok(s.steps.filter(x => x.src === "ear").every(x => x.end)); assert.deepEqual(s.steps.filter(x => x.src === "ear").flatMap(x => x.qs), [...before.steps.slice(0, i).filter(x => x.src === "ear").flatMap(x => x.qs), ...seen]); unsplit(s, all, true); assert.notEqual(p.app.P.mode, "ear"); doPlan(p, all, () => false); assert.match(p.quiz(), /下次建議/);
    // 換到沒有語音的裝置接著做
    const a = await planning(); await a.app.ACT.planNew(); a.app.ACT.planGo("day"); const q = await planning(a.store, "2026-01-10", {voices: [{lang: "zh-TW", name: "zh"}]}); await q.app.ACT.planOpen("day"); for (let n = 0; n < 200 && q.app.P.mode !== "plan"; n++) stepPlan(q, all, () => false); assert.match(q.quiz(), /現在不能做聽力/); q.app.ACT.planSwap("day"); doPlan(q, all, () => false); assert.match(q.quiz(), /下次建議/);
  },
  "今天練什麼：做到一半離開、關掉重開、跨日，都能接著做；換新的要再確認；時間會記住": async () => {
    const all = planBank(), p = await planning(); await p.app.ACT.planNew(); p.app.ACT.planGo("day"); for (let i = 0; i < 4; i++) stepPlan(p, all, () => false); const s = p.get("plan").cur.day; let q = open(p.store, "2026-01-10", earOpt); await until(() => /今天練什麼/.test(q.today())); const before = {...q.store}, at = [/今日待複習|第 1 輪|NGSL/, /今天練什麼/, /學習統計/].map(r => q.today().search(r)); assert.ok(at[1] > at[0] && at[1] < at[2], "在每日一輪下面、統計上面"); assert.match(q.today(), /做到一半：已答 \d+ \/ \d+ 題/);
    q.setDay("2026-01-12"); q.tick(); await until(() => /1\/10 的練習還沒做完/.test(q.today())); assert.match(q.today(), /接著做/); assert.match(q.today(), /換新的/); assert.deepEqual({...q.store}, before, "跨日不會自己改掉"); await q.app.ACT.planOpen("day"); assert.deepEqual(q.get("plan").cur.day, s, "接著做同一份"); doPlan(q, all, () => false); assert.equal(q.get("plan").cur.day, undefined); assert.equal(q.get("plan").last.day.at, s.at);
    q = open({...before}, "2026-01-12", earOpt); await until(() => /今天練什麼/.test(q.today())); q.app.ACT.planAsk(); assert.match(q.today(), /確定換新的/); assert.deepEqual({...q.store}, before); q.app.ACT.planAsk("no"); assert.doesNotMatch(q.today(), /確定換新的/); q.app.ACT.planAsk(); q.app.ACT.planMin("20"); assert.match(q.today(), /data-v="20" aria-pressed="true"/); await q.app.ACT.planNew(); assert.equal(q.get("plan").cur.day.min, 20); assert.notEqual(q.get("plan").cur.day.at, s.at); for (const k of ["mock", "read", "listen"]) assert.equal(q.store["vocab." + k], before["vocab." + k], "已經對過答案的紀錄保留");
    const r = open(q.store, "2026-01-13", earOpt); await until(() => /今天練什麼/.test(r.today())); r.app.ACT.planAsk(); assert.match(r.today(), /data-v="20" aria-pressed="true"/);
    // 題庫載入失敗可以再試，做到一半的不會不見
    let off = true; const n = open({...before}, "2026-01-12", {...earOpt, offline: f => off && f.startsWith("read/")}); await n.app.ACT.planOpen("day"); assert.match(n.quiz(), /題目沒有載入成功/); off = false; await n.app.ACT.planReload(); assert.deepEqual(n.get("plan").cur.day, s); assert.notEqual(n.app.P.mode, "plan");
  },
  "模擬 14 天：每天做一份今日練習，題目不會一直重複，聽力和閱讀都有出現": async () => {
    const all = planBank(); for (const [min, rate] of [[10, 0], [10, .25], [20, .25], [10, 1], [20, 1]]) {
      const p = await planning({"vocab.plan": JSON.stringify({min, cur: {}, last: {}})}, "2026-01-10"), times = {}, days = []; let r = 7; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647;
      for (let d = 0; d < 14; d++) { p.setDay(p.app.addDays("2026-01-10", d)); const can = Object.fromEntries([["ear", "listen"], ["read", "read"]].map(([src, k]) => [src, [...all.values()].some(x => x.src === src && !p.get(k)?.q[x.id])])); await p.app.ACT.planNew(); const s = p.get("plan").cur.day; assert.ok(s, `${min} 分鐘、答錯 ${rate}，第 ${d + 1} 天沒有題目`); unsplit(s, all); const ids = s.steps.flatMap(x => x.qs.map(id => x.src + id)); if (d) { const y = days.at(-1).ids, again = ids.filter(k => y.includes(k)).length; assert.ok(again <= ids.length * .75, `第 ${d + 1} 天有 ${again} / ${ids.length} 題和前一天相同`); } ids.forEach(k => times[k] = (times[k] ?? 0) + 1); days.push({can, notes: s.notes.join(), ids, srcs: new Set(s.steps.map(x => x.src)), first: s.steps[0].src === "ear", est: s.est}); doPlan(p, all, () => rnd() < rate); assert.match(p.quiz(), /下次建議/); }
      const name = `${min} 分鐘、答錯 ${rate}`, max = Math.max(...Object.values(times)); if (process.argv[2]?.startsWith("模擬 14")) console.log(name, "最多重複", max, "不同的題目", Object.keys(times).length, "每天", days.map(d => `${d.ids.length}題${[...d.srcs].map(s => s[0]).join("")}`).join(" "));
      for (const [i, d] of days.entries()) { assert.ok(d.srcs.has("ear") || !d.can.ear && /沒有聽力|不到 \d+ 分鐘/.test(d.notes), `${name}：第 ${i + 1} 天沒有聽力`); assert.ok(d.srcs.size > 0); if (i) assert.ok(d.srcs.has("read") || days[i - 1].srcs.has("read") || !days[i - 1].can.read || !d.can.read, `${name}：第 ${i}、${i + 1} 天都沒有閱讀`); if (i && d.srcs.has("ear") && days[i - 1].srcs.has("ear") && d.srcs.size > 1 && days[i - 1].srcs.size > 1) assert.notEqual(d.first, days[i - 1].first, "輪流先開始"); }
      assert.ok(days.slice(0, min === 10 ? 11 : 4).every(d => d.srcs.has("ear")), name + "：題目還夠時每天都有聽力");
      if (!rate) assert.equal(max, 1, "都答對就不重複"); else assert.ok(max <= 4, `${name}：有題目出了 ${max} 次`);
    }
  },
  "今日練習的備份：匯出再匯入、兩台合併、舊備份、有問題的備份；匯入時正在練習也不會蓋掉": async () => {
    const plain = x => JSON.parse(JSON.stringify(x)), all = planBank(), p = await planning(); assert.ok(!("plan" in p.app.backupData().data), "沒用過就不寫進備份"); await p.app.ACT.planNew(); p.app.ACT.planGo("day"); for (let i = 0; i < 3; i++) stepPlan(p, all, () => true); const text = JSON.stringify(p.app.backupData()), d = p.get("plan"); assert.deepEqual(JSON.parse(text).data.plan, d);
    const q = open({}, "2026-01-10", {hash: "#backup"}); await q.app.readBackup(file(text)); assert.match(q.els["#v-backup"].innerHTML, /今日練習[\s\S]*會接上 1 份做到一半的/); q.app.ACT.backupApply(); for (const k of ["plan", "mock", "read", "listen"]) assert.deepEqual(q.get(k), p.get(k), k);
    const {parseBackup, mergeBackup} = open().app, bare = parseBackup(text); delete bare.data.plan; assert.deepEqual(plain(mergeBackup(plain(q.app.backupData().data), bare.data).data.plan), d, "舊備份沒有這項，保留這裡的"); const mine = {min: 30, cur: {day: {...d.cur.day, at: 9}}, last: {}}; assert.deepEqual(plain(mergeBackup({...plain(open().app.backupData().data), plan: mine}, parseBackup(text).data).data.plan), mine, "這裡做到一半的優先"); const after = {cur: {}, last: {day: {...d.cur.day, done: d.cur.day.at + 9}}}; assert.deepEqual(plain(mergeBackup({...plain(open().app.backupData().data), plan: after}, parseBackup(text).data).data.plan).cur, {}, "之後已經做完的，不接回舊的");
    const run = d.cur.day; for (const bad of [[], {cur: {}}, {...d, min: 15}, {...d, cur: {f1: run}}, {...d, cur: {day: {...run, steps: []}}}, {...d, cur: {day: {...run, on: "x"}}}, {...d, cur: {day: {...run, steps: [{...run.steps[0], src: "x"}]}}}, {...d, last: {day: run}}, {...d, bal: {ear: "1"}}, {...d, again: {"ear1.1": 0}}]) { const j = JSON.parse(text); j.data.plan = bad; assert.throws(() => parseBackup(JSON.stringify(j)), /今日練習/); }
    const broken = await planning({"vocab.plan": "{\"cur\":1}"}); await broken.app.ACT.planNew(); assert.ok(broken.get("plan").cur.day, "壞掉的紀錄當作沒有");
    // 正在練習時到備份頁匯入別台的紀錄，再回來
    const r = await planning(); await r.app.ACT.planNew(); r.app.ACT.planGo("day"); stepPlan(r, all, () => false); const other = open(planQ({mock: [["單字", 9, 3]], listen: [["主旨", 5, 2]]})); r.ctx.location.hash = "#backup"; r.on.hashchange.forEach(f => f()); await r.app.readBackup(file(JSON.stringify(other.app.backupData()))); r.app.ACT.backupApply(); r.ctx.location.hash = "#quiz"; r.on.hashchange.forEach(f => f()); r.app.ACT.mode("weak"); for (const [k, x] of [["mock", other.get("mock").q], ["listen", other.get("listen").q]]) for (const id in x) assert.ok(Object.hasOwn(r.get(k).q, id), `${k} ${id} 不見了`); await r.app.ACT.planOpen("day"); doPlan(r, all, () => false);
    // 另一個分頁做完時跟著更新
    const t = await planning({...p.store}); await t.app.ACT.planOpen("day"); t.store["vocab.plan"] = JSON.stringify({cur: {}, last: {}}); t.on.storage.forEach(f => f({key: "vocab.plan"})); assert.equal(t.app.PL.cur.day, undefined); t.ctx.location.hash = "#today"; t.on.hashchange.forEach(f => f()); await until(() => /開始練習/.test(t.today()));
  },
  "匯入：今日練習的文法、閱讀、聽力做到一半就匯入，匯入的紀錄都在，做到一半的今日練習不變、能接著做完；空間不足時也不遺失": async () => {
    const plain = x => JSON.parse(JSON.stringify(x)), all = planBank(), KEY = {mock: "mock", read: "read", ear: "listen"}, one = {mock: "x", read: "s1.1", ear: "p1.2"}, base = open({}).app.backupData();
    for (const src of ["mock", "read", "ear"]) for (const full of [false, true]) {
      // 做到這一類，只答一題就停住，題目還開著
      const name = PLAN_ZH[src] + (full ? "，空間不足" : ""), p = await planning(), {ACT, P} = p.app; await ACT.planNew(); ACT.planGo("day"); for (let i = 0; i < 100 && P.mode !== src; i++) stepPlan(p, all, () => true); assert.equal(P.mode, src, name);
      const step = () => p.get("plan").cur.day.steps.find(x => !x.end), id = step().qs[0]; if (src === "ear") { ACT.earPlay(); p.uttered.at(-1).onstart({}); } ACT[src + "Pick"](`${id}:${all.get(src + id).a}`); assert.deepEqual(step().picks, {[id]: all.get(src + id).a}, name + "：答了一題");
      // 備份裡三類都有這份沒出到的題目、一回的成績和一份做到一半的，另外也有自己的今日練習
      const run = plain(p.get("plan").cur.day), mine = {}, inc = {}, j = plain(base), used = new Set(run.steps.flatMap(x => x.qs.map(q => x.src + q)));
      for (const k in KEY) { mine[k] = plain(p.get(KEY[k])?.q ?? {}); const l = [...all.values()].filter(x => x.src === k && !used.has(k + x.id)).slice(-6).map(x => x.id); inc[k] = {cur: {[one[k]]: {at: 1, qs: l.slice(0, 2), picks: {[l[0]]: 1}, i: 0}}, done: {f1: {n: 4, best: 9, at: 7, picks: {"1.2": 1}}}, q: Object.fromEntries(l.map((q, i) => [q, {k: i % 2, at: 7 + i}]))}; j.data[KEY[k]] = inc[k]; }
      const last = {...run, at: 3, done: 4, steps: run.steps.map(x => ({...x, end: true}))}; j.data.plan = {min: 30, cur: {day: {...run, at: 9}}, last: {day: last}};
      const has = when => { for (const k in KEY) { const d = p.get(KEY[k]); for (const q in mine[k]) assert.deepEqual(d.q[q], mine[k][q], `${name}，${when}：這裡原本的 ${k} ${q}`); for (const q in inc[k].q) assert.deepEqual(d?.q[q], full ? undefined : inc[k].q[q], `${name}，${when}：匯入的 ${k} ${q}`); assert.deepEqual([d?.done.f1, d?.cur[one[k]]], full ? [undefined, undefined] : [inc[k].done.f1, inc[k].cur[one[k]]], `${name}，${when}：匯入的 ${k} 成績和做到一半的`); } const x = p.get("plan"); assert.deepEqual(x.cur.day, run, `${name}，${when}：做到一半的今日練習不變`); assert.deepEqual(x.last.day, full ? undefined : last, `${name}，${when}：匯入的今日練習結果`); };
      p.ctx.location.hash = "#backup"; p.on.hashchange.forEach(f => f()); await p.app.readBackup(file(JSON.stringify(j))); assert.equal(p.app.B.bad, false, p.app.B.msg);
      const ls = p.ctx.localStorage, set = ls.setItem; if (full) ls.setItem = (k, v) => { if (k === "vocab.plan" && v.includes('"done":4')) throw Error("QuotaExceeded"); set(k, v); };
      ACT.backupApply(); ls.setItem = set; assert.equal(p.app.B.bad, full, name); has("匯入後"); p.on.pagehide.forEach(f => f()); has("離開網頁後");
      // 同一頁和重新整理後，都回到同一題，剛才的作答還在，做完以後匯入的紀錄也還在
      const again = open({...p.store}, "2026-01-10", earOpt); for (const q of [p, again]) { await q.app.ACT.planOpen("day"); assert.equal(q.app.P.mode, src, name); assert.deepEqual(q.get("plan").cur.day, run, name + "：接著做同一份"); doPlan(q, all, () => false); assert.match(q.quiz(), /下次建議/); if (!full) for (const k in KEY) for (const x in inc[k].q) assert.deepEqual(q.get(KEY[k]).q[x], inc[k].q[x], `${name}，做完後：匯入的 ${k} ${x}`); }
    }
  },
  "升級：版本 64（1161fab）評分、標記、複習、背到一半，模擬題、閱讀、聽力都做到一半的，升級後全部不變、接著做，備份互通": async () => {
    const names = "ACT, B, TALK, backupData, readBackup, get MQ() { return MQ; }, get RQ() { return RQ; }, get EQ() { return EQ; }", scripts = compile(liveOf("1161fab"), names), base = {...sample(), ...rated((w, i) => i % 5 + 1), "vocab.marks": JSON.stringify({ability: {k: 1, at: 5}, able: {k: 0, at: 6}}), "vocab.exam": '{"name":"多益","date":"2026-03-01"}'}, all = planBank();
    const o = open(base, "2026-01-10", {...earOpt, scripts, hash: "#quiz"}); await settle(); const {ACT} = o.app; ACT.mode("mock"); await until(() => o.app.MQ); ACT.mockOpen("f1"); ACT.mockPick("1.1:0"); ACT.mockEnd(); ACT.mockHome(); ACT.mockTimed("f3"); for (let i = 1; i <= 4; i++) { ACT.mockPick(`3.${i}:${i % 4}`); ACT.mockStep("1"); } ACT.mode("read"); await until(() => o.app.RQ); ACT.readOpen("s1.1"); ACT.readStep("1"); ACT.readHome(); ACT.readTimed("f1"); ACT.readPick("1.1:2"); ACT.readHome(); ACT.mode("ear"); await until(() => o.app.EQ); ACT.earOpen("p1.2"); ACT.earPlay(); o.uttered.at(-1).onstart({}); ACT.earPick("1.1:0"); ACT.earNext(); ACT.earHome(); const before = {...o.store}, text = JSON.stringify(o.app.backupData());
    const p = open(o.store, "2026-01-10", earOpt); await settle(); for (const v of ["words", "toeic", "wordbook", "quiz", "backup", "today", "quiz"]) { p.ctx.location.hash = "#" + v; p.on.hashchange.forEach(f => f()); await settle(); } for (const [m, re] of [["mock", /練單一題型/], ["read", /單獨練一組/], ["ear", /模擬整回/], ["weak", /各 Part/]]) { p.app.ACT.mode(m); await until(() => re.test(p.quiz())); } assert.deepEqual({...p.store}, before, "升級、每一頁都打開過，資料完全沒變"); assert.deepEqual(JSON.parse(JSON.stringify(p.app.backupData().data)), JSON.parse(text).data);
    await p.app.ACT.planNew(); assert.deepEqual(Object.keys(p.store).filter(k => p.store[k] !== before[k]), ["vocab.plan"], "出一份只寫 vocab.plan"); doPlan(p, all, () => false); for (const k in before) if (!["vocab.mock", "vocab.read", "vocab.listen"].includes(k)) assert.equal(p.store[k], before[k], k); for (const k of ["mock", "read", "listen"]) { const a = JSON.parse(before["vocab." + k]), b = p.get(k); assert.deepEqual([b.cur, b.done], [a.cur, a.done], k + " 做到一半的和最高分不變"); }
    p.app.ACT.mode("mock"); p.app.ACT.mockOpen("f3"); assert.match(p.quiz(), /5 \/ 46/); p.app.ACT.mode("read"); p.app.ACT.readOpen("f1"); assert.deepEqual(p.get("read").cur.f1.picks, {"1.1": 2}); p.app.ACT.mode("ear"); p.app.ACT.earOpen("p1.2"); assert.match(p.quiz(), /2 \/ 25/); p.app.ACT.mode("weak"); await p.app.ACT.planNew(); // 舊備份匯入新版、新備份（有做到一半的今日練習）匯入版本 64
    const n = open({}, "2026-01-10"); await n.app.readBackup(file(text)); assert.equal(n.app.B.bad, false); n.app.ACT.backupApply(); for (const k of ["toeic", "marks", "exam", "mock", "read", "listen", "book", "daily", "review"]) assert.deepEqual(n.get(k), JSON.parse(before["vocab." + k]), k); const now = JSON.stringify(p.app.backupData()); assert.ok(JSON.parse(now).data.plan.cur.day); const b = open({}, "2026-01-10", {scripts}); await b.app.readBackup(file(now)); assert.equal(b.app.B.bad, false, b.app.B.msg); b.app.ACT.backupApply(); for (const k of ["toeic", "marks", "exam", "mock", "read", "listen", "book", "daily", "review"]) assert.deepEqual(b.get(k), p.get(k), "新備份匯入版本 64 " + k);
  },
  "模擬考組卷：三回各 194 題，上半和下半不重複，合起來就是整回，同一段、同一組不拆開；題號和時間照這份算": async () => {
    for (const n of [1, 2, 3]) {
      const all = planBank(), file = Object.fromEntries(["ear", "mock", "read"].map(src => [src, [...all.values()].filter(x => x.src === src && x.id.startsWith(n + ".")).map(x => x.id)])), got = {};
      for (const [h, count, ms] of [["", [94, 46, 54], 4500000], ["a", [46, 23, 27], 2250000], ["b", [48, 23, 27], 2250000]]) {
        const p = await fulling(), key = n + h; await p.app.ACT.fullIntro(key); assert.match(p.quiz(), new RegExp(`${count[0]} 題，大約 ${h ? 20 : 40} 分鐘[\\s\\S]*${h ? 50 : 100} 題，${h ? "37 分 30 秒" : "75 分鐘"}[\\s\\S]*${count.reduce((a, b) => a + b)} 題。沒有 Part 1`)); assert.match(p.quiz(), /題目都還沒做過/); p.app.ACT.fullStart(key); const s = p.get("full").cur[key]; got[h] = s;
        for (const [i, src] of ["ear", "mock", "read"].entries()) { assert.equal(s[src].qs.length, count[i], key + src); for (const g of groups(s[src].qs, src, all)) { const {set} = all.get(src + g[0]); if (set) assert.deepEqual(g, [...all.values()].filter(y => y.set === set).map(y => y.id), "拆開了 " + set); } assert.deepEqual(s[src].qs, file[src].filter(id => s[src].qs.includes(id)), "照原本的順序"); }
        assert.equal(JSON.stringify(s.ear.left ?? s.mock.left ?? s.read.left), undefined, "聽力時還沒計時"); p.app.ACT.fullHome(); skipEar(p, key); p.app.ACT.fullRead(key); assert.equal(p.app.FX.cur[key].mock.left, ms);
      }
      for (const src of ["ear", "mock", "read"]) { assert.deepEqual(got[""][src].qs, file[src]); const l = [...got.a[src].qs, ...got.b[src].qs]; assert.equal(new Set(l).size, l.length, "不重複"); assert.deepEqual([...l].sort(), [...file[src]].sort(), "合起來是整回"); }
    }
  },
  "模擬考：整回和兩份半回從頭做到交卷，順序、題號、計分、用的時間和人工算的相同；結果寫回三邊的 q，不碰原本的成績": async () => {
    // 全部選 A 的答對題數，另外用 Python 直接從題目檔算的：[Part 2～7]
    const want = {"1": [9, 10, 8, 8, 4, 14], "1a": [6, 5, 3, 4, 3, 8], "1b": [3, 5, 5, 4, 1, 6], "2": [9, 12, 6, 7, 4, 14], "2a": [4, 5, 4, 3, 3, 9], "2b": [5, 7, 2, 4, 1, 5], "3": [9, 9, 9, 5, 7, 14], "3a": [6, 5, 3, 2, 3, 6], "3b": [3, 4, 6, 3, 4, 8]}, size = {"": [25, 39, 30, 30, 16, 54], a: [13, 18, 15, 15, 8, 27], b: [12, 21, 15, 15, 8, 27]}, sum = l => l.reduce((a, b) => a + b);
    for (const [key, w] of Object.entries(want)) {
      const mine = {mock: {cur: {f1: {at: 5, qs: ["1.1", "1.2"], picks: {"1.1": 2}, i: 1, left: 60000}}, done: {f1: {n: 2, best: 40, at: 6, picks: {"1.1": 0}}}, q: {"6.1": {k: 1, at: 3}}}, read: {cur: {}, done: {"s1.1": {n: 1, best: 2, at: 6, picks: {"1.1": 1}}}, q: {}}, listen: {cur: {"p1.2": {at: 5, qs: ["1.1"], picks: {}, i: 0}}, done: {f2: {n: 1, best: 90, at: 6, picks: {}}}, q: {}, rate: 0.8}};
      const p = await fulling(Object.fromEntries(Object.entries(mine).map(([k, x]) => ["vocab." + k, JSON.stringify(x)]))), {app} = p, {ACT} = app, [n, h] = [key[0], key.slice(1)], z = size[h]; await ACT.fullIntro(key); ACT.fullStart(key); assert.match(p.quiz(), new RegExp(`模擬考第 ${n} 回${{a: "上半", b: "下半"}[h] ?? ""}　Part 2 <b[^>]*>1 / ${sum(z)}<`));
      const said = fullEar(p, () => 0), ear = z[0] + z[1] + z[2]; assert.deepEqual(said.filter(t => /^Number \d+$/.test(t)), Array.from({length: z[0]}, (_, i) => `Number ${i + 1}`), "唸的題號和畫面相同，每段只播一次"); assert.deepEqual(said.filter(t => /^Questions/.test(t)).map(t => +t.match(/\d+/)[0]), Array.from({length: (z[1] + z[2]) / 3}, (_, i) => z[0] + 1 + i * 3));
      assert.match(p.quiz(), /聽力做完了/); assert.match(p.quiz(), new RegExp(`作答了 ${ear} 題，共 ${ear} 題`)); assert.equal(app.TALK.on, false); p.wait(3600000); app.mockTick(); assert.equal(app.FX.cur[key].mock.left, undefined, "按開始才計時"); for (const k of ["mock", "read", "listen"]) assert.deepEqual(p.get(k), mine[k], "交卷前不寫回 " + k);
      ACT.fullRead(key); const nums = []; fullReading(p, () => 0, () => { nums.push(...[...p.quiz().matchAll(/id="fq-[^"]+"><h3 class="font-bold">第 (\d+) 題/g)].map(m => +m[1])); assert.doesNotMatch(p.quiz(), /正確答案|答對了|答錯了|解說/); p.wait(1000); app.P.mode === "mock" ? app.mockTick() : app.readTick(); });
      assert.deepEqual(nums, Array.from({length: z[3] + z[4] + z[5]}, (_, i) => ear + 1 + i), "題號接著聽力"); assert.match(p.quiz(), /閱讀全部都作答了/); ACT.fullAsk(); assert.match(p.quiz(), /確定要交卷嗎/); const pages = z[3] + z[4] / 4 + app.readPages(app.FX.cur[key].read.qs).length; ACT.fullSend();
      const q = p.quiz(), rows = [...q.matchAll(/<th class="py-2 text-left">Part (\d)<\/th><td class="text-right">(\d+) \/ (\d+)<\/td><td class="text-right">(\d+)%/g)].map(m => m.slice(1).map(Number)); assert.deepEqual(rows, w.map((k, i) => [i + 2, k, z[i], Math.round(k / z[i] * 100)]), key); assert.match(q, new RegExp(`答對 ${sum(w)} 題，共 ${sum(z)} 題`)); assert.match(q, new RegExp(`答對 ${w[0] + w[1] + w[2]} / ${ear}<`)); assert.match(q, new RegExp(`答對 ${w[3] + w[4] + w[5]} / ${z[3] + z[4] + z[5]}<`)); assert.match(q, new RegExp(`用了 0 分 ${pages} 秒`)); assert.match(q, /沒有經過真人校準/); assert.match(q, /不換算多益分數/); assert.equal(p.get("full").done[0].used, pages * 1000);
      if (key === "1") for (const [t, a, b] of [["聽力　Wh 問句", 3, 9], ["聽力　細節", 11, 42], ["聽力　下一步", 0, 6], ["閱讀　細節", 5, 23], ["閱讀　跨篇對照", 5, 14], ["文法　詞性", 3, 9], ["文法　選句", 1, 4]]) assert.ok(q.includes(`${t}</th><td class="text-right">${a} / ${b}</td><td class="text-right">${Math.round(a / b * 100)}%`), t);
      const all = planBank(); for (const [src, k] of [["mock", "mock"], ["read", "read"], ["ear", "listen"]]) { const m = p.get(k), ids = Object.keys(m.q).filter(id => id !== "6.1"); assert.deepEqual([m.cur, m.done, m.rate], [mine[k].cur, mine[k].done, mine[k].rate], k + " 做到一半的和最高分不變"); assert.deepEqual(ids.sort(), fullIds(all, src, key).sort(), k); for (const id of ids) assert.equal(m.q[id].k, +(all.get(src + id).a === 0)); } assert.deepEqual(p.get("mock").q["6.1"], {k: 1, at: 3}); assert.deepEqual(Object.keys(p.get("full").cur), []);
      for (const src of ["ear", "mock", "read"]) { ACT.fullLook(src); assert.match(p.quiz(), /回成績/); assert.doesNotMatch(p.quiz(), /只重做錯的/); if (src === "ear") { ACT.earLook("0"); assert.match(p.quiz(), /正確答案/); ACT.earResult(); } if (src === "mock") { ACT.mockShow(app.P.mock.qs[0]); assert.match(p.quiz(), /考點/); assert.match(p.quiz(), new RegExp(`第 ${ear + 1} 題`)); } if (src === "read") { ACT.readLook("0"); assert.match(p.quiz(), /答案在文章的這/); assert.match(p.quiz(), /下一組/); ACT.readBack(); } ACT.fullBack(); assert.match(p.quiz(), /各題型/); }
      ACT.mode("weak"); assert.match(p.quiz(), new RegExp(`Part 2</th><td class="text-right px-2">${z[0]} / 75<`), "弱點分析用得到");
    }
  },
  "模擬考：在聽力、Part 5、6、7 各離開一次，關掉重開、跨日都能接著做；跳題、標記、回頭改都留著": async () => {
    const store = {}; let p = await fulling(store); const re = async day => { p = await fulling(store, day); return p.app.ACT; }; await p.app.ACT.fullIntro("2"); p.app.ACT.fullStart("2"); fullEar(p, () => 1, 7); const at = p.get("full").cur["2"]; assert.equal(at.ear.i, 7); p.ctx.location.hash = "#today"; p.on.hashchange.forEach(f => f()); assert.equal(p.app.TALK.on, false);
    let A = await re("2026-01-11"); assert.match(p.quiz(), /做到一半：聽力已答 7 題/); await A.fullOpen("2"); assert.match(p.quiz(), /8 \/ 194/); assert.match(p.quiz(), /接著播放/); assert.equal(p.get("full").cur["2"].ear.picks["2.7"], 1); fullEar(p, () => 1); assert.match(p.quiz(), /聽力做完了/); A.fullHome(); A = await re("2026-01-12"); assert.match(p.quiz(), /還沒開始閱讀/); await A.fullOpen("2"); A.fullRead("2");
    // Part 5：答第 1 題、標記第 3 題，離開時不計時
    const left = () => { const c = p.get("full").cur["2"]; return c.mock.left ?? c.read.left; }; A.mockPick("2.1:2"); A.fullTo("mock|2|2.3"); A.fullFlag("2.3"); assert.match(p.quiz(), /97 \/ 194/); assert.match(p.quiz(), /★ 已標記/); p.wait(1000); p.app.mockTick(); p.wait(1000); p.app.mockTick(); A.mockHome(); const a = left(); assert.ok(a < 4500000 && a >= 4497000); A = await re("2026-01-14"); assert.match(p.quiz(), /做到一半：閱讀已答 1 題，剩下 <b class="tabular-nums">74:5\d/); p.wait(5000); await A.fullOpen("2"); assert.match(p.quiz(), /97 \/ 194/); assert.equal(left(), a, "離開時暫停計時");
    // Part 6：跳過去，答一題，直接關掉
    A.fullTo("mock|31|2.35"); assert.match(p.quiz(), /129～132 \/ 194/); A.mockPick("2.35:1"); A = await re("2026-02-01"); await A.fullOpen("2"); assert.match(p.quiz(), /Part 7|短文|129～132 \/ 194/); assert.match(p.quiz(), /data-v="2\.35:1" aria-pressed="true"/);
    // 從 Part 6 最後一頁接到 Part 7，再回頭；剩下的時間跟著走
    A.fullTo("mock|33"); assert.match(p.quiz(), /到 Part 7/); const b = left(); A.mockStep("1"); assert.equal(p.app.P.mode, "read"); assert.match(p.quiz(), /141～142 \/ 194/); assert.equal(left(), b); assert.equal(p.get("full").cur["2"].mock.left, undefined); A.readStep("-1"); assert.equal(p.app.P.mode, "mock"); assert.match(p.quiz(), /137～140 \/ 194/); A.fullTo("read|10|2.30"); A.readPick("2.30:3"); A.fullFlag("2.31"); p.wait(1500); p.app.readTick(); A.readHome(); const c = left(); assert.ok(c < b); A = await re("2026-02-02"); await A.fullOpen("2"); assert.equal(p.app.P.mode, "read"); assert.match(p.quiz(), /170～174 \/ 194/); assert.equal(left(), c);
    // 題號總覽：已作答、未作答、標記都看得出來，點一下跳過去，回頭改答案
    A.fullMapShow(); const map = () => [...p.quiz().matchAll(/<button type="button" class="fq ([^"]*)" data-act="fullTo" data-v="([^"]+)"[^>]*aria-label="([^"]+)">(\d+)</g)], m = map(); assert.equal(m.length, 100); assert.deepEqual(m.map(x => +x[4]), Array.from({length: 100}, (_, i) => 95 + i)); assert.deepEqual(m.filter(x => /did/.test(x[1])).map(x => +x[4]), [95, 129, 170]); assert.deepEqual(m.filter(x => /flag/.test(x[1])).map(x => x[3]), ["第 97 題，未作答，有標記", "第 171 題，未作答，有標記"]); A.fullTo(m[0][2]); assert.match(p.quiz(), /95 \/ 194/); assert.doesNotMatch(p.quiz(), /class="fq/, "跳過去就收起來"); A.mockPick("2.1:0"); assert.equal(p.get("full").cur["2"].mock.picks["2.1"], 0); A.fullTo("mock|2|2.3"); A.fullFlag("2.3"); assert.deepEqual(p.get("full").cur["2"].mock.marks, []);
    // 交卷前列出還有幾題沒做，再確認一次；取消就回去
    A.mockCheck(); assert.match(p.quiz(), /還有 <b>97<\/b> 題沒有作答/); assert.match(p.quiz(), /有 1 題標記/); A.fullAsk(); assert.match(p.quiz(), /還有 97 題沒做，確定要交卷嗎/); A.fullAsk("no"); assert.doesNotMatch(p.quiz(), /確定交卷/); assert.equal(p.get("full").done.length, 0); A.fullTo("mock|2"); A.mockCheck(); A.fullAsk(); A.fullSend(); assert.match(p.quiz(), /97 題沒有作答/); assert.equal(Object.values(p.get("mock").q).length, 46, "沒作答的算錯"); assert.equal(p.get("full").done.length, 1);
    // 重新開始要再確認
    await A.fullIntro("2a"); A.fullStart("2a"); A.fullHome(); A.fullAgain("2a"); assert.match(p.quiz(), /確定放棄做到一半的/); await A.fullDrop("2a"); assert.equal(p.get("full").cur["2a"], undefined);
  },
  "模擬考的時間：剩 10 分鐘和 1 分鐘各提醒一次，時間到自動交卷；切到別頁、背景、裝置睡著不計時": async () => {
    for (const src of ["mock", "read"]) {
      const p = await fulling(), {app} = p, {ACT} = app, toast = () => p.els["#toast"]?.textContent ?? "", tick = ms => { p.wait(ms); app.P.mode === "mock" ? app.mockTick() : app.readTick(); }; await ACT.fullIntro("1a"); ACT.fullStart("1a"); skipEar(p, "1a"); ACT.fullRead("1a"); if (src === "read") ACT.fullTo("read|0"); const c = () => app.FX.cur["1a"]?.[src]; ACT[src === "mock" ? "mockPick" : "readPick"](`${c().qs[0]}:0`); assert.equal(c().left, 2250000);
      tick(1000); assert.equal(c().left, 2249000); tick(600000); assert.equal(c().left, 2247000, "睡著的時間最多算 2 秒"); p.ctx.document.hidden = true; tick(1000); tick(1000); tick(5000); p.ctx.document.hidden = false; const x = c().left; assert.ok(x >= 2246000, "背景不計時"); p.ctx.location.hash = "#today"; p.on.hashchange.forEach(f => f()); tick(1000); tick(1000); tick(1000); assert.ok(c().left >= x - 1000); p.ctx.location.hash = "#quiz"; p.on.hashchange.forEach(f => f());
      c().left = 601500; tick(1000); assert.doesNotMatch(toast(), /剩下/); tick(1000); assert.match(toast(), /剩下 10 分鐘/); app.render(); assert.match(p.quiz(), /剩不到 10 分鐘/); p.els["#toast"].textContent = ""; tick(1000); assert.equal(toast(), "", "只提醒一次"); ACT[src + "Home"](); await ACT.fullOpen("1a"); assert.match(p.quiz(), /剩不到 10 分鐘/); tick(1000); assert.equal(toast(), ""); c().left = 60500; tick(1000); assert.match(toast(), /剩下 1 分鐘/);
      c().left = 500; tick(1000); assert.match(p.quiz(), /時間到，答對/); assert.match(p.quiz(), /用了 37 分 30 秒/); const d = p.get("full"); assert.deepEqual(Object.keys(d.cur), []); assert.equal(d.done[0].late, true); assert.equal(d.done[0].used, 2250000); assert.equal(Object.keys(p.get("mock").q).length, 23); assert.equal(Object.keys(p.get("read").q).length, 27); tick(1000); assert.equal(p.get("full").done.length, 1, "不會交兩次");
    }
    // 剛好在換頁、跳題、離開的時候用完；檢查作答的畫面也計時
    for (const go of [A => A.fullTo("read|3"), A => A.fullTo("mock|5"), A => A.mockHome(), A => A.mode("cloze")]) { const p = await fulling(), {app} = p; await app.ACT.fullIntro("3b"); app.ACT.fullStart("3b"); skipEar(p, "3b"); app.ACT.fullRead("3b"); app.mockTick(); app.FX.cur["3b"].mock.left = 300; p.wait(1000); go(app.ACT); assert.equal(p.get("full").done.length, 1, String(go)); assert.deepEqual(p.get("full").cur, {}); if (!/cloze/.test(go)) assert.match(p.quiz(), /時間到，答對/, String(go)); }
    const p = await fulling(), {app} = p; await app.ACT.fullIntro("1"); app.ACT.fullStart("1"); skipEar(p, "1"); app.ACT.fullRead("1"); app.ACT.mockCheck(); app.mockTick(); app.FX.cur["1"].mock.left = 500; p.wait(1000); app.mockTick(); assert.match(p.quiz(), /時間到/);
  },
  "模擬考的聽力：播放失敗不算錯、可以重播；沒有語音說明原因，可以只做閱讀，成績標明沒有聽力": async () => {
    const p = await fulling(), {ACT} = p.app, panel = () => p.els["#earPanel"].innerHTML; await ACT.fullIntro("1b"); ACT.fullStart("1b"); ACT.earPlay(); p.uttered.at(-1).onerror({error: "synthesis-failed"}); assert.match(panel(), /播放失敗/); assert.match(panel(), /不算答錯/); assert.match(panel(), /沒有聲音，只做閱讀/); assert.equal(p.get("full").cur["1b"].ear.i, 0); ACT.earPick(`${p.app.FX.cur["1b"].ear.qs[0]}:0`); assert.deepEqual(p.get("full").cur["1b"].ear.picks, {}); ACT.earPlay(); assert.equal(p.said.at(-1), "Number 1"); fullEar(p, () => 0, 3); p.uttered.at(-1).onerror({error: "interrupted"}); assert.match(panel(), /播放中斷了/);
    ACT.fullNoSound(); assert.match(p.quiz(), /已經作答的 3 題聽力不算成績/); await ACT.fullOpen("1b"); assert.match(p.quiz(), /4 \/ 98/, "可以再試一次"); ACT.fullNoSound(); ACT.fullMute("1b"); assert.match(p.quiz(), /沒有聽力，只做閱讀/); assert.equal(p.get("full").cur["1b"].mock.left, undefined); ACT.fullRead("1b"); assert.match(p.quiz(), />1 \/ 50</, "沒有聽力時題號從 1 開始"); fullReading(p, () => 0); ACT.fullAsk(); ACT.fullSend(); assert.match(p.quiz(), /這次沒有聽力/); assert.match(p.quiz(), /答對 11 題，共 50 題/); assert.doesNotMatch(p.quiz(), /Part 2<|聽力　/.source === "" ? /x/ : /<th class="py-2 text-left">Part 2</); assert.equal(p.get("listen")?.q["1.2"], undefined, "聽力沒有寫回"); assert.equal(p.get("full").done[0].mute, true); ACT.fullHome(); assert.match(p.quiz(), /沒有做/);
    for (const [opt, why] of [[{mute: true}, /不支援語音朗讀/], [{voices: [{lang: "zh-TW", name: "zh"}]}, /沒有英文語音/]]) { const q = await fulling({}, "2026-01-10", opt), A = q.app.ACT; await A.fullIntro("1"); assert.match(q.quiz(), why); assert.doesNotMatch(q.quiz(), /開始聽力/); A.fullStart("1"); assert.equal(Object.keys(q.app.FX.cur).length, 0); A.fullStart("1|mute"); assert.match(q.quiz(), /1 \/ 100/); assert.equal(q.get("full").cur["1"].mock.left, 4500000); A.fullTo("read|0"); assert.match(q.quiz(), /47～48 \/ 100/); A.readCheck(); A.fullAsk(); A.fullSend(); assert.match(q.quiz(), /這次沒有聽力/); assert.equal(Object.keys(q.get("listen")?.q ?? {}).length, 0); }
    // 有語音時做到一半，換成沒有語音：說明原因，紀錄還在
    const a = await fulling(); await a.app.ACT.fullIntro("2"); a.app.ACT.fullStart("2"); fullEar(a, () => 2, 5); a.app.ACT.earHome(); const b = await fulling(a.store, "2026-01-11", {voices: [{lang: "zh-TW", name: "zh"}]}); await b.app.ACT.fullOpen("2"); assert.match(b.quiz(), /聽力沒有聲音[\s\S]*沒有英文語音/); assert.equal(Object.keys(b.get("full").cur["2"].ear.picks).length, 5);
  },
  "模擬考的儲存空間不足：作答中不會中斷；交卷時全部不寫，說明原因，可以再存一次，原本的紀錄不變": async () => {
    const opt = {}, old = {"vocab.mock": '{"cur":{},"done":{"f1":{"n":1,"best":9,"at":1,"picks":{}}},"q":{"1.1":{"k":1,"at":1}}}'}, p = await fulling(old, "2026-01-10", opt), {app} = p, {ACT} = app; await ACT.fullIntro("1a"); ACT.fullStart("1a"); skipEar(p, "1a"); ACT.fullRead("1a"); ACT.mockPick("1.1:0"); const room = Object.values(p.store).join("").length + 40; opt.full = (k, v) => Object.entries(p.store).reduce((n, [x, y]) => n + (x === k ? 0 : y.length), v.length) > room; ACT.mockPick("1.1:1"); for (let i = 1; i < 12; i++) { ACT.mockStep("1"); ACT.mockPick(`1.${i * 2 + 1}:1`); } assert.match(p.els["#toast"].textContent, /無法儲存/); assert.match(p.quiz(), /data-v="1\.23:1" aria-pressed="true"/); ACT.fullTo("mock|0|1.1"); const before = {...p.store}; assert.match(p.quiz(), /data-v="1\.1:1" aria-pressed="true"/); ACT.mockStep("1"); ACT.mockCheck(); ACT.fullAsk(); ACT.fullSend();
    assert.match(p.quiz(), /儲存空間不足，這次的成績還沒有存下來/); assert.match(p.quiz(), /題，共 96 題/); assert.deepEqual(p.store, before, "一項都沒有寫"); ACT.fullLook("mock"); ACT.fullBack(); assert.match(p.quiz(), /再存一次/); ACT.fullSave("1a"); assert.match(p.quiz(), /還沒有存下來/); assert.deepEqual(p.store, before); ACT.fullHome(); assert.match(p.quiz(), /成績還沒有存下來/); await ACT.fullOpen("1a"); assert.match(p.quiz(), /還沒有存下來/, "看過答案就不能再回去改");
    opt.full = null; ACT.fullSave("1a"); assert.doesNotMatch(p.quiz(), /還沒有存下來/); const d = p.get("full"); assert.deepEqual([Object.keys(d.cur).length, d.done.length, d.done[0].picks.mock["1.1"]], [0, 1, 1]); assert.deepEqual(p.get("mock").done, JSON.parse(old["vocab.mock"]).done); assert.equal(Object.keys(p.get("mock").q).length, 23);
  },
  "模擬考：做過的題目開始前說明幾題；保存每次的日期和成績，和同一回的前幾次比較": async () => {
    const q = ids => ({cur: {}, done: {}, q: Object.fromEntries(ids.map(id => [id, {k: 1, at: 1}]))}), store = {"vocab.mock": JSON.stringify({...q(["1.1", "1.2", "2.1"]), cur: {f1: {at: 1, qs: ["1.3", "1.4"], picks: {"1.3": 0}, i: 0}}}), "vocab.read": JSON.stringify(q(["1.1"])), "vocab.listen": JSON.stringify(q(["1.1", "1.30"]))}, p = await fulling(store), {ACT} = p.app;
    await ACT.fullIntro("1"); assert.match(p.quiz(), /這回有 6 題做過<\/b>，成績可能偏高/); await ACT.fullIntro("1a"); assert.match(p.quiz(), /這份有 4 題做過/); await ACT.fullIntro("3"); assert.match(p.quiz(), /這回的題目都還沒做過/);
    const all = planBank(), go = async (key, good) => { await ACT.fullIntro(key); ACT.fullStart(key); skipEar(p, key, id => all.get("ear" + id).a); ACT.fullRead(key); fullReading(p, x => good ? all.get(x).a : 0); ACT.fullAsk(); ACT.fullSend(); }; await go("1a", false); assert.match(p.quiz(), /第 1 回每次的成績/); assert.doesNotMatch(p.quiz(), /和上次做同一份/); p.setDay("2026-01-20"); await go("1b", true); assert.doesNotMatch(p.quiz(), /和上次做同一份/); p.setDay("2026-02-03"); await go("1a", true); assert.match(p.quiz(), /和上次做同一份（2026\/1\/10 10:00）比：聽力一樣，閱讀多對 35 題/);
    assert.deepEqual([...p.quiz().matchAll(/<b>(整回|上半|下半)<\/b><br><span class="text-soft text-sm">([^<]+)<\/span><\/th><td[^>]*>([^<]+)<\/td><td[^>]*>([^<]+)</g)].map(m => m.slice(1)), [["上半", "2026/2/3 10:00", "46 / 46", "50 / 50"], ["下半", "2026/1/20 10:00", "48 / 48", "50 / 50"], ["上半", "2026/1/10 10:00", "46 / 46", "15 / 50"]]); await ACT.fullIntro("1"); assert.match(p.quiz(), /這回有 194 題做過/); ACT.fullHome(); assert.match(p.quiz(), /每次的成績（3 次）/); ACT.fullOld(p.quiz().match(/data-act="fullOld" data-v="(1b\|\d+)"/)[1]); assert.match(p.quiz(), /答對 98 題，共 98 題/); assert.match(p.quiz(), /模擬考第 1 回下半/);
  },
  "把第 3 回留給模擬考：預設關閉；打開後今日練習和「練這個」都不出第 3 回，不夠時照實說明，做到一半的不變": async () => {
    const all = planBank(), ids = s => s.steps.flatMap(x => x.qs); let p = await fulling(); assert.match(p.quiz(), /data-v="off" aria-pressed="true"/); assert.equal(p.get("full"), null);
    // 第 1、2 回都答對過：關閉時出第 3 回，打開就說明不夠
    const q = (n, k = 1) => Object.fromEntries(["mock", "read", "ear"].map(src => [src === "ear" ? "listen" : src, {cur: {}, done: {}, q: Object.fromEntries([...all.values()].filter(x => x.src === src && n.includes(x.id[0])).map(x => [x.id, {k: typeof k === "function" ? k(x) : k, at: +new Date("2026-01-01T10:00:00")}]))}])), put = o => Object.fromEntries(Object.entries(o).map(([k, x]) => ["vocab." + k, JSON.stringify(x)]));
    p = await fulling(put(q("12456"))); await p.app.ACT.planNew(); assert.ok(ids(p.get("plan").cur.day).every(id => id[0] === "3")); const day = JSON.stringify(p.get("plan").cur.day); p.app.ACT.mode("full"); p.app.ACT.fullKeep("on"); assert.equal(p.get("full").keep, true); assert.match(p.quiz(), /data-v="on" aria-pressed="true"/); assert.equal(JSON.stringify(p.get("plan").cur.day), day, "做到一半的不變"); await p.app.ACT.planNew(); assert.match(p.quiz(), /沒有可以出的題目[\s\S]*第 3 回留給模擬考，也不出/); assert.equal(JSON.stringify(p.get("plan").cur.day), day, "沒有題目時，原本那份還在");
    // 各種時間都不出第 3 回；別的回照常出
    for (const min of [10, 20, 30]) for (const k of [q("123456", x => +(+x.id.split(".")[1] % 4 > 0)), q("1")]) { p = await fulling({...put(k), "vocab.full": '{"cur":{},"done":[],"keep":true}'}); const s = p.app.planMake(min); assert.ok(ids(s).length > 5); assert.ok(ids(s).every(id => id[0] !== "3"), String(min)); p.app.ACT.fullKeep("off"); if (min === 30) assert.ok(ids(p.app.planMake(600)).some(id => id[0] === "3")); p.app.ACT.fullKeep("on"); assert.ok(ids(p.app.planMake(600)).every(id => id[0] !== "3")); assert.match(p.app.planMake(600).notes.join(), /第 3 回留給模擬考/); }
    // 練這個
    for (const t of ["read|推論", "ear|直述句", "mock|介系詞"]) { p = await fulling({...put(q("1", x => +(x.t !== t.split("|")[1]))), "vocab.full": '{"cur":{},"done":[],"keep":true}'}); await p.app.ACT.weakGo(t); const s = p.get("plan").cur.weak; assert.ok(ids(s).every(id => id[0] !== "3"), t); const src = t.split("|")[0], n = ids(s).filter(id => all.get(src + id).t === t.split("|")[1]).length; if (n < 10) assert.match(p.els["#toast"].textContent, new RegExp(`第 3 回留給模擬考，所以這個題型現在只有 ${n} 題可以練`)); }
    p = await fulling({...put(q("12456")), "vocab.full": '{"cur":{},"done":[],"keep":true}'}); await p.app.ACT.weakGo("read|推論"); assert.match(p.quiz(), /這個題型現在沒有題目可以練/); p.ctx.location.hash = "#today"; p.on.hashchange.forEach(f => f()); await settle(); assert.match(p.today(), /第 3 回留給模擬考，這裡不會出/); // 模擬考自己照樣能做第 3 回
    p.ctx.location.hash = "#quiz"; p.on.hashchange.forEach(f => f()); await p.app.ACT.fullIntro("3"); p.app.ACT.fullStart("3"); assert.ok(p.get("full").cur["3"]);
  },
  "模擬考的備份：匯出再匯入、兩台合併、舊備份、有問題的備份；做到一半時匯入不會互相覆蓋": async () => {
    const a = await fulling(), {ACT} = a.app, run = (key, p = a) => { p.app.ACT.fullStart(key); skipEar(p, key); p.app.ACT.fullRead(key); }; run("1a"); ACT.mockCheck(); ACT.fullAsk(); ACT.fullSend(); run("1b"); ACT.mockPick("1.2:3"); ACT.fullTo("read|1|1.3"); ACT.fullFlag("1.3"); ACT.fullHome(); ACT.fullKeep("on"); const text = JSON.stringify(a.app.backupData()), full = a.get("full"); assert.deepEqual(JSON.parse(text).data.full, full);
    const b = open({}, "2026-01-11"); await b.app.readBackup(file(text)); assert.equal(b.app.B.bad, false, b.app.B.msg); b.ctx.location.hash = "#backup"; b.on.hashchange.forEach(f => f()); assert.match(b.els["#v-backup"].innerHTML, /會新增 1 次成績，並接上 1 份做到一半的/); b.app.ACT.backupApply(); assert.deepEqual(b.get("full"), full); const once = {...b.store}; await b.app.readBackup(file(text)); b.app.ACT.backupApply(); assert.deepEqual(b.store, once, "重複匯入不變");
    // 這裡正在做同一份和別的一份：這裡的留著，成績兩邊都有；開關保留這裡的
    const c = await fulling({}, "2026-01-12"); run("2a", c); c.app.ACT.mockCheck(); c.app.ACT.fullAsk(); c.app.ACT.fullSend(); c.app.ACT.fullKeep("off"); run("1b", c); c.app.ACT.mockPick("1.2:2"); await c.app.readBackup(file(text)); c.app.ACT.backupApply(); const d = c.get("full"); assert.deepEqual(d.cur["1b"].mock.picks, {"1.2": 2}); assert.equal(d.keep, false); assert.deepEqual(d.done.map(x => x.p), ["1a", "2a"]); assert.deepEqual(c.get("mock").q, c.app.mergeBackup({...JSON.parse(text).data, mock: c.get("mock")}, JSON.parse(text).data).data.mock.q); c.app.render(); assert.match(c.quiz(), /做到一半：閱讀已答 1 題/); await c.app.ACT.fullOpen("1b"); assert.match(c.quiz(), /data-v="1\.2:2" aria-pressed="true"/);
    // 之後已經做完的，不接回舊的
    const e = await fulling(JSON.parse(JSON.stringify(a.store)), "2026-01-15"); await e.app.ACT.fullOpen("1b"); e.app.ACT.readCheck(); e.app.ACT.fullAsk(); e.app.ACT.fullSend(); await e.app.readBackup(file(text)); e.app.ACT.backupApply(); assert.deepEqual(e.get("full").cur, {}); assert.equal(e.get("full").done.length, 2);
    for (const f of [x => { x.cur = []; }, x => { x.done = {}; }, x => { x.done[0].p = "1c"; }, x => { x.done[0].picks.mock = {"1.1": 9}; }, x => { delete x.done[0].picks.ear; }, x => { x.cur["1b"].read.left = 1e9; }, x => { x.cur["1b"].mock.left = 5; }, x => { x.cur["1b"].mock.qs = []; }, x => { x.cur["1b"].read.marks = ["x"]; }, x => { x.cur.zz = x.cur["1b"]; }, x => { x.keep = 1; }, x => { x.done[0].used = "1"; }]) { const j = JSON.parse(text); f(j.data.full); const n = open({}); await n.app.readBackup(file(JSON.stringify(j))); assert.equal(n.app.B.bad, true, String(f)); assert.match(n.app.B.msg, /模擬考/); const s = await fulling({"vocab.full": JSON.stringify(j.data.full)}); assert.deepEqual(JSON.parse(JSON.stringify(s.app.FX)), {cur: {}, done: []}, "存壞了也打得開"); }
    // 另一個分頁交卷了，這裡就回到模擬考
    const g = await fulling(JSON.parse(JSON.stringify(a.store))); await g.app.ACT.fullOpen("1b"); g.store["vocab.full"] = JSON.stringify({...full, cur: {}}); g.on.storage.forEach(f => f({key: "vocab.full"})); assert.match(g.quiz(), /把第 3 回留給模擬考/); assert.deepEqual(g.get("full").cur, {});
  },
  "升級：版本 74（548a279）模擬題、閱讀、聽力、今日練習和背到一半的，升級後全部不變；做完模擬考還是不變，新舊備份互通": async () => {
    const names = "ACT, B, TALK, backupData, readBackup, get MQ() { return MQ; }, get RQ() { return RQ; }, get EQ() { return EQ; }, get PL() { return PL; }", scripts = compile(liveOf("548a279"), names), base = {...sample(), ...rated((w, i) => i % 5 + 1), "vocab.marks": JSON.stringify({ability: {k: 1, at: 5}}), "vocab.exam": '{"name":"多益","date":"2026-03-01"}'};
    const o = open(base, "2026-01-10", {...earOpt, scripts, hash: "#quiz"}); await settle(); const {ACT} = o.app; ACT.mode("mock"); await until(() => o.app.MQ); ACT.mockOpen("f1"); ACT.mockPick("1.1:0"); ACT.mockEnd(); ACT.mockHome(); o.wait(1000); ACT.mockTimed("f1"); ACT.mockPick("1.1:1"); ACT.mockStep("1"); ACT.mode("read"); await until(() => o.app.RQ); ACT.readOpen("s1.1"); ACT.readStep("1"); ACT.readHome(); ACT.readTimed("f1"); ACT.readPick("1.1:2"); ACT.readHome(); ACT.mode("ear"); await until(() => o.app.EQ); ACT.earOpen("f1"); ACT.earPlay(); o.uttered.at(-1).onstart({}); ACT.earPick("1.1:0"); ACT.earHome(); ACT.earOpen("p1.2"); ACT.earPlay(); o.uttered.at(-1).onstart({}); ACT.earPick("1.1:0"); ACT.earHome(); await ACT.planNew(); ACT.planGo("day"); const before = {...o.store}, text = JSON.stringify(o.app.backupData()); assert.ok(o.app.PL.cur.day);
    const p = open({...before}, "2026-01-10", {...earOpt, hash: "#quiz"}); p.wait(5000); await settle(); for (const v of ["words", "toeic", "wordbook", "backup", "today", "quiz"]) { p.ctx.location.hash = "#" + v; p.on.hashchange.forEach(f => f()); await settle(); } for (const m of ["mock", "read", "ear", "weak", "full"]) p.app.ACT.mode(m); await until(() => /把第 3 回留給模擬考/.test(p.quiz())); assert.deepEqual({...p.store}, before, "升級、每一頁都打開過，資料完全沒變"); assert.deepEqual(JSON.parse(JSON.stringify(p.app.backupData().data)), JSON.parse(text).data);
    const A = p.app.ACT; await A.fullIntro("1"); assert.match(p.quiz(), /這回有 \d+ 題做過/); A.fullStart("1"); fullEar(p, () => 0); A.fullRead("1"); fullReading(p, () => 0); A.fullAsk(); A.fullSend(); assert.match(p.quiz(), /答對 53 題，共 194 題/); for (const k in before) if (!["vocab.mock", "vocab.read", "vocab.listen"].includes(k)) assert.equal(p.store[k], before[k], k); for (const k of ["mock", "read", "listen"]) { const a = JSON.parse(before["vocab." + k]), b = p.get(k); assert.deepEqual([b.cur, b.done], [a.cur, a.done], k); } A.fullHome();
    // 原本做到一半的都能接著做；模擬考也做到一半，互不影響
    await A.fullIntro("1a"); A.fullStart("1a"); skipEar(p, "1a"); A.fullRead("1a"); A.mockPick("1.1:3"); A.fullHome(); const mid = JSON.stringify(p.get("full").cur["1a"]); A.mode("mock"); A.mockOpen("f1"); assert.match(p.quiz(), /2 \/ 46/); assert.equal(p.get("mock").cur.f1.picks["1.1"], 1); A.mockPick("1.2:0"); A.mode("read"); A.readOpen("f1"); assert.match(p.quiz(), /data-v="1\.1:2" aria-pressed="true"/); A.mode("ear"); A.earOpen("f1"); assert.equal(p.get("listen").cur.f1.picks["1.1"], 0); A.mode("weak"); await A.planOpen("day"); assert.equal(p.app.P[p.app.P.mode].key, "day"); A.mode("full"); assert.equal(JSON.stringify(p.get("full").cur["1a"]), mid); await A.fullOpen("1a"); assert.match(p.quiz(), /data-v="1\.1:3" aria-pressed="true"/); A.fullHome();
    const n = open({}, "2026-01-10"); await n.app.readBackup(file(text)); assert.equal(n.app.B.bad, false); n.app.ACT.backupApply(); for (const k of ["toeic", "marks", "exam", "mock", "read", "listen", "plan", "book", "daily", "review"]) assert.deepEqual(n.get(k), JSON.parse(before["vocab." + k]), "舊備份匯入新版 " + k); assert.equal(n.get("full"), null);
    const now = JSON.stringify(p.app.backupData()); assert.ok(JSON.parse(now).data.full.cur["1a"]); const b = open({}, "2026-01-10", {scripts}); await b.app.readBackup(file(now)); assert.equal(b.app.B.bad, false, b.app.B.msg); b.app.ACT.backupApply(); for (const k of ["toeic", "marks", "exam", "mock", "read", "listen", "plan", "book", "daily", "review"]) assert.deepEqual(b.get(k), p.get(k), "新備份匯入版本 74 " + k);
  },
  "字典大小：index.html 寫的大小和檔案相同": () => {
    const d = JSON.parse(html.match(/^const SITE = (.*);$/m)[1]).d; assert.equal(Object.keys(d).length, 26); for (const c in d) assert.equal(d[c], fs.readFileSync(new URL(`dict/${c}.json`, root)).filter(x => x !== 13).length, c);
  },
  "複習：跨月、跨年、閏年的日期": () => { const {addDays} = open().app; assert.deepEqual([addDays("2026-12-31", 1), addDays("2028-02-28", 1), addDays("2026-02-28", 14)], ["2027-01-01", "2028-02-29", "2026-03-14"]); },
};
const mockSets = () => fs.readdirSync(new URL("mock", root)).sort().map(f => JSON.parse(fs.readFileSync(new URL("mock/" + f, root), "utf8")));
const readSets = () => fs.readdirSync(new URL("read", root)).sort().map(f => JSON.parse(fs.readFileSync(new URL("read/" + f, root), "utf8")));
/* 打開多益聽力，等題庫載入。earTo：一句一句唸到 stop 成立或停止，停頓也直接跳過 */
const earSets = () => fs.readdirSync(new URL("listen", root)).sort().map(f => JSON.parse(fs.readFileSync(new URL("listen/" + f, root), "utf8")));
const earOpt = {timers: true, voices: [{lang: "en-US", name: "Microsoft Zira", localService: true}, {lang: "en-US", name: "Microsoft David", localService: true}]};
const earing = async (store = {}, day = "2026-01-10", opt = {}) => { const p = open(store, day, {hash: "#quiz", ...earOpt, ...opt}); p.app.ACT.mode("ear"); await until(() => p.app.EQ && /不換算多益分數/.test(p.quiz())); return p; };
const earTo = (p, stop = () => false) => { for (let i = 0; i < 300 && p.app.TALK.on && !stop(); i++) { if (p.app.TALK.list[p.app.TALK.i].t) { const u = p.uttered.at(-1); u.onstart({}); u.onend({}); } else fireTimer(p); } };
/* 打開模擬考，等題庫載入。fullEar：照順序播放，真的有聲音後作答，做到第 stop 段就停；回傳唸過的內容。fullReading：一頁一頁作答到「檢查作答」 */
const fulling = async (store = {}, day = "2026-01-10", opt = {}) => { for (const k in earOpt) opt[k] ??= earOpt[k]; opt.hash = "#quiz"; const p = open(store, day, opt); p.app.ACT.mode("full"); await until(() => /把第 3 回留給模擬考/.test(p.quiz())); return p; };
function fullEar(p, pick, stop = 1e9) {
  const {app} = p, from = p.said.length; let last = ""; app.ACT.earPlay();
  for (let i = 0; i < 9000 && app.P.mode === "ear"; i++) { const m = app.P.ear, c = app.FX.cur[m.key.slice(4)].ear; if (c.i >= stop) return p.said.slice(from); const ids = app.earPages(c.qs)[c.i]; if (m.can === ids[0] && last !== ids[0]) { last = ids[0]; for (const id of ids) app.ACT.earPick(`${id}:${pick("ear" + id)}`); assert.doesNotMatch(p.quiz(), /正確答案|答對了|答錯了|逐字稿/); } if (app.TALK.list[app.TALK.i].t) { const u = p.uttered.at(-1); u.onstart({}); if (m.can === ids[0] && last !== ids[0]) continue; u.onend({}); } else fireTimer(p); }
  return p.said.slice(from);
}
/* 不播放，直接當作聽力做完 */
function skipEar(p, key, pick) { const s = p.app.FX.cur[key]; if (pick) for (const id of s.ear.qs) s.ear.picks[id] = pick(id); s.ear.i = p.app.earPages(s.ear.qs).length - 1; s.ear.heard = p.app.earPages(s.ear.qs).at(-1)[0]; p.app.ACT.fullOpen(key); p.app.ACT.earNext(); assert.match(p.quiz(), /聽力做完了/); }
function fullReading(p, pick, look = () => {}) {
  const {app} = p, {ACT} = app; for (let i = 0; i < 99 && app.P[app.P.mode].view === "play"; i++) { look(); const src = app.P.mode, c = app.FX.cur[app.P[src].key.slice(4)][src], ids = app[src + "Pages"](c.qs)[c.i]; for (const id of ids) ACT[src + "Pick"](`${id}:${pick(src + id)}`); ACT[src + "Step"]("1"); }
}
/* 一份裡某一邊的題目，直接從題目檔算 */
const fullIds = (all, src, key) => { const seen = {}, sets = new Map(); return [...all.values()].filter(x => x.src === src && x.id[0] === key[0]).filter(x => { if (!key[1]) return true; const s = x.set ?? x.id; if (!sets.has(s)) sets.set(s, seen[x.part] = (seen[x.part] ?? 0) + 1); const i = sets.get(s); return (x.part === 7 ? [2, 5, 7, 9, 11, 13, 15].includes(i) : x.part === 3 ? i % 2 === 0 : i % 2 === 1) === (key[1] === "a"); }).map(x => x.id); };
/* 今日練習：題庫直接從檔案讀，不靠網頁的程式。鍵是 mock1.31 這種寫法；set 相同的不能拆開 */
const PLAN_ZH = {mock: "文法", read: "閱讀", ear: "聽力"};
let planAll; const planBank = () => planAll ??= new Map([...mockSets().flatMap(d => [...d.p5.map(q => ({q, part: 5})), ...d.p6.flatMap((s, i) => s.qs.map(q => ({q, part: 6, set: `m${d.mock}.${i}`})))].map((x, i) => ({...x, src: "mock", store: "mock", id: `${d.mock}.${i + 1}`}))),
  ...readSets().flatMap(d => d.sets.flatMap((s, i) => s.qs.map(q => ({q, part: 7, set: `r${d.read}.${i}`}))).map((x, i) => ({...x, src: "read", store: "read", id: `${d.read}.${i + 1}`}))), ...earSets().flatMap(d => [...d.p2.map(q => ({q, part: 2})), ...[3, 4].flatMap(n => d["p" + n].flatMap((s, i) => s.qs.map(q => ({q, part: n, set: `e${d.listen}.${n}.${i}`}))))].map((x, i) => ({...x, src: "ear", store: "listen", id: `${d.listen}.${i + 1}`})))].map(({q, ...x}) => [x.src + x.id, {...x, t: q.t, a: q.a, n: q.opts.length}]));
/* 固定的紀錄：{mock: [[題型, 做過幾題, 錯幾題]]}，照題號順序，前面的是錯的 */
const planQ = (want, at = +new Date("2026-01-05T10:00:00")) => Object.fromEntries(Object.entries(want).map(([k, l]) => ["vocab." + k, JSON.stringify({cur: {}, done: {}, q: Object.fromEntries(l.flatMap(([t, n, bad]) => [...planBank().values()].filter(x => x.store === k && x.t === t).slice(0, n).map((x, i) => [x.id, {k: +(i >= bad), at: at + i}])))})]));
/* 打開弱點分析，等題庫載入 */
const planning = async (store = {}, day = "2026-01-10", opt = {}) => { const p = open(store, day, {hash: "#quiz", ...earOpt, ...opt}); p.app.ACT.mode("weak"); await until(() => /各 Part/.test(p.quiz())); return p; };
/* 相同 set 的題目切成一組 */
const groups = (ids, src, all) => ids.reduce((out, id) => { const s = all.get(src + id).set, l = out.at(-1); if (s && l && all.get(src + l[0]).set === s) l.push(id); else out.push([id]); return out; }, []);
/* 沒有重複的題目，同一段、同一組都完整而且連在一起、在同一步 */
function unsplit(s, all, cut = false) {
  const ids = s.steps.flatMap(x => [...x.qs].map(id => x.src + id)); assert.equal(new Set(ids).size, ids.length, "同一份裡有重複的題目");
  for (const x of s.steps) for (const g of groups([...x.qs], x.src, all)) { const {set} = all.get(x.src + g[0]); if (set) assert.deepEqual(g, [...all.values()].filter(y => y.set === set).map(y => y.id), "拆開了 " + set); }
}
/* 在今日練習裡往前做一步，用畫面上原本的按鈕；bad(題目) 回傳要不要故意答錯 */
function stepPlan(p, all, bad) {
  const {ACT, P} = p.app, x = p.app.PL.cur.day?.steps.find(x => !x.end), pick = id => { const y = all.get(P.mode + id); return `${id}:${bad(P.mode + id) ? (y.a + 1) % y.n : y.a}`; };
  if (P.mode === "mock") { const l = p.app.mockPages(x.qs)[x.i]; for (const id of l) if (x.picks[id] === undefined) ACT.mockPick(pick(id)); return ACT.mockStep("1"); }
  if (P.mode === "read") { if (P.read.view === "look") return ACT.planGo("day"); for (const id of x.qs) ACT.readPick(pick(id)); return ACT.readStep("1"); }
  if (P.mode === "ear") { const l = p.app.earPages(x.qs)[x.i]; if (!x.seen?.includes(l[0])) { ACT.earPlay(); p.uttered.at(-1).onstart({}); for (const id of l) ACT.earPick(pick(id)); if (l.length > 1) ACT.earShow(); } return ACT.earNext(); }
  if (P.plan?.view === "intro") return ACT.planGo("day"); throw Error("停在 " + P.mode + " " + P.plan?.view);
}
const doPlan = (p, all, bad) => { for (let i = 0; i < 300; i++) { if (p.app.P.mode === "plan" && p.app.P.plan.view === "result") return; stepPlan(p, all, bad); } throw Error("做不完"); };
/* 打開 Part 7 閱讀，等題庫載入 */
const reading = async (store = {}, day = "2026-01-10") => { const p = open(store, day, {hash: "#quiz"}); p.app.ACT.mode("read"); await until(() => p.app.RQ && /單獨練一組/.test(p.quiz())); return p; };
/* 打開模擬題，等題庫載入 */
const mock = async (store = {}, day = "2026-01-10") => { const p = open(store, day, {hash: "#quiz"}); p.app.ACT.mode("mock"); await until(() => p.app.MQ && /練單一題型/.test(p.quiz())); return p; };
/* 打開打怪；boss 為 null 時停在選怪物的畫面 */
async function fight(st, boss = 0, opt = {}) { const p = open(st, "2026-01-10", {hash: "#quiz", voices: [{lang: "en-US"}], ...opt}); p.app.ACT.mode("battle"); if (boss !== null) await p.app.ACT.fightStart(String(boss)); return p; }
/* 答打怪目前這題 */
const hit = (p, ok = true) => { const q = p.app.P.fight.q, a = q.type === "cloze" ? q.a : q.e.w; if (ok) p.app.ACT.setPick(a); else if (q.opts) p.app.ACT.setPick(q.opts.find(o => o !== a)); else p.app.ACT.setGiveUp(); assert.equal(p.app.P.fight.combo > 0, ok); };
/* 打開快答；start 為 false 時停在開始畫面 */
async function blitz(st, start = true, opt = {}) { const p = open(st, "2026-01-10", {hash: "#quiz", ...opt}); p.app.ACT.mode("blitz"); if (start) await p.app.ACT.blitzStart(); return p; }
/* 測試用的第二題，內容和 quiz 完全不同 */
const second = (e, i) => ({s: `Second sentence ${i} has an [answer${i}] here.`, zh: `第二題翻譯${i}`, why: `第二題說明${i}`, opts: ["x", "y", "z"].map(k => [k + i, e.pos[0], `選項${k}${i}`, `解析${k}${i}`])});
/* 作答目前這題，確認題目、答案、選項、翻譯、解析和朗讀都來自 z，沒有混到 other */
function same(p, z, other, wrong) {
  const q = p.app.T.q, a = z.s.match(/\[(.+?)\]/)[1], esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"), has = s => p.today().includes(s) || p.today().includes(esc(s));
  assert.equal(q.a, a); assert.deepEqual([...q.opts].sort(), [a, ...z.opts.map(o => o[0])].sort());
  assert.ok(has(z.s.split("[")[1].split("]")[1])); assert.ok(!has(z.zh), "作答前不顯示翻譯");
  p.app.ACT.dayPick(wrong ? q.opts.find(o => o !== a) : a);
  for (const s of [z.zh, z.why, ...z.opts.flatMap(o => [o[0], o[2], o[3]])]) assert.ok(has(s), s);
  assert.ok([z.s, z.s.replace(/[[\]]/g, "")].some(has), "朗讀的句子"); if (other) for (const s of [other.zh, other.why, other.s, other.s.replace(/[[\]]/g, "")]) assert.ok(!has(s), "混到另一題：" + s);
}
/* 多益：stars(單字, 第幾個) 回傳星數，0 是沒評；cur、done 等放在 more */
const rated = (stars, more = {}) => { const s = {}; toeicAll().forEach((e, i) => { const n = stars(e.w, i); if (n) s[e.w] = {s: n, at: 1}; }); return {"vocab.toeic": JSON.stringify({pick: "toeic", stars: s, done: [], words: {}, cur: null, ...more})}; };
/* 背完多益的一輪，回傳那一輪的單字 */
async function toeicRound(p, right) { await home(p); if (!p.app.X.cur) p.app.ACT.course("toeic"); await settle(); p.app.ACT.dayStart(); const l = [...p.app.X.cur.list]; finish(p, right); return l; }
const home = async p => { p.app.ACT.dayPause(); await settle(); };
/* 舊版存下的資料：完成了 rounds 這幾輪，沒有 end 也沒有 vocab.review */
const old = (rounds, on) => { const words = {}; for (const r of rounds) for (const e of roundWords(r)) words[e.w] = {r, on: on(r), ok: true}; return {"vocab.daily": JSON.stringify({done: rounds.map(r => ({r, on: on(r), right: 20, total: 20})), words, cur: null})}; };
/* 從頭到尾按一次流程：看完單字卡、答對全部題目 */
async function learned(r, day) {
  const p = open({}, day); await settle(); p.app.ACT.dayStart(); assert.equal(p.app.D.cur.r, r);
  for (let i = 0; i < 20; i++) p.app.ACT.dayStep(1);
  for (let i = 0; i < 20; i++) { p.app.ACT.dayPick(p.app.T.q.a); p.app.ACT.dayNext(); }
  assert.equal(p.app.D.done.at(-1).end, day); return p;
}
/* 標記多時會一次開好幾輪，很多字同一天到期，所以尖峰比沒標記高，但不會越積越多。
   門檻：用同樣規則的簡化模型跑 200 組種子、1000 天，標記 15 個最多積壓 113 字、最久 22 天清空，後半段不比前半段多 */
async function knownSim(wrong, seed) {
  const [a, b, c] = await Promise.all([0, 8, 15].map(k => simulate(60, wrong, seed, false, k)));
  const sum = [checkSim(a, "標記 0 個"), checkSim(b, "標記 8 個"), checkSim(c, "標記 15 個", 120, 25)];
  assert.ok(sum[1].rounds >= sum[0].rounds && sum[2].rounds >= sum[1].rounds, "標記越多，開新輪次不會變慢");
}
/* 把背到一半的一輪背完，right(單字) 決定第一次作答答對或答錯 */
function finish(p, right = () => true) {
  const {ACT, T} = p.app; if (!T.on) ACT.dayStart();
  const cur = () => p.app.D.cur ?? p.app.X?.cur;
  while (cur().phase === "cards") ACT.dayStep(1);
  while (cur()) { const q = T.q; ACT.dayPick(q.again || right(q.e.w) ? q.a : q.opts.find(o => o !== q.a)); ACT.dayNext(); }
}
/* 用上線版的程式實際操作，產生它會存下的資料 */
async function liveData(stage) {
  const src = execFileSync("git", ["show", "cd70f45:index.html"], {cwd: root, encoding: "utf8", maxBuffer: 1e8}).replace(/\r\n/g, "\n");
  const p = open({}, "2026-01-10", {scripts: compile(src, "S, ACT, T, save, get D() { return D; }")}), {S, ACT} = p.app; await settle();
  ACT.toggle("allocate"); ACT.toggle("comply"); S.book.comply.status = "known"; S.book.allocate.status = "review"; p.app.save("book", S.book);
  ACT.accent("uk"); ACT.rate("slow"); p.app.save("score", Object.assign(S.score, {right: 1, total: 2})); p.app.save("last", "comply"); p.app.save("cache", {comply: {w: "comply", zh: "遵守"}});
  ACT.dayStart(); ACT.toggle("difficulty");
  if (stage === "單字卡") for (let i = 0; i < 5; i++) ACT.dayStep(1);
  if (stage === "克漏字") { for (let i = 0; i < 20; i++) ACT.dayStep(1); for (let i = 0; i < 7; i++) { ACT.dayPick(p.app.T.q.a); ACT.dayNext(); } }
  if (stage === "背完") { let i = 0; finish(p, () => ++i > 3); }
  return p.store;
}
const HAVE = fs.readdirSync(new URL("rounds", root)).length; // 現有幾輪單字檔
/* 模擬每天準時做：先複習，能開新的一輪就背完它。還沒寫的輪次，用現有單字檔的內容改名代替；real：只用真的單字檔；known：每輪把前幾個字標記為「我會了」 */
async function simulate(days, wrong, seed, real = false, known = 0, mix = false, extra = null) { // mix：NGSL 和多益輪流，多益的字全部背完後只背 NGSL；extra：每天最後多做的事
  let x = seed; const right = () => { x = (x * 48271) % 2147483647; return x / 2147483647 >= wrong; }; // 固定種子，每次結果相同
  let y = seed + 1; const random = () => (y = (y * 48271) % 2147483647) / 2147483647; // 題目順序也要固定，不然標記的字答錯幾個每次不同
  const round = f => { const r = +f.match(/rounds\/(\d+)/)?.[1]; return !real && r > HAVE ? {round: r, words: roundWords((r - 1) % HAVE + 1).map(e => ({...e, w: e.w + r}))} : null; };
  const store = mix ? rated((w, i) => i % 3 + 1) : {}, rows = []; let turn = 0; const {addDays} = open().app; let day = "2026-01-01";
  for (let i = 1; i <= days; i++, day = addDays(day, 1)) {
    const p = open(store, day, {round, random}); await settle(); // 每天重新開網頁
    const due = p.app.dueAll().length; let miss = 0;
    const n = due ? await review(p, () => { const ok = right(); if (!ok) miss++; return ok; }) : 0, left = p.app.dueAll().length;
    if (mix && !left) { p.app.ACT.course(turn % 2 && p.app.X.done.length < toeicAll().length / 20 ? "toeic" : "ngsl"); await settle(); }
    const shown = /id="dayGo" >開始/.test(p.today()); if (!shown && !left) assert.match(p.today(), /還沒準備好/);
    if (shown) p.app.ACT.dayStart(); // 和使用者一樣，畫面上有能按的「開始」才按
    const kind = p.app.X.cur ? "toeic" : "ngsl", r = (p.app.X.cur ?? p.app.D.cur)?.r ?? null; if (r) { turn++; for (let k = 0; k < known; k++) p.app.ACT.dayKnown(p.today().match(/data-act="dayKnown" data-v="([^"]+)"/)[1]); finish(p, right); }
    extra?.(p, random); rows.push({i, day, due, n, miss, left, r, kind});
    if (left) { assert.equal(r, null, `第 ${i} 天還有積壓，不能開新的一輪`); assert.equal(n, 30, `第 ${i} 天要複習滿 30 字才會有積壓`); }
    else if (!real) assert.ok(r, `第 ${i} 天沒有積壓，要能開新的一輪`);
  }
  return rows;
}
/* 門檻：另外用 200 組隨機種子各跑 365 天，最多積壓 70 字、最久 14 天清空；有累積的話（舊規則 60 天就積壓 880 字）一定會超過 */
function checkSim(rows, name, most = 80, days = 20) {
  const half = rows.length / 2, max = a => Math.max(...a.map(x => x.left)); let run = 0, longest = 0;
  for (const x of rows) longest = Math.max(longest, run = x.left ? run + 1 : 0);
  assert.ok(rows.every(x => x.n <= 30), name); assert.ok(max(rows) <= most, `${name}：積壓最多 ${max(rows)}`); assert.ok(longest <= days, `${name}：連續積壓 ${longest} 天`);
  assert.ok(rows.slice(half).some(x => !x.left), name + "：後半段要能清空");
  return {max1: max(rows.slice(0, half)), max2: max(rows.slice(half)), longest, rounds: rows.filter(x => x.r).length, reviews: rows.reduce((s, x) => s + x.n, 0), full: rows.filter(x => x.n === 30).length};
}
/* 交替時，兩邊的輪次各自從 1 開始連續編號 */
function checkMix(rows) {
  const s = checkSim(rows, "交替"); for (const k of ["ngsl", "toeic"]) { const l = rows.filter(x => x.r && x.kind === k).map(x => x.r); assert.ok(l.length > 4, k); assert.deepEqual(l, l.map((_, i) => i + 1), k); }
  return s;
}
/* 按「開始複習」答完今天的字，right(單字, 第幾題) 決定答對或答錯；回傳題數 */
async function review(p, right = () => true) {
  p.app.ACT.reviewStart(); let i = 0;
  while (p.app.RV.on) {
    if (!p.app.T.q) { await settle(); if (!p.app.T.q) break; }
    const q = p.app.T.q; p.app.ACT.dayPick(right(q.e.w, i) ? q.a : q.opts.find(o => o !== q.a)); i++;
    assert.match(p.today(), /選項解析/); p.app.ACT.dayNext(); assert.ok(i <= 30);
  }
  await settle(); return i;
}
/* 打開單字庫；asked 是要過的檔案 */
const until = async f => { for (let i = 0; i < 500; i++) { if (f()) return; await settle(); } throw Error("等不到"); };
const bank = async (store = {}, opt = {}) => { const asked = [], p = open(store, "2026-01-10", {hash: "#words", ...opt, offline: f => { asked.push(f); return opt.offline?.(f); }}); await until(() => p.app.BK.rows); await settle(); return {p, asked}; };
const file = text => ({name: "b.json", size: text.length, text: async () => text});
/* 一份有收藏、兩輪進度、設定的資料 */
function sample() {
  const words = {}; for (const r of [1, 2]) for (const e of roundWords(r)) words[e.w] = {r, on: "2026-01-0" + r, ok: true};
  const e = {src: "ai", core: "", syn: [], ant: [], fam: [], root: [], tip: "", ...roundWords(1)[0]};
  return {"vocab.book": JSON.stringify({allocate: {status: "known", at: 1}, difficulty: {status: "new", at: 2, entry: e}}), "vocab.voice": '{"accent":"uk","rate":"slow"}', "vocab.score": '{"right":3,"total":5}',
    "vocab.daily": JSON.stringify({done: [1, 2].map(r => ({r, on: "2026-01-0" + r, right: 20, total: 20})), words, cur: null})};
}
/* 填考試日期 */
function setExam(p, name, date) { p.app.ACT.examEdit(); p.els["#examName"] = {value: name, focus() {}}; p.els["#examDate"] = {value: date, focus() {}}; p.app.ACT.examSave(); }
const liveOf = c => execFileSync("git", ["show", c + ":index.html"], {cwd: root, encoding: "utf8", maxBuffer: 1e8}).replace(/\r\n/g, "\n");
const five = async p => { await p.app.ACT.fiveStart(); await settle(); assert.equal(p.app.F.state, "ask"); };
/* 背過這些多益單字的資料 */
const toeicPast = (words, review) => ({"vocab.toeic": JSON.stringify({pick: "toeic", stars: {}, done: [{r: 1, on: "2026-01-01", end: "2026-01-01", right: words.length, total: words.length}], words: Object.fromEntries(words.map(w => [w, {r: 1, on: "2026-01-01", ok: true}])), cur: null}), "vocab.review": JSON.stringify(review)});
/* 看完現在這篇，前 n 格答錯 */
function playWrong(p, level, n) { for (const [i, x] of p.app.P.story.d.parts.entries()) { const no = i < n; if (level === "spell") p.app.ACT.storySpell(no ? "" : blank(x)); else p.app.ACT.storyPick(!no ? blank(x) : level === "bank" ? blank(p.app.P.story.d.parts[i + 1]) : x.opts[0][0]); p.app.ACT.storyNext(); } }
/* 填空劇情 */
const blank = p => p.s.match(/\[(.+?)\]/)[1], esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"), optsIn = p => [...p.quiz().matchAll(/data-act="storyPick" data-v="([^"]+)"/g)].map(m => m[1]);
const storyAll = () => fs.readdirSync(new URL("stories", root)).sort().map(f => JSON.parse(fs.readFileSync(new URL("stories/" + f, root), "utf8"))), talkOpt = {timers: true, voices: [{lang: "en-US", localService: true}]};
/* 朗讀現在有沒有在等；讓它的時間到 */
const waits = p => +p.timers.has(p.app.TALK.timer), fireTimer = p => { assert.equal(waits(p), 1); const id = p.app.TALK.timer, t = p.timers.get(id); p.timers.delete(id); t.f(); };
/* 24 篇在正常語速下送去朗讀的文字，null 是空格的停頓 */
async function spokenAll() {
  const p = await story({}), out = []; for (let n = 1; n <= 24; n++) {
    const rows = []; p.app.ACT.storyRestart(String(n)); const s = p.app.P.story, add = (what, key) => rows.push({what, list: [...p.app.talkList(s, key)]});
    for (const [i, x] of s.d.parts.entries()) { add(`第 ${i + 1} 段作答前`, "p" + i); p.app.ACT.storyPick(x.turn ? x.opts[0][0] : blank(x)); add(`第 ${i + 1} 段作答後`, "p" + i); if (x.turn) add(`第 ${i + 1} 段的分支`, "t" + i); p.app.ACT.storyNext(); }
    for (const end of ["good", "bad"]) { s.end = end; add(end === "good" ? "好結局" : "遺憾結局", "e"); } out.push({n, title: s.d.title, rows});
  }
  return out;
}
/* 單字庫現在的樣子 */
const bankIn = p => [...p.quiz().matchAll(/data-act="storyPick" data-v="([^"]+)" (disabled)?>(?:<s>)?([^<]+)/g)].map(m => ({v: m[1], used: !!m[2], t: m[3]}));
/* 還沒作答的格子不能有中文和解說 */
const noZh = (p, d, i) => { for (const x of d.parts.slice(i)) assert.ok(![x.zh, x.why, x.mean].some(t => p.quiz().includes(esc(t))), `作答前出現 ${x.w} 的中文`); };
async function story(store, opt = {}) { const p = open(store, "2026-01-10", {hash: "#quiz", ...opt}); await settle(); p.app.ACT.mode("story"); await settle(); p.app.ACT.storyOpen("1"); return p; }
/* 一篇 5 格的自己的故事；blorptastic 是字典裡沒有的字 */
const mine = () => ({kind: "campus", title: "A Small Room", zh: "小房間", end: {good: {s: "She was happy.", zh: "她很開心。"}, bad: {s: "She was sad.", zh: "她很難過。"}},
  parts: ["lease", "blorptastic", "refund", "invoice", "ladder"].map((w, i) => ({s: `She saw a [${w}] in room ${i}.`, zh: `她看到${i}。`, w, pos: "n.", mean: "意思", why: "說明", opts: ["apple", "table", "river"].map(o => [o, "n.", "中文", "不對"]), ...(i < 3 ? {turn: {s: "She fell down.", zh: "她跌倒了。"}} : {})}))});
/* 列出 24 篇會送去朗讀的文字：node tools/test_app.mjs talk。⏸ 是空格的停頓；加 json 輸出給音素檢查用 */
if (process.argv[2] === "talk") {
  const all = await spokenAll(); if (process.argv[3] === "json") console.log(JSON.stringify(all));
  else for (const d of all) { console.log(`\n## ${d.n}. ${d.title}\n`); for (const x of d.rows) console.log(`- ${x.what}：${x.list.map(t => t ?? "⏸").join(" ／ ")}`); }
  process.exit(0);
}
if (process.argv[2] === "sim") {
  for (const [name, days, wrong, real, known, mix] of [["全部答對", 60, 0], ["答錯 20%", 60, .2], ["全部答對，只用現有單字檔", 60, 0, true], ["答錯 20%，只用現有單字檔", 60, .2, true], ["交替，全部答對", 60, 0, false, 0, true], ["交替，答錯 20%", 60, .2, false, 0, true], ...[0, 8, 15].flatMap(k => [[`標記 ${k} 個，全部答對`, 60, 0, false, k], [`標記 ${k} 個，答錯 20%`, 60, .2, false, k]])]) {
    if (process.argv[3] && !name.startsWith(process.argv[3])) continue;
    const rows = await simulate(days, wrong, 1, real, known, mix);
    console.log(`\n## ${name}\n\n| 天 | 到期 | 複習 | 答錯 | 積壓 | 新輪次 |\n|--:|--:|--:|--:|--:|:--|`);
    for (const x of rows) console.log(`| ${x.i} | ${x.due} | ${x.n} | ${x.miss} | ${x.left} | ${x.r ? `${x.kind === "toeic" ? "多益" : ""}第 ${x.r} 輪` : "—"} |`);
    let sum; try { sum = checkSim(rows, name); } catch (e) { sum = "未通過：" + e.message; } console.log("\n" + JSON.stringify(sum));
  }
  process.exit(0);
}
const only = process.argv[2]; let bad = 0;
for (const [name, f] of Object.entries(tests)) {
  if (only && (only[0] === "!" ? name.includes(only.slice(1)) : !name.includes(only))) continue; // 「!模擬」表示除了模擬以外
  try { await f(); console.log("通過  " + name); } catch (e) { bad++; console.log("失敗  " + name + "\n" + e.stack); }
}
process.exit(bad ? 1 : 0);
