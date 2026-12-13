'use strict';
/* Numeric collation is shared by the library view and its playback queue. */
const AuraLibrarySort=(()=>{
 const modes=['added','title','artist','album','track','duration','plays','year','random'];
 const collators=new Map();
 function collator(language){if(!collators.has(language))collators.set(language,new Intl.Collator(language,{numeric:true,sensitivity:'base'}));return collators.get(language);}
 function ordinal(value){if(value&&typeof value==='object')value=value.no;const n=parseInt(String(value??'').split('/')[0],10);return Number.isFinite(n)&&n>0?n:0;}
 function sortTracks(tracks,{sort='added',direction='desc',language='ru',ranks=new Map()}={}){
  const c=collator(language),text=(a,b)=>{a=String(a||'').trim();b=String(b||'').trim();return !a||!b?(a? -1:b?1:0):c.compare(a,b);};
  const number=t=>ordinal(t.trackNumber||t.fileInfo?.tags?.trackNumber||t.fileInfo?.tags?.track),disc=t=>ordinal(t.discNumber||t.fileInfo?.tags?.discNumber||t.fileInfo?.tags?.disk)||1;
  const sequence=(a,b)=>{const an=number(a),bn=number(b);return disc(a)-disc(b)||(an&&bn?an-bn:an?-1:bn?1:0)||text(a.title,b.title)||text(a.fileName,b.fileName);};
  const artist=(a,b)=>text(a.artist||a.albumArtist,b.artist||b.albumArtist),album=(a,b)=>text(a.album,b.album);
  if(sort==='random')for(const t of tracks)if(!ranks.has(t.id))ranks.set(t.id,Math.random());
  const compare={added:(a,b)=>(a.added||0)-(b.added||0),title:(a,b)=>text(a.title,b.title)||artist(a,b)||album(a,b),artist:(a,b)=>artist(a,b)||album(a,b)||sequence(a,b),album:(a,b)=>album(a,b)||artist(a,b)||sequence(a,b),track:(a,b)=>album(a,b)||artist(a,b)||sequence(a,b),duration:(a,b)=>(a.duration||0)-(b.duration||0),plays:(a,b)=>(a.plays||0)-(b.plays||0),year:(a,b)=>(a.year||0)-(b.year||0),random:(a,b)=>ranks.get(a.id)-ranks.get(b.id)}[sort]||((a,b)=>(a.added||0)-(b.added||0));
  return [...tracks].sort((a,b)=>(sort!=='random'&&direction==='desc'?-1:1)*compare(a,b)||text(a.title,b.title)||String(a.id).localeCompare(String(b.id)));
 }
 return {modes,ordinal,sortTracks};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=AuraLibrarySort;
else {
 const librarySortLabels={added:'По дате добавления',title:'По названию',artist:'По автору / исполнителю',album:'По альбому / книге',track:'По номеру трека / главы',duration:'По длительности',plays:'По прослушиваниям',year:'По году',random:'В случайном порядке'};
 const librarySortRanks=new Map(),librarySortText=text=>window.AURA_I18N?.t(text)||text;
 const unsortedLibraryTracks=filteredTracks;
 filteredTracks=function(base=state.tracks){return AuraLibrarySort.sortTracks(unsortedLibraryTracks(base),{sort:filters.sort,direction:state.settings.librarySortDirection||'desc',language:state.settings.language||'ru',ranks:librarySortRanks});};
 const librarySortMerge=merge;
 merge=function(next){librarySortMerge(next);if(next?.settings)filters.sort=AuraLibrarySort.modes.includes(state.settings.librarySort)?state.settings.librarySort:'added';};
 const librarySortScreen=libraryScreen;
 libraryScreen=function(favorites=false){return librarySortScreen(favorites).replace(/<select data-filter="sort"[\s\S]*?<\/select>/,`<button class="button secondary library-sort-button" data-act="librarySort" aria-label="${E(librarySortText('Перемешать / Сортировать'))}">${icon(filters.sort==='random'?'shuffle':'playlist')}<span>${E(librarySortText('Перемешать / Сортировать'))}<small>${E(librarySortText(librarySortLabels[filters.sort]||librarySortLabels.added))}</small></span>${icon('down')}</button>`);};
 function librarySortDialog(){modal(`<p class="hint">${E(librarySortText('Сортируйте музыку и аудиокниги по тегам файла. Числа в названиях учитываются: глава 2 идёт перед главой 10.'))}</p><label class="field">${E(librarySortText('Сортировать по'))}<select id="library-sort-mode">${Object.entries(librarySortLabels).map(([v,label])=>`<option value="${v}" ${filters.sort===v?'selected':''}>${E(librarySortText(label))}</option>`).join('')}</select></label><label class="field">${E(librarySortText('Порядок'))}<select id="library-sort-direction" ${filters.sort==='random'?'disabled':''}><option value="asc" ${state.settings.librarySortDirection==='asc'?'selected':''}>${E(librarySortText('По возрастанию'))}</option><option value="desc" ${state.settings.librarySortDirection!=='asc'?'selected':''}>${E(librarySortText('По убыванию'))}</option></select></label><p class="hint">${E(librarySortText('Внутри книги — диск, номер главы и название. Выбранный порядок сохраняется.'))}</p><div class="modal-actions">${btn('shuffleLibrary',librarySortText('Перемешать'),'shuffle','secondary')}${btn('applyLibrarySort',librarySortText('Применить'),'check')}</div>`);modalTitle(librarySortText('Порядок библиотеки'));}
 const librarySortActions=handleAction;
 handleAction=async function(action,node){if(action==='librarySort'){librarySortDialog();return;}if(action==='shuffleLibrary'||action==='applyLibrarySort'){const sort=action==='shuffleLibrary'?'random':$('#library-sort-mode').value,direction=$('#library-sort-direction').value;if(!AuraLibrarySort.modes.includes(sort))return;if(sort==='random')librarySortRanks.clear();filters.sort=sort;selected.clear();closeModal();render();await saveSettings({librarySort:sort,librarySortDirection:direction,shuffle:false});return;}if(action==='resetFilters'){await librarySortActions(action,node);filters.sort=state.settings.librarySort||'added';render();return;}return librarySortActions(action,node);};
 document.addEventListener('change',event=>{if(event.target.id!=='library-sort-mode')return;const key=event.target.value,input=$('#library-sort-direction');input.disabled=key==='random';if(key!=='random')input.value=['added','duration','plays','year'].includes(key)?'desc':'asc';});
}
