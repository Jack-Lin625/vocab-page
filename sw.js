/* 離線使用（Service Worker）。只處理這個網站自己的檔案；學習資料在 localStorage，這裡讀不到也不會改。
   下一行由 tools/build_sw.mjs 產生，不要手動改：n 是版本號，files 是要事先存好的檔案和內容的指紋（SHA-256 前 16 碼），dict 是查過才存的字典 */
const SITE = {"n":75,"files":{"index.html":"df45378d4aeedcdc","manifest.webmanifest":"68e80ac575fe7af6","vendor/tailwindcss-browser-4.1.13.js":"4df034809c175da3","icons/apple-touch-icon.png":"6b3f9eadb953bafb","icons/icon-192.png":"088479fac863e00c","icons/icon-512.png":"5883456ed313303d","icons/maskable-192.png":"fe4cf59493be46d4","icons/maskable-512.png":"fa3371762f766a68","rounds/001.json":"aa417e66361b807a","rounds/002.json":"ac05998d3862d8b7","rounds/003.json":"166b26ab3d17c06f","rounds/004.json":"41243697607e5618","rounds/005.json":"a1b3191674bc2385","rounds/006.json":"2ee9670a7cae28dd","rounds/007.json":"e8094dabb24e8a60","rounds/008.json":"19a6573471398a5c","rounds/009.json":"0614bab34a3521fe","rounds/010.json":"5beb62988c27c38e","rounds/011.json":"84c926b118ece071","rounds/012.json":"d3d5aa96a9e5ef8d","rounds/013.json":"6e629fe1839540f6","rounds/014.json":"7e21b63e7b8101b8","rounds/015.json":"02748bcb723596ed","rounds/016.json":"aa5e52f7c02a54d9","rounds/017.json":"56f14d2cd61a48a2","rounds/018.json":"a18a09478b8d479d","rounds/019.json":"5b44a5147c2c5f2f","rounds/020.json":"b49fd2a29f45468f","rounds/021.json":"e2b826b79e3f723d","rounds/022.json":"0135d50b0cc893a9","rounds/023.json":"a641aa19231cfab6","rounds/024.json":"9024d4e3df819295","rounds/025.json":"2a2eb979da05ddb4","rounds/026.json":"7e3f2eb521d61892","rounds/027.json":"0ce76f4e1604eb49","rounds/028.json":"cedf447eb8b38bae","rounds/029.json":"0e8da86fcff76314","rounds/030.json":"e1991f715dec49a8","rounds/031.json":"bd5db71c60a82e08","rounds/032.json":"e0c7366544e3d6ca","rounds/033.json":"7d547e69a9772662","rounds/034.json":"37ef5438ee7ead9e","rounds/035.json":"419f680f7e87c093","rounds/036.json":"b99d94b8c7a5c44a","rounds/037.json":"eaac655fd259a21a","rounds/038.json":"bc2e18c015ecbfca","rounds/039.json":"d2a458628146e3a5","rounds/040.json":"6a555846fe0e61e5","rounds/041.json":"2800766d028ae715","rounds/042.json":"f15311b4a32a0a75","rounds/043.json":"f82727963b1c3b62","rounds/044.json":"978415db77f39936","rounds/045.json":"5b1c4cd9111d0a1f","rounds/046.json":"33ba44a93094cedf","rounds/047.json":"7a2cbfc2b13775fd","rounds/048.json":"b11073a6e4597d32","rounds/049.json":"2d4e30c5b85fd3f3","rounds/050.json":"b1a3fe1d7433ca41","rounds/051.json":"8278c79ccf287d33","rounds/052.json":"9a8c717833f86932","rounds/053.json":"2d0c19fd0ca0fc4a","rounds/054.json":"3bfbc81496026441","rounds/055.json":"956d223a4b8be4cb","rounds/056.json":"e31c554462eab493","rounds/057.json":"0d00eef91c00165c","rounds/058.json":"e015c5adfeb74233","rounds/059.json":"f975bd1ba570bef3","rounds/060.json":"495540f9d69d33ff","rounds/061.json":"f6590710f9127d91","rounds/062.json":"c12e2580f8052772","rounds/063.json":"10ff19f9a08a6ed7","rounds/064.json":"93a473805308719a","rounds/065.json":"80986a8bb5502f9f","rounds/066.json":"92b9597cf1503b52","rounds/067.json":"3da98aab33162076","rounds/068.json":"16a97f5a61f187ca","rounds/069.json":"9725848532be099d","rounds/070.json":"73a902d3b99275a2","rounds/071.json":"9a8733f4a668b02a","rounds/072.json":"b0f859ff154d8b9b","rounds/073.json":"1efad965664928f0","rounds/074.json":"97d661477c159f9b","rounds/075.json":"ed2a0d1a345871e1","rounds/076.json":"1531c733ad590a51","rounds/077.json":"d5192fafe0c1cf7f","rounds/078.json":"42bf2e5b67cf9077","rounds/079.json":"4d4386e73453df62","rounds/080.json":"1fddf780c3a70bf5","rounds/081.json":"84c4b18ed685b912","rounds/082.json":"6acf9fbb834cd53d","rounds/083.json":"f5f61b79fe26f03d","rounds/084.json":"86388154fc1bbc83","rounds/085.json":"33678d28c3607d11","rounds/086.json":"a6f39bef9a4ec64b","rounds/087.json":"06ef91ef78f00688","rounds/088.json":"7295672740d5c809","rounds/089.json":"94d85fdb98d659ef","rounds/090.json":"8fc4b57d111418f0","rounds/091.json":"5df2f83d0db7395b","toeic/001.json":"1066b0e1d8787dff","toeic/002.json":"0a3c7c6871fb0073","toeic/003.json":"412b666a06ea24bd","toeic/004.json":"8f09dd032eb43a45","toeic/005.json":"76d91c2daa30a5b2","toeic/006.json":"e6ca5ce43a737cfa","toeic/007.json":"0913858cc7cfc493","toeic/008.json":"6b36fe5d48e55a90","toeic/009.json":"f27560ac7891d09b","toeic/010.json":"a909b582f2d7a6c9","toeic/011.json":"1b426dab5a83f5e5","toeic/012.json":"67e82ae730beb0c9","toeic/013.json":"1415f19633bec4ca","toeic/014.json":"ea6310a368f93752","toeic/015.json":"c7bb90a12d0a70b8","toeic/016.json":"6d7856681426d444","toeic/017.json":"cedf2de59561b2af","toeic/018.json":"6277ca7008ef54df","toeic/019.json":"8815ef85d399ade4","toeic/020.json":"d830f4b682dec530","toeic/021.json":"9f968d6582a6458d","toeic/022.json":"6cad32d9b374d237","toeic/023.json":"70003ee19ae0d792","toeic/024.json":"a56118913d3086b6","toeic/025.json":"96c9e5f32df43489","toeic/026.json":"b1f772c4bc07fcde","toeic/027.json":"e6de404c67bce88e","toeic/028.json":"367fbbfb6fdfffe5","toeic/029.json":"d18dcd187afef301","toeic/030.json":"f291ef31900240ae","toeic/031.json":"51a54b1ad5ccc9b9","toeic/032.json":"c07ce4c7bf0fb309","toeic/033.json":"1a2021559ca92198","toeic/034.json":"534c8a40818eff32","toeic/035.json":"4c17c01464556fd8","toeic/036.json":"2c0171baec880e3b","toeic/037.json":"10a2cbdf758ec5a7","toeic/038.json":"bd79246db6fa8219","toeic/039.json":"693ba62efe4f87db","toeic/040.json":"af57138f1966429d","toeic/041.json":"b1b0ff858643f00f","toeic/042.json":"b587790339f3d498","toeic/043.json":"bfe306fdb3fedbd1","toeic/044.json":"262c69ffab47c416","toeic/045.json":"a76d66cda9d36328","toeic/046.json":"7f130e7886606b01","toeic/047.json":"a1d1f00cb0664126","toeic/048.json":"89ffdf94bb4ae049","toeic/049.json":"bf2561e6e9052733","toeic/050.json":"8d5f33754c804179","toeic/051.json":"b66c252d5b08f02c","toeic/052.json":"5e3c4c8708e764cc","toeic/053.json":"41683cba70c9c052","toeic/054.json":"58e445539b7b8d5f","toeic/055.json":"62f91511c93efba5","toeic/056.json":"c5d2c3e915ed2258","toeic/057.json":"cfda00af85190d90","toeic/058.json":"14bff0bfcbcb46c7","toeic/059.json":"633995d118a612e5","toeic/060.json":"4c88a08e7955bbdc","toeic/061.json":"24c791fc42638141","toeic/062.json":"7c4aa8e35cea4b61","toeic/063.json":"8736370a8599f211","stories/001.json":"0a066a8302d7bb48","stories/002.json":"2acb01b63cc15f2d","stories/003.json":"2a42402977fee189","stories/004.json":"4354ef5c1a7fbb5e","stories/005.json":"18faaecae8a793d3","stories/006.json":"56981aab6f1d09e6","stories/007.json":"37b420f8baaf2b02","stories/008.json":"54237b4fe9db87cd","stories/009.json":"27e683267bcc8bdf","stories/010.json":"695ad9fa242c0a04","stories/011.json":"ff4429661dde4529","stories/012.json":"8f00740110b1f29b","stories/013.json":"cc1fad9c5e4243fb","stories/014.json":"5b23960d03106ccf","stories/015.json":"323e3cae43e52ee6","stories/016.json":"3b87ebd77000623a","stories/017.json":"79eb981911428486","stories/018.json":"8bc56d368f020fa5","stories/019.json":"5a41d16c341b281b","stories/020.json":"e25c31dc8db99afd","stories/021.json":"fd6a5efdcfc75868","stories/022.json":"f761f49f0f0dbb50","stories/023.json":"580b94516c53917b","stories/024.json":"d1917f37e5d264ef","lists/ceec.json":"754709e3f1be3b5e","lists/ngsl.json":"3c7d4bb177c9f257","lists/tsl.json":"fe40806bf1744c7d","lists/words.json":"12019f453ea5cd43","mock/001.json":"211294f0ca90b052","mock/002.json":"7074c0123d62aca2","mock/003.json":"6358af09cea72325","mock/004.json":"157111dd480a53bc","mock/005.json":"06d3785a567f1a8f","mock/006.json":"76099dfaa19992fc","read/001.json":"a9329957b9dc3756","read/002.json":"da810c7ca81342d5","read/003.json":"1c20a6eb2acdeee3","listen/001.json":"5fe73b0ab820fe44","listen/002.json":"f18293b806a8f1d3","listen/003.json":"1959b5a1bdca6999","dict/near.json":"336957d11c874141"},"dict":{"dict/a.json":"9f9ad5c01f8ceac3","dict/b.json":"d157e3111f9f67ea","dict/c.json":"75e6c74b5eb81713","dict/d.json":"469cba3e2f1a8472","dict/e.json":"e1a923b4a63b7764","dict/f.json":"d205c1e57c25558f","dict/g.json":"94537a5870523e4d","dict/h.json":"56d18b3203ff2d56","dict/i.json":"e7e903d068752bed","dict/j.json":"ca6a0e5320b658a3","dict/k.json":"bc78fce9c71b3fa0","dict/l.json":"ebe61689327c1fed","dict/m.json":"6d65ac0e94688dd8","dict/n.json":"9b08e25e7fbe4937","dict/o.json":"4849b323ba00f297","dict/p.json":"7fc27cb15fd1d747","dict/q.json":"3a023ad288a9393f","dict/r.json":"62d9bea29900f810","dict/s.json":"b403ff02114df44a","dict/t.json":"c8a9985f7f3821ef","dict/u.json":"081c76f66bd29002","dict/v.json":"23405e0eb2c2f031","dict/w.json":"e84ab6e2afdcccc1","dict/x.json":"d0edf4304e7ea7c4","dict/y.json":"80bd0b1e91472692","dict/z.json":"cc45d826ce11854b"}};

