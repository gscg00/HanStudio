import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import{wordSpans,glossSentence,storyProblems,storyWordCount,seenWords,isNewWord,saveLibraryWord,removeLibraryWord,mergeLibrary,tokenAt,LIBRARY_PER_DAY}from'../src/reader_logic.js';
import{classReviewItems}from'../src/daily_class.js';
import{mergeDailyState}from'../src/progress_merge.js';

const ROOT=path.resolve(import.meta.dirname,'../library/reader');
const words=(text,lang)=>wordSpans(text,lang).map(span=>text.slice(span.start,span.end));

test('separa palabras y las elisiones del francés',()=>{
  assert.deepEqual(words("L'empereur n'est pas là.",'fr'),["L'",'empereur',"n'",'est','pas','là']);
  assert.deepEqual(words('Où est-ce que tu vas ?','fr'),['Où','est-ce','que','tu','vas']);
  assert.deepEqual(words('„Wie spät ist es?“','de'),['Wie','spät','ist','es']);
  assert.deepEqual(words('“안녕, 거북아! 어디 가?”','ko'),['안녕','거북아','어디','가']);
});

test('une las expresiones del glosario y respeta las notas de la frase',()=>{
  const glossary={'il fait chaud':'hace calor',il:'él',un:'un, uno',deux:'dos'};
  const tokens=glossSentence('Il fait chaud.',glossary,'fr').filter(token=>token.word);
  assert.equal(tokens.length,1);assert.equal(tokens[0].meaning,'hace calor');
  const counted=glossSentence('Un, deux',glossary,'fr',{un:'uno'}).filter(token=>token.word);
  assert.equal(counted[0].meaning,'uno');
  const all=glossSentence('Il fait chaud.',glossary,'fr').map(token=>token.text).join('');
  assert.equal(all,'Il fait chaud.','el texto se conserva entero');
});

test('la voz marca la palabra por su posición',()=>{
  const tokens=glossSentence('Le lièvre dort.',{le:'el',lièvre:'liebre',dort:'duerme'},'fr');
  assert.equal(tokenAt(tokens,3).text,'lièvre');
  assert.equal(tokenAt(tokens,2).text,'lièvre','un espacio lleva a la palabra siguiente');
});

test('subraya solo lo que no salió en tus clases',()=>{
  const daily={classes:[{completedDate:'2026-12-01',items:[{target:'Le chat dort.'}],words:[{target:'rapide'}]},{items:[{target:'chien'}]}]};
  const seen=seenWords(daily,'fr'),tokens=glossSentence('Le chien dort vite.',{},'fr').filter(token=>token.word);
  assert.deepEqual(tokens.filter(token=>isNewWord(token,seen,'fr')).map(token=>token.text),['chien','vite']);
  assert.equal(isNewWord({word:true,text:'court',lemma:'rapide'},seen,'fr'),false,'la forma base conocida cuenta');
});

test('guarda como mucho 10 palabras por día para el repaso',()=>{
  let state={classes:[],library:[]};const now=new Date('2026-12-18T10:00:00');
  for(let i=0;i<LIBRARY_PER_DAY+2;i++)state=saveLibraryWord(state,{target:`mot${i}`,meaning:`m${i}`},now);
  assert.equal(state.library.filter(item=>item.from==='2026-12-18').length,LIBRARY_PER_DAY);
  assert.equal(state.library.filter(item=>item.from==='2026-12-19').length,2);
  assert.equal(saveLibraryWord(state,{target:'MOT1'},now),state,'no se repite');
  assert.equal(removeLibraryWord(state,'mot1').library.length,LIBRARY_PER_DAY+1);
});

test('lo guardado entra al repaso desde el día siguiente',()=>{
  const state=saveLibraryWord({classes:[],memory:{}},{target:'lièvre',meaning:'liebre'},new Date('2026-12-18T10:00:00'));
  assert.equal(classReviewItems(state,{now:new Date('2026-12-18T20:00:00')}).length,0);
  const due=classReviewItems(state,{now:new Date('2026-12-19T09:00:00')});
  assert.equal(due.length,1);assert.equal(due[0].target,'lièvre');assert.equal(due[0].meaning,'liebre');
});

test('las palabras guardadas en dos dispositivos se juntan',()=>{
  const a=[{target:'chat',saved:'2026-12-01'}],b=[{target:'Chat',saved:'2026-12-03'},{target:'chien',saved:'2026-12-02'}];
  assert.deepEqual(mergeLibrary(a,b).map(item=>item.target).sort(),['chat','chien']);
  const merged=mergeDailyState({id:'daily:french:v1',classes:[],library:a},{id:'daily:french:v1',classes:[{number:2}],library:b});
  assert.equal(merged.library.length,2);
});

