import { chromium } from 'playwright';
const [html,out,w,h]=process.argv.slice(2);
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await b.newPage({viewport:{width:+w,height:+h}});
await page.addInitScript(()=>{window.__manual=true;window.__benchmark=true;});
await page.goto('file://'+process.cwd()+'/'+html);
await page.waitForFunction(()=>window.ready,null,{polling:200,timeout:300000});
const at=[0,8.2,0,0];
for(const dy of [0,0.4,0.8,1.57,3.14,-1.57]){
 const r=await page.evaluate(([at,dy])=>{review.env(16.5,false);review.place(at[0],at[1],at[2]+dy);for(let i=0;i<6;i++)review.render(0.4);return review.cover();},[at,dy]);
 await page.screenshot({path:out+'/t'+dy+'.jpg'});console.log(dy,r);
}
await b.close();
