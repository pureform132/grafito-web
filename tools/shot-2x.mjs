import { connect, sleep } from './lib.mjs';
import { writeFileSync } from 'node:fs';

const cdp = await connect();
await cdp.send('Runtime.enable');
await cdp.send('Page.enable');
// Find the browser window and resize it to 1440x900 DIP.
const version = await cdp.send('Browser.getVersion').catch(() => null);
const targets = await (await fetch('http://127.0.0.1:9227/json')).json();
const page = targets.find((t) => t.type === 'page');
try {
  const win = await cdp.send('Browser.getWindowForTarget', { targetId: page.id });
  await cdp.send('Browser.setWindowBounds', { windowId: win.windowId, bounds: { width: 1440, height: 900 } });
  await sleep(1200);
} catch (error) {
  console.log('resize-failed', error.message);
}
const info = await cdp.evaluate('({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio })');
const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
writeFileSync('shot-2x.png', Buffer.from(shot.data, 'base64'));
console.log(JSON.stringify({ info, version: version?.product }, null, 2));
cdp.socket.close();
process.exit(0);
