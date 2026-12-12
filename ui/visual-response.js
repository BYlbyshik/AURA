'use strict';
/* A native spectrum updates only a reusable buffer; the canvas owns its paint loop. */
window.AuraSpectrum={bands:new Float32Array(72),at:-Infinity,active:false};
let lastVisualActive=null;
function visualResponseMode(){return state.settings.visualResponse||(state.platform==='android'?'ambient':'reactive');}
function visualizerAccessContent(){
 if(visualResponseMode()!=='reactive')return '<p class="hint">Атмосферный режим — плавное движение без привязки к биту.</p>';
 if(state.platform!=='android')return '<p class="hint">Эффекты реагируют на звук AURA во время воспроизведения.</p>';
 const access=state.visualizerAccess||{};
 if(!access.granted)return `<p class="hint">Android требует разрешение «Микрофон» для анализа аудиовыхода. AURA анализирует только свой звук и не записывает микрофон.</p>${btn('requestVisualizerAccess','Разрешить реакцию на музыку','wave','secondary')}`;
 return `<p class="hint">${access.reason==='unavailable'?'На этом устройстве анализ аудиовыхода недоступен. Используется атмосферный режим.':'Эффекты реагируют на звук AURA во время воспроизведения.'}</p>`;
}
function updateVisualizerAccess(access){if(access?.granted!==undefined)state.visualizerAccess=access;const target=$('#visualizer-access');if(target)target.innerHTML=visualizerAccessContent();}
function syncVisualActivity(){
 if(state.platform!=='android')return;
 const enabled=!document.hidden&&(route==='home'||document.body.classList.contains('room-open'))&&state.settings.motion!==false&&state.settings.visualizer!=='off'&&visualResponseMode()==='reactive';
 if(enabled===lastVisualActive)return;lastVisualActive=enabled;
 bridge.call('visualActivity',{enabled}).then(updateVisualizerAccess).catch(()=>{lastVisualActive=null;});
}
const responseSettingsScreen=settingsScreen;
settingsScreen=function(){const root=document.createElement('div');root.innerHTML=responseSettingsScreen();const field=root.querySelector('[data-setting=visualizer]')?.closest('.setting');if(field)field.insertAdjacentHTML('afterend',settingSelect('visualResponse','Реакция эффектов','Динамика под музыку или независимая анимация',[['reactive','Под музыку'],['ambient','Атмосферный']])+`<div id="visualizer-access">${visualizerAccessContent()}</div>`);const select=root.querySelector('[data-setting=visualResponse]');if(select)for(const option of select.options)option.toggleAttribute('selected',option.value===visualResponseMode());return root.innerHTML;};
const responseRender=render;render=function(){responseRender();syncVisualActivity();};
const responseSave=saveSettings;saveSettings=async function(p,opts){await responseSave(p,opts);if(['visualResponse','motion','visualizer'].some(k=>k in p)){syncVisualActivity();updateVisualizerAccess();}};
const responseActions=handleAction;handleAction=async function(action,node){if(action==='requestVisualizerAccess'){updateVisualizerAccess(await run('requestVisualizerAccess'));return;}return responseActions(action,node);};
new MutationObserver(syncVisualActivity).observe(document.body,{attributes:true,attributeFilter:['class']});
document.addEventListener('visibilitychange',syncVisualActivity);
bridge?.listen(event=>{
 if(event.type==='spectrumState'){window.AuraSpectrum.active=!!event.data.active;if(!event.data.active)window.AuraSpectrum.at=-Infinity;updateVisualizerAccess(event.data);}
 if(event.type==='spectrum'&&Array.isArray(event.data?.bands)&&event.data.bands.length===72){for(let i=0;i<72;i++)window.AuraSpectrum.bands[i]=Math.max(0,Math.min(255,Number(event.data.bands[i])||0))/255;window.AuraSpectrum.at=performance.now();window.AuraSpectrum.active=true;}
});
