const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+process.argv[2]);await p.waitForTimeout(500);
const e=await p.evaluate(()=>({ev:window.SFXEV,key:window.KEY})); require('fs').writeFileSync(process.argv[3],JSON.stringify(e));console.log(JSON.stringify(e.key));await b.close();})();
