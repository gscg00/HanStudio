// Clase del día: convierte el mapa de lecciones en una sesión diaria de
// 30–45 minutos con fases y checkpoints. Este módulo solo contiene lógica
// pura (sin DOM) para poder probarla con node:test.

const DAY=86400000;
const TEACH_TYPES=new Set(['teach_concept','teach_word','teach_pattern','teach_kana','teach_kanji']);

// Presupuesto de actividades nuevas por clase (≈10–12 s por actividad).
export const DAILY_NEW_ACTIVITY_BUDGET=48;
// Con el nivel crece lo que cabe en una clase: al principio todo es nuevo y
// cuesta más; después el alumno avanza más rápido con la misma media hora.
export const dailyBudgetForLevel=levelIndex=>DAILY_NEW_ACTIVITY_BUDGET+Math.min(3,Math.max(0,levelIndex))*8;
export const DAILY_MAX_LESSONS=9;
// Ritmo: todo el idioma, de 0 a 100, en unos 3-4 meses si entras cada día.
// La cantidad de palabras nuevas sube en línea recta desde ~70 % del promedio
// hasta ~130 %, así que el total cabe en COURSE_DAYS clases. Cada clase que sale
// bien (≥70 %) avanza el ritmo; si la última salió mal (<60 %), la siguiente
// trae 2 menos. Las clases de letras no cuentan: no traen vocabulario.
export const COURSE_DAYS=105;
export const NEW_ITEMS_START=8,NEW_ITEMS_MAX=20,NEW_ITEMS_MIN=6;
// Tope de ejercicios por clase, solo como seguridad para que no se alargue.
export const DAILY_ACTIVITY_CAP=100;
const classScore=entry=>{const results=Object.values(entry.results||{}),total=results.reduce((sum,item)=>sum+item.total,0);return total?results.reduce((sum,item)=>sum+item.correct,0)/total*100:null;};
export function newItemTarget(state,{totalItems=0,conceptDays=0,days=COURSE_DAYS}={}){
  const vocabulary=(state?.classes||[]).filter(entry=>entry.completedDate&&entry.items?.length);
  const good=vocabulary.filter(entry=>(classScore(entry)??100)>=70).length,last=vocabulary.at(-1);
  let target;
  if(totalItems){
    const vocabularyDays=Math.max(20,days-conceptDays),average=totalItems/vocabularyDays,start=Math.max(4,Math.round(average*0.7)),end=2*average-start;
    target=Math.round(start+(end-start)*Math.min(1,good/(vocabularyDays-1)));
  }else target=Math.min(NEW_ITEMS_MAX,NEW_ITEMS_START+Math.floor(good/3));
  return last&&(classScore(last)??100)<60?Math.max(Math.min(target,NEW_ITEMS_MIN),target-2):target;
}

// Tamaño del idioma para el ritmo y el «de 0 a 100».
export function courseTotals(ordered,{readingUnits=null}={}){
  const items=new Set();let concepts=0;
  for(const unit of ordered)for(const lesson of unit.lessons||[]){
    // Con el plan por temas la lectura va en paralelo: no cuenta para el ritmo.
    if(readingUnits?.has(unit.id))continue;
    taughtItems(lesson).forEach(item=>items.add(item.target));
    if(lessonKind(lesson)==='concept')concepts++;
  }
  return {totalItems:items.size,conceptDays:Math.ceil(concepts/6)};
}
export const DAILY_REVIEW_LIMIT=30;

export const DAILY_PHASES=Object.freeze([
  {id:'review',title:'Repaso',short:'Repaso',minutes:8,icon:'↻',description:'Recupera lo que aprendiste ayer antes de añadir nada nuevo.'},
  {id:'listen',title:'La situación',short:'Situación',minutes:8,icon:'♪',description:'Escucha cómo se usa lo de hoy en una conversación real, léela y repítela.'},
  {id:'learn',title:'Aprende',short:'Aprende',minutes:14,icon:'✦',description:'Cada palabra y frase de la conversación, y cómo funciona el idioma.'},
  {id:'practice',title:'Práctica',short:'Práctica',minutes:7,icon:'✎',description:'Primero lo reconoces, luego lo recuerdas y al final armas las frases tú.'},
  {id:'close',title:'Úsalo',short:'Úsalo',minutes:5,icon:'★',description:'Responde como en una conversación real y dilo con tus propias palabras.'},
  {id:'reading',title:'Lectura',short:'Lectura',minutes:20,icon:'▤',description:'Escucha y lee un texto más largo, repítelo y comprueba que lo entendiste.'},
  {id:'story',title:'Lectura larga',short:'Lectura larga',minutes:20,icon:'❖',description:'Un texto de varios párrafos a tu nivel, con preguntas al final.'},
  {id:'real',title:'Frases reales',short:'Frases reales',minutes:10,icon:'❝',description:'Frases de manga explicadas una a una: cómo habla la gente de verdad.'},
  {id:'words',title:'Vocabulario',short:'Vocabulario',minutes:12,icon:'＋',description:'Palabras nuevas que volverán en tus repasos.'},
  {id:'deep',title:'Escucha profunda',short:'Escucha',minutes:15,icon:'♫',description:'Vuelve a oír los textos de esta semana, primero sin mirar y luego repitiendo.'},
  {id:'output',title:'Escribe y habla',short:'Producción',minutes:15,icon:'✍',description:'Sin ayuda: primero escribes y luego hablas en voz alta.'},
  {id:'fix',title:'Fija las frases',short:'Fijar',minutes:12,icon:'◎',description:'Las frases de hoy, de memoria: cada una sale cuando la dices bien dos veces seguidas.'},
]);

