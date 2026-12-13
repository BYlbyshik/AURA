const {test}=require('node:test'),assert=require('node:assert/strict');
const {sortTracks}=require('../ui/library-sort.js');
const {settingsPatch,safeTrack}=require('../desktop/library.cjs');
const ids=tracks=>tracks.map(t=>t.id);
test('audiobook sorting groups authors and books and orders chapter numbers numerically',()=>{
 const tracks=[{id:'184',artist:'Кирилл',album:'Книга 2',title:'Глава 184'},{id:'10',artist:'Кирилл',album:'Книга 2',title:'Глава 10'},{id:'book10',artist:'Кирилл',album:'Книга 10',title:'Глава 1'},{id:'2',artist:'Кирилл',album:'Книга 2',title:'Глава 2'},{id:'author',artist:'Анна',album:'Книга 3',title:'Глава 3'}];
 assert.deepEqual(ids(sortTracks(tracks,{sort:'artist',direction:'asc'})),['author','2','10','184','book10']);
 assert.deepEqual(ids(sortTracks(tracks,{sort:'album',direction:'asc'})),['2','10','184','author','book10']);
 assert.deepEqual(ids(sortTracks(tracks,{sort:'title',direction:'asc'})),['book10','2','author','10','184']);
 assert.equal(tracks[0].id,'184');
});
test('tagged disc and track numbers take priority with deterministic mixed and missing tags',()=>{
 const tracks=[{id:'b',album:'Book',discNumber:2,trackNumber:'1/12',title:'A'},{id:'a',album:'Book',discNumber:1,trackNumber:10,title:'B'},{id:'c',album:'Book',discNumber:1,trackNumber:2,title:'Z'},{id:'d',album:'Book',title:'Chapter 3'}];
 assert.deepEqual(ids(sortTracks(tracks,{sort:'album',direction:'asc'})),['c','a','d','b']);
 assert.deepEqual(ids(sortTracks(tracks,{sort:'track',direction:'desc'})),['b','d','a','c']);
 assert.deepEqual(ids(sortTracks([...tracks].reverse(),{sort:'track',direction:'asc'})),['c','a','d','b']);
});
test('shuffled library stays stable across renders and filtering and includes newly added tracks',()=>{
 const tracks=[{id:'a'},{id:'b'},{id:'c'}],ranks=new Map([['a',.9],['b',.1],['c',.4]]),options={sort:'random',ranks};
 assert.deepEqual(ids(sortTracks(tracks,options)),['b','c','a']);
 assert.deepEqual(ids(sortTracks(tracks,options)),['b','c','a']);
 assert.deepEqual(ids(sortTracks(tracks.filter(t=>t.id!=='c'),options)),['b','a']);
 assert.equal(sortTracks([...tracks,{id:'d'}],options).length,4);
});
test('sorting settings and chapter tags survive store validation without accepting invalid settings',()=>{
 assert.deepEqual(settingsPatch({librarySort:'album',librarySortDirection:'asc'}),{librarySort:'album',librarySortDirection:'asc'});
 assert.deepEqual(settingsPatch({librarySort:'injected',librarySortDirection:'sideways'}),{});
 const track=safeTrack({id:'a'.repeat(64),ext:'mp3',trackNumber:'184/200',discNumber:2,albumArtist:'Author'});
 assert.equal(track.trackNumber,184);assert.equal(track.discNumber,2);assert.equal(track.albumArtist,'Author');
});
