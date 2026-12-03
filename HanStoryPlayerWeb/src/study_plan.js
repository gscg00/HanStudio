// Cuánto estudia el alumno cada idioma y con qué se completa la clase hasta llenar ese
// tiempo: libros con audio grabado, vocabulario nuevo, escribir y hablar.
// Módulo puro (sin DOM) para poder probarlo con node:test.
import{OUTPUT_PROMPTS}from'./data/output_prompts.js';
import{LONG_READINGS}from'./data/long_readings.js';

const PRIORITY=new Set(['German','French','Korean']);
// sentences: frases nuevas por clase (mínimo 5). Aprender frases enteras cada día es lo
// que más rinde; las palabras sueltas son el complemento.
export const studyDose=language=>PRIORITY.has(language)?{minutes:120,goal:'B1 alto',reviews:80,words:10,sentences:8}:{minutes:60,goal:'A2',reviews:40,words:6,sentences:5};
export const MIN_SENTENCES=5,MAX_SENTENCES=10;
// Libros escritos para A1: sus frases sirven desde la primera clase.
export const A1_BOOKS=new Set(['HF-A1','HG-A1','HE-B1']);
// Último recurso de A1: las frases cortas (hasta 6 palabras) del primer libro del idioma.
export const shortLines=lessons=>(lessons||[]).flatMap(lesson=>lesson.lines).filter(line=>String(line.target).trim().split(/\s+/).length<=6);

// Los libros, de más fácil a más difícil. L01 no se usa: casi no tiene traducciones.
export const BOOK_PATH=Object.freeze({
  French:['HF-A1','HF-A2','HF-44-S1','HF-CRITICAL-S1'],
  German:['HG-A1','HG-A2','HG-FOGLAND-S1','HG-AOUAD-S1'],
  Korean:['HS-AC01','HS-B02','HS-B03','HS-B04','HS-VARIETY-S01E01','HK-PPALRYO-S1'],
  English:['HE-B1','HE-B2','HE-Bridge'],
});

const usable=track=>String(track.text||'').trim()&&String(track.translation||'').trim();
// Una lección de libro: sus frases y sus palabras, con la ruta de la grabación.
export function bookLessons(manifest,code){
  const byLesson=new Map();
  for(const track of manifest?.tracks||[]){
    if(!usable(track))continue;
    const group=byLesson.get(track.lesson)||{code,title:manifest.title,number:track.lesson,lines:[],words:[]},item={target:track.text,meaning:track.translation,audio:track.text,slowAudio:track.text,reading:'',speaker:track.speaker||'',speakerKo:track.speaker||'',file:track.audio_path?`../../books/${code}/${track.audio_path}`:'',activityId:`book-${track.id}`,lessonId:''};
    // Las glosas de palabras sueltas van en minúscula, como en el resto del curso («isla», no «Isla»).
    if(track.type==='word'&&!/[.?!]$/.test(item.meaning)&&!/^\p{Lu}{2}/u.test(item.meaning))item.meaning=item.meaning.charAt(0).toLowerCase()+item.meaning.slice(1);
    (track.type==='word'?group.words:group.lines).push(item);
    byLesson.set(track.lesson,group);
  }
  return[...byLesson.values()].filter(group=>group.lines.length>=3).sort((a,b)=>a.number-b.number);
}

