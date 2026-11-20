import test from'node:test';
import assert from'node:assert/strict';
import fs from'node:fs';
import{IPA_COURSES}from'../src/data/ipa_course.js';
import{audioNeeds,buildIpaLesson,buildIpaReview,hasSymbol,segments,swapSymbol}from'../src/ipa_course_logic.js';

const audio=JSON.parse(fs.readFileSync(new URL('../library/ipa/audio.json',import.meta.url)));

test('los segmentos mantienen juntos la vocal y sus diacríticos',()=>{
  assert.deepEqual(segments('blɑ̃'),['b','l','ɑ̃'.normalize('NFD')]);
  assert.deepEqual(segments('baːn'),['b','aː','n']);
});

test('cambiar un símbolo no toca otro que lo contiene',()=>{
  assert.equal(swapSymbol('vɛ̃','ɛ','e'),'');
  assert.equal(swapSymbol('vɛ̃','ɛ̃','ɑ̃'),'vɑ̃'.normalize('NFC'));
  assert.equal(swapSymbol('maɪ̯n','aɪ̯','aʊ̯'),'maʊ̯n'.normalize('NFC'));
  assert.equal(swapSymbol('hæt','h',''),'æt');
});

for(const[language,course]of Object.entries(IPA_COURSES)){
  test(`${language}: cada palabra de ejemplo contiene su símbolo`,()=>{
    for(const lesson of course.lessons)for(const symbol of lesson.symbols){
      if(symbol.ipa==='p')continue; // la tarjeta agrupa las consonantes iguales al español
      for(const word of symbol.words)assert.ok(hasSymbol(word.ipa,symbol.ipa),`${word.w} /${word.ipa}/ no tiene /${symbol.ipa}/`);
    }
  });

  test(`${language}: los ejercicios tienen respuesta única entre opciones distintas`,()=>{
    for(const lesson of course.lessons){
      const activities=buildIpaLesson(course,lesson,{hasSound:()=>true});
      assert.ok(activities.length>=12&&activities.length<=20,`${lesson.id}: ${activities.length} ejercicios`);
      assert.equal(new Set(activities.map(activity=>activity.id)).size,activities.length);
      for(const activity of activities.filter(item=>item.options.length)){
        assert.ok(activity.options.length>=2,activity.id);
        assert.equal(new Set(activity.options).size,activity.options.length,activity.id);
        assert.ok(activity.options.includes(activity.answer),activity.id);
        // Leer: nada de audio que dé la respuesta. Escuchar: siempre con audio.
        if(activity.type==='select_translation')assert.equal(activity.audio,'');
        if(activity.type==='listening_choice')assert.match(activity.audio,/^ipa:/);
      }
    }
  });

  test(`${language}: el repaso mezcla preguntas sin tarjetas`,()=>{
    const review=buildIpaReview(course,course.lessons.slice(0,2).map(lesson=>lesson.id));
    assert.ok(review.length>=8);
    assert.ok(review.every(activity=>activity.options.length>=2));
  });
}

test('todas las palabras y sonidos tienen su grabación nativa y sus créditos',()=>{
  const needs=audioNeeds(IPA_COURSES);
  for(const{code,word}of needs.words){
    const entry=audio.words[`${code}:${word}`];
    assert.ok(entry,`falta la grabación de ${code}:${word}`);
    assert.ok(entry.author&&entry.license&&entry.page,`faltan los créditos de ${code}:${word}`);
    assert.ok(fs.existsSync(new URL(`../library/ipa/${entry.file}`,import.meta.url)),entry.file);
  }
  for(const symbol of needs.sounds){
    const entry=audio.sounds[symbol];
    if(!entry)continue; // sin grabación fiable la tarjeta no muestra «Sonido solo»
    assert.ok(entry.author&&entry.license,symbol);
    assert.ok(fs.existsSync(new URL(`../library/ipa/${entry.file}`,import.meta.url)),entry.file);
  }
});
