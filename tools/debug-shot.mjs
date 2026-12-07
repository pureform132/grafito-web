import { connect, sleep } from './lib.mjs';
import { writeFileSync } from 'node:fs';

const cdp = await connect();
await cdp.send('Runtime.enable');
await cdp.send('Page.enable');
const before = {
  text: await cdp.evaluate('document.body.innerText.slice(0, 200)'),
  app: await cdp.evaluate('Boolean(document.querySelector(".app"))'),
  size: await cdp.evaluate('({ w: window.innerWidth, h: window.innerHeight, dpr: window.devicePixelRatio })'),
};
await cdp.send('Emulation.clearDeviceMetricsOverride');
await sleep(700);
const after = {
  size: await cdp.evaluate('({ w: window.innerWidth, h: window.innerHeight, dpr: window.devicePixelRatio })'),
  app: await cdp.evaluate('Boolean(document.querySelector(".app"))'),
};
const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
writeFileSync(process.argv[2] || 'debug.png', Buffer.from(shot.data, 'base64'));
console.log(JSON.stringify({ before, after }, null, 2));
cdp.socket.close();
process.exit(0);
