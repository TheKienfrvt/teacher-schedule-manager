import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, resolve, sep } from "node:path";

const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const base = "http://127.0.0.1:5173";
async function waitFor(check, ms = 15000) { const start = Date.now(); while (Date.now() - start < ms) { const value = await check().catch(() => null); if (value) return value; await new Promise((done) => setTimeout(done, 100)); } throw new Error("Browser timeout"); }

const profile = await mkdtemp(join(tmpdir(), "bong-site-browser-"));
const browser = spawn(chrome, ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore", windowsHide: true });
let socket;
try {
  const port = await waitFor(async () => Number((await readFile(join(profile, "DevToolsActivePort"), "utf8")).split("\n")[0]));
  const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  socket = new WebSocket(pages.find((item) => item.type === "page").webSocketDebuggerUrl);
  await new Promise((done, fail) => { socket.addEventListener("open", done, { once: true }); socket.addEventListener("error", fail, { once: true }); });
  let nextId = 0;
  const pending = new Map();
  socket.addEventListener("message", (event) => { const message = JSON.parse(event.data); const p = pending.get(message.id); if (!p) return; pending.delete(message.id); message.error ? p.fail(new Error(message.error.message)) : p.done(message.result); });
  const send = (method, params = {}) => new Promise((done, fail) => { const id = ++nextId; pending.set(id, { done, fail }); socket.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => { const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (result.exceptionDetails) throw new Error("Browser JavaScript error"); return result.result.value; };
  await send("Page.enable");
  await send("Page.navigate", { url: `${base}/signin-with-chatgpt?return_to=%2F` });
  await waitFor(() => evaluate("document.querySelector('h1')?.textContent === 'Lịch học' && document.body?.textContent?.includes('Chi tiết') && !document.body?.textContent?.includes('Đang tải lịch')"));
  await mkdir(resolve('outputs'), { recursive: true });
  const desktop = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
  await writeFile(resolve("outputs/pilot-desktop.png"), Buffer.from(desktop.data, "base64"));
  assert.equal(await evaluate("document.body.textContent.includes('Học phí')"), true);
  await evaluate("document.querySelector('.main-nav button:nth-child(2)')?.click()");
  await waitFor(() => evaluate("document.querySelector('h1')?.textContent === 'Học sinh' && !document.body.textContent.includes('Đang tải học sinh')"));
  assert.equal(await evaluate("document.querySelectorAll('.student-card').length > 0"), true);
  assert.equal(await evaluate("!![...document.querySelectorAll('.student-actions button')].find(button => button.textContent === 'Thêm lịch cố định')"), true);
  await evaluate("[...document.querySelectorAll('.student-actions button')].find(button => button.textContent === 'Thêm lịch cố định')?.click()");
  await waitFor(() => evaluate("document.querySelector('form.edit-card h2')?.textContent === 'Thêm lịch học cố định'"));
  assert.equal(await evaluate("!!document.querySelector('form.edit-card input[type=time]')"), true);
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await waitFor(() => evaluate("document.documentElement.clientWidth === 390"));
  assert.ok((await evaluate("document.documentElement.scrollWidth")) <= 390, 'weekly form overflows mobile viewport');
  await send("Emulation.clearDeviceMetricsOverride");
  await evaluate("document.querySelector('form.edit-card button[type=button]')?.click()");
  await evaluate("document.querySelector('.page-header button')?.click()");
  await waitFor(() => evaluate("!!document.querySelector('form.edit-card input[inputmode=numeric]')"));
  await evaluate("document.querySelector('form.edit-card input[inputmode=numeric]').focus()");
  await send("Input.insertText", { text: "1000000" });
  assert.equal(await evaluate("document.querySelector('form.edit-card input[inputmode=numeric]').value"), "1.000.000");
  await evaluate("document.querySelector('.main-nav button:nth-child(3)')?.click()");
  await waitFor(() => evaluate("document.querySelector('h1')?.textContent === 'Học phí tháng' && !!document.querySelector('.monthly-overview')"));
  assert.equal(await evaluate("!!document.querySelector('.report-export-actions button')"), true);
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await waitFor(() => evaluate("document.documentElement.clientWidth === 390"));
  const width = await evaluate("document.documentElement.scrollWidth");
  assert.ok(width <= 390, `mobile page width ${width}`);
  const mobile = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
  await writeFile(resolve("outputs/pilot-mobile.png"), Buffer.from(mobile.data, "base64"));
  console.log("pilot browser passed: calendar, weekly form, monthly report, export controls, 390px mobile width");
} finally {
  socket?.close(); browser.kill();
  const resolved = await realpath(profile).catch(() => profile);
  const temp = await realpath(tmpdir());
  if (resolved.startsWith(temp + sep) && basename(resolved).startsWith("bong-site-browser-")) await rm(resolved, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
}
