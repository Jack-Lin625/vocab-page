// 測試用：開一個模擬 GitHub Pages 的伺服器，並用 Chrome 或 Edge 操作網頁。不需要安裝套件。
// 瀏覽器用全新的暫存設定檔，不會碰到平常使用的瀏覽器和學習資料。
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {once} from "node:events";

const root = new URL("../", import.meta.url);
const TYPE = {html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", json: "application/json; charset=utf-8", webmanifest: "application/manifest+json", png: "image/png", svg: "image/svg+xml"};
export const sleep = ms => new Promise(r => setTimeout(r, ms));
/* 時間到的時候再檢查最後一次：電腦很忙時，測試程式自己會停住好幾秒，狀態早就到了，不能沒看就當作失敗。
   每次檢查前都先讓出一下，停住的期間瀏覽器傳來的通知才收得到 */
export async function until(f, what, ms = 20000) {
  const end = Date.now() + ms; let last, gap = 0, t = Date.now(), late = false;
  for (;;) {
    try { last = await f(); if (last) return last; } catch (e) { last = e; }
    if (late) break;
    late = Date.now() >= end; await sleep(50); gap = Math.max(gap, Date.now() - t); t = Date.now();
  }
  throw Error(`等不到：${what}（最後是 ${last}，兩次檢查最久隔 ${gap} 毫秒）`);
}

/* 網站放在 /vocab-page/ 底下，和 GitHub Pages 一樣有 10 分鐘的快取。
   over：蓋掉專案檔案的內容，用來模擬發布新版；hook(路徑)：回傳 "drop" 斷線、"hang" 不回應、數字是延遲毫秒或錯誤碼 */
export async function serve({base = "/vocab-page/", port = 0} = {}) {
  const socks = new Set(), site = {over: new Map(), hook: null, log: [], base};
  const handler = async (q, s) => {
    const p = decodeURIComponent(q.url.split("?")[0]);
    if (!p.startsWith(base)) { s.writeHead(404).end(); return; }
    const f = p.slice(base.length) || "index.html"; site.log.push(f);
    const h = site.hook?.(f);
    if (h === "drop") return q.socket.destroy();
    if (h === "hang") return;
    if (h >= 400 && h < 600) { s.writeHead(h).end(); return; }
    if (typeof h === "number") await sleep(h);
    let body = site.over.get(f); if (body === undefined) try { body = fs.readFileSync(new URL(f, root)); } catch { s.writeHead(404).end(); return; }
    s.writeHead(200, {"Content-Type": TYPE[f.split(".").at(-1)] ?? "text/plain", "Cache-Control": "max-age=600"}).end(body);
  };
  let server;
  site.up = async () => { server = http.createServer(handler); server.on("connection", c => { socks.add(c); c.on("close", () => socks.delete(c)); }); server.listen(port, "127.0.0.1"); await once(server, "listening"); port = server.address().port; site.url = `http://127.0.0.1:${port}${base}`; };
  site.down = async () => { const done = once(server, "close"); server.close(); socks.forEach(c => c.destroy()); await done; };
  await site.up(); return site;
}

const EXE = [process.env.CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"];
/* outside：能不能連到外部網站（字型、線上字典）；dir：指定設定檔資料夾，關閉後保留，可以再開一次 */
export async function browser({outside = false, dir: keep} = {}) {
  const exe = EXE.find(x => x && fs.existsSync(x)); if (!exe) throw Error("找不到 Chrome 或 Edge，請用環境變數 CHROME 指定路徑");
  const dir = keep ?? fs.mkdtempSync(path.join(os.tmpdir(), "vocab-test-"));
  const proc = spawn(exe, ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + dir, "--no-first-run", "--no-default-browser-check", "--mute-audio", "--hide-scrollbars", "--disable-renderer-backgrounding", "--disable-background-timer-throttling", "--disable-backgrounding-occluded-windows", ...(outside ? [] : ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"]), "about:blank"], {stdio: "ignore"});
  process.setMaxListeners(50); process.once("exit", () => proc.kill()); // 測試中途失敗也不留下瀏覽器
  const pf = path.join(dir, "DevToolsActivePort"); fs.rmSync(pf, {force: true});
  const [port, wsPath] = await until(() => { const l = fs.existsSync(pf) && fs.readFileSync(pf, "utf8").split("\n"); return l?.[1] && l; }, "瀏覽器啟動");
  const ws = new WebSocket(`ws://127.0.0.1:${port}${wsPath}`); await once(ws, "open");
  let id = 0; const wait = new Map(), on = new Map();
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { const [ok, no] = wait.get(d.id); wait.delete(d.id); d.error ? no(Error(d.error.message)) : ok(d.result); } else on.get(d.sessionId)?.(d.method, d.params); };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { wait.set(++id, [ok, no]); ws.send(JSON.stringify({id, method, params, sessionId})); });

  async function page(url, {width = 1280, height = 800, dark = false} = {}) {
    const {targetId} = await send("Target.createTarget", {url: "about:blank"}), {sessionId} = await send("Target.attachToTarget", {targetId, flatten: true});
    const cmd = (m, p) => send(m, p, sessionId), p = {cmd, logs: [], loads: 0};
    on.set(sessionId, (m, x) => {
      if (m === "Page.loadEventFired") p.loads++;
      if (m === "Runtime.consoleAPICalled" && ["error", "warning"].includes(x.type)) p.logs.push(x.args.map(a => a.value ?? a.description).join(" "));
      if (m === "Runtime.exceptionThrown") p.logs.push(x.exceptionDetails.exception?.description ?? x.exceptionDetails.text);
      if (m === "Log.entryAdded" && ["error", "warning"].includes(x.entry.level)) p.logs.push(x.entry.text + " " + (x.entry.url ?? ""));
    });
    for (const d of ["Page", "Runtime", "Log"]) await cmd(d + ".enable");
    await cmd("Emulation.setFocusEmulationEnabled", {enabled: true}); // 同時開好幾個分頁時，背景分頁不會被降速
    p.size = (w, h) => cmd("Emulation.setDeviceMetricsOverride", {width: w, height: h, deviceScaleFactor: 1, mobile: w < 768}); await p.size(width, height);
    await cmd("Emulation.setEmulatedMedia", {features: [{name: "prefers-color-scheme", value: dark ? "dark" : "light"}]});
    p.eval = async js => { const r = await cmd("Runtime.evaluate", {expression: js, awaitPromise: true, returnByValue: true}); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    p.go = async u => { const n = p.loads; await cmd("Page.navigate", {url: u}); await until(() => p.loads > n, "載入 " + u); };
    p.reload = async () => { const n = p.loads; await cmd("Page.reload"); await until(() => p.loads > n, "重新整理"); };
    p.text = (sel = "body") => p.eval(`document.querySelector(${JSON.stringify(sel)})?.innerText ?? ""`);
    p.click = sel => until(() => p.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.disabled || !e.getClientRects().length) return false; e.click(); return true; })()`), "按 " + sel); // 按鈕出現、可以按時才按
    p.shot = async (file, full = false) => { const {data} = await cmd("Page.captureScreenshot", {format: "png", captureBeyondViewport: full}); fs.writeFileSync(file, Buffer.from(data, "base64")); };
    p.close = () => send("Target.closeTarget", {targetId});
    if (url) await p.go(url);
    return p;
  }
  return {page, send, close: async () => { const end = once(proc, "exit"); send("Browser.close").catch(() => {}); await end; if (!keep) for (let i = 0; i < 20; i++) try { fs.rmSync(dir, {recursive: true, force: true}); break; } catch { await sleep(200); } }};
}