/* 每個檔案用「路徑?v=指紋」當名字存，下載後核對指紋才存。首頁也用指紋要單字檔，所以不會拿到別的版本 */
const PREFIX = "vocab-page-", CACHE = PREFIX + "files"; // 同一個 github.io 網域下的其他網站共用儲存空間，清除時只看這個開頭
const HOME_WAIT = 3000, FILE_WAIT = 60000, AT_ONCE = 6;
const base = new URL("./", self.location).href, key = (f, h) => `${base}${f}?v=${h}`, LIST = base + "?list";
const open = () => caches.open(CACHE);
/* 存檔可能損壞（斷電、磁碟錯誤），讀不出來就當作沒有存，改從網路拿，不能讓網站打不開 */
const peek = async (...a) => { try { return await (await open()).match(...a); } catch {} };
const wanted = () => Object.entries(SITE.files);

const hash = async b => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].slice(0, 8).map(x => x.toString(16).padStart(2, "0")).join("");
/* 指紋不計換行字元的 \r，所以在 Windows 本機和 GitHub Pages 上都相同 */
async function same(body, h) { return await hash(body) === h || await hash(new Uint8Array(body).filter(x => x !== 13)) === h; }

/* 下載並核對；瀏覽器快取裡可能是發布前的舊檔，不符時跳過快取再抓一次 */
async function download(f, h) {
  for (const cache of ["default", "reload"]) {
    const r = await fetch(key(f, h), {cache, signal: AbortSignal.timeout(FILE_WAIT)}); if (!r.ok) throw Error(f + " " + r.status);
    const body = await r.arrayBuffer();
    if (await same(body, h)) return new Response(body, {headers: {"Content-Type": r.headers.get("Content-Type") ?? ""}});
  }
  throw Error(f + " 的內容和這個版本不符");
}

