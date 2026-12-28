// 產生 dict/near.json：意思相近、但中文解釋沒有相同字的單字，60 秒快答用來避開有爭議的選項。
// 新增一輪單字後執行：node tools/build_near.mjs（字典要先產生好）。寧可多列，多排除幾個選項不影響出題。
import fs from "node:fs";
import vm from "node:vm";
import {update} from "./build_sw.mjs";

const root = new URL("../", import.meta.url), read = p => fs.readFileSync(new URL(p, root), "utf8");
const dict = new Map("abcdefghijklmnopqrstuvwxyz".split("").flatMap(c => JSON.parse(read(`dict/${c}.json`)).map(r => [r[0], r])));
const words = new Map(vm.runInNewContext(read("index.html").match(/const WORDS = (\[[\s\S]*?\n\]);/)[1]).map(e => [e.w, e])); // 內建單字
const wordsIn = d => fs.readdirSync(new URL(d, root)).sort().flatMap(f => JSON.parse(read(d + f)).words);
for (const e of wordsIn("rounds/")) words.set(e.w, e);
const all = [...words.values(), ...wordsIn("toeic/")]; // eligible 等 4 個字內建單字也有，兩份中文都要比對

const han = zh => new Set(zh.replace(/（[^（）]*）/g, "").match(/\p{Script=Han}/gu)?.filter(c => !"的地得使".includes(c)));
const both = (a, b) => [...a].some(x => b.has(x));
const list = all.map(e => {
  const r = dict.get(e.w) ?? dict.get(e.w.normalize("NFD").replace(/\p{M}/gu, "")) ?? []; // 字典沒有 résumé，用 resume 的資料
  const senses = (r[3] ?? []).flatMap(z => z[1].split(/[；，,;、/\s]/)).map(s => s.replace(/[（(\[<【].*?[）)\]>】]/g, "").replace(/[的地得]$/, "").replace(/^使/, "").trim());
  return {w: e.w, han: han(e.zh), syn: new Set([...(r[7] ?? []), ...(e.syn ?? [])]), senses: new Set(senses.filter(s => /^\p{Script=Han}{2,}$/u.test(s)))};
});
const near = {}; let n = 0;
list.forEach((a, i) => list.slice(i + 1).forEach(b => {
  if (a.w === b.w || near[a.w]?.includes(b.w) || near[b.w]?.includes(a.w) || both(a.han, b.han)) return; // 中文有相同的字，網頁自己會排除
  // 互為相似詞、有共同的相似詞，或字典裡有相同的中文意思
  if (a.syn.has(b.w) || b.syn.has(a.w) || both(a.syn, b.syn) || both(a.senses, b.senses)) { (near[a.w] ??= []).push(b.w); n++; }
}));
fs.writeFileSync(new URL("dict/near.json", root), JSON.stringify(near) + "\n");
console.log(`${new Set(list.map(e => e.w)).size} 個字，${n} 組相近`);
update(); // 單字檔和 near.json 改過，版本號也要更新
