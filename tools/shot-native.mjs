import { connect, sleep } from './lib.mjs';
import { writeFileSync } from 'node:fs';

const cdp = await connect();
await cdp.send('Runtime.enable');
await cdp.send('Page.enable');
await cdp.send('Emulation.clearDeviceMetricsOverride');
try {
  await cdp.send('Page.bringToFront');
} catch (error) {
  console.log('bringToFront', error.message);
}
try {
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
} catch {}
await sleep(1000);
const info = await cdp.evaluate('({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio, active: document.hasFocus() })');
const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
writeFileSync('shot-native.png', Buffer.from(shot.data, 'base64'));
console.log(JSON.stringify(info));
cdp.socket.close();
process.exit(0);