/* 已經存好的檔案。讀不出來時整個刪掉重新下載，裡面沒有學習資料 */
async function have() {
  let l; try { const c = await open(); await c.match(LIST); l = await c.keys(); } catch { await caches.delete(CACHE); l = []; }
  const urls = new Set(l.map(q => q.url)); return {urls, n: wanted().filter(([f, h]) => urls.has(key(f, h))).length};
}
async function tell(n) { for (const c of await self.clients.matchAll({type: "window", includeUncontrolled: true})) c.postMessage({type: "progress", have: n, total: wanted().length}); }
/* 把還沒存的檔案補齊。已經存好的不重抓，所以斷線後能接著下載，改版時也只抓改過的檔案 */
let filling;
const fill = () => filling ??= (async () => {
  const now = await have(), c = await open(), todo = wanted().filter(([f, h]) => !now.urls.has(key(f, h))); let bad = 0;
  await tell(now.n);
  await Promise.all(Array.from({length: AT_ONCE}, async () => {
    for (let x; x = todo.shift();) try { await c.put(key(...x), await download(...x)); await tell(++now.n); } catch { bad++; }
  }));
  if (bad) throw Error(`${bad} 個檔案沒有下載成功`);
  if ((await have()).n < wanted().length) throw Error("存好的檔案被清掉了"); // 重新核對，少了檔案就不算安裝完成
})().finally(() => { filling = null; });

