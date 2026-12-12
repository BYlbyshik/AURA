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
    const state={platform:'android',tracks:[],playlists:[],externalTracks:[],resume:{},settings:{language:'ru',onboardingVersion:1,eq:Array(10).fill(0),volume:.8,repeat:'all',theme:'dark',accent:'#b89aff',visualizer:'bars',visualResponse:'ambient',motion:true,smartImport:true,importMinDuration:30,remember:true}};
    state.visualizerAccess={granted:false,active:false,reason:'idle'};
    window.AuraNative={background(){},request(id,action,json){let value=state;const p=JSON.parse(json);if(action==='settings')Object.assign(state.settings,p);if(action==='requestVisualizerAccess'){state.visualizerAccess={granted:true,active:false,reason:'idle'};value=state.visualizerAccess;}if(action==='visualActivity')value=state.visualizerAccess;if(action==='serverLibrary')value={title:'Android UI test',tracks:[],playlists:[],selectiveDownload:true};queueMicrotask(()=>window.__auraResolve(id,true,value));}};
   });
   // Reproduce the old native policy, then retry with the exact current policy.
   await page.route('**/server-ui.js',route=>route.fulfill({status:403,body:''}));await page.goto(url);await page.waitForSelector('#mobile-nav [data-route=transfer]');await page.locator('#mobile-nav [data-route=transfer]').click();await sleep(100);assert.equal(await page.locator('#server-url').count(),0);assert.equal(await page.evaluate(()=>typeof serverPanels),'undefined');checks.push('Old Android asset block reproduces the non-opening Share tab');
   await page.unroute('**/server-ui.js');errors.length=0;await page.reload();await page.waitForSelector('#mobile-nav [data-route=transfer]');await page.locator('#mobile-nav [data-route=transfer]').click();await page.waitForSelector('#server-url');assert.equal(await page.evaluate(()=>state.platform),'android');assert.equal(await page.locator('#host-port').count(),0);assert.equal(await page.locator('#server-token').count(),0);checks.push('Android bridge opens Share using the actual native asset policy, without desktop host controls or a key field');
   await page.locator('#server-url').fill('http://192.168.1.10:8787');await page.locator('[data-act=serverPreview]').click();await page.waitForFunction(()=>serverSession?.phase==='ready');await page.locator('[data-act=serverDownload]').click();await page.waitForFunction(()=>serverSession?.phase==='done');await page.locator('#mobile-nav [data-route=home]').click();await page.locator('#mobile-nav [data-route=transfer]').click();await page.waitForSelector('#server-url');assert.deepEqual(errors,[]);checks.push('Android transfer controls compare, complete and reopen correctly');
   await page.evaluate(()=>navigate('settings'));assert.equal(await page.locator('[data-setting=visualResponse]').inputValue(),'ambient');await page.locator('[data-setting=visualResponse]').selectOption('reactive');await page.waitForSelector('[data-act=requestVisualizerAccess]');await page.locator('[data-act=requestVisualizerAccess]').click();await page.waitForFunction(()=>state.visualizerAccess?.granted===true);assert.equal(await page.locator('[data-act=requestVisualizerAccess]').count(),0);
   const nativeFrames=await page.evaluate(()=>{const buffer=window.AuraSpectrum.bands,bands=Array(72).fill(0);bands[30]=255;for(let i=0;i<100;i++)window.__auraEvent({type:'spectrum',data:{bands}});return {sameBuffer:buffer===window.AuraSpectrum.bands,peak:buffer[30],silence:buffer[5],active:window.AuraSpectrum.active};});assert.deepEqual(nativeFrames,{sameBuffer:true,peak:1,silence:0,active:true});await page.locator('[data-setting=visualResponse]').selectOption('ambient');await page.waitForFunction(()=>state.settings.visualResponse==='ambient');await page.evaluate(()=>navigate('transfer'));checks.push('Android offers ambient and reactive modes, explicit audio permission access and reusable native spectrum buffers');
   const progress=await page.evaluate(async()=>{
    serverSession={phase:'downloading',busy:true,current:0,total:1000000000};paintServerStatus();
    const result=document.querySelector('#server-result'),card=result.firstElementChild,signal=card.querySelector('.server-signal'),meter=card.querySelector('.sync-meter'),bar=meter.firstElementChild,counter=card.querySelector('.sync-bytes');
    const height=card.getBoundingClientRect().height,scroll=document.scrollingElement.scrollTop;let replacements=0,barChanges=0;
    const rootObserver=new MutationObserver(records=>replacements+=records.length);rootObserver.observe(result,{childList:true});
    const barObserver=new MutationObserver(records=>barChanges+=records.length);barObserver.observe(bar,{attributes:true,attributeFilter:['style']});
    for(let i=1;i<=200;i++)window.__auraEvent({type:'transferProgress',data:{phase:'downloading',current:i*1000000,total:1000000000}});
    await new Promise(r=>setTimeout(r,350));rootObserver.disconnect();barObserver.disconnect();
    return {sameCard:result.firstElementChild===card,sameSignal:card.querySelector('.server-signal')===signal,sameMeter:card.querySelector('.sync-meter')===meter,sameBar:meter.firstElementChild===bar,sameCounter:card.querySelector('.sync-bytes')===counter,replacements,barChanges,percent:meter.getAttribute('aria-valuenow'),width:bar.style.width,bytes:counter?.textContent,expected:fmtBytes(200000000)+' / '+fmtBytes(1000000000),heightChange:Math.abs(card.getBoundingClientRect().height-height),scrollChange:Math.abs(document.scrollingElement.scrollTop-scroll)};
   });
   assert.equal(progress.sameCard,true,'Progress must not recreate its animated card');assert.equal(progress.sameSignal,true);assert.equal(progress.sameMeter,true);assert.equal(progress.sameBar,true);assert.equal(progress.sameCounter,true);assert.equal(progress.replacements,0);assert.ok(progress.barChanges<=2,'Burst must be coalesced');assert.equal(progress.percent,'20');assert.equal(progress.width,'20%');assert.equal(progress.bytes,progress.expected);assert.ok(progress.heightChange<.5,'Counter must not move the layout');assert.ok(progress.scrollChange<.5);checks.push('200 rapid byte events keep card, signal, meter and counter nodes in place with a coalesced latest value and stable layout');
   const transitions=await page.evaluate(async()=>{
    serverSession={phase:'downloading',busy:true,current:0,total:0};paintServerStatus();const meter=document.querySelector('.sync-meter'),bar=meter.firstElementChild;
    const unknown=meter.classList.contains('indeterminate')&&!meter.hasAttribute('aria-valuenow');
    window.__auraEvent({type:'transferProgress',data:{phase:'downloading',current:250,total:1000}});await new Promise(r=>setTimeout(r,300));
    const known=meter===document.querySelector('.sync-meter')&&!meter.classList.contains('indeterminate')&&meter.getAttribute('aria-valuenow')==='25';
    window.__auraEvent({type:'transferProgress',data:{phase:'downloading',current:1000,total:1000}});
    const complete=bar.style.width==='100%'&&meter.getAttribute('aria-valuenow')==='100';
    window.__auraEvent({type:'transferProgress',data:{phase:'importing'}});const importing=document.querySelector('.server-status');await new Promise(r=>setTimeout(r,350));
    return {unknown,known,complete,phase:importing.dataset.phase,stableImporting:document.querySelector('.server-status')===importing};
   });assert.deepEqual(transitions,{unknown:true,known:true,complete:true,phase:'importing',stableImporting:true});checks.push('Unknown totals become determinate without replacing the meter; completion paints immediately and pending progress never overwrites the next stage');
   fs.writeFileSync(path.join(out,'android-ui-results.json'),JSON.stringify({passed:true,deviceRuntimeTested:false,checks,errors},null,2));checks.forEach(s=>console.log('PASS:',s));
  }finally{await browser?.close();child.kill();fs.writeFileSync(path.join(out,'android-ui.log'),log);}
 })().catch(e=>{console.error(e);process.exitCode=1;});
}
