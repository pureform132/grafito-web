// Shared CDP helpers for capturing real GRAFITO screenshots.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const PORT = process.env.CDP_PORT || 9227;

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function connect() {
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
  const page = list.find((entry) => entry.type === 'page' && entry.webSocketDebuggerUrl);
  if (!page) throw new Error('No hay página CDP');
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  let messageId = 0;
  const pending = new Map();
  socket.addEventListener('message', (event) => {
    const payload = JSON.parse(String(event.data));
    if (payload.id && pending.has(payload.id)) {
      const { resolve, reject } = pending.get(payload.id);
      pending.delete(payload.id);
      if (payload.error) reject(new Error(payload.error.message));
      else resolve(payload.result);
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      messageId += 1;
      const id = messageId;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    }
    return result.result.value;
  };
  const shot = async (file, options = {}) => {
    const result = await send('Page.captureScreenshot', { format: 'png', ...options });
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, Buffer.from(result.data, 'base64'));
    return file;
  };
  const clickText = (selector, text) =>
    evaluate(`(() => {
      const node = [...document.querySelectorAll(${JSON.stringify(selector)})].find((entry) => entry.textContent.includes(${JSON.stringify(text)}));
      if (!node) return 'sin coincidencia';
      node.click();
      return 'ok';
    })()`);
  const keys = (key, code = key) => send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: key === 'Escape' ? 27 : key === 'Enter' ? 13 : key === 'k' ? 75 : 0 });
  return { socket, send, evaluate, shot, clickText, keys };
}

export async function boot() {
  const cdp = await connect();
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  // Capture at the window's native size: emulating a larger viewport makes
  // Electron paint only part of the surface into the screenshot.
  await cdp.send('Emulation.clearDeviceMetricsOverride');
  for (let i = 0; i < 80; i += 1) {
    if (await cdp.evaluate('Boolean(document.querySelector(".page-title"))')) break;
    await sleep(200);
  }
  return cdp;
}
