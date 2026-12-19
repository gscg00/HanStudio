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
