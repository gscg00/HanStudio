#!/usr/bin/env node
// Revisa libros de la Biblioteca: toda palabra con su significado, nada sobrante, traducción
// en cada frase. Uso: node scripts/check_reader_story.mjs library/reader/<id>/<lang>.json …
import fs from 'node:fs';
import{storyProblems,storyWordCount,storySentences,paginate}from'../src/reader_logic.js';
let bad=0;
for(const file of process.argv.slice(2)){
  let story;try{story=JSON.parse(fs.readFileSync(file,'utf8'));}catch(error){console.log(`✖ ${file}: JSON inválido (${error.message})`);bad++;continue;}
  const problems=storyProblems(story),sentences=storySentences(story),pages=paginate(sentences,{lang:story.lang});
  if(['ja','zh'].includes(story.lang)&&sentences.some(sentence=>!sentence.tokens.some(token=>token.word&&token.size>=1)))problems.push('Frases sin palabras');
  if(problems.length){bad++;console.log(`✖ ${file}: ${problems.length} problemas`);for(const problem of problems.slice(0,40))console.log('   '+problem);}
  else console.log(`✔ ${file}: ${storyWordCount(story)} palabras · ${sentences.length} frases · ${pages.length} páginas · nivel ${story.level}`);
}
process.exit(bad?1:0);
