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
const logs = [];
socket.addEventListener('message', (event) => {
  const payload = JSON.parse(String(event.data));
  if (payload.id && pending.has(payload.id)) {
    const { resolve, reject } = pending.get(payload.id);
    pending.delete(payload.id);
    if (payload.error) reject(new Error(payload.error.message));
    else resolve(payload.result);
    return;
  }
  if (payload.method === 'Runtime.exceptionThrown') {
    logs.push({ type: 'exception', text: payload.params.exceptionDetails?.exception?.description || payload.params.exceptionDetails?.text });
  }
  if (payload.method === 'Runtime.consoleAPICalled') {
    logs.push({ type: payload.params.type, text: payload.params.args.map((a) => a.value || a.description || '').join(' ') });
  }
  if (payload.method === 'Log.entryAdded') {
    logs.push({ type: payload.params.entry.level, text: payload.params.entry.text });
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
await send('Log.enable');
await send('Page.enable');
await send('Page.reload', { ignoreCache: true });
await sleep(2500);
const report = {
  logs,
  rows: await evaluate('document.querySelectorAll("[data-db-rows] tr").length'),
  appScript: await evaluate('[...document.scripts].map((s) => s.src).filter(Boolean)'),
  hasDemo: await evaluate('Boolean(document.querySelector("[data-demo]"))'),
  bodyLen: await evaluate('document.body.innerText.length'),
};
console.log(JSON.stringify(report, null, 2));
socket.close();
process.exit(0);

