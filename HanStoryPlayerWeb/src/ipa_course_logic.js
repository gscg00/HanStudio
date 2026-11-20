// Lógica pura del curso «Leer el IPA»: convierte los símbolos de src/data/ipa_course.js en
// ejercicios del motor de lecciones. Sin DOM, para poder probarla en Node.
//
// Tipos de ejercicio:
//  · tarjeta del símbolo (teach_concept): cómo se produce, comparación con el español,
//    el sonido solo y dos palabras grabadas por nativos;
//  · «Escucha y elige la transcripción» (listening_choice): la palabra grabada y tres
//    transcripciones que solo se diferencian en el símbolo de hoy;
//  · «Lee la transcripción» (select_translation): ves /pø/ y eliges la palabra escrita.

export const IPA_PASS=80;

// Un segmento es un carácter base con sus diacríticos (tilde nasal, arco, ː…).
const MARK=/[̀-ͯːˑ]/;
export function segments(ipa){
  const out=[];
  for(const char of String(ipa).normalize('NFD')){
    if(MARK.test(char)&&out.length)out[out.length-1]+=char;else out.push(char);
  }
  return out;
}

// Sustituye el símbolo (uno o varios segmentos) por otro. Devuelve '' si no aparece.
export function swapSymbol(ipa,symbol,replacement){
  const word=segments(ipa),target=segments(symbol),swap=segments(replacement);
  if(!target.length)return'';
  let found=false;const out=[];
  for(let index=0;index<word.length;){
    if(target.every((part,offset)=>word[index+offset]===part)){out.push(...swap);index+=target.length;found=true;}
    else out.push(word[index++]);
  }
  return found?out.join('').normalize('NFC'):'';
}
export const hasSymbol=(ipa,symbol)=>Boolean(swapSymbol(ipa,symbol,'#'));

const hash=text=>{let value=2166136261;for(const char of String(text)){value^=char.codePointAt(0);value=Math.imul(value,16777619);}return value>>>0;};
// Orden estable pero no alfabético: la respuesta no cae siempre en el mismo sitio.
export const shuffle=(items,seed)=>[...items].map(item=>({item,key:hash(`${seed}|${item}`)})).sort((a,b)=>a.key-b.key).map(entry=>entry.item);

export const slash=ipa=>`/${ipa}/`;
export const wordAudioKey=(code,word)=>`ipa:${code}:${word}`;
export const soundAudioKey=symbol=>`ipa:sound:${symbol}`;
const SPEAKS_ALONE=symbol=>!/^ˈ$/.test(symbol);

// Las transcripciones falsas: el mismo /pø/ con el símbolo de hoy cambiado por los que se confunden con él.
export function transcriptionOptions(word,symbol,seed){
  const fakes=[];
  for(const other of symbol.contrast||[]){
    const fake=swapSymbol(word.ipa,symbol.ipa,other);
    if(fake&&fake!==word.ipa.normalize('NFC')&&!fakes.includes(fake))fakes.push(fake);
  }
  if(!fakes.length)return null;
  return shuffle([word.ipa.normalize('NFC'),...fakes.slice(0,2)].map(slash),seed);
}

const base=(id,extra)=>({id,target:'',options:[],answer:'',explanation:'',audio:'',slow_audio:'',image:null,writing_asset:null,tags:['ipa'],xp:10,...extra});

export function teachCard(course,lesson,symbol,{hasSound=()=>false}={}){
  const examples=[];
  if(SPEAKS_ALONE(symbol.ipa)&&symbol.alone&&hasSound(symbol.alone))examples.push({label:'Sonido solo',text:slash(symbol.ipa),audio:soundAudioKey(symbol.alone)});
  for(const word of symbol.words)examples.push({label:'Ejemplo',text:`${word.w}  ${slash(word.ipa)}`,meaning:word.es,audio:wordAudioKey(course.code,word.w)});
  return base(`${lesson.id}-${symbol.ipa}-teach`,{type:'teach_concept',gradable:false,xp:2,prompt:symbol.ipa==='ˈ'?'La marca del acento':`El símbolo /${symbol.ipa}/ · ${symbol.name}`,target:symbol.ipa==='ˈ'?'ˈ':slash(symbol.ipa),sound_hint:symbol.how,memory_hint:symbol.spanish==='Igual que en español.'?'':`En español: ${symbol.spanish}`,explanation:'',audio_examples:examples});
}

