"""Install the exact build SDK into this project, without changing system settings."""
import pathlib, urllib.request, xml.etree.ElementTree as ET, zipfile, shutil, hashlib, json
ROOT = pathlib.Path(__file__).resolve().parents[1]
SDK = ROOT / '.build-cache' / 'android-sdk'
BASE = 'https://dl.google.com/android/repository/'
SDK.mkdir(parents=True, exist_ok=True)
def get(url, dest):
    if not dest.exists():
        print('Downloading', url, flush=True)
        with urllib.request.urlopen(url, timeout=180) as r, open(str(dest)+'.partial', 'wb') as f:
            shutil.copyfileobj(r, f)
        pathlib.Path(str(dest)+'.partial').replace(dest)
def install(repo, package, target):
    marker = SDK / target / 'source.properties'
    if marker.exists(): return
    doc = ET.fromstring(urllib.request.urlopen(BASE+repo, timeout=90).read())
    node = next(n for n in reversed(list(doc)) if n.tag.endswith('remotePackage') and n.attrib['path']==package)
    archives = next(n for n in node if n.tag.endswith('archives'))
    archive = next(n for n in archives if any(x.tag.endswith('host-os') and x.text=='windows' for x in n) or not any(x.tag.endswith('host-os') for x in n))
    complete = next(n for n in archive if n.tag.endswith('complete'))
    url = next(n.text for n in complete if n.tag.endswith('url'))
    expected = next((n.text for n in complete if n.tag.endswith('checksum')), None)
    dest=ROOT/'.build-cache'/pathlib.Path(url).name
    get(BASE+url,dest)
    if expected:
        actual=hashlib.sha1(dest.read_bytes()).hexdigest()
        if actual != expected: raise RuntimeError('SDK checksum mismatch: '+url)
    temp=SDK/'unpack'; temp.mkdir(exist_ok=True)
    with zipfile.ZipFile(dest) as z: z.extractall(temp)
    dirs=list(temp.iterdir()); out=SDK/target; out.parent.mkdir(parents=True,exist_ok=True)
    if len(dirs)==1 and dirs[0].is_dir(): shutil.move(str(dirs[0]),str(out))
    else: shutil.move(str(temp),str(out))
    if temp.exists(): temp.rmdir()
    print('Installed',package,flush=True)
install('repository2-1.xml','platforms;android-36','platforms/android-36')
install('repository2-1.xml','build-tools;36.0.0','build-tools/36.0.0')
(SDK/'licenses').mkdir(exist_ok=True)
(SDK/'licenses'/'android-sdk-license').write_text('8933bad161af4178b1185d1a37fbf41ea5269c55\nd56f5187479451eabf01fb78af6dfcb131a6481e\n24333f8a63b6825ea9c5514f83c2829b004d1fee\n')
(ROOT/'android'/'local.properties').write_text('sdk.dir='+str(SDK).replace('\\','/').replace(':','\\:')+'\n')
print(json.dumps({'sdk':str(SDK),'compileSdk':36,'buildTools':'36.0.0'}),flush=True)