// Para no repetir palabras: sin signos ni mayúsculas («감사합니다.» es «감사합니다»).
const wordKey=text=>String(text??'').toLowerCase().replace(/[.,;:!?¿¡…。？！、«»"']/g,'').replace(/\s+/g,' ').trim();
const known=state=>{const seen=new Set();for(const entry of state?.classes||[])for(const item of[...(entry.items||[]),...(entry.words||[])])seen.add(wordKey(item.target));return seen;};

// Palabras de hoy: primero las de la lectura, luego la lista de frecuencia hasta llenar el cupo.
// Antes de la lista de frecuencia (nivel intermedio) van las palabras básicas del curso:
// el primer día no tocan «el contrato» ni «el consumidor».
export function dailyWords(state,{bookWords=[],basics=[],pack=[],limit=12}={}){
  const seen=known(state),out=[];
  for(const item of[...bookWords,...basics,...pack]){
    const key=wordKey(item.target);
    if(seen.has(key))continue;
    seen.add(key);out.push(item);
    if(out.length>=limit)break;
  }
  return out;
}

// Una frase de verdad: tres palabras o más, o dos con punto final («Il pleut.», «이름이 뭐예요?»).
// «au revoir» o «Merci.» son expresiones, no frases. Las muy largas no sirven para memorizar.
const wordCount=text=>String(text||'').trim().split(/\s+/).filter(Boolean).length;
export const isSentence=item=>{const n=wordCount(item.target);return n>=3||(n===2&&/[.?!。？！؟]$/.test(String(item.target||'').trim()));};
const learnable=item=>isSentence(item)&&wordCount(item.target)<=14&&String(item.meaning||'').trim()&&item.meaning!==item.target;

// Las frases de la clase: las suyas y, si son menos que la dosis, las del texto del día
// (su diálogo, la lección del libro y la lectura larga) que aún no se han enseñado.
// Las frases que ya se enseñaron en otra clase no vuelven como nuevas: van al repaso.
export function withDailySentences(state,items,{sources=[],target=8}={}){
  const seen=known(state),own=items.filter(item=>!isSentence(item)||!seen.has(wordKey(item.target)));
  own.forEach(item=>seen.add(wordKey(item.target)));
  const goal=Math.min(MAX_SENTENCES,Math.max(MIN_SENTENCES,target)),out=[...own];
  let count=own.filter(isSentence).length;
  for(const item of sources.flat()){
    if(count>=goal)break;
    const key=wordKey(item?.target);
    if(!item||!key||seen.has(key)||!learnable(item))continue;
    seen.add(key);out.push({...item,activityId:item.activityId||`sentence-${key}`,lessonId:item.lessonId||'',glossed:true,daily:true});count++;
  }
  // Una clase nunca se queda vacía: si todo era repaso y no hay texto, se repasa.
  return out.length?out:items;
}

// Sin libro, el bloque de lectura escucha otra vez frases de clases anteriores.
export function recycledLines(state,{count=8,seed=0}={}){
  const lines=(state?.classes||[]).flatMap(entry=>(entry.items||[]).filter(item=>/\s/.test(String(item.target))));
  if(!lines.length)return[];
  const step=Math.max(1,Math.floor(lines.length/count)),start=seed%lines.length,seen=new Set();
  return Array.from({length:count},(_,index)=>lines[(start+index*step)%lines.length]).filter(line=>{if(seen.has(line.target))return false;seen.add(line.target);return true;});
}

// Escucha profunda: los textos de los últimos días, sin repetir frases.
export function deepLines(state,{days=5,limit=30}={}){
  const seen=new Set();
  return(state?.classes||[]).slice(-days).flatMap(entry=>[...(entry.book?.lines||[]),...(entry.longread?.lines||[])]).filter(line=>{if(seen.has(line.target))return false;seen.add(line.target);return true;}).slice(-limit);
}

// Lectura larga: desde A2, una cada STORY_EVERY clases, en orden de dificultad.
export const STORY_EVERY=4;
const asLine=([target,meaning])=>({target,meaning,audio:target,slowAudio:target,reading:'',speaker:'',speakerKo:'',file:'',activityId:'',lessonId:''});
// Las frases de todas las lecturas largas, en orden: de aquí salen las frases del día
// cuando ya no quedan lecciones de libro.
export const longReadingLines=language=>(LONG_READINGS[language]||[]).flatMap(story=>story.text.map(asLine));
export function nextStory(state,language,level){
  const list=LONG_READINGS[language]||[];
  if(!list.length||level==='A1')return null;
  const classes=state?.classes||[],read=classes.filter(entry=>entry.longread).length,sinceA2=classes.filter(entry=>entry.level&&entry.level!=='A1').length;
  if(sinceA2<read*STORY_EVERY)return null;
  const story=list[read];
  return story?{id:story.id,title:story.title,level:story.level,lines:story.text.map(asLine),questions:story.questions}:null;
}

const promptLevel=level=>OUTPUT_PROMPTS[level]?level:level==='B2'?'B1+':'A1';
export function outputPrompts(level,number){
  const set=OUTPUT_PROMPTS[promptLevel(level)];
  return{write:set.write[number%set.write.length],speak:set.speak[number%set.speak.length]};
}

export const parsePack=text=>String(text).trim().split('\n').map(line=>line.split('|')).filter(parts=>parts.length===2).map(([target,meaning],index)=>({target:target.trim(),meaning:meaning.trim(),audio:target.trim(),slowAudio:target.trim(),reading:'',file:'',activityId:`pack-${index}`,lessonId:''}));
