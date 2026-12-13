const http=require('node:http'),fs=require('node:fs'),fsp=fs.promises,path=require('node:path'),crypto=require('node:crypto'),os=require('node:os');

// Explicitly enabled, read-only sharing with devices on the local network.
function localPeer(address=''){
 address=address.replace(/^::ffff:/,'');
 if(address==='::1'||/^(?:fc|fd)[a-f0-9]{2}:/i.test(address)||/^fe[89ab][a-f0-9]:/i.test(address))return true;
 const n=address.split('.').map(Number);
 return n.length===4&&n.every(v=>Number.isInteger(v)&&v>=0&&v<=255)&&(n[0]===10||n[0]===127||(n[0]===100&&n[1]>=64&&n[1]<=127)||(n[0]===192&&n[1]===168)||(n[0]===172&&n[1]>=16&&n[1]<=31));
}
function createLanServer(library){return http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if((!library.db.settings?.hostAllowRemote&&!localPeer(req.socket.remoteAddress))||req.headers.origin){res.writeHead(403);res.end();return;}
 if(req.method!=='GET'&&!(req.method==='POST'&&req.url==='/v1/bundle')){res.writeHead(405);res.end();return;}
 let dest;
 try{
  if(req.url==='/v1/library'&&req.method==='GET'){
   res.setHeader('Content-Type','application/json; charset=utf-8');
   res.end(JSON.stringify({version:1,selectiveDownload:true,title:os.hostname()+' · AURA',tracks:library.db.tracks.map(({cover,...t})=>t),playlists:library.db.playlists}));return;
  }
  if(req.url!=='/v1/bundle'){res.writeHead(404);res.end();return;}
  let ids=library.db.tracks.map(t=>t.id),playlistIds=library.db.playlists.map(p=>p.id);
  if(req.method==='POST'){
   let size=0;const chunks=[];
   for await(const b of req){size+=b.length;if(size>16*1024*1024){res.writeHead(413);res.end();return;}chunks.push(b);}
   const body=JSON.parse(Buffer.concat(chunks).toString('utf8'));
   if(!Array.isArray(body.ids)||!body.ids.length||body.ids.some(id=>typeof id!=='string'||!/^[a-f0-9]{64}$/.test(id))){res.writeHead(400);res.end();return;}
   const available=new Set(ids);if(body.ids.some(id=>!available.has(id))){res.writeHead(409);res.end();return;}
   ids=[...new Set(body.ids)];playlistIds=[]; // The client restores complete playlists from the compared catalogue.
  }
  dest=path.join(library.cache,crypto.randomUUID()+'.aurapack');
  await library.exportPack(dest,{ids,playlistIds});
  if(res.destroyed){await fsp.rm(dest,{force:true});return;}
  res.setHeader('Content-Type','application/x-aurapack');res.setHeader('Content-Length',(await fsp.stat(dest)).size);
  const file=dest,stream=fs.createReadStream(file);dest=null;
  stream.on('error',()=>res.destroy());res.on('close',()=>{stream.destroy();fsp.rm(file,{force:true}).catch(()=>{});});stream.pipe(res);
 }catch(e){if(!res.headersSent)res.writeHead(500);res.end('Не удалось подготовить библиотеку');}
 finally{if(dest)await fsp.rm(dest,{force:true}).catch(()=>{});}
});}
module.exports={createLanServer,localPeer};
