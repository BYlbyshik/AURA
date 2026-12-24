const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {TelegramBot,CLOUD_DOWNLOAD}=require('../desktop/telegram-bot.cjs');
const TOKEN='12345678:'+'A'.repeat(35);
async function harness(options={}){
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'aura-tg-')),cache=path.join(root,'cache');await fs.mkdir(cache);
 const audio=path.join(root,'existing.mp3');await fs.writeFile(audio,Buffer.from('existing audio fixture'));
 const requests=[],imports=[],controls=[];let reads=0,now=1000000,filePath='music/existing.mp3',download=Buffer.from('imported fixture');
 const tracks=[{id:'a'.repeat(64),ext:'mp3',title:'Глава 10 < &',artist:'Автор',album:'Книга',duration:600,favorite:false},{id:'b'.repeat(64),ext:'mp3',title:'Глава 2',artist:'Автор',album:'Книга',duration:600,favorite:false}];
 const library={cache,db:{tracks,playlists:[{id:'playlist',title:'Моя книга',trackIds:[tracks[1].id,tracks[0].id]}]},track:id=>{const t=tracks.find(t=>t.id===id);if(!t)throw Error('missing');return t;},trackPath:()=>audio,mutate:(act,p)=>Object.assign(library.track(p.id),p)};
 const box={seal:async t=>'protected:'+Buffer.from(t).toString('base64'),open:async t=>Buffer.from(t.slice(10),'base64').toString()};
 const fetcher=async(url,request)=>{
  assert.ok(url.startsWith('https://api.telegram.org/')||options.local&&url.startsWith('http://127.0.0.1:8081/'));assert.equal(request.redirect,'error');
  if(url.includes('/file/bot'))return new Response(download,{headers:{'content-length':String(download.length)}});
  const method=url.split('/').at(-1),payload=request.body instanceof FormData?Object.fromEntries(request.body.entries()):JSON.parse(request.body);
  requests.push({method,payload});
  if(method==='getUpdates')return new Promise((resolve,reject)=>{if(request.signal.aborted)return reject(Error('aborted'));request.signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true});});
  let result=true;if(method==='getMe')result={id:12345678,is_bot:true,username:'aura_test_bot',first_name:'AURA'};if(method==='getWebhookInfo')result={url:''};if(method==='getFile')result={file_path:filePath};if(method==='sendAudio'||method==='sendMessage'||method==='editMessageText')result={message_id:100};
  return Response.json({ok:true,result});
 };
 const bot=new TelegramBot({root:path.join(root,'credentials'),secretBox:box,library:()=>{reads++;return library;},fetcher,now:()=>now,media:async()=>({path:audio,mime:'audio/mpeg',name:'track.mp3'}),importFile:async(file,guard)=>{guard();imports.push({file,bytes:await fs.readFile(file)});return {added:1};},control:async data=>{controls.push(data);return{id:tracks[1].id,playing:true};}});
 const configure=await bot.configure(TOKEN);
 const message=(id,text,extra={})=>({update_id:Math.floor(Math.random()*100000),message:{message_id:9,chat:{id,type:'private'},from:{id,first_name:'Owner '+id},text,...extra}});
 const pair=async(id=10,code=configure.pairing.code)=>bot.handle(message(id,code));
 const callback=(id,data,chatType='private')=>({callback_query:{id:'query',from:{id},data,message:{message_id:100,chat:{id,type:chatType}}}});
 return {root,bot,requests,imports,controls,library,message,pair,callback,configure,reads:()=>reads,time:n=>{now+=n;},file:p=>{filePath=p;},download:b=>{download=b;},cleanup:async()=>{await bot.stop();await fs.rm(root,{recursive:true,force:true});}};
}
test('pairing is one-use, expires, stores a protected token and never exposes it in status',async()=>{
 const h=await harness();try{assert.equal(h.configure.pairing.code.length,8);assert.ok(!JSON.stringify(h.bot.snapshot()).includes(TOKEN));const disk=await fs.readFile(h.bot.file,'utf8');assert.ok(!disk.includes(TOKEN));await h.pair(10,'12345670');assert.equal(h.bot.config.owner,null);await h.pair();assert.equal(h.bot.config.owner.id,10);assert.equal(h.bot.pair,null);await h.pair(20);assert.equal(h.bot.config.owner.id,10);
 const reset=await h.bot.resetOwner();h.time(600001);await h.pair(20,reset.pairing.code);assert.equal(h.bot.config.owner,null);
 }finally{await h.cleanup();}
});
test('nonowners, bot accounts and groups cannot read metadata, control playback or upload files',async()=>{
 const h=await harness();try{await h.pair();const before=h.reads(),calls=h.requests.length;await h.bot.handle(h.message(20,'/library'));await h.bot.handle(h.message(20,'',{document:{file_id:'foreign',file_name:'track.mp3'}}));await h.bot.handle({message:{chat:{id:10,type:'group'},from:{id:10},text:'/library'}});await h.bot.handle({message:{chat:{id:10,type:'private'},from:{id:10,is_bot:true},text:'/library'}});await h.bot.handle(h.callback(20,'a:unknown'));assert.equal(h.reads(),before);assert.equal(h.requests.length,calls);assert.equal(h.imports.length,0);assert.equal(h.controls.length,0);
 }finally{await h.cleanup();}
});
test('reset revokes the old owner and old buttons even after the same account pairs again',async()=>{
 const h=await harness();try{await h.pair();const button=h.requests.find(r=>r.method==='sendMessage'&&r.payload.reply_markup).payload.reply_markup.inline_keyboard[0][0];const reset=await h.bot.resetOwner();await h.bot.handle(h.message(10,'/library'));assert.equal(h.bot.config.owner,null);await h.pair(20,reset.pairing.code);const before=h.reads();await h.bot.handle(h.callback(10,button.callback_data));assert.equal(h.reads(),before);await h.bot.handle(h.callback(20,button.callback_data));assert.ok(h.requests.at(-1).payload.text.includes('устарела'));assert.equal(h.bot.config.owner.id,20);
 }finally{await h.cleanup();}
});
test('catalog sorts chapters naturally, sends playable audio, originals and computer commands',async()=>{
 const h=await harness();try{await h.pair();await h.bot.handle(h.message(10,'/library'));let rows=h.requests.at(-1).payload.reply_markup.inline_keyboard;assert.ok(rows[0][0].text.includes('Глава 2'));assert.ok(rows.every(row=>row.every(b=>Buffer.byteLength(b.callback_data)<=64)));
 await h.bot.handle(h.callback(10,rows[0][0].callback_data));const audio=h.requests.findLast(r=>r.method==='sendAudio');assert.ok(audio.payload.audio instanceof Blob);const keyboard=JSON.parse(audio.payload.reply_markup).inline_keyboard;await h.bot.handle(h.callback(10,keyboard[1][0].callback_data));assert.ok(h.requests.some(r=>r.method==='sendDocument'));await h.bot.handle(h.callback(10,keyboard[1][1].callback_data));assert.equal(h.controls[0].command,'playTrack');assert.deepEqual(h.controls[0].queue,[h.library.db.tracks[1].id,h.library.db.tracks[0].id]);
 }finally{await h.cleanup();}
});
test('owner uploads are streamed to an isolated file, imported and cleaned up',async()=>{
 const h=await harness();try{await h.pair();const bytes=Buffer.from('incoming fixture');h.download(bytes);await h.bot.handle(h.message(10,'',{document:{file_id:'valid',file_name:'../../my.mp3',file_size:bytes.length}}));assert.equal(h.imports.length,1);assert.deepEqual(h.imports[0].bytes,bytes);assert.ok(h.imports[0].file.startsWith(h.library.cache+path.sep));assert.ok(!path.basename(h.imports[0].file).includes('/'));assert.deepEqual(await fs.readdir(h.library.cache),[]);
 }finally{await h.cleanup();}
});
test('rejects executable uploads, oversized files, traversal paths and incomplete downloads',async()=>{
 const h=await harness();try{await h.pair();await assert.rejects(h.bot.handle(h.message(10,'',{document:{file_id:'x',file_name:'evil.exe'}})),/аудиофайл/);await assert.rejects(h.bot.handle(h.message(10,'',{document:{file_id:'x',file_name:'large.flac',file_size:CLOUD_DOWNLOAD+1}})),/20 МБ/);h.file('../secret');await assert.rejects(h.bot.handle(h.message(10,'',{document:{file_id:'x',file_name:'track.mp3'}})),/путь/);h.file('music/a.mp3');await assert.rejects(h.bot.handle(h.message(10,'',{document:{file_id:'x',file_name:'track.mp3',file_size:1000}})),/не полностью/);assert.equal(h.imports.length,0);assert.deepEqual(await fs.readdir(h.library.cache),[]);
 }finally{await h.cleanup();}
});
test('rate limits guessing and turning the bot off disables all commands',async()=>{
 const h=await harness();try{for(let i=0;i<6;i++)await h.pair(10,'11111111');await h.pair();assert.equal(h.bot.config.owner,null);h.time(60001);await h.pair();assert.equal(h.bot.config.owner.id,10);await h.bot.enable(false);const before=h.reads();await h.bot.handle(h.message(10,'/library'));assert.equal(h.reads(),before);assert.equal(h.bot.snapshot().enabled,false);
 }finally{await h.cleanup();}
});
test('paired owner survives restart but a revoked context cannot send library data',async()=>{
 const h=await harness();try{await h.pair();const ctx=h.bot.context();await h.bot.enable(false);await h.bot.init();assert.equal(h.bot.config.owner.id,10);await assert.rejects(h.bot.say(ctx,'private'),/отозван/);await h.bot.enable(true);await assert.rejects(h.bot.say(ctx,'private'),/отозван/);
 }finally{await h.cleanup();}
});


