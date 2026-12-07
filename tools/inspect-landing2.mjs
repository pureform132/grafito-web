const PORT = process.env.CDP_PORT || 9228;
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
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
  if (result.exceptionDetails) return { error: result.exceptionDetails.exception?.description || result.exceptionDetails.text };
  return result.result.value;
};
await send('Runtime.enable');
const report = {
  trCount: await evaluate('document.querySelectorAll("[data-db-rows] tr").length'),
  tbodyChildren: await evaluate('document.querySelector("[data-db-rows]")?.children.length'),
  tbodyTag: await evaluate('document.querySelector("[data-db-rows]")?.tagName'),
  tbodyHtmlSlice: await evaluate('document.querySelector("[data-db-rows]")?.innerHTML.slice(0, 160)'),
  effortEdit: await evaluate(`(() => {
    const input = document.querySelector('[data-db-rows] tr:first-child .demo-effort');
    if (!input) return 'sin input';
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(input, '10');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return {
      formula: document.querySelector('[data-db-rows] tr:first-child [data-formula]')?.textContent,
      aggregate: document.querySelector('[data-db-aggregate]')?.textContent,
    };
  })()`),
};
console.log(JSON.stringify(report, null, 2));
socket.close();
process.exit(0);

