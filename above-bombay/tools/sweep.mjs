import { chromium } from 'playwright';
import fs from 'node:fs';
const [W,H,ref,from,to,step]=process.argv.slice(2);
const b = await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page = await b.newPage({ viewport: { width: +W, height: +H } });
await page.addInitScript(() => { window.__manual = true; window.__benchmark = true; });
await page.goto('file://'+process.cwd()+'/dist/index.html');
await page.waitForFunction(() => window.ready, null, { polling: 200, timeout: 300000 });
const refData='data:image/jpeg;base64,'+fs.readFileSync(ref).toString('base64');
const res = await page.evaluate(async ({refData,from,to,step})=>{
  const im=new Image();im.src=refData;await im.decode();
  const c=document.createElement('canvas');c.width=96;c.height=Math.round(96*innerHeight/innerWidth);const x=c.getContext('2d',{willReadFrequently:true});
  const g=(src)=>{x.drawImage(src,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height).data;const o=[];for(let i=0;i<d.length;i+=4)o.push(d[i]+d[i+1]+d[i+2]);return o};
  const R=g(im);const out=[];
  review.env(16.5,false);
  for(let p=+from;p<=+to+1e-9;p+=+step){review.step(p,20);const A=g(document.querySelector('canvas'));let e=0;for(let i=0;i<A.length;i++)e+=Math.abs(A[i]-R[i]);out.push([+p.toFixed(3),Math.round(e/A.length)]);}
  return out;},{refData,from,to,step});
res.sort((a,b)=>a[1]-b[1]);console.log(ref.split('/').slice(-2).join('/'),JSON.stringify(res.slice(0,4)));
await b.close();