test('Telegram uploads use the real import filters and content deduplication',async()=>{
 const h=await harness(),{Library}=require('../desktop/library.cjs'),l=new Library(path.join(h.root,'real-library'));
 try{await h.pair();h.bot.library=()=>l;h.bot.importFile=async(file,guard)=>{guard();return l.importFile(file);};const bytes=await fs.readFile(path.resolve(__dirname,'../artifacts/fixtures/First Light.flac'));h.download(bytes);h.file('music/fixture.flac');const upload=()=>h.bot.handle(h.message(10,'',{document:{file_id:'fixture',file_name:'First Light.flac',file_size:bytes.length}}));await upload();assert.equal(l.db.tracks.length,0);assert.ok(h.requests.at(-1).payload.text.includes('Исключено фильтрами: 1'));l.mutate('settings',{smartImport:false,importMinDuration:0});await upload();assert.equal(l.db.tracks.length,1);await upload();assert.equal(l.db.tracks.length,1);assert.ok(h.requests.at(-1).payload.text.includes('Повторов: 1'));
 }finally{l.close();await h.cleanup();}
});
test('Telegram listening copy preserves duration and leaves high-resolution original bytes unchanged',async()=>{
 const {Library,sha}=require('../desktop/library.cjs'),{telegramMedia}=require('../desktop/telegram-media.cjs'),{readMetadata}=require('../desktop/metadata.cjs'),root=await fs.mkdtemp(path.join(os.tmpdir(),'aura-tg-preview-')),l=new Library(root);
 try{l.mutate('settings',{smartImport:false,importMinDuration:0});await l.importFile(path.resolve(__dirname,'../artifacts/fixtures/First Light.flac'));const t=l.db.tracks[0],before=await sha(l.trackPath(t.id)),media=await telegramMedia(l,t,new AbortController().signal),metadata=await readMetadata(media.path);assert.equal(media.preview,true);assert.ok(Math.abs(metadata.fields.duration-t.duration)<.2);assert.equal(await sha(l.trackPath(t.id)),before);assert.ok(metadata.fields.codec.includes('MPEG'));
 }finally{l.close();await fs.rm(root,{recursive:true,force:true});}
});

