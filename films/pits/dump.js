const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+process.argv[2]);await p.waitForTimeout(500);
const e=await p.evaluate(()=>window.SFXEV); require('fs').writeFileSync(process.argv[3],JSON.stringify(e));await b.close();})();
