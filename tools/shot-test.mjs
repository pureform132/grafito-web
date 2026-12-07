import { connect, sleep } from './lib.mjs';
import { writeFileSync } from 'node:fs';

const cdp = await connect();
await cdp.send('Runtime.enable');
await cdp.send('Page.enable');
await cdp.send('Emulation.setDeviceMetricsOverride', {
  width: 1440,
  height: 900,
  deviceScaleFactor: 2,
  mobile: false,
});
await sleep(900);
const info = await cdp.evaluate('({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio, app: Boolean(document.querySelector(".app")), text: document.body.innerText.slice(0, 80) })');
const shot = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true });
writeFileSync('shot-test.png', Buffer.from(shot.data, 'base64'));
console.log(JSON.stringify(info, null, 2));
cdp.socket.close();
process.exit(0);
