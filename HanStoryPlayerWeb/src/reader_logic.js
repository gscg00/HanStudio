// Biblioteca: cuentos de dominio público adaptados por HanStudio, el mismo cuento en cada
// idioma. Lógica pura del lector (sin DOM): separar el texto en palabras, unir las
// expresiones del glosario («il était une fois»), saber qué palabras no salieron todavía
// en tus clases y guardar palabras para el repaso de la clase del día.

export const LIBRARY_PER_DAY=10;
const WORD=/[\p{L}\p{M}\p{N}]+(?:[-'’][\p{L}\p{M}\p{N}]+)*/gu;
// En francés «l'empereur» son dos palabras: «l'» y «empereur».
const ELISION=/^(?:jusqu|lorsqu|puisqu|qu|[cdjlmnst])['’]/i;
const MAX_PHRASE=6;

// En árabe se ignoran las vocales escritas (harakat) y el tatweel: el curso escribe sin ellas.
export const normWord=value=>String(value??'').toLowerCase().replace(/’/g,"'").normalize('NFC').replace(/[\u064B-\u065F\u0670\u0640]/g,'').trim();

// Las palabras de una frase, con su posición en el texto.
// Japonés y chino no separan palabras con espacios: las corta el navegador (Intl.Segmenter).
const segmenters=new Map();
export function wordSpans(text,lang=''){
  const out=[];
  if(/^(ja|zh)/.test(lang)&&typeof Intl!=='undefined'&&Intl.Segmenter){
    if(!segmenters.has(lang))segmenters.set(lang,new Intl.Segmenter(lang,{granularity:'word'}));
    for(const part of segmenters.get(lang).segment(String(text)))if(part.isWordLike)out.push({start:part.index,end:part.index+part.segment.length});
    return out;
  }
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
export function glossSentence(text,glossary={},lang='',overrides={},given=null){
  const spans=given||wordSpans(text,lang),lookup=new Map(),tokens=[];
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
    tokens.push({text:text.slice(found.start,found.end),word:true,size:found.size,start:found.start,end:found.end,key:found.key,meaning:found.meaning,lemma:found.lemma,...(found.prefix?{prefix:found.prefix}:{})});
    cursor=found.end;i+=found.size;
  }
  if(cursor<text.length)tokens.push({text:text.slice(cursor),word:false,start:cursor,end:text.length});
  return tokens;
}

// Todas las frases del cuento en orden, cada una con su capítulo y párrafo.
// En japonés y chino el texto del cuento marca las palabras con «|» («むかし|むかし、|おじいさん|と…»):
// así se cortan igual en todos los navegadores. La barra no se muestra.
export function splitMarked(raw){
  const text=String(raw).replace(/\|/g,''),spans=[];let offset=0;
  for(const piece of String(raw).split('|')){
    for(const match of piece.matchAll(/[\p{L}\p{M}\p{N}ー々〆ヶ]+/gu))spans.push({start:offset+match.index,end:offset+match.index+match[0].length});
    offset+=piece.length;
  }
  return{text,spans};
}
export function storySentences(story){
  const out=[];
  (story?.chapters||[]).forEach((chapter,c)=>(chapter.paragraphs||[]).forEach((paragraph,p)=>paragraph.forEach(([raw,translation,overrides])=>{
    const marked=String(raw).includes('|')?splitMarked(raw):null,text=marked?marked.text:raw;
    out.push({index:out.length,chapter:c,paragraph:p,text,translation,tokens:glossSentence(text,story.glossary,story.lang,overrides,marked?.spans)});
  })));
  return out;
}
// Palabras de una frase ya separada (cuenta también las de japonés y chino marcadas con «|»).
const sentenceWords=sentence=>sentence.tokens.filter(token=>token.word).reduce((sum,token)=>sum+(token.size||1),0);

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

export const storyWordCount=story=>storySentences(story).reduce((sum,sentence)=>sum+sentenceWords(sentence),0);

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

// ── Estados de palabra, como en LingQ ─────────────────────────────────
// Azul: nueva (no la has visto ni marcado). Amarillo 1–4: la estás aprendiendo (entra al
// repaso). Conocida (5) e ignorada (0, nombres propios…): sin color.
export const KNOWN=5,IGNORED=0;

// ¿En qué estado está esta palabra para ti?
export function tokenStatus(token,{words={},seen=new Set(),saved=new Set(),lang=''}={}){
  if(!token?.word)return null;
  const own=[token.key,token.lemma&&normWord(token.lemma)].filter(Boolean);
  for(const key of own)if(Object.hasOwn(words,key))return Number(words[key]);
  if(own.some(key=>saved.has(key))||saved.has(normWord(token.text)))return 1;
  if(own.some(key=>seen.has(key)))return KNOWN;
  const parts=wordSpans(token.text,lang).map(span=>normWord(token.text.slice(span.start,span.end)));
  if(parts.length&&parts.every(part=>seen.has(part)||words[part]===KNOWN||/^\p{N}+$/u.test(part)))return KNOWN;
  return'new';
}
export const statusClass=status=>status==='new'?'rd-st-new':status>=1&&status<=4?`rd-st-${status}`:'';

export function setWordStatus(state,key,status){
  const words={...(state?.words||{})};
  if(status===null||status===undefined)delete words[key];else words[key]=status;
  return{...state,words};
}

// Cuántas palabras distintas tiene un texto y cuántas son nuevas para ti.
export function storyStats(sentences,context={}){
  const all=new Map();
  for(const sentence of sentences)for(const token of sentence.tokens)if(token.word&&!all.has(token.key))all.set(token.key,tokenStatus(token,context));
  const statuses=[...all.values()],unique=statuses.length,fresh=statuses.filter(status=>status==='new').length;
  return{unique,new:fresh,learning:statuses.filter(status=>status>=1&&status<=4).length,percentNew:unique?Math.round(fresh/unique*100):0};
}

// Palabras conocidas (marcadas o vistas en clase) y en aprendizaje, para el contador.
export function vocabularyCounts(words={},seen=new Set(),saved=new Set()){
  const known=new Set([...seen].filter(key=>!Object.hasOwn(words,key)||words[key]===KNOWN));
  let learning=0;
  for(const[key,status]of Object.entries(words)){if(status===KNOWN)known.add(key);else if(status>=1&&status<=4)learning++;}
  for(const key of saved)if(!Object.hasOwn(words,key)){known.delete(key);learning++;}
  return{known:known.size,learning};
}

// Al terminar un texto, las azules que no tocaste pasan a conocidas (como al pasar página en LingQ).
export function finishStoryWords(state,sentences,context={}){
  const keys=[];
  for(const sentence of sentences)for(const token of sentence.tokens)if(token.word&&!keys.includes(token.key)&&tokenStatus(token,{...context,words:state?.words||{}})==='new')keys.push(token.key);
  const words={...(state?.words||{})};for(const key of keys)words[key]=KNOWN;
  return{state:{...state,words},keys};
}
export function undoFinish(state,keys=[]){const words={...(state?.words||{})};for(const key of keys)if(words[key]===KNOWN)delete words[key];return{...state,words};}

// ── Textos importados ─────────────────────────────────────────────────
export const IMPORT_MAX=20000;
export function splitSentences(text){
  return String(text).replace(/\r/g,'').split(/\n\s*\n+/).map(paragraph=>paragraph.replace(/\s*\n\s*/g,' ').trim()).filter(Boolean)
    .map(paragraph=>paragraph.match(/[^.!?。！？…]+(?:[.!?。！？…]+(?:\s*[»"”’」』)])*|$)/gu).map(sentence=>sentence.trim()).filter(Boolean));
}
// Un texto pegado por ti se lee igual que un cuento (sin glosario: el significado lo escribes tú).
// Una línea que empieza con «#» abre un capítulo nuevo («# Capítulo 2»).
export function importedChapters(text){
  const chapters=[];let current={title:'',lines:[]};
  for(const line of String(text).replace(/\r/g,'').split('\n')){
    const heading=line.match(/^\s*#+\s*(.*)$/);
    if(heading){if(current.lines.join('').trim()||current.title)chapters.push(current);current={title:heading[1].trim(),lines:[]};}
    else current.lines.push(line);
  }
  if(current.lines.join('').trim())chapters.push(current);
  return chapters.map((chapter,index)=>({title:chapter.title||(chapters.length>1?`Capítulo ${index+1}`:''),paragraphs:splitSentences(chapter.lines.join('\n')).map(paragraph=>paragraph.map(text=>[text,'']))})).filter(chapter=>chapter.paragraphs.length);
}
export function importedStory(item,lang){
  return{id:item.id,lang,level:'',title:item.title,imported:true,glossary:{},chapters:importedChapters(item.text)};
}

// ── Capítulos y páginas ───────────────────────────────────────────────
// Cada página tiene unas 120 palabras y corta entre párrafos (o entre frases si un párrafo
// es muy largo). Un capítulo nunca comparte página con otro.
export const PAGE_WORDS=120;
export function paginate(sentences,{pageWords=PAGE_WORDS,lang=''}={}){
  const pages=[];let page=null;
  const count=sentence=>sentence.words??=sentence.tokens?sentenceWords(sentence):wordSpans(sentence.text,lang).length;
  sentences.forEach((sentence,index)=>{
    const previous=sentences[index-1],newChapter=!previous||previous.chapter!==sentence.chapter,newParagraph=newChapter||previous.paragraph!==sentence.paragraph;
    const paragraphWords=newParagraph?sentences.filter(item=>item.chapter===sentence.chapter&&item.paragraph===sentence.paragraph).reduce((sum,item)=>sum+count(item),0):0;
    const full=page&&(newParagraph?page.words+paragraphWords>pageWords&&page.words>=pageWords*.4:page.words+count(sentence)>pageWords);
    if(!page||newChapter||full){page={index:pages.length,chapter:sentence.chapter,from:index,to:index,words:0};pages.push(page);}
    page.to=index;page.words+=count(sentence);
  });
  return pages;
}
export const pageOf=(pages,sentence)=>Math.max(0,pages.findIndex(page=>sentence>=page.from&&sentence<=page.to));
// Capítulos con su primera página y su largo, para el índice del libro.
export function chapterList(story,pages){
  return(story?.chapters||[]).map((chapter,index)=>{const own=pages.filter(page=>page.chapter===index);return{index,title:chapter.title||`Capítulo ${index+1}`,firstPage:own[0]?.index??0,pages:own.length,words:own.reduce((sum,page)=>sum+page.words,0)};}).filter(chapter=>chapter.pages);
}
// Las azules de una página pasan a conocidas al pasar de página (como en LingQ).
export function pageNewKeys(sentences,page,context={}){
  const keys=[];
  for(const sentence of sentences.slice(page.from,page.to+1))for(const token of sentence.tokens)if(token.word&&!keys.includes(token.key)&&tokenStatus(token,context)==='new')keys.push(token.key);
  return keys;
}
export function markKnown(state,keys){const words={...(state?.words||{})};for(const key of keys)words[key]=KNOWN;return{...state,words};}
export function newImport({title,text},now=new Date()){
  const body=String(text||'').trim().slice(0,IMPORT_MAX),name=String(title||'').trim()||body.split(/\s+/).slice(0,5).join(' ');
  if(!body)return null;
  return{id:`imp-${now.getTime().toString(36)}`,title:name.slice(0,80),text:body,created:now.toISOString().slice(0,10)};
}

// ── Niveles: no se abre un nivel hasta terminar el anterior y releer cada libro ──
export const READER_LEVELS=['A1','A2','B1','B2'];
export const REREADS=3;
export const LEVEL_NAMES={A1:'Principiante',A2:'Básico',B1:'Intermedio',B2:'Intermedio alto'};
export const readsOf=position=>Number(position?.reads)||(position?.done?1:0);
// stories: [{id,title,level}] de un idioma; positions: lo guardado por libro («id:código»).
export function levelLocks(stories,positions={},code=''){
  const out={};let blocked=null;
  for(const level of READER_LEVELS){
    const own=stories.filter(story=>story.level===level);
    if(!own.length)continue;
    // Los libros «extra» se pueden leer, pero no hacen falta para abrir el nivel siguiente.
    const missing=own.filter(story=>!story.extra).map(story=>({...story,reads:readsOf(positions[`${story.id}:${code}`])})).filter(story=>story.reads<REREADS);
    out[level]={locked:Boolean(blocked),blockedBy:blocked,missing};
    if(!blocked&&missing.length)blocked={level,missing};
  }
  return out;
}