test('owner reset is durable and does not wait for an old queued upload',async()=>{
 const h=await harness();let release,started;const began=new Promise(resolve=>started=resolve);
 try{await h.pair();h.bot.importFile=async(file,guard)=>new Promise((resolve,reject)=>{started();release=()=>{try{guard();resolve({added:1});}catch(e){reject(e);}};});const upload=h.bot.handle(h.message(10,'',{document:{file_id:'queued',file_name:'track.mp3'}}));const outcome=upload.catch(e=>e);await began;h.bot.loop=outcome;const reset=await Promise.race([h.bot.resetOwner(),new Promise((resolve,reject)=>setTimeout(()=>reject(Error('Reset waited for old upload')),1000))]);assert.ok(reset.pairing.code);assert.equal(JSON.parse(await fs.readFile(h.bot.file,'utf8')).owner,null);release();assert.match((await outcome).message,/отозван/);
 }finally{release?.();await h.cleanup();}
});

test('local API accepts files above cloud limits, uses local file URIs and preserves owner checks',async()=>{const h=await harness({local:true});try{await h.pair();const managed=path.join(h.library.cache,'local-files');await fs.mkdir(managed);const file=path.join(managed,'large.mp3'),handle=await fs.open(file,'w');await handle.truncate(21*1024*1024);await handle.close();h.bot.config.apiMode='local';h.bot.local={base:'http://127.0.0.1:8081',filesRoot:managed,available:()=>true};h.file(file);await h.bot.handle(h.message(11,'',{audio:{file_id:'large',file_name:'large.mp3',file_size:21*1024*1024}}));assert.equal(h.imports.length,0);await h.bot.handle(h.message(10,'',{audio:{file_id:'large',file_name:'large.mp3',file_size:21*1024*1024}}));assert.equal(h.imports.length,1);assert.equal(h.imports[0].bytes.length,21*1024*1024);await h.bot.download(h.bot.context(),h.library.db.tracks[0].id);assert.ok(h.requests.at(-1).payload.document.startsWith('file:///'));h.bot.local.available=()=>false;await assert.rejects(h.bot.api('getMe'),/Запустите локальный/);}finally{await h.cleanup();}});
test('local API cannot import a native getFile response outside its own files directory',async()=>{const h=await harness({local:true});try{await h.pair();h.bot.config.apiMode='local';const managed=path.join(h.library.cache,'files');await fs.mkdir(managed);h.bot.local={base:'http://127.0.0.1:8081',filesRoot:managed,available:()=>true};h.file(path.join(h.root,'existing.mp3'));await assert.rejects(h.bot.upload(h.bot.context(),{audio:{file_id:'bad',file_name:'audio.mp3'}}),/вне хранилища/);assert.equal(h.imports.length,0);}finally{await h.cleanup();}});