test('cada cuento está completo: toda palabra con su significado y la ficha al día',()=>{
  const index=JSON.parse(fs.readFileSync(path.join(ROOT,'index.json'),'utf8'));
  assert.ok(index.stories.length>0);
  for(const story of index.stories){
    for(const[lang,info]of Object.entries(story.languages)){
      const file=path.join(ROOT,story.id,`${lang}.json`),data=JSON.parse(fs.readFileSync(file,'utf8'));
      assert.deepEqual(storyProblems(data),[],`${story.id}/${lang}`);
      assert.equal(data.id,story.id);assert.equal(data.lang,lang);assert.equal(data.title,info.title);assert.equal(data.level,info.level);
      assert.equal(storyWordCount(data),info.words,`${story.id}/${lang}: actualiza las palabras en index.json`);
    }
  }
});

test('elige la voz superior, luego la mejorada (también por el identificador del iPhone)',async()=>{
  const{voicesFor,voiceQualityLabel,pickVoice}=await import('../src/voices.js');
  const voices=[{name:'Thomas',lang:'fr-FR',voiceURI:'com.apple.voice.compact.fr-FR.Thomas'},{name:'Amélie',lang:'fr-CA',voiceURI:'com.apple.voice.enhanced.fr-CA.Amelie'},{name:'Audrey',lang:'fr-FR',voiceURI:'com.apple.voice.premium.fr-FR.Audrey'},{name:'Anna',lang:'de-DE',voiceURI:'x'}];
  assert.deepEqual(voicesFor('fr',voices).map(voiceQualityLabel),['Superior','Mejorada','Básica']);
  assert.equal(pickVoice('fr',{voices}).name,'Audrey');
});

test('la lista de voces muestra las buenas y solo 2 básicas, sin voces de efecto',async()=>{
  const{voiceChoices,pickVoice}=await import('../src/voices.js');
  const v=(name,lang,uri=name)=>({name,lang,voiceURI:uri});
  const voices=[v('Audrey (superior)','fr-FR'),v('Nicolas (mejorada)','fr-FR'),v('Google français','fr-FR'),v('Eddy (francés (Francia))','fr-FR'),v('Grandma (francés (Francia))','fr-FR'),v('Amélie','fr-CA'),v('Thomas','fr-FR'),v('Jacques','fr-FR')];
  const names=voiceChoices('fr',{voices}).map(voice=>voice.name);
  assert.deepEqual(names.slice(0,3),['Audrey (superior)','Nicolas (mejorada)','Google français']);
  assert.equal(names.length,5);assert.ok(!names.some(name=>/Eddy|Grandma/.test(name)));
  assert.ok(voiceChoices('fr',{voices,chosen:'Grandma (francés (Francia))'}).some(voice=>voice.name.startsWith('Grandma')),'la elegida siempre aparece');
  assert.ok(!/Eddy|Grandma/.test(pickVoice('fr',{voices:voices.filter(voice=>!/superior|mejorada|Google/.test(voice.name))}).name),'nunca elige una voz de efecto');
});

test("en francés «j'», «l'», «n'» van pegadas a su palabra y se explican aparte",()=>{
  const glossary={"l'":'el, la (antes de vocal)',animal:'animal',"j'":'yo',ai:['tengo','avoir'],"j'ai le temps":'tengo tiempo',est:'es'};
  const word=(text)=>glossSentence(text,glossary,'fr').filter(token=>token.word);
  const [animal]=word("l'animal");
  assert.equal(animal.text,"l'animal");assert.equal(animal.meaning,'animal');assert.deepEqual([animal.prefix.text,animal.prefix.meaning],["l'",'el, la (antes de vocal)']);
  assert.deepEqual(word("J'ai le temps.").map(token=>[token.text,token.meaning]),[["J'ai le temps",'tengo tiempo']]);
  assert.deepEqual(word("J'ai faim").map(token=>token.text),["J'ai",'faim']);
});

import{tokenStatus,statusClass,setWordStatus,storyStats,vocabularyCounts,importedStory,newImport,splitSentences,paginate,pageOf,chapterList,pageNewKeys,markKnown,undoFinish,KNOWN,IGNORED,storySentences as sentencesOf}from'../src/reader_logic.js';

test('estados LingQ: azul nueva, 1–4 aprendiendo, conocida e ignorada sin color',()=>{
  const tokens=glossSentence('Le chat dort ici.',{},'fr').filter(token=>token.word);
  const ctx={words:{chat:2,ici:IGNORED},seen:new Set(['le']),saved:new Set(['dort']),lang:'fr'};
  assert.deepEqual(tokens.map(token=>tokenStatus(token,ctx)),[KNOWN,2,1,IGNORED]);
  assert.equal(tokenStatus(glossSentence('Lune',{},'fr')[0],{lang:'fr'}),'new','sin clases, todo empieza azul');
  assert.deepEqual([statusClass('new'),statusClass(3),statusClass(KNOWN),statusClass(IGNORED)],['rd-st-new','rd-st-3','','']);
  assert.equal(setWordStatus({words:{a:1}},'a',null).words.a,undefined);
});

