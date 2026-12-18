// node tools/frames.mjs W H outprefix p1 p2 ...   (p may be "room:Name")
import { chromium } from 'playwright';
import fs from 'node:fs';
const [W,H,out,...ps]=process.argv.slice(2);
const b = await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page = await b.newPage({ viewport: { width: +W, height: +H } });
page.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 400)));
await page.addInitScript(() => { window.__manual = true; window.__benchmark = true; }); if(process.env.NOPLATES) await page.addInitScript(()=>{window.__noplates=true}); if(process.env.RAIL) await page.addInitScript((r)=>{window.__rail=r}, +process.env.RAIL); if(process.env.FOV) await page.addInitScript((r)=>{window.__fov=r}, +process.env.FOV);
await page.goto('file://'+process.cwd()+'/'+(process.env.HTML||'dist/index.html'));
await page.waitForFunction(() => window.ready, null, { polling: 200, timeout: 300000 });
for (const p of ps){
  const d=await page.evaluate(async (p)=>{review.env(+(window.HOUR||16.5),false);
    if(p.startsWith('room:')){review.jump(p.slice(5));for(let i=0;i<3;i++)review.render(0.3);}
    else if(p.startsWith('pose:')){review.place(...p.slice(5).split(',').map(Number));for(let i=0;i<3;i++)review.render(0.3);}
    else {for(let i=0;i<3;i++)review.step(+p,20);}
    return document.querySelector('canvas').toDataURL('image/jpeg',0.9).split(',')[1];},p);
  fs.writeFileSync(out+p.replace(/[^\w.]/g,'_')+'.jpg',Buffer.from(d,'base64'));
}
await b.close();
