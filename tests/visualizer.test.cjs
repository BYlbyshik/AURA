const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../ui/visualizer.js'),'utf8');
function scene(size,{mode="reactive",useNative=false}={}){
 let lines=[],from,db=-75;
 const gradient={addColorStop(){}},context=new Proxy({createRadialGradient:()=>gradient,createLinearGradient:()=>gradient,moveTo:(x,y)=>{from=[x,y];},lineTo:(x,y)=>{lines.push([from,[x,y]]);}},{get:(o,k)=>k in o?o[k]:()=>{}});
 const rect={left:70,top:95,width:size,height:size},cover=size*.52,canvas={isConnected:true,getContext:()=>context,getBoundingClientRect:()=>rect};
 const scope={window:{},document:{body:{classList:{contains:()=>false}},querySelector:()=>({getBoundingClientRect:()=>({left:rect.left+(size-cover)/2,top:rect.top+(size-cover)/2,width:cover,height:cover})})},devicePixelRatio:1,requestAnimationFrame:()=>1,cancelAnimationFrame(){}};
 vm.runInNewContext(source,scope);scope.AuraVisual=scope.window.AuraVisual;
 scope.window.AuraSpectrum={bands:new Float32Array(72),active:true,at:0};
 const analyser={frequencyBinCount:1024,context:{sampleRate:48000},getFloatFrequencyData:out=>{for(let i=0;i<out.length;i++)out[i]=typeof db==='function'?db(i):db;}};
 const visual=new scope.AuraVisual(canvas,()=>({immersive:true,playing:true,analyser:useNative?null:analyser,settings:{visualResponse:mode,visualizer:'bars',visualIntensity:1.7,motion:true}}));let time=0;
 return {visual,setDB:value=>db=value,setNative:(bands)=>{scope.window.AuraSpectrum.bands.set(bands);scope.window.AuraSpectrum.at=time;},frame(){lines=[];visual.draw(time+=40);return lines;},size};
}
test('radial peaks fit desktop and mobile fields without per-angle clipping',()=>{
 for(const size of [260,320,460,600]){const s=scene(size);s.setDB(i=>-12-(i%17)*3);let lines;for(let i=0;i<15;i++)lines=s.frame();assert.equal(lines.length,144);const scales=[];for(let i=0;i<lines.length;i++){const [a,b]=lines[i];for(const [x,y]of [a,b])assert.ok(x>=10&&y>=10&&x<=size-10&&y<=size-10,'Ray outside its field');const n=i<72?i:143-i,extension=Math.hypot(b[0]-size/2,b[1]-size/2)-Math.hypot(a[0]-size/2,a[1]-size/2)-3;scales.push(extension/Math.pow(s.visual.detail[n],1.15));}assert.ok(Math.max(...scales)-Math.min(...scales)<.001,'All peak proportions must use the same fit scale');}
});
test('quiet music stays quiet and a real transient rises distinctly before decaying',()=>{
 const s=scene(460);let quiet;for(let i=0;i<200;i++)quiet=s.frame();const longest=lines=>Math.max(...lines.map(([a,b])=>Math.hypot(b[0]-a[0],b[1]-a[1])));const low=longest(quiet);s.setDB(i=>i>20&&i<60?-8:-75);let high=0;for(let i=0;i<4;i++)high=Math.max(high,longest(s.frame()));assert.ok(high>low*4,`${high} vs ${low}`);s.setDB(-75);let settled;for(let i=0;i<200;i++)settled=s.frame();assert.ok(longest(settled)<high*.4);
});
test('floating-point spectral input preserves differences above the byte analyser ceiling',()=>{
 const a=scene(460),b=scene(460);a.setDB(-29);b.setDB(-12);for(let i=0;i<200;i++){a.frame();b.frame();}assert.ok(b.visual.levels[20]>a.visual.levels[20]*1.6);
});

test('native reactive frames follow actual bands while the ambient option ignores audio',()=>{
 const native=scene(460,{useNative:true}),silence=new Float32Array(72);native.setNative(silence);for(let i=0;i<4;i++)native.frame();assert.equal(Math.max(...native.visual.levels),0);
 const tone=new Float32Array(72);tone[30]=1;native.setNative(tone);for(let i=0;i<4;i++)native.frame();assert.ok(native.visual.levels[30]>.9);assert.equal(native.visual.levels[5],0);
 const a=scene(460,{mode:'ambient'}),b=scene(460,{mode:'ambient'});a.setDB(-8);b.setDB(-90);for(let i=0;i<20;i++){a.frame();b.frame();}assert.deepEqual(Array.from(a.visual.levels),Array.from(b.visual.levels));assert.ok(Math.max(...a.visual.levels)>0);
});
