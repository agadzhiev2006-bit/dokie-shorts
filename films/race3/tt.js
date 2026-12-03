const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+process.argv[2]);await p.waitForTimeout(800);
let t0=Date.now(); await p.evaluate(()=>render(4)); console.log('render',Date.now()-t0);
t0=Date.now(); await p.evaluate(()=>{document.getElementById('c').style.filter='none'}); await p.screenshot({path:'/tmp/x.jpg',type:'jpeg',timeout:60000}); console.log('shot nofilter',Date.now()-t0);
t0=Date.now(); await p.evaluate(()=>render(4)); await p.screenshot({path:'/tmp/x2.jpg',type:'jpeg',timeout:90000}); console.log('shot filter',Date.now()-t0);
await b.close();})();
