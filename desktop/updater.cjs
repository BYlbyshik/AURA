const fs=require('node:fs'),fsp=fs.promises,path=require('node:path'),crypto=require('node:crypto'),{spawn}=require('node:child_process');
const API='https://api.github.com/repos/BYlbyshik/AURA/releases?per_page=20';
function versionParts(v){const m=/^v?(\d+)\.(\d+)\.(\d+)$/.exec(String(v));if(!m)return null;const p=m.slice(1).map(Number);return p.every(Number.isSafeInteger)?p:null;}
function compareVersion(a,b){const x=versionParts(a),y=versionParts(b);if(!x||!y)throw Error('Invalid release version');for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i]?1:-1;return 0;}
function releaseInfo(release,kind){
 if(!release||release.draft||release.prerelease||!versionParts(release.tag_name))return null;
 const version=versionParts(release.tag_name).join('.'),suffix=kind==='android'?'Android.apk':kind==='portable'?'Windows-x64-Portable.exe':'Windows-x64-Setup.exe',name=`AURA-${version}-${suffix}`;
 const asset=release.assets?.find(a=>a.name===name&&a.state==='uploaded');if(!asset)return null;
 const expected=`https://github.com/BYlbyshik/AURA/releases/download/${release.tag_name}/${name}`;
 if(asset.browser_download_url!==expected||!/^sha256:[a-f0-9]{64}$/.test(asset.digest||'')||!Number.isSafeInteger(asset.size)||asset.size<=0)return null;
 return {version,name,url:expected,size:asset.size,sha256:asset.digest.slice(7)};
}
function selectRelease(releases,current,kind){if(!Array.isArray(releases))throw Error('Invalid GitHub response');return releases.map(r=>releaseInfo(r,kind)).filter(r=>r&&compareVersion(r.version,current)>0).sort((a,b)=>compareVersion(b.version,a.version))[0]||null;}
function trustedURL(value){const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&(u.hostname==='github.com'||u.hostname==='api.github.com'||u.hostname.endsWith('.githubusercontent.com'));}
async function trustedFetch(fetcher,url,signal){for(let i=0;i<6;i++){if(!trustedURL(url))throw Error('Недопустимый адрес обновления');const r=await fetcher(url,{redirect:'manual',signal,headers:{'User-Agent':'AURA-Updater',Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}});if([301,302,303,307,308].includes(r.status)){url=new URL(r.headers.get('location'),url).href;continue;}if(!r.ok)throw Error('GitHub: HTTP '+r.status);return r;}throw Error('Слишком много перенаправлений');}
async function hashFile(file){const h=crypto.createHash('sha256');for await(const b of fs.createReadStream(file))h.update(b);return h.digest('hex');}
async function downloadVerified(info,dest,fetcher=fetch,progress=()=>{}){
 const partial=dest+'.partial';await fsp.mkdir(path.dirname(dest),{recursive:true});let handle;
 try{const response=await trustedFetch(fetcher,info.url,AbortSignal.timeout(900000));handle=await fsp.open(partial,'w');const hash=crypto.createHash('sha256');let current=0,last=0;
 for await(const b of response.body){current+=b.length;if(current>info.size)throw Error('Неверный размер обновления');hash.update(b);await handle.writeFile(b);if(Date.now()-last>=250||current===info.size){last=Date.now();progress(current,info.size);}}
 await handle.sync();await handle.close();handle=null;if(current!==info.size||hash.digest('hex')!==info.sha256)throw Error('Контрольная сумма обновления не совпала');await fsp.rename(partial,dest);return dest;
 }catch(e){if(handle)await handle.close();await fsp.rm(partial,{force:true});throw e;}
}
class UpdateManager {
 constructor({root,version,portableTarget='',appExe=process.execPath,packaged=false,enabled=()=>true,onState=()=>{},fetcher=fetch,launcher=spawn}){this.root=path.join(root,'updates');this.version=version;this.kind=portableTarget?'portable':'setup';this.portableTarget=portableTarget;this.appExe=appExe;this.packaged=packaged;this.enabled=enabled;this.onState=onState;this.fetcher=fetcher;this.launcher=launcher;this.state={phase:'idle',currentVersion:version};this.busy=false;this.ready=null;this.lastCheck=0;this.launched=false;this.failedInstall=false;}
 snapshot(){return {...this.state,canInstall:!!this.ready};}
 publish(p){Object.assign(this.state,p);this.onState(this.snapshot());return this.snapshot();}
 async init(){await fsp.mkdir(this.root,{recursive:true});for(const name of await fsp.readdir(this.root)){const m=/^AURA-(\d+\.\d+\.\d+)-Windows-x64-(Setup|Portable)\.exe$/.exec(name);if(m&&compareVersion(m[1],this.version)<=0)await fsp.rm(path.join(this.root,name),{force:true}).catch(()=>{});}try{const saved=JSON.parse(await fsp.readFile(path.join(this.root,'state.json'),'utf8'));this.lastCheck=saved.kind===this.kind?saved.lastCheck||0:0;this.failedInstall=fs.existsSync(path.join(this.root,'install-error.txt'));const r=saved.ready;if(r&&versionParts(r.version)&&compareVersion(r.version,this.version)>0&&r.name===`AURA-${r.version}-${this.kind==='portable'?'Windows-x64-Portable.exe':'Windows-x64-Setup.exe'}`&&/^[a-f0-9]{64}$/.test(r.sha256)){const file=path.join(this.root,r.name);if((await fsp.stat(file)).size===r.size&&await hashFile(file)===r.sha256){this.ready=r;this.publish({phase:this.failedInstall?'error':'ready',error:this.failedInstall?await fsp.readFile(path.join(this.root,'install-error.txt'),'utf8'):null,version:r.version,current:r.size,total:r.size});}}}catch{}return this.snapshot();}
 async save(){const temp=path.join(this.root,'state.json.tmp');await fsp.writeFile(temp,JSON.stringify({kind:this.kind,lastCheck:this.lastCheck,ready:this.ready}));await fsp.rename(temp,path.join(this.root,'state.json'));}
 start(){this.timer=setTimeout(()=>this.autoCheck(),8000);this.timer.unref?.();this.interval=setInterval(()=>this.autoCheck(),12*60*60*1000);this.interval.unref?.();}
 stop(){clearTimeout(this.timer);clearInterval(this.interval);}
 autoCheck(){if(this.packaged&&this.enabled()&&Date.now()-this.lastCheck>=12*60*60*1000)this.check(true).catch(()=>{});}
 async check(automatic=false){if(this.busy)return this.snapshot();this.busy=true;this.publish({phase:'checking',error:null});try{const r=await trustedFetch(this.fetcher,API,AbortSignal.timeout(20000)),text=await r.text();if(text.length>2000000)throw Error('Неверный ответ GitHub');const info=selectRelease(JSON.parse(text),this.version,this.kind);this.lastCheck=Date.now();if(info){this.info=info;this.state.version=info.version;this.publish({phase:this.ready?.version===info.version?'ready':'available',version:info.version,total:info.size,current:0});}else{this.state.version=this.ready?.version;this.publish({phase:this.ready?'ready':'latest'});}await this.save();}catch(e){this.lastCheck=Date.now()-12*60*60*1000+15*60*1000;this.publish({phase:this.ready?'ready':'error',error:e.message});await this.save().catch(()=>{});}finally{this.busy=false;}if(automatic&&this.enabled()&&this.state.phase==='available')return this.download();return this.snapshot();}
 async download(){if(this.busy)return this.snapshot();const info=this.info;if(!info){if(this.ready)return this.snapshot();throw Error('Сначала проверьте обновления');}this.busy=true;this.publish({phase:'downloading',version:info.version,current:0,total:info.size,error:null});try{await downloadVerified(info,path.join(this.root,info.name),this.fetcher,(current,total)=>this.publish({current,total}));this.ready=info;this.failedInstall=false;await fsp.rm(path.join(this.root,'install-error.txt'),{force:true});await this.save();this.publish({phase:'ready'});}catch(e){this.publish({phase:'error',error:e.message});}finally{this.busy=false;}return this.snapshot();}
 canApply(){return !!this.ready&&this.packaged&&!this.launched;}
 async launch(relaunch=false){
  if(!this.canApply())throw Error('Обновление ещё не готово');
  const file=path.join(this.root,this.ready.name);this.publish({phase:'verifying',error:null});
  try{
   if(await hashFile(file)!==this.ready.sha256)throw Error('Контрольная сумма обновления не совпала');
   const helper=path.join(__dirname,'update-helper.exe').replace('app.asar'+path.sep,'app.asar.unpacked'+path.sep),status=path.join(this.root,'apply-'+crypto.randomUUID()+'.json');
   const args=['-ParentId',String(process.pid),'-Download',file,'-ExpectedHash',this.ready.sha256,'-ExpectedVersion',this.ready.version,'-AppExe',this.appExe,'-StatusFile',status];
   if(this.portableTarget)args.push('-PortableTarget',this.portableTarget);if(relaunch)args.push('-Relaunch');
   await fsp.rm(path.join(this.root,'install-error.txt'),{force:true});this.failedInstall=false;
   const child=this.launcher(helper,args,{detached:true,windowsHide:true,stdio:'ignore'});let childError=null,exitCode=null;
   child.once?.('error',e=>{childError=e;});child.once?.('exit',code=>{exitCode=code;});
   const deadline=Date.now()+15000;let acknowledged=false;
   while(Date.now()<deadline){
    if(childError)throw childError;
    try{const state=JSON.parse(await fsp.readFile(status,'utf8'));if(state.phase==='waiting'){acknowledged=true;break;}if(state.phase==='error')throw Error(state.message||'Update helper failed');}catch(e){if(e.code!=='ENOENT'&&!(e instanceof SyntaxError))throw e;}
    if(exitCode!==null)throw Error('Update helper exited before accepting the update: '+exitCode);
    await new Promise(resolve=>setTimeout(resolve,100));
   }
   if(!acknowledged)throw Error('Помощник обновления не запустился. Приложение остаётся открытым.');
   child.unref();this.launched=true;this.publish({phase:'ready',installing:true});return {status};
  }catch(e){this.failedInstall=true;await fsp.writeFile(path.join(this.root,'install-error.txt'),e.message).catch(()=>{});this.publish({phase:'error',error:e.message,installing:false});throw e;}
 }

}
module.exports={API,compareVersion,releaseInfo,selectRelease,trustedURL,trustedFetch,downloadVerified,hashFile,UpdateManager};
