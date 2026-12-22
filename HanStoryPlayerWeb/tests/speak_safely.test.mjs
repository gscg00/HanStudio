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
