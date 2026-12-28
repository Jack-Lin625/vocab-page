// 產生 icons/ 的圖示：node tools/build_icons.mjs。要改圖示就改這裡的圖形，再執行一次。需要 Chrome 或 Edge。
import fs from "node:fs";
import {browser} from "./browser.mjs";

/* 兩張單字卡，前面那張寫著字母 a，下面是螢光筆畫線。圖形都是自己畫的，沒有用到字型。scale：圖案佔的比例 */
const art = (scale, bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${bg}
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <rect x="136" y="92" width="264" height="316" rx="34" fill="#9db0ff" transform="rotate(11 268 250)"/>
    <rect x="112" y="98" width="272" height="324" rx="34" fill="#fff"/>
    <rect x="152" y="330" width="192" height="40" rx="10" fill="#ffe45c"/>
    <circle cx="234" cy="238" r="58" fill="none" stroke="#1b1c24" stroke-width="36"/>
    <path d="M292 164V312" stroke="#1b1c24" stroke-width="36" stroke-linecap="round"/>
  </g></svg>`;
const round = '<rect width="512" height="512" rx="112" fill="#2544cf"/>', full = '<rect width="512" height="512" fill="#2544cf"/>';
const files = [["icon-192", 192, art(1, round)], ["icon-512", 512, art(1, round)],
  ["maskable-192", 192, art(.78, full)], ["maskable-512", 512, art(.78, full)], // Android 會把邊緣裁掉，圖案要留在中間 80% 的圓裡
  ["apple-touch-icon", 180, art(.95, full)]]; // iPhone 自己會切圓角，不能有透明的地方
const out = new URL("../icons/", import.meta.url), b = await browser(); fs.mkdirSync(out, {recursive: true});
await Promise.all(files.map(async ([name, size, svg]) => {
  const p = await b.page("about:blank");
  await p.cmd("Emulation.setDeviceMetricsOverride", {width: size, height: size, deviceScaleFactor: 1, mobile: false});
  await p.eval(`document.body.style.margin=0; document.body.innerHTML=${JSON.stringify(svg)}; document.querySelector("svg").style.cssText="display:block;width:${size}px;height:${size}px"`);
  await p.cmd("Emulation.setDefaultBackgroundColorOverride", {color: {r: 0, g: 0, b: 0, a: 0}});
  await p.shot(new URL(name + ".png", out)); console.log(name, size);
}));
await b.close();
