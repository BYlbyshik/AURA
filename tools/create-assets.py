"""Generate AURA's own icon and synthetic verification audio; no media downloads."""
import pathlib,math,struct,zlib,wave,array,subprocess
R=pathlib.Path(__file__).resolve().parents[1];out=R/'assets';out.mkdir(exist_ok=True)
def png(size,compression=9):
 rows=[]
 for y in range(size):
  line=bytearray()
  for x in range(size):
   xx=(x+.5)/size;yy=(y+.5)/size;glow=math.exp(-((xx-.5)**2+(yy-.48)**2)*9)
   color=(int(15+29*glow),int(18+18*glow),int(32+54*glow))
   distance=abs(yy-(.28+5.9*(xx-.5)**2))/math.sqrt(1+(11.8*(xx-.5))**2)
   cross=abs(yy-(.635+.035*math.sin((xx-.3)*math.pi*5)))
   if .205<xx<.795 and .2<yy<.83 and distance<.043:
    t=max(0,min(1,(xx-.22)/.56));color=(int(106+135*t),int(233-85*t),int(255-19*t))
   if .315<xx<.72 and cross<.023:color=(225,217,255)
   corner=math.hypot(max(.18-xx,xx-.82,0),max(.18-yy,yy-.82,0));alpha=255 if corner<.18 else 0
   line.extend((*color,alpha))
  rows.append(b'\x00'+bytes(line))
 def chunk(t,b):return struct.pack('>I',len(b))+t+b+struct.pack('>I',zlib.crc32(t+b)&0xffffffff)
 return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',size,size,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(b''.join(rows),compression))+chunk(b'IEND',b'')
data=png(256);(out/'aura.png').write_bytes(png(512));(out/'aura.ico').write_bytes(struct.pack('<HHH',0,1,1)+struct.pack('<BBBBHHII',0,0,0,0,1,32,len(data),22)+data)
fixtures=R/'artifacts/fixtures';fixtures.mkdir(parents=True,exist_ok=True)
(fixtures/'embedded-cover.png').write_bytes(png(1024,0))
for name,freq in [('First Light',220),('Night Drive',330),('Transient',440)]:
 with wave.open(str(fixtures/(name+'.wav')),'wb') as w:
  w.setnchannels(2);w.setsampwidth(2);w.setframerate(48000);samples=array.array('h')
  for i in range(48000*5):
   fade=min(1,i/3000,(48000*5-i)/3000);v=int(1100*fade*(math.sin(2*math.pi*freq*i/48000)+.25*math.sin(2*math.pi*freq*2.5*i/48000)+.18*math.sin(2*math.pi*freq*4*i/48000)))
   samples.extend([v,v])
  w.writeframes(samples.tobytes())
ffmpeg=R/'node_modules/ffmpeg-static/ffmpeg.exe'
for ext,codec in [('flac','flac'),('mp3','libmp3lame'),('wv','wavpack')]:
 args=[str(ffmpeg),'-y','-v','error','-i',str(fixtures/'First Light.wav')]
 if ext in ['flac','mp3']:args+=['-i',str(fixtures/'embedded-cover.png'),'-map','0:a','-map','1:v','-c:v','copy','-disposition:v','attached_pic']
 args+=['-c:a',codec,'-metadata','title=First Light','-metadata','artist=AURA Test Ensemble','-metadata','album=Local Sessions','-metadata','genre=Ambient','-metadata','STYLE=Atmospheric','-metadata','RELEASETYPE=album']
 if ext=='flac':args+=['-ar','96000','-sample_fmt','s32']
 subprocess.run(args+[str(fixtures/('First Light.'+ext))],check=True)
print('Created AURA icons and synthetic audio with embedded artwork larger than 1 MB.')
