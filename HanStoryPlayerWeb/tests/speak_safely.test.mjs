import test from 'node:test';
import assert from 'node:assert/strict';
import{speakSafely,stopSpeech}from'../src/voices.js';

class FakeUtterance extends EventTarget{constructor(text){super();this.text=text;this.voice=null;this.lang='';this.rate=1;this.pitch=1;}}
globalThis.SpeechSynthesisUtterance=FakeUtterance;
const fakeSynth=({speaking=false,paused=false}={})=>({speaking,pending:false,paused,spoken:[],calls:[],cancel(){this.calls.push('cancel');this.speaking=false;},resume(){this.calls.push('resume');this.paused=false;},speak(u){this.calls.push('speak');this.spoken.push(u);}});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

test('en reposo habla al momento, sin cancelar', ()=>{
  const synth=fakeSynth(),u=new FakeUtterance('hola');
  speakSafely(u,{synth});
  assert.deepEqual(synth.calls,['speak']);
});
test('si ya hablaba, cancela y espera antes de hablar (Safari en iPhone)', async()=>{
  const synth=fakeSynth({speaking:true}),u=new FakeUtterance('hola');
  speakSafely(u,{synth});
  assert.deepEqual(synth.calls,['cancel']);
  await sleep(120);
  assert.deepEqual(synth.calls,['cancel','speak']);
});
test('reanuda la voz si se quedó en pausa', ()=>{
  const synth=fakeSynth({paused:true});
  speakSafely(new FakeUtterance('hola'),{synth});
  assert.deepEqual(synth.calls,['resume','speak']);
});
test('si la voz elegida no empieza, repite con la voz del idioma', async()=>{
  const synth=fakeSynth(),u=new FakeUtterance('Жил-был кот');const onend=()=>{};u.voice={name:'Milena'};u.lang='ru-RU';u.onend=onend;
  speakSafely(u,{synth,wait:30});
  await sleep(150);
  assert.equal(synth.spoken.length,2);
  assert.equal(synth.spoken[1].voice,null);
  assert.equal(synth.spoken[1].lang,'ru-RU');
  assert.equal(synth.spoken[1].onend,onend);
  assert.equal(u.onend,null,'la frase cancelada ya no avanza a la siguiente');
});
test('no repite si la voz sí empezó o si se pausó', async()=>{
  const synth=fakeSynth(),u=new FakeUtterance('hola');u.voice={name:'X'};
  speakSafely(u,{synth,wait:30});u.dispatchEvent(new Event('start'));
  const v=new FakeUtterance('otra');v.voice={name:'X'};const synth2=fakeSynth();
  speakSafely(v,{synth:synth2,wait:30});stopSpeech(synth2);
  await sleep(150);
  assert.equal(synth.spoken.length,1);
  assert.equal(synth2.spoken.length,1);
});

import{voiceKey,voiceLabel}from'../src/voices.js';
test('voces con el mismo nombre se distinguen y se guardan por separado', ()=>{
  const v=(name,voiceURI,lang='fr-FR')=>({name,voiceURI,lang});
  const voices=[v('Thomas','com.apple.voice.compact.fr-FR.Thomas'),v('Thomas','com.apple.voice.premium.fr-FR.Amelie'),v('Thomas','com.apple.voice.enhanced.fr-CA.Nicolas','fr-CA'),v('Thomas','same'),v('Thomas','same')];
  const labels=voices.map(item=>voiceLabel(item,voices));
  assert.equal(new Set(labels).size,voices.length,labels.join(' | '));
  assert.match(labels[1],/Amelie · .*Superior/);
  assert.match(labels[2],/Nicolas · Canadá · Mejorada/);
  const keys=voices.map(item=>voiceKey(item,voices));
  assert.equal(new Set(keys).size,voices.length);
  const mac=[v('Milena','Milena','ru-RU'),v('Milena (mejorada)','Milena (mejorada)','ru-RU')];
  assert.deepEqual(mac.map(item=>voiceLabel(item,mac)),['Milena · Básica','Milena · Mejorada']);
  assert.equal(voiceLabel(v('Milena','x','ru-RU'),[v('Milena','x','ru-RU')]),'Milena · Básica');
});

import{voiceChoices}from'../src/voices.js';
test('iPhone: voces iguales salen como «Voz 1, 2, 3» sin calidad inventada y todas visibles', ()=>{
  const voices=[1,2,3,4].map(()=>({name:'Thomas',voiceURI:'Thomas',lang:'fr-FR'}));
  assert.deepEqual(voices.map(item=>voiceLabel(item,voices)),['Voz 1','Voz 2','Voz 3','Voz 4']);
  assert.equal(voiceChoices('fr',{voices}).length,4);
});
