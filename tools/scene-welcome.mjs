// Scene 1: the welcome page, light and dark.
import { boot, sleep } from './lib.mjs';

const cdp = await boot();
const out = process.argv[2] || '.';
const report = {};

report.open = await cdp.evaluate(`(() => {
  const row = [...document.querySelectorAll('.sb-row')].find((node) => node.textContent.includes('Bienvenido a GRAFITO'));
  row?.click();
  return Boolean(row);
})()`);
await sleep(900);
// Make sure the theme is light for the first shot.
await cdp.evaluate(`(() => {
  if (document.documentElement.dataset.theme !== 'light') {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'L', ctrlKey: true, shiftKey: true, bubbles: true }));
  }
})()`);
await sleep(700);
report.light = await cdp.shot(`${out}/assets/screenshots/welcome-light.png`);
report.theme = await cdp.evaluate('document.documentElement.dataset.theme');

await cdp.evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'L', ctrlKey: true, shiftKey: true, bubbles: true }))`);
await sleep(700);
report.dark = await cdp.shot(`${out}/assets/screenshots/welcome-dark.png`);

// Back to light so the next scene starts clean.
await cdp.evaluate(`(() => {
  if (document.documentElement.dataset.theme !== 'light') {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'L', ctrlKey: true, shiftKey: true, bubbles: true }));
  }
})()`);
await sleep(500);
console.log(JSON.stringify(report, null, 2));
cdp.socket.close();
process.exit(0);
