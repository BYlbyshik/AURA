const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('aura',{platform:'windows',orbitSnapshot:data=>ipcRenderer.send('aura:orbit-snapshot',data),call:(action,p={})=>ipcRenderer.invoke('aura:call',action,p),listen:callback=>{const fn=(_,e)=>callback(e);ipcRenderer.on('aura:event',fn);return()=>ipcRenderer.removeListener('aura:event',fn);}});
