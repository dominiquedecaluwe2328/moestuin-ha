// Usage: node render_microgreens.js id [id ...]  (serve this folder on http://localhost:8777 first)
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', (e) => console.log('error:', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text()));
  for (const id of process.argv.slice(2)) {
    await p.goto(`http://localhost:8777/microgreens.html?id=${id}`);
    await p.waitForFunction('window.done', null, { timeout: 40000 });
    await p.screenshot({ path: path.join(__dirname, 'out', `mg_${id}.png`) });
  }
  await b.close();
})();
