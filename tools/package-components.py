from pathlib import Path
import shutil,hashlib,json,zipfile,subprocess
root=Path(__file__).resolve().parents[1];cache=root/'.build-cache/components';stage=cache/'dist';stage.mkdir(parents=True,exist_ok=True)
licenses={
'Telegram-Bot-API-BSL.txt':cache/'telegram-bot-api/LICENSE_1_0.txt',
'TDLib-BSL.txt':cache/'telegram-bot-api/td/LICENSE_1_0.txt',
'OpenSSL-Apache-2.txt':Path('C:/msys64/ucrt64/share/licenses/openssl/LICENSE'),
'zlib-LICENSE.txt':Path('C:/msys64/ucrt64/share/licenses/zlib/LICENSE'),
'winpthreads-LICENSE.txt':Path('C:/msys64/ucrt64/share/licenses/winpthreads/COPYING'),
'GCC-Runtime-Exception.txt':Path('C:/msys64/ucrt64/share/licenses/gcc-libs/COPYING.RUNTIME'),
'GCC-GPLv3.txt':Path('C:/msys64/ucrt64/share/licenses/gcc-libs/COPYING3')}
for name,source in licenses.items():
 if not source.exists():
  source=next(source.parent.glob('LICENSE*'))
 shutil.copyfile(source,root/'licenses'/name)
ffmpeg=[('ffmpeg.exe',root/'node_modules/ffmpeg-static/ffmpeg.exe'),('FFmpeg-GPLv3.txt',root/'licenses/FFmpeg-GPLv3.txt'),('FFmpeg-build-and-source.txt',root/'licenses/FFmpeg-build-and-source.txt')]
bot=[('telegram-bot-api.exe',cache/'bot-api-build/telegram-bot-api.exe'),('libwinpthread-1.dll',Path('C:/msys64/ucrt64/bin/libwinpthread-1.dll'))]+[(n,root/'licenses'/n) for n in licenses]
versions={'ffmpeg':'6.1.1','telegram-bot-api':'10.5'};catalog={};out=root/'artifacts/components';out.mkdir(parents=True,exist_ok=True)
for id,files in [('ffmpeg',ffmpeg),('telegram-bot-api',bot)]:
 directory=stage/id;directory.mkdir(exist_ok=True)
 for name,source in files:shutil.copyfile(source,directory/name)
 if id=='telegram-bot-api':subprocess.run(['C:/msys64/ucrt64/bin/strip.exe',str(directory/'telegram-bot-api.exe')],check=True)
 archive=out/f'AURA-Component-{id}-{versions[id]}-Windows-x64.zip'
 entries=[]
 with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
  for name,_ in files:
   data=(directory/name).read_bytes();entry={'name':name,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()}
   if name.endswith('.txt'):entry['source']='licenses/'+name
   entries.append(entry);info=zipfile.ZipInfo(name,(2026,1,1,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;z.writestr(info,data)
 catalog[id]={'title':'FFmpeg' if id=='ffmpeg' else 'Telegram Bot API','version':versions[id],'executable':files[0][0],'url':'https://github.com/BYlbyshik/AURA/releases/download/v'+json.loads((root/'package.json').read_text(encoding='utf-8'))['version']+'/'+archive.name,'bytes':archive.stat().st_size,'sha256':hashlib.sha256(archive.read_bytes()).hexdigest(),'files':entries}
(root/'desktop/component-catalog.json').write_text(json.dumps(catalog,indent=2)+'\n',encoding='utf-8')
print(json.dumps({id:{'bytes':x['bytes'],'files':[f['name'] for f in x['files']]} for id,x in catalog.items()},indent=2))
