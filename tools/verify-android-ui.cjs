/* Desktop smoke test of the Android JS bridge and the native offline asset policy. */
const path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const root=path.resolve(__dirname,'..'),out=path.join(root,'artifacts/verification');
if(process.versions.electron){
 const {app,BrowserWindow}=require('electron');app.disableHardwareAcceleration();app.setPath('userData',process.env.AURA_DATA);app.commandLine.appendSwitch('remote-debugging-port','9261');
 const java=fs.readFileSync(path.join(root,'android/app/src/main/java/app/aura/music/UiAssets.java'),'utf8');
 const policy=new Set([...java.match(/Arrays\.asList\(([\s\S]*?)\)\)\)/)[1].matchAll(/"([^"]+)"/g)].map(m=>m[1]));
 const server=http.createServer((req,res)=>{const name=new URL(req.url,'http://localhost').pathname.slice(1);if(!policy.has(name)){res.writeHead(403);res.end();return;}res.setHeader('Content-Type',name.endsWith('.html')?'text/html':name.endsWith('.css')?'text/css':name.endsWith('.svg')?'image/svg+xml':'application/javascript');res.end(fs.readFileSync(path.join(root,'ui',name)));});
 let win;app.whenReady().then(()=>new Promise(r=>server.listen(0,'127.0.0.1',r))).then(()=>{win=new BrowserWindow({show:false,width:390,height:844,webPreferences:{offscreen:true,contextIsolation:true,nodeIntegration:false,sandbox:true}});win.loadURL('about:blank');console.log('AURA_ANDROID_TEST_URL=http://127.0.0.1:'+server.address().port+'/index.html');});app.on('window-all-closed',()=>{server.close();app.quit();});
}else{
 const {spawn}=require('node:child_process'),{chromium}=require('playwright-core'),assert=require('node:assert/strict');
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 (async()=>{
  fs.mkdirSync(out,{recursive:true});const env={...process.env,AURA_DATA:fs.mkdtempSync(path.join(out,'android-ui-'))};delete env.ELECTRON_RUN_AS_NODE;
  const child=spawn(require('electron'),[__filename],{cwd:root,env,windowsHide:true,stdio:['ignore','pipe','pipe']});let log='',browser,url;child.stdout.on('data',b=>{log+=b;url=log.match(/AURA_ANDROID_TEST_URL=(\S+)/)?.[1];});child.stderr.on('data',b=>log+=b);
  const errors=[],checks=[];let page;
  try{
   for(let i=0;i<80;i++){if(child.exitCode!==null)throw Error(log);if(url){try{browser=await chromium.connectOverCDP('http://127.0.0.1:9261');break;}catch{}}await sleep(200);}assert.ok(browser,log);page=browser.contexts()[0].pages()[0];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{
    const state={platform:'android',tracks:[],playlists:[],externalTracks:[],resume:{},settings:{language:'ru',onboardingVersion:1,eq:Array(10).fill(0),volume:.8,repeat:'all',theme:'dark',accent:'#b89aff',visualizer:'bars',motion:true,smartImport:true,importMinDuration:30,remember:true}};
    window.AuraNative={background(){},request(id,action,json){let value=state;const p=JSON.parse(json);if(action==='settings')Object.assign(state.settings,p);if(action==='serverLibrary')value={title:'Android UI test',tracks:[],playlists:[],selectiveDownload:true};queueMicrotask(()=>window.__auraResolve(id,true,value));}};
   });
   // Reproduce the old native policy, then retry with the exact current policy.
   await page.route('**/server-ui.js',route=>route.fulfill({status:403,body:''}));await page.goto(url);await page.waitForSelector('#mobile-nav [data-route=transfer]');await page.locator('#mobile-nav [data-route=transfer]').click();await sleep(100);assert.equal(await page.locator('#server-url').count(),0);assert.equal(await page.evaluate(()=>typeof serverPanels),'undefined');checks.push('Old Android asset block reproduces the non-opening Share tab');
   await page.unroute('**/server-ui.js');errors.length=0;await page.reload();await page.waitForSelector('#mobile-nav [data-route=transfer]');await page.locator('#mobile-nav [data-route=transfer]').click();await page.waitForSelector('#server-url');assert.equal(await page.evaluate(()=>state.platform),'android');assert.equal(await page.locator('#host-port').count(),0);assert.equal(await page.locator('#server-token').count(),0);checks.push('Android bridge opens Share using the actual native asset policy, without desktop host controls or a key field');
   await page.locator('#server-url').fill('http://192.168.1.10:8787');await page.locator('[data-act=serverPreview]').click();await page.waitForFunction(()=>serverSession?.phase==='ready');await page.locator('[data-act=serverDownload]').click();await page.waitForFunction(()=>serverSession?.phase==='done');await page.locator('#mobile-nav [data-route=home]').click();await page.locator('#mobile-nav [data-route=transfer]').click();await page.waitForSelector('#server-url');assert.deepEqual(errors,[]);checks.push('Android transfer controls compare, complete and reopen correctly');
   fs.writeFileSync(path.join(out,'android-ui-results.json'),JSON.stringify({passed:true,deviceRuntimeTested:false,checks,errors},null,2));checks.forEach(s=>console.log('PASS:',s));
  }finally{await browser?.close();child.kill();fs.writeFileSync(path.join(out,'android-ui.log'),log);}
 })().catch(e=>{console.error(e);process.exitCode=1;});
}
