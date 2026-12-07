// Drives the landing page in a headless browser and checks every demo.
const PORT = process.env.CDP_PORT || 9228;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function target() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const page = list.find((entry) => entry.type === 'page' && entry.url.includes('4173')) || list.find((entry) => entry.type === 'page' && entry.webSocketDebuggerUrl);
      if (page) return page;
    } catch {}
    await sleep(250);
  }
  throw new Error('Sin objetivo CDP');
}

const page = await target();
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});
let messageId = 0;
const pending = new Map();
const errors = [];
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
    errors.push(payload.params.exceptionDetails?.exception?.description || payload.params.exceptionDetails?.text);
  }
  if (payload.method === 'Runtime.consoleAPICalled' && payload.params.type === 'error') {
    errors.push('[console] ' + payload.params.args.map((arg) => arg.value || arg.description || '').join(' '));
  }
});
function send(method, params = {}) {
  messageId += 1;
  const id = messageId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}
async function click(selector) {
  return evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return 'sin elemento'; el.click(); return 'ok'; })()`);
}

await send('Runtime.enable');
await sleep(500);
const report = {};

report.title = await evaluate('document.title');
report.h1 = await evaluate('document.querySelector("h1")?.innerText');
report.rows = await evaluate('document.querySelectorAll("[data-db-rows] tr").length');
report.aggregate = await evaluate('document.querySelector("[data-db-aggregate]")?.textContent');

// Editar el esfuerzo de la primera fila y comprobar fÃ³rmula + total.
report.effortEdit = await evaluate(`(() => {
  const input = document.querySelector('[data-db-rows] tr:first-child .demo-effort');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(input, '10');
  input.dispatchEvent(new Event('input', { bubbles: true }));
  return {
    formula: document.querySelector('[data-db-rows] tr:first-child [data-formula]')?.textContent,
    aggregate: document.querySelector('[data-db-aggregate]')?.textContent,
  };
})()`);

// Cambiar a tablero.
await click('[data-db-view="board"]');
await sleep(250);
report.board = {
  active: await evaluate('document.querySelector("[data-db-panel=\\"board\\"]")?.classList.contains("is-active")'),
  columns: await evaluate('document.querySelectorAll(".demo-board__col").length'),
  cards: await evaluate('document.querySelectorAll(".demo-board__card").length'),
};

// Cambiar a grÃ¡fico.
await click('[data-db-view="chart"]');
await sleep(650);
report.chart = {
  rows: await evaluate('document.querySelectorAll(".demo-chart__row").length'),
  widths: await evaluate('[...document.querySelectorAll(".demo-chart__bar")].map((b) => b.style.width)'),
};

// AÃ±adir una tarea.
await click('[data-db-view="table"]');
await sleep(200);
await click('[data-db-add]');
await sleep(250);
report.addedRows = await evaluate('document.querySelectorAll("[data-db-rows] tr").length');

// Lienzo.
await click('[data-demo-tab="canvas"]');
await sleep(300);
report.canvas = {
  active: await evaluate('document.querySelector("[data-demo-panel=\\"canvas\\"]")?.classList.contains("is-active")'),
  nodes: await evaluate('document.querySelectorAll(".mini-node").length'),
  edges: await evaluate('document.querySelectorAll(".mini-edge").length'),
};
report.addNote = await evaluate(`(() => {
  document.querySelector('[data-canvas-add]')?.click();
  return document.querySelectorAll('.mini-node').length;
})()`);
await sleep(150);
// Mover la primera nota con un gesto de puntero.
report.drag = await evaluate(`(() => {
  const node = document.querySelector('.mini-node');
  const rect = node.getBoundingClientRect();
  const before = { left: node.style.left, top: node.style.top };
  node.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: rect.left + 30, clientY: rect.top + 30, button: 0, pointerId: 7 }));
  window.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: rect.left + 90, clientY: rect.top + 70, buttons: 1, pointerId: 7 }));
  window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: rect.left + 90, clientY: rect.top + 70, button: 0, pointerId: 7 }));
  return { before, after: { left: node.style.left, top: node.style.top } };
})()`);
// Conectar con el botÃ³n + dos clics.
await click('[data-canvas-connect-mode]');
await sleep(100);
report.connect = await evaluate(`(() => {
  const nodes = [...document.querySelectorAll('.mini-node')];
  const before = document.querySelectorAll('.mini-edge').length;
  nodes[0].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 8 }));
  nodes[2].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 8 }));
  return { before, after: document.querySelectorAll('.mini-edge').length };
})()`);
report.errors = errors.slice(0, 10);
console.log(JSON.stringify(report, null, 2));
socket.close();
process.exit(0);

