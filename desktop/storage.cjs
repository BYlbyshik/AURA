const fs=require('node:fs'),fsp=fs.promises,path=require('node:path'),crypto=require('node:crypto');
const DATA_NAMES=['library.sqlite','library.sqlite-wal','library.sqlite-shm','library.json','library.json.legacy-backup','library.json.backup','media','covers','cache','updates','components'];
function locationFile(control){return path.join(control,'data-location.json');}
function selectedRoot(control){try{const p=JSON.parse(fs.readFileSync(locationFile(control),'utf8')).path;if(typeof p==='string'&&path.isAbsolute(p))return path.resolve(p);}catch{}return control;}
function isWithin(parent,child){const relative=path.relative(parent,child);return relative===''||(!relative.startsWith('..'+path.sep)&&relative!=='..'&&!path.isAbsolute(relative));}
function validateTarget(source,target){source=path.resolve(source);target=path.resolve(target);if(isWithin(source,target)||isWithin(target,source))throw Error('Выберите отдельную папку, вне текущей библиотеки');return target;}
async function writeLocation(control,target){await fsp.mkdir(control,{recursive:true});const file=locationFile(control),tmp=file+'.tmp';await fsp.writeFile(tmp,JSON.stringify({path:target}));await fsp.rename(tmp,file);}
async function inventory(root){const files=[];async function walk(file,relative){let s;try{s=await fsp.lstat(file);}catch(e){if(e.code==='ENOENT')return;throw e;}if(s.isSymbolicLink())throw Error('Перенос не поддерживает символические ссылки');if(s.isDirectory())for(const name of await fsp.readdir(file))await walk(path.join(file,name),path.join(relative,name));else if(s.isFile())files.push({relative,size:s.size});}const names=[...new Set([...DATA_NAMES,...(await fsp.readdir(root)).filter(n=>n.startsWith('library.json'))])];for(const name of names)await walk(path.join(root,name),name);return files;}
async function freeBytes(folder){try{const s=await fsp.statfs(folder);return s.bavail*s.bsize;}catch{return null;}}
async function hash(file){const h=crypto.createHash('sha256');for await(const b of fs.createReadStream(file))h.update(b);return h.digest('hex');}
async function moveLibrary({source,target,control,onProgress=()=>{},verify=async()=>{},copyFile}){
 source=path.resolve(source);target=validateTarget(source,target);await fsp.mkdir(target,{recursive:true});if((await fsp.readdir(target)).length)throw Error('Папка назначения должна быть пустой');
 const files=await inventory(source),bytes=files.reduce((n,f)=>n+f.size,0),free=await freeBytes(target);if(free!==null&&free<bytes+16*1024*1024)throw Error('На выбранном диске недостаточно места');
 const stage=path.join(target,'.aura-transfer-'+crypto.randomUUID());await fsp.mkdir(stage);const published=[];let current=0,last=0,committed=false;
 const report=force=>{if(force||Date.now()-last>=250){last=Date.now();onProgress({phase:'moving',current,total:bytes*2});}};
 try{
  for(const entry of files){const src=path.join(source,entry.relative),dest=path.join(stage,entry.relative);await fsp.mkdir(path.dirname(dest),{recursive:true});if(copyFile)await copyFile(src,dest);else await fsp.copyFile(src,dest,fs.constants.COPYFILE_EXCL);current+=entry.size;report();const [a,b]=await Promise.all([hash(src),hash(dest)]);if(a!==b)throw Error('Проверка скопированных файлов не пройдена');entry.sha256=a;current+=entry.size;report();}
  await verify(stage);
  // The chosen target was empty. Publish only files created by this move.
  for(const name of await fsp.readdir(stage)){if(fs.existsSync(path.join(target,name)))throw Error('Папка назначения была изменена');await fsp.rename(path.join(stage,name),path.join(target,name));published.push(name);}
  await writeLocation(control,target);committed=true;report(true);
  let retained=0;
  for(const entry of files){const src=path.join(source,entry.relative);try{if(await hash(src)!==entry.sha256){retained++;continue;}await fsp.unlink(src);}catch{retained++;}}
  async function emptyDirectories(dir){let list;try{list=await fsp.readdir(dir,{withFileTypes:true});}catch{return;}for(const item of list)if(item.isDirectory()&&!item.isSymbolicLink())await emptyDirectories(path.join(dir,item.name));try{await fsp.rmdir(dir);}catch{}}
  for(const name of DATA_NAMES)if(!name.startsWith('library.'))await emptyDirectories(path.join(source,name));
  return {path:target,bytes,files:files.length,retained};
 }catch(e){
  if(!committed){for(const name of published)await fsp.rename(path.join(target,name),path.join(stage,name)).catch(()=>{});}
  throw e;
 }finally{
  // stage is our random child directory, never a caller-provided recursive-delete target.
  if(path.dirname(stage)!==target||!path.basename(stage).startsWith('.aura-transfer-'))throw Error('Invalid staging path');
  await fsp.rm(stage,{recursive:true,force:true}).catch(()=>{});
 }
}
module.exports={DATA_NAMES,selectedRoot,writeLocation,isWithin,validateTarget,inventory,freeBytes,moveLibrary};