/* 清掉用不到的檔案。上一版的先留著，還開著舊版的分頁才能繼續用；字典留到存好新的為止 */
async function tidy() {
  const c = await open(), mine = wanted().map(x => key(...x)), last = await (await c.match(LIST))?.json() ?? [];
  const keep = new Set([LIST, ...mine, ...last]);
  const {installing, waiting} = self.registration; // 有更新的版本正在下載或等著換手時先不刪，免得刪到它剛存好的檔案，等它啟用時再清
  if (!installing && !waiting) for (const q of await c.keys()) if (!keep.has(q.url) && !Object.keys(SITE.dict).some(f => q.url.startsWith(base + f + "?"))) await c.delete(q);
  await c.put(LIST, new Response(JSON.stringify(mine)));
}

/* 首頁：先抓網路上的新版，3 秒內沒有完整收到、離線或伺服器出錯，才用存好的。網路上的比存好的還舊（發布後網站一時給舊檔案）也用存好的 */
async function home(q) {
  const saved = await peek(key("index.html", SITE.files["index.html"]));
  if (!saved) return fetch(q);
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), HOME_WAIT);
  try {
    const r = await fetch(base, {cache: "no-cache", signal: stop.signal}); if (!r.ok) throw Error("home " + r.status);
    const body = await r.arrayBuffer(), n = new TextDecoder().decode(body).match(/^const SITE = \{"n":(\d+)/m)?.[1];
    return n < SITE.n ? saved : new Response(body, {headers: {"Content-Type": "text/html; charset=utf-8"}});
  } catch { return saved; } finally { clearTimeout(t); }
}
/* 指定內容的檔案：存好的 → 網路。網路上已經是別的版本就當作失敗，不混用 */
async function exact(f, h) {
  const hit = await peek(key(f, h)); if (hit) return hit;
  const r = await download(f, h);
  if (SITE.files[f] === h) await open().then(c => c.put(key(f, h), r.clone())).catch(() => {}); // 空間不足也照常使用
  return r;
}
/* 字典：邊下載邊給網頁用，核對後存起來。離線時沒有這一版，有舊的就用舊的 */
async function dict(ev, f, h) {
  const hit = await peek(key(f, h)); if (hit) return hit;
  let r; try { r = await fetch(ev.request); } catch (e) { const old = await peek(base + f, {ignoreSearch: true}); if (old) return old; throw e; }
  if (r.ok && SITE.dict[f] === h) {
    const copy = r.clone();
    ev.waitUntil((async () => {
      const body = await copy.arrayBuffer(); if (!await same(body, h)) return;
      const c = await open(); await c.put(key(f, h), new Response(body, {headers: {"Content-Type": "application/json"}}));
      for (const q of await c.keys(base + f, {ignoreSearch: true})) if (q.url !== key(f, h)) await c.delete(q);
    })().catch(() => {}));
  }
  return r;
}

