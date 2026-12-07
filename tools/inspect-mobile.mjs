const PORT = process.env.CDP_PORT || 9229;
const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
const page = list.find((entry) => entry.type === 'page' && entry.url.includes('4173')) || list.find((entry) => entry.type === 'page');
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
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) return 'EVAL ERROR: ' + (result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
};
await send('Runtime.enable');
const report = {
  viewport: await evaluate('({ w: innerWidth, h: innerHeight })'),
  h1: await evaluate(`(() => {
    const el = document.querySelector('.hero__title');
    if (!el) return 'sin h1';
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return { text: el.innerText.slice(0, 80), rect: { x: r.x, y: r.y, w: r.width, h: r.height }, font: s.fontFamily, size: s.fontSize, color: s.color, display: s.display, opacity: s.opacity, visibility: s.visibility };
  })()`),
  hero: await evaluate(`(() => {
    const el = document.querySelector('.hero');
    if (!el) return 'sin hero';
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return { rect: { x: r.x, y: r.y, w: r.width, h: r.height }, display: s.display, padding: s.padding, overflow: s.overflow };
  })()`),
  copy: await evaluate(`(() => {
    const el = document.querySelector('.hero__copy');
    if (!el) return 'sin copy';
    const r = el.getBoundingClientRect();
    return { rect: { x: r.x, y: r.y, w: r.width, h: r.height }, text: el.innerText.slice(0, 100) };
  })()`),
  bodyScroll: await evaluate('({ sw: document.body.scrollWidth, sh: document.body.scrollHeight })'),
};
console.log(JSON.stringify(report, null, 2));
socket.close();
process.exit(0);
