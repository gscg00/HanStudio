// Biblioteca: cuentos de dominio público adaptados por HanStudio, el mismo cuento en cada
// idioma. Lógica pura del lector (sin DOM): separar el texto en palabras, unir las
// expresiones del glosario («il était une fois»), saber qué palabras no salieron todavía
// en tus clases y guardar palabras para el repaso de la clase del día.

export const LIBRARY_PER_DAY=10;
const WORD=/[\p{L}\p{M}\p{N}]+(?:[-'’][\p{L}\p{M}\p{N}]+)*/gu;
// En francés «l'empereur» son dos palabras: «l'» y «empereur».
const ELISION=/^(?:jusqu|lorsqu|puisqu|qu|[cdjlmnst])['’]/i;
const MAX_PHRASE=6;

export const normWord=value=>String(value??'').toLowerCase().replace(/’/g,"'").normalize('NFC').trim();

// Las palabras de una frase, con su posición en el texto.
export function wordSpans(text,lang=''){
  const out=[];
  for(const match of String(text).matchAll(WORD)){
    let start=match.index,word=match[0];
    const elided=lang.startsWith('fr')&&word.match(ELISION);
    if(elided&&elided[0].length<word.length){out.push({start,end:start+elided[0].length});start+=elided[0].length;word=word.slice(elided[0].length);}
    out.push({start,end:start+word.length});
  }
  return out;
}

const entryOf=value=>Array.isArray(value)?{meaning:value[0]||'',lemma:value[1]||''}:{meaning:String(value??''),lemma:''};

// Une las palabras en las expresiones más largas del glosario y le da a cada una su
// significado en contexto. Las notas de la frase («overrides») mandan sobre el glosario.
// En francés, «j'», «l'», «n'»… van pegadas a la palabra siguiente: «J'ai» es una sola
// palabra en pantalla, y la tarjeta explica aparte la parte corta («j' = yo»).
export function glossSentence(text,glossary={},lang='',overrides={}){
  const spans=wordSpans(text,lang),lookup=new Map(),tokens=[];
  for(const[key,value]of Object.entries(glossary||{}))lookup.set(normWord(key),entryOf(value));
  for(const[key,value]of Object.entries(overrides||{}))lookup.set(normWord(key),entryOf(value));
  const isPrefix=i=>lang.startsWith('fr')&&i+1<spans.length&&spans[i].end===spans[i+1].start&&ELISION.test(text.slice(spans[i].start,spans[i].end))&&/['’]$/.test(text.slice(spans[i].start,spans[i].end));
  const longest=i=>{
    for(let size=Math.min(MAX_PHRASE,spans.length-i);size>=1;size--){
      // Una expresión no puede terminar en una elisión suelta («… l'»).
      if(isPrefix(i+size-1))continue;
      const start=spans[i].start,end=spans[i+size-1].end,key=normWord(text.slice(start,end));
      if(lookup.has(key))return{start,end,size,key,...lookup.get(key)};
    }
    return null;
  };
  let cursor=0;
  for(let i=0;i<spans.length;){
    let found=longest(i);
    if(isPrefix(i)&&(!found||found.size===1)){
      const prefixKey=normWord(text.slice(spans[i].start,spans[i].end)),rest=longest(i+1)||{start:spans[i+1].start,end:spans[i+1].end,size:1,key:normWord(text.slice(spans[i+1].start,spans[i+1].end)),meaning:'',lemma:''};
      found={...rest,start:spans[i].start,size:rest.size+1,prefix:{text:text.slice(spans[i].start,spans[i].end),key:prefixKey,meaning:lookup.get(prefixKey)?.meaning||''}};
    }
    if(!found){const{start,end}=spans[i];found={start,end,size:1,key:normWord(text.slice(start,end)),meaning:'',lemma:''};}
    if(found.start>cursor)tokens.push({text:text.slice(cursor,found.start),word:false,start:cursor,end:found.start});
    tokens.push({text:text.slice(found.start,found.end),word:true,start:found.start,end:found.end,key:found.key,meaning:found.meaning,lemma:found.lemma,...(found.prefix?{prefix:found.prefix}:{})});
    cursor=found.end;i+=found.size;
  }
  if(cursor<text.length)tokens.push({text:text.slice(cursor),word:false,start:cursor,end:text.length});
  return tokens;
}

// Todas las frases del cuento en orden, cada una con su capítulo y párrafo.
export function storySentences(story){
  const out=[];
  (story?.chapters||[]).forEach((chapter,c)=>(chapter.paragraphs||[]).forEach((paragraph,p)=>paragraph.forEach(([text,translation,overrides])=>{
    out.push({index:out.length,chapter:c,paragraph:p,text,translation,tokens:glossSentence(text,story.glossary,story.lang,overrides)});
  })));
  return out;
}

// Comprobaciones del contenido: toda palabra con significado, nada vacío ni sobrante.
export function storyProblems(story){
  const problems=[],used=new Set(),glossKeys=Object.keys(story?.glossary||{}).map(normWord);
  if(!story?.id||!story?.lang||!story?.title)problems.push('Falta id, idioma o título');
  const sentences=storySentences(story);
  if(!sentences.length)problems.push('Sin frases');
  for(const sentence of sentences){
    if(!sentence.translation)problems.push(`Sin traducción: ${sentence.text}`);
    for(const token of sentence.tokens.filter(item=>item.word)){
      used.add(token.key);if(token.prefix)used.add(token.prefix.key);
      if(!token.meaning)problems.push(`Sin significado: «${token.text}» en «${sentence.text}»`);
      if(token.prefix&&!token.prefix.meaning)problems.push(`Sin significado: «${token.prefix.text}» en «${sentence.text}»`);
    }
  }
  for(const key of glossKeys)if(!used.has(key))problems.push(`Sobra en el glosario: «${key}»`);
  return problems;
}

export const storyWordCount=story=>storySentences(story).reduce((sum,sentence)=>sum+wordSpans(sentence.text,story.lang).length,0);

// Palabras que ya salieron en tus clases (en sus palabras o dentro de sus frases).
export function seenWords(daily,lang=''){
  const seen=new Set();
  // Solo las clases que ya empezaste: la de hoy sin empezar todavía no te enseñó nada.
  for(const entry of(daily?.classes||[]).filter(entry=>entry.completedDate||(entry.phasesDone||[]).length))for(const item of[...(entry.items||[]),...(entry.words||[])]){
    const text=String(item.target||'');
    for(const span of wordSpans(text,lang))seen.add(normWord(text.slice(span.start,span.end)));
  }
  for(const item of daily?.library||[])seen.add(normWord(item.target));
  return seen;
}

// ¿Es nueva para ti? Una expresión es conocida si conoces todas sus palabras, o su forma base.
export function isNewWord(token,seen,lang=''){
  if(!token?.word||!seen?.size)return false;
  if(token.lemma&&seen.has(normWord(token.lemma)))return false;
  const parts=wordSpans(token.text,lang).map(span=>normWord(token.text.slice(span.start,span.end)));
  return!parts.every(part=>seen.has(part)||/^\p{N}+$/u.test(part));
}

const addDays=(key,days)=>{const date=new Date(`${key}T12:00:00`);date.setDate(date.getDate()+days);return date.toISOString().slice(0,10);};
const dayKey=now=>{const d=new Date(now);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};

// Guarda una palabra para el repaso de la clase del día. Entran como mucho 10 por día:
// lo que pase de ahí espera al día siguiente, para no inflar el repaso.
export function saveLibraryWord(state,word,now=new Date()){
  const library=[...(state?.library||[])],target=String(word?.target||'').trim();
  if(!target||library.some(item=>normWord(item.target)===normWord(target)))return state;
  let from=dayKey(now);
  while(library.filter(item=>item.from===from).length>=LIBRARY_PER_DAY)from=addDays(from,1);
  library.push({target,meaning:word.meaning||'',lemma:word.lemma||'',context:word.context||'',contextMeaning:word.contextMeaning||'',story:word.story||'',saved:dayKey(now),from});
  return{...state,library};
}
export const removeLibraryWord=(state,target)=>({...state,library:(state?.library||[]).filter(item=>normWord(item.target)!==normWord(target))});
export const isSavedWord=(state,target)=>(state?.library||[]).some(item=>normWord(item.target)===normWord(target));

// Las guardadas en dos dispositivos se juntan (sin repetir).
export function mergeLibrary(a=[],b=[]){
  const map=new Map();
  for(const item of[...a,...b]){const key=normWord(item.target),old=map.get(key);if(!old||String(item.saved)<String(old.saved))map.set(key,item);}
  return[...map.values()];
}

// ¿Por qué palabra va la voz? (evento «boundary» de la voz del sistema)
export function tokenAt(tokens,charIndex){
  const words=tokens.filter(token=>token.word);
  return words.find(token=>charIndex>=token.start&&charIndex<token.end)||words.find(token=>token.start>=charIndex)||null;
}
