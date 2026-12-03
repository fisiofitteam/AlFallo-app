/**
 * Authentic application UI captured with mobile Safari-sized Chrome emulation.
 * These are visual-review candidates, not Xcode/simulator captures. Generate
 * actual iOS simulator screenshots before final App Store submission if needed.
 * Uses only the isolated App Review demo account and no real customer data.
 */
const fs=require('node:fs');
const path=require('node:path');
const {PrismaClient}=require('@prisma/client');
const db=new PrismaClient();
const root=path.resolve(__dirname,'../..');
const cred=JSON.parse(fs.readFileSync(path.join(root,'.app-review-demo-credentials.json'),'utf8'));
const puppeteer=require('/Users/ales/.npm/_npx/4b4c857f6efdfb61/node_modules/puppeteer');
const out=path.join(root,'appstore-review-assets');
fs.mkdirSync(out,{recursive:true});
const ROOT_URL='https://al-fallo-app.vercel.app';
(async()=>{
 const demo=await db.client.findUniqueOrThrow({where:{email:cred.email},select:{id:true,status:true,plans:{select:{id:true}}}});
 if(demo.status!=='app_review_demo'||demo.plans.length===0)throw Error('Not a valid isolated review client');
 const browser=await puppeteer.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-first-run','--no-default-browser-check','--disable-extensions'],defaultViewport:{width:393,height:852,deviceScaleFactor:3,isMobile:true,hasTouch:true}});
 try{
  const page=await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1');
  await page.goto(ROOT_URL+'/cliente/login',{waitUntil:'networkidle2',timeout:45000});
  await page.type('input[name="email"]',cred.email,{delay:5});
  await page.type('input[name="password"]',cred.password,{delay:4});
  await Promise.all([page.waitForNavigation({waitUntil:'networkidle2',timeout:45000}),page.click('button[type="submit"]')]);
  if(!page.url().includes('/cliente')||page.url().includes('/login'))throw Error('Could not authenticate demo client');
  const views=[
   ['01-Inicio','/cliente'],
   ['02-Mi-plan','/cliente/plan'],
   ['03-Plan-detalle','/cliente/plan?id='+encodeURIComponent(demo.plans[0].id)],
   ['04-Progreso','/cliente/progreso'],
   ['05-Check-in','/cliente/checkin'],
   ['06-Comunidad','/cliente/comunidad'],
   ['07-Recetas','/cliente/recetas'],
  ];
  const done=[];
  for(const [name,uri] of views){
    const response=await page.goto(ROOT_URL+uri,{waitUntil:'networkidle2',timeout:45000});
    await new Promise(r=>setTimeout(r,450));
    if(!response?.ok())throw Error('HTTP '+response?.status()+' for '+uri);
    const text=await page.evaluate(()=>document.body.innerText);
    if(text.includes('QA aislamiento')||text.includes('correo de')||text.includes('C/ Doña Liduvina'))throw Error('Unexpected non-demo contents in '+name);
    const filename=path.join(out,name+'.png');
    await page.screenshot({path:filename,fullPage:false});
    const dim=await page.evaluate(()=>({w:window.innerWidth,h:window.innerHeight}));
    done.push({file:name+'.png',bytes:fs.statSync(filename).size,viewport:dim});
  }
  fs.writeFileSync(path.join(out,'README.txt'),'Capturas de INTERFAZ WEB MÓVIL con datos 100% ficticios de la cuenta demo de App Review. Preparadas para revisión visual. No son capturas nativas del simulador de Xcode. Validar visualmente antes de subir a App Store Connect.\n');
  console.log('APP_REVIEW_MOBILE_PREVIEWS_OK',JSON.stringify({count:done.length,files:done,realCustomerData:false}));
 }finally{await browser.close()}
})().catch(err=>{console.error('SCREENSHOT_QA_FAILED',err.message);process.exitCode=1}).finally(()=>db.$disconnect());
