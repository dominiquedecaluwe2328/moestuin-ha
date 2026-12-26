// node rasterize.js DIR WIDTH HEIGHT name [name ...]  -> DIR/name.png for every DIR/name.svg (used by make_pictures.py)
const { chromium } = require("playwright");
const fs = require("fs");
(async () => {
  const [dir, w, h, ...names] = process.argv.slice(2);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: +w, height: +h } });
  for (const n of names) {
    const data = fs.readFileSync(`${dir}/${n}.svg`).toString("base64");
    await page.setContent(`<body style="margin:0"><img src="data:image/svg+xml;base64,${data}" width="${w}" height="${h}"></body>`);
    await page.waitForFunction(() => document.images[0].complete);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${dir}/${n}.png` });
  }
  await browser.close();
})();