export function listenActivity(course,lesson,symbol,word){
  const options=transcriptionOptions(word,symbol,`${lesson.id}-${word.w}`);
  if(!options)return null;
  const answer=slash(word.ipa.normalize('NFC'));
  return base(`${lesson.id}-${symbol.ipa}-${word.w}-listen`,{type:'listening_choice',prompt:'Escucha la palabra y elige su transcripción',options,answer,audio:wordAudioKey(course.code,word.w),slow_audio:wordAudioKey(course.code,word.w),explanation:`«${word.w}» significa «${word.es}» y se transcribe ${answer}. Fíjate en /${symbol.ipa}/: ${symbol.how}`});
}

export function readActivity(course,lessonId,word,pool,seed){
  // Las opciones falsas son las palabras que más se parecen al leerlas: mismos sonidos y longitud
  // parecida. Si no, se acierta solo por lo larga que es la transcripción.
  const mine=segments(word.ipa),score=item=>{const other=segments(item.ipa);return other.filter(part=>mine.includes(part)).length*2-Math.abs(other.length-mine.length);};
  const candidates=[...new Map(pool.filter(item=>item.w!==word.w&&item.ipa!==word.ipa).map(item=>[item.w,item])).values()];
  const others=shuffle(candidates.map(item=>item.w),`${seed}-${word.w}`).map(w=>candidates.find(item=>item.w===w)).sort((x,y)=>score(y)-score(x)).slice(0,2).map(item=>item.w);
  if(others.length<2)return null;
  const target=slash(word.ipa.normalize('NFC'));
  return base(`${lessonId}-${word.w}-read`,{type:'select_translation',prompt:'Lee la transcripción. ¿Qué palabra es?',target,options:shuffle([word.w,...others],`${seed}-${word.w}-o`),answer:word.w,explanation:`${target} es «${word.w}», que significa «${word.es}».`});
}

const uniqueWords=symbols=>{const seen=new Set(),out=[];for(const symbol of symbols)for(const word of symbol.words)if(!seen.has(word.w)){seen.add(word.w);out.push(word);}return out;};

// Una lección: introducción, y por cada símbolo su tarjeta y una o dos preguntas de escucha;
// al final, leer las transcripciones de las palabras de la lección.
export function buildIpaLesson(course,lesson,{hasSound}={}){
  const activities=[base(`${lesson.id}-intro`,{type:'lesson_intro',gradable:false,xp:2,prompt:lesson.title,explanation:lesson.intro})];
  const perSymbol=lesson.symbols.length>4?1:2;
  for(const symbol of lesson.symbols){
    activities.push(teachCard(course,lesson,symbol,{hasSound}));
    let added=0;
    for(const word of symbol.words){
      if(added>=perSymbol)break;
      const activity=listenActivity(course,lesson,symbol,word);
      if(activity){activities.push(activity);added++;}
    }
  }
  const words=uniqueWords(lesson.symbols);
  for(const word of shuffle(words,lesson.id).slice(0,6)){
    const activity=readActivity(course,lesson.id,word,words,lesson.id);
    if(activity)activities.push(activity);
  }
  return activities;
}

// Repaso general: preguntas de todas las lecciones hechas, mezcladas, sin tarjetas.
export function buildIpaReview(course,lessonIds,{limit=12,seed='review'}={}){
  const lessons=course.lessons.filter(lesson=>lessonIds.includes(lesson.id));
  const pool=uniqueWords(lessons.flatMap(lesson=>lesson.symbols)),questions=[];
  for(const lesson of lessons)for(const symbol of lesson.symbols)for(const word of symbol.words){
    const listen=listenActivity(course,lesson,symbol,word);if(listen)questions.push({...listen,id:`review-${listen.id}`});
  }
  for(const word of pool){const read=readActivity(course,'review',word,pool,seed);if(read)questions.push(read);}
  return shuffle(questions.map(question=>question.id),seed).slice(0,limit).map(id=>questions.find(question=>question.id===id));
}

// Todas las palabras y sonidos que necesitan grabación (para el script de descarga y los tests).
export function audioNeeds(courses){
  const words=[],sounds=new Set();
  for(const course of Object.values(courses))for(const lesson of course.lessons)for(const symbol of lesson.symbols){
    if(symbol.alone)sounds.add(symbol.alone);
    for(const word of symbol.words)words.push({code:course.code,word:word.w});
  }
  return{words:words.filter((item,index)=>words.findIndex(other=>other.code===item.code&&other.word===item.word)===index),sounds:[...sounds]};
}
