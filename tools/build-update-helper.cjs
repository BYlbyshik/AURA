const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
if(process.platform!=='win32'){console.log('Windows update helper is built on Windows.');process.exit(0);}
const root=path.resolve(__dirname,'..'),framework=path.join(process.env.SystemRoot||'C:\\Windows','Microsoft.NET');
const compiler=['Framework64','Framework'].map(name=>path.join(framework,name,'v4.0.30319','csc.exe')).find(fs.existsSync);
if(!compiler)throw Error('Windows .NET Framework C# compiler was not found');
const crypto=require('node:crypto'),source=path.join(root,'desktop/update-helper.cs'),output=path.join(root,'desktop/update-helper.exe'),stamp=path.join(root,'.build-cache/update-helper.json');
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
try{const saved=JSON.parse(fs.readFileSync(stamp,'utf8'));if(saved.source===hash(source)&&saved.binary===hash(output)){console.log('Windows update helper is current.');process.exit(0);}}catch{}
const result=spawnSync(compiler,['/nologo','/target:winexe','/optimize+','/platform:anycpu','/out:'+path.join(root,'desktop/update-helper.exe'),path.join(root,'desktop/update-helper.cs')],{cwd:root,windowsHide:true,stdio:'inherit'});
if(result.error)throw result.error;if(result.status!==0)process.exit(result.status||1);
fs.mkdirSync(path.dirname(stamp),{recursive:true});fs.writeFileSync(stamp,JSON.stringify({source:hash(source),binary:hash(output)}));
console.log('Windows update helper built.');