if (SITE.off) { // 停用：清掉存好的檔案並移除自己，之後網站直接從網路載入
  self.addEventListener("install", () => self.skipWaiting());
  self.addEventListener("activate", ev => ev.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith(PREFIX)) await caches.delete(k);
    await self.registration.unregister();
  })()));
} else {
  self.addEventListener("install", ev => ev.waitUntil(fill())); // 沒有全部存好就不算安裝完成，不會變成可以離線使用
  self.addEventListener("activate", ev => ev.waitUntil(tidy().catch(() => {}).then(() => self.clients.claim())));
  self.addEventListener("message", ev => {
    if (ev.data?.type === "skip") self.skipWaiting(); // 使用者按了更新，或開著的網頁本來就是這一版
    if (ev.data?.type === "info") ev.waitUntil((async () => {
      const now = await have(), total = wanted().length;
      ev.ports[0].postMessage({n: SITE.n, have: now.n, total, dict: Object.keys(SITE.dict).filter(f => [...now.urls].some(u => u.startsWith(base + f + "?")))});
      if (ev.data.fix && now.n < total) await fill().catch(() => {}); // 瀏覽器清掉了一部分，補回來
    })());
  });
  self.addEventListener("fetch", ev => {
    const q = ev.request, u = new URL(q.url);
    if (q.method !== "GET" || !u.href.startsWith(base)) return; // 外部查詢不經過這裡，也不會存
    const f = u.href.slice(base.length).split(/[?#]/)[0], h = u.searchParams.get("v");
    if (q.mode === "navigate") { if (!f || f === "index.html") ev.respondWith(home(q)); }
    else if (h && f.startsWith("dict/") && f !== "dict/near.json") ev.respondWith(dict(ev, f, h));
    else if (h) ev.respondWith(exact(f, h));
    else if (SITE.files[f] && f !== "index.html") ev.respondWith(exact(f, SITE.files[f]).catch(() => fetch(q)));
    else if (/^rounds\/\d+\.json$/.test(f)) ev.respondWith(fetch(q).catch(() => new Response("", {status: 404}))); // 不在清單裡，就是還沒有這一輪
  });
}
