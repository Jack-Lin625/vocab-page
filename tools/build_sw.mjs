// 發布新版前執行：node tools/build_sw.mjs。更新 index.html 和 sw.js 裡的 SITE（版本號和每個檔案的指紋），使用者才會拿到新版。
// 改了 index.html、sw.js、rounds/、toeic/、stories/、lists/、mock/、read/、listen/、dict/、vendor/、icons/ 或 manifest.webmanifest 都要執行；沒有改動時不會更新版本號。
// 停用離線功能：node tools/build_sw.mjs off；重新啟用：node tools/build_sw.mjs on；只檢查：node tools/build_sw.mjs check
import fs from "node:fs";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import path from "node:path";

const root = new URL("../", import.meta.url), LINE = /^const SITE = (.*);$/m;
export const hash = (f, b) => createHash("sha256").update(f.endsWith(".png") ? b : Buffer.from(b.toString("latin1").replaceAll("\r", ""), "latin1")).digest("hex").slice(0, 16);
const siteOf = t => { const m = t.match(LINE); if (!m) throw Error("找不到 const SITE 那一行"); return JSON.parse(m[1]); };
const put = (t, site) => t.replace(LINE, () => `const SITE = ${JSON.stringify(site)};`);

const sizes = new Map(), sizeOf = f => sizes.get(f) ?? sizes.set(f, fs.readFileSync(new URL(f, root)).filter(x => x !== 13).length).get(f); // 不計 \r，Windows 和 GitHub Pages 上才會相同
const known = new Map(), sumOf = f => known.get(f) ?? known.set(f, hash(f, fs.readFileSync(new URL(f, root)))).get(f); // 字典共 37 MB，同一次執行只算一遍
/* 算出 index.html 和 sw.js 應有的內容。over 可以換掉部分檔案（測試用），mode 是 on 或 off，不指定就維持現狀 */
export function build(over = new Map(), mode) {
  const read = f => over.get(f) ?? fs.readFileSync(new URL(f, root)), dir = d => fs.readdirSync(new URL(d, root)).sort().map(f => d + f), sum = l => Object.fromEntries(l.map(f => [f, over.has(f) ? hash(f, over.get(f)) : sumOf(f)]));
  const page = read("index.html").toString(), sw = read("sw.js").toString(), old = siteOf(sw), off = mode ? mode === "off" : !!old.off, flag = off ? {off} : {};
  const rounds = sum([...dir("rounds/"), ...dir("toeic/"), ...dir("stories/"), ...dir("lists/"), ...dir("mock/"), ...dir("read/"), ...dir("listen/")]), near = sum(["dict/near.json"]), dict = sum(dir("dict/").filter(f => /\/[a-z]\.json$/.test(f)));
  const d = Object.fromEntries(Object.keys(dict).map(f => [f.slice(5, 6), over.has(f) ? over.get(f).filter(x => x !== 13).length : sizeOf(f)])); // 每個字母的大小，下載整本字典前先顯示
  const make = n => {
    const index = put(page, {n, ...flag, v: {...rounds, ...near, ...dict}, d});
    return {n, "index.html": index, "sw.js": put(sw, {n, ...flag, files: {"index.html": hash("index.html", Buffer.from(index)), ...sum(["manifest.webmanifest", ...dir("vendor/"), ...dir("icons/")]), ...rounds, ...near}, dict})};
  };
  const now = make(old.n), ok = now["index.html"] === page && now["sw.js"] === sw && old.n > 0;
  return ok ? {...now, ok} : {...make(old.n + 1), ok};
}
export function update(mode) {
  const r = build(new Map(), mode); if (!r.ok) for (const f of ["index.html", "sw.js"]) fs.writeFileSync(new URL(f, root), r[f]);
  console.log(r.ok ? `沒有改動，還是版本 ${r.n}` : `已更新到版本 ${r.n}，請把 index.html 和 sw.js 一起 commit`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2];
  if (mode === "check") { const {ok, n} = build(); console.log(ok ? `版本 ${n} 是最新的` : "檔案改過，但還沒執行 node tools/build_sw.mjs"); process.exit(ok ? 0 : 1); }
  if (mode && !["on", "off"].includes(mode)) { console.log("用法：node tools/build_sw.mjs [on|off|check]"); process.exit(1); }
  update(mode);
}