export const dailyStateId=slug=>`daily:${slug}:v1`;

export function dateKey(now=new Date()){
  const d=new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

export function defaultDailyState(slug){
  return {id:dailyStateId(slug),classes:[],extraStudyDates:[],updatedAt:null};
}

export function normalizeDailyState(saved,slug){
  const base=defaultDailyState(slug);
  if(!saved||typeof saved!=='object')return base;
  return {...base,...saved,classes:Array.isArray(saved.classes)?saved.classes:[]};
}

export const currentClass=state=>state.classes.at(-1)||null;
export const previousClass=state=>state.classes.length>1?state.classes.at(-2):null;
export const isClassComplete=entry=>Boolean(entry?.completedDate);

// Qué debe ver el estudiante hoy:
// - 'in-progress': hay una clase sin terminar (se retoma, aunque sea de otro día).
// - 'done-today': ya terminó la clase de hoy; la siguiente se abre mañana.
// - 'ready': se puede crear una clase nueva.
export function dailyStatus(state,now=new Date()){
  const entry=currentClass(state);
  if(!entry)return 'ready';
  if(!isClassComplete(entry))return 'in-progress';
  return entry.completedDate===dateKey(now)?'done-today':'ready';
}

export function hoursUntilTomorrow(now=new Date()){
  const next=new Date(now);next.setHours(24,0,0,0);
  return Math.max(1,Math.ceil((next-now)/3600000));
}

const meaningOf=activity=>String(activity.meaning||activity.explanation||'').trim();
// Una frase tiene espacios o acaba en signo de cierre («목말라요.» es una frase entera).
const isSentence=text=>/\s/.test(String(text).trim())||/[.?!。？！؟]$/.test(String(text).trim());

// Elementos enseñados en una lección: lo que luego se repasa y se practica.
export function taughtItems(lesson){
  const seen=new Set(),items=[];
  for(const activity of lesson?.activities||[]){
    // Las fichas de regla (partículas, pronunciación, bloques) no son vocabulario.
    if(!TEACH_TYPES.has(activity.type)||activity.teaching_kind==='rule')continue;
    const target=String(activity.target||'').trim(),meaning=meaningOf(activity);
    if(!target||!meaning||seen.has(target))continue;
    // Una explicación larga no es una glosa: no sirve como opción ni como tarjeta.
    if(meaning.length>48)continue;
    // Las tarjetas de lectura con fórmulas (ㅁ + ㅏ → 마) no son vocabulario.
    if(/[+→=]/.test(target))continue;
    seen.add(target);
    items.push({target,meaning,audio:activity.audio||target,slowAudio:activity.slow_audio||activity.audio||target,activityId:activity.id,lessonId:lesson.id});
  }
  return items;
}

// Elige las lecciones nuevas de hoy siguiendo el orden del curso.
export function pickTodayLessons(ordered,{startLessonId,completedLessons=[],isUnitAccessible=()=>true,budget=DAILY_NEW_ACTIVITY_BUDGET,maxLessons=DAILY_MAX_LESSONS,itemTarget=null}={}){
  const flat=ordered.flatMap(unit=>(unit.lessons||[]).map(lesson=>({unit,lesson})));
  let start=flat.findIndex(item=>item.lesson.id===startLessonId);
  if(start<0)start=flat.findIndex(item=>!completedLessons.includes(item.lesson.id));
  if(start<0)return [];
  const picked=[],seen=new Set();let used=0,items=0;
  for(let i=start;i<flat.length&&picked.length<maxLessons;i++){
    const item=flat[i];
    if(!isUnitAccessible(item.unit.id)&&picked.length)break;
    const size=(item.lesson.activities||[]).length,fresh=itemTarget==null?[]:taughtItems(item.lesson).map(entry=>entry.target).filter(target=>!seen.has(target)),newItems=new Set(fresh).size;
    if(picked.length&&used+size>budget)break;
    // Con meta de palabras nuevas: no se pasa de la meta más que un poco (las lecciones no se parten).
    // Se añade la lección siguiente solo si deja la clase más cerca de la meta.
    // Las lecciones de repaso (sin palabras nuevas) no cuentan para la meta.
    if(itemTarget!=null&&picked.length&&items>0&&newItems>0&&Math.abs(items+newItems-itemTarget)>=Math.abs(items-itemTarget))break;
    picked.push({unitId:item.unit.id,lessonId:item.lesson.id});
    used+=size;items+=newItems;fresh.forEach(target=>seen.add(target));
    // Una prueba cierra la clase: no se mezcla con contenido nuevo detrás.
    if(item.lesson.isTest)break;
    if(itemTarget!=null&&items>=itemTarget)break;
  }
  return picked;
}

export function createDailyClass(state,{lessons,items,chunks=null,meta={},now=new Date()}){
  const number=(currentClass(state)?.number||0)+1;
  const entry={number,createdDate:dateKey(now),completedDate:null,lessons,items,...(chunks?{chunks}:{}),...meta,phaseIndex:0,phasesDone:[],learnIndex:0,results:{},updatedAt:now.toISOString()};
  return {...state,classes:[...state.classes,entry].slice(-400),updatedAt:now.toISOString()};
}

export function completePhase(state,phaseId,result=null,now=new Date()){
  const entry={...currentClass(state)};
  if(!entry.phasesDone.includes(phaseId))entry.phasesDone=[...entry.phasesDone,phaseId];
  entry.phaseIndex=Math.max(entry.phaseIndex,DAILY_PHASES.findIndex(phase=>phase.id===phaseId)+1);
  if(result)entry.results={...entry.results,[phaseId]:{correct:result.correct,total:result.total,percentage:result.percentage}};
  if(entry.phaseIndex>=DAILY_PHASES.length)entry.completedDate=dateKey(now);
  entry.updatedAt=now.toISOString();
  return {...state,classes:[...state.classes.slice(0,-1),entry],updatedAt:now.toISOString()};
}

export function advanceLearnIndex(state,index,now=new Date()){
  const entry={...currentClass(state),learnIndex:index,updatedAt:now.toISOString()};
  return {...state,classes:[...state.classes.slice(0,-1),entry],updatedAt:now.toISOString()};
}

export function markExtraStudy(state,now=new Date()){
  const today=dateKey(now);
  return state.extraStudyDates.includes(today)?state:{...state,extraStudyDates:[...state.extraStudyDates,today].slice(-90)};
}

// ── Generación de ejercicios ────────────────────────────────────────────

function hash(text){let h=2166136261;for(const ch of String(text)){h^=ch.codePointAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function seeded(seed){let s=hash(seed)||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return((s>>>0)%100000)/100000;};}
export function shuffle(list,seed){const rand=seeded(seed),copy=[...list];for(let i=copy.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;}

// Lo esencial de un texto para comparar opciones: sin aclaraciones entre paréntesis, sin
// signos ni mayúsculas. «hola» y «hola (entre amigos)» o «Me llamo Ana.» y «Me llamo Ana»
// cuentan como lo mismo; los acentos sí se respetan («cómo» no es «como»).
const NEAR_OPTIONS=24;
export const optionKey=text=>String(text??'').replace(/\([^)]*\)/g,' ').toLowerCase().replace(/[¿¡?!.,;:«»"'…/\-]/g,' ').replace(/\s+/g,' ').trim();
// Una opción falsa nunca puede ser también correcta: ni la misma forma ni el mismo significado.
const clash=(other,item)=>optionKey(other.target)===optionKey(item.target)||optionKey(other.meaning)===optionKey(item.meaning);
function distractors(item,pool,count,key,baseSeed){
  // La semilla incluye el elemento: si no, las mismas opciones falsas se repiten y delatan la respuesta.
  const seed=`${baseSeed}|${item.target}`;
  // El orden del pool importa: primero lo de hoy y lo más reciente. Las opciones falsas salen
  // de ahí y del mismo tipo (palabra o frase), para que la respuesta no se adivine por descarte.
  const tier=(other,index)=>(index<NEAR_OPTIONS?0:2)+(isSentence(other.target)===isSentence(item.target)?0:1);
  const ranked=pool.map((other,index)=>({other,tier:tier(other,index)})).filter(({other})=>!clash(other,item));
  const ordered=[0,1,2,3].flatMap(level=>shuffle(ranked.filter(entry=>entry.tier===level).map(entry=>entry.other),`${seed}${level}`));
  const picked=[],keys=new Set([optionKey(item[key])]);
  for(const other of ordered){
    const value=other[key],valueKey=optionKey(value);
    if(keys.has(valueKey))continue;
    keys.add(valueKey);picked.push(value);
    if(picked.length>=count)break;
  }
  return picked;
}

const baseActivity=(item,id,extra)=>({id,target:'',options:[],answer:'',explanation:'',audio:item.audio,slow_audio:item.slowAudio,tags:['daily'],xp:10,sourceActivityId:item.activityId,itemTarget:item.target,...extra});

// Recordar en la dirección difícil: ves el significado y eliges la forma en el idioma.
export function recallChoice(item,pool,seed){
  const options=shuffle([item.target,...distractors(item,pool,2,'target',seed)],`${seed}o${item.target}`);
  return baseActivity(item,`daily-recall-${seed}-${hash(item.target)}`,{type:'select_translation',dailyKind:'recall',prompt:'¿Cómo se dice?',target:item.meaning,targetIsSpanish:true,options,answer:item.target,audio:'',slow_audio:'',optionAudio:true,explanation:`«${item.meaning}» se dice «${item.target}».`});
}

// Escuchar y elegir el significado (comprensión sin ver la escritura).
export function listenMeaning(item,pool,seed){
  const options=shuffle([item.meaning,...distractors(item,pool,2,'meaning',seed)],`${seed}o${item.target}`);
  return baseActivity(item,`daily-listen-${seed}-${hash(item.target)}`,{type:'listening_choice',dailyKind:'listen',prompt:'Escucha y elige qué significa',options,answer:item.meaning,explanation:`Escuchaste «${item.target}»: ${/[.?!]$/.test(item.meaning)?item.meaning:`${item.meaning}.`}`});
}

// Rosetta: escucha y elige la imagen.
export function pictureChoice(item,pool,seed,hasPicture){
  const others=distractors(item,pool.filter(other=>hasPicture(other.meaning)),2,'meaning',seed);
  if(others.length<2)return null;
  const options=shuffle([item.meaning,...others],`${seed}o${item.target}`);
  return baseActivity(item,`daily-picture-${seed}-${hash(item.target)}`,{type:'listening_choice',dailyKind:'picture',picture:true,prompt:'Escucha y toca la imagen correcta',options,answer:item.meaning,explanation:`«${item.target}» = ${item.meaning}.`});
}

// Armar la frase con bloques (producción guiada).
export function buildSentence(item,seed,language=''){
  const text=String(item.target).trim(),{blocks,joiner}=sentenceBlocks(text,language);
  // Con dos bloques no hay nada que construir.
  if(blocks.length<3)return null;
  return baseActivity(item,`daily-build-${seed}-${hash(item.target)}`,{type:'build_with_blocks',dailyKind:'build',prompt:`Arma la frase: «${item.meaning}»`,target:item.meaning,options:shuffle(blocks,`${seed}b${item.target}`),joiner,answer:text,accepted_answers:[text],explanation:`La frase es «${text}».`,xp:15});
}

// El japonés y el chino se escriben sin espacios: los bloques son palabras reales.
export function sentenceBlocks(text,language=''){
  if(!['Japanese','Chinese'].includes(language)||typeof Intl.Segmenter!=='function')return{blocks:text.split(/\s+/),joiner:' '};
  const parts=[...new Intl.Segmenter(language==='Japanese'?'ja':'zh',{granularity:'word'}).segment(text)],blocks=[];
  for(const part of parts){if(part.isWordLike||!blocks.length)blocks.push(part.segment);else blocks[blocks.length-1]+=part.segment;}
  return{blocks,joiner:''};
}

// Dictado corto: solo palabras breves para no frustrar con el teclado.
export function dictation(item,seed){
  const text=String(item.target).trim();
  if(isSentence(text)||[...text].length>4)return null;
  return baseActivity(item,`daily-dictation-${seed}-${hash(item.target)}`,{type:'dictation',dailyKind:'dictation',prompt:'Escucha y escribe lo que oyes',instruction:`Significa «${item.meaning}». Escribe la palabra en el alfabeto del idioma.`,answer:text,accepted_answers:[text],allow_minor_typos:true,explanation:`Escuchaste «${text}» (${item.meaning}).`,xp:20});
}

// Fase 1: repaso de ayer + repaso espaciado pendiente.
export function buildReviewSet(yesterdayItems,srsActivities,pool,{seed,limit=DAILY_REVIEW_LIMIT,harder=null}={}){
  const out=[];
  shuffle(yesterdayItems,seed).forEach((item,index)=>{
    out.push(harder?.(item)||(index%2?listenMeaning(item,pool,seed):recallChoice(item,pool,seed)));
  });
  // Lo de ayer va primero; el repaso espaciado completa hasta el límite.
  const fromYesterday=out.slice(0,srsActivities.length?Math.ceil(limit*2/3):limit);
  const srs=srsActivities.slice(0,limit-fromYesterday.length);
  return shuffle([...fromYesterday,...srs],seed+'mix');
}

// Fase 4: producción con lo aprendido hoy.
export function buildPracticeSet(todayItems,pool,{seed,hasPicture=()=>false,limit=16}={}){
  const out=[];let dictations=0;
  for(const item of shuffle(todayItems,seed)){
    const build=buildSentence(item,seed);
    if(build){out.push(build);continue;}
    const picture=hasPicture(item.meaning)?pictureChoice(item,pool,seed,hasPicture):null;
    if(picture)out.push(picture);
    if(dictations<3){const dict=dictation(item,seed);if(dict){out.push(dict);dictations++;continue;}}
    if(!picture)out.push(recallChoice(item,pool,seed));
  }
  return out.slice(0,limit);
}

// Fase 5: mezcla de hoy y ayer, solo comprensión rápida.
export function buildCloseSet(todayItems,yesterdayItems,pool,{seed,limit=10}={}){
  const today=shuffle(todayItems,seed).slice(0,Math.ceil(limit*0.6));
  const yesterday=shuffle(yesterdayItems,seed+'y').slice(0,limit-today.length);
  return shuffle([...today,...yesterday],seed+'c').map((item,index)=>index%3===2?recallChoice(item,pool,seed+'c'):listenMeaning(item,pool,seed+'c'));
}

// Fase 2 (Assimil): líneas para escuchar, leer y repetir. Se priorizan las frases.
export function listeningLines(todayItems,limit=12){
  const sentences=todayItems.filter(item=>isSentence(item.target));
  const words=todayItems.filter(item=>!isSentence(item.target));
  return [...sentences,...words].slice(0,limit);
}

// Tiempo real de una clase, redondeado de 5 en 5: se dice antes de empezar para que no haya sorpresas.
export function estimatedMinutes(entry,reviewCount=0){
  if(entry.stage==='exam')return Math.max(10,Math.round((entry.items?.length||0)*18/300)*5);
  const items=entry.items?.length||0,lines=entry.lines?.length||items,extra=(entry.questions?.length||0)*25+(entry.drills?.length||0)*40+(entry.write?420:0)+(entry.rules?.length||0)*30+(entry.book?.lines?.length||0)*40+(entry.book?120:0)+(entry.words?.length||0)*40+(entry.output?660:0)+(entry.deep?.length||0)*30+(entry.real?.lines.length||0)*60+(entry.longread?(entry.longread.lines.length*45+(entry.longread.questions?.length||0)*30):0),seconds=Math.min(reviewCount,DAILY_REVIEW_LIMIT)*11+lines*(roleplayScript(entry.lines)?27:22)+(entry.stage?0:items*28)+18*11+(entry.production?240:0)+150+extra+(entry.stage?0:(entry.items||[]).filter(item=>/\s/.test(String(item.target))).length*45);
  return Math.max(10,Math.round(seconds/300)*5);
}

export const daysBetween=(a,b)=>Math.round((new Date(b)-new Date(a))/DAY);

// ── Las cuatro partes de una clase con objetivo ───────────────────────
// Memoria de cada palabra: cuanto mejor la recuerdas, más tarda en volver. Lo nuevo vuelve al
// día siguiente. Lo fallado vuelve mañana y por delante de todo; lo atrasado no se pierde,
// espera su turno por orden de antigüedad. Va por días reales: saltarte días no rompe nada.
// Más graduales al principio: una frase recién aprendida no aguanta 6 días sin verla.
export const REVIEW_INTERVALS=Object.freeze([1,3,7,16,35,90]);
const addDays=(key,days)=>{const date=new Date(`${key}T12:00:00`);date.setDate(date.getDate()+days);return dateKey(date);};

export function classReviewItems(state,{limit=DAILY_REVIEW_LIMIT,now=new Date()}={}){
  const today=dateKey(now),due=new Map();
  for(const entry of state?.classes||[]){
    if(!entry.completedDate)continue;
    for(const item of[...(entry.items||[]),...(entry.words||[])]){
      const memory=state.memory?.[item.target]||{box:0,due:addDays(entry.completedDate,1)};
      if(memory.due<=today&&!due.has(item.target))due.set(item.target,{item,memory});
    }
  }
  // Las palabras guardadas en la Biblioteca entran al repaso desde el día siguiente («from»).
  for(const item of state?.library||[]){
    const memory=state.memory?.[item.target]||{box:0,due:addDays(item.from||item.saved,1)};
    if(memory.due<=today&&!due.has(item.target))due.set(item.target,{item:{...item,library:true},memory});
  }
  return[...due.values()].sort((a,b)=>Number(Boolean(b.memory.failed))-Number(Boolean(a.memory.failed))||a.memory.due.localeCompare(b.memory.due)).slice(0,limit).map(({item,memory})=>({...item,box:memory.box}));
}

// reviewed: lo que tocaba repasar. failed: lo que salió mal, en el repaso o en la clase.
export function recordReview(state,{reviewed=[],failed=[]},now=new Date()){
  const today=dateKey(now),memory={...state.memory},wrong=new Set(failed);
  for(const target of new Set([...reviewed,...failed])){
    const box=memory[target]?.box||0;
    memory[target]=wrong.has(target)?{box:Math.max(0,box-2),due:addDays(today,1),failed:true}:{box:Math.min(REVIEW_INTERVALS.length-1,box+1),due:addDays(today,REVIEW_INTERVALS[Math.min(REVIEW_INTERVALS.length-1,box+1)])};
  }
  return{...state,memory};
}

// Un papel en la conversación: lo que dice el otro lo oyes, lo tuyo lo dices de memoria.
const ROLEPLAY_LINES=12;
export function roleplayScript(lines){
  const counts=new Map();
  for(const line of lines||[])if(line.speaker&&!/narrador/i.test(line.speaker))counts.set(line.speaker,(counts.get(line.speaker)||0)+1);
  const speakers=[...counts.entries()],role=speakers.slice(1).sort((a,b)=>b[1]-a[1])[0]?.[0]||'',shown=(lines||[]).slice(0,ROLEPLAY_LINES);
  if(!role||shown.filter(line=>line.speaker===role).length<2)return null;
  return{role,turns:shown.map(line=>({line,mine:line.speaker===role}))};
}

// Presentación: se enseña de una en una, y cada dos se comprueba que se distinguen.
// Al final llega la regla, cuando ya hay ejemplos reales en los que apoyarla.
export function buildLearnSet(items,{teach,rule='',seed}){
  const out=[];
  items.forEach((item,index)=>{
    out.push(teach(item));
    if(index%2===1)out.push(listenMeaning(item,items.slice(0,index+1),`${seed}-${index}`));
  });
  if(rule)out.push({id:`daily-rule-${seed}`,type:'teach_concept',rule:true,prompt:'Cómo funciona',target:'',options:[],answer:'',explanation:rule,audio:'',slow_audio:'',examples:items.filter(item=>isSentence(item.target)||/[.?!。？！]$/.test(item.meaning)).slice(0,3),tags:['daily'],xp:2,gradable:false});
  return out;
}

// Práctica controlada: reconocer → recordar → construir.
export function buildClassPractice(items,pool,{seed,language='',limit=18}={}){
  const order=shuffle(items,seed),builds=order.map(item=>buildSentence(item,seed,language)).filter(Boolean).slice(0,6),sentences=new Set(builds.map(activity=>activity.itemTarget));
  const recalls=order.filter(item=>!sentences.has(item.target)).map(item=>recallChoice(item,pool,seed)).slice(0,6);
  return[...order.slice(0,limit-builds.length-recalls.length).map(item=>listenMeaning(item,pool,seed)),...recalls,...builds];
}

// Escribir de memoria: recordar sin opciones es lo que más fija y prepara para hablar.
export function typedRecall(item,seed,languageName){
  return baseActivity(item,`daily-typed-${seed}-${hash(item.target)}`,{type:'typed_translation',dailyKind:'typed',prompt:`Escribe en ${languageName}: «${item.meaning}»`,target:item.meaning,instruction:'Escríbelo sin mirar opciones.',answer:item.target,accepted_answers:[item.target],allow_minor_typos:true,explanation:`Se escribe «${item.target}».`,audio:'',slow_audio:'',xp:15});
}

// Producción: responder a lo que te dicen y decirlo con tus palabras.
export function buildClassClose(entry,pool,{seed,typing='',production=[]}){
  const replies=(entry.replies||[]).map(({asked,answer},index)=>{
    const options=shuffle([answer.target,...distractors(answer,pool,2,'target',`${seed}${index}`)],`${seed}r${index}`);
    return baseActivity(answer,`daily-reply-${seed}-${index}`,{type:'select_translation',dailyKind:'reply',prompt:`Te dicen esto («${asked.meaning}»). ¿Qué respondes?`,target:asked.target,options,answer:answer.target,audio:asked.audio,slow_audio:asked.slowAudio,optionAudio:true,explanation:`Una buena respuesta es «${answer.target}»: ${answer.meaning}`});
  });
  const order=shuffle(entry.items,`${seed}c`),typed=typing?order.filter(item=>[...item.target].length<=45).slice(0,3).map(item=>typedRecall(item,`${seed}c`,typing)):[];
  const recall=order.filter(item=>!typed.some(activity=>activity.itemTarget===item.target)).slice(0,replies.length?2:3).map(item=>recallChoice(item,pool,`${seed}c`));
  const task=entry.task?[{id:`daily-task-${seed}`,type:'teach_concept',task:true,prompt:'Tu turno',target:'',options:[],answer:'',explanation:entry.task,audio:'',slow_audio:'',tags:['daily'],xp:5,gradable:false}]:[];
  const written=entry.write?[{id:`daily-write-${seed}`,type:'teach_concept',task:true,writing:true,prompt:'Escribe',target:'',options:[],answer:'',explanation:entry.write.prompt,model:entry.write.model,audio:'',slow_audio:'',tags:['daily'],xp:5,gradable:false}]:[];
  return[...replies,...recall,...typed,...production,...written,...task];
}

// Entender el texto y aplicar la regla de hoy, antes de la práctica de vocabulario.
export function buildTextChecks(entry,seed){
  const questions=(entry.questions||[]).map(([prompt,answer,...others],index)=>({id:`daily-text-${seed}-${index}`,type:'select_translation',dailyKind:'text',prompt,target:'',targetIsSpanish:true,options:shuffle([answer,...others],`${seed}q${index}`),answer,explanation:`Según el texto: ${answer}`,audio:'',slow_audio:'',tags:['daily'],xp:10}));
  const drills=(entry.drills||[]).map(([prompt,...answers],index)=>({id:`daily-drill-${seed}-${index}`,type:'typed_translation',dailyKind:'drill',prompt,target:'',instruction:'Aplica la regla de hoy.',answer:answers[0],accepted_answers:answers,allow_minor_typos:true,answer_policy:'spelling_tolerant',explanation:`Una respuesta correcta: «${answers[0]}».`,audio:'',slow_audio:'',tags:['daily'],xp:15}));
  return[...questions,...drills];
}

// Prueba de nivel: sin ayudas, de lo fácil (reconocer) a lo difícil (producir).
export const EXAM_PASS=70;
export function buildExamSet(items,pool,{seed,language='',typing=''}){
  const order=shuffle(items,seed),third=Math.ceil(order.length/3);
  const produce=item=>(typing&&[...item.target].length<=45?typedRecall(item,seed,typing):buildSentence(item,seed,language))||recallChoice(item,pool,seed);
  return[...order.slice(0,third).map(item=>listenMeaning(item,pool,seed)),...order.slice(third,third*2).map(item=>recallChoice(item,pool,seed)),...order.slice(third*2).map(produce)];
}

// Lectura: entender frases del texto, oírlas sin apoyo y escribir una al dictado.
export function buildReadingChecks(lines,{seed,dictate=2}={}){
  const order=shuffle(lines,seed),meanings=order.slice(0,4).map(item=>listenMeaning(item,lines,seed));
  const typed=order.slice(4,4+dictate).map(item=>baseActivity(item,`daily-dictado-${seed}-${hash(item.target)}`,{type:'typed_translation',dailyKind:'dictation',prompt:'Escucha y escribe la frase',target:'',instruction:'Escríbela tal como la oyes.',answer:item.target,accepted_answers:[item.target],allow_minor_typos:true,answer_policy:'spelling_tolerant',explanation:`La frase era «${item.target}»: ${item.meaning}`}));
  return[...meanings,...typed];
}

export const buildWordChecks=(words,pool,{seed})=>shuffle(words,seed).map(item=>recallChoice(item,pool,seed));

export const buildOutputCards=(output,{seed,language=''})=>[{id:`daily-write-free-${seed}`,type:'teach_concept',task:true,writing:true,prompt:'Escribe',target:'',options:[],answer:'',explanation:`En ${language}: ${output.write}`,audio:'',slow_audio:'',tags:['daily'],xp:5,gradable:false},{id:`daily-speak-${seed}`,type:'teach_concept',task:true,prompt:'Habla',target:'',options:[],answer:'',explanation:`En voz alta y sin mirar nada: ${output.speak}`,audio:'',slow_audio:'',tags:['daily'],xp:5,gradable:false}];

// «Lengua real»: una tarjeta por frase con su sentido, su desglose y sus notas.
export function buildComicAnalysis(items,notes,{seed}){
  return items.map((item,index)=>{
    const[breakdown=[],grammar=[]]=notes?.[item.target]||[];
    const parts=[`Significa: «${item.meaning}».`,breakdown.length?breakdown.map(([text,meaning,role])=>`• ${text}: ${meaning}${role?` (${role})`:''}`).join('\n'):'',grammar.length?grammar.map(([pattern,explanation])=>`◆ ${pattern}: ${explanation}`).join('\n'):''].filter(Boolean);
    // El desglose se generó automáticamente: se avisa una vez, al principio.
    if(index===0)parts.push('Este desglose se hizo de forma automática y puede tener errores. Si algo no cuadra, fíate del sentido natural de la frase.');
    return{id:`daily-comic-${seed}-${index}`,type:'teach_concept',rule:true,prompt:item.target,target:'',options:[],answer:'',explanation:parts.join('\n\n'),audio:'',slow_audio:'',examples:[item],tags:['daily'],xp:2,gradable:false,itemTarget:item.target};
  });
}

// Nivel estimado: el último nivel aprobado sin saltarse ninguno anterior.
export function placementLevel(scores,pass=EXAM_PASS){
  let level='';
  for(const{level:name,percentage}of scores){if(percentage<pass)break;level=name;}
  return level;
}

// El repaso de la semana vuelve a explicar cada regla, sin tarjetas de palabras.
export const buildRecapRules=(rules,seed)=>(rules||[]).map((explanation,index)=>({id:`daily-recap-rule-${seed}-${index}`,type:'teach_concept',rule:true,prompt:'Recuerda',target:'',options:[],answer:'',explanation,audio:'',slow_audio:'',examples:[],tags:['daily'],xp:2,gradable:false}));

// ── Camino propio de la clase del día ──────────────────────────────────
// La clase ya no sigue lecciones, unidades ni exámenes: toma las siguientes N
// palabras y frases del idioma en el orden del curso, estén donde estén. Solo
// las lecciones de letras y conceptos (sin vocabulario) se dan completas.
const SKIPPED_LESSON=lesson=>lesson.isReview||lesson.isTest||/review|test|production|checkpoint/.test(String(lesson.id));
const lessonKind=lesson=>taughtItems(lesson).length?'items':SKIPPED_LESSON(lesson)?'skip':(lesson.activities||[]).some(activity=>TEACH_TYPES.has(activity.type))?'concept':'skip';

export function learnedTargets(state,completedLessons,ordered){
  const done=new Set(completedLessons||[]),learned=new Set();
  for(const entry of state?.classes||[])if(entry.completedDate||entry.learnIndex>0)for(const item of entry.items||[])learned.add(item.target);
  for(const unit of ordered)for(const lesson of unit.lessons||[])if(done.has(lesson.id))taughtItems(lesson).forEach(item=>learned.add(item.target));
  return learned;
}

// Devuelve {mode:'concepts',lessons} para un día de letras o
// {mode:'items',chunks,items} con las palabras de hoy agrupadas por lección.
export function planNextClass(ordered,{completedLessons=[],learned=new Set(),target=8,maxConceptLessons=6,activityCap=DAILY_ACTIVITY_CAP}={}){
  const done=new Set(completedLessons),chunks=[],concepts=[],lessonOf=new Map();let count=0,conceptActivities=0;
  const result=()=>({mode:'items',chunks,items:chunks.flatMap(chunk=>taughtItems(lessonOf.get(chunk.lessonId)).filter(item=>chunk.targets.includes(item.target)))});
  for(const unit of ordered)for(const lesson of unit.lessons||[]){
    if(done.has(lesson.id))continue;
    const kind=lessonKind(lesson);
    if(kind==='skip')continue;
    if(kind==='concept'){
      // Las letras se dan solas, en su propio día y en orden.
      if(chunks.length)return result();
      const size=(lesson.activities||[]).length;
      if(concepts.length&&(concepts.length>=maxConceptLessons||conceptActivities+size>activityCap))return {mode:'concepts',lessons:concepts};
      concepts.push({unitId:unit.id,lessonId:lesson.id});conceptActivities+=size;
      continue;
    }
    if(concepts.length)return {mode:'concepts',lessons:concepts};
    const all=taughtItems(lesson),pending=all.filter(item=>!learned.has(item.target));
    if(!pending.length)continue;
    const take=pending.slice(0,target-count);
    lessonOf.set(lesson.id,lesson);
    chunks.push({unitId:unit.id,lessonId:lesson.id,targets:take.map(item=>item.target),startsLesson:pending.length===all.length,endsLesson:take.length===pending.length});
    count+=take.length;
    if(count>=target)return result();
  }
  if(concepts.length)return {mode:'concepts',lessons:concepts};
  return result();
}

// Ejercicios de una lección que corresponden a las palabras de hoy: su tarjeta,
// su traducción y su escucha. La introducción va el día que empieza la lección y
// lo que no es de una palabra concreta (reglas, diálogos) el día que termina.
export function chunkActivities(activities,{targets=[],startsLesson=false,endsLesson=false}={}){
  const wanted=new Set(targets),all=new Set();
  for(const activity of activities)for(const key of [activity.target,activity.answer,activity.audio])if(key)all.add(String(key));
  const lessonTargets=new Set([...all].filter(key=>activities.some(activity=>TEACH_TYPES.has(activity.type)&&activity.target===key&&activity.teaching_kind!=='rule')));
  const owner=activity=>[activity.target,activity.answer,activity.audio].map(key=>String(key||'')).find(key=>lessonTargets.has(key));
  return activities.filter(activity=>{
    if(activity.type==='lesson_intro')return startsLesson;
    const key=owner(activity);
    if(key)return wanted.has(key);
    return endsLesson;
  });
}

// ── Clase por temas (plan de enseñanza) ───────────────────────────────
// Cada día: una dosis de lectura (letras o kana) y las siguientes palabras
// del plan de enseñanza (src/syllabus.js), tema por tema. Ver planSyllabusClass.
export function planSyllabusClass(ordered,{completedLessons=[],learned=new Set(),target=8,maxReadingLessons=2,readingItems=6,activityCap=DAILY_ACTIVITY_CAP,syllabus}={}){
  const {READING_UNITS,themeFor,themeRank,themeGoal}=syllabus;
  const done=new Set(completedLessons),chunks=[],items=[];
  // 1. Lectura: hasta 2 lecciones de letras completas, o hasta 6 letras/sílabas sueltas.
  let readingActivities=0,readingCount=0,readingConcepts=0;
  reading:for(const unit of ordered){
    if(!READING_UNITS.has(unit.id))continue;
    for(const lesson of unit.lessons||[]){
      if(done.has(lesson.id))continue;
      const kind=lessonKind(lesson);
      if(kind==='skip')continue;
      if(kind==='concept'){
        const size=(lesson.activities||[]).length;
        if(readingCount||readingConcepts>=maxReadingLessons||(readingConcepts&&readingActivities+size>activityCap/2))break reading;
        chunks.push({unitId:unit.id,lessonId:lesson.id,reading:true});readingConcepts++;readingActivities+=size;
        continue;
      }
      if(readingConcepts)break reading;
      const all=taughtItems(lesson),pending=all.filter(item=>!learned.has(item.target));
      if(!pending.length)continue;
      const take=pending.slice(0,readingItems-readingCount);
      chunks.push({unitId:unit.id,lessonId:lesson.id,targets:take.map(item=>item.target),startsLesson:pending.length===all.length,endsLesson:take.length===pending.length,reading:true});
      items.push(...take);readingCount+=take.length;
      if(readingCount>=readingItems)break reading;
    }
  }
  // 2. Tema del día: todas las palabras pendientes ordenadas por el plan y, dentro de cada tema, por el curso.
  const seen=new Set(learned),pool=[];let order=0;
  for(const unit of ordered){
    if(READING_UNITS.has(unit.id))continue;
    for(const lesson of unit.lessons||[]){
      if(done.has(lesson.id))continue;
      for(const item of taughtItems(lesson)){
        if(seen.has(item.target))continue;
        seen.add(item.target);
        const theme=themeFor(unit.id,item.meaning);
        pool.push({item,unitId:unit.id,lesson,theme,rank:themeRank(theme),order:order++});
      }
    }
  }
  pool.sort((a,b)=>a.rank-b.rank||a.order-b.order);
  const taken=pool.slice(0,target),theme=taken[0]?.theme||null;
  // Agrupa por lección en el orden en que aparecen, para hacer solo sus ejercicios.
  const byLesson=new Map();
  for(const entry of taken){
    if(!byLesson.has(entry.lesson.id))byLesson.set(entry.lesson.id,{entry,targets:[]});
    byLesson.get(entry.lesson.id).targets.push(entry.item.target);
  }
  for(const{entry,targets}of byLesson.values()){
    const all=taughtItems(entry.lesson),pending=all.filter(item=>!learned.has(item.target));
    chunks.push({unitId:entry.unitId,lessonId:entry.lesson.id,targets,startsLesson:pending.length===all.length,endsLesson:pending.every(item=>targets.includes(item.target)),theme:entry.theme});
  }
  items.push(...taken.map(entry=>entry.item));
  return {mode:'items',chunks,items,theme,goal:theme?themeGoal(theme):'Aprende a leer',reading:{lessons:readingConcepts,items:readingCount}};
}
