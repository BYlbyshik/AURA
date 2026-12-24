'use strict';
const fs=require('node:fs'),fsp=fs.promises,path=require('node:path'),{spawn}=require('node:child_process');
const {TelegramError,CLOUD_UPLOAD}=require('./telegram-bot.cjs');
async function telegramMedia(library,track,signal,packaged=false){
 const original=library.trackPath(track.id);let file=original,preview=false,mime=track.ext==='m4a'?'audio/mp4':'audio/mpeg';
 if(!['mp3','m4a'].includes(track.ext)||track.ext==='m4a'&&track.lossless||(await fsp.stat(original)).size>CLOUD_UPLOAD){
  const folder=path.join(library.cache,'telegram');await fsp.mkdir(folder,{recursive:true});
  const bitrate=Math.min(192,Math.max(32,Math.floor(44*1024*1024*8/Math.max(1,track.duration||600)/1000)));
  file=path.join(folder,track.id+'-'+bitrate+'.mp3');preview=true;mime='audio/mpeg';
  if(!fs.existsSync(file)){
   let binary=require('ffmpeg-static');if(packaged)binary=binary.replace('app.asar','app.asar.unpacked');
   const tmp=file+'.partial';
   await new Promise((resolve,reject)=>{if(signal?.aborted)return reject(new TelegramError('Действие отменено'));const child=spawn(binary,['-nostdin','-v','error','-y','-protocol_whitelist','file,pipe','-i',original,'-map','0:a:0','-vn','-threads','2','-c:a','libmp3lame','-b:a',bitrate+'k','-f','mp3',tmp],{windowsHide:true,stdio:'ignore'});const abort=()=>child.kill();signal?.addEventListener('abort',abort,{once:true});const timer=setTimeout(()=>{child.kill();},600000);child.on('error',e=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);reject(new TelegramError('Не удалось подготовить аудио для Telegram.'));});child.on('exit',code=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);if(code===0&&!signal?.aborted)resolve();else reject(new TelegramError('Подготовка аудио остановлена.'));});}).then(()=>fsp.rename(tmp,file)).catch(async e=>{await fsp.rm(tmp,{force:true});throw e;});
  }
 }
 if((await fsp.stat(file)).size>CLOUD_UPLOAD)throw new TelegramError('Запись слишком длинная для одного аудиосообщения Telegram.');
 let cover;try{const candidate=library.coverPath(track.id,false),stat=await fsp.stat(candidate);if(stat.size<195*1024){const bytes=await fsp.readFile(candidate);if(bytes[0]===255&&bytes[1]===216)cover=candidate;}}catch{}
 return {path:file,preview,mime,name:(track.title||'AURA').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').slice(0,100)+(preview?'.mp3':'.'+track.ext),cover};
}
module.exports={telegramMedia};

