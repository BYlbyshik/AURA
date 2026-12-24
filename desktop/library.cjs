const fs = require('node:fs');
const fsp = fs.promises;
const path = require('node:path');
const crypto = require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const {readMetadata,strings}=require('./metadata.cjs');const fingerprints=require('./fingerprint.cjs');
const { pipeline } = require('node:stream/promises');
const { Transform } = require('node:stream');
const yauzl = require('yauzl');
const yazl = require('yazl');
const AUDIO = new Set('mp3 flac wav wave m4a aac ogg opus aiff aif alac ape wv dsf dff mka wma ac3 amr mp2 tak tta'.split(' '));
// These are numeric representation bounds, not product quotas. ZIP64 is supported.
const MAX_FILE = Number.MAX_SAFE_INTEGER, MAX_PACK = Number.MAX_SAFE_INTEGER, MAX_ITEMS = Number.MAX_SAFE_INTEGER-1, MAX_MANIFEST = Number.MAX_SAFE_INTEGER;
const defaults = () => ({ volume: 0.8, eqEnabled: false, eq: Array(10).fill(0), preamp: -3, speed: 1, theme: 'dark', accent: '#b89aff', visualizer: 'bars', motion: true, repeat: 'all', shuffle: false, remember: true, sleepMinutes: 0, hostEnabled: false, hostAllowRemote: false, autoUpdates: true, hostPort: 8787, waveSource: 'all', waveMode: 'balanced', visualPalette: 'prism', visualIntensity: 1, visualResponse: 'reactive', smartImport: true, language: 'ru', librarySort: 'added', librarySortDirection: 'desc', onboardingVersion: 0, importMinDuration: 30, importSkipUnknown: true, importLosslessOnly: false, preferQuality: true });
const sha = async file => { const h = crypto.createHash('sha256'); for await (const b of fs.createReadStream(file)) h.update(b); return h.digest('hex'); };
const cleanText = (v, max = 500) => typeof v === 'string' ? v.slice(0, max) : '';
function safeTrack(t) {
  if (!t || !/^[a-f0-9]{64}$/.test(t.id) || !AUDIO.has(t.ext)) throw Error('Некорректная запись трека');
  const out = { id: t.id, ext: t.ext, title: cleanText(t.title) || 'Без названия', artist: cleanText(t.artist) || 'Неизвестный исполнитель', album: cleanText(t.album), genre: cleanText(t.genre), year: Math.max(0, Math.min(9999, Number(t.year) || 0)), duration: Math.max(0, Math.min(86400, Number(t.duration) || 0)), sampleRate: Math.max(0, Math.min(768000, Number(t.sampleRate) || 0)), bitDepth: Math.max(0, Math.min(64, Number(t.bitDepth) || 0)), bitrate: Math.max(0, Number(t.bitrate) || 0), channels: Math.max(0, Math.min(32, Number(t.channels) || 0)), favorite: !!t.favorite, plays: Math.max(0, Math.floor(Number(t.plays) || 0)), added: Number(t.added) || Date.now(), lastPlayed: Number(t.lastPlayed) || 0, source: cleanText(t.source, 3000), license: cleanText(t.license, 1000), onlineLink: cleanText(t.onlineLink,3000), note: cleanText(t.note, 5000), size: Math.max(0, Number(t.size) || 0) };
  if(typeof t.coverLarge==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(t.coverLarge)&&t.coverLarge.length<1500000)out.coverLarge=t.coverLarge;
  if (typeof t.cover === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(t.cover) && t.cover.length < 1500000) out.cover = t.cover;
  for(const key of ['genres','styles','releaseTypes'])out[key]=strings(t[key]||(key==='genres'?t.genre:[]));
  for(const key of ['albumArtist'])out[key]=cleanText(t[key]);for(const key of ['trackNumber','discNumber'])out[key]=Math.max(0,Math.min(1000000,parseInt(String(t[key]||'0').split('/')[0],10)||0));
  for(const key of ['codec','container','fileName'])out[key]=cleanText(t[key],1000);out.lossless=!!t.lossless;out.tagged=!!t.tagged;out.hasCover=!!t.hasCover;out.metadataVersion=Number(t.metadataVersion)||0;out.overrides=Array.isArray(t.overrides)?t.overrides.filter(k=>['title','artist','album','genre','year'].includes(k)):[];
  return out;
}
function settingsPatch(s = {}) {
  const d = defaults(), o = {};
  for (const k of Object.keys(d)) if (k in s && typeof s[k] === typeof d[k]) o[k] = s[k];
  if('librarySort'in o&&!['added','title','artist','album','track','duration','plays','year','random'].includes(o.librarySort))delete o.librarySort;
  if('librarySortDirection'in o&&!['asc','desc'].includes(o.librarySortDirection))delete o.librarySortDirection;
  if ('eq' in o) { if (!Array.isArray(o.eq) || o.eq.length !== 10 || o.eq.some(x=>!Number.isFinite(x))) delete o.eq; else o.eq = o.eq.map(x=>Math.max(-12, Math.min(12, x))); }
  if ('volume' in o) o.volume = Math.max(0, Math.min(1, o.volume));
  if ('preamp' in o) o.preamp = Math.max(-20, Math.min(0, o.preamp));
  if ('visualIntensity' in o) o.visualIntensity = Math.max(.2, Math.min(1.7, o.visualIntensity));
  if ('speed' in o) o.speed = Math.max(0.5, Math.min(2, o.speed));
  if ('hostPort' in o) o.hostPort = Math.max(1024, Math.min(65535, Math.floor(o.hostPort)));
  if ('sleepMinutes' in o) o.sleepMinutes = Math.max(0, Math.min(360, o.sleepMinutes));
  if ('importMinDuration' in o) o.importMinDuration=Number.isFinite(o.importMinDuration)?Math.max(0,Math.min(600,o.importMinDuration)):30;
  if ('language' in o && !['ru','be','uk','en','de','fr'].includes(o.language)) delete o.language;
  if ('onboardingVersion' in o) o.onboardingVersion=o.onboardingVersion===1?1:0;
  if (o.theme && !['dark','light'].includes(o.theme)) delete o.theme;
  if (o.repeat && !['off','all','one'].includes(o.repeat)) delete o.repeat;
  if ('visualResponse' in o && !['reactive','ambient'].includes(o.visualResponse)) delete o.visualResponse;
  if (o.visualizer && !['orbit','bars','ribbon','off'].includes(o.visualizer)) delete o.visualizer;
  if (o.accent && !/^#[a-fA-F0-9]{6}$/.test(o.accent)) delete o.accent;
  return o;
}
class Library {
  external = new Map();
  importCommit = Promise.resolve();
  constructor(root,options={}) {
    this.root=root;this.options=options;this.media=path.join(root,'media');this.cache=path.join(root,'cache');this.covers=path.join(root,'covers');for(const d of [this.media,this.cache,this.covers])fs.mkdirSync(d,{recursive:true});this.file=path.join(root,'library.json');this.byId=new Map();this.retired=new Map();
    this.sql=new DatabaseSync(path.join(root,'library.sqlite'));this.sql.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS state(key TEXT PRIMARY KEY,value TEXT NOT NULL); CREATE TABLE IF NOT EXISTS tracks(id TEXT PRIMARY KEY,json TEXT NOT NULL); CREATE TABLE IF NOT EXISTS details(id TEXT PRIMARY KEY,json TEXT NOT NULL); CREATE TABLE IF NOT EXISTS fingerprints(id TEXT PRIMARY KEY,json TEXT NOT NULL);');
    this.stmt={get:this.sql.prepare('SELECT value FROM state WHERE key=?'),state:this.sql.prepare('INSERT OR REPLACE INTO state(key,value) VALUES(?,?)'),track:this.sql.prepare('INSERT OR REPLACE INTO tracks(id,json) VALUES(?,?)'),detail:this.sql.prepare('INSERT OR REPLACE INTO details(id,json) VALUES(?,?)'),details:this.sql.prepare('SELECT json FROM details WHERE id=?'),remove:this.sql.prepare('DELETE FROM tracks WHERE id=?')};
    this.db={version:2,tracks:[],playlists:[],settings:defaults(),resume:{}};
    if(this.stmt.get.get('version')){for(const key of ['playlists','settings','resume','hostToken']){const row=this.stmt.get.get(key);if(row)this.db[key]=JSON.parse(row.value);}this.db.settings={...defaults(),...settingsPatch(this.db.settings)};this.db.tracks=this.sql.prepare('SELECT json FROM tracks ORDER BY rowid').all().map(row=>JSON.parse(row.json));}
    else {
      if(fs.existsSync(this.file)){const old=JSON.parse(fs.readFileSync(this.file,'utf8'));if(old.version!==1||!Array.isArray(old.tracks)||!Array.isArray(old.playlists))throw Error('Библиотека повреждена. Исходный файл сохранён.');this.db={...old,version:2,settings:{...defaults(),...settingsPatch(old.settings)}};}
      this.sql.exec('BEGIN');try{for(const t of this.db.tracks){this.adoptCover(t);this.persistTrack(t);}this.save();this.stmt.state.run('version','2');this.sql.exec('COMMIT');}catch(e){this.sql.exec('ROLLBACK');throw e;}
    }
    for(const t of this.db.tracks)this.byId.set(t.id,t);
  }
  save(){for(const key of ['playlists','settings','resume','hostToken'])if(this.db[key]!==undefined)this.stmt.state.run(key,JSON.stringify(this.db[key]));}
  persistTrack(t,details){const {cover,fileInfo,...compact}=t;this.stmt.track.run(t.id,JSON.stringify(compact));if(details)this.stmt.detail.run(t.id,JSON.stringify(details));this.byId.set(t.id,t);}
  snapshot(){return structuredClone({...this.db,hostToken:undefined,externalTracks:[...this.external.values()].map(x=>x.track)});}
  track(id){const t=this.byId.get(id)||this.retired.get(id)||this.external.get(id)?.track;if(!t)throw Error('Трек не найден');return t;}
  trackPath(id){const t=this.track(id);return this.byId.has(id)||this.retired.has(id)?path.join(this.media,`${t.id}.${t.ext}`):this.external.get(id).file;}
  coverPath(id,large=false){this.track(id);return path.join(this.covers,id+(large?'.large':'.small'));}
  storeCover(id,picture){if(!picture?.data?.length)return false;const input=Buffer.from(picture.data);let images=picture.largeData?{small:input,large:Buffer.from(picture.largeData),mime:picture.mime}:this.options.imageProcessor?.(input);if(!images)images={small:input,large:input,mime:picture.mime};for(const [kind,data]of [['small',images.small],['large',images.large]]){const dest=path.join(this.covers,id+'.'+kind);fs.writeFileSync(dest+'.tmp',data);fs.renameSync(dest+'.tmp',dest);}return {hasCover:true,coverMime:images.mime||'image/jpeg'};}
  adoptCover(t){if(typeof t.cover==='string'&&/^data:image\/(jpeg|png|webp);base64,/.test(t.cover)){const parts=t.cover.split(','),large=typeof t.coverLarge==='string'?t.coverLarge.split(','):null;Object.assign(t,this.storeCover(t.id,{mime:parts[0].slice(5).split(';')[0],data:Buffer.from(parts[1],'base64'),largeData:large?Buffer.from(large[1],'base64'):undefined}));delete t.cover;delete t.coverLarge;}return t;}
  packTrack(t){const out=safeTrack(t);out.hasCover=false;if(t.hasCover){const data=fs.readFileSync(this.coverPath(t.id));if(data.length<1000000){out.cover=`data:${t.coverMime||'image/jpeg'};base64,${data.toString('base64')}`;out.hasCover=true;}const large=this.coverPath(t.id,true);if(fs.existsSync(large)){const bytes=fs.readFileSync(large);if(bytes.length<1000000)out.coverLarge=`data:${t.coverMime||'image/jpeg'};base64,${bytes.toString('base64')}`;}}return out;}
  async read(file){return this.options.metadataReader?this.options.metadataReader(file):readMetadata(file);}
  async details(id){const t=this.track(id),row=this.stmt.details.get(id);if(row)return {...structuredClone(t),fileInfo:JSON.parse(row.json)};const m=await this.read(this.trackPath(id));if(this.byId.has(id))this.stmt.detail.run(id,JSON.stringify(m.details));return {...structuredClone(t),fileInfo:m.details};}
  async refreshMetadata(onProgress=()=>{},force=false){let updated=0;const todo=this.db.tracks.filter(t=>force||t.metadataVersion!==2);for(let i=0;i<todo.length;i++){const t=todo[i];try{const m=await this.read(this.trackPath(t.id));if(this.byId.get(t.id)!==t)continue;for(const [k,v]of Object.entries(m.fields)){if(t.overrides?.includes(k))continue;if(['title','artist','album','year'].includes(k)&&t[k]&&t[k]!=='Неизвестный исполнитель')continue;t[k]=v;}Object.assign(t,this.storeCover(t.id,m.picture)||{});this.persistTrack(t,m.details);updated++;onProgress(t,i+1,todo.length);}catch(e){onProgress(null,i+1,todo.length,e);}}return {updated,total:todo.length};}
  close(){this.sql.close();}
  async fingerprint(id,file,duration){const row=this.sql.prepare('SELECT json FROM fingerprints WHERE id=?').get(id);if(row)return JSON.parse(row.json);const fp=await fingerprints.readFingerprint(file,duration);this.sql.prepare('INSERT OR REPLACE INTO fingerprints VALUES(?,?)').run(id,JSON.stringify(fp));return fp;}
  async findEquivalent(file,t){if(!this.db.settings.smartImport||t.duration<2)return null;const possible=fingerprints.candidates(this.db.tracks,t);if(!possible.length)return null;let fp;try{fp=await this.fingerprint(t.id,file,t.duration);}catch(e){if(e.code==='COMPONENT_REQUIRED')throw e;return null;}for(const old of possible){try{const prior=await this.fingerprint(old.id,this.trackPath(old.id),old.duration);if(fingerprints.similarity(fp,prior)>=.93)return old;}catch(e){if(e.code==='COMPONENT_REQUIRED')throw e;}}return null;}
  replaceTrack(old,t,details){const oldId=old.id;if(!t.hasCover&&old.hasCover){fs.copyFileSync(this.coverPath(oldId),path.join(this.covers,t.id+'.small'));fs.copyFileSync(this.coverPath(oldId,true),path.join(this.covers,t.id+'.large'));t.hasCover=true;t.coverMime=old.coverMime;}for(const k of ['favorite','plays','lastPlayed','added','note','overrides'])if(old[k]!==undefined)t[k]=structuredClone(old[k]);for(const k of old.overrides||[])if(old[k]!==undefined)t[k]=old[k];if(old.overrides?.includes('genre'))t.genres=old.genres;this.sql.exec('BEGIN');try{this.persistTrack(t,details);this.stmt.remove.run(oldId);this.retired.set(oldId,old);this.byId.delete(oldId);this.db.tracks[this.db.tracks.indexOf(old)]=t;for(const p of this.db.playlists)p.trackIds=p.trackIds.map(id=>id===oldId?t.id:id);if(this.db.resume.id===oldId)this.db.resume.id=t.id;if(this.db.resume.queue)this.db.resume.queue=this.db.resume.queue.map(id=>id===oldId?t.id:id);this.save();this.sql.exec('COMMIT');}catch(e){this.sql.exec('ROLLBACK');throw e;}this.options.onReplacement?.({oldId,track:structuredClone(t)});return {added:0,duplicates:0,upgraded:1,replacedId:oldId};}
  async preview(file, extra = {}) {
    const ext=path.extname(file).slice(1).toLowerCase();if(!AUDIO.has(ext))throw Error('Неподдерживаемый формат');const stat=await fsp.stat(file);if(!stat.isFile()||stat.size<=0||stat.size>MAX_FILE)throw Error('Файл пуст или недоступен');
    const id=await sha(file);if(this.byId.has(id))return {track:this.track(id),saved:true};
    const m=await this.read(file);const track={...safeTrack({id,ext,...m.fields,size:stat.size}),temporary:true};Object.assign(track,this.storeCover(id,m.picture)||{});
    this.external.set(id,{track,file});return {track,saved:false};
  }
  async saveExternal(id){const e=this.external.get(id);if(!e)throw Error('Временный файл уже закрыт');const r=await this.importFile(e.file);if(r.matchedId&&r.matchedId!==id)this.options.onReplacement?.({oldId:id,track:structuredClone(this.track(r.matchedId))});this.external.delete(id);return {state:this.snapshot(),...r};}
  importFilter(t){const s=this.db.settings;if(!(t.duration>0)&&s.importSkipUnknown)return 'unknownDuration';if(t.duration>0&&t.duration<(s.importMinDuration||0))return 'tooShort';if(s.importLosslessOnly&&fingerprints.qualityScore(t)<1000000)return 'losslessOnly';return null;}
  updateExistingArtwork(id,metadata){const old=this.byId.get(id);if(!old)return {added:0,duplicates:0,artworkUpdated:0};if(!old.hasCover&&metadata.picture){Object.assign(old,this.storeCover(id,metadata.picture)||{});this.persistTrack(old,metadata.details);return {added:0,duplicates:1,artworkUpdated:1,updatedId:id};}return {added:0,duplicates:1,artworkUpdated:0};}
  async repairArtwork(file){if(!AUDIO.has(path.extname(file).slice(1).toLowerCase()))return {added:0,duplicates:0};const id=await sha(file),old=this.byId.get(id);if(!old||old.hasCover)return {added:0,duplicates:old?1:0};return this.updateExistingArtwork(id,await this.read(file));}
  async importFile(file, extra = {}) {
    const ext = path.extname(file).slice(1).toLowerCase();
    if(ext==='aurapack') return this.importPack(file);
    if(!AUDIO.has(ext)) throw Error('Неподдерживаемое расширение: '+ext);
    const stat=await fsp.stat(file); if(!stat.isFile() || stat.size<=0 || stat.size>MAX_FILE) throw Error('Файл пуст или недоступен');
    const id=await sha(file);if(this.byId.has(id)){if(this.byId.get(id).hasCover)return {added:0,duplicates:1};return this.updateExistingArtwork(id,await this.read(file));}
    const m=await this.read(file);if(this.byId.has(id))return this.updateExistingArtwork(id,m);
    const t=safeTrack({id,ext,...m.fields,size:stat.size,added:Date.now(),...extra});if(extra.originalName&&m.fields.title===path.basename(file,path.extname(file)))t.title=extra.originalName;
    const previous=this.importCommit;let unlock;this.importCommit=new Promise(resolve=>unlock=resolve);await previous;
    try {if(this.byId.has(id))return this.updateExistingArtwork(id,m);const reason=this.importFilter(t);if(reason)return {added:0,duplicates:0,filtered:1,skipped:[{file:path.basename(file),duration:t.duration,reason}]};const equivalent=await this.findEquivalent(file,t);if(equivalent&&(!this.db.settings.preferQuality||fingerprints.qualityScore(t)<=fingerprints.qualityScore(equivalent)*1.08))return {added:0,duplicates:1,matchedId:equivalent.id};Object.assign(t,this.storeCover(id,m.picture)||{});const dest=path.join(this.media,`${id}.${ext}`);if(path.resolve(file).toLowerCase()!==path.resolve(dest).toLowerCase())await fsp.copyFile(file,dest);if(equivalent&&this.byId.has(equivalent.id))return this.replaceTrack(equivalent,t,m.details);this.persistTrack(t,m.details);this.db.tracks.push(t);return {added:1,duplicates:0};}finally{unlock();}
  }

  mutate(action,p) {
    if(action==='settings') this.db.settings={...this.db.settings,...settingsPatch(p)};
    else if(action==='updateTrack') { const t=this.track(p.id); for(const k of ['title','artist','album','genre','note']) if(k in p) t[k]=cleanText(p[k],k==='note'?5000:500); if('favorite'in p)t.favorite=!!p.favorite; if('year'in p)t.year=Math.max(0,Math.min(9999,Number(p.year)||0));t.overrides=[...new Set([...(t.overrides||[]),...['title','artist','album','genre','year'].filter(k=>k in p)])];if('genre'in p)t.genres=strings(p.genre?.split(/[,;]+/));this.persistTrack(t); }
    else if(action==='played'){const t=this.db.tracks.find(t=>t.id===p.id);if(t){t.plays++;t.lastPlayed=Date.now();this.persistTrack(t);}}
    else if(action==='createPlaylist'){this.db.playlists.push({id:crypto.randomUUID(),title:cleanText(p.title)||'Новый плейлист',description:cleanText(p.description,2000),trackIds:[...new Set((p.trackIds||[]).filter(id=>this.db.tracks.some(t=>t.id===id)))],created:Date.now()});}
    else if(action==='updatePlaylist'){const x=this.db.playlists.find(x=>x.id===p.id);if(!x)throw Error('Плейлист не найден');if('title'in p)x.title=cleanText(p.title)||'Плейлист';if('description'in p)x.description=cleanText(p.description,2000);if(Array.isArray(p.trackIds))x.trackIds=p.trackIds.filter(id=>this.db.tracks.some(t=>t.id===id));}
    else if(action==='deletePlaylist')this.db.playlists=this.db.playlists.filter(x=>x.id!==p.id);
    else if(action==='removeTrack'||action==='removeTracks'){const ids=new Set(action==='removeTrack'?[p.id]:(p.ids||[]).slice(0,10000));for(const id of ids){const old=this.byId.get(id);if(old)this.retired.set(id,old);this.stmt.remove.run(id);this.byId.delete(id);}this.db.tracks=this.db.tracks.filter(t=>!ids.has(t.id));for(const l of this.db.playlists)l.trackIds=l.trackIds.filter(id=>!ids.has(id));if(ids.has(this.db.resume.id))this.db.resume.id=null;if(this.db.resume.queue)this.db.resume.queue=this.db.resume.queue.filter(id=>!ids.has(id));}
    else if(action==='resume') { const ids=new Set(this.db.tracks.map(t=>t.id));this.db.resume={id:ids.has(p.id)?p.id:null,position:Math.max(0,Number(p.position)||0),queue:(p.queue||[]).filter(x=>ids.has(x))}; }
    else throw Error('Неизвестная операция');
    this.save();if(action==='settings')return {settings:structuredClone(this.db.settings)};if(action==='resume')return {resume:structuredClone(this.db.resume)};if(action==='played'||action==='updateTrack')return {track:structuredClone(this.track(p.id))};return this.snapshot();
  }
  resetSignature(){return crypto.createHash('sha256').update(this.db.tracks.map(t=>t.id).sort().join('|')+';'+this.db.playlists.map(p=>p.id).sort().join('|')).digest('hex');}
  prepareClear(){this.resetChallenge={token:crypto.randomUUID(),step:0,expires:Date.now()+600000,signature:this.resetSignature()};return {token:this.resetChallenge.token,step:1,tracks:this.db.tracks.length,playlists:this.db.playlists.length};}
  async confirmClear({token,step,text}={}){const challenge=this.resetChallenge;if(!challenge||token!==challenge.token||Date.now()>challenge.expires||step!==challenge.step+1||challenge.signature!==this.resetSignature())throw Error('Подтверждение очистки устарело. Начните заново.');if(step<3){challenge.step=step;return {step:step+1};}if(step!==3||text!=='AURA')throw Error('Введите AURA для подтверждения.');this.resetChallenge=null;return this.clearStorage();}
  async clearStorage(){const root=path.resolve(this.root),stage=path.join(root,'.reset-'+crypto.randomUUID());if(!stage.startsWith(root+path.sep))throw Error('Недопустимый путь хранилища');await fsp.mkdir(stage);const names=['media','covers','cache','library.json',...(await fsp.readdir(root)).filter(name=>/^\.reset-[a-f0-9-]{36}$/.test(name)&&name!==path.basename(stage))];const moved=[];const previous=this.db,byId=this.byId,retired=this.retired,external=this.external;let committed=false;
    try{for(const name of names){const source=path.join(root,name);try{await fsp.lstat(source);}catch(e){if(e.code==='ENOENT')continue;throw e;}await fsp.rename(source,path.join(stage,name));moved.push(name);}for(const name of ['media','covers','cache'])await fsp.mkdir(path.join(root,name),{recursive:true});this.sql.exec('BEGIN');try{this.sql.exec('DELETE FROM tracks; DELETE FROM details; DELETE FROM fingerprints; DELETE FROM state;');this.db={version:2,tracks:[],playlists:[],settings:{...previous.settings,hostEnabled:false},resume:{}};this.byId=new Map();this.retired=new Map();this.external=new Map();this.save();this.stmt.state.run('version','2');this.sql.exec('COMMIT');committed=true;}catch(e){this.sql.exec('ROLLBACK');throw e;}
      await fsp.rm(stage,{recursive:true,force:true});this.sql.exec('PRAGMA wal_checkpoint(TRUNCATE); VACUUM;');return this.snapshot();
    }catch(error){if(!committed){this.db=previous;this.byId=byId;this.retired=retired;this.external=external;for(const name of moved.reverse()){const target=path.join(root,name);if(['media','covers','cache'].includes(name))await fsp.rm(target,{recursive:true,force:true});await fsp.rename(path.join(stage,name),target);}await fsp.rm(stage,{recursive:true,force:true});}else return {...this.snapshot(),storageWarning:error.message};throw error;}
  }
  async exportPack(dest,{ids,playlistIds,title='Моя библиотека'}={}) {
    const lists=playlistIds?this.db.playlists.filter(p=>playlistIds.includes(p.id)):[];
    const wanted=new Set(ids||lists.flatMap(p=>p.trackIds)); if(!ids&&!playlistIds)this.db.tracks.forEach(t=>wanted.add(t.id));
    const tracks=this.db.tracks.filter(t=>wanted.has(t.id)); if(!tracks.length)throw Error('Выберите хотя бы один трек');
    
    const manifest={format:'aura-pack',version:1,title:cleanText(title),created:Date.now(),tracks:tracks.map(t=>({...this.packTrack(t),file:`audio/${t.id}.${t.ext}`})),playlists:lists.map(p=>({...p,trackIds:p.trackIds.filter(id=>wanted.has(id))}))};
    const json=JSON.stringify(manifest);
    const zip=new yazl.ZipFile();zip.addBuffer(Buffer.from(json),'manifest.json');for(const t of tracks)zip.addFile(this.trackPath(t.id),`audio/${t.id}.${t.ext}`,{compressionLevel:1});
    const tmp=dest+'.partial';try{const done=pipeline(zip.outputStream,fs.createWriteStream(tmp));zip.end({forceZip64Format:true});await done;await fsp.rename(tmp,dest);}catch(e){zip.outputStream.destroy();await fsp.rm(tmp,{force:true});throw e;}return dest;
  }
  async importPack(file) {
    
    const stage=await fsp.mkdtemp(path.join(this.cache,'import-'));let zip;
    try{
      zip=await new Promise((ok,no)=>yauzl.open(file,{lazyEntries:true,validateEntrySizes:true,strictFileNames:true},(e,z)=>e?no(e):ok(z)));
      let total=0,count=0,manifest;const files=new Map();const entries=new Set();
      await new Promise((resolve,reject)=>{
        zip.on('error',reject);zip.on('end',resolve);zip.on('entry',async entry=>{try{
          const name=entry.fileName;if(++count>MAX_ITEMS+1||entries.has(name)||entry.generalPurposeBitFlag&1)throw Error('Некорректный архив');entries.add(name);
          if(name!=='manifest.json'&&!/^audio\/[a-f0-9]{64}\.[a-z0-9]{2,5}$/.test(name))throw Error('Недопустимый путь в пакете');
          const limit=name==='manifest.json'?MAX_MANIFEST:MAX_FILE;if(entry.uncompressedSize>limit)throw Error('Превышен размер файла');
          const stream=await new Promise((ok,no)=>zip.openReadStream(entry,(e,s)=>e?no(e):ok(s)));const h=crypto.createHash('sha256');let size=0;
          const guard=new Transform({transform(b,enc,cb){size+=b.length;total+=b.length;if(size>limit||total>MAX_PACK)cb(Error('Превышен лимит распаковки'));else{h.update(b);cb(null,b);}}});
          const dest=path.join(stage,name==='manifest.json'?'manifest.json':path.basename(name));await pipeline(stream,guard,fs.createWriteStream(dest));
          if(name==='manifest.json')manifest=JSON.parse(await fsp.readFile(dest,'utf8'));else files.set(name,{file:dest,hash:h.digest('hex'),size});zip.readEntry();
        }catch(e){zip.close();reject(e);}});zip.readEntry();
      });
      if(!manifest||manifest.format!=='aura-pack'||manifest.version!==1||!Array.isArray(manifest.tracks)||!manifest.tracks.length||manifest.tracks.length>MAX_ITEMS)throw Error('Неизвестная версия AURA Pack');
      const tracks=manifest.tracks.map(t=>{const safe=safeTrack(t);if(t.file!==`audio/${safe.id}.${safe.ext}`)throw Error('Путь трека не соответствует метаданным');const f=files.get(t.file);if(!f||f.hash!==safe.id||f.size!==safe.size)throw Error('Пакет повреждён: контрольная сумма не совпадает');return safe;});
      const trackIds=new Set(tracks.map(t=>t.id));if(trackIds.size!==tracks.length||files.size!==tracks.length)throw Error('Повторяющиеся или лишние записи');
      const playlists=manifest.playlists||[];if(!Array.isArray(playlists))throw Error('Некорректные плейлисты');
      const lists=playlists.map(p=>{if(!Array.isArray(p.trackIds)||p.trackIds.some(id=>!trackIds.has(id)))throw Error('Некорректные ссылки плейлиста');return {id:crypto.randomUUID(),title:cleanText(p.title)||'Плейлист',description:cleanText(p.description,2000),trackIds:p.trackIds,created:Date.now()};});
      const skipped=tracks.filter(t=>!this.byId.has(t.id)&&this.importFilter(t)).map(t=>({file:t.fileName||t.title,duration:t.duration,reason:this.importFilter(t)})),rejected=new Set(tracks.filter(t=>!this.byId.has(t.id)&&this.importFilter(t)).map(t=>t.id)),accepted=tracks.filter(t=>!rejected.has(t.id));for(const p of lists)p.trackIds=p.trackIds.filter(id=>!rejected.has(id));let added=0;for(const t of accepted)if(!this.byId.has(t.id)){await fsp.rename(files.get(`audio/${t.id}.${t.ext}`).file,path.join(this.media,`${t.id}.${t.ext}`));added++;}
      for(const t of accepted)if(!this.byId.has(t.id)){this.adoptCover(t);this.persistTrack(t);this.db.tracks.push(t);}
      this.db.playlists.push(...lists);this.save();return {added,duplicates:accepted.length-added,filtered:skipped.length,skipped,playlists:lists.length};
    } finally {zip?.close();await fsp.rm(stage,{recursive:true,force:true});}
  }
}
module.exports={Library,AUDIO,defaults,settingsPatch,safeTrack,sha,MAX_FILE,MAX_PACK};