test('porcentaje de palabras nuevas y contador de vocabulario',()=>{
  const story=importedStory(newImport({title:'t',text:'Le chat dort. Le chien dort.'}),'fr'),sentences=sentencesOf(story);
  assert.deepEqual(storyStats(sentences,{words:{le:KNOWN,chat:1},lang:'fr'}),{unique:4,new:2,learning:1,percentNew:50});
  assert.deepEqual(vocabularyCounts({le:KNOWN,chat:1,x:IGNORED},new Set(['dort','le']),new Set(['chien'])),{known:2,learning:2});
});

test('textos importados: frases, párrafos y capítulos con #',()=>{
  assert.deepEqual(splitSentences('Oui! « Merci. » Il part.\n\n我好。你呢？'),[['Oui!','« Merci. »','Il part.'],['我好。','你呢？']]);
  const story=importedStory({id:'imp-x',title:'T',text:'# Uno\nA b. C d.\n# Dos\nE f.'},'fr');
  assert.deepEqual(story.chapters.map(chapter=>chapter.title),['Uno','Dos']);
  assert.equal(importedStory({id:'i',title:'T',text:'Sin capítulos.'},'fr').chapters[0].title,'');
  assert.equal(newImport({title:'',text:'   '}),null);
  assert.equal(newImport({title:'',text:'Un deux trois quatre cinq six sept'}).title,'Un deux trois quatre cinq');
});

test('japonés y chino se cortan en palabras aunque no haya espacios',()=>{
  assert.ok(wordSpans('私は学生です','ja').length>=3);
  assert.ok(wordSpans('我是学生','zh').length>=2);
});

test('páginas de unas 120 palabras, sin mezclar capítulos',()=>{
  const long=Array.from({length:40},(_,i)=>`Le chat ${i} dort bien.`).join(' ');
  const story=importedStory({id:'imp-p',title:'T',text:`# Uno\n${long}\n\n${long}\n# Dos\nFin.`},'fr'),sentences=sentencesOf(story),pages=paginate(sentences,{lang:'fr'});
  assert.ok(pages.every(page=>page.words<=130),'ninguna página se pasa de largo');
  assert.equal(pages.at(-1).chapter,1);assert.equal(pages.at(-1).words,1);
  const chapters=chapterList(story,pages);
  assert.equal(chapters[1].firstPage,pages.length-1);
  assert.equal(pageOf(pages,sentences.length-1),pages.length-1);
  for(const id of['liebre-tortuga','musicos-bremen']){const tale=JSON.parse(fs.readFileSync(path.join(ROOT,id,'fr.json'),'utf8'));assert.ok(paginate(sentencesOf(tale),{lang:'fr'}).length>=2,`${id} tiene varias páginas`);}
});

test('al pasar de página las azules pasan a conocidas y se puede deshacer',()=>{
  const story=importedStory({id:'imp-k',title:'T',text:'Le chat dort.'},'fr'),sentences=sentencesOf(story),pages=paginate(sentences,{lang:'fr'});
  const keys=pageNewKeys(sentences,pages[0],{words:{chat:2},lang:'fr'});
  assert.deepEqual(keys,['le','dort']);
  const state=markKnown({words:{chat:2}},keys);
  assert.deepEqual(state.words,{chat:2,le:KNOWN,dort:KNOWN});
  assert.deepEqual(undoFinish(state,keys).words,{chat:2});
});

import{levelLocks,readsOf,REREADS,splitMarked}from'../src/reader_logic.js';

test('un nivel se abre al terminar el anterior y releer cada libro',()=>{
  const books=[{id:'a',level:'A1'},{id:'b',level:'A1'},{id:'c',level:'A2'},{id:'d',level:'B1'}];
  let locks=levelLocks(books,{},'fr');
  assert.equal(locks.A1.locked,false);assert.equal(locks.A2.locked,true);assert.equal(locks.B1.locked,true);
  assert.deepEqual(locks.A2.blockedBy.missing.map(item=>item.id),['a','b']);
  locks=levelLocks(books,{'a:fr':{reads:REREADS},'b:fr':{reads:REREADS-1}},'fr');
  assert.equal(locks.A2.locked,true,'falta releer b');
  locks=levelLocks(books,{'a:fr':{reads:REREADS},'b:fr':{reads:REREADS}},'fr');
  assert.equal(locks.A2.locked,false);assert.equal(locks.B1.locked,true);
  assert.equal(readsOf({done:true}),1,'lo terminado antes cuenta como una lectura');
});

test('los libros extra no hacen falta para abrir el nivel siguiente',()=>{
  const books=[{id:'a',level:'A1'},{id:'x',level:'A1',extra:true},{id:'c',level:'A2'}];
  assert.equal(levelLocks(books,{'a:ru':{reads:REREADS}},'ru').A2.locked,false);
  assert.deepEqual(levelLocks(books,{},'ru').A2.blockedBy.missing.map(item=>item.id),['a']);
});

test('japonés y chino marcados con | se cortan igual en todos los navegadores',()=>{
  const{text,spans}=splitMarked('むかし|むかし、|おじいさん|が|いました。');
  assert.equal(text,'むかしむかし、おじいさんがいました。');
  assert.deepEqual(spans.map(span=>text.slice(span.start,span.end)),['むかし','むかし','おじいさん','が','いました']);
});
