// Capture real in-game screenshots for covers using Yandex Browser (headless) + Ruffle over CDP.
//
// 1. node tools/serve.mjs 8123
// 2. "C:/Program Files/Yandex/YandexBrowser/Application/browser.exe" --headless=new --disable-gpu
//      --no-first-run --remote-debugging-port=9333 --user-data-dir=<temp> about:blank
// 3. node tools/capture-covers.mjs [ids...]   (no args = all extra games from tools/extra-games.mjs)
// 4. python tools/finish-covers.py             (crops/resizes raw PNGs into games/<folder>/cover.jpg)
//
// The capture page is tools/capture.html (Ruffle at 1024x640).
// Each capture runs in the single active tab; popup tabs opened by games are closed.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { EXTRA_GAMES } from "./extra-games.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.CDP_PORT || 9333);
const SITE = process.env.SITE_URL || "http://localhost:8123";
const RAW_DIR = process.env.RAW_DIR || path.join(os.tmpdir(), "flashback-covers-raw");
const W = 1024, H = 640;
const WAIT_MS = Number(process.env.WAIT_MS || 32000);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cdp = (p) => `http://127.0.0.1:${PORT}${p}`;

fs.mkdirSync(RAW_DIR, { recursive: true });

const games = JSON.parse(fs.readFileSync(path.join(ROOT, "games", "games.json"), "utf8")).games;
const idToEntry = new Map(games.map((g) => [g.id, decodeURIComponent(g.entry)]));
const folderToId = new Map(games.map((g) => [decodeURIComponent(g.entry).split("/").slice(1, -1).join("/"), g.id]));

let targets = process.argv.slice(2);
if (!targets.length) targets = EXTRA_GAMES.map((e) => folderToId.get(e.folder)).filter(Boolean);
if (process.env.SHARD) {
  const [idx, total] = process.env.SHARD.split("/").map(Number);
  targets = targets.filter((_, i) => i % total === idx);
}
console.log("targets:", targets.length);

// Close all tabs except the first page, so the game runs in the active tab.
async function closeExtraTabs() {
  const pages = (await (await fetch(cdp("/json/list"))).json()).filter((t) => t.type === "page");
  for (const p of pages.slice(1)) {
    await fetch(cdp(`/json/close/${p.id}`)).catch(() => {});
  }
  return pages[0];
}

let page = await closeExtraTabs();
if (!page) throw new Error("No CDP page target on port " + PORT);

async function connect() {
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? p.reject(new Error(JSON.stringify(msg.error))) : p.resolve(msg.result);
    }
  };
  return {
    ws,
    send: (method, params = {}) => new Promise((resolve, reject) => {
      const mid = ++id;
      pending.set(mid, { resolve, reject });
      ws.send(JSON.stringify({ id: mid, method, params }));
    }),
  };
}

let { ws, send } = await connect();
await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });

const click = async (x, y) => {
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
};

const ok = [];
const failed = [];

for (const gid of targets) {
  const started = Date.now();
  let status = "ok";
  try {
    const entry = idToEntry.get(gid);
    const url = `${SITE}/tools/capture.html?swf=${encodeURIComponent(entry)}`;
    await closeExtraTabs();
    await send("Page.navigate", { url });
    await sleep(6000);

    // A few clicks: dismiss the unmute overlay and skip "click to play" ad gates.
    const clickPoints = [[W / 2, H / 2], [W / 2, H * 0.72], [W / 2, H / 2], [W / 2, H * 0.72]];
    const deadline = started + WAIT_MS;
    let i = 0;
    while (Date.now() < deadline - 4000) {
      const [x, y] = clickPoints[i++ % clickPoints.length];
      await click(x, y);
      await sleep(Math.min(6000, Math.max(1000, deadline - 4000 - Date.now())));
    }

    const shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(RAW_DIR, `${gid}.png`), Buffer.from(shot.data, "base64"));
    await closeExtraTabs();
  } catch (e) {
    status = "exception: " + e.message.slice(0, 80);
    try {
      await ws.close();
      page = await closeExtraTabs();
      ({ ws, send } = await connect());
      await send("Page.enable");
      await send("Runtime.enable");
      await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    } catch {}
  }
  (status === "ok" ? ok : failed).push([gid, status]);
  console.log(`${status === "ok" ? "OK  " : "FAIL"} ${gid} (${((Date.now() - started) / 1000).toFixed(1)}s)${status === "ok" ? "" : " " + status}`);
}

console.log(`\nDONE: ok=${ok.length} failed=${failed.length}`);
if (failed.length) console.log("Failed:", failed.map((f) => f.join(" ")).join("; "));
process.exit(0);
