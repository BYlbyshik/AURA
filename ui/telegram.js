'use strict';
let telegramInfo=null,telegramPairing=null;
const tgText=value=>window.AURA_I18N?.t(value)||value;
function telegramLive(){
 const info=telegramInfo||{},paired=info.owner,labels={disabled:'Бот выключен',pairing:'Ожидает владельца',connected:'Владелец подключён',error:'Ошибка подключения'};
 if(paired)telegramPairing=null;
 const valid=telegramPairing&&telegramPairing.expiresAt>Date.now();
 return '<div class="telegram-status"><span class="status-dot"></span><strong>'+E(tgText(labels[info.phase]||'Не подключён'))+'</strong>'+(info.bot?'<span translate="no">@'+E(info.bot.username)+'</span>':'')+'</div>'+
 (info.error?'<p class="danger-text" translate="no">'+E(info.error)+'</p>':'')+
 (paired?'<div class="telegram-owner">'+icon('shield')+'<div><small>'+E(tgText('Доступ только владельцу'))+'</small><strong translate="no">'+E(paired.name)+(paired.username?' · @'+E(paired.username):'')+'</strong></div></div>':info.configured?'<p class="hint">'+E(tgText('Откройте бота и отправьте ему код из AURA. Код действует 10 минут и используется один раз.'))+'</p>'+(valid?'<div class="telegram-pair"><code translate="no">'+E(telegramPairing.code)+'</code>'+btn('telegramCopyCode',tgText('Скопировать код'),'copy','secondary')+'</div>':'')+btn('telegramCode',tgText('Получить новый код'),'shield','secondary'):'')+
 (info.configured?'<div class="heading-actions">'+btn('telegramOpen',tgText('Открыть бота'),'send','secondary')+btn('telegramToggle',tgText(info.enabled?'Выключить бота':'Включить бота'),info.enabled?'pause':'play','ghost')+(paired?btn('telegramReset',tgText('Сбросить владельца'),'shield','ghost'):'')+'</div>':'');
}
function telegramPanel(){if(state.platform!=='windows')return '';return '<section class="panel telegram-panel" id="telegram-panel"><div class="telegram-heading">'+icon('send')+'<div><div class="eyebrow">AURA / TELEGRAM</div><h2>'+E(tgText('Ваша музыка в Telegram'))+'</h2></div></div><p>'+E(tgText('Личный бот: библиотека, книги, плейлисты, прослушивание и загрузка музыки прямо на ваш компьютер.'))+'</p><div id="telegram-live">'+telegramLive()+'</div><details class="telegram-connect" '+(!(telegramInfo?.configured)?'open':'')+'><summary>'+E(tgText(telegramInfo?.configured?'Подключить другого бота':'Подключить Telegram-бота'))+'</summary><p class="hint">'+E(tgText('Создайте бота в BotFather и вставьте токен. Он хранится в защищённом хранилище этого компьютера.'))+'</p><label class="field">'+E(tgText('Токен бота'))+'<input id="telegram-token" type="password" autocomplete="new-password" spellcheck="false" placeholder="123456789:…"></label>'+btn('telegramConfigure',tgText('Подключить бота'),'send')+'</details><p class="subtle-label">'+E(tgText('AURA должна быть запущена на компьютере. Бот работает через интернет, открывать порты не требуется.'))+'</p><p class="subtle-label" id="telegram-limits">'+E(tgText(telegramInfo?.apiMode==='local'?'Локальный Bot API: загрузка без лимита Bot API, отправка — до 2000 МБ.':'Лимиты облачного Telegram Bot API: загрузка в AURA — до 20 МБ, отправка из библиотеки — до 50 МБ на файл.'))+'</p></section>';}
function receiveTelegram(info){if(!info||!('configured'in info))return;telegramInfo=info;state.telegram=info;const node=$('#telegram-live');if(node)node.innerHTML=telegramLive();const limits=$('#telegram-limits');if(limits)limits.textContent=tgText(info.apiMode==='local'?'Локальный Bot API: загрузка без лимита Bot API, отправка — до 2000 МБ.':'Лимиты облачного Telegram Bot API: загрузка в AURA — до 20 МБ, отправка из библиотеки — до 50 МБ на файл.');}
const tgSettings=settingsScreen;settingsScreen=function(){return tgSettings()+telegramPanel();};
const tgMerge=merge;merge=function(next){tgMerge(next);if(next?.telegram)receiveTelegram(next.telegram);};
const tgRender=render;render=function(){if(state.telegram)telegramInfo=state.telegram;tgRender();};
const tgActions=handleAction;handleAction=async function(action,node){
 if(!action.startsWith('telegram'))return tgActions(action,node);
 if(action==='telegramCopyCode'){if(telegramPairing)await run('copy',{text:telegramPairing.code});return;}
 if(action==='telegramOpen'){await run('telegramOpen');return;}
 if(action==='telegramReset'){modal('<p>'+E(tgText('Прежний владелец сразу потеряет доступ. Для новой привязки потребуется новый код из AURA.'))+'</p><div class="modal-actions">'+btn('closeModal',tgText('Отмена'),'close','ghost')+btn('telegramConfirmReset',tgText('Сбросить владельца'),'shield')+'</div>');modalTitle(tgText('Сбросить владельца'));return;}
 node.disabled=true;try{let result;if(action==='telegramConfigure'){const token=$('#telegram-token').value.trim();result=await run('telegramConfigure',{token});$('#telegram-token').value='';}
 else if(action==='telegramCode')result=await run('telegramCode');
 else if(action==='telegramToggle')result={state:await run('telegramEnable',{enabled:!telegramInfo?.enabled})};
 else if(action==='telegramConfirmReset'){result=await run('telegramReset');closeModal();}
 if(result){if(result.pairing)telegramPairing=result.pairing;receiveTelegram(result.state||result);}
 }finally{if(node.isConnected)node.disabled=false;}
};
bridge?.listen(async event=>{
 if(event.type==='telegramState'){receiveTelegram(event.data);return;}
 if(event.type!=='telegramTransport')return;
 const data=event.data;let error=null;
 try{
  if(data.command==='playTrack'){const ids=(data.queue||[]).filter(id=>getTrack(id)&&!getTrack(id).temporary);if(!ids.includes(data.id))throw Error('Track missing');await startQueue(ids,data.id,false);}
  else if(data.command==='play')await toggle(true);
  else if(data.command==='pause')await toggle(false);
  else if(data.command==='next')await nextTrack(1);
  else if(data.command==='previous')await nextTrack(-1);
  else if(data.command!=='state')throw Error('Invalid command');
 }catch{error=true;}
 await bridge.call('telegramResult',{requestId:data.requestId,error,result:{id:transport.id,playing:transport.playing,position:transport.position}}).catch(()=>{});
});
if(bridge?.platform==='windows')bridge.call('telegramState').then(receiveTelegram).catch(()=>{});


setInterval(()=>{if(telegramPairing&&telegramPairing.expiresAt<=Date.now()){telegramPairing=null;const root=$('#telegram-live');if(root)root.innerHTML=telegramLive();}},1000);
