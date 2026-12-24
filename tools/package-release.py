"""Verify shipped assets, gather evidence, and create a source-only archive."""
from pathlib import Path
import json,struct,hashlib,zipfile,xml.etree.ElementTree as ET,shutil,argparse
parser=argparse.ArgumentParser();parser.add_argument('--android-only',action='store_true');parser.add_argument('--windows-only',action='store_true');args=parser.parse_args();androidOnly=args.android_only;windowsOnly=args.windows_only;assert not (androidOnly and windowsOnly)
R=Path(__file__).resolve().parents[1]
VERSION=json.loads((R/'package.json').read_text(encoding='utf-8'))['version']
A=R/'artifacts';V=A/'verification';V.mkdir(exist_ok=True)
def sha(path):
 h=hashlib.sha256()
 with path.open('rb') as f:
  for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
 return h.hexdigest()
apk=A/f'AURA-{VERSION}-Android.apk'
segments=[]
if not windowsOnly:
 with zipfile.ZipFile(apk) as z:
  for name in sorted(p.name for p in (R/'ui').iterdir() if p.is_file()):
   assert z.read('assets/'+name)==(R/'ui'/name).read_bytes(),'Stale APK asset: '+name
  for name in z.namelist():
   if not name.endswith('.so'):continue
   b=z.read(name);bits=b[4];assert b[:4]==b'\x7fELF'
   if bits==2:
    off=struct.unpack_from('<Q',b,32)[0];size,count=struct.unpack_from('<HH',b,54)
    aligns=[struct.unpack_from('<Q',b,off+i*size+48)[0] for i in range(count) if struct.unpack_from('<I',b,off+i*size)[0]==1]
    assert aligns and min(aligns)>=16384,(name,aligns)
    segments.append({'library':name,'minLoadSegmentAlignment':min(aligns),'passed':True})

native=None
if not windowsOnly:
 native=ET.parse(R/'android/app/build/test-results/testReleaseUnitTest/TEST-app.aura.music.LibraryTest.xml').getroot()
 assert native.attrib['failures']=='0' and native.attrib['errors']=='0'

coreCount=None;locales=None;ui=None;experience=None
if not androidOnly:
 locales=json.loads((V/'localization-results.json').read_text(encoding='utf-8'));assert locales['passed'] and not locales.get('errors')
 coreLog=(V/'core-tests.log').read_text(encoding='utf-8-sig');import re
 coreCount=int(re.search(r'^# tests (\d+)',coreLog,re.M).group(1));assert re.search(r'^# fail 0$',coreLog,re.M)
 ui=json.loads((V/'ui-results.json').read_text(encoding='utf-8'));assert ui['passed'] and not ui.get('errors')
if not windowsOnly:
 shutil.copyfile(R/'android/app/build/reports/lint-results-release.html',V/'android-lint.html')
 shutil.copyfile(R/'android/app/build/test-results/testReleaseUnitTest/TEST-app.aura.music.LibraryTest.xml',V/'android-tests.xml')

if not androidOnly:
 experience=json.loads((V/'experience-results.json').read_text(encoding='utf-8'));assert experience['passed'] and not experience['errors']
androidUi=json.loads((V/'android-ui-results.json').read_text(encoding='utf-8'));assert androidUi['passed'] and not androidUi['errors']
storageEvidence=None
if not androidOnly:
 storageEvidence=json.loads((V/'storage-e2e-results.json').read_text(encoding='utf-8'));assert storageEvidence['passed'] and not storageEvidence['errors']
source=A/f'AURA-{VERSION}-Source.zip'
files=[R/'.gitattributes',R/'package.json',R/'package-lock.json',R/'LICENSE',R/'THIRD_PARTY.md',R/'README.ru.md',R/'README.md',R/'CHANGELOG.md',R/'CONTRIBUTING.md',R/'.gitignore']
for directory in ['ui','desktop','assets','licenses','docs','tests','installer']:
 files.extend(p for p in (R/directory).rglob('*') if p.is_file() and p.suffix.lower()!='.exe' and not p.relative_to(R).as_posix().startswith('docs/telegram/'))
for name in ['build-windows.ps1','build-update-helper.cjs','build-setup-ui.cjs','verify-components.cjs','build-bot-api.ps1','package-components.py','build-android.ps1','prepare_android.py','create-assets.py','verify-ui.cjs','verify-package.cjs','verify-localization.cjs','verify-experience.cjs','verify-android-ui.cjs','verify-storage-move.cjs','verify-library-scale.cjs','package-release.py']:
 files.append(R/'tools'/name)
for name in ['settings.gradle.kts','build.gradle.kts','gradle.properties','app/build.gradle.kts']:
 files.append(R/'android'/name)
files.extend(p for p in (R/'android/app/src').rglob('*') if p.is_file())
with zipfile.ZipFile(source,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for p in sorted(set(files)):z.write(p,'AURA/'+p.relative_to(R).as_posix())
releaseFiles=([A/f'windows/AURA-{VERSION}-Windows-x64-Setup.exe',A/f'windows/AURA-{VERSION}-Windows-x64-Portable.exe',source] if windowsOnly else [apk,source]) if (androidOnly or windowsOnly) else [apk,A/f'windows/AURA-{VERSION}-Windows-x64-Setup.exe',A/f'windows/AURA-{VERSION}-Windows-x64-Portable.exe',source]
if windowsOnly:
 catalog=json.loads((R/'desktop/component-catalog.json').read_text(encoding='utf-8'))
 for item in catalog.values():
  if '/download/v'+VERSION+'/' in item['url']:releaseFiles.append(A/'components'/item['url'].rsplit('/',1)[1])
report={'version':VERSION,'coreTests':None if androidOnly else {'passed':coreCount,'failed':0},'androidJVMTests':None if windowsOnly else {'passed':int(native.attrib['tests']),'failed':0},'uiScenarios':ui,'localizationScenarios':locales,'experienceScenarios':experience,'androidUIScenarios':None if windowsOnly else androidUi,'storageMigration':storageEvidence,'android':None if windowsOnly else {'signature':'v2 verified by apksigner','zipAlignment':'16 KiB verified by zipalign','elf64LoadSegments':segments,'assetsMatchSource':True,'deviceRuntimeTested':False},'windows':None if androidOnly else {'codeSigned':False},'files':[{'name':p.relative_to(A).as_posix(),'bytes':p.stat().st_size,'sha256':sha(p)} for p in releaseFiles]}
if windowsOnly and (V/'updater-integration.json').exists():
 updaterEvidence=json.loads((V/'updater-integration.json').read_text(encoding='utf-8'));assert updaterEvidence['passed'];report['updaterIntegration']=updaterEvidence
if (V/'telegram-verification.json').exists():report['telegram']=json.loads((V/'telegram-verification.json').read_text(encoding='utf-8'))

if windowsOnly:
 components=json.loads((V/'components-verification.json').read_text(encoding='utf-8'));assert components['passed'];report['components']=components
if (V/'scale-results.json').exists():report['scale']=json.loads((V/'scale-results.json').read_text(encoding='utf-8'))
(V/'release-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
(A/'SHA256SUMS.txt').write_text('\n'.join(f"{f['sha256']}  {f['name']}" for f in report['files'])+'\n',encoding='utf-8')
print(json.dumps({'coreTests':coreCount,'androidTests':None if windowsOnly else int(native.attrib['tests']),'uiScenarios':None if androidOnly else len(ui['results']),'nativeELF64Aligned':len(segments),'files':report['files']},ensure_ascii=False,indent=2))
