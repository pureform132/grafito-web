const PORT = process.env.CDP_PORT || 9228;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
const page = list.find((entry) => entry.type === 'page' && entry.url.includes('4173')) || list.find((entry) => entry.type === 'page' && entry.webSocketDebuggerUrl);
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
  if (result.exceptionDetails) return { error: result.exceptionDetails.exception?.description || result.exceptionDetails.text };
  return result.result.value;
};
await send('Runtime.enable');
const report = {
  url: await evaluate('location.href'),
  ready: await evaluate('document.readyState'),
  rows: await evaluate('document.querySelectorAll("[data-db-rows] tr").length'),
  bodyLen: await evaluate('document.body.innerText.length'),
  demo: await evaluate('Boolean(document.querySelector("[data-demo]"))'),
  firstEffort: await evaluate('document.querySelector("[data-db-rows] tr:first-child .demo-effort")?.outerHTML'),
  scriptLoaded: await evaluate('[...document.scripts].map((s) => s.src)'),
};
console.log(JSON.stringify(report, null, 2));
socket.close();
process.exit(0);

