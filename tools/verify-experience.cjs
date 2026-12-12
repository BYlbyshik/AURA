const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{chromium}=require('playwright-core');
const {Library}=require('../desktop/library.cjs'),{createLanServer}=require('../desktop/lan-server.cjs');
const root=path.resolve(__dirname,'..'),out=path.join(root,'artifacts/verification'),screens=process.env.AURA_SCREENSHOT_DIR||path.join(root,'docs/telegram/ru');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 await fs.mkdir(screens,{recursive:true});const profile=await fs.mkdtemp(path.join(out,'experience-')),remote=new Library(path.join(profile,'remote'));
 remote.mutate('settings',{smartImport:false,importMinDuration:0,importSkipUnknown:false});
 for(const name of ['First Light.flac','Transient.wav'])await remote.importFile(path.join(root,'artifacts/fixtures',name));
 remote.mutate('createPlaylist',{title:'Свет после полуночи',description:'Музыка рядом',trackIds:remote.db.tracks.map(t=>t.id)});
 const host=createLanServer(remote),requests=[];host.on('request',req=>requests.push(req.method+' '+req.url));await new Promise(r=>host.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+host.address().port;
 const env={...process.env,AURA_DATA:path.join(profile,'client'),AURA_TEST_PORT:'9258',AURA_HEADLESS:'1'};delete env.ELECTRON_RUN_AS_NODE;
 const child=spawn(process.env.AURA_VERIFY_EXE||require('electron'),[root],{cwd:root,env,windowsHide:true,stdio:['ignore','pipe','pipe']});let log='',browser,page;const errors=[],checks=[],geometry=[];child.stderr.on('data',b=>log+=b);
 const pass=s=>{checks.push(s);console.log('PASS:',s);};
 try{
  for(let i=0;i<80;i++){try{browser=await chromium.connectOverCDP('http://127.0.0.1:9258');break;}catch{if(child.exitCode!==null)throw Error(log);await sleep(200);}}assert.ok(browser);page=browser.contexts()[0].pages()[0];page.on('pageerror',e=>errors.push(e.message));
  await page.waitForSelector('#onboarding-root');await page.locator('[data-act=setupNext]').click();await page.locator('[data-act=setupNext]').click();await page.locator('[data-act=setupFinish]').click();await page.waitForSelector('#onboarding-root',{state:'detached'});
  await page.evaluate(async()=>{merge(await run('settings',{language:'ru',smartImport:false,importMinDuration:0,importSkipUnknown:false}));});
  await page.evaluate(async files=>{await window.aura.call('testImport',{paths:files});merge(await run('state'));merge(await run('createPlaylist',{title:'После полуночи',description:'Только музыка. Только ваше.',trackIds:state.tracks.map(t=>t.id)}));},['First Light.flac','Night Drive.wav'].map(n=>path.join(root,'artifacts/fixtures',n)));
  async function shot(name){await sleep(500);await page.evaluate(()=>document.querySelector('#toasts').innerHTML='');const bytes=await page.evaluate(()=>window.aura.call('testScreenshot',{width:innerWidth,height:innerHeight}));await fs.writeFile(path.join(screens,name+'.png'),Buffer.from(bytes,'base64'));}
  await page.evaluate(async()=>{navigate('home');const id=state.tracks.find(t=>t.ext==='flac').id;await startQueue([id],id);audio.loop=true;});await shot('01-home');await page.evaluate(()=>navigate('library'));await shot('02-library');
  await page.evaluate(()=>nowPlaying());
  for(const viewport of [{width:1440,height:940},{width:860,height:620},{width:390,height:844},{width:320,height:568},{width:844,height:480}]){
   await page.evaluate(v=>window.aura.call('testResize',v),viewport);await sleep(350);
   const g=await page.evaluate(()=>{const canvas=document.querySelector('#room-canvas').getBoundingClientRect(),cover=document.querySelector('#room-cover').getBoundingClientRect(),caption=document.querySelector('.room-caption').getBoundingClientRect();return {field:{x:canvas.x,y:canvas.y,w:canvas.width,h:canvas.height},cover:{x:cover.x,y:cover.y,w:cover.width,h:cover.height},captionY:caption.y,overflow:document.querySelector('#wave-room').scrollWidth>innerWidth};});
   assert.ok(Math.abs(g.field.w-g.field.h)<1);assert.ok(Math.abs(g.cover.x+g.cover.w/2-g.field.x-g.field.w/2)<1);assert.ok(Math.abs(g.cover.y+g.cover.h/2-g.field.y-g.field.h/2)<1);assert.ok(g.captionY>=g.field.y+g.field.h);assert.equal(g.overflow,false);geometry.push({viewport,...g});
   if(viewport.width===390)await shot('05-mobile-listening');
  }
  pass('Full spectrum owns a square responsive field clear of captions at five viewport sizes, including landscape');
  await page.evaluate(()=>window.aura.call('testResize',{width:1440,height:940}));await shot('03-listening');await page.evaluate(()=>{closeRoom();audio.pause();navigate('transfer');});assert.equal(await page.locator('#server-token').count(),0);
  await page.locator('#server-url').fill('http://127.0.0.1:1');await page.locator('[data-act=serverPreview]').click();await page.waitForFunction(()=>serverSession?.phase==='error');assert.equal(await page.locator('[data-act=serverPreview]').isEnabled(),true);
  await page.locator('#server-url').fill(url);await page.locator('[data-act=serverPreview]').click();await page.waitForFunction(()=>serverSession?.phase==='ready');assert.deepEqual(await page.evaluate(()=>({existing:serverSession.existing,missing:serverSession.missing.length})),{existing:1,missing:1});await page.locator('.server-panels').evaluate(n=>n.scrollIntoView({block:'center'}));await shot('04-server');
  const phases=[];await page.exposeFunction('recordTransferPhase',phase=>phases.push(phase));await page.evaluate(()=>bridge.listen(e=>{if(e.type==='transferProgress')window.recordTransferPhase(e.data.phase);}));
  await page.locator('[data-act=serverDownload]').click();await page.waitForFunction(()=>serverSession?.phase==='done',null,{timeout:30000});assert.equal(await page.evaluate(()=>state.tracks.length),3);assert.ok(requests.includes('POST /v1/bundle'));assert.ok(phases.includes('downloading'));assert.ok(phases.includes('importing'));
  const playlists=await page.evaluate(()=>state.playlists.length);const transfers=requests.filter(r=>r==='POST /v1/bundle').length;
  await page.locator('[data-act=serverPreview]').click();await page.waitForFunction(()=>serverSession?.phase==='ready');assert.equal(await page.evaluate(()=>serverSession.missing.length),0);await page.locator('[data-act=serverDownload]').click();await page.waitForFunction(()=>serverSession?.phase==='done');assert.equal(await page.evaluate(()=>state.playlists.length),playlists);assert.equal(requests.filter(r=>r==='POST /v1/bundle').length,transfers);
  pass('One address, no key: compare, download missing audio, restore full playlists and repeat without redundant transfers or identical playlists');
  for(const language of ['en','de','fr']){await page.evaluate(async language=>{merge(await run('settings',{language}));serverSession.phase='downloading';serverSession.busy=true;serverSession.current=1024;serverSession.total=4096;render();},language);await sleep(100);const text=await page.locator('.server-panels').innerText();assert.equal(/[А-Яа-яЁё]/.test(text.replace('Свет после полуночи','')),false,text);}
  pass('Connection, comparison and transfer progress are translated; Russian channel screenshots captured from the running app');assert.deepEqual(errors,[]);
  await fs.writeFile(path.join(out,'experience-results.json'),JSON.stringify({passed:true,checks,geometry,errors,phases},null,2));
 }catch(e){if(page){const image=await page.evaluate(()=>window.aura.call('testScreenshot',{width:innerWidth,height:innerHeight})).catch(()=>null);if(image)await fs.writeFile(path.join(out,'experience-failure.png'),Buffer.from(image,'base64'));}throw e;}
 finally{await browser?.close();child.kill();host.closeAllConnections();await new Promise(r=>host.close(r));remote.close();await fs.writeFile(path.join(out,'experience-electron.log'),log);}
})().catch(e=>{console.error(e);process.exitCode=1;});
