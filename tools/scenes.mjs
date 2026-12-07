// Captures every marketing screenshot from the running GRAFITO app.
import { boot, sleep } from './lib.mjs';

const out = process.argv[2] || '.';
const cdp = await boot();
const report = {};

const openPage = async (title) => {
  await cdp.evaluate(`(() => {
    const row = [...document.querySelectorAll('.sb-row')].find((node) => node.textContent.includes(${JSON.stringify(title)}));
    row?.click();
    return Boolean(row);
  })()`);
  await sleep(750);
};

const clickText = async (selector, text) => {
  const result = await cdp.evaluate(`(() => {
    const node = [...document.querySelectorAll(${JSON.stringify(selector)})].find((entry) => entry.textContent.includes(${JSON.stringify(text)}));
    if (!node) return 'sin coincidencia';
    node.click();
    return 'ok';
  })()`);
  await sleep(650);
  return result;
};

const setTheme = async (theme) => {
  await cdp.evaluate(`(() => {
    const current = document.documentElement.dataset.theme;
    if (current !== ${JSON.stringify(theme)}) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'L', ctrlKey: true, shiftKey: true, bubbles: true }));
    }
  })()`);
  await sleep(550);
};

const pressEscape = async () => {
  await cdp.evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
  await sleep(400);
};

// A. Welcome page, light + dark.
await setTheme('light');
await openPage('Bienvenido a GRAFITO');
await cdp.shot(`${out}/assets/screenshots/welcome-light.png`);
report.welcomeLight = true;
await setTheme('dark');
await cdp.shot(`${out}/assets/screenshots/welcome-dark.png`);
await setTheme('light');

// B. Database board view.
await clickText('.db-view-tab__label', 'Tablero');
await cdp.shot(`${out}/assets/screenshots/tasks-board.png`);
report.board = true;
await clickText('.db-view-tab__label', 'Tabla');

// C. Library gallery.
await openPage('Biblioteca');
await clickText('.db-view-tab__label', 'Galería');
await cdp.shot(`${out}/assets/screenshots/library-gallery.png`);
report.gallery = true;

// D. Canvas with real files dropped in.
await cdp.evaluate(`(() => {
  const row = [...document.querySelectorAll('.sb-row--canvas')][0];
  row?.click();
  return Boolean(row);
})()`);
await sleep(800);
report.canvasFiles = await cdp.evaluate(`(() => {
  const canvas = document.querySelector('.canvas');
  if (!canvas) return 'sin lienzo';
  const dt = new DataTransfer();
  dt.items.add(new File(['Ideas para el cuaderno: lienzo infinito, archivos y conexiones.'], 'notas-del-proyecto.txt', { type: 'text/plain' }));
  const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAKUlEQVR42u3NMQEAAAgDoP7/tC0ewgE1qNgO47Is+7qU+YYKzWJUjE6MAT8BAAGrJACyAAAAAElFTkSuQmCC'), (c) => c.charCodeAt(0));
  dt.items.add(new File([png], 'trazo.png', { type: 'image/png' }));
  const rect = canvas.getBoundingClientRect();
  canvas.dispatchEvent(new DragEvent('dragenter', { bubbles: true, clientX: rect.left + 520, clientY: rect.top + 260, dataTransfer: dt }));
  canvas.dispatchEvent(new DragEvent('drop', { bubbles: true, clientX: rect.left + 520, clientY: rect.top + 260, dataTransfer: dt }));
  return 'ok';
})()`);
await sleep(1600);
await cdp.shot(`${out}/assets/screenshots/canvas.png`);
report.canvas = true;

// E. Comments drawer on the welcome page.
await openPage('Bienvenido a GRAFITO');
await clickText('.page-tool', 'Comentarios');
await cdp.shot(`${out}/assets/screenshots/comments.png`);
report.comments = true;
await pressEscape();

// F. Search palette.
await cdp.evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))`);
await sleep(500);
await cdp.evaluate(`(() => {
  const input = document.querySelector('.search-palette input, .search input, .palette input');
  if (!input) return 'sin input';
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(input, 'lienzo');
  input.dispatchEvent(new Event('input', { bubbles: true }));
  return 'ok';
})()`);
await sleep(600);
await cdp.shot(`${out}/assets/screenshots/search.png`);
report.search = true;
await pressEscape();

// G. Settings, people + retention section.
await cdp.evaluate(`document.querySelector('[title="Ajustes"]')?.click()`);
await sleep(600);
await clickText('.settings-nav__item', 'Espacio');
await cdp.shot(`${out}/assets/screenshots/settings.png`);
report.settings = true;
await pressEscape();

console.log(JSON.stringify(report, null, 2));
cdp.socket.close();
process.exit(0);
