const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('file://'+__dirname+'/grass.html');await p.waitForTimeout(300);
await p.evaluate(()=>{render(14.9); const w=document.getElementById("w"); let s=w.innerHTML;
  s+=`<rect x="110" y="1380" width="860" height="230" rx="46" fill="#0a0b12" stroke="#2c3142" stroke-width="4"/>`;
  s+=T_(540,1483,"EVERYONE WANTS",74,{c:"#eef0f6",f:"Inter,sans-serif",w:900,ls:2});
  s+=T_(540,1575,"SOMETHING ELSE",78,{c:"#ffcf8a",f:"Inter,sans-serif",w:900,ls:1});
  w.innerHTML=s;});
await p.screenshot({path:__dirname+'/robinsmedia_never_enough_cover.jpg',type:'jpeg',quality:93});await b.close();})();
