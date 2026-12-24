const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:1280,height:720}});
p.on('console',m=>console.log('console:',m.text())); p.on('pageerror',e=>console.log('err:',e.message));
await p.goto('http://localhost:8777/'+process.argv[2]+'.html');await p.waitForFunction('window.done',null,{timeout:60000});
await p.screenshot({path:require('path').join(__dirname,'out',process.argv[2]+'.png')});await b.close();})();
