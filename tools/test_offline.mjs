// 用真的瀏覽器測試離線使用、更新和停用：node tools/test_offline.mjs。需要 Chrome 或 Edge，不用安裝套件。
// 網站放在 /vocab-page/ 底下，和 GitHub Pages 相同；「離線」是真的把伺服器關掉，外部網站也連不到。只跑一部分：node tools/test_offline.mjs 更新
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {serve, browser, sleep, until} from "./browser.mjs";
import {build} from "./build_sw.mjs";

const raw = f => fs.readFileSync(new URL("../" + f, import.meta.url)), roundOf = n => JSON.parse(raw(`rounds/${String(n).padStart(3, "0")}.json`)).words;
const iso = n => { const d = new Date(Date.now() + n * 864e5), p = x => String(x).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const mockFiles = fs.readdirSync(new URL("../mock/", import.meta.url)).length; // 模擬題有幾回
const toeicFiles = fs.readdirSync(new URL("../toeic/", import.meta.url)).length, toeicWords = () => fs.readdirSync(new URL("../toeic/", import.meta.url)).sort().flatMap(f => JSON.parse(raw("toeic/" + f)).words);
/* 在畫面上評 20 個字、選多益、背完一輪；第 1 個字評 5 顆星，第 21 個字補上 */
async function toeicOnScreen(p) {
  await view(p, "today"); await p.click("a.btn[href='#toeic']"); const all = toeicWords().map(e => e.w);
  await until(() => p.eval(`document.querySelectorAll("[data-row]").length === 20`), "快篩"); for (const [i, w] of all.slice(0, 20).entries()) await p.click(`.stars button[data-v="${i ? i % 3 + 1 : 5}|${w}"]`);
  await p.click("#rateNext"); await p.click(`.stars button[data-v="1|${all[20]}"]`); await view(p, "today"); await until(() => p.eval(`!!document.querySelector("[data-act=course]")`), "選單字"); await p.click("[data-act=course][data-v=toeic]");
  await until(() => p.eval(`!!document.querySelector("#dayGo:not([disabled])")`), "可以開始多益"); await doRound(p, "toeic");
  const t = await get(p, "toeic"); assert.equal(t.cur, null); assert.deepEqual(t.done, [{r: 1, on: iso(0), end: iso(0), right: 19, total: 20}]); assert.deepEqual(Object.keys(t.words).sort(), all.slice(1, 21).sort());
  const v = await get(p, "review"); assert.ok(Object.keys(t.words).every(w => v[w].s === 0 && v[w].due === iso(1)), "排進複習"); return t;
}
/* 昨天背完第 1 輪，今天有 20 個字要複習 */
const past = () => { const words = {}, review = {}; for (const e of roundOf(1)) { words[e.w] = {r: 1, on: iso(-1), ok: true}; review[e.w] = {s: 0, due: iso(0), last: null}; }
  return {"vocab.daily": JSON.stringify({done: [{r: 1, on: iso(-1), end: iso(-1), right: 20, total: 20}], words, cur: null}), "vocab.review": JSON.stringify(review), "vocab.book": '{"allocate":{"status":"known","at":1}}', "vocab.voice": '{"accent":"uk","rate":"slow"}'}; };
const store = p => p.eval("JSON.stringify(Object.fromEntries(Object.entries(localStorage).sort()))").then(JSON.parse), get = async (p, k) => JSON.parse((await store(p))["vocab." + k] ?? "null");
const seed = (p, data) => p.eval(`localStorage.clear(); for (const [k, v] of Object.entries(${JSON.stringify(data)})) localStorage.setItem(k, v)`);
const errors = p => p.logs.filter(l => !/fonts\.googleapis/.test(l)); // 測試的瀏覽器連不到外部，字型一定失敗
const view = async (p, v) => { await p.eval(`location.hash = "${v}"`); await until(() => p.eval(`!document.querySelector("#v-${v}").hidden`), "切到 " + v); };
const seen = (p, sel, re) => until(async () => re.test(await p.text(sel)), `${sel} 出現 ${re}`); // 剛打開或重新整理時，文字要等單字檔載入才會出來
const status = async p => { await view(p, "backup"); return p.text("#offline"); };
const ready = p => until(async () => (await status(p)).includes("可以離線使用"), "可以離線使用", 40000);
const cached = p => p.eval(`(async () => { const l = []; for (const n of await caches.keys()) for (const q of await (await caches.open(n)).keys()) l.push(q.url); return l; })()`);
const bar = p => p.eval(`!document.querySelector("#update").hidden && document.querySelector("#update").innerText`);
/* 改過首頁標題和一個單字檔的新版 */
function release(site, {title = "單字頁新版", zh = "新版的中文", extra = []} = {}) {
  const r1 = JSON.parse(raw("rounds/001.json")); r1.words[0].zh = zh;
  const over = new Map([["index.html", Buffer.from(raw("index.html").toString().replace(">單字頁</h1>", `>${title}</h1>`))], ["rounds/001.json", Buffer.from(JSON.stringify(r1))], ["sw.js", raw("sw.js")], ...extra]);
  const r = build(over); assert.equal(r.ok, false); over.set("index.html", Buffer.from(r["index.html"])).set("sw.js", Buffer.from(r["sw.js"])); site.over = over; return r;
}
const versionOf = async p => (await until(() => p.eval(`(async () => { const r = await navigator.serviceWorker.getRegistration(); return new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = e => ok(e.data); r.active.postMessage({type: "info"}, [c.port2]); }); })()`), "版本")).n;
/* 等到換成第 n 版。不能問 Service Worker：舊版正在回話時，瀏覽器會延後換手，問得越勤越換不過去。
   新版啟用後會記下自己的檔案清單，所以從網頁看那份清單裡的首頁是第幾版 */
const swapped = (p, n, what) => until(() => p.eval(`(async () => {
  const c = await caches.open("vocab-page-files"), l = await (await c.match(new URL("./?list", location).href))?.json(), home = l?.find(u => u.includes("/index.html?")), r = await navigator.serviceWorker.getRegistration();
  return !!home && r.active?.state === "activated" && !!(await (await c.match(home))?.text())?.includes('const SITE = {"n":${n},');
})()`), what);

/* 看完單字卡，再答完 20 題，第一題故意答錯；answers：單字檔裡每個答案 */
async function doRound(p, n) {
  const words = n === "toeic" ? toeicWords() : roundOf(n), right = new Set(words.map(e => e.quiz.s.match(/\[(.+?)\]/)[1])); let wrong = 0, asked = 0;
  await p.click("#dayGo");
  for (let i = 0; i < 20; i++) await p.click("#dayGo"); // 最後一張的按鈕是「開始考克漏字」
  for (; asked < 60; asked++) {
    const o = await p.eval(`[...document.querySelectorAll("[data-act=dayPick]")].map(b => b.dataset.v)`); if (!o.length) break;
    const s = await p.text("#v-today p.font-en"), e = words.find(e => plain(e.quiz.s) === plain(s)); assert.ok(e, "找不到題目：" + s);
    const a = e.quiz.s.match(/\[(.+?)\]/)[1], v = wrong ? a : o.find(x => x !== a); wrong ||= 1;
    await p.click(`[data-act=dayPick][data-v="${v}"]`); await p.click("[data-act=dayNext]");
  }
  assert.equal(asked, 21); assert.ok(right.size);
}
const plain = s => s.replace(/\[.*?\]/, "").replace(/\ba\(n\)|\ban\b|\ba\b/gi, "a").replace(/[^a-z]/gi, "").toLowerCase();

const storyFiles = () => fs.readdirSync(new URL("../stories/", import.meta.url)).sort().map(f => JSON.parse(raw("stories/" + f))), blankIn = p => p.s.match(/\[(.+?)\]/)[1];
/* 在畫面上看完一篇故事；wrong 是要填錯的格子，wide 會在每一段檢查寬度 */
async function playStory(p, d, wrong, wide = async () => {}) {
  if (await p.eval(`!document.querySelector("#storyNow")`)) await p.click(`[data-act=storyOpen][data-v="${d.story}"]`);
  for (const [i, x] of d.parts.entries()) {
    const no = wrong.includes(i), a = no ? x.opts[i % 3][0] : blankIn(x); await wide(`${d.title.slice(0, 30)} 第 ${i + 1} 段`); await p.click(`[data-act=storyPick][data-v="${a}"]`);
    const t = await p.text("#storyNow"); assert.match(t, no ? /答錯了/ : /答對了/); assert.equal(/劇情走偏了/.test(t), no && !!x.turn); assert.ok(!t.includes(x.zh), "中文預設收起來");
    for (const k of ["z", "t"]) if (await p.eval(`!!document.querySelector('[data-act=storyShow][data-v="${k + i}"]')`)) await p.click(`[data-act=storyShow][data-v="${k + i}"]`); assert.ok((await p.text("#storyNow")).includes(x.zh)); await wide(`${d.title.slice(0, 30)} 第 ${i + 1} 段的解說`); await p.click("#storyGo");
  }
  const good = d.parts.length - wrong.length >= Math.ceil(d.parts.length * .7); assert.match(await p.text("#v-quiz"), good ? /好結局/ : /遺憾結局/); await wide("結局");
}

/* 假的語音：said 是送去唸的內容，live 是正在唸的句數，left 是離開網頁時還有沒有在唸，slow 是每一句唸幾毫秒。
   notes 是第一段的朗讀狀態變過的內容：狀態可能只出現幾十毫秒，電腦忙的時候從外面問會漏掉。
   ok 正常；fail 第二句失敗；hang 沒有任何回應；zh 只有中文語音；none 瀏覽器不支援 */
const fakeVoice = mode => mode === "none" ? `delete window.speechSynthesis; delete window.SpeechSynthesisUtterance; Object.defineProperty(window, "speechSynthesis", {value: undefined});` : `
  window.said = []; window.notes = []; new MutationObserver(() => { const t = document.querySelector("[data-talk=p0]")?.innerText; if (t !== undefined && t !== notes.at(-1)) notes.push(t); }).observe(document, {subtree: true, childList: true, characterData: true}); window.live = 0; window.slow = 30; let cur = null, n = 0;
  Object.defineProperty(window, "speechSynthesis", {value: Object.assign(new EventTarget(), {getVoices: () => [{lang: "${mode === "zh" ? "zh-TW" : "en-US"}", localService: true}], cancel() { const u = cur; cur = null; live = 0; sessionStorage.setItem("left", 0); if (u) setTimeout(() => u.onerror?.({error: "interrupted"})); },
    speak(u) { said.push(u); cur = u; live = 1; sessionStorage.setItem("left", 1); if ("${mode}" === "hang") return; const mine = f => () => { if (cur === u) f(); }; setTimeout(mine(() => u.onstart?.({})), 1); setTimeout(mine(() => { cur = null; live = 0; if ("${mode}" === "fail" && ++n === 2) u.onerror?.({error: "synthesis-failed"}); else u.onend?.({}); }), slow); }})});
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };`;
/* 多益聽力：全部題目，和打開聽力首頁。假的語音有兩種聲音；extra 是要先執行的程式，keep 表示不清除資料 */
const earAll = () => { const d = JSON.parse(raw("listen/001.json")); return [...d.p2, ...[...d.p3, ...d.p4].flatMap(s => s.qs)]; };
const earPage = async (b, site, mode, extra = "", keep) => {
  const p = await b.page(null, {width: 375, height: 812}); await p.cmd("Page.addScriptToEvaluateOnNewDocument", {source: extra + fakeVoice(mode) + (mode === "ok" ? `speechSynthesis.getVoices = () => ["Zira", "David"].map(n => ({lang: "en-US", name: "Microsoft " + n, localService: true}));` : "")});
  await p.go(site.url + "#quiz"); if (!keep) { await p.eval("localStorage.clear()"); await p.reload(); } await p.click("[data-act=mode][data-v=ear]"); await until(() => p.eval(`!!document.querySelector("[data-act=earOpen]")`), "聽力首頁"); return p;
};
/* 在畫面上做今日練習：每一步都按原本的按鈕。bad(第幾題) 要不要故意答錯；stop 是做幾頁就停 */
const planKey = () => { const m = new Map(); for (const f of fs.readdirSync(new URL("../mock/", import.meta.url)).sort()) { const d = JSON.parse(raw("mock/" + f)); [...d.p5, ...d.p6.flatMap(s => s.qs)].forEach((q, i) => m.set(`mockPick ${d.mock}.${i + 1}`, q)); } JSON.parse(raw("read/001.json")).sets.flatMap(s => s.qs).forEach((q, i) => m.set(`readPick 1.${i + 1}`, q)); earAll().forEach((q, i) => m.set(`earPick 1.${i + 1}`, q)); return m; };
async function runPlan(p, bad, look = () => {}, stop = 200) {
  const key = planKey(); let no = 0; const has = s => p.eval(`!!document.querySelector(${JSON.stringify(s)})`);
  for (let i = 0; i < stop; i++) {
    const kind = await until(async () => { if (/下次建議/.test(await p.text("#v-quiz"))) return "end"; for (const k of ["mockPick", "readPick", "earPick"]) if (await has(`[data-act=${k}]`)) return k; }, "今日練習的下一頁"); if (kind === "end") return;
    if (kind === "earPick" && await has("#earGo.btn-main") && !await p.eval("live")) await p.click("#earGo"); if (kind === "earPick") await until(() => has("[data-act=earPick]:not([disabled]),#earNext"), "開放作答");
    const ids = await p.eval(`[...new Set([...document.querySelectorAll("[data-act=${kind}]:not([disabled])")].map(e => e.dataset.v.split(":")[0]))]`); await look(`${kind} ${ids[0]} 作答`); if (kind === "readPick") await p.click("[data-act=readTab][data-v=q]").catch(() => {}); if (kind === "readPick") await look(`${ids[0]} 題目`);
    for (const id of ids) { const q = key.get(`${kind} ${id}`); await p.click(`[data-act=${kind}][data-v="${id}:${bad(no++) ? (q.a + 1) % q.opts.length : q.a}"]`); }
    if (kind === "earPick" && await has("[data-act=earShow]")) await p.click("[data-act=earShow]"); if (kind === "readPick") { await p.click("#readNext"); await until(() => has("[data-act=planGo]"), "閱讀的解說"); } await look(`${kind} ${ids[0]} 解說`); await p.click(kind === "mockPick" ? "#mockNext" : kind === "earPick" ? "#earNext" : "[data-act=planGo]");
  }
}
const wideOk = async (p, what) => assert.equal(await p.eval("document.documentElement.scrollWidth - innerWidth"), 0, what + " 左右捲動");
const toStory = async p => { await p.click("[data-act=mode][data-v=story]"); await until(() => p.eval(`!!document.querySelector("[data-act=storyOpen]")`), "故事清單"); await sleep(300); };

const tests = {
  "離線：關掉網路重新開啟，背一輪、複習、快答、打怪，進度都存下來": async (site, b) => {
    const p = await b.page(site.url, {width: 375, height: 812}); await seed(p, past()); await p.reload(); await ready(p);
    await site.down(); await p.close(); // 真的關掉伺服器，再開新的分頁
    const q = await b.page(site.url, {width: 375, height: 812});
    assert.match(await q.text("#v-today"), /今日待複習 20 字/); assert.equal(await q.eval("getComputedStyle(document.querySelector('header')).backgroundColor") !== "rgba(0, 0, 0, 0)", true, "樣式");
    await q.click("[data-act=reviewStart]");
    for (let i = 0; i < 20; i++) {
      const s = await until(() => q.text("#v-today p.font-en"), "複習題目"), e = roundOf(1).find(e => plain(e.quiz2.s) === plain(s)); assert.ok(e, s);
      await q.click(`[data-act=dayPick][data-v="${e.quiz2.s.match(/\[(.+?)\]/)[1]}"]`); await q.click("[data-act=dayNext]");
    }
    let v = await get(q, "review"); assert.ok(roundOf(1).every(e => v[e.w].s === 1 && v[e.w].due === iso(3)), "複習進度");
    await until(() => q.eval(`!!document.querySelector("#dayGo:not([disabled])")`), "可以開始第 2 輪"); await doRound(q, 2);
    const d = await get(q, "daily"); assert.equal(d.cur, null); assert.deepEqual(d.done[1], {r: 2, on: iso(0), end: iso(0), right: 19, total: 20});
    v = await get(q, "review"); assert.equal(Object.keys(v).length, 40); assert.equal(Object.keys(await get(q, "miss")).length, 1);
    // 快答：跑滿 60 秒太久，把時鐘往前撥到時間到
    await view(q, "quiz"); await q.click("[data-act=mode][data-v=blitz]"); await q.click("[data-act=blitzStart]"); await until(() => q.text("#blitzWord"), "快答");
    const zh = new Map([1, 2].flatMap(n => roundOf(n).map(e => [e.w, e.zh])));
    for (let i = 0; i < 5; i++) { await sleep(300); const w = await q.text("#blitzWord"); assert.ok(zh.has(w), w); await q.click(`[data-act=blitzPick][data-v="${w}"]`); }
    await q.eval("{ const now = Date.now; Date.now = () => now() + 61000; }"); await until(async () => /時間到/.test(await q.text("#v-quiz")), "快答結束");
    assert.deepEqual((await get(q, "game")).blitz, {best: 70, combo: 5}); await q.eval("{ const now = Date.now; Date.now = () => now() - 61000; }");
    // 打怪：全部答對
    await q.click("[data-act=mode][data-v=battle]"); await q.click("[data-act=fightStart]"); const all = [1, 2].flatMap(roundOf);
    for (let i = 0; i < 40; i++) {
      await until(() => q.eval(`!!document.querySelector("#v-quiz [data-act=setPick], #spellForm")`), "打怪題目");
      const t = await q.text("#v-quiz");
      if (t.includes("你聽到")) await q.click("[data-act=setNext]"); // 聽不到，換題
      else if (await q.eval(`!!document.querySelector("#spellForm")`)) {
        const c = await q.text("#v-quiz p.text-2xl"), e = all.filter(e => e.zh.replace(new RegExp(e.w, "gi"), "＿＿") === c && t.includes(`第一個字母是 ${e.w[0]}`)); assert.ok(e.length, c);
        await q.eval(`document.querySelector("#spellIn").value = ${JSON.stringify(e[0].w)}; document.querySelector("#spellForm").requestSubmit()`);
      } else {
        const s = plain(await q.text("#v-quiz p.font-en")), e = all.flatMap(e => [e.quiz, e.quiz2]).find(z => plain(z.s) === s); assert.ok(e, s);
        await q.click(`[data-act=setPick][data-v="${e.s.match(/\[(.+?)\]/)[1]}"]`);
      }
      const next = await q.eval(`!!document.querySelector("[data-act=fightNext]")`); if (next) await q.click("[data-act=fightNext]");
      if ((await get(q, "game")).fight.win) break;
    }
    assert.equal((await get(q, "game")).fight.win, 1, "打贏一場");
    const before = await store(q); await q.reload(); assert.deepEqual(await store(q), before, "重新整理後紀錄都在"); await view(q, "today"); assert.match(await q.text("#v-today"), /今天的 20 個字背完了/);
    // 最後一輪之後，離線也要說明還沒有新的單字，不是載入失敗
    const words = {}, done = []; for (let r = 1; r <= 91; r++) { done.push({r, on: iso(r - 200), end: iso(r - 200), right: 1, total: 20}); words[roundOf(r)[0].w] = {r, on: iso(r - 200), ok: true}; }
    await seed(q, {"vocab.daily": JSON.stringify({done, words, cur: null}), "vocab.review": JSON.stringify(Object.fromEntries(Object.keys(words).map(w => [w, {s: 4, due: null, last: iso(-1)}])))}); await q.reload();
    await until(async () => /第 92 輪的單字還沒準備好/.test(await q.text("#v-today")), "第 92 輪");
  },
  "升級：線上版（abe1bbe）背到一半時升級，離線評分、背完一輪多益，進度都存下來": async (site, b) => {
    const cwd = new URL("../", import.meta.url), old = f => execFileSync("git", ["show", "abe1bbe:" + f], {cwd, maxBuffer: 1e8}), had = new Set(String(execFileSync("git", ["ls-tree", "-r", "--name-only", "abe1bbe"], {cwd})).split("\n"));
    site.over = new Map(["index.html", "sw.js", "dict/near.json"].map(f => [f, old(f)])); site.hook = f => had.has(f) ? null : 404;
    const p = await b.page(site.url, {width: 375, height: 812}), done = past(), r = JSON.parse(done["vocab.review"]); for (const w in r) r[w].due = iso(3); await seed(p, {...done, "vocab.review": JSON.stringify(r)}); await p.reload(); await ready(p); assert.ok(!(await p.text("#v-today")).includes("多益"));
    await view(p, "today"); await p.click("#dayGo"); await p.click("#dayGo"); const before = await store(p); assert.equal(JSON.parse(before["vocab.daily"]).cur.card, 1); // NGSL 第 2 輪看到第 2 張卡
    site.over = new Map(); site.hook = null; await p.reload(); await ready(p); await swapped(p, build().n, "換成新版"); assert.deepEqual(await store(p), before, "升級後 localStorage 完全沒變");
    await site.down(); await p.close(); const q = await b.page(site.url, {width: 375, height: 812}); assert.deepEqual(await store(q), before); await seen(q, "#v-today", /第 2 張單字卡/); assert.equal(await q.eval(`!!document.querySelector("[data-act=course]")`), false, "背到一半不能換");
    // 沒背到一半的進度，離線背一輪多益
    const d = JSON.parse(before["vocab.daily"]); d.cur = null; await seed(q, {...before, "vocab.daily": JSON.stringify(d)}); await q.reload(); await toeicOnScreen(q);
    const now = await store(q); assert.equal(now["vocab.daily"], JSON.stringify(d), "NGSL 的進度不變"); await q.reload(); assert.deepEqual(await store(q), now); await seen(q, "#v-today", /多益第 1 輪/); assert.match(await q.text("#v-today"), /今天的 20 個字背完了/);
    await site.up(); await q.reload(); assert.deepEqual(await store(q), now); await ready(q); assert.deepEqual(errors(q), []);
  },
  "升級：200 字版（b3e9477）評完、背到一半時升級，離線評新單字、背一輪，進度都存下來，375 px 沒有跑版": async (site, b) => {
    const cwd = new URL("../", import.meta.url), old = f => execFileSync("git", ["show", "b3e9477:" + f], {cwd, maxBuffer: 1e8}), had = new Set(String(execFileSync("git", ["ls-tree", "-r", "--name-only", "b3e9477"], {cwd})).split("\n")), all = toeicWords().map(e => e.w);
    site.over = new Map(["index.html", "sw.js", "dict/near.json"].map(f => [f, old(f)])); site.hook = f => had.has(f) ? null : 404;
    // 舊版：評完 200 字，複習還沒到期，在畫面上開一輪，看到第 3 張單字卡
    const p = await b.page(site.url, {width: 375, height: 812}), done = past(), r = JSON.parse(done["vocab.review"]); for (const w in r) r[w].due = iso(3); const stars = Object.fromEntries(all.slice(0, 200).map((w, i) => [w, {s: i % 5 + 1, at: 1}]));
    await seed(p, {...done, "vocab.review": JSON.stringify(r), "vocab.toeic": JSON.stringify({pick: "toeic", stars, done: [], words: {}, cur: null})}); await p.reload(); await ready(p); await view(p, "toeic"); await until(async () => /200 \/ 200 個字/.test(await p.text("#v-toeic")), "舊版只有 200 字");
    await view(p, "today"); for (let i = 0; i < 3; i++) await p.click("#dayGo"); const before = await store(p), cur = JSON.parse(before["vocab.toeic"]).cur; assert.equal(cur.card, 2); assert.equal(cur.list.length, 20);
    // 升級：資料完全沒變，每個檔案都存好
    site.over = new Map(); site.hook = null; await p.reload(); await ready(p); await swapped(p, build().n, "換成新版"); assert.deepEqual(await store(p), before, "升級後 localStorage 完全沒變"); await ready(p); assert.equal(new Set((await cached(p)).map(u => u.match(/toeic\/(\d+)\.json/)?.[1]).filter(Boolean)).size, toeicFiles);
    await site.down(); await p.close(); const q = await b.page(site.url, {width: 375, height: 812}); assert.deepEqual(await store(q), before); await seen(q, "#v-today", /第 3 張單字卡/);
    // 離線評新單字，正在背的那一輪不變
    const wide = async what => assert.equal(await q.eval("document.documentElement.scrollWidth - innerWidth"), 0, what + " 左右捲動"), page = () => q.eval(`[...document.querySelectorAll("[data-row]")].map(x => x.dataset.row)`);
    await view(q, "toeic"); await until(async () => (new RegExp(`200 / ${all.length} 個字`)).test(await q.text("#v-toeic")), "新單字還沒評"); assert.deepEqual(await page(), all.slice(200, 220)); for (const [i, w] of all.slice(200, 220).entries()) await q.click(`.stars button[data-v="${i % 3 + 1}|${w}"]`);
    let t = await get(q, "toeic"); assert.equal(Object.keys(t.stars).length, 220); assert.deepEqual(t.cur, cur); for (const w in stars) assert.deepEqual(t.stars[w], stars[w]);
    // 每一頁都展開中文，375 px 不能左右捲動；沒評分的字不能展開，所以先用另一份評完的資料
    await seed(q, {"vocab.toeic": JSON.stringify({...t, stars: Object.fromEntries(all.map(w => [w, {s: 1, at: 1}]))})}); await q.reload(); await view(q, "toeic"); await until(async () => (new RegExp(`${all.length} / ${all.length} 個字`)).test(await q.text("#v-toeic")), "全部評完"); await q.click("[data-act=rateFilter][data-v=all]");
    for (let i = 0, seen = []; i < toeicFiles; i++) { const l = await page(); seen.push(...l); await q.eval(`document.querySelectorAll("[data-act=rateOpen]").length`); for (const w of l) await q.eval(`document.querySelector('[data-act=rateOpen][data-v="' + CSS.escape(${JSON.stringify(w)}) + '"]').click()`); await wide(`快篩第 ${i + 1} 頁`); if (i < toeicFiles - 1) await q.click("#rateNext"); else assert.deepEqual(seen, all); }
    // 背一輪新單字：舊的都評 5 顆星，只剩剛評的 20 個；每張單字卡和題目都檢查寬度
    await seed(q, {...before, "vocab.toeic": JSON.stringify({...t, cur: null, stars: {...t.stars, ...Object.fromEntries(all.slice(0, 200).map(w => [w, {s: 5, at: 2}]))}})}); await q.reload(); await view(q, "today"); await until(() => q.eval(`!!document.querySelector("#dayGo:not([disabled])")`), "可以開始"); await doRound(q, "toeic"); t = await get(q, "toeic"); assert.deepEqual(Object.keys(t.words).sort(), all.slice(200, 220).sort()); assert.deepEqual(t.done, [{r: 1, on: iso(0), end: iso(0), right: 19, total: 20}]); await wide("結果頁");
    const v = await get(q, "review"); assert.ok(Object.keys(t.words).every(w => v[w].s === 0 && v[w].due === iso(1)), "排進複習"); for (const w in r) assert.deepEqual(v[w], r[w], "原本的複習不變");
    const now = await store(q); await q.reload(); assert.deepEqual(await store(q), now); await site.up(); await q.reload(); assert.deepEqual(await store(q), now); await ready(q); assert.deepEqual(errors(q), []);
  },
  "升級：400 字版（a994bb2）背到一半時升級，離線看完一篇故事，評分、進度、那一輪和複習都不變": async (site, b) => {
    const cwd = new URL("../", import.meta.url), old = f => execFileSync("git", ["show", "a994bb2:" + f], {cwd, maxBuffer: 1e8}), all = toeicWords().slice(0, 400).map(e => e.w);
    site.over = new Map(["index.html", "sw.js", "dict/near.json"].map(f => [f, old(f)])); site.hook = f => f.startsWith("stories/") ? 404 : null;
    const p = await b.page(site.url, {width: 375, height: 812}), done = past(), r = JSON.parse(done["vocab.review"]); for (const w in r) r[w].due = iso(3); const stars = Object.fromEntries(all.map((w, i) => [w, {s: i % 5 + 1, at: 1}]));
    await seed(p, {...done, "vocab.review": JSON.stringify(r), "vocab.toeic": JSON.stringify({pick: "toeic", stars, done: [], words: {}, cur: null})}); await p.reload(); await ready(p); await view(p, "quiz"); assert.equal(await p.eval(`!!document.querySelector("[data-act=mode][data-v=story]")`), false, "舊版沒有填空劇情");
    await view(p, "today"); await until(() => p.eval(`!!document.querySelector("#dayGo:not([disabled])")`), "可以開始"); for (let i = 0; i < 3; i++) await p.click("#dayGo"); const before = await store(p), cur = JSON.parse(before["vocab.toeic"]).cur; assert.equal(cur.card, 2);
    site.over = new Map(); site.hook = null; await p.reload(); await ready(p); await swapped(p, build().n, "換成新版"); await ready(p); assert.deepEqual(await store(p), before, "升級後 localStorage 完全沒變"); assert.equal((await cached(p)).filter(u => /stories\/\d+\.json/.test(u)).length, storyFiles().length);
    await site.down(); await p.close(); const q = await b.page(site.url + "#quiz", {width: 375, height: 812}); await q.click("[data-act=mode][data-v=story]"); await until(() => q.eval(`!!document.querySelector("[data-act=storyOpen]")`), "故事清單"); await playStory(q, storyFiles()[0], [0]);
    const now = await store(q); for (const k in before) assert.equal(now[k], before[k], k); assert.deepEqual(Object.keys(now).filter(k => !(k in before)).sort(), ["vocab.miss", "vocab.story"]); assert.deepEqual(Object.keys(JSON.parse(now["vocab.miss"])), [storyFiles()[0].parts[0].w]);
    await view(q, "wordbook"); await q.click("[data-act=bookTab][data-v=miss]"); await until(async () => /公事包/.test(await q.text("#v-wordbook")), "離線時常錯字也看得到中文");
    await view(q, "today"); assert.match(await q.text("#v-today"), /第 3 張單字卡/); await site.up(); await q.reload(); await ready(q); assert.deepEqual((await get(q, "toeic")).cur, cur); assert.deepEqual(errors(q), []);
  },
  "填空劇情：離線看完全部內建故事，每一段都填錯和展開，375 px 沒有跑版": async (site, b) => {
    const p = await b.page(site.url, {width: 375, height: 812}); await ready(p); await site.down(); await p.close(); const q = await b.page(site.url + "#quiz", {width: 375, height: 812}); await q.click("[data-act=mode][data-v=story]"); await until(() => q.eval(`!!document.querySelector("[data-act=storyOpen]")`), "故事清單"); await sleep(500);
    const wide = async what => assert.equal(await q.eval("document.documentElement.scrollWidth - innerWidth"), 0, what + " 左右捲動"); await wide("故事清單"); assert.equal(await q.eval(`document.querySelectorAll("[data-act=storyOpen]").length`), storyFiles().length);
    for (const d of storyFiles()) { await playStory(q, d, d.parts.map((_, i) => i), wide); await q.click("[data-act=storyList]"); }
    const y = await get(q, "story"); assert.equal(Object.keys(y.done).length, storyFiles().length); assert.ok(Object.values(y.done).every(x => x.best === 0 && x.bad && !x.good)); assert.equal(await get(q, "review"), null); assert.equal(await get(q, "daily"), null);
    // 看到一半關掉分頁，再開接著看
    await q.click("[data-act=storyRestart], [data-act=storyOpen]"); const [d] = storyFiles(); await q.click(`[data-act=storyPick][data-v="${blankIn(d.parts[0])}"]`); await q.click("#storyGo"); const keep = await store(q); await q.close(); const r = await b.page(site.url + "#quiz", {width: 375, height: 812}); assert.deepEqual(await store(r), keep); await r.click("[data-act=mode][data-v=story]"); await until(async () => /看到第 2 段/.test(await r.text("#v-quiz")), "接著看"); assert.deepEqual(errors(r), []); assert.deepEqual(errors(q), []);
  },
  "填空劇情：用自己的單字，貼上錯誤的 JSON 和含有 HTML 的故事，不會執行，375 px 沒有跑版": async (site, b) => {
    const p = await b.page(site.url + "#quiz", {width: 375, height: 812}), wide = async what => assert.equal(await p.eval("document.documentElement.scrollWidth - innerWidth"), 0, what + " 左右捲動"), type = (id, v) => p.eval(`{ const x = document.querySelector("#${id}"); x.value = ${JSON.stringify(v)}; x.dispatchEvent(new Event("input", {bubbles: true})); }`);
    await p.click("[data-act=mode][data-v=story]"); await until(() => p.eval(`!!document.querySelector("[data-act=storyMake]")`), "清單"); await p.click("[data-act=storyMake]"); assert.equal(await p.eval(`document.querySelector("#makeCopy").disabled`), true); await type("makeWords", "lease refund invoice ladder warranty"); assert.equal(await p.eval(`document.querySelector("#makeCopy").disabled`), false); assert.match(await p.text("#makeCount"), /已經有 5 個字/);
    await p.eval(`navigator.clipboard.writeText = async t => { window.copied = t; }`); await p.click("#makeCopy"); assert.match(await until(() => p.eval("window.copied"), "複製"), /lease, refund, invoice, ladder, warranty/); await wide("prompt");
    const bad = `<img src=x onerror="window.hacked=1"><script>window.hacked=1</script>`, long = "W".repeat(300), src = storyFiles()[0], j = {...src, title: src.title + "<img src=x onerror=hacked=1>" + long.slice(0, 60), zh: src.zh + "<img src=x onerror=hacked=1>"}; delete j.story; delete j.scene; j.parts = src.parts.map(x => ({...x, s: bad + x.s + bad, zh: x.zh + bad + long, mean: x.mean + bad, why: x.why + bad + long, opts: x.opts.map(o => [o[0], o[1], o[2] + bad, o[3] + long]), ...(x.turn ? {turn: {s: x.turn.s + bad + long, zh: x.turn.zh + bad}} : {})})); j.end = {good: {s: src.end.good.s + bad + long, zh: src.end.good.zh + bad}, bad: {s: src.end.bad.s + bad, zh: src.end.bad.zh + bad}};
    for (const t of ["{", bad, JSON.stringify(j).slice(0, -9), JSON.stringify({...j, kind: bad}), JSON.stringify({...j, parts: j.parts.map((x, i) => i ? x : {...x, w: bad, pos: bad, opts: [[bad, bad, bad, bad]]})})]) { await type("storyJson", t); await p.click("[data-act=storyCheck]"); assert.match(await p.text("#makeResult"), /沒有保存/); assert.equal(await p.eval(`document.querySelectorAll("#v-quiz img, #v-quiz script").length`), 0); await wide("錯誤說明"); } assert.equal(await get(p, "story"), null);
    await type("storyJson", JSON.stringify(j)); await p.click("[data-act=storyCheck]"); assert.match(await p.text("#makeResult"), /已經保存/); await wide("保存"); await p.click("#makeResult [data-act=storyOpen]"); await playStory(p, j, [1, 4, 5, 6], wide); await p.eval(`document.querySelector('.wd[data-v="${long}"]').click()`); await wide("查單字"); await p.click("[data-act=storyList]"); await wide("清單"); await p.reload(); await p.click("[data-act=mode][data-v=story]"); await until(() => p.eval(`!!document.querySelector("[data-act=storyDrop]")`), "保存後還在");
    assert.equal(await p.eval(`document.querySelectorAll("#v-quiz img, #v-quiz script").length`), 0); assert.equal(await p.eval("window.hacked"), undefined, "HTML 沒有執行"); await p.click("[data-act=storyDrop]"); await p.click("[data-act=storyDropYes]"); assert.deepEqual((await get(p, "story")).mine, []); assert.deepEqual(errors(p), []);
  },
  "三種難度：離線用單字庫和拼字看完全部內建故事，途中關掉再開，375 px 沒有跑版": async (site, b) => {
    const first = await b.page(site.url, {width: 375, height: 812}); await ready(first); await site.down(); await first.close(); const list = storyFiles();
    await Promise.all(["bank", "spell"].map(async level => { // 各用一個分頁和自己的紀錄，所以兩種難度分開開瀏覽器設定檔會太慢，改成分開檢查
      const own = level === "bank" ? b : await browser(), s2 = level === "bank" ? site : await serve(); let q = await own.page(s2.url + "#quiz", {width: 375, height: 812});
      try {
        if (level === "spell") { await ready(q); await s2.down(); await view(q, "quiz"); }
        const open = async () => { await q.click("[data-act=mode][data-v=story]"); await until(() => q.eval(`!!document.querySelector("[data-act=storyOpen]")`), "故事清單"); await sleep(300); }, wide = async what => assert.equal(await q.eval("document.documentElement.scrollWidth - innerWidth"), 0, `${level} ${what} 左右捲動`);
        await open(); await q.click(`[data-act=storyLevel][data-v=${level}]`); await wide("清單");
        for (const d of list) {
          await q.click(`[data-act=storyOpen][data-v="${d.story}"]`);
          for (const [i, x] of d.parts.entries()) {
            const a = blankIn(x), no = i % 3 === 0; await wide(`第 ${d.story} 篇第 ${i + 1} 段`); const t = await q.text("#v-quiz"); assert.ok(!t.includes(x.zh) && !t.includes(x.why), "作答前沒有中文");
            if (level === "bank") { assert.equal(await q.eval(`document.querySelectorAll(".bank button").length`), 10); assert.equal(await q.eval(`document.querySelectorAll(".bank button:disabled").length`), i); assert.ok(await q.eval(`[...document.querySelectorAll(".bank button")].every(b => b.offsetHeight >= 44 && b.scrollWidth <= b.clientWidth)`), "按鈕放得下單字"); await q.click(`.bank button[data-v="${no ? blankIn(d.parts[i + 1] ?? x) : a}"]`); }
            else await q.eval(`{ const n = document.querySelector("#storyIn"); n.value = ${JSON.stringify(no ? "incomprehensibilities" : a.toUpperCase())}; n.dispatchEvent(new Event("input", {bubbles: true})); document.querySelector("#storyForm").requestSubmit(); }`);
            const now = await q.text("#storyNow"); assert.match(now, no && (level === "spell" || i < 9) ? /答錯了/ : /答對了/); assert.ok(now.includes(x.why)); await wide(`第 ${d.story} 篇第 ${i + 1} 段的解說`); await q.click("#storyGo");
            if (d.story === 2 && i === 4) { const keep = await store(q); await q.close(); q = await own.page(s2.url + "#quiz", {width: 375, height: 812}); assert.deepEqual(await store(q), keep); await open(); assert.match(await q.text("#v-quiz"), /看到第 6 段，共 10 段，難度：/); await q.click(`[data-act=storyOpen][data-v="2"]`); }
          }
          assert.match(await q.text("#v-quiz"), level === "bank" ? /好結局/ : /遺憾結局/); await wide("結局"); await q.click("[data-act=storyList]");
        }
        await wide("看完的清單"); const y = await get(q, "story"); assert.equal(Object.keys(y[level]).length, list.length); assert.deepEqual(y.done, {}); assert.equal(y.level, level); assert.ok(Object.values(y[level]).every(e => e.best === (level === "bank" ? 7 : 6))); assert.equal(await get(q, "review"), null); assert.equal(await get(q, "daily"), null); assert.deepEqual(errors(q), []);
      } finally { if (level === "spell") { await own.close(); await s2.down().catch(() => {}); } }
    }));
  },
  "三種難度：拼字的輸入框不會被手機鍵盤擋住，提示再試一次時內容和焦點都在": async (site, b) => {
    // 模擬兩種鍵盤：iPhone 和新版 Android 只縮小看得到的範圍（visualViewport），舊版 Android 會縮小整個視窗
    for (const [w, h, kb] of [[375, 812, 336], [375, 667, 291], [360, 640, 280]]) for (const kind of ["overlay", "resize"]) {
      const p = await b.page(); if (kind === "overlay") await p.cmd("Page.addScriptToEvaluateOnNewDocument", {source: `{ const v = new EventTarget(); Object.assign(v, {height: ${h}, width: ${w}, offsetTop: 0, offsetLeft: 0, scale: 1}); Object.defineProperty(window, "visualViewport", {value: v}); }`});
      await p.size(w, h); await p.go(site.url + "#quiz"); await seed(p, {"vocab.story": '{"cur":{},"done":{},"mine":[],"level":"spell"}'}); await p.reload(); await p.click("[data-act=mode][data-v=story]"); await until(() => p.eval(`!!document.querySelector("[data-act=storyOpen]")`), "清單"); await sleep(300); await p.click(`[data-act=storyOpen][data-v="1"]`);
      const seen = h - kb, tap = async () => { // 點輸入框，鍵盤打開
          await p.eval(`document.querySelector("#storyIn").scrollIntoView({block: "nearest"})`); const r = await p.eval(`(() => { const r = document.querySelector("#storyIn").getBoundingClientRect(); return {x: r.x + 40, y: r.y + r.height / 2}; })()`); for (const type of ["mousePressed", "mouseReleased"]) await p.cmd("Input.dispatchMouseEvent", {type, ...r, button: "left", clickCount: 1});
          assert.equal(await p.eval("document.activeElement.id"), "storyIn"); if (kind === "overlay") await p.eval(`{ visualViewport.height = ${seen}; visualViewport.dispatchEvent(new Event("resize")); }`); else await p.size(w, seen); await sleep(150); },
        close = async () => { if (kind === "overlay") await p.eval(`{ visualViewport.height = ${h}; visualViewport.dispatchEvent(new Event("resize")); }`); else await p.size(w, h); },
        clear = async what => { const r = await p.eval(`(() => { const a = document.querySelector("#storyHint").getBoundingClientRect(), f = document.querySelector("#storyForm").getBoundingClientRect(); return [a.top, f.bottom]; })()`); assert.ok(r[0] >= 0 && r[1] <= seen, `${w}×${h} ${kind} ${what}：${r}，鍵盤上方 ${seen}`); assert.equal(await p.eval("document.documentElement.scrollWidth - innerWidth"), 0); };
      for (const [i, x] of storyFiles()[0].parts.entries()) {
        assert.notEqual(await p.eval("document.activeElement.id") === "storyIn" && kind, "resize-auto"); await tap(); await clear(`第 ${i + 1} 格`); const a = blankIn(x);
        if (a !== x.w) { await p.cmd("Input.insertText", {text: x.w}); await p.cmd("Input.dispatchKeyEvent", {type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r"}); await until(async () => /請再試一次/.test(await p.text("#storyAgain")), "提示"); await sleep(100); assert.equal(await p.eval("document.activeElement.id"), "storyIn", "鍵盤不會收起"); assert.equal(await p.eval(`document.querySelector("#storyIn").value`), x.w); await clear("提示後"); }
        await p.cmd("Input.insertText", {text: a}); await p.cmd("Input.dispatchKeyEvent", {type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r"}); await until(async () => /答對了/.test(await p.text("#storyNow")), "答對"); await close(); await p.click("#storyGo");
      }
      assert.match(await p.text("#v-quiz"), /答對 10 題/); assert.deepEqual(errors(p), []); await p.close();
    }
  },
  "升級：三種難度之前（f843aa2）看到一半時升級，故事進度、評分、那一輪和複習都不變，離線用新的難度": async (site, b) => {
    const cwd = new URL("../", import.meta.url), old = f => execFileSync("git", ["show", "f843aa2:" + f], {cwd, maxBuffer: 1e8}), all = toeicWords().slice(0, 400).map(e => e.w), files = storyFiles().map(d => `stories/${String(d.story).padStart(3, "0")}.json`), was = files.map(f => JSON.parse(old(f)));
    site.over = new Map(["index.html", "sw.js", "dict/near.json", ...files].map(f => [f, old(f)])); const p = await b.page(site.url, {width: 375, height: 812}), done = past(), r = JSON.parse(done["vocab.review"]); for (const w in r) r[w].due = iso(3);
    await seed(p, {...done, "vocab.review": JSON.stringify(r), "vocab.toeic": JSON.stringify({pick: "toeic", stars: Object.fromEntries(all.map((w, i) => [w, {s: i % 5 + 1, at: 1}])), done: [], words: {}, cur: null})}); await p.reload(); await ready(p); await view(p, "today"); await until(() => p.eval(`!!document.querySelector("#dayGo:not([disabled])")`), "可以開始"); for (let i = 0; i < 3; i++) await p.click("#dayGo");
    await view(p, "quiz"); await p.click("[data-act=mode][data-v=story]"); await until(() => p.eval(`!!document.querySelector("[data-act=storyOpen]")`), "故事清單"); assert.equal(await p.eval(`!!document.querySelector("[data-act=storyLevel]")`), false, "舊版沒有難度"); await playStory(p, was[0], [0]); await p.click("[data-act=storyList]");
    await p.click(`[data-act=storyOpen][data-v="10"]`); for (const x of was[9].parts.slice(0, 5)) { await p.click(`[data-act=storyPick][data-v="${blankIn(x)}"]`); await p.click("#storyGo"); } const before = await store(p); // 第 10 篇有改過句子
    site.over = new Map(); await p.reload(); await swapped(p, build().n, "換成新版"); await ready(p); assert.deepEqual(await store(p), before, "升級後 localStorage 完全沒變");
    await site.down(); await p.close(); const q = await b.page(site.url + "#quiz", {width: 375, height: 812}); await q.click("[data-act=mode][data-v=story]"); await until(() => q.eval(`!!document.querySelector("[data-act=storyLevel]")`), "難度"); let t = await q.text("#v-quiz"); assert.match(t, /看到第 6 段，共 10 段/); assert.match(t, /最多答對：簡單 9 題，共 10 題/);
    await q.click("[data-act=storyLevel][data-v=bank]"); await q.click(`[data-act=storyOpen][data-v="10"]`); assert.equal(await q.eval(`document.querySelectorAll("[data-act=storyPick]").length`), 4, "接著看還是簡單"); assert.match(await q.text("#v-quiz"), /6 \/ 10/); await q.click("[data-act=storyList]");
    await q.click(`[data-act=storyOpen][data-v="1"]`); for (const x of storyFiles()[0].parts) { await q.click(`.bank [data-v="${blankIn(x)}"]`); await q.click("#storyGo"); } const y = await get(q, "story"), y0 = JSON.parse(before["vocab.story"]); assert.deepEqual([y.cur, y.done], [y0.cur, y0.done]); assert.equal(y.bank[1].best, 10);
    const now = await store(q); for (const k in before) if (!["vocab.story", "vocab.miss"].includes(k)) assert.equal(now[k], before[k], k); await view(q, "today"); assert.match(await q.text("#v-today"), /第 3 張單字卡/); await site.up(); await q.reload(); await ready(q); assert.deepEqual(await store(q), now); assert.deepEqual(errors(q), []);
  },
  "朗讀：真的瀏覽器裡連按、換段、播放失敗、沒有語音和重新整理都不會卡住，不算答錯": async (site, b) => {
    const open = async mode => { const p = await b.page(null, {width: 375, height: 812}); await p.cmd("Page.addScriptToEvaluateOnNewDocument", {source: fakeVoice(mode)}); await p.go(site.url + "#quiz"); await seed(p, {"vocab.story": '{"cur":{},"done":{},"mine":[],"level":"listen"}'}); await p.reload(); await toStory(p); await p.click(`[data-act=storyOpen][data-v="1"]`); return p; }, note = (p, k = "p0") => p.text(`[data-talk=${k}]`), [d] = storyFiles(), said = p => p.eval("said.map(x => x.text)");
    const p = await open("ok"), notes = () => p.eval("notes"); await until(async () => (await notes()).length > 3 && (await note(p)) === "", "唸完"); assert.deepEqual((await notes()).filter((t, i) => t || i), ["朗讀中", "空格", "朗讀中", ""], "唸、空格停頓、接著唸、唸完"); const first = await said(p); assert.ok(first.length >= 4 && first.every(t => !/briefcase|[[\]]/.test(t)));
    assert.equal(await p.eval(`(() => { said.length = 0; slow = 60; for (let i = 0; i < 8; i++) document.querySelector("[data-act=talk][data-v=p0]").click(); return live; })()`), 1, "同時只有一句"); await until(async () => (await note(p)) === "", "連按後唸完"); assert.deepEqual((await said(p)).slice(7), first, "只有最後一次唸完整段");
    // 播放中作答、換段、離開、換頁、重新整理
    await p.eval("slow = 5000"); await p.click("[data-act=talk][data-v=p0]"); assert.equal(await p.eval("live"), 1); await p.click(`[data-act=storyPick][data-v="${blankIn(d.parts[0])}"]`); assert.equal(await p.eval("live"), 0, "作答就停"); await p.click("[data-act=talk][data-v=p0]"); await p.click("#storyGo"); assert.equal(await p.eval("live"), 1); assert.match((await said(p)).at(-1), /^There was no name/, "只唸新的一段");
    await view(p, "today"); assert.equal(await p.eval("live"), 0, "換頁就停"); await view(p, "quiz"); await p.click("[data-act=talk][data-v=p1]"); await p.click("[data-act=storyList]"); assert.equal(await p.eval("live"), 0, "離開就停"); await p.click(`[data-act=storyOpen][data-v="1"]`); assert.equal(await p.eval("live"), 1); await p.click("[data-act=storyText]"); const keep = await store(p); assert.deepEqual(JSON.parse(keep["vocab.story"]).cur[1].seen, [1]); await p.eval(`addEventListener("pagehide", () => sessionStorage.setItem("gone", sessionStorage.getItem("left")))`); assert.equal(await p.eval(`sessionStorage.getItem("left")`), "1");
    await p.reload(); assert.equal(await p.eval(`sessionStorage.getItem("gone")`), "0", "重新整理前已經停止"); assert.equal(await p.eval("live"), 0); assert.deepEqual(await store(p), keep); await toStory(p); await p.click(`[data-act=storyOpen][data-v="1"]`); assert.match(await p.text("#storyNow"), /The airport had two buildings/, "看過的文字還在"); assert.deepEqual(errors(p), []);
    // 唸到一半失敗、完全沒有回應、只有中文語音、瀏覽器不支援
    for (const [mode, why] of [["fail", /播放失敗，沒有唸完/], ["hang", /播放失敗，沒有唸完/], ["zh", /沒有英文語音/], ["none", /不支援語音朗讀/]]) {
      const q = await open(mode), before = await store(q); await until(async () => why.test(await note(q)), mode, 15000); assert.match(await note(q), /看文字/); assert.equal(await q.eval("document.documentElement.scrollWidth - innerWidth"), 0); assert.deepEqual(await store(q), before); assert.equal(await get(q, "miss"), null);
      await q.click("[data-act=storyText]"); assert.match(await q.text("#storyNow"), /Nora worked at the lost-and-found desk/); await q.click(`[data-act=storyPick][data-v="${blankIn(d.parts[0])}"]`); assert.match(await q.text("#storyNow"), /答對了/); await q.click("#storyGo"); assert.equal((await get(q, "story")).cur[1].picks.length, 1); assert.deepEqual(errors(q), []); await q.close();
    }
  },
  "聽力：離線看完全部內建故事，途中關掉再開，375 px 沒有跑版": async (site, b) => {
    const wideOf = q => async what => assert.equal(await q.eval("document.documentElement.scrollWidth - innerWidth"), 0, what + " 左右捲動"), page = async () => { const q = await b.page(null, {width: 375, height: 812}); await q.cmd("Page.addScriptToEvaluateOnNewDocument", {source: fakeVoice("ok")}); await q.go(site.url + "#quiz"); await q.eval("slow = 1e6"); return q; };
    const first = await b.page(site.url, {width: 375, height: 812}); await ready(first); await site.down(); await first.close(); let q = await page(), wide = wideOf(q); await toStory(q); await q.click("[data-act=storyLevel][data-v=listen]"); await wide("清單"); await q.eval(`document.querySelector("[data-act=speed][data-v=slow]")?.click()`);
    for (const d of storyFiles()) {
      await q.click(`[data-act=storyOpen][data-v="${d.story}"]`);
      for (const [i, x] of d.parts.entries()) {
        const at = `第 ${d.story} 篇第 ${i + 1} 段`, no = i % 3 === 1, a = no ? x.opts[0][0] : blankIn(x), look = i % 4 === 0, now = () => q.text("#storyNow"), part = x.s.replace(/ an? \[/i, " [").split(/\[.+?\]/).map(t => t.trim()).filter(t => t.length > 12); await wide(at);
        const t = await now(); assert.ok(part.every(s => !t.includes(s)) && !t.includes(x.zh) && !t.includes(x.why), at + " 先不顯示英文"); assert.equal(await q.eval(`document.querySelectorAll("#storyNow [data-act=storyPick]").length`), 4); assert.equal(await q.eval("live"), 1, at + " 自動播放");
        if (look) { await q.click(`[data-act=storyText][data-v="p${i}"]`); const t = await now(); assert.ok(part.every(s => t.includes(s)) && !t.includes(x.zh)); await wide(at + "看文字"); }
        await q.click(`[data-act=storyPick][data-v="${a}"]`); const u = await now(); assert.ok(u.includes(x.s.replace(/[[\]]/g, "")) && u.includes(x.zh) && u.includes(x.why), at + " 作答後"); if (no && x.turn) { assert.ok(!u.includes(x.turn.s)); await q.click(`[data-act=storyText][data-v="t${i}"]`); assert.ok((await now()).includes(x.turn.s)); } await wide(at + "解說"); await q.click("#storyGo");
        if (d.story === 2 && i === 4) { const keep = await store(q); await q.close(); q = await page(); wide = wideOf(q); assert.deepEqual(await store(q), keep); await toStory(q); assert.match(await q.text("#v-quiz"), /看到第 6 段，共 10 段，難度：聽力/); await q.click(`[data-act=storyOpen][data-v="2"]`); }
      }
      const t = await q.text("#v-quiz"); assert.match(t, /好結局/); assert.match(t, /看過文字的有 3 格，共 10 格：第 1、5、9 格/); assert.ok(!t.includes(d.end.good.s)); await q.click("[data-act=storyText][data-v=e]"); assert.ok((await q.text("#storyNow")).includes(d.end.good.s)); await wide("結局"); await q.click("[data-act=storyList]");
    }
    await wide("看完的清單"); const y = await get(q, "story"); assert.equal(Object.keys(y.listen).length, 24); assert.ok(Object.values(y.listen).every(e => e.best === 7)); assert.deepEqual([y.cur, y.done, y.bank, y.spell], [{}, {}, undefined, undefined]); for (const k of ["review", "daily"]) assert.equal(await get(q, k), null); assert.deepEqual(errors(q), []);
  },
  "升級：聽力之前（3a206c8）三種難度都看到一半時升級，紀錄全部不變，離線用聽力": async (site, b) => {
    const cwd = new URL("../", import.meta.url), old = f => execFileSync("git", ["show", "3a206c8:" + f], {cwd, maxBuffer: 1e8}), all = toeicWords().slice(0, 400).map(e => e.w), files = storyFiles().map(d => `stories/${String(d.story).padStart(3, "0")}.json`);
    site.over = new Map(["index.html", "sw.js", "dict/near.json", ...files].map(f => [f, old(f)])); const p = await b.page(site.url, {width: 375, height: 812}), done = past(), r = JSON.parse(done["vocab.review"]); for (const w in r) r[w].due = iso(3);
    await seed(p, {...done, "vocab.review": JSON.stringify(r), "vocab.toeic": JSON.stringify({pick: "toeic", stars: Object.fromEntries(all.map((w, i) => [w, {s: i % 5 + 1, at: 1}])), done: [], words: {}, cur: null})}); await p.reload(); await ready(p); await view(p, "today"); await until(() => p.eval(`!!document.querySelector("#dayGo:not([disabled])")`), "可以開始"); for (let i = 0; i < 3; i++) await p.click("#dayGo");
    await view(p, "quiz"); await toStory(p); assert.equal(await p.eval(`!!document.querySelector("[data-act=storyLevel][data-v=listen]")`), false, "舊版沒有聽力"); const list = storyFiles(), fill = async (l, x) => { if (l === "spell") await p.eval(`{ const n = document.querySelector("#storyIn"); n.value = ${JSON.stringify(blankIn(x))}; document.querySelector("#storyForm").requestSubmit(); }`); else await p.click(`[data-act=storyPick][data-v="${blankIn(x)}"]`); await p.click("#storyGo"); };
    for (const [n, l] of ["easy", "bank", "spell"].entries()) { await p.click(`[data-act=storyLevel][data-v=${l}]`); await until(() => p.eval(`!!document.querySelector("[data-act=storyOpen]")`), "清單"); await p.eval(`document.querySelector('[data-act=storyOpen][data-v="1"]')?.click()`); for (const x of list[0].parts) await fill(l, x); await p.click("[data-act=storyList]"); await p.click(`[data-act=storyOpen][data-v="${n + 2}"]`); for (const x of list[n + 1].parts.slice(0, 4)) await fill(l, x); await p.click("[data-act=storyList]"); }
    const before = await store(p), y0 = JSON.parse(before["vocab.story"]); assert.deepEqual([y0.done, y0.bank, y0.spell].map(o => o[1].best), [10, 10, 10]); assert.equal(Object.keys(y0.cur).length, 3); site.over = new Map(); await p.reload(); await swapped(p, build().n, "換成新版"); await ready(p); assert.deepEqual(await store(p), before, "升級後 localStorage 完全沒變");
    await site.down(); await p.close(); const q = await b.page(null, {width: 375, height: 812}); await q.cmd("Page.addScriptToEvaluateOnNewDocument", {source: fakeVoice("ok")}); await q.go(site.url + "#quiz"); await toStory(q); const t = await q.text("#v-quiz"); assert.match(t, /最多答對：簡單 10 題、單字庫 10 題、拼字 10 題/); assert.equal((t.match(/看到第 5 段，共 10 段/g) ?? []).length, 3);
    await q.click("[data-act=storyLevel][data-v=listen]"); await q.click(`[data-act=storyOpen][data-v="4"]`); assert.ok(await q.eval(`!!document.querySelector("#storyIn")`), "接著看還是拼字"); await q.click("[data-act=storyList]"); await q.click(`[data-act=storyOpen][data-v="1"]`); for (const x of list[0].parts) { await q.click(`[data-act=storyPick][data-v="${blankIn(x)}"]`); await q.click("#storyGo"); }
    const y = await get(q, "story"); assert.deepEqual(y, {...y0, level: "listen", listen: y.listen}); assert.equal(y.listen[1].best, 10); const now = await store(q); for (const k in before) if (!["vocab.story"].includes(k)) assert.equal(now[k], before[k], k); await view(q, "today"); assert.match(await q.text("#v-today"), /第 3 張單字卡/); await site.up(); await q.reload(); await ready(q); assert.deepEqual(await store(q), now); assert.deepEqual(errors(q), []);
  },
  "整本字典：先顯示大小，按下才下載，斷線可以接著下載，離線查得到任何字母，可以刪除": async (site, b) => {
    const p = await b.page(site.url, {width: 375, height: 812}); await seed(p, past()); await p.reload(); await ready(p); const box = q => q.text("#dict"), before = await store(p), dicts = () => site.log.filter(f => /^dict\/[a-z]\.json$/.test(f)), saved = async q => (await cached(q)).filter(u => /dict\/[a-z]\.json/.test(u)).length;
    await until(async () => /整本大約 38 MB/.test(await box(p)), "大小"); assert.match(await box(p), /下載整本字典（38 MB）/); assert.equal(dicts().length, 0, "還沒按就不下載"); await wideOk(p, "下載前");
    // 下載到 h 時斷線：前面的留著，不影響離線使用和學習資料
    site.hook = f => f === "dict/h.json" ? "drop" : /^dict\/[a-z]/.test(f) ? 60 : null; await p.click("#dictGo"); await until(() => p.eval(`document.querySelector("#dictBar")?.value > 0`), "有進度"); assert.match(await box(p), /正在下載 \d+%（\d+ \/ 38 MB）/); await wideOk(p, "下載中");
    await until(async () => /連線中斷，已經下載的都留著/.test(await box(p)), "斷線說明"); assert.match(await box(p), /已經有 7 \/ 26 個字母/); assert.match(await box(p), /接著下載/); assert.equal(await saved(p), 7); assert.deepEqual(await store(p), before); assert.match(await status(p), /可以離線使用/);
    await p.reload(); await view(p, "backup"); await until(async () => /已經有 7 \/ 26 個字母/.test(await box(p)), "重新整理後還在"); site.hook = null; site.log.length = 0; await until(() => p.eval(`!!document.querySelector("#dictGo:not([disabled])")`), "可以接著下載"); await p.click("#dictGo"); await view(p, "today"); await view(p, "backup");
    await until(async () => /已經下載整本字典/.test(await box(p)), "下載完成", 60000); assert.deepEqual(dicts().sort(), [..."hijklmnopqrstuvwxyz"].map(c => `dict/${c}.json`), "只抓還沒存的"); assert.equal(await saved(p), 26); await until(async () => /整本字典都存好了/.test(await status(p)), "離線狀態"); assert.deepEqual(await store(p), before); await wideOk(p, "下載後"); assert.deepEqual(errors(p).filter(l => !/dict\/h\.json/.test(l)), []);
    await site.down(); await p.close(); const q = await b.page(site.url + "#lookup", {width: 375, height: 812});
    for (const c of "abcdefghijklmnopqrstuvwxyz") { const w = JSON.parse(raw(`dict/${c}.json`)).find(r => /^[a-z]{4,}$/.test(r[0]) && r[3]?.length)[0]; await q.eval(`document.querySelector("#q").value = ${JSON.stringify(w)}; document.querySelector("#searchForm").requestSubmit()`); await until(async () => (await q.text("#v-lookup h2")).trim() === w && !/需要網路/.test(await q.text("#v-lookup")), "離線查 " + w, 5000); }
    await view(q, "backup"); await until(() => q.eval(`!!document.querySelector("#dictAsk")`), "刪除"); await q.click("#dictAsk"); assert.match(await box(q), /收藏和學習進度不會刪除/); await wideOk(q, "確認刪除"); await q.click("#dictNo"); assert.equal(await saved(q), 26); await q.click("#dictAsk"); await q.click("[data-act=dictDrop]"); await until(async () => /下載整本字典（38 MB）/.test(await box(q)), "刪除後"); assert.equal(await saved(q), 0);
    const now = await store(q); for (const k in before) assert.equal(now[k], before[k], k); await q.reload(); await view(q, "today"); await seen(q, "#v-today", /今日待複習 20 字/); await ready(q);
  },
  "整本字典：空間不足、暫停、內容不符都有中文說明，不影響學習資料和離線功能": async (site, b) => {
    const p = await b.page(site.url, {width: 375, height: 812}); await seed(p, past()); await p.reload(); await ready(p); const box = () => p.text("#dict"), before = await store(p), saved = async () => (await cached(p)).filter(u => /dict\/[a-z]\.json/.test(u)).map(u => u.match(/dict\/([a-z])/)[1]).sort().join(""), go = async () => { await until(() => p.eval(`!!document.querySelector("#dictGo:not([disabled])")`), "可以下載"); await p.click("#dictGo"); }, safe = async () => { assert.deepEqual(await store(p), before); assert.match(await status(p), /可以離線使用/); await wideOk(p, "說明"); };
    // 查過 z：空間不足清理時要留著
    await p.eval(`fetch("dict/z.json?v=" + ${JSON.stringify(JSON.parse(raw("sw.js").toString().match(/^const SITE = (.*);$/m)[1]).dict["dict/z.json"])}).then(r => r.text())`); await until(async () => await saved() === "z", "z 存好"); await view(p, "today"); await view(p, "backup"); await until(async () => /已經有 1 \/ 26/.test(await box()), "z");
    await p.eval(`navigator.storage.estimate = async () => ({quota: 30e6, usage: 10e6})`); site.log.length = 0; await go(); await until(async () => /空間不足，沒有開始下載。這個瀏覽器還能用大約 20 MB，需要 \d+ MB/.test(await box()), "開始前就知道不夠"); assert.ok(!site.log.some(f => f.startsWith("dict/"))); await safe();
    await p.eval(`navigator.storage.estimate = async () => ({quota: 1e12, usage: 0}); window.realPut = Cache.prototype.put; let n = 0; Cache.prototype.put = function (...a) { return ++n > 3 ? Promise.reject(new DOMException("full", "QuotaExceededError")) : realPut.apply(this, a); }; 0`); await go(); await until(async () => /空間不足，下載沒有完成，這次下載的檔案已經刪除/.test(await box()), "寫到一半不夠"); assert.equal(await saved(), "z", "原本查過的留著"); await safe();
    await p.eval(`Cache.prototype.put = realPut; 0`); site.hook = f => /^dict\/[a-z]/.test(f) ? 300 : null; await go(); await until(async () => (await saved()).length > 2, "下載幾個"); await p.click("[data-act=dictPause]"); assert.match(await box(), /已暫停，下載好的都留著/); await sleep(1200); const kept = await saved(); await sleep(1200); assert.equal(await saved(), kept, "暫停後不再下載"); await p.eval(`window.dispatchEvent(new Event("online")); 0`); await sleep(600); assert.match(await box(), /已暫停/, "自己暫停的不會自動繼續"); await safe();
    site.hook = null; const next = [..."abcdefghijklmnopqrstuvwxyz"].find(c => !kept.includes(c)); site.over = new Map([[`dict/${next}.json`, Buffer.from("[]")]]); await go(); await until(async () => /網站剛更新過/.test(await box()), "內容不符"); assert.equal(await saved(), kept, "不存錯的內容"); await safe();
    // 斷線後連上網路會自己接著下載
    site.over = new Map(); const stop = [..."abcdefghijklmnopqrstuvwxyz"].filter(c => !kept.includes(c))[1]; site.hook = f => f === `dict/${stop}.json` ? "drop" : null; await go(); await until(async () => /連線中斷/.test(await box()), "斷線"); site.hook = null; await p.eval(`window.dispatchEvent(new Event("online")); 0`); await until(async () => /已經下載整本字典/.test(await box()), "自己接著下載", 60000); assert.deepEqual(await store(p), before);
  },
  "升級：考試倒數之前（af158bb）背到一半時升級，資料完全不變；離線用考試倒數、5 分鐘模式和故事，375 px 沒有跑版": async (site, b) => {
    const cwd = new URL("../", import.meta.url), old = f => execFileSync("git", ["show", "af158bb:" + f], {cwd, maxBuffer: 1e8}), all = toeicWords().slice(0, 400).map(e => e.w), d1 = storyFiles()[0], w0 = d1.parts[0].w, w1 = d1.parts[1].w; site.over = new Map(["index.html", "sw.js", "dict/near.json"].map(f => [f, old(f)]));
    const p = await b.page(site.url, {width: 375, height: 812}), base = past(), v = JSON.parse(base["vocab.review"]); v[w0] = {s: 2, due: iso(5), last: iso(-2)}; const end = {n: 1, best: 9, good: true, bad: false, on: iso(-1)};
    await seed(p, {...base, "vocab.review": JSON.stringify(v), "vocab.miss": JSON.stringify({[w1]: {n: 2, on: iso(-1), ok: []}}), "vocab.score": '{"right":3,"total":5}', "vocab.game": '{"blitz":{"best":70,"combo":5},"fight":{"win":1,"combo":3,"boss":{}}}', "vocab.story": JSON.stringify({cur: {4: {at: 1, picks: [], level: "spell"}}, done: {1: end}, mine: [], bank: {1: end}, spell: {2: end}, listen: {3: end}, level: "easy"}), "vocab.toeic": JSON.stringify({pick: "ngsl", stars: Object.fromEntries(all.map((w, i) => [w, {s: i % 5 + 1, at: 1}])), done: [{r: 1, on: iso(-9), end: iso(-9), right: 1, total: 1}], words: {[w0]: {r: 1, on: iso(-9), ok: true}}, cur: null})});
    await p.reload(); await ready(p); const before = await store(p); site.over = new Map(); await p.reload(); await ready(p); await swapped(p, build().n, "換成新版"); assert.deepEqual(await store(p), before, "升級後 localStorage 完全沒變"); await site.down(); await p.close();
    const q = await b.page(site.url, {width: 375, height: 812}); await until(async () => /設定考試日期/.test(await q.text("#v-today")), "今日"); await wideOk(q, "今日"); await q.click("#examEdit"); await wideOk(q, "考試表單"); await q.eval(`document.querySelector("#examName").value = "多益TOEICListeningAndReading測驗一"; document.querySelector("#examDate").value = "${iso(40)}"; document.querySelector("#examForm").requestSubmit()`); assert.match(await q.text("#exam"), /還有 40 天/); assert.match(await q.text("#exam"), /考前背不完/); await wideOk(q, "倒數");
    await q.click("#fiveGo"); await until(() => q.eval(`!!document.querySelector("[data-act=dayPick]")`), "第一題"); await wideOk(q, "5 分鐘"); for (let i = 0; i < 2; i++) { const s = await until(() => q.text("#v-today p.font-en"), "題目"), e = roundOf(1).find(e => plain(e.quiz2.s) === plain(s)); await q.click(`[data-act=dayPick][data-v="${e.quiz2.s.match(/\[(.+?)\]/)[1]}"]`); await wideOk(q, "5 分鐘解析"); await q.click("#dayGo"); await sleep(100); }
    await q.eval("{ const now = Date.now; Date.now = () => now() + 301000; }"); await until(async () => /時間到，答完這一題就結束/.test(await q.text("#fiveLeft")), "時間到"); await q.click("[data-act=dayPick]"); await q.click("#dayGo"); assert.match(await q.text("#v-today"), /時間到，答對 \d 題，共 3 題/); await wideOk(q, "5 分鐘結果"); await q.eval("{ const now = Date.now; Date.now = () => now() - 301000; }"); await q.click("[data-act=fiveQuit]"); assert.match(await q.text("#v-today"), /今天已複習 3 字/);
    await view(q, "quiz"); await toStory(q); await playStory(q, d1, [0, 1], what => wideOk(q, what)); const t = await q.text("#v-quiz"); assert.match(t, new RegExp(`明天要複習：${w0}\\s`)); const r = await get(q, "review"); assert.deepEqual(r[w0], {s: 0, due: iso(1), last: iso(-2), slip: iso(0)}); assert.ok(!(w1 in r)); assert.equal((await get(q, "miss"))[w1].n, 3);
    const now = await store(q); for (const k of ["vocab.toeic", "vocab.daily", "vocab.book", "vocab.voice", "vocab.score", "vocab.game"]) assert.equal(now[k], before[k], k); await q.reload(); assert.deepEqual(await store(q), now); await view(q, "today"); await until(() => q.eval(`!!document.querySelector("[data-act=examDrop]")`), "單字檔載入後才畫出考試面板"); await q.click("[data-act=examDrop]"); assert.ok(!("vocab.exam" in await store(q))); await site.up(); await q.reload(); await ready(q); assert.deepEqual(errors(q), []);
  },
  "多益第 21 檔以後：每張單字卡、每一題作答前和答對答錯後，320～375 px 都沒有跑版": async (site, b) => {
    const src = raw("index.html").toString().replace(/\r\n/g, "\n"), end = "\n}\n</script>\n</body>"; assert.ok(src.includes(end)); site.over = new Map([["index.html", Buffer.from(src.replace(end, () => "\nwindow.probe = {wordCard, quizView, newQ, answerOf};" + end))]]); // 只把網頁裡的函式拿出來用
    const p = await b.page(site.url, {width: 375, height: 812}), list = toeicWords().slice(400); assert.ok(list.length > 200); await until(() => p.eval(`document.querySelector("#v-today").innerText.length > 50`), "今日");
    for (const w of [375, 320]) { await p.size(w, 812); await sleep(100);
      const r = await p.eval(`(() => { const {wordCard, quizView, newQ, answerOf} = probe, box = document.querySelector("#v-today"), bad = []; let n = 0; const see = (html, what) => { box.innerHTML = html; n++; if (document.documentElement.scrollWidth > innerWidth) bad.push(what); };
        for (const e of ${JSON.stringify(list)}) { see('<div class="max-w-3xl mx-auto">' + wordCard(e) + '</div>', e.w + " 單字卡"); for (const k of ["quiz", "quiz2"]) for (const pick of [null, answerOf(e[k]), e[k].opts[0][0]]) see(quizView({...newQ(e, {}, e[k]), pick}, "", "", "下一題", "答對了", "答錯了"), e.w + " " + k + " " + pick); } return {n, bad}; })()`); assert.deepEqual(r, {n: list.length * 7, bad: []}, w + " px"); }
    assert.deepEqual(errors(p), []);
  },
  "模擬題：每一題作答前、答對、答錯和解說，320～375 px 都沒有跑版": async (site, b) => {
    const src = raw("index.html").toString().replace(/\r\n/g, "\n"), end = "\n}\n</script>\n</body>"; assert.ok(src.includes(end)); site.over = new Map([["index.html", Buffer.from(src.replace(end, () => "\nwindow.probe = {mockPage, mockPages, loadMocks, get MQ() { return MQ; }};" + end))]]);
    const p = await b.page(site.url, {width: 375, height: 812}); await until(() => p.eval(`document.querySelector("#v-today").innerText.length > 50`), "今日"); await p.eval("probe.loadMocks()");
    for (const w of [375, 320]) { await p.size(w, 812); await sleep(100);
      const r = await p.eval(`(() => { const {mockPage, mockPages, MQ} = probe, box = document.querySelector("#v-today"), bad = []; let n = 0;
        for (const ids of mockPages([...MQ.keys()])) for (const d of [null, 0, 1, 2, 3]) { const picks = d === null ? {} : Object.fromEntries(ids.map(k => [k, (MQ.get(k).q.a + d) % 4])); box.innerHTML = mockPage(ids, picks, () => d !== null); box.querySelectorAll("details").forEach(x => x.open = true); n++; if (document.documentElement.scrollWidth > innerWidth) bad.push(ids[0] + " " + d); } return {n, bad}; })()`); assert.deepEqual(r, {n: 34 * mockFiles * 5, bad: []}, w + " px"); }
    assert.deepEqual(errors(p), []);
  },
  "閱讀：54 題作答前、答對、答錯和解說，320～1280 px 都沒有跑版，手機切換文章和題目會回到原來的位置": async (site, b) => {
    const src = raw("index.html").toString().replace(/\r\n/g, "\n"), end = "\n}\n</script>\n</body>"; assert.ok(src.includes(end)); site.over = new Map([["index.html", Buffer.from(src.replace(end, () => "\nwindow.probe = {readBox, readPages, loadReads, get RQ() { return RQ; }};" + end))]]);
    const p = await b.page(site.url, {width: 375, height: 812}); await until(() => p.eval(`document.querySelector("#v-today").innerText.length > 50`), "今日"); await p.eval("probe.loadReads()");
    for (const w of [320, 375, 768, 1023, 1024, 1280]) { await p.size(w, 812); await sleep(100);
      const r = await p.eval(`(() => { const {readBox, readPages, RQ} = probe, box = document.querySelector("#v-today"), bad = []; let n = 0;
        for (const ids of readPages([...RQ.keys()])) for (const d of [null, 0, 1]) for (const tab of ["q", ...RQ.get(ids[0]).s.docs.map((_, i) => String(i))]) { const picks = d === null ? {} : Object.fromEntries(ids.map(k => [k, (RQ.get(k).q.a + d) % 4])); box.innerHTML = readBox({tab, doc: tab === "q" ? 0 : +tab}, ids, picks, d !== null); box.querySelectorAll("details").forEach(x => x.open = true); n++;
          if (document.documentElement.scrollWidth > innerWidth || [...box.querySelectorAll("button,p,li,mark")].some(e => e.getClientRects().length && (e.getBoundingClientRect().right > innerWidth + 1 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline"))) bad.push(ids[0] + " " + d + " " + tab); } return {n, bad}; })()`); assert.deepEqual(r, {n: (10 * 2 + 2 * 3 + 3 * 4) * 3, bad: []}, w + " px"); }
    await p.eval(`document.querySelector("#v-today").innerHTML = ""`); await p.size(375, 700); await view(p, "quiz"); await p.click("[data-act=mode][data-v=read]"); await p.click(`[data-act=readOpen][data-v="s1.15"]`); const shown = s => p.eval(`!!document.querySelector("${s}").getClientRects().length`), y = () => p.eval("Math.round(scrollY)"), top = () => p.eval(`Math.round(document.querySelector(".rd-tabs").getBoundingClientRect().top)`); assert.deepEqual([await shown("#readDoc"), await shown(".rd-q")], [true, false]);
    await p.eval("scrollTo(0, 400)"); const a = await y(); assert.equal(await top(), 0, "按鈕固定在上面"); await p.click(`[data-act=readTab][data-v="q"]`); assert.deepEqual([await shown("#readDoc"), await shown(".rd-q")], [false, true]); assert.ok(await top() >= 0); assert.ok((await p.eval(`document.querySelector(".rd-q section").getBoundingClientRect().top`)) > 40, "從第一題開始看"); await p.eval("scrollTo(0, 700)"); const c = await y(); await p.click(`[data-act=readTab][data-v="0"]`); assert.equal(await y(), a, "文章回到原來的位置"); await p.click(`[data-act=readTab][data-v="q"]`); assert.equal(await y(), c, "題目回到原來的位置");
    await p.click("[data-act=readPick]"); assert.equal(await y(), c, "作答不會跳動"); await p.size(1280, 800); assert.deepEqual([await shown("#readDoc"), await shown(".rd-q")], [true, true], "寬的螢幕並排"); await p.eval(`document.querySelector("#readDoc").scrollTop = 60`); const d = await p.eval(`document.querySelector("#readDoc").scrollTop`); await p.click("[data-act=readPick]"); assert.equal(await p.eval(`document.querySelector("#readDoc").scrollTop`), d);
    assert.deepEqual(errors(p), []);
  },
  "多益聽力：真的瀏覽器裡播放、固定的播放列、播放失敗和沒有語音；每一題在 320～1280 px 沒有跑版，Console 沒有錯誤": async (site, b) => {
    const p = await earPage(b, site, "ok"), panel = () => p.text("#earPanel"), qs = earAll(), lis = async () => (await get(p, "listen")).cur; await p.eval("slow = 5"); const sizes = [[320, 700], [375, 812], [768, 1024], [1280, 800]], wide = async what => { for (const [w, h] of sizes) { await p.size(w, h); await wideOk(p, `${w} px ${what}`); } await p.size(375, 812); }; await wide("聽力首頁");
    await p.click(`[data-act=earOpen][data-v="p1.3"]`); assert.equal(await p.eval("live"), 0, "按了才播放"); assert.equal(await p.eval(`document.querySelectorAll("[data-act=earPick]:not([disabled])").length`), 0); await p.eval("slow = 400"); await p.click("#earGo"); await until(async () => /男聲|女聲/.test(await panel()), "說話的人"); await until(() => p.eval(`!!document.querySelector("[data-act=earPick]:not([disabled])")`), "開放作答");
    await p.eval("scrollTo(0, 500)"); await sleep(100); const top = await p.eval(`document.querySelector(".ear").getBoundingClientRect().top`); assert.ok(Math.abs(top) < 1.5, "播放列固定在上面 " + top); await until(async () => /女聲/.test(await panel()), "女聲"); await until(async () => /男聲/.test(await panel()), "男聲"); assert.deepEqual(await p.eval(`[...new Set(said.map(u => u.voice.name))].sort()`), ["Microsoft David", "Microsoft Zira"]);
    await p.click("[data-act=earStop]"); assert.equal(await p.eval("live"), 0); await p.click("[data-act=earEnd],[data-act=earHome]"); await p.eval("slow = 1");
    for (const [key, part] of [["p1.2", 2], ["p1.3", 3], ["p1.4", 4]]) { await p.click(`[data-act=earOpen][data-v="${key}"]`); const ids = qs.map((q, i) => [`1.${i + 1}`, q]).filter((_, i) => part === 2 ? i < 25 : part === 3 ? i >= 25 && i < 64 : i >= 64), step = part === 2 ? 1 : 3;
      if (await p.eval(`!!document.querySelector("#earGo.btn-main")`)) await p.click("#earGo"); for (let i = 0; i < ids.length; i += step) { const now = ids.slice(i, i + step); await until(() => p.eval(`!!document.querySelector('[data-act=earPick][data-v="${now[0][0]}:0"]:not([disabled])')`), now[0][0]); await wide(now[0][0] + " 作答"); for (const [id, q] of now) await p.click(`[data-act=earPick][data-v="${id}:${q.a}"]`); if (step > 1) await p.click("[data-act=earShow]"); await wide(now[0][0] + " 解說"); await p.click("#earNext"); } assert.match(await p.text("#v-quiz"), new RegExp(`答對 ${ids.length} 題，共 ${ids.length} 題`)); await wide("結果"); await p.click("[data-act=earHome]"); }
    assert.deepEqual(errors(p), []); await p.close();
    for (const [mode, why] of [["fail", /播放失敗，沒有唸完[\s\S]*不算答錯/], ["hang", /播放失敗，沒有唸完[\s\S]*不算答錯/]]) { const q = await earPage(b, site, mode); await q.click("[data-act=earOpen][data-v=f1]"); await q.click("#earGo"); await until(async () => why.test(await q.text("#earPanel")), mode, 15000); assert.match(await q.text("#earGo"), /重播這一題/); const c = (await get(q, "listen")).cur.f1; assert.deepEqual([c.i, c.picks], [0, {}]); await wideOk(q, mode); if (mode === "fail") { await q.click("#earGo"); await until(async () => /作答時間/.test(await q.text("#earPanel")), "重播後唸完"); } assert.deepEqual(errors(q), []); await q.close(); }
    for (const [mode, why] of [["zh", /沒有英文語音/], ["none", /不支援語音朗讀/]]) { const q = await earPage(b, site, mode); assert.match(await q.text("#v-quiz"), why); assert.equal(await q.eval(`document.querySelectorAll("[data-act=earOpen]:not([disabled])").length`), 0); await wideOk(q, mode); assert.equal(await get(q, "listen"), null); assert.deepEqual(errors(q), []); await q.close(); }
  },
  "弱點分析和今日練習：真的瀏覽器裡從今日頁做完一份，每一步在 320～1280 px 沒有跑版；沒有語音和播放失敗時改出閱讀和文法，Console 沒有錯誤": async (site, b) => {
    const p = await earPage(b, site, "ok"), sizes = [[320, 700], [375, 812], [768, 1024], [1280, 800]], wide = async (q, what) => { for (const [w, h] of sizes) { await q.size(w, h); await wideOk(q, `${w} px ${what}`); } await q.size(375, 812); }; await p.eval("slow = 1"); await p.click("[data-act=mode][data-v=weak]"); await seen(p, "#v-quiz", /各 Part/); await wide(p, "弱點分析，沒有紀錄");
    await view(p, "today"); await seen(p, "#v-today", /今天練什麼/); await wide(p, "今日頁"); const y = s => p.eval(`document.querySelector(${JSON.stringify(s)}).getBoundingClientRect().top + scrollY`); assert.ok(await y("#dayGo") < await y("#plan") && await y("#plan") < await y("#stats"), "在每日一輪下面"); await p.click("[data-act=planMin][data-v='30']"); await p.click("[data-act=planNew]"); await seen(p, "#v-quiz", /分成 \d+ 個部分/); await wide(p, "開始前"); await p.click("[data-act=planGo]");
    await runPlan(p, x => x % 3 === 0, what => wide(p, what)); await wide(p, "結果"); assert.match(await p.text("#v-quiz"), /下次建議/); const s = (await get(p, "plan")).last.day; for (const i of s.steps.keys()) { await p.click(`[data-act=planLook][data-v="day|${i}"]`); await wide(p, "解說 " + i); await p.click("[data-act=planResult]"); } await p.click("#v-quiz [data-act=planWeak]"); await seen(p, "#v-quiz", /各 Part/); await wide(p, "弱點分析"); assert.ok(await p.eval(`document.querySelectorAll("[data-act=weakGo]").length`) > 0); await p.click("[data-act=weakGo]"); await until(() => p.eval(`!!document.querySelector("[data-act=mockPick],[data-act=readPick],[data-act=earPick]")`), "練這個"); await wide(p, "練這個"); await view(p, "today"); await seen(p, "#v-today", /今天做完一份了/); await wide(p, "今日頁，做完"); assert.deepEqual(errors(p), []); await p.close();
    for (const [mode, why] of [["zh", /沒有英文語音/], ["none", /不支援語音朗讀/]]) { const q = await earPage(b, site, mode); await view(q, "today"); await seen(q, "#v-today", why); await wide(q, mode); await q.click("[data-act=planNew]"); await seen(q, "#v-quiz", /改出閱讀和文法，沒有聽力/); await wide(q, mode + " 開始前"); assert.ok((await get(q, "plan")).cur.day.steps.every(x => x.src !== "ear")); assert.deepEqual(errors(q), []); await q.close(); }
    const q = await earPage(b, site, "hang"); await view(q, "today"); await q.click("[data-act=planNew]"); await q.click("[data-act=planGo]"); await until(() => q.eval(`!!document.querySelector("#earGo")`), "先做聽力"); await q.click("#earGo"); await until(() => q.eval(`!!document.querySelector("#earPanel [data-act=planSwap]")`), "可以換掉聽力", 15000); await wide(q, "播放失敗"); await q.click("[data-act=planSwap]"); await until(() => q.eval(`!!document.querySelector("[data-act=mockPick],[data-act=readPick]")`), "換成閱讀和文法"); assert.ok((await get(q, "plan")).cur.day.steps.every(x => x.src !== "ear")); assert.deepEqual(errors(q), []);
  },
  "升級：版本 64（1161fab）聽力、模擬題、閱讀都做到一半時升級，資料完全不變；離線做今日練習，中途關掉再接著做，匯出匯入": async (site, b) => {
    const cwd = new URL("../", import.meta.url), old = f => execFileSync("git", ["show", "1161fab:" + f], {cwd, maxBuffer: 1e8}); site.over = new Map(["index.html", "sw.js"].map(f => [f, old(f)]));
    let p = await earPage(b, site, "ok"); const base = past(), v = JSON.parse(base["vocab.review"]); for (const w in v) v[w].due = iso(3); await seed(p, {...base, "vocab.review": JSON.stringify(v), "vocab.marks": '{"ability":{"k":1,"at":5}}'}); await p.reload(); await ready(p); await view(p, "quiz"); assert.equal(await p.eval(`!!document.querySelector("[data-act=mode][data-v=weak]")`), false, "舊版沒有弱點分析");
    await p.click("[data-act=mode][data-v=mock]"); await p.click("[data-act=mockTimed][data-v=f2]"); await p.click(`[data-act=mockPick][data-v="2.1:1"]`); await p.click("[data-act=mockHome]"); await p.click("[data-act=mode][data-v=read]"); await p.click("[data-act=readTimed][data-v=f1]"); await p.click("[data-act=readTab][data-v=q]"); await p.click(`[data-act=readPick][data-v="1.1:2"]`); await p.click("[data-act=readHome]"); await p.click("[data-act=mode][data-v=ear]"); await p.click(`[data-act=earOpen][data-v="p1.2"]`); await p.click("#earGo"); await p.click(`[data-act=earPick][data-v="1.1:0"]`); await p.click("#earNext"); await p.click("[data-act=earHome]"); await view(p, "today"); await until(() => p.eval(`!!document.querySelector("#dayGo:not([disabled])")`), "可以開始"); for (let i = 0; i < 3; i++) await p.click("#dayGo"); await sleep(500); const before = await store(p); assert.equal(Object.keys(JSON.parse(before["vocab.listen"]).cur).length, 1);
    site.over = new Map(); await p.reload(); await ready(p); await swapped(p, build().n, "換成新版"); await ready(p); assert.deepEqual(await store(p), before, "升級後 localStorage 完全沒變"); await site.down(); await p.close();
    const start = async () => { const q = await earPage(b, site, "ok", "", true); await q.eval("slow = 1"); return q; }; let q = await start(); assert.deepEqual(await store(q), before, "打開後沒有改到資料"); await view(q, "today"); await until(() => q.eval(`!!document.querySelector("[data-act=planNew]")`), "今日練習"); await q.click("[data-act=planNew]"); await q.click("[data-act=planGo]"); await runPlan(q, () => false, () => {}, 3); const half = (await get(q, "plan")).cur.day; assert.ok(half); await q.close(); q = await start(); await view(q, "today"); await seen(q, "#v-today", /做到一半：已答 \d+ \/ \d+ 題/); await q.click("[data-act=planOpen]"); await until(() => q.eval(`!!document.querySelector("[data-act=mockPick],[data-act=readPick],[data-act=earPick]")`), "接著做"); assert.deepEqual((await get(q, "plan")).cur.day, half); await runPlan(q, () => false);
    const now = await store(q); for (const k in before) if (!["vocab.mock", "vocab.read", "vocab.listen"].includes(k)) assert.equal(now[k], before[k], k); for (const k of ["mock", "read", "listen"]) { const a = JSON.parse(before["vocab." + k]), c = JSON.parse(now["vocab." + k]); assert.deepEqual([c.cur, c.done], [a.cur, a.done], k); }
    const text = await q.eval(`(() => { let t; const real = URL.createObjectURL; URL.createObjectURL = b => { t = b; return real(b); }; location.hash = "backup"; return new Promise(ok => setTimeout(async () => { document.querySelector("[data-act=backupExport]").click(); URL.createObjectURL = real; ok(await t.text()); }, 300)); })()`); await q.eval("localStorage.clear()"); await q.reload(); await view(q, "backup"); await q.eval(`{ const i = document.querySelector("input[type=file]"), d = new DataTransfer(); d.items.add(new File([${JSON.stringify(text)}], "b.json")); i.files = d.files; i.dispatchEvent(new Event("change", {bubbles: true})); }`); await until(() => q.eval(`!!document.querySelector("[data-act=backupApply]")`), "確認匯入"); assert.match(await q.text("#v-backup"), /今日練習/); await wideOk(q, "匯入"); await q.click("[data-act=backupApply]"); for (const k of ["plan", "listen", "read", "mock", "marks"]) assert.deepEqual(await get(q, k), JSON.parse(now["vocab." + k]), k); assert.deepEqual(errors(q), []);
  },
  "升級：版本 61（1a8c93a）背到一半、模擬題和閱讀做到一半時升級，資料完全不變；離線完整模擬一回聽力，中途關掉再接著做，匯出匯入": async (site, b) => {
    const cwd = new URL("../", import.meta.url), old = f => execFileSync("git", ["show", "1a8c93a:" + f], {cwd, maxBuffer: 1e8}), all = toeicWords().map(e => e.w), qs = earAll(); site.over = new Map(["index.html", "sw.js"].map(f => [f, old(f)])); site.hook = f => /^listen\//.test(f) ? 404 : null;
    const p = await b.page(site.url, {width: 375, height: 812}), base = past(), v = JSON.parse(base["vocab.review"]); for (const w in v) v[w].due = iso(3); await seed(p, {...base, "vocab.review": JSON.stringify(v), "vocab.marks": '{"ability":{"k":1,"at":5}}', "vocab.score": '{"right":3,"total":5}', "vocab.toeic": JSON.stringify({pick: "toeic", stars: Object.fromEntries(all.map((w, i) => [w, {s: i % 5 + 1, at: 1}])), done: [], words: {}, cur: null})}); await p.reload(); await ready(p); await view(p, "quiz");
    await p.click("[data-act=mode][data-v=mock]"); await p.click("[data-act=mockTimed][data-v=f2]"); await p.click(`[data-act=mockPick][data-v="2.1:1"]`); await p.click("[data-act=mockHome]"); await p.click("[data-act=mode][data-v=read]"); await p.click("[data-act=readTimed][data-v=f1]"); await p.click("[data-act=readTab][data-v=q]"); await p.click(`[data-act=readPick][data-v="1.1:2"]`); await p.click("[data-act=readHome]"); await view(p, "today"); await until(() => p.eval(`!!document.querySelector("#dayGo:not([disabled])")`), "可以開始"); for (let i = 0; i < 3; i++) await p.click("#dayGo"); await sleep(1500); const before = await store(p); assert.equal(JSON.parse(before["vocab.toeic"]).cur.card, 2);
    site.over = new Map(); site.hook = null; await p.reload(); await ready(p); await swapped(p, build().n, "換成新版"); await ready(p); assert.deepEqual(await store(p), before, "升級後 localStorage 完全沒變"); assert.equal((await cached(p)).filter(u => /listen\/\d+\.json/.test(u)).length, 1); await site.down(); await p.close();
    // 離線：語音是假的，作答時間縮短，其他都是真的。做到第 40 題關掉，再開接著做
    const fast = `{ const real = setTimeout; window.setTimeout = (f, ms, ...a) => real(f, ms >= 5000 && ms <= 8000 && Error().stack.includes("wait") ? 40 : ms > 200 && ms < 1000 ? 1 : ms, ...a); }`, start = async () => { const q = await earPage(b, site, "ok", fast, true); await q.eval("slow = 3"); await q.eval(`(() => { const a = ${JSON.stringify(qs.map(q => q.a))}; window.robot = setInterval(() => { if (window.stopAt && document.querySelector('[data-act=earPick][data-v^="1.' + stopAt + ':"]')) { clearInterval(robot); window.slow = 5000; return; } for (const e of document.querySelectorAll("[data-act=earPick]:not([disabled])")) { const [id, n] = e.dataset.v.split(":"), k = id.split(".")[1]; if (k !== "50" && +n === a[k - 1] && e.getAttribute("aria-pressed") === "false") { e.click(); break; } } }, 5); })()`); return q; };
    let q = await start(); assert.deepEqual(await store(q), before, "打開聽力沒有改到資料"); await q.eval("stopAt = 38"); await q.click("[data-act=earOpen][data-v=f1]"); await q.click("#earGo"); await until(async () => (await get(q, "listen"))?.cur.f1?.i === 29, "做到第 38 題", 60000); await q.close(); q = await start(); assert.match(await q.text("#v-quiz"), /做到一半：已答 37 題/); await q.click("[data-act=earOpen][data-v=f1]"); assert.match(await q.text("#v-quiz"), /38～40 \/ 94/); await q.click("#earGo");
    await until(async () => /全部播完了/.test(await q.text("#v-quiz")), "整回做完", 90000); assert.match(await q.text("#v-quiz"), /有 1 題沒有作答，交卷後算答錯：第 50 題/); await wideOk(q, "交卷"); await q.click("[data-act=earEnd]"); assert.match(await q.text("#v-quiz"), /答對 93 題，共 94 題/); await wideOk(q, "結果"); await q.click("[data-act=earRedo]"); await q.click("#earGo"); await until(() => q.eval(`!!document.querySelector('[data-act=earPick][data-v="1.50:0"]:not([disabled])')`), "重做錯題"); await q.click(`[data-act=earPick][data-v="1.50:${qs[49].a}"]`); await q.click("[data-act=earShow]"); await q.click("#earNext"); assert.match(await q.text("#v-quiz"), /答對 1 題，共 1 題/);
    const now = await store(q); for (const k in before) assert.equal(now[k], before[k], k); const text = await q.eval(`(() => { let t; const real = URL.createObjectURL; URL.createObjectURL = b => { t = b; return real(b); }; location.hash = "backup"; return new Promise(ok => setTimeout(async () => { document.querySelector("[data-act=backupExport]").click(); URL.createObjectURL = real; ok(await t.text()); }, 300)); })()`); assert.deepEqual(JSON.parse(text).data.listen, JSON.parse(now["vocab.listen"]));
    await q.eval("localStorage.clear()"); await q.reload(); await view(q, "backup"); await q.eval(`{ const i = document.querySelector("input[type=file]"), d = new DataTransfer(); d.items.add(new File([${JSON.stringify(text)}], "b.json")); i.files = d.files; i.dispatchEvent(new Event("change", {bubbles: true})); }`); await until(() => q.eval(`!!document.querySelector("[data-act=backupApply]")`), "確認匯入"); await wideOk(q, "匯入"); await q.click("[data-act=backupApply]"); for (const k of ["listen", "read", "mock", "toeic", "marks"]) assert.deepEqual(await get(q, k), JSON.parse(now["vocab." + k]), k); assert.deepEqual(errors(q), []);
  },
  "升級：多益 1250 名版（5ae240a）模擬題做到一半、背到一半時升級，資料完全不變；離線接著做，做第 6 回、閱讀一組和計時整回，重開接著做、看原文、匯出匯入，320～375 px 沒有跑版": async (site, b) => {
    const cwd = new URL("../", import.meta.url), old = f => execFileSync("git", ["show", "5ae240a:" + f], {cwd, maxBuffer: 1e8}), all = toeicWords().map(e => e.w), sets = JSON.parse(raw("read/001.json")).sets, qs = sets.flatMap(s => s.qs), six = JSON.parse(raw("mock/006.json")), m6 = [...six.p5, ...six.p6.flatMap(p => p.qs)];
    site.over = new Map(["index.html", "sw.js"].map(f => [f, old(f)])); site.hook = f => /^mock\/00[3-9]|^read\//.test(f) ? 404 : null; const mode = async (p, m, sel) => { await view(p, "quiz"); if (await p.eval(`!document.querySelector("[data-act=mode]")`)) await p.click("[data-act=mockHome],[data-act=readHome]"); await p.click(`[data-act=mode][data-v=${m}]`); await until(() => p.eval(`!!document.querySelector('${sel}')`), m); }, MOCK = "[data-act=mockOpen][data-v=t0]", READ = '[data-act=readOpen][data-v="s1.1"]';
    const p = await b.page(site.url, {width: 375, height: 812}), base = past(), v = JSON.parse(base["vocab.review"]); for (const w in v) v[w].due = iso(3); await seed(p, {...base, "vocab.review": JSON.stringify(v), "vocab.marks": '{"ability":{"k":1,"at":5}}', "vocab.exam": `{"name":"多益","date":"${iso(40)}"}`, "vocab.score": '{"right":3,"total":5}', "vocab.toeic": JSON.stringify({pick: "toeic", stars: Object.fromEntries(all.map((w, i) => [w, {s: i % 5 + 1, at: 1}])), done: [], words: {}, cur: null})});
    await p.reload(); await ready(p); await mode(p, "mock", MOCK); await p.click("[data-act=mockTimed][data-v=f2]"); for (let i = 1; i <= 5; i++) { await p.click(`[data-act=mockPick][data-v="2.${i}:${i % 4}"]`); await p.click("#mockNext"); } await p.click("[data-act=mockHome]"); await p.click("[data-act=mockOpen][data-v=t1]"); await p.click("[data-act=mockPick]"); await view(p, "today"); await until(() => p.eval(`!!document.querySelector("#dayGo:not([disabled])")`), "可以開始"); for (let i = 0; i < 3; i++) await p.click("#dayGo"); await sleep(1500); const before = await store(p), was = JSON.parse(before["vocab.mock"]); assert.equal(Object.keys(was.cur.f2.picks).length, 5); assert.equal(JSON.parse(before["vocab.toeic"]).cur.card, 2);
    site.over = new Map(); site.hook = null; await p.reload(); await ready(p); await swapped(p, build().n, "換成新版"); await ready(p); assert.deepEqual(await store(p), before, "升級後 localStorage 完全沒變"); const have = await cached(p); assert.equal(have.filter(u => /mock\/\d+\.json/.test(u)).length, mockFiles); assert.equal(have.filter(u => /read\/\d+\.json/.test(u)).length, 1); await site.down(); await p.close();
    let q = await b.page(site.url, {width: 375, height: 812}); const wide = async what => { for (const w of [320, 375]) { await q.size(w, 812); await wideOk(q, `${w} px ${what}`); } }; await until(async () => /第 3 張單字卡/.test(await q.text("#v-today")), "接著背");
    await mode(q, "mock", MOCK); await wide("模擬題首頁"); const sec = Math.ceil(was.cur.f2.left / 1000); assert.ok((await q.text("#v-quiz")).includes(`已答 5 題，剩下 ${sec / 60 | 0}:${String(sec % 60).padStart(2, "0")}`), "剩下的時間不變"); assert.deepEqual(await store(q), before, "看過之後也沒變"); await q.click("[data-act=mockOpen][data-v=f2]"); assert.match(await q.text("#v-quiz"), /6 \/ 46/); await q.click(`[data-act=mockPick][data-v="2.6:1"]`); assert.deepEqual((await get(q, "mock")).cur.f2.picks, {...was.cur.f2.picks, "2.6": 1}); await q.click("[data-act=mockHome]"); assert.deepEqual((await get(q, "mock")).cur.t1, was.cur.t1);
    await q.click("[data-act=mockOpen][data-v=f6]"); for (let i = 1; i <= 46; i++) { await q.click(`[data-act=mockPick][data-v="6.${i}:${m6[i - 1].a}"]`); if (i <= 30 || i % 4 === 2) await q.click("#mockNext"); } await q.click("[data-act=mockEnd]"); assert.match(await q.text("#v-quiz"), /答對 46 題，共 46 題/); await wide("第 6 回結果");
    // 閱讀：一組
    await mode(q, "read", READ); await wide("閱讀首頁"); await q.click(`[data-act=readOpen][data-v="s1.13"]`); await wide("文章"); const first = sets.slice(0, 12).flatMap(s => s.qs).length + 1; await q.click("[data-act=readTab][data-v=q]"); for (let i = 0; i < 5; i++) await q.click(`[data-act=readPick][data-v="1.${first + i}:${(qs[first + i - 1].a + (i ? 0 : 1)) % 4}"]`); await wide("題目"); await q.click("#readNext"); assert.match(await q.text("#v-quiz"), /答對 4 題，共 5 題/); await wide("解說");
    await q.click("[data-act=readFind]"); const [d, t] = qs[first - 1].at[0]; const mark = await q.eval(`(() => { const m = document.activeElement, r = m.getBoundingClientRect(); return {t: m.innerText, ok: m.tagName === "MARK" && r.top >= 50 && r.bottom <= innerHeight}; })()`); assert.deepEqual(mark, {t, ok: true}, "捲到標出來的句子"); assert.equal(await q.eval(`document.querySelector('[data-act=readTab][data-v="${d}"]').getAttribute("aria-pressed")`), "true"); await wide("標出句子");
    // 計時整回：關掉再開，接著做到交卷
    await q.click("[data-act=readHome]"); await q.click("[data-act=readTimed][data-v=f1]"); await until(async () => /剩下 54:5\d/.test(await q.text("#readLeft")), "倒數"); await q.click("[data-act=readTab][data-v=q]"); await q.click(`[data-act=readPick][data-v="1.1:${qs[0].a}"]`); await q.click("#readNext"); const half = (await get(q, "read")).cur.f1; await q.close();
    q = await b.page(site.url, {width: 375, height: 812}); await mode(q, "read", READ); assert.match(await q.text("#v-quiz"), /已答 1 題，剩下 54:\d\d/); await q.click("[data-act=readOpen][data-v=f1]"); assert.match(await q.text("#v-quiz"), /3～4 \/ 54/); assert.ok(half.left - (await get(q, "read")).cur.f1.left < 6000); let n = 0;
    for (const [i, s] of sets.entries()) { for (const x of s.qs) { n++; if (i && n !== 54) { await q.click("[data-act=readTab][data-v=q]"); await q.click(`[data-act=readPick][data-v="1.${n}:${x.a}"]`); } } if (i) await q.click("#readNext"); } assert.match(await q.text("#v-quiz"), /還有 2 題沒有作答/); await wide("檢查作答"); await q.click("[data-act=readEnd]"); assert.match(await q.text("#v-quiz"), /答對 52 題，共 54 題/); await wide("整回結果"); await q.click(`[data-act=readLook][data-v="14"]`); await wide("整回解說");
    const now = await store(q); for (const k in before) if (k !== "vocab.mock") assert.equal(now[k], before[k], k); const text = await q.eval(`(() => { let t; const real = URL.createObjectURL; URL.createObjectURL = b => { t = b; return real(b); }; location.hash = "backup"; return new Promise(ok => setTimeout(async () => { document.querySelector("[data-act=backupExport]").click(); URL.createObjectURL = real; ok(await t.text()); }, 200)); })()`); assert.deepEqual(JSON.parse(text).data.read, JSON.parse(now["vocab.read"]));
    await q.eval("localStorage.clear()"); await q.reload(); await view(q, "backup"); await q.eval(`{ const i = document.querySelector("input[type=file]"), d = new DataTransfer(); d.items.add(new File([${JSON.stringify(text)}], "b.json")); i.files = d.files; i.dispatchEvent(new Event("change", {bubbles: true})); }`); await until(() => q.eval(`!!document.querySelector("[data-act=backupApply]")`), "確認匯入"); await wide("匯入"); await q.click("[data-act=backupApply]"); for (const k of ["read", "mock", "toeic", "marks"]) assert.deepEqual(await get(q, k), JSON.parse(now["vocab." + k]), k);
    assert.deepEqual(errors(q), []);
  },
  "升級：模擬題之前（b8850a3）背到一半時升級，資料完全不變；離線做完一回、重開接著做、重做錯題、看單字卡、匯出匯入，320～375 px 沒有跑版": async (site, b) => {
    const cwd = new URL("../", import.meta.url), old = f => execFileSync("git", ["show", "b8850a3:" + f], {cwd, maxBuffer: 1e8}), all = toeicWords().map(e => e.w), sets = [1, 2].map(n => JSON.parse(raw(`mock/00${n}.json`))), qs = sets.map(d => [...d.p5, ...d.p6.flatMap(p => p.qs)]), a = id => { const [n, i] = id.split(".").map(Number); return qs[n - 1][i - 1].a; };
    site.over = new Map(["index.html", "sw.js", "dict/near.json", "lists/words.json", "lists/ceec.json", "lists/ngsl.json", "lists/tsl.json"].map(f => [f, old(f)])); site.hook = f => f.startsWith("mock/") ? 404 : null;
    const p = await b.page(site.url, {width: 375, height: 812}); await seed(p, {...past(), "vocab.marks": '{"ability":{"k":1,"at":5}}', "vocab.score": '{"right":3,"total":5}', "vocab.exam": `{"name":"多益","date":"${iso(40)}"}`, "vocab.toeic": JSON.stringify({pick: "toeic", stars: Object.fromEntries(all.map((w, i) => [w, {s: i % 5 + 1, at: 1}])), done: [], words: {}, cur: null}), "vocab.review": past()["vocab.review"].replaceAll(iso(0), iso(3))});
    await p.reload(); await ready(p); await view(p, "today"); await until(() => p.eval(`!!document.querySelector("#dayGo:not([disabled])")`), "可以開始"); for (let i = 0; i < 3; i++) await p.click("#dayGo"); await sleep(300); const before = await store(p); assert.equal(JSON.parse(before["vocab.toeic"]).cur.card, 2);
    site.over = new Map(); site.hook = null; await p.reload(); await ready(p); await swapped(p, build().n, "換成新版"); await ready(p); assert.deepEqual(await store(p), before, "升級後 localStorage 完全沒變"); assert.equal((await cached(p)).filter(u => /mock\/\d+\.json/.test(u)).length, mockFiles); assert.equal((await cached(p)).filter(u => /dict\/[a-z]\.json/.test(u)).length, 0, "沒有下載字典"); await site.down(); await p.close();
    let q = await b.page(site.url, {width: 375, height: 812}); const wide = async what => { for (const w of [320, 375]) { await q.size(w, 812); await wideOk(q, `${w} px ${what}`); } }, open = async () => { await view(q, "quiz"); await q.click("[data-act=mode][data-v=mock]"); await until(() => q.eval(`!!document.querySelector("[data-act=mockOpen][data-v=t0]")`), "模擬題"); };
    await until(async () => /第 3 張單字卡/.test(await q.text("#v-today")), "接著背"); await open(); await wide("首頁"); await q.click("[data-act=mockTimed][data-v=f1]"); await wide("第一題"); await until(async () => /剩下 19:5\d/.test(await q.text("#mockLeft")), "倒數"); const pick = async (id, wrong) => q.click(`[data-act=mockPick][data-v="${id}:${(a(id) + (wrong ? 1 : 0)) % 4}"]`);
    for (let i = 1; i <= 10; i++) { await pick("1." + i, i <= 2); assert.doesNotMatch(await q.text("#v-quiz"), /考點|正確答案/); await q.click("#mockNext"); } const half = (await get(q, "mock")).cur.f1; assert.equal(Object.keys(half.picks).length, 10); await q.close();
    // 關掉再開，從第 11 題接著做
    q = await b.page(site.url, {width: 375, height: 812}); await open(); assert.match(await q.text("#v-quiz"), /已答 10 題，剩下 19:\d\d/); await q.click("[data-act=mockOpen][data-v=f1]"); assert.match(await q.text("#v-quiz"), /11 \/ 46/); const left = (await get(q, "mock")).cur.f1.left; assert.ok(left <= half.left && half.left - left < 6000, "重開時間接得上");
    for (let i = 11; i <= 30; i++) { await pick("1." + i); await q.click("#mockNext"); } for (let i = 31; i <= 44; i++) { await pick("1." + i, i === 33); if (i % 4 === 2) { await wide("短文 " + i); await q.click("#mockNext"); } }
    await q.click("#mockNext"); assert.match(await q.text("#v-quiz"), /還有 2 題沒有作答/); await wide("檢查作答"); await q.click("[data-act=mockEnd]"); assert.match(await q.text("#v-quiz"), /答對 41 題，共 46 題/); await wide("結果"); await q.click(`[data-act=mockShow][data-v="1.1"]`); await q.click(`[data-act=mockShow][data-v="1.31"]`); await wide("解說");
    await q.click("[data-act=mockRedo]"); assert.match(await q.text("#v-quiz"), /\/ 5/); await pick("1.1"); assert.match(await q.text("#v-quiz"), /答對了[\s\S]*考點/); await wide("重做"); const w = qs[0][0].w[0]; await q.click(`[data-act=mockWord][data-v="${w}"]`); await until(async () => (await q.text("#mockLook")).includes("加入單字本"), "單字"); await wide("查單字"); await q.click("#mockLook [data-act=storyKeep]"); await until(async () => !!(await get(q, "book"))[w], "收藏"); assert.match(await q.text("#mockLook"), /已收藏/);
    if (await q.eval(`!!document.querySelector("#mockLook [data-act=mockCard]")`)) { await q.click("#mockLook [data-act=mockCard]"); await until(async () => /常見搭配詞/.test(await q.text("#v-quiz")), "離線的單字卡"); await wide("單字卡"); await q.click("#mockBack"); } else await q.click("[data-act=mockLookClose]");
    await q.click("[data-act=mockEnd]"); assert.match(await q.text("#v-quiz"), /答對 1 題，共 1 題/); await q.click("[data-act=mockHome]"); assert.match(await q.text("#v-quiz"), /最近一次答錯的有 4 題/); assert.match(await q.text("#v-quiz"), /做過 1 次，最多答對 41 題/); await q.click("[data-act=mockOpen][data-v=t6]"); await wide("選句子");
    const now = await store(q); for (const k in before) if (k !== "vocab.book") assert.equal(now[k], before[k], k); const text = await q.eval(`(() => { let t; const real = URL.createObjectURL; URL.createObjectURL = b => { t = b; return real(b); }; location.hash = "backup"; return new Promise(ok => setTimeout(async () => { document.querySelector("[data-act=backupExport]").click(); URL.createObjectURL = real; ok(await t.text()); }, 200)); })()`); assert.deepEqual(JSON.parse(text).data.mock, JSON.parse(now["vocab.mock"]));
    await q.eval("localStorage.clear()"); await q.reload(); await view(q, "backup"); await q.eval(`{ const i = document.querySelector("input[type=file]"), d = new DataTransfer(); d.items.add(new File([${JSON.stringify(text)}], "b.json")); i.files = d.files; i.dispatchEvent(new Event("change", {bubbles: true})); }`); await until(() => q.eval(`!!document.querySelector("[data-act=backupApply]")`), "確認匯入"); await wide("匯入"); await q.click("[data-act=backupApply]"); assert.deepEqual(await get(q, "mock"), JSON.parse(now["vocab.mock"])); assert.equal((await store(q))["vocab.toeic"], before["vocab.toeic"]);
    assert.deepEqual(errors(q), []);
  },
  "升級：多益 400 字的單字庫版（0b67537）標過會和不會、背到一半時升級，資料和標記完全不變；離線評新單字、看單字卡、背一輪，375 px 沒有跑版": async (site, b) => {
    const cwd = new URL("../", import.meta.url), old = f => execFileSync("git", ["show", "0b67537:" + f], {cwd, maxBuffer: 1e8}), all = toeicWords().map(e => e.w), [no, yes] = [all[400], all.at(-1)], row = w => `.wl[data-w="${w}"]`;
    site.over = new Map(["index.html", "sw.js", "dict/near.json", "lists/words.json", "lists/ceec.json", "lists/ngsl.json", "lists/tsl.json"].map(f => [f, old(f)])); site.hook = f => +f.match(/^toeic\/(\d+)/)?.[1] > 20 ? 404 : null;
    // 舊版：評完 400 字，看到第 3 張單字卡，在單字庫把兩個新單字標成不會和會
    const find = async (p, w) => { await p.eval(`{ const i = document.querySelector("#bankFind"); i.value = ${JSON.stringify(w)}; i.dispatchEvent(new Event("input", {bubbles: true})); }`); await until(() => p.eval(`!!document.querySelector(${JSON.stringify(row(w))})`), "搜尋 " + w); };
    const p = await b.page(site.url, {width: 375, height: 812}), base = past(), v = JSON.parse(base["vocab.review"]); for (const w in v) v[w].due = iso(3); await seed(p, {...base, "vocab.review": JSON.stringify(v), "vocab.exam": `{"name":"多益","date":"${iso(40)}"}`, "vocab.score": '{"right":3,"total":5}', "vocab.toeic": JSON.stringify({pick: "toeic", stars: Object.fromEntries(all.slice(0, 400).map((w, i) => [w, {s: i % 5 + 1, at: 1}])), done: [], words: {}, cur: null})});
    await p.reload(); await ready(p); await view(p, "today"); await until(() => p.eval(`!!document.querySelector("#dayGo:not([disabled])")`), "可以開始"); for (let i = 0; i < 3; i++) await p.click("#dayGo"); await view(p, "words"); await until(() => p.eval(`!!document.querySelector(".wl")`), "單字庫"); await find(p, no); await p.click(row(no) + " .mk.no"); await find(p, yes); await p.click(row(yes) + " .mk.yes"); await sleep(500);
    const before = await store(p), cur = JSON.parse(before["vocab.toeic"]).cur, marks = JSON.parse(before["vocab.marks"]); assert.equal(cur.card, 2); assert.deepEqual([marks[no].k, marks[yes].k], [0, 1]);
    site.over = new Map(); site.hook = null; await p.reload(); await ready(p); await swapped(p, build().n, "換成新版"); await ready(p); assert.deepEqual(await store(p), before, "升級後 localStorage 完全沒變"); assert.equal(new Set((await cached(p)).map(u => u.match(/toeic\/(\d+)\.json/)?.[1]).filter(Boolean)).size, toeicFiles); await site.down(); await p.close();
    // 離線：標記還在，新單字有單字卡
    const q = await b.page(site.url, {width: 375, height: 812}); await until(async () => /第 3 張單字卡/.test(await q.text("#v-today")), "接著背"); await wideOk(q, "今日"); await view(q, "words"); await until(() => q.eval(`!!document.querySelector(".wl")`), "離線的單字庫");
    for (const [w, k] of [[no, "no"], [yes, "yes"]]) { await find(q, w); assert.equal(await q.eval(`document.querySelector(${JSON.stringify(row(w) + " .mk." + k)}).getAttribute("aria-pressed")`), "true", w); await wideOk(q, "單字庫 " + w); await q.click(`.wl-c[data-v="${w}"]`); await until(async () => /常見搭配詞/.test(await q.text("#bankCard")), "離線的單字卡"); await wideOk(q, "單字卡 " + w); await q.click("#bankBack"); } assert.deepEqual(await store(q), before);
    // 從第 401 個字接著評，正在背的那一輪不變；再用另一份評分背一輪新單字
    await view(q, "toeic"); await until(async () => (new RegExp(`400 / ${all.length} 個字`)).test(await q.text("#v-toeic")), "新單字還沒評"); assert.deepEqual(await q.eval(`[...document.querySelectorAll("[data-row]")].map(x => x.dataset.row)`), all.slice(400, 420)); for (const [i, w] of all.slice(400, 420).entries()) await q.click(`.stars button[data-v="${i % 3 + 1}|${w}"]`); await wideOk(q, "快篩");
    const t = await get(q, "toeic"); assert.equal(Object.keys(t.stars).length, 420); assert.deepEqual(t.cur, cur); const mid = await store(q); for (const k in before) if (k !== "vocab.toeic") assert.equal(mid[k], before[k], k);
    await seed(q, {...before, "vocab.toeic": JSON.stringify({...t, cur: null, stars: {...t.stars, ...Object.fromEntries(all.slice(0, 400).map(w => [w, {s: 5, at: 2}]))}})}); await q.reload(); await view(q, "today"); await until(() => q.eval(`!!document.querySelector("#dayGo:not([disabled])")`), "可以開始"); await doRound(q, "toeic"); await wideOk(q, "結果頁"); assert.deepEqual(Object.keys((await get(q, "toeic")).words).sort(), all.slice(400, 420).sort());
    const now = await store(q); for (const k of ["vocab.marks", "vocab.book", "vocab.score", "vocab.exam", "vocab.voice", "vocab.daily"]) assert.equal(now[k], before[k], k); const r = await get(q, "review"); for (const w in v) assert.deepEqual(r[w], v[w], "原本的複習不變"); await q.reload(); assert.deepEqual(await store(q), now); await site.up(); await q.reload(); await ready(q); assert.deepEqual(errors(q), []);
  },
  "升級：多益 600 字、模擬題版（dbd4eb7）做到一半、背到一半時升級，資料完全不變；離線接著做模擬題、評新單字、看單字卡、背一輪，320～375 px 沒有跑版": async (site, b) => {
    const cwd = new URL("../", import.meta.url), old = f => execFileSync("git", ["show", "dbd4eb7:" + f], {cwd, maxBuffer: 1e8}), all = toeicWords().map(e => e.w), had = all.slice(0, 600), [no, yes] = [all[600], all.at(-1)], row = w => `.wl[data-w="${w}"]`, end = {n: 1, best: 9, good: true, bad: false, on: iso(-1)};
    site.over = new Map(["index.html", "sw.js", "dict/near.json", "lists/words.json", "lists/ceec.json", "lists/ngsl.json", "lists/tsl.json"].map(f => [f, old(f)])); site.hook = f => +f.match(/^toeic\/(\d+)/)?.[1] > 30 ? 404 : null;
    // 舊版：600 字都評過，模擬題第 1 回交卷、第 2 回做到第 4 題，單字庫標記兩個還沒有單字卡的字，新的一輪看到第 3 張單字卡
    const find = async (p, w) => { await p.eval(`{ const i = document.querySelector("#bankFind"); i.value = ${JSON.stringify(w)}; i.dispatchEvent(new Event("input", {bubbles: true})); }`); await until(() => p.eval(`!!document.querySelector(${JSON.stringify(row(w))})`), "搜尋 " + w); }, mocks = async p => { await view(p, "quiz"); await p.click("[data-act=mode][data-v=mock]"); await until(() => p.eval(`!!document.querySelector("[data-act=mockOpen][data-v=t0]")`), "模擬題"); };
    const p = await b.page(site.url, {width: 375, height: 812}), base = past(), v = JSON.parse(base["vocab.review"]); for (const w in v) v[w].due = iso(3); await seed(p, {...base, "vocab.review": JSON.stringify(v), "vocab.exam": `{"name":"多益","date":"${iso(40)}"}`, "vocab.score": '{"right":3,"total":5}', "vocab.game": '{"blitz":{"best":70,"combo":5},"fight":{"win":1,"combo":3,"boss":{}}}', "vocab.story": JSON.stringify({cur: {}, done: {1: end}, mine: [], level: "easy"}), "vocab.toeic": JSON.stringify({pick: "toeic", stars: Object.fromEntries(had.map((w, i) => [w, {s: i % 5 + 1, at: 1}])), done: [], words: {}, cur: null})});
    await p.reload(); await ready(p); await mocks(p); await p.click("[data-act=mockOpen][data-v=f1]"); for (let i = 0; i < 46 && !/還有 \d+ 題沒有作答/.test(await p.text("#v-quiz")); i++) await p.click("#mockNext"); await p.click("[data-act=mockEnd]"); await until(async () => /答對 0 題，共 46 題/.test(await p.text("#v-quiz")), "第 1 回的成績"); await p.click("[data-act=mockHome]");
    await p.click("[data-act=mockOpen][data-v=f2]"); for (let i = 1; i <= 3; i++) { await p.click(`[data-act=mockPick][data-v="2.${i}:0"]`); await p.click("#mockNext"); } await view(p, "words"); await until(() => p.eval(`!!document.querySelector(".wl")`), "單字庫"); await find(p, no); await p.click(row(no) + " .mk.no"); await find(p, yes); await p.click(row(yes) + " .mk.yes");
    await view(p, "today"); await until(() => p.eval(`!!document.querySelector("#dayGo:not([disabled])")`), "可以開始"); for (let i = 0; i < 3; i++) await p.click("#dayGo"); const before = await store(p), cur = JSON.parse(before["vocab.toeic"]).cur, mock = JSON.parse(before["vocab.mock"]), marks = JSON.parse(before["vocab.marks"]); assert.equal(cur.card, 2); assert.equal(Object.keys(mock.cur.f2.picks).length, 3); assert.deepEqual([marks[no].k, marks[yes].k], [0, 1]);
    // 升級：全部不變，每個檔案都存好
    site.over = new Map(); site.hook = null; await p.reload(); await ready(p); await swapped(p, build().n, "換成新版"); await ready(p); assert.deepEqual(await store(p), before, "升級後 localStorage 完全沒變"); assert.equal(new Set((await cached(p)).map(u => u.match(/toeic\/(\d+)\.json/)?.[1]).filter(Boolean)).size, toeicFiles); await site.down(); await p.close();
    // 離線：接著背、標記和單字卡、模擬題紀錄和做到一半的
    const q = await b.page(site.url, {width: 375, height: 812}), wide = async what => { for (const w of [320, 375]) { await q.size(w, 812); await wideOk(q, `${w} px ${what}`); } }; await until(async () => /第 3 張單字卡/.test(await q.text("#v-today")), "接著背"); await wide("今日"); await view(q, "words"); await until(() => q.eval(`!!document.querySelector(".wl")`), "離線的單字庫");
    for (const [w, k] of [[no, "no"], [yes, "yes"]]) { await find(q, w); assert.equal(await q.eval(`document.querySelector(${JSON.stringify(row(w) + " .mk." + k)}).getAttribute("aria-pressed")`), "true", w); await q.click(`.wl-c[data-v="${w}"]`); await until(async () => /常見搭配詞/.test(await q.text("#bankCard")), "離線的單字卡 " + w); await wide("單字卡 " + w); await q.click("#bankBack"); }
    await mocks(q); assert.match(await q.text("#v-quiz"), /做過 1 次，最多答對 0 題/); assert.match(await q.text("#v-quiz"), /已答 3 題/); assert.deepEqual(await store(q), before, "看過之後也沒變"); await q.click("[data-act=mockOpen][data-v=f2]"); assert.match(await q.text("#v-quiz"), /4 \/ 46/); await q.click(`[data-act=mockPick][data-v="2.4:1"]`); assert.deepEqual((await get(q, "mock")).cur.f2.picks, {...mock.cur.f2.picks, "2.4": 1}); assert.deepEqual((await get(q, "mock")).done, mock.done);
    // 從第 601 個字接著評，再背一輪新單字
    await view(q, "toeic"); await until(async () => (new RegExp(`600 / ${all.length} 個字`)).test(await q.text("#v-toeic")), "新單字還沒評"); assert.deepEqual(await q.eval(`[...document.querySelectorAll("[data-row]")].map(x => x.dataset.row)`), all.slice(600, 620)); for (const [i, w] of all.slice(600, 620).entries()) await q.click(`.stars button[data-v="${i % 3 + 1}|${w}"]`); await wide("快篩"); const t = await get(q, "toeic"); assert.deepEqual(t.cur, cur); for (const w of had) assert.deepEqual(t.stars[w], JSON.parse(before["vocab.toeic"]).stars[w]);
    const mid = await store(q); for (const k in before) if (!["vocab.toeic", "vocab.mock"].includes(k)) assert.equal(mid[k], before[k], k);
    await seed(q, {...mid, "vocab.toeic": JSON.stringify({...t, cur: null, stars: {...t.stars, ...Object.fromEntries(had.map(w => [w, {s: 5, at: 2}]))}})}); await q.reload(); await view(q, "today"); await until(() => q.eval(`!!document.querySelector("#dayGo:not([disabled])")`), "可以開始"); await doRound(q, "toeic"); await wide("結果頁"); assert.deepEqual(Object.keys((await get(q, "toeic")).words).sort(), all.slice(600, 620).sort());
    const now = await store(q); for (const k of ["vocab.marks", "vocab.book", "vocab.score", "vocab.exam", "vocab.voice", "vocab.daily", "vocab.story", "vocab.game", "vocab.mock"]) assert.equal(now[k], mid[k], k); const r = await get(q, "review"); for (const w in v) assert.deepEqual(r[w], v[w], "原本的複習不變"); await q.reload(); assert.deepEqual(await store(q), now); await site.up(); await q.reload(); await ready(q); assert.deepEqual(errors(q), []);
  },
  "升級：單字庫之前（165b9d2）背到一半時升級，資料完全不變；離線用單字庫、標記、單字卡、匯出匯入，320～375 px 沒有跑版": async (site, b) => {
    const cwd = new URL("../", import.meta.url), old = f => execFileSync("git", ["show", "165b9d2:" + f], {cwd, maxBuffer: 1e8}), all = toeicWords().map(e => e.w), end = {n: 1, best: 9, good: true, bad: false, on: iso(-1)}; site.over = new Map(["index.html", "sw.js", "dict/near.json"].map(f => [f, old(f)])); site.hook = f => f.startsWith("lists/") ? 404 : null;
    const p = await b.page(site.url, {width: 375, height: 812}); await seed(p, {...past(), "vocab.exam": `{"name":"多益","date":"${iso(40)}"}`, "vocab.days": JSON.stringify([iso(-1)]), "vocab.miss": JSON.stringify({briefcase: {n: 2, on: iso(-1), ok: []}}), "vocab.score": '{"right":3,"total":5}', "vocab.game": '{"blitz":{"best":70,"combo":5},"fight":{"win":1,"combo":3,"boss":{}}}', "vocab.story": JSON.stringify({cur: {4: {at: 1, picks: [], level: "spell"}}, done: {1: end}, mine: [], bank: {1: end}, spell: {2: end}, listen: {3: end}, level: "easy"}), "vocab.toeic": JSON.stringify({pick: "ngsl", stars: Object.fromEntries(all.slice(0, 300).map((w, i) => [w, {s: i % 5 + 1, at: 1}])), done: [], words: {}, cur: null})});
    await p.reload(); await ready(p); const before = await store(p); site.over = new Map(); site.hook = null; await p.reload(); await ready(p); await swapped(p, build().n, "換成新版"); await ready(p); assert.deepEqual(await store(p), before, "升級後 localStorage 完全沒變"); await site.down(); await p.close();
    const q = await b.page(site.url, {width: 375, height: 812}); await until(async () => /建議先做多益單字快篩，再背多益/.test(await q.text("#exam")), "先建議快篩"); await q.click("a[href='#words']"); await until(() => q.eval(`!!document.querySelector(".wl")`), "離線的單字庫"); for (const w of [320, 360, 375]) { await q.size(w, 812); await sleep(100); await wideOk(q, w + " px 單字庫"); assert.ok(await q.eval(`(n => n.scrollWidth <= n.clientWidth && [...n.children].every(a => a.offsetHeight < 50 && a.getClientRects().length === 1))(document.querySelector("nav"))`), w + " px 導覽列"); }
    const row = w => `.wl[data-w="${w}"]`; await q.click(row("ability") + " .mk.no"); await q.click(row("able") + " .mk.yes"); assert.equal(await q.eval(`document.activeElement.className`), "mk yes", "焦點留在按過的按鈕"); assert.match(await q.text("#bankSum"), /會 1，不會 1，/); assert.equal((await get(q, "book")).ability.status, "new"); await wideOk(q, "標記後");
    await q.eval("scrollTo(0, 1500)"); await sleep(200); const y = await q.eval("scrollY"), w = await q.eval(`[...document.querySelectorAll(".wl-c")].find(b => b.getBoundingClientRect().top > 0).dataset.v`); await q.click(`.wl-c[data-v="${w}"]`); await until(async () => /常見搭配詞/.test(await q.text("#bankCard")), "離線的單字卡"); await wideOk(q, "單字卡"); await q.click("#bankBack"); assert.ok(Math.abs(await q.eval("scrollY") - y) < 5, "回到原來的位置");
    for (const v of ["en", "zh", "both"]) { await q.click(`[data-act=bankShow][data-v=${v}]`); await wideOk(q, "顯示 " + v); if (v !== "both") { await q.click(row("able") + " .wl-t"); assert.match(await q.text(row("able")), /able[\s\S]*能夠/); } } await q.click("[data-act=bankDraw][data-v='20']"); assert.equal(await q.eval(`document.querySelectorAll(".wl").length`), 20); await wideOk(q, "隨機抽字");
    await q.eval(`{ const i = document.querySelector("#bankFind"); i.focus(); i.value = "放棄"; i.dispatchEvent(new Event("input", {bubbles: true})); }`); assert.match(await q.text("#bankList"), /abandon/); assert.equal(await q.eval("document.activeElement.id"), "bankFind"); await wideOk(q, "搜尋");
    const now = await store(q); for (const k of Object.keys(before).filter(k => k !== "vocab.book")) assert.equal(now[k], before[k], k); assert.deepEqual(JSON.parse(now["vocab.book"]).allocate, JSON.parse(before["vocab.book"]).allocate);
    await q.eval(`{ window.made = null; const f = URL.createObjectURL; URL.createObjectURL = x => { window.made = x; return f.call(URL, x); }; HTMLAnchorElement.prototype.click = () => {}; }`); await view(q, "backup"); await q.click("[data-act=backupExport]"); const text = await until(() => q.eval("window.made?.text()"), "備份檔"); assert.deepEqual(JSON.parse(text).data.marks, await get(q, "marks"));
    await q.eval("localStorage.clear()"); await q.reload(); await view(q, "backup"); await q.eval(`{ const i = document.querySelector("input[type=file]"), d = new DataTransfer(); d.items.add(new File([${JSON.stringify(text)}], "b.json")); i.files = d.files; i.dispatchEvent(new Event("change", {bubbles: true})); }`); await until(async () => /單字庫標記/.test(await q.text("#v-backup")), "匯入摘要"); await wideOk(q, "匯入摘要"); await q.click("[data-act=backupApply]"); assert.deepEqual(await get(q, "marks"), JSON.parse(text).data.marks); assert.deepEqual(await get(q, "book"), JSON.parse(text).data.book); await view(q, "words"); await until(() => q.eval(`document.querySelector('.wl[data-w="able"] .mk.yes')?.getAttribute("aria-pressed") === "true"`), "匯入的標記");
    assert.deepEqual(errors(q), []); await q.close(); await site.up();
  },
  "單字庫：全部字表 6,685 個字的清單捲動順暢，只畫附近的字，不留空白": async (site, b) => {
    const p = await b.page(site.url + "#words", {width: 375, height: 812}); await until(() => p.eval(`!!document.querySelector(".wl")`), "清單"); await p.click("[data-act=bankAbc][data-v='']"); for (const k of ["2", "3", "4", "5", "6", "ngsl", "tsl"]) await p.click(`[data-act=bankOn][data-v="${k}"]`); assert.match(await p.text("#bankSum"), /6685 個字/);
    const run = step => p.eval(`(async () => { const f = []; let blank = 0, rows = 0; scrollTo(0, 2000); await new Promise(r => setTimeout(r, 500)); let t = performance.now(); for (let i = 0; i < 200; i++) { scrollBy(0, ${step}); await new Promise(requestAnimationFrame); const x = performance.now(); f.push(x - t); t = x; if (document.elementFromPoint(150, 400)?.matches("[data-lot]")) blank++; rows = Math.max(rows, document.querySelectorAll(".wl").length); } f.sort((a, b) => a - b); return {mid: f[100], p95: f[190], blank, rows, y: scrollY}; })()`);
    for (const step of [150, 600]) { const r = await run(step); assert.ok(r.rows <= 200, "同時只畫 " + r.rows + " 列"); assert.equal(r.blank, 0, "捲動時沒有空白"); assert.ok(r.mid <= 34 && r.p95 <= 100, `每一格 ${r.mid}，95% 在 ${r.p95} 毫秒內`); assert.ok(r.y > step * 150); }
    await p.eval("scrollTo(0, document.documentElement.scrollHeight)"); await until(() => p.eval(`(() => { scrollTo(0, document.documentElement.scrollHeight); return [...document.querySelectorAll(".wl")].at(-1)?.dataset.w[0] === "z"; })()`), "捲到最後"); await wideOk(p, "最後"); assert.deepEqual(errors(p), []);
  },
  "離線：查有存和沒存的字典都不會卡住，外部結果和沒查過的字典不存": async (site, b) => {
    const p = await b.page(site.url + "#lookup"); const look = async (q, w) => { await q.eval(`location.hash = "lookup"; document.querySelector("#q").value = ${JSON.stringify(w)}; document.querySelector("#searchForm").requestSubmit()`); };
    await look(p, "zebra"); await until(async () => /斑馬/.test(await p.text("#v-lookup")), "zebra"); await ready(p);
    await look(p, "quilt"); await until(async () => /被|棉/.test(await p.text("#v-lookup")), "quilt");
    await until(async () => (await cached(p)).filter(u => /dict\/[a-z]\.json/.test(u)).length === 2, "兩個字母存好"); await until(async () => /q、z 開頭/.test(await status(p)), "列出存好的字母"); // z 是準備好之前查的，也要補存
    await site.down(); await p.close(); const q = await b.page(site.url);
    await look(q, "zeal"); await until(async () => /熱[心情忱]/.test(await q.text("#v-lookup")), "有存的字典", 3000);
    await look(q, "xylophone"); await until(async () => /查這個字需要網路/.test(await q.text("#v-lookup")), "沒存的字典有說明", 3000);
    await look(q, "zzzqq"); await until(async () => /內建字典沒有收錄/.test(await q.text("#v-lookup")), "查無此字", 5000);
    await view(q, "compare"); await q.eval(`{ const i = document.querySelector("#cmp0"); i.value = "xenon"; i.dispatchEvent(new Event("change", {bubbles: true})); }`); await until(async () => /需要網路/.test(await q.text("#toast")), "比較頁有說明", 3000);
    assert.match(await status(q), /q、z 開頭/);
    const urls = await cached(q); assert.ok(urls.every(u => u.startsWith(site.url)), "只存自己的檔案"); assert.equal(urls.filter(u => /dict\/[a-z]\.json/.test(u)).length, 2);
    // 有連線但完全沒有回應：首頁 3 秒內用存好的，查字典約 10 秒後說明
    site.hook = () => "hang"; await site.up(); const t = Date.now(); await q.go(site.url + "?a"); const ms = Date.now() - t; assert.ok(ms > 2500 && ms < 5000, "首頁等了 " + ms);
    await look(q, "xylophone"); await until(async () => /查這個字需要網路/.test(await q.text("#v-lookup")), "沒有回應時有說明", 13000);
  },
  "更新：按下更新後首頁和單字檔都是新的，學習資料不變": async (site, b) => {
    const p = await b.page(site.url); await seed(p, past()); await p.reload(); await ready(p); const n = await versionOf(p), before = await store(p);
    await view(p, "today"); await p.click("[data-act=reviewStart]"); const loads = p.loads; // 複習到一半時發布新版
    release(site); await p.eval(`window.dispatchEvent(new Event("online"))`);
    await until(() => p.eval("navigator.serviceWorker.getRegistration().then(r => !!r.waiting)"), "新版下載完"); await sleep(500);
    assert.equal(await bar(p), false, "作答中不顯示"); assert.equal(p.loads, loads, "不能自動重新整理");
    await p.click("[data-act=dayPause]"); assert.match(await until(() => bar(p), "更新提示"), /有新版本/); assert.equal(await p.text("h1"), "單字頁");
    assert.ok(!(await p.text("#v-today")).includes("新版的中文"), "按更新前還是舊的單字");
    // 按下更新時舊版剛好在忙，也要馬上換成新版
    await p.eval(`navigator.serviceWorker.getRegistration().then(r => { const a = r.active; for (let i = 0; i < 20; i++) setTimeout(() => a.postMessage({type: "info"}, [new MessageChannel().port2]), i * 20); })`);
    const t = Date.now(); await p.click("[data-act=update]"); await until(() => p.loads > loads, "重新整理"); assert.ok(Date.now() - t < 4500, "換手花了 " + (Date.now() - t)); await until(async () => /新版的中文/.test(await p.text("#v-today")) || (await p.text("h1")) === "單字頁新版", "新首頁");
    await sleep(500); assert.equal(await p.text("h1"), "單字頁新版"); assert.equal(await p.loads, loads + 1, "只重新整理一次"); assert.equal(await bar(p), false); assert.equal(await versionOf(p), n + 1);
    assert.deepEqual(await store(p), before, "localStorage 完全沒變"); await ready(p);
    const zh = `(async () => (await (await fetch([...await (await caches.open("vocab-page-files")).keys()].map(q => q.url).filter(u => u.includes("rounds/001")).at(-1))).json()).words[0].zh)()`; assert.equal(await p.eval(zh), "新版的中文");
    // 關掉網路後也都是新版
    await site.down(); await p.reload(); assert.equal(await p.text("h1"), "單字頁新版"); await seed(p, {}); await view(p, "today"); await p.reload(); await until(async () => /新版的中文/.test(await p.text("#v-today")), "離線的新單字");
  },
  "更新：快答和打怪進行中不顯示也不重新整理，另一個分頁更新時也一樣": async (site, b) => {
    const p = await b.page(site.url); await seed(p, past()); await p.reload(); await ready(p); const q = await b.page(site.url);
    await view(p, "quiz"); await p.click("[data-act=mode][data-v=blitz]"); await p.click("[data-act=blitzStart]"); await until(() => p.text("#blitzWord"), "快答"); const loads = p.loads;
    release(site); await q.eval(`window.dispatchEvent(new Event("online"))`); await until(() => bar(q), "另一個分頁看到新版");
    await sleep(300); assert.equal(await bar(p), false); await view(p, "lookup"); assert.equal(await bar(p), false, "切到其他頁面，快答還在計時"); await view(p, "quiz");
    await q.click("[data-act=update]"); await until(async () => (await q.text("h1")) === "單字頁新版", "另一個分頁更新"); await sleep(500);
    assert.equal(p.loads, loads); assert.ok(await p.text("#blitzWord"), "快答還在進行"); assert.equal(await bar(p), false);
    await p.eval("{ const now = Date.now; Date.now = () => now() + 61000; }"); await until(() => bar(p), "時間到才顯示");
    await p.click("[data-act=mode][data-v=battle]"); await p.click("[data-act=fightStart]"); await until(() => p.eval(`!!document.querySelector("#v-quiz [data-act=setPick], #spellForm")`), "打怪"); assert.equal(await bar(p), false, "打怪中不顯示");
    await view(p, "lookup"); assert.match(await bar(p), /打怪會結束/); await p.click("[data-act=update]"); await until(async () => (await p.text("h1")) === "單字頁新版", "按了才更新");
  },
  "更新：首頁和單字檔不會混用不同版本": async (site, b) => {
    // 舊首頁開著、還沒存好時網站換了新版：拿不到舊的單字檔就說明，不能顯示新版內容
    site.hook = f => f === "rounds/090.json" ? 500 : null; // 讓離線準備無法完成
    const p = await b.page(site.url); await until(async () => /準備中/.test(await status(p)), "準備中"); assert.equal(await p.text("h1"), "單字頁");
    site.hook = null; await view(p, "backup"); await p.go("about:blank");
    // 舊的 Service Worker 已經裝好，重新開啟時首頁直接是新版，單字也要是新版
    const q = await b.page(site.url); await ready(q); release(site); site.hook = f => f === "rounds/050.json" ? 500 : null; // 新版下載不完
    await q.go(site.url + "?x"); assert.equal(await q.text("h1"), "單字頁新版"); await until(async () => /新版的中文/.test(await q.text("#v-today")), "新首頁配新單字");
    await sleep(1500); await site.down(); await q.go(site.url + "?y"); assert.equal(await q.text("h1"), "單字頁", "新版沒下載完，離線時整套用舊版");
    await until(async () => /困難|difficulty/.test(await q.text("#v-today")), "舊單字"); assert.ok(!(await q.text("#v-today")).includes("新版的中文")); await ready(q);
    // 直接驗證：拿舊指紋要已經換掉的檔案，會失敗而不是給新內容
    site.hook = null; await site.up(); const old = build(); assert.ok(old.ok);
    assert.equal(await q.eval(`fetch("rounds/001.json?v=0000000000000000").then(r => r.ok, () => "失敗")`), "失敗");
  },
  "下載：到一半斷線不能顯示可以離線使用，恢復後補完": async (site, b) => {
    let n = 0; site.hook = f => f.startsWith("rounds/") && ++n > 40 ? "drop" : null; // 下載 40 個單字檔後斷線
    const p = await b.page(site.url); await until(async () => /還沒有下載完/.test(await status(p)), "沒有下載完的說明", 30000);
    assert.doesNotMatch(await status(p), /可以離線使用/); assert.equal(await p.eval("navigator.serviceWorker.getRegistration().then(r => !!r?.active)"), false); const kept = (await cached(p)).length; assert.ok(kept >= 30, "保留已下載的 " + kept);
    site.hook = null; site.log.length = 0; await p.eval(`window.dispatchEvent(new Event("online"))`); await ready(p);
    assert.ok(site.log.filter(f => f.startsWith("rounds/")).length <= 91 - 30, "只補還沒下載的"); await site.down(); await view(p, "today"); await p.reload(); await until(async () => /今天背這 20 個字/.test(await p.text("#v-today")), "離線的今日頁");
    // 瀏覽器清掉一部分檔案：不能說可以離線使用，連上網路後補回來
    await site.up(); await p.eval(`caches.open("vocab-page-files").then(async c => { for (const q of await c.keys()) if (/rounds\\/00/.test(q.url)) await c.delete(q); })`); site.hook = f => f.startsWith("rounds/") ? "drop" : null;
    // 單字檔在瀏覽器的快取裡還有一份（10 分鐘），不一起清掉的話，沒有網路也會馬上補回來，看不到「準備中」
    await p.cmd("Network.clearBrowserCache"); site.log.length = 0; await p.reload(); const short = async () => { const t = await status(p), [, have, total] = t.match(/已經存好 (\d+) \/ (\d+)/) ?? []; assert.doesNotMatch(t, /可以離線使用/); return /準備中/.test(t) && +have < +total; };
    await until(async () => await short() && site.log.some(f => f.startsWith("rounds/00")), "少了檔案"); for (let i = 0; i < 10; i++) { await sleep(200); assert.ok(await short(), "斷線時一直是準備中"); } site.hook = null; await p.eval(`window.dispatchEvent(new Event("online"))`); await until(async () => { await p.eval(`window.dispatchEvent(new Event("online"))`); return /可以離線使用/.test(await status(p)); }, "補回來");
  },
  "不支援：沒有 Service Worker 或註冊失敗，網站照常使用": async (site, b) => {
    const none = await b.page(); await none.cmd("Page.addScriptToEvaluateOnNewDocument", {source: "delete Navigator.prototype.serviceWorker"}); await none.go(site.url);
    assert.match(await none.text("#v-today"), /今天背這 20 個字/); assert.match(await status(none), /不支援離線使用/); assert.deepEqual(errors(none), []);
    const deny = await b.page(); await deny.cmd("Page.addScriptToEvaluateOnNewDocument", {source: `ServiceWorkerContainer.prototype.register = () => Promise.reject(new DOMException("x", "SecurityError"))`}); await deny.go(site.url);
    await until(async () => /不支援離線使用/.test(await status(deny)), "拒絕註冊"); await view(deny, "today"); await doRound(deny, 1); assert.equal((await get(deny, "daily")).done.length, 1); assert.deepEqual(errors(deny), []);
    site.hook = f => f === "sw.js" ? 404 : null; await seed(deny, {}); const gone = await b.page(site.url); await until(async () => /還沒有下載完/.test(await status(gone)), "sw.js 不見"); await view(gone, "today"); assert.match(await gone.text("#v-today"), /今天背這 20 個字/);
    // 字型網站一直不回應：畫面照常，離線準備也要能完成
    site.hook = null; const slow = await b.page(); await slow.cmd("Fetch.enable", {patterns: [{urlPattern: "*fonts.googleapis*"}]}); await slow.cmd("Page.navigate", {url: site.url}); await until(async () => /今天背這 20 個字/.test(await slow.text("#v-today")), "字型不回應時的畫面", 4000); await ready(slow);
  },
  "更新：上一個新版還沒套用又發布新版，離線仍打得開": async (site, b) => {
    const p = await b.page(site.url); await ready(p); release(site); await p.eval(`window.dispatchEvent(new Event("online"))`); await until(() => bar(p), "第一個新版");
    const more = Array.from({length: 40}, (_, i) => `rounds/${String(i + 10).padStart(3, "0")}.json`).map(f => [f, Buffer.concat([raw(f), Buffer.from(" ")])]);
    release(site, {title: "單字頁第三版", extra: [["sw.js", site.over.get("sw.js")], ...more]}); site.hook = f => f.startsWith("rounds/") ? 300 : null; site.log.length = 0; // 慢慢下載
    await p.eval(`window.dispatchEvent(new Event("online"))`); await until(() => site.log.filter(f => f.startsWith("rounds/")).length > 18, "第三版下載到一半"); await p.click("[data-act=update]"); // 這時才套用第二版
    await until(async () => (await p.text("h1")) === "單字頁第三版", "首頁換成第三版"); site.hook = null; await until(() => p.eval("navigator.serviceWorker.getRegistration().then(r => !r.installing)"), "第三版下載完"); await ready(p);
    await site.down(); await p.cmd("Network.clearBrowserCache"); await p.close(); await sleep(500); const q = await b.page(site.url); await seen(q, "h1", /新版|第三版/); await ready(q); await view(q, "today"); await seen(q, "#v-today", /今天背這 20 個字/);
  },
  "更新：網站一時又給舊首頁，不會退回舊版，也不會一直要求更新": async (site, b) => {
    const p = await b.page(site.url); await seed(p, past()); await p.reload(); await ready(p); const before = await store(p), n = await versionOf(p); release(site); await p.reload(); await swapped(p, n + 1, "換成新版");
    const now = site.over; site.over = new Map([...now, ["index.html", raw("index.html")]]); await p.reload(); await sleep(1500); // 首頁是舊的，sw.js 是新的
    assert.equal(await p.text("h1"), "單字頁新版"); assert.equal(await bar(p), false); assert.deepEqual(await store(p), before);
    site.over = now; release(site, {title: "單字頁第三版", extra: [["sw.js", now.get("sw.js")]]}); await p.reload(); assert.equal(await p.text("h1"), "單字頁第三版", "之後照常更新");
    // 沒有照 README 做、直接退回版本號比較小的檔案：關掉所有分頁再開，也要換得過去，不能卡住
    await swapped(p, n + 2, "第三版"); site.over = new Map(); await p.reload(); await until(() => p.eval("navigator.serviceWorker.getRegistration().then(r => !!r.waiting)"), "舊檔案下載完"); await p.close(); await sleep(500);
    const q = await b.page(site.url); await until(async () => { if ((await q.text("h1")) === "單字頁") return true; await q.reload(); }, "換回舊檔案"); assert.deepEqual(await store(q), before);
  },
  "損壞：存好的檔案讀不出來時，有網路就能開啟，會自己補回來，資料不變": async site => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vocab-test-")); let b = await browser({dir});
    try {
      let p = await b.page(site.url); await seed(p, past()); await p.reload(); await ready(p); const before = await store(p); await b.close();
      const at = path.join(dir, "Default/Service Worker/CacheStorage"), hit = fs.readdirSync(at, {recursive: true}).filter(f => path.basename(f) === "index"); assert.ok(hit.length, "找不到要弄壞的檔案"); for (const f of hit) fs.writeFileSync(path.join(at, f), "x".repeat(50)); // 模擬斷電或磁碟錯誤
      b = await browser({dir}); p = await b.page(site.url); assert.equal(await p.text("h1"), "單字頁"); await seen(p, "#v-today", /今日待複習 20 字/); await until(async () => { await p.eval(`window.dispatchEvent(new Event("online"))`); await sleep(500); return /可以離線使用/.test(await status(p)); }, "補回來"); assert.deepEqual(await store(p), before);
      await site.down(); await p.cmd("Network.clearBrowserCache"); await p.reload(); assert.equal(await p.text("h1"), "單字頁"); await ready(p); assert.deepEqual(await store(p), before);
    } finally { await b.close().catch(() => {}); fs.rmSync(dir, {recursive: true, force: true, maxRetries: 20, retryDelay: 200}); }
  },
  "升級：從沒有 Service Worker 的舊版（fce07da）升級，進度都在，之後可以離線使用": async (site, b) => {
    const old = f => execFileSync("git", ["show", "fce07da:" + f], {cwd: new URL("../", import.meta.url), maxBuffer: 1e8}), had = new Set(String(execFileSync("git", ["ls-tree", "-r", "--name-only", "fce07da"], {cwd: new URL("../", import.meta.url)})).split("\n"));
    site.over = new Map([["index.html", old("index.html")], ["rounds/001.json", old("rounds/001.json")], ["rounds/002.json", old("rounds/002.json")]]); site.hook = f => had.has(f) ? null : 404; // 舊版沒有 sw.js、manifest 和 vendor/
    const p = await b.page(site.url); await seed(p, past()); await p.reload(); assert.equal(await p.text("#offline"), "", "舊版沒有離線功能"); await seen(p, "#v-today", /今日待複習 20 字/);
    await p.click("[data-act=reviewStart]"); const s = await until(() => p.text("#v-today p.font-en"), "舊版的複習題目"), e = roundOf(1).find(e => plain(e.quiz2.s) === plain(s)); await p.click(`[data-act=dayPick][data-v="${e.quiz2.s.match(/\[(.+?)\]/)[1]}"]`); // 複習到一半
    const before = await store(p); assert.equal(JSON.parse(before["vocab.review"])[e.w].s, 1);
    site.over = new Map(); site.hook = null; await p.reload(); // 首頁和單字檔都還在瀏覽器的 10 分鐘快取裡
    await ready(p); assert.deepEqual(await store(p), before, "升級後 localStorage 完全沒變"); await view(p, "today"); assert.match(await p.text("#v-today"), /今日待複習 19 字/);
    await site.down(); await p.close(); const q = await b.page(site.url); await seen(q, "#v-today", /今日待複習 19 字/); assert.deepEqual(await store(q), before); await ready(q);
  },
  "停用：off 之後移除 Service Worker 和存好的檔案，學習資料和別的網站不受影響，on 之後恢復": async (site, b) => {
    const p = await b.page(site.url); await seed(p, past()); await p.reload(); await ready(p); const before = await store(p);
    await p.eval(`caches.open("other-site").then(c => c.put("/other/x", new Response("x")))`);
    const off = build(new Map(), "off"); site.over = new Map([["index.html", Buffer.from(off["index.html"])], ["sw.js", Buffer.from(off["sw.js"])]]);
    await p.go(site.url + "?off"); await until(async () => /目前暫停/.test(await status(p)), "暫停");
    await until(() => p.eval(`(async () => !(await navigator.serviceWorker.getRegistration()) && (await caches.keys()).join() === "other-site")()`), "移除乾淨");
    assert.deepEqual(await store(p), before); await p.reload(); assert.equal(await p.eval("!!navigator.serviceWorker.controller"), false); await view(p, "today"); await seen(p, "#v-today", /今日待複習/);
    site.over = new Map(); await p.go(site.url + "?on"); await ready(p); assert.deepEqual(await store(p), before);
    // 首頁還是舊的（例如首頁壞掉），只有 sw.js 換成停用版，也要能自己移除
    site.over = new Map([["sw.js", Buffer.from(off["sw.js"])]]); await p.eval("navigator.serviceWorker.getRegistration().then(r => r.update())"); await until(() => p.eval(`caches.keys().then(k => !k.includes("vocab-page-files"))`), "只換 sw.js 也會移除", 45000); // 舊版剛好在忙時，瀏覽器會等約 30 秒才換手
  },
  "桌面版：manifest、圖示和範圍都在 /vocab-page/，正常連線時 Console 沒有錯誤": async (site, b) => {
    for (const [width, height] of [[375, 812], [1280, 800]]) {
      const p = await b.page(site.url, {width, height}); await ready(p);
      const m = await p.cmd("Page.getAppManifest"), j = JSON.parse(m.data); assert.equal(m.url, site.url + "manifest.webmanifest"); assert.deepEqual(m.errors, []); assert.deepEqual((await p.cmd("Page.getInstallabilityErrors")).installabilityErrors, []);
      assert.equal(new URL(j.start_url, m.url).href, site.url); assert.equal(new URL(j.scope, m.url).href, site.url); assert.equal(await p.eval("navigator.serviceWorker.getRegistration().then(r => r.scope)"), site.url);
      for (const v of ["today", "toeic", "lookup", "wordbook", "quiz", "compare", "backup"]) { await view(p, v); await sleep(200); assert.equal(await p.eval("document.documentElement.scrollWidth - innerWidth"), 0, `${width} ${v} 左右捲動`); }
      assert.deepEqual(errors(p), []);
    }
    assert.ok(site.log.every(f => f !== "favicon.ico"));
  }
};
build(); // 先算好所有檔案的指紋：要好幾秒，測到一半才算會讓同時跑的其他項目都停住
const only = process.argv[2]; let bad = 0; const picked = Object.entries(tests).filter(([n]) => !only || n.includes(only));
const run = async list => { for (let x; x = list.shift();) {
  const [name, f] = x, t = Date.now(), site = await serve(); let b;
  try { b = await browser(); await f(site, b); console.log(`通過  ${name}（${Math.round((Date.now() - t) / 1000)} 秒）`); } catch (e) { bad++; console.log("失敗  " + name + "\n" + e.stack); }
  await b?.close(); await site.down().catch(() => {});
} };
// 每項用自己的伺服器和瀏覽器，五項同時跑。量時間的項目等其他都跑完再一項一項跑，量到的才是網頁自己的速度
const timed = ([n]) => /捲動順暢|查有存和沒存的字典都不會卡住|按下更新後首頁/.test(n), many = picked.filter(x => !timed(x));
await Promise.all(Array.from({length: 5}, () => run(many))); await run(picked.filter(timed));
process.exit(bad ? 1 : 0);
