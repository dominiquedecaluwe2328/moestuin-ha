const { chromium } = require('playwright'); const fs = require('fs');
(async()=>{ const [dir, ...names] = process.argv.slice(2); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 540 } });
for (const n of names) { await p.setContent(`<body style="margin:0"><img src="data:image/svg+xml;base64,${fs.readFileSync(dir+'/'+n+'.svg').toString('base64')}" width="960" height="540"></body>`); await p.waitForFunction(() => document.images[0].complete); await p.waitForTimeout(1200); await p.screenshot({ path: `${dir}/${n}.png` }); }
await b.close(); })();
