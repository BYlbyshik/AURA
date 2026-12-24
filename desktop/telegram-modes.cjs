'use strict';
/** Coordinate API changes without dropping ownership or stopping a working cloud bot during preparation. */
class TelegramModes {
 constructor({bot,local,components}){Object.assign(this,{bot,local,components});}
 resume(){if(this.bot.config.enabled)this.bot.start();else this.bot.publish('disabled');}
 async useLocal({apiId='',apiHash=''}={}){
  if(!this.bot.snapshot().configured)throw Error('Сначала подключите Telegram-бота по токену.');
  if(apiId||apiHash)await this.local.configure(apiId,apiHash);
  if(!this.local.snapshot().credentialsConfigured)throw Error('Для режима 2000 МБ укажите API ID и API Hash.');
  if(this.components.controllers.has('telegram-bot-api'))throw Error('Дождитесь завершения загрузки Telegram Bot API.');
  try{await this.components.binary('telegram-bot-api');}catch(e){if(e.code!=='COMPONENT_REQUIRED')throw e;await this.components.install('telegram-bot-api');await this.components.binary('telegram-bot-api');}
  await this.bot.stop(false);
  try{const transport=await this.local.start(this.bot.config.bot?.id);if(this.bot.config.apiMode!=='local')await this.bot.api('logOut');this.bot.config.apiMode='local';this.bot.local=transport;await this.bot.save();await this.bot.api('getMe');this.resume();return {telegram:this.bot.snapshot(),telegramLocal:this.local.snapshot()};}
  catch(e){if(this.bot.config.apiMode!=='local'){await this.local.stop();this.bot.local=null;this.resume();}else this.bot.publish('error',e.message);throw e;}
 }
 async useCloud({forget=false}={}){
  if(this.bot.config.apiMode==='local'){
   if(!this.local.snapshot().running)this.bot.local=await this.local.start(this.bot.config.bot?.id);
   await this.bot.stop(false);
   try{await this.bot.api('logOut');await this.local.stop();this.bot.local=null;this.bot.config.apiMode='cloud';await this.bot.save();}catch(e){this.bot.publish('error',e.message);throw e;}
   this.resume();
  }
  if(forget)await this.local.forget();
  this.bot.publish(this.bot.phase,this.bot.error);return {telegram:this.bot.snapshot(),telegramLocal:this.local.snapshot()};
 }
}
module.exports={TelegramModes};
