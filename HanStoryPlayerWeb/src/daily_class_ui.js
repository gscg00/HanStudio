// Interfaz de la Clase del día. Se instala sobre JapaneseCourseApp (el motor
// de todos los cursos guiados) envolviendo unos pocos métodos, para no tocar
// el flujo de lecciones existente.
import{JapaneseCourseApp,lessonActivitiesForPresentation}from'./japanese_course_app.js';
import{completeGuidedLesson,completeGuidedReview,reviewSchedule,scoreActivities,touchStudyDate,GUIDED_PASSING_SCORE}from'./guided_course_logic.js';
import{xpService}from'./xp_service.js';
import{pickVoice}from'./voices.js';
import{blockAnimationHTML,syllablesForCard}from'./hangul_blocks.js';
import{kanaAnimationHTML}from'./kana_anim.js';
import{illustrationFor,hasIllustration,sceneFor,sceneSvg}from'./data/illustrations.js';
import{recognizeGuidedSpeech,speechRecognitionSupport}from'./guided_speech_recognition.js';
import{evaluateGuidedAnswer}from'./guided_course_answers.js';
import{DAILY_PHASES,advanceLearnIndex,estimatedMinutes,EXAM_PASS,buildClassClose,buildClassPractice,buildCloseSet,buildExamSet,buildComicAnalysis,buildLearnSet,buildOutputCards,buildReadingChecks,buildRecapRules,buildTextChecks,buildWordChecks,buildReviewSet,buildSentence,classReviewItems,recordReview,roleplayScript,typedRecall,completePhase,createDailyClass,currentClass,dailyStateId,dailyStatus,markExtraStudy,normalizeDailyState,previousClass,shuffle}from'./daily_class.js';
import{A1_BOOKS,BOOK_PATH,MIN_SENTENCES,bookLessons,dailyWords,deepLines,isSentence,longReadingLines,nextStory,outputPrompts,recycledLines,shortLines,studyDose,withDailySentences}from'./study_plan.js';
import{FIX_MINUTES,applyDeck,createDeck,currentCard,deckFinished,deckResult,deckTimedOut,gradeCard,isLeech,knownGlosses,tickDeck}from'./sentence_cards.js';
import{WORD_PACKS}from'./data/word_packs.js';
import{languageTheme}from'./language_theme.js';
import{allClassSpecs,basicWords,placementSample,registerComics,sentenceReserve,unplacedScenes}from'./class_plan.js';
import{dateKey,placementLevel}from'./daily_class.js';
import{CLASS_MODULES,LATIN_SCRIPT,READING_UNITS,STORY_UNITS,nextSoundLesson,planNextLesson,planProgress}from'./class_plan.js';
import{ui,withIcon}from'./ui_icons.js';

// En una conversación, «bonjour» de la lista de palabras se dice «Bonjour».
const spoken=(line,text=line.target)=>line.speaker?String(text||'').replace(/^\p{Ll}/u,char=>char.toLocaleUpperCase()):text;
const esc=value=>String(value??'').replace(/[&<>'"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const reducedMotion=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const weekday=now=>now.toLocaleDateString('es',{weekday:'long',day:'numeric',month:'long'});
const proto=JapaneseCourseApp.prototype;
const original={renderMap:proto.renderMap,renderRoute:proto.renderRoute,speakTts:proto.speakTts,shell:proto.shell,renderActivity:proto.renderActivity,renderTeachingActivity:proto.renderTeachingActivity,continue:proto.continue,handleClick:proto.handleClick,mountToday:proto.mountToday,stop:proto.stop};

const dailyEnabled=app=>Boolean(app.definition?.dailyClass);
// Las clases anteriores al plan por objetivos no se conservan: eran listas de palabras.
const PLAN_VERSION=2;
const partsOf=entry=>entry.kind==='reading'?entry.lessons:[...entry.lessons,{items:true}];
const icon=path=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
const NAV_ICONS={
  home:icon('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>'),
  today:icon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  videos:icon('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/>'),
  notebook:icon('<path d="M5 4a2 2 0 0 1 2-2h12v18H7a2 2 0 0 0-2 2z"/><path d="M5 20V4M10 7h5"/>'),
  typing:icon('<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>'),
  profile:icon('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
};

// Cada personaje con su propia voz sintetizada, como en una grabación de Assimil.
const MAIN_CHARACTERS=new Set(['아나','민호','Ana','Ben','Léa','Jonas','Marco','João','Миша','小明','健太','آنا','عمر']);
const voiceFor=(speaker,gender,lang)=>pickVoice(lang,{gender,seedName:speaker&&!MAIN_CHARACTERS.has(speaker)?speaker:''});

Object.assign(proto,{
  async loadDaily(){
    if(this.daily)return this.daily;
    const saved=await this.get('metadata',dailyStateId(this.definition.slug)).catch(()=>null);
    const daily=normalizeDailyState(saved,this.definition.slug);
    this.daily={...daily,classes:daily.classes.filter(entry=>entry.plan===PLAN_VERSION)};
    this.daily.classes.forEach(entry=>this.registerBookAudio(entry));
    return this.daily;
  },
  // Las grabaciones de los libros se oyen igual que las del curso.
  registerBookAudio(entry){for(const item of[...(entry.items||[]),...(entry.book?.lines||[]),...(entry.deep||[]),...(entry.words||[])])if(item.file)this.audioManifest[item.audio]=item.file;},
  reviewLimit(){return studyDose(this.language).reviews;},
  // El repaso guarda una copia de cada ejercicio fallado; si el curso lo corrigió después
  // (o la nube devolvió una copia vieja), se usa siempre la versión actual del curso.
  // Lo que se falló en «Leer y pronunciar» (letras, sílabas, sonidos) se repasa allí,
  // en su propio repaso de sonidos; la clase del día solo repasa lo que se usa al hablar.
  classSrsItems(limit){
    const fromSounds=item=>READING_UNITS.has(this.findLesson(item.lessonId)?.unit?.id);
    return reviewSchedule(this.progress).due.filter(item=>!fromSounds(item)).slice(0,Math.max(0,Number(limit||0)));
  },
  currentActivity(item){
    const lesson=this.findLesson(item.lessonId)?.lesson;
    return lesson?(lesson.activities||[]).find(activity=>activity.id===item.activityId)||null:null;
  },
  // Las escenas de cómic y manga del idioma: se cargan una vez, antes de planear nada.
  async loadComics(){
    if(this.comicsLoaded===this.language)return;
    const module=await import(`./data/comics/${this.definition.directory}.js`).catch(()=>({COMIC_SCENES:[]}));
    registerComics(this.language,module.COMIC_SCENES);this.comicsLoaded=this.language;
  },
  placedComicRanges(){
    const units=new Map(this.orderedUnits().map(unit=>[unit.id,unit]));
    return allClassSpecs(units,{language:this.language}).filter(spec=>spec.comicKind==='book').map(({code,from,to})=>({code,from,to}));
  },
  // «Frases reales»: unas frases de manga analizadas al día, después de la clase.
  nextRealPhrases(){
    // Primero conversación de todos los días y lo más fácil; los cómics de divulgación
    // (ciencia, vocabulario, inglés) y el hanja, después.
    const LEVEL={A1:0,A2:1,B1:2,'B1+':3,B2:4},TEACHING=/과학|어휘|영어/,order=scene=>(LEVEL[scene.level]??1)*10+(scene.kind==='hanja'?8:TEACHING.test(scene.source)?5:0);
    const units=new Map(this.orderedUnits().map(unit=>[unit.id,unit])),scenes=unplacedScenes(units,this.language).filter(scene=>scene.kind).map((scene,index)=>({scene,index})).sort((a,b)=>order(a.scene)-order(b.scene)||a.index-b.index).map(({scene})=>scene),seen=this.daily.classes.reduce((sum,entry)=>sum+(entry.real?.lines.length||0),0);
    // Se reparten para acabarlas antes que el plan: entre 6 y 12 al día.
    const pending=scenes.reduce((sum,scene)=>sum+scene.lines.length,0)-seen,days=Math.max(1,allClassSpecs(units,{language:this.language}).length-this.daily.classes.length),limit=Math.min(12,Math.max(6,Math.ceil(pending/days)));
    let skip=seen;
    for(const scene of scenes){
      if(skip>=scene.lines.length){skip-=scene.lines.length;continue;}
      const lines=scene.lines.slice(skip,skip+limit).map(([target,meaning])=>({target,meaning,audio:target,slowAudio:target,reading:'',file:'',activityId:`${scene.id}-${target}`,lessonId:''}));
      return{title:scene.kind==='hanja'?scene.title:scene.source,lines};
    }
    return null;
  },
  async nextBookLesson(){
    const used=this.daily.classes.filter(entry=>entry.book?.code).length;let skip=used;
    for(const code of BOOK_PATH[this.language]||[]){
      // Lo que ya se analiza en las clases de «Lengua real» no vuelve como lectura.
      const placed=this.placedComicRanges(),lessons=this.bookCache?.[code]||bookLessons(await this.fetch(`library/books/${code}/hanstory_manifest.json`).catch(()=>null),code).filter(lesson=>!placed.some(range=>range.code===code&&lesson.number>=range.from&&lesson.number<=range.to));
      (this.bookCache??={})[code]=lessons;
      if(skip<lessons.length)return lessons[skip];
      skip-=lessons.length;
    }
    return null;
  },
  // Lo que completa la clase hasta la dosis del idioma. La prueba de nivel va sola.
  async studyBlocks(stage,level){
    if(stage==='exam')return{};
    // En A1 solo entran los libros escritos para A1 (A1_BOOKS); los demás tienen frases
    // de B1 desde el primer día. Sin libro, la lectura repite frases de clases anteriores.
    const number=this.daily.classes.length,dose=studyDose(this.language),next=await this.nextBookLesson(),lesson=level!=='A1'||A1_BOOKS.has(next?.code)?next:null,lines=lesson?.lines||recycledLines(this.daily,{seed:number});
    const book=lines.length?{code:lesson?.code||'',title:lesson?`${lesson.title} · ${lesson.number}`:'Escucha otra vez',lines}:null;
    const words=dailyWords(this.daily,{bookWords:lesson?.words||[],basics:basicWords(this.units,this.language),pack:WORD_PACKS[this.language]||[],limit:dose.words});
    return{book,words,real:level==='A1'?null:this.nextRealPhrases(),deep:deepLines(this.daily),longread:nextStory(this.daily,this.language,level),output:outputPrompts(level,number)};
  },
  async saveDaily(){await this.put('metadata',this.daily).catch(()=>{});},

  orderedUnits(){return(this.course?.units||[]).map(unit=>this.units.get(unit.id)).filter(Boolean);},

  // Vocabulario ya visto (o de la unidad actual) para generar distractores creíbles.
  // Distractores: solo lo que ya conoces (clases anteriores, lecciones superadas
  // y, fuera del repaso, lo de hoy). Una opción nunca vista es una pista falsa.
  itemPool(entry,{includeToday=true}={}){
    const known=new Map(),add=item=>{if(!known.has(item.target))known.set(item.target,item);};
    // Primero lo de hoy y después de lo más reciente a lo más antiguo: las opciones falsas
    // salen de lo cercano, que es lo que de verdad se confunde.
    if(includeToday)entry.items.forEach(add);
    [...this.daily.classes].reverse().filter(item=>item!==entry).forEach(item=>(item.items||[]).forEach(add));
    if(!includeToday)entry.items.forEach(item=>known.delete(item.target));
    return[...known.values()];
  },

  // Las historias son el material de escucha: se cargan al preparar una clase nueva.
  async loadClassStories(){
    if(this.classStories)return this.classStories;
    const files=await Promise.all(STORY_UNITS.map(id=>this.fetch(`library/courses/${this.definition.directory}/stories/${id}.json`).catch(()=>null)));
    return this.classStories=Object.fromEntries(STORY_UNITS.map((id,index)=>[id,files[index]?.stories||[]]));
  },

  // Las notas de cómic pesan cientos de KB: se descargan una vez por sesión.
  async comicNotesData(){
    if(this.comicNotesCache===undefined)this.comicNotesCache=await this.fetch(`library/comic_notes/${this.definition.directory}.json`).catch(()=>null);
    return this.comicNotesCache;
  },
  // Dos toques seguidos en «Hacer la siguiente clase» no deben crear dos clases.
  ensureTodayClass(force=false){
    this.ensuringClass??=this.buildTodayClass(force).finally(()=>{this.ensuringClass=null;});
    return this.ensuringClass;
  },
  async buildTodayClass(force=false){
    await this.loadDaily();
    await this.loadComics();
    const status=dailyStatus(this.daily);
    if(status==='in-progress'||(status==='done-today'&&!force))return currentClass(this.daily);
    const stories=await this.loadClassStories(),plan=planNextLesson(this.orderedUnits(),{language:this.language,completedLessons:this.progress.completedLessons,state:this.daily,stories});
    if(!plan)return currentClass(this.daily);
    if(plan.mode==='reading')this.daily=createDailyClass(this.daily,{lessons:plan.lessons,items:[],meta:{plan:PLAN_VERSION,kind:'reading',title:'Aprende a leer'}});
    else{
      const{id:classId,title,goal,module,level,lines,story,replies,rule,task,production,stage,rules,questions,drills,write,comic}=plan.class,blocks=await this.studyBlocks(stage,level);
      // Cada clase enseña al menos 5 frases: las suyas y, si faltan, las del texto del día.
      // En A1 la reserva de frases sencillas es corta: se reparte a 5 por clase.
      const a1=level==='A1',reserve=a1?[...sentenceReserve(this.units),...shortLines(this.bookCache?.[BOOK_PATH[this.language]?.[0]])]:longReadingLines(this.language);
      const items=stage?plan.class.items:withDailySentences(this.daily,plan.class.items,{sources:[lines,blocks.book?.code?blocks.book.lines:[],blocks.longread?.lines||[],reserve],target:a1?MIN_SENTENCES:studyDose(this.language).sentences});
      this.daily=createDailyClass(this.daily,{lessons:plan.lessons,items,meta:{plan:PLAN_VERSION,kind:'class',...blocks,classId,title,goal,module,level,lines,story,replies,rule,task,production,stage,rules,questions,drills,write,comic}});
    }
    this.registerBookAudio(currentClass(this.daily));
    await this.saveDaily();
    return currentClass(this.daily);
  },

  // ── Pantalla principal: el mapa del día ───────────────────────────────
  async renderToday(){
    this.dailyMode=false;this.dailyStep=null;
    await this.loadDaily();
    if(this.soundsGate())return this.renderSoundsGate();
    const entry=await this.ensureTodayClass(),status=dailyStatus(this.daily),now=new Date();
    // 'ready' aquí significa que ya no queda ninguna clase por crear.
    if(!entry||status==='ready')return this.renderCourseDone();
    const done=status==='done-today',reading=entry.kind==='reading',next=DAILY_PHASES[entry.phaseIndex],title=entry.title,review=classReviewItems(this.daily,{limit:this.reviewLimit()}).filter(item=>!entry.items.some(today=>today.target===item.target));
    // Resumen para la pantalla de inicio, que no carga el curso.
    const progress=planProgress(this.orderedUnits(),{language:this.language,completedLessons:this.progress.completedLessons,state:this.daily});
    if(this.daily.totalItems!==progress.total||this.daily.learnedItems!==progress.done||this.daily.language!==this.language){this.daily.language=this.language;this.daily.totalLessons=this.allLessons().length;this.daily.totalItems=progress.total;this.daily.learnedItems=progress.done;this.saveDaily();}
    const module=CLASS_MODULES.find(item=>item.id===entry.module),dialogue=entry.lines?.some(line=>line.speaker),eyebrow=reading?`${this.definition.name} · Lectura`:`${this.definition.name} · ${entry.level||progress.level} · Clase ${entry.number}${module?` · ${module.title}`:''}`,goal=reading?'Antes de hablar, aprendes a leer: así podrás leer todo lo que veas en las clases.':`Al terminar podrás ${entry.goal}`;
    const details={review:entry.phasesDone.includes('review')?'Hecho':review.length?`${review.length} palabras y frases de clases anteriores`:entry.number>1?'Hoy no tienes nada pendiente':'Primera clase: todavía no hay nada que repasar',listen:entry.story?`Escucha la historia «${entry.story}»`:dialogue?'Escucha una conversación con lo de hoy':'Escucha, lee y repite lo de hoy',learn:`${entry.items.length} palabras y frases${entry.rule?', y cómo funcionan':''}`,practice:'Reconoce, recuerda y arma frases',close:'Responde y dilo con tus palabras'};
    if(entry.stage==='exam')details.practice=`${entry.items.length} preguntas sin ayuda · aprobar con ${EXAM_PASS}%`;
    if(entry.stage==='recap')details.learn='Vuelve a ver las reglas de la semana';
    if(entry.comic)details.learn=`Analiza las ${entry.items.length} frases de la escena: qué dicen y por qué así`;
    if(entry.real)details.real=`${entry.real.lines.length} frases de «${entry.real.title}» explicadas`;
    if(entry.longread)details.story=`«${entry.longread.title}» · ${entry.longread.lines.length} frases y preguntas`;
    if(entry.deep?.length)details.deep=`${entry.deep.length} frases de los últimos días`;
    if(entry.book)details.reading=`${entry.book.lines.length} frases de «${entry.book.title}»`;
    if(entry.words?.length)details.words=`${entry.words.length} palabras nuevas`;
    if(entry.output)details.output='Un texto corto y unos minutos hablando';
    const fixing=this.fixItems(entry).length;if(fixing)details.fix=`${fixing} frases de hoy, de memoria, hasta que salgan`;
    if(entry.write)details.close='Responde y escribe un texto corto';
    if(entry.drills?.length)details.practice='Comprueba el texto y aplica la regla';
    const shown=this.classSteps(entry),minutes=estimatedMinutes(entry,review.length);
    // El anillo del inicio cuenta los pasos reales de esta clase, no cinco fijos.
    if(entry.totalSteps!==shown.length){entry.totalSteps=shown.length;this.saveDaily();}
    const node=(phase,index)=>{const state=entry.phasesDone.includes(phase.id)?'done':phase===next&&!done?'current':'locked';return`<li class="dc-step ${state}" style="--i:${index}"><span class="dc-step-dot" aria-hidden="true">${state==='done'?ui('check',{size:16}):index+1}</span><div><strong>${esc(phase.title)}</strong><span>${esc(details[phase.id])}</span></div></li>`;};
    // Dos partes: la clase (lo nuevo) y lo que la afianza (lectura, vocabulario, producción).
    const CLASS_PART=new Set(['review','listen','learn','practice','close']),first=shown.filter(phase=>CLASS_PART.has(phase.id)),second=shown.filter(phase=>!CLASS_PART.has(phase.id));
    const nodes=second.length?`<section class="dc-plan-group"><h2>La clase</h2><ol class="dc-steps">${first.map((phase,index)=>node(phase,index)).join('')}</ol></section><section class="dc-plan-group"><h2>Para afianzar</h2><ol class="dc-steps">${second.map((phase,index)=>node(phase,first.length+index)).join('')}</ol></section>`:`<ol class="dc-steps">${first.map((phase,index)=>node(phase,index)).join('')}</ol>`;
    const chips=(items,cls='')=>items.map((item,index)=>`<span class="dc-chip ${cls}" style="--i:${index}" lang="${esc(this.definition.htmlLang)}" dir="auto">${hasIllustration(item.meaning)?`<i aria-hidden="true">${illustrationFor(item.meaning)}</i>`:''}${esc(item.target)}<em>${esc(item.meaning)}</em></span>`).join('');
    const sound=nextSoundLesson(this.orderedUnits(),{language:this.language,completedLessons:this.progress.completedLessons});
    const started=entry.phaseIndex>0||entry.learnIndex>0||Boolean(entry.resume||entry.reviewDeck||entry.fixDeck);
    const action=done?'':`<div class="dc-dock"><button class="primary dc-cta" data-dc-action="start-phase" data-dc-phase="${esc(next?.id)}">${reading?`${started?'Seguir':'Empezar'} la lectura`:started?`Seguir: ${esc(next?.title||'')}`:'Empezar la clase'} ${ui('arrow')}</button><small>Puedes parar cuando quieras: se guarda dónde ibas</small></div>`;
    const doneBlock=done?`<section class="dc-done"><div class="dc-done-burst" aria-hidden="true">${'<i></i>'.repeat(12)}</div><h2>${reading?'Lectura completada':entry.retake?'Prueba no superada':`Clase ${entry.number} completada`}</h2><p>${entry.retake?'Repasa lo que fallaste; mañana vuelves a intentar la prueba.':`${entry.goal?`Ya puedes ${esc(entry.goal)} `:''}Por hoy es suficiente. Mañana hay otra clase.`}</p><details class="dc-extra"><summary>¿Quieres seguir un poco más?</summary>${entry.items.length?`<button data-dc-action="recap">${withIcon('video','Video de repaso de hoy')}</button><button data-dg-action="start">${withIcon('game','Minijuego: imagen, sonido y palabra')}</button><button data-dc-action="replay-listen">${withIcon('sound','Volver a escuchar lo de hoy')}</button>`:''}<button data-dc-action="free-practice">${withIcon('pencil','Práctica libre con todo lo visto')}</button>${sound?`<button data-jp-route="sounds">${withIcon('music','Leer y pronunciar')}</button>`:''}<button class="dc-advance" data-dc-action="advance">Hacer la siguiente clase ahora</button></details></section>`:'';
    this.shell(`<section class="dc-today ${done?'is-done':''}">${this.sectionSwitch('today')}
      <div class="dc-title dc-hero"><span class="dc-glyph" aria-hidden="true">${esc(languageTheme(this.language).glyph)}</span><span class="dc-eyebrow">${esc(eyebrow.toUpperCase())}</span><h1>${esc(title)}</h1>${done?'':`<p class="dc-goal">${esc(goal)}</p>`}<div class="dc-course-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress.percent}" aria-label="Avance del idioma"><span><i style="width:${progress.percent}%"></i></span><small>Nivel ${esc(progress.level)} · ${progress.done} de ${progress.total} clases</small></div></div>
      ${reading?`<section class="dc-card dc-reading-note"><h2>Hoy: ${entry.lessons.length} lecci${entry.lessons.length===1?'ón':'ones'} de lectura</h2><p>Las primeras clases son solo letras y sonidos. En cuanto puedas leer empiezan las conversaciones.</p></section>`:done?'':`<div class="dc-plan">${nodes}</div>`}
      ${action}${doneBlock}
      ${entry.items.length&&!done&&entry.stage!=='exam'?`<details class="dc-card dc-preview"><summary>Ver lo que aprenderás hoy</summary><div class="dc-chips">${chips(entry.items)}</div></details>`:''}
    </section>`,'Hoy');
  },

  // Alfabetos no latinos: hasta saber leer, la clase del día espera a «Leer y pronunciar».
  // Un día de lectura a medias del plan anterior se descarta: esas lecciones ya cuentan allí.
  async renderSoundsGate(){
    const current=currentClass(this.daily);
    if(current?.kind==='reading'&&!current.completedDate){this.daily={...this.daily,classes:this.daily.classes.slice(0,-1)};await this.saveDaily();}
    const entries=this.soundEntries(),required=entries.filter(item=>!item.practice),done=required.filter(item=>item.done).length,next=required.find(item=>!item.done);
    this.shell(`<section class="dc-today">${this.sectionSwitch('today')}<div class="dc-title dc-hero"><span class="dc-glyph" aria-hidden="true">${esc(languageTheme(this.language).glyph)}</span><span class="dc-eyebrow">${esc(this.definition.name.toUpperCase())} · CLASE DEL DÍA</span><h1>Primero, a leer</h1><p class="dc-goal">Las clases están escritas en ${esc(this.definition.name.toLowerCase())}. Empiezan en cuanto termines «Leer y pronunciar»: llevas ${done} de ${required.length} lecciones.</p></div><div class="dc-dock"><button class="primary dc-cta" data-sd-lesson="${esc(next?.lesson.id||'')}">Seguir con Leer y pronunciar ${ui('arrow',{size:18})}</button><small>Unas ${Math.max(1,Math.ceil((required.length-done)/3))} sesiones más, de 3 lecciones cada una</small></div></section>`,'Hoy');
  },

  // Terminado el plan, lo aprendido se mantiene con el repaso de cada día.
  renderCourseDone(){
    const due=classReviewItems(this.daily,{limit:this.reviewLimit()}).length;
    this.shell(`<section class="dc-today">${this.sectionSwitch('today')}<div class="dc-empty"><b>${ui('check',{size:30})}</b><h1>Terminaste el plan de ${esc(this.definition.name.toLowerCase())}</h1><p>${due?`Hoy tienes ${due} palabras y frases por repasar. Con esto no se te olvida lo aprendido.`:'Hoy no tienes nada por repasar. Vuelve mañana.'}</p>${due?'<button class="primary" data-dc-action="keep-review">Repasar ahora</button>':''}<button class="dc-link" data-jp-route="notebook">Abrir el cuaderno</button></div></section>`,'Hoy');
  },
  // Las palabras que ya recuerdas bien se escriben o se arman: reconocerlas ya no cuesta.
  harderReview(seed){
    const typing=LATIN_SCRIPT.has(this.language)?this.definition.name.toLowerCase():'';
    return item=>item.box<2?null:typing&&[...item.target].length<=45?typedRecall(item,seed,typing):buildSentence(item,seed,this.language);
  },
  // Prueba de nivel: no cambia el plan, solo mide dónde estás de verdad.
  async startPlacement(){
    await this.loadDaily();
    const units=new Map(this.orderedUnits().map(unit=>[unit.id,unit])),sample=placementSample(units,this.language),pool=sample.flatMap(part=>part.items),seed=`placement-${Date.now()}`,typing=LATIN_SCRIPT.has(this.language)?this.definition.name.toLowerCase():'';
    const activities=sample.flatMap(part=>buildExamSet(part.items,pool,{seed:`${seed}-${part.level}`,language:this.language,typing}).map(activity=>({...activity,placementLevel:part.level})));
    this.beginActivities(activities,{kind:'placement',phase:{id:'placement',title:'Prueba de nivel'}},'Prueba de nivel');
  },
  renderPlacementResult(scores,level){
    const rows=scores.map(({level:name,correct,total,percentage})=>`<li><b>${esc(name)}</b><span>${correct} de ${total}</span><em>${percentage}%</em></li>`).join('');
    this.shell(`<section class="dc-checkpoint complete"><span class="dc-check" aria-hidden="true">◎</span><span class="dc-eyebrow">PRUEBA DE NIVEL</span><h1>${level?`Tu nivel: ${esc(level)}`:'Aún por debajo de A1'}</h1><p>Cuenta un nivel como superado con ${EXAM_PASS}% o más, sin saltarse ninguno. Es una estimación con pocas preguntas: repítela cada mes para ver tu avance.</p><ul class="dc-placement">${rows}</ul><button class="primary" data-jp-route="profile">Volver al perfil</button></section>`,'Perfil');
  },
  startKeepReview(){
    const items=classReviewItems(this.daily,{limit:this.reviewLimit()}),seed=`keep-${Date.now()}`,pool=this.daily.classes.flatMap(entry=>entry.items);
    if(!items.length)return this.renderToday();
    this.beginActivities(buildReviewSet(items,[],pool,{seed,limit:this.reviewLimit(),harder:this.harderReview(seed)}),{kind:'keep',phase:{id:'keep',title:'Repaso'}},'Repaso');
  },

  // El mapa se dibuja con el motor original y se inserta dentro de Hoy.
  captureMap(){
    let html='';
    this.shell=content=>{html=content;};
    try{original.renderMap.call(this);}finally{delete this.shell;}
    return html;
  },

  // Los pasos que esta clase tiene de verdad: sin repaso el primer día, sin nada en lectura.
  classSteps(entry){
    if(entry.kind==='reading')return[];
    const review=entry.phasesDone.includes('review')||classReviewItems(this.daily,{limit:this.reviewLimit()}).some(item=>!entry.items.some(today=>today.target===item.target));
    if(entry.stage==='exam')return DAILY_PHASES.filter(phase=>phase.id==='practice');
    return DAILY_PHASES.filter(phase=>(phase.id!=='review'||review)&&(phase.id!=='listen'||entry.items.length)&&(entry.stage!=='recap'||phase.id!=='learn'||entry.rules?.length)&&(phase.id!=='reading'||entry.book)&&(phase.id!=='words'||entry.words?.length)&&(phase.id!=='output'||entry.output)&&(phase.id!=='deep'||entry.deep?.length)&&(phase.id!=='story'||entry.longread)&&(phase.id!=='real'||entry.real)&&(phase.id!=='fix'||this.fixItems(entry).length));
  },

  async startPhase(phaseId){
    const entry=await this.ensureTodayClass(),phase=DAILY_PHASES.find(item=>item.id===phaseId)||DAILY_PHASES[entry.phaseIndex];
    if(!phase)return this.renderToday();
    const seed=`${entry.number}-${phase.id}`,pool=this.itemPool(entry),typingName=LATIN_SCRIPT.has(this.language)?this.definition.name.toLowerCase():'';
    if(entry.stage==='exam'){
      if(phase.id!=='practice')return this.finishPhase(phase,null,{skip:true});
      return this.runSet(phase,buildExamSet(entry.items,this.itemPool(entry,{includeToday:false}),{seed,language:this.language,typing:typingName}));
    }
    if(entry.comic&&phase.id==='learn'){
      const notes=await this.comicNotesData();
      return this.runSet(phase,buildComicAnalysis(entry.items,notes,{seed}));
    }
    if(entry.stage==='recap'&&phase.id==='learn'){
      const cards=buildRecapRules(entry.rules,seed);
      return cards.length?this.runSet(phase,cards):this.finishPhase(phase,null,{skip:true});
    }
    if(phase.id==='reading'){
      if(!entry.book)return this.finishPhase(phase,null,{skip:true});
      return this.renderListen(entry.book.lines,0,{phase:'reading'});
    }
    if(phase.id==='real'){
      if(!entry.real)return this.finishPhase(phase,null,{skip:true});
      const notes=await this.comicNotesData();
      return this.runSet(phase,[...buildComicAnalysis(entry.real.lines,notes,{seed}),...buildReadingChecks(entry.real.lines,{seed,dictate:0}).slice(0,3)]);
    }
    if(phase.id==='story'){
      if(!entry.longread)return this.finishPhase(phase,null,{skip:true});
      return this.renderListen(entry.longread.lines,0,{phase:'story'});
    }
    if(phase.id==='deep'){
      if(!entry.deep?.length)return this.finishPhase(phase,null,{skip:true});
      return this.renderListen(entry.deep,0,{phase:'deep'});
    }
    if(phase.id==='words'){
      if(!entry.words?.length)return this.finishPhase(phase,null,{skip:true});
      // Clases creadas antes de las palabras básicas: si solo traían la lista avanzada, se cambian.
      if(entry.words.every(item=>/^pack-/.test(item.activityId||''))){
        const others={classes:this.daily.classes.filter(other=>other!==entry)},words=dailyWords(others,{basics:basicWords(this.units,this.language),limit:entry.words.length});
        if(words.length===entry.words.length&&words.some(item=>!/^pack-/.test(item.activityId||''))){entry.words=words;await this.saveDaily();}
      }
      return this.runSet(phase,[...buildLearnSet(entry.words,{teach:item=>this.teachActivity(item),seed}),...buildWordChecks(entry.words,[...pool,...entry.words],{seed})]);
    }
    if(phase.id==='output'){
      if(!entry.output)return this.finishPhase(phase,null,{skip:true});
      return this.runSet(phase,buildOutputCards(entry.output,{seed,language:this.definition.name.toLowerCase()}));
    }
    if(phase.id==='fix'){
      const items=this.fixItems(entry);
      if(!items.length)return this.finishPhase(phase,null,{skip:true});
      return this.startDeck('fixDeck',items,phase,{seed});
    }
    if(phase.id==='review'){
      // Las frases se repasan con tarjetas (decirlas de memoria); las palabras, con ejercicios rápidos.
      const allowance=this.reviewAllowance(),srs=this.classSrsItems(Math.min(allowance.remaining,8)),old=classReviewItems(this.daily,{limit:this.reviewLimit()}).filter(item=>!entry.items.some(today=>today.target===item.target));
      const sentences=old.filter(isSentence),words=old.filter(item=>!isSentence(item));
      const activities=buildReviewSet(words,srs.map(item=>this.currentActivity(item)).filter(Boolean),this.itemPool(entry,{includeToday:false}),{seed,limit:this.reviewLimit(),harder:this.harderReview(seed)});
      if(entry.reviewDeck||sentences.length){this.dailyAfterDeck={activities,srs};return this.startDeck('reviewDeck',sentences,phase,{seed});}
      if(!activities.length)return this.finishPhase(phase,null,{skip:true});
      return this.runSet(phase,activities,{srsItems:srs});
    }
    if(phase.id==='listen'){
      const lines=this.listenLines(entry);
      if(!lines.length)return this.finishPhase(phase,null,{skip:true});
      return this.renderListen(lines,0);
    }
    if(phase.id==='learn'){
      const parts=partsOf(entry),current=parts[entry.learnIndex];
      if(!current)return this.finishPhase(phase,null);
      if(current.items)return this.runSet(phase,buildLearnSet(entry.items,{teach:item=>this.teachActivity(item),rule:entry.rule,seed}));
      return this.runLesson(current);
    }
    if(phase.id==='practice'){
      // Control semanal: 5 frases de la semana sin opciones. Comprueba que los «Bien» de las
      // tarjetas eran de verdad; lo que falle vuelve al repaso de mañana.
      const control=entry.stage==='recap'?shuffle(entry.items.filter(isSentence),`${seed}-control`).map(item=>typingName&&[...item.target].length<=45?typedRecall(item,`${seed}-control`,typingName):buildSentence(item,`${seed}-control`,this.language)).filter(Boolean).slice(0,5).map(activity=>({...activity,prompt:`Control semanal · ${activity.prompt}`})):[];
      const activities=[...control,...buildTextChecks(entry,seed),...buildClassPractice(entry.items,pool,{seed,language:this.language})];
      if(!activities.length)return this.finishPhase(phase,null,{skip:true});
      return this.runSet(phase,activities);
    }
    const typing=LATIN_SCRIPT.has(this.language)?this.definition.name.toLowerCase():'',production=(this.findLesson(entry.production?.lessonId)?.lesson.activities||[]).filter(activity=>activity.type!=='lesson_intro');
    const activities=entry.items.length?buildClassClose(entry,pool,{seed,typing,production}):[];
    if(!activities.length)return this.finishPhase(phase,null,{skip:true});
    return this.runSet(phase,activities);
  },

  listenLines(entry){return entry.lines?.length?entry.lines:entry.items||[];},
  // La tarjeta original del curso, con sus notas y lectura; los números no tienen.
  teachActivity(item){
    const original=this.findLesson(item.lessonId)?.lesson.activities?.find(activity=>activity.id===item.activityId);
    return original?{...original,gradable:false}:{id:`daily-teach-${item.activityId}`,type:'teach_concept',prompt:'Aprende y escucha',target:item.target,options:[],answer:'',explanation:item.meaning,meaning:item.meaning,audio:item.audio,slow_audio:item.slowAudio,tags:['daily'],xp:2,gradable:false};
  },

  beginActivities(activities,step,title){
    this.dailyMode=true;this.dailyStep=step;this.reviewMode=false;
    this.lesson={id:`daily-${step.phase.id}-${Date.now()}`,title,activities};
    this.unit=step.unit||{id:'daily',lessons:[this.lesson]};
    const resume=step.kind==='set'?currentClass(this.daily)?.resume:null,resumed=resume?.phase===step.phase.id&&activities[resume.index]?.id===resume.id;
    this.activityIndex=resumed?resume.index:0;this.answers=resumed?resume.answers:{};this.blockSelections={};this.speechState=null;this.feedback=null;
    this.renderActivity();
  },
  runSet(phase,activities,{srsItems=[]}={}){this.beginActivities(activities,{kind:'set',phase,srsItems},phase.title);},
  runSoundLesson(){
    const ref=nextSoundLesson(this.orderedUnits(),{language:this.language,completedLessons:this.progress.completedLessons});
    if(ref)this.runLesson(ref,{extra:true});
  },
  runLesson(ref,{extra=false,origin=''}={}){
    const found=this.findLesson(ref.lessonId);
    if(!found)return this.renderToday();
    const phase=DAILY_PHASES.find(item=>item.id==='learn');
    this.dailyMode=true;this.dailyStep={kind:'lesson',phase,ref,unit:found.unit,extra,origin};this.reviewMode=false;
    this.lesson={...found.lesson,activities:lessonActivitiesForPresentation(this.course,found.unit,found.lesson)};
    this.unit=found.unit;this.activityIndex=0;this.answers={};this.blockSelections={};this.speechState=null;this.feedback=null;
    this.renderActivity();
  },

  async finishDailyActivities(){
    const step=this.dailyStep,result=scoreActivities(this.lesson.activities,this.answers,this.language);
    this.dailyMode=false;
    // Cada palabra guarda cómo te fue: de eso depende cuándo vuelve.
    const targetOf=id=>this.lesson.activities.find(activity=>activity.id===id)?.itemTarget,failed=(result.errors||[]).map(error=>targetOf(error.activityId)).filter(Boolean);
    if(step.kind==='keep'){this.daily=recordReview(this.daily,{reviewed:this.lesson.activities.map(activity=>activity.itemTarget).filter(Boolean),failed});await this.saveDaily();return this.renderToday();}
    if(step.kind==='placement'){
      const wrong=new Set((result.errors||[]).map(error=>error.activityId)),levels=[...new Set(this.lesson.activities.map(activity=>activity.placementLevel))];
      const scores=levels.map(level=>{const items=this.lesson.activities.filter(activity=>activity.placementLevel===level),correct=items.filter(activity=>!wrong.has(activity.id)).length;return{level,correct,total:items.length,percentage:Math.round(correct/items.length*100)};});
      const level=placementLevel(scores);
      this.daily={...this.daily,placement:{date:dateKey(),level,scores}};await this.saveDaily();
      return this.renderPlacementResult(scores,level);
    }
    if(step.kind==='ipa'||step.kind==='ipa-review')return this.finishIpa(step,result);
    if(step.kind==='sounds-review'){
      const score=result.percentage;
      return this.shell(`<section class="dc-checkpoint complete"><span class="dc-check" aria-hidden="true">${ui(score>=80?'star':'replay',{size:28})}</span><span class="dc-eyebrow">REPASO DE SONIDOS</span><h1>${score}%</h1><p>${score>=80?'Los sonidos están firmes.':'Algunos sonidos todavía se confunden: lo que fallaste aparece en la explicación de cada pregunta. Repite el repaso mañana.'}</p><button class="primary" data-jp-route="sounds">Volver a Leer y pronunciar</button></section>`,'Hoy');
    }
    if(step.kind==='free'){this.daily=markExtraStudy(this.daily);await this.saveDaily();return this.renderCheckpoint(null,result,{free:true});}
    if(step.kind==='set'){
      delete currentClass(this.daily).resume;
      if(currentClass(this.daily).stage==='exam'&&step.phase.id==='practice'){
        this.daily=recordReview(this.daily,{failed});
        this.daily=completePhase(completePhase(this.daily,'practice',result),DAILY_PHASES.at(-1).id);
        const passed=result.percentage>=EXAM_PASS;
        currentClass(this.daily).retake=!passed;
        await this.saveDaily();
        return this.renderExamResult(result,passed);
      }
      if(step.srsItems?.length){this.progress=completeGuidedReview(this.progress,step.srsItems,result,this.progressConfig());this.reviewedToday+=step.srsItems.length;await this.put('metadata',this.progress);}
      this.daily=recordReview(this.daily,{reviewed:step.phase.id==='review'?this.lesson.activities.map(activity=>activity.itemTarget).filter(Boolean):[],failed});
      return this.finishPhase(step.phase,result);
    }
    // Lección real: se guarda igual que desde el mapa (progreso, repaso espaciado, XP).
    const passing=Number(this.lesson.passingScore??this.course.unlockRules?.minimumScore??GUIDED_PASSING_SCORE),passed=result.percentage>=passing;
    this.progress=completeGuidedLesson(this.progress,this.unit,this.lesson,result,this.progressConfig(this.lesson));
    if(passed){
      const lessonType=this.lesson.isReview?'review':this.lesson.isTest?'test':this.lesson.isUnitFinal?'unitFinal':'normal';
      const reward=await xpService.awardLessonXP({languageId:this.language,courseId:this.course.courseId||`${this.definition.slug}-from-zero`,lessonId:this.lesson.id,score:result.percentage,completedAt:new Date().toISOString(),lessonType,xpReward:this.lesson.xpReward}).catch(()=>null);
      result.awardedXp=reward?.xp||0;
      if(this.unit.lessons.at(-1)?.id===this.lesson.id)this.unlockNextUnit(this.unit);
    }
    await this.put('metadata',this.progress);
    // Lecciones de «Leer y pronunciar»: no pertenecen a la clase del día.
    if(step.origin==='sounds')return passed?this.renderSoundsDone(step.ref,result):this.renderLessonRetry(step.ref,result,{origin:'sounds'});
    if(step.extra)return this.renderCheckpoint(null,result,{free:true});
    if(!passed)return this.renderLessonRetry(step.ref,result);
    const entry=currentClass(this.daily),nextIndex=entry.learnIndex+1,total=partsOf(entry).length;
    this.daily=advanceLearnIndex(this.daily,nextIndex);
    if(nextIndex<total){await this.saveDaily();return this.renderCheckpoint(step.phase,result,{lessonBreak:true,nextIndex,total});}
    return this.finishPhase(step.phase,result);
  },
  renderLessonRetry(ref,result,{origin=''}={}){
    const errors=(result.errors||[]).slice(0,8);
    this.dailyRetryRef=ref;this.dailyRetryOrigin=origin;
    this.shell(`<section class="dc-checkpoint retry"><span class="dc-eyebrow">CASI</span><h1>Repitamos esta lección con calma</h1><p>Hacerla otra vez ahora, con todo fresco, es como se aprende.</p>${errors.length?`<div class="dc-chips">${errors.map(error=>`<span class="dc-chip old" lang="${esc(this.definition.htmlLang)}" dir="auto">${esc(error.activity?.target||error.answer)}</span>`).join('')}</div>`:''}<button class="primary" data-dc-action="retry-lesson">Repetir la lección</button><button class="dc-link" data-dc-action="to-today">Parar aquí por hoy</button></section>`,'Hoy');
  },

  async finishPhase(phase,result,{note='',skip=false}={}){
    this.daily=completePhase(this.daily,phase.id,result);
    // Las fases que esta clase no tiene (p. ej. «Frases reales» en A1) se cierran solas,
    // para que el checkpoint no anuncie un paso que no existe.
    const entry=currentClass(this.daily),steps=entry.kind==='reading'?[]:this.classSteps(entry);
    if(entry.kind==='reading')while(!currentClass(this.daily).completedDate)this.daily=completePhase(this.daily,DAILY_PHASES[currentClass(this.daily).phaseIndex].id,null);
    if(steps.length)while(entry.phaseIndex<DAILY_PHASES.length&&!entry.completedDate&&!steps.some(step=>step.id===DAILY_PHASES[currentClass(this.daily).phaseIndex]?.id)){this.daily=completePhase(this.daily,DAILY_PHASES[currentClass(this.daily).phaseIndex].id,null);if(currentClass(this.daily).completedDate)break;}
    // Cada fase terminada cuenta como día de estudio (racha y calendario del perfil).
    this.progress=touchStudyDate({...this.progress,activityDates:[...(this.progress.activityDates||[])],mistakes:this.progress.mistakes||[]},new Date());
    await this.put('metadata',this.progress).catch(()=>{});
    await this.saveDaily();
    if(currentClass(this.daily).completedDate)return this.renderClassComplete();
    // Una fase sin nada que hacer (p. ej. el repaso de la primera clase) no merece un
    // checkpoint «hecho»: se pasa directamente a la siguiente.
    if(skip)return this.startPhase(DAILY_PHASES[currentClass(this.daily).phaseIndex]?.id);
    return this.renderCheckpoint(phase,result,{note});
  },

  // ── Checkpoint animado ─────────────────────────────────────────────────
  renderCheckpoint(phase,result,{note='',lessonBreak=false,nextIndex=0,total=0,free=false}={}){
    const entry=currentClass(this.daily),next=DAILY_PHASES[entry.phaseIndex],steps=this.classSteps(entry),step=steps.indexOf(next)+1;
    const nextPart=lessonBreak&&partsOf(entry)[nextIndex];
    const title=free?'Práctica terminada':lessonBreak?entry.kind==='reading'?`Lección ${nextIndex} de ${total} lista`:'Sonidos listos':`Ahora: ${next?.title||''}`;
    const nextLabel=free?'':lessonBreak?nextPart?.items?'Seguir con la clase':`Seguir con la lección ${nextIndex+1}`:'Continuar';
    const nextAttr=lessonBreak?'learn':next?.id,missed=result?.errors?.length;
    this.shell(`<section class="dc-checkpoint"><span class="dc-check" aria-hidden="true">${ui('check',{size:28})}</span>${!free&&!lessonBreak&&step?`<span class="dc-eyebrow">PASO ${step} DE ${steps.length}</span>`:''}<h1>${esc(title)}</h1>${!free&&!lessonBreak&&next?`<p>${esc(next.id==='listen'&&!entry.lines?.some(line=>line.speaker)?'Escucha lo de hoy, léelo y repítelo en voz alta.':next.description)}</p>`:''}${missed?`<p class="dc-soft">Lo que no salió volverá en un repaso.</p>`:''}${note?`<p>${esc(note)}</p>`:''}${nextLabel?`<button class="primary" data-dc-action="start-phase" data-dc-phase="${esc(nextAttr)}">${esc(nextLabel)}</button>`:''}<button class="dc-link" data-dc-action="to-today">${free?'Volver':'Seguir más tarde'}</button></section>`,'Hoy');
  },

  renderExamResult(result,passed){
    const entry=currentClass(this.daily);
    this.shell(`<section class="dc-checkpoint complete"><span class="dc-check" aria-hidden="true">${passed?ui('star',{size:28}):ui('replay',{size:28})}</span><span class="dc-eyebrow">${esc(entry.title.toUpperCase())}</span><h1>${result.percentage}%</h1><p>${passed?`Superaste el nivel ${esc(entry.level)}. Lo que fallaste vuelve en tus próximos repasos.`:`Para pasar hace falta ${EXAM_PASS}%. Lo que fallaste vuelve primero en el repaso y mañana repites la prueba.`}</p><button class="primary" data-jp-route="today">Volver a Hoy</button></section>`,'Hoy');
  },

  renderClassComplete(){
    const entry=currentClass(this.daily),reading=entry.kind==='reading';
    this.shell(`<section class="dc-checkpoint complete"><span class="dc-check" aria-hidden="true">${ui('star',{size:28})}</span><span class="dc-eyebrow">${reading?'LECTURA':`CLASE ${entry.number}`} TERMINADA</span><h1>${reading?'¡Listo por hoy!':`Ya puedes ${esc(entry.goal)}`}</h1><p>Mañana empezamos repasando esto.</p><button class="primary" data-dc-action="to-today">Terminar</button>${entry.items.length?`<button class="dc-link" data-dc-action="recap">Ver el video de repaso</button>`:''}</section>`,'Hoy');
  },

  // ── Fase de escucha (Assimil) ──────────────────────────────────────────
  // ── Tarjetas de frases (estilo Anki) ─────────────────────────────────
  fixItems(entry){return entry?.stage||entry?.kind==='reading'?[]:(entry?.items||[]).filter(isSentence).slice(0,12);},
  knownWordMap(){
    const map=new Map();
    for(const entry of this.daily.classes)for(const item of[...(entry.items||[]),...(entry.words||[])]){
      const key=String(item.target).toLowerCase().replace(/^(le|la|les|l'|l’|der|die|das|the|to|un|une|ein|eine) /,'').replace(/[.,;:!?¿¡…«»"]/g,'').trim();
      if(key&&!/\s/.test(key)&&!map.has(key))map.set(key,item);
    }
    return map;
  },
  async startDeck(key,items,phase,{seed}){
    const entry=currentClass(this.daily);
    entry[key]??=createDeck(items,{mode:key==='fixDeck'?'fix':'review',seed,memory:this.daily.memory||{}});
    entry[key]=tickDeck({...entry[key],lastAt:new Date().toISOString()});
    this.dailyMode=false;this.dailyDeck={key,phase};
    await this.saveDaily();
    if(deckFinished(entry[key]))return this.finishDeck();
    return this.renderDeck();
  },
  renderDeck(){
    const entry=currentClass(this.daily),{key}=this.dailyDeck,deck=entry[key],card=currentCard(deck);
    if(!card)return this.finishDeck();
    const fix=deck.mode==='fix',lang=esc(this.definition.htmlLang),total=deck.cards.length,done=deck.cards.filter(item=>item.done).length,leech=isLeech(card);
    const glosses=deck.revealed&&leech?knownGlosses(card.target,this.knownWordMap(),this.language):[];
    const help=fix?'Lee la frase en español y dila en voz alta, entera y sin mirar. Luego compruébala y sé honesto: «Bien» solo si te salió entera.':'¿La recuerdas? Dila en voz alta, entera, antes de mirar.';
    const face=`<div class="dc-shadow dc-card-face">${leech?'<span class="dc-card-leech">Se te resiste</span>':''}<div class="dc-card-es">${esc(card.meaning)}</div>${deck.revealed?`<div class="dc-shadow-ko" lang="${lang}" dir="auto">${esc(card.target)}</div>${card.reading?`<div class="dc-line-reading">${esc(card.reading)}</div>`:''}${glosses.length?`<ul class="dc-card-gloss">${glosses.map(item=>`<li><b lang="${lang}">${esc(item.target)}</b> ${esc(item.meaning)}</li>`).join('')}</ul>`:''}`:'<div class="dc-card-hidden" aria-hidden="true">· · ·</div>'}${fix&&card.streak?'<p class="dc-card-streak">Ya te salió bien una vez: una más y queda fijada.</p>':''}</div>`;
    const actions=deck.revealed?`<div class="dc-listen-actions"><button data-dc-action="card-play">${withIcon('sound','Oír')}</button><button data-dc-action="card-slow">Lento</button></div><div class="dc-card-grades"><button data-dc-action="card-grade" data-dc-grade="again"><strong>Otra vez</strong><small>No me salió</small></button><button data-dc-action="card-grade" data-dc-grade="hard"><strong>Casi</strong><small>Con dudas o un error</small></button><button class="primary" data-dc-action="card-grade" data-dc-grade="good"><strong>Bien</strong><small>Entera, sin mirar</small></button></div>`:`<div class="dc-listen-actions"><button class="primary" data-dc-action="card-show">Ver la frase ${ui('arrow')}</button></div>`;
    this.shell(`<section class="dc-listen dc-cards"><header class="dc-listen-top"><button data-dc-action="to-today" aria-label="Salir">${ui('close')}</button><div><strong>${fix?'Fija las frases':'Repaso de frases'}</strong><span>${fix?`${done} de ${total} fijadas`:`${done} de ${total}`}</span></div></header><p class="dc-listen-help">${help}</p>${face}${actions}</section>`,'Hoy');
  },
  async gradeDeck(grade){
    const entry=currentClass(this.daily),{key}=this.dailyDeck;
    entry[key]=gradeCard(tickDeck(entry[key]),grade);
    await this.saveDaily();
    if(deckFinished(entry[key])||deckTimedOut(entry[key]))return this.finishDeck();
    return this.renderDeck();
  },
  async finishDeck(){
    const entry=currentClass(this.daily),{key,phase}=this.dailyDeck,deck=entry[key],result=deckResult(deck),left=deck.cards.filter(card=>!card.done).length;
    this.daily=applyDeck(this.daily,deck);
    const current=currentClass(this.daily);delete current[key];this.dailyDeck=null;
    await this.saveDaily();
    if(deck.mode==='review'){
      const after=this.dailyAfterDeck;this.dailyAfterDeck=null;
      if(after?.activities?.length)return this.runSet(phase,after.activities,{srsItems:after.srs});
      return this.finishPhase(phase,result);
    }
    const note=left?`Se acabaron los ${FIX_MINUTES} minutos. ${left===1?'La frase que faltó vuelve':`Las ${left} frases que faltaron vuelven`} mañana, las primeras del repaso.`:'Todas las frases de hoy quedaron fijadas. Mañana vuelven en el repaso.';
    return this.finishPhase(phase,result,{note});
  },

  renderListen(lines,step,{phase=null}={}){
    this.stopPlayback?.();
    const same=this.dailyListen?.lines===lines;
    this.dailyListen={lines,step,current:-1,replay:Boolean(this.dailyListen?.replay&&same),phase:phase||(same?this.dailyListen.phase:null)};
    const script=roleplayScript(lines),steps=['Solo escucha','Lee y escucha','Repite en voz alta',...(script?['Tu papel']:[])];
    const lang=esc(this.definition.htmlLang),listenTitle=this.dailyListen.phase==='story'?currentClass(this.daily)?.longread?.title:this.dailyListen.phase==='reading'?currentClass(this.daily)?.book?.title:this.dailyListen.phase==='deep'?'los textos de esta semana':currentClass(this.daily)?.story;
    let body='';
    const stories=lines.some(line=>line.story!==undefined)?this.dailyStories||[]:[];
    const lineItem=(line,index)=>`<li data-dc-line="${index}" style="--i:${index}"><button data-dc-action="play-line" data-dc-line="${index}">${line.speaker?`<span class="dc-line-speaker">${esc(line.speaker)}</span>`:''}<span class="dc-line-ko" lang="${lang}" dir="auto">${esc(spoken(line))}</span>${line.reading?`<span class="dc-line-reading">${esc(line.reading)}</span>`:''}<span class="dc-line-es">${esc(spoken(line,line.meaning))}</span></button>${!line.speaker&&hasIllustration(line.meaning)?`<i class="dc-line-pic" aria-hidden="true">${illustrationFor(line.meaning)}</i>`:''}</li>`;
    const sceneOf=story=>sceneSvg(story.scene)||sceneSvg('generic');
    if(step===0){
      const pictures=stories.length?'':lines.filter(line=>hasIllustration(line.meaning)).slice(0,6).map(line=>`<figure data-dc-line="${lines.indexOf(line)}">${illustrationFor(line.meaning)}</figure>`).join('');
      const scenes=stories.map((story,index)=>`<figure class="dc-story-scene" data-dc-story="${index}">${sceneOf(story)}<figcaption>${esc(story.title)}</figcaption></figure>`).join('');
      body=`<p class="dc-listen-help">${listenTitle?`Hoy escuchas «${esc(listenTitle)}». Habrá palabras nuevas: no te detengas, solo sigue la idea.`:'Todavía no intentes entenderlo todo. Escucha una o dos veces cómo suena.'}</p>${scenes?`<div class="dc-story-scenes">${scenes}</div>`:`<div class="dc-orb" aria-hidden="true"><i></i><i></i><i></i><span>${ui('sound',{size:34})}</span></div><div class="dc-listen-pictures">${pictures}</div>`}<p class="dc-listen-count" aria-live="polite"></p><div class="dc-listen-actions"><button class="primary" data-dc-action="play-all">${withIcon('play','Escuchar todo')}</button><button data-dc-action="listen-step" data-dc-step="1">Siguiente ${ui('arrow')}</button></div>`;
    }else if(step===1){
      const list=stories.length?stories.map((story,storyIndex)=>`<section class="dc-story"><div class="dc-story-head"><i aria-hidden="true">${sceneOf(story)}</i><h3>${esc(story.title)}</h3></div><ol class="dc-lines">${lines.map((line,index)=>line.story===storyIndex?lineItem(line,index):'').join('')}</ol>${story.notes?.length?`<details class="dc-notes"><summary>Notas de la lección</summary><dl>${story.notes.map(note=>`<dt lang="${lang}" dir="auto">${esc(note.ko)}</dt><dd>${esc(note.es)}</dd>`).join('')}</dl></details>`:''}</section>`).join(''):`<ol class="dc-lines">${lines.map(lineItem).join('')}</ol>`;
      body=`<p class="dc-listen-help">Ahora escucha mientras lees. Toca cualquier frase para oírla otra vez.${stories.length?' Abre las notas para entender cada detalle.':''}</p><div class="dc-lines-wrap">${list}</div><div class="dc-listen-actions"><button class="primary" data-dc-action="play-all">${withIcon('play','Escuchar todo leyendo')}</button><button data-dc-action="listen-step" data-dc-step="2">Siguiente ${ui('arrow')}</button></div>`;
    }else if(step===2){
      const index=Math.max(0,Math.min(lines.length-1,this.dailyShadowIndex||0)),line=lines[index],story=stories[line.story];
      const picture=story?`<div class="dc-shadow-scene" aria-hidden="true">${sceneOf(story)}</div>`:hasIllustration(line.meaning)?`<div class="dc-shadow-pic" aria-hidden="true">${illustrationFor(line.meaning)}</div>`:'';
      body=`<p class="dc-listen-help">Escucha la frase y repítela en voz alta mientras corre la barra, imitando el ritmo y la entonación. Al terminar pasa sola a la siguiente.</p><div class="dc-shadow" style="--n:${lines.length}"><div class="dc-shadow-count">${index+1} / ${lines.length}</div>${picture}${line.speaker?`<div class="dc-line-speaker">${esc(line.speaker)}</div>`:''}<div class="dc-shadow-ko" lang="${lang}" dir="auto">${esc(spoken(line))}</div>${line.reading?`<div class="dc-line-reading">${esc(line.reading)}</div>`:''}<div class="dc-shadow-es">${esc(spoken(line,line.meaning))}</div><div class="dc-shadow-turn" aria-live="polite"><span>Escucha…</span><div class="dc-shadow-bar"><i></i></div></div></div><div class="dc-listen-actions"><button data-dc-action="shadow-again">${withIcon('replay','Otra vez')}</button><button data-dc-action="shadow-slow">Lento</button>${index<lines.length-1?`<button class="primary" data-dc-action="shadow-next">Siguiente frase ${ui('arrow')}</button>`:script?`<button class="primary" data-dc-action="listen-step" data-dc-step="3">Siguiente ${ui('arrow')}</button>`:`<button class="primary" data-dc-action="listen-finish">Terminar ${ui('check')}</button>`}</div>`;
    }else if(step===3)body=this.roleplayBody(script);
    this.shell(`<section class="dc-listen step-${step}"><header class="dc-listen-top"><button data-dc-action="to-today" aria-label="Salir">${ui('close')}</button><div><strong>${esc(steps[step])}</strong><span>${step+1} de ${steps.length}</span></div></header>${body}</section>`,'Hoy');
    if(step===2)this.shadowLine('normal');
    if(step===3)this.roleplayTurn(script);
  },

  // ── Tu papel: hablar sin ver el texto ──────────────────────────────────
  roleplayBody({role,turns}){
    const lang=esc(this.definition.htmlLang),index=Math.min(turns.length-1,this.dailyRoleIndex||0),{line,mine}=turns[index],shown=!mine||this.dailyRoleShown;
    const said=this.dailyRoleSaid,heard=said?`<p class="dc-role-heard" lang="${lang}" dir="auto">${esc(said.text)}</p><p class="dc-soft">${said.ok?'Se entendió.':'Compara con la frase y dila otra vez si quieres.'}</p>`:'';
    const speak=mine&&!shown?`${speechRecognitionSupport().supported?'<button class="primary" data-dc-action="role-speak">'+withIcon('mic','Decirlo')+'</button>':''}<button ${speechRecognitionSupport().supported?'':'class="primary"'} data-dc-action="role-show">Ya lo dije, ver la frase</button>`:'';
    const next=shown||!mine?`<button data-dc-action="role-again">${withIcon('replay','Oír')}</button>${index<turns.length-1?`<button class="primary" data-dc-action="role-next">Siguiente ${ui('arrow')}</button>`:`<button class="primary" data-dc-action="listen-finish">Terminar ${ui('check')}</button>`}`:'';
    return`<p class="dc-listen-help">Eres ${esc(role)}. Cuando te toque, di la frase de memoria, en voz alta. Si no te sale, mírala: no pasa nada.</p><div class="dc-shadow"><div class="dc-shadow-count">${index+1} / ${turns.length}</div><div class="dc-line-speaker">${esc(mine?`Tú (${role})`:line.speaker||'')}</div>${shown?`<div class="dc-shadow-ko" lang="${lang}" dir="auto">${esc(spoken(line))}</div>${line.reading?`<div class="dc-line-reading">${esc(line.reading)}</div>`:''}`:'<div class="dc-shadow-ko" aria-hidden="true">…</div>'}<div class="dc-shadow-es">${esc(spoken(line,line.meaning))}</div>${heard}</div><div class="dc-listen-actions">${speak}${next}</div>`;
  },
  roleplayTurn(script){
    const turn=script.turns[Math.min(script.turns.length-1,this.dailyRoleIndex||0)];
    if(!turn.mine||this.dailyRoleShown)this.playLine(turn.line);
  },
  renderRole(){
    const state=this.dailyListen;
    this.renderListen(state.lines,3);
  },
  async roleSpeak(){
    const state=this.dailyListen,script=roleplayScript(state.lines),{line}=script.turns[this.dailyRoleIndex||0],button=this.root.querySelector('[data-dc-action="role-speak"]');
    if(button){button.disabled=true;button.textContent='Te escucho…';}
    let said=null;
    try{
      const{alternatives}=await recognizeGuidedSpeech(this.language),activity={type:'speak_and_transcribe',answer:line.target,accepted_answers:[line.target],allow_minor_typos:true},ok=alternatives.some(item=>evaluateGuidedAnswer(activity,item.transcript,this.language)?.correct);
      said={text:alternatives[0]?.transcript||'',ok};
    }catch(error){if(error.code!=='cancelled')this.showToast(error.message);}
    this.dailyRoleSaid=said;this.dailyRoleShown=true;
    this.renderRole();
  },

  async playLines(){
    const state=this.dailyListen;if(!state)return;
    const token=Symbol('play');this.dailyPlayToken=token;
    const count=this.root.querySelector('.dc-listen-count'),orb=this.root.querySelector('.dc-orb');
    orb?.classList.add('playing');
    for(let index=0;index<state.lines.length;index++){
      if(this.dailyPlayToken!==token)return;
      this.highlightLine(index);
      if(count)count.textContent=`${index+1} / ${state.lines.length}`;
      const ok=await this.playLine(state.lines[index]);
      if(!ok||this.dailyPlayToken!==token)break;
      await wait(650);
    }
    if(this.dailyPlayToken===token){orb?.classList.remove('playing');this.highlightLine(-1);if(count)count.textContent='¡Muy bien! Puedes escucharlo otra vez o pasar al siguiente paso.';}
  },
  highlightLine(index){
    this.root.querySelectorAll('[data-dc-line]').forEach(element=>element.classList.toggle('speaking',Number(element.dataset.dcLine)===index));
    const story=this.dailyListen?.lines[index]?.story;
    this.root.querySelectorAll('[data-dc-story]').forEach(element=>element.classList.toggle('speaking',story!==undefined&&Number(element.dataset.dcStory)===story));
    const active=this.root.querySelector(`li[data-dc-line="${index}"]`);
    active?.scrollIntoView({block:'nearest',behavior:reducedMotion()?'auto':'smooth'});
  },
  async shadowLine(mode){
    const state=this.dailyListen;if(!state)return;
    const token=Symbol('shadow');this.dailyPlayToken=token;
    const line=state.lines[Math.max(0,this.dailyShadowIndex||0)],turn=this.root.querySelector('.dc-shadow-turn');
    if(!turn)return;
    turn.classList.remove('your-turn');turn.querySelector('span').textContent='Escucha…';
    await wait(250);
    const ok=await this.playLine(line,mode);
    if(!ok||this.dailyPlayToken!==token)return;
    const seconds=Math.min(7,1.8+[...line.target].length*0.16)*(mode==='slow'?1.4:1);
    turn.style.setProperty('--t',`${seconds}s`);
    turn.classList.add('your-turn');turn.querySelector('span').textContent='Tu turno: dilo en voz alta';
    await wait(seconds*1000);
    if(this.dailyPlayToken!==token||!turn.isConnected)return;
    // Al acabar la barra se pasa sola a la siguiente frase; en la última se espera al botón.
    const index=Math.max(0,this.dailyShadowIndex||0);
    if(index<state.lines.length-1){this.dailyShadowIndex=index+1;return this.renderListen(state.lines,2);}
    turn.classList.remove('your-turn');turn.querySelector('span').textContent='Era la última. ¿Otra vez? O sigue.';
  },

  // ── Video de repaso: lo del día, estilo distinto cada clase ─────────────
  async renderRecap(styleId){
    const entry=currentClass(this.daily);
    if(!entry?.items?.length)return this.showToast('Todavía no hay nada que repasar en video.');
    const [{buildRecapTimeline},{createRecapPlayer},{RECAP_STYLES,styleIndexForDay,loadRecapStyle}]=await Promise.all([import('./recap/recap_timeline.js'),import('./recap/recap_player.js'),import('./recap/styles/index.js')]);
    const chosen=RECAP_STYLES[styleIndexForDay(new Date(),this.definition.slug)].id;
    const unit=this.units.get(entry.lessons[0]?.unitId);
    this.shell(`<section class="dc-recap"><div class="dc-recap-head"><div><span class="dc-eyebrow">VIDEO DE REPASO · CLASE ${entry.number}</span><h1>¿Cuánto recuerdas de hoy?</h1><p>Escucha, intenta recordar durante la cuenta atrás y luego comprueba. Sin subtítulos tu oído trabaja más; actívalos si te pierdes.</p></div></div>
      <div class="dc-recap-stage"><canvas class="dc-recap-canvas" aria-label="Video de repaso"></canvas><div class="dc-recap-loading">Preparando el video…</div></div>
      <div class="dc-recap-controls"><button data-dc-action="recap-prev" aria-label="Pregunta anterior">${ui('prev')}</button><button class="primary" data-dc-action="recap-play" aria-label="Reproducir">${ui('play')}</button><button data-dc-action="recap-next" aria-label="Pregunta siguiente">${ui('next')}</button><input type="range" class="dc-recap-seek" min="0" max="1000" value="0" aria-label="Posición"><span class="dc-recap-time">0:00</span><button class="dc-recap-toggle" data-dc-action="recap-cc" aria-pressed="false" title="Subtítulos">CC</button><button class="dc-recap-toggle on" data-dc-action="recap-sound" aria-pressed="true" title="Efectos de sonido">${ui('sound')}</button><button data-dc-action="recap-full" aria-label="Pantalla completa">${ui('expand')}</button></div>
      <button class="dc-link" data-dc-action="to-today">Volver al plan de hoy</button></section>`,'Hoy');
    const canvas=this.root.querySelector('.dc-recap-canvas'),[style]=await Promise.all([loadRecapStyle(chosen)]);
    const timeline=buildRecapTimeline({classNumber:entry.number,unitTitle:entry.title||unit?.title||'',items:entry.items});
    const format=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
    let last='';
    this.recapPlayer?.destroy();
    const courseAudio=text=>{const path=this.audioManifest?.[text]||this.audioManifest?.[String(text).replace(/[.!?。！？]+$/,'')];return path?this.url(`library/courses/${this.definition.directory}/${path}`):null;};
    const narrator=await this.loadNarratorAudio();
    this.recapPlayer=await createRecapPlayer({canvas,style,timeline,languageName:this.definition.name,audioUrlFor:(text,lang)=>lang==='tl'?courseAudio(text):narrator(text),langCode:this.definition.languageCode||this.definition.htmlLang,pictureFor:illustrationFor,sceneSvg:sceneFor(unit?.id),onState:state=>{
      const key=`${Math.floor(state.t*4)}|${state.playing}|${state.ended}`;if(key===last)return;last=key;
      const seek=this.root.querySelector('.dc-recap-seek'),play=this.root.querySelector('[data-dc-action="recap-play"]'),time=this.root.querySelector('.dc-recap-time');
      if(seek&&document.activeElement!==seek)seek.value=String(Math.round(state.t/state.duration*1000));
      if(play){play.innerHTML=ui(state.playing?'pause':state.ended?'replay':'play');play.setAttribute('aria-label',state.playing?'Pausar':'Reproducir');}
      if(time)time.textContent=`${format(state.t)} / ${format(state.duration)}`;
    }});
    this.root.querySelector('.dc-recap-loading')?.remove();
    const seek=this.root.querySelector('.dc-recap-seek');
    seek?.addEventListener('input',()=>this.recapPlayer?.seek(Number(seek.value)/1000*timeline.duration));
  },

  // Frases fijas del narrador grabadas (library/recap_audio). El resto, voz del sistema.
  async loadNarratorAudio(){
    if(!this.narratorManifest)this.narratorManifest=(await this.fetch('library/recap_audio/manifest.json').catch(()=>null))?.items||{};
    return text=>{const path=this.narratorManifest[String(text).replace(/\d+/g,'N')];return path?this.url(`library/recap_audio/${path}`):null;};
  },

  // Repetición libre después de terminar la clase.
  startFreePractice(){
    const items=shuffle(this.daily.classes.flatMap(entry=>entry.items),`free-${Date.now()}`).slice(0,12);
    if(!items.length)return this.showToast('Todavía no hay contenido para practicar.');
    const pool=this.daily.classes.flatMap(entry=>entry.items),phase={id:'free',title:'Práctica libre'};
    const activities=buildCloseSet(items,[],pool,{seed:`free-${Date.now()}`,limit:12});
    this.beginActivities(activities,{kind:'free',phase},'Práctica libre');
  },

  // ── Imágenes estilo Rosetta ────────────────────────────────────────────
  renderPictureActivity(activity,total){
    const selected=this.answers[activity.id]||'';
    const options=activity.options.map((option,index)=>`<button class="jp-answer dc-picture-option ${selected===option?'selected':''} ${this.feedback&&option===activity.answer?'correct-option':''}" data-jp-answer="${esc(option)}" ${this.feedback?'disabled':''} aria-label="Opción ${index+1}">${illustrationFor(option)}${this.feedback?`<small>${esc(option)}</small>`:''}</button>`).join('');
    this.shell(`<section class="jp-activity"><header class="jp-activity-top"><button data-jp-action="leave-lesson" aria-label="Salir de la lección">${ui('close')}</button><div class="jp-progress"><i style="width:${(this.activityIndex+1)/total*100}%"></i></div><strong>${this.activityIndex+1}/${total}</strong></header><main class="jp-question"><span class="jp-type">ESCUCHA Y MIRA</span><h1>${esc(activity.prompt)}</h1><button class="jp-big-audio" data-jp-audio="normal" data-jp-audio-source="prompt" aria-label="Escuchar">${ui('play',{size:30})}</button><div class="jp-answers dc-picture-grid">${options}</div><div class="jp-listen-row"><button data-jp-audio="slow" data-jp-audio-source="prompt">Lento</button></div></main>${this.feedback?`<footer class="jp-feedback ${this.feedback.correct?'correct':'wrong'}"><div><strong>${this.feedback.correct?'¡Muy bien!':'Todavía no'}</strong><p>${esc(activity.explanation)}</p></div><button class="primary" data-jp-action="continue">Continuar</button></footer>`:`<footer class="jp-check"><button class="primary" data-jp-action="check" ${selected?'':'disabled'}>Comprobar</button></footer>`}</section>`,'Hoy');
    if(!this.feedback&&!this.dailyAutoPlayed?.has(activity.id)){(this.dailyAutoPlayed??=new Set()).add(activity.id);this.playKeyAudio(activity.audio,'normal',false);}
  },

  // Las tarjetas de profesor: la regla de la clase y la tarea final.
  renderTeacherCard(activity,total){
    const lang=esc(this.definition.htmlLang),examples=(activity.examples||[]).map(item=>`<li><button data-jp-audio="normal" data-jp-audio-key="${esc(item.audio)}" aria-label="Escuchar"><span lang="${lang}" dir="auto">${esc(item.target)}</span><em>${esc(item.meaning)}</em></button></li>`).join('');
    this.shell(`<section class="jp-activity"><header class="jp-activity-top"><button data-jp-action="leave-lesson" aria-label="Salir de la lección">${ui('close')}</button><div class="jp-progress"><i style="width:${(this.activityIndex+1)/total*100}%"></i></div><strong>${this.activityIndex+1}/${total}</strong></header><main class="jp-question dc-teacher"><span class="jp-type">${activity.task?'SIN AYUDA':'EL PROFESOR EXPLICA'}</span><h1>${esc(activity.prompt)}</h1><p class="dc-teacher-text">${esc(activity.explanation)}</p>${examples?`<ul class="dc-teacher-examples">${examples}</ul>`:''}${activity.writing?`<textarea class="dc-writing" rows="6" lang="${lang}" aria-label="Tu texto"></textarea>${activity.model?`<details class="dc-model"><summary>Compara con un modelo</summary><p lang="${lang}" dir="auto">${esc(activity.model)}</p></details>`:''}`:''}</main><footer class="jp-check"><button class="primary" data-jp-action="continue">${activity.writing?'Terminé':activity.task?'Ya lo dije':'Entendido'}</button></footer></section>`,'Hoy');
  },

  // ── Envolturas de métodos existentes ───────────────────────────────────
  shell(content,section='Mapa'){
    if(this.recapPlayer&&!content.includes('dc-recap')){this.recapPlayer.destroy();this.recapPlayer=null;}
    if(dailyEnabled(this))content=content.replace(/data-jp-route="(course|review)"/g,'data-jp-route="today"').replace(/Volver al mapa/g,'Volver a Hoy');
    // «…llaves.».» lleva el punto dos veces: si la cita ya cierra con signo, sobra el de fuera.
    content=content.replace(/([.!?…])(»|&raquo;)\./g,'$1$2');
    if(dailyEnabled(this))content=content.replace(/Ensayo guiado de la unidad/g,'Ensayo: dilo sin opciones').replace(/expresión practicada en esta unidad/g,'expresión de hoy');
    // Las pantallas de ejercicios del motor antiguo todavía escriben ▶ y ✕ como texto.
    content=content.replace(/>▶ ?</g,`>${ui('play',{size:18})}<`).replace(/>▶ /g,`>${ui('play',{size:16})}`).replace(/>✕</g,`>${ui('close')}<`);
    const theme=languageTheme(this.language);this.root.style.setProperty('--lang-a',theme.a);this.root.style.setProperty('--lang-b',theme.b);this.root.dataset.lang=this.language;
    original.shell.call(this,content,section);
    if(!dailyEnabled(this))return;
    const nav=this.root.querySelector('.jp-app-nav');
    if(nav){
      // Inicio sustituye al botón «← Idioma», que en el móvil quedaba debajo de la barra.
      const active=section==='Perfil'?'profile':section==='Videos'?'videos':section==='Cuaderno'?'notebook':section==='Escribir'?'typing':'today',tab=(attrs,icon,label,on=false)=>`<button class="jp-app-tab ${on?'active':''}" ${attrs} ${on?'aria-current="page"':''}>${NAV_ICONS[icon]}${label}</button>`;
      nav.innerHTML=`<div class="jp-app-tabs">${tab('data-jp-action="exit"','home','Inicio')}${tab('data-jp-route="today"','today','Hoy',active==='today')}${tab('data-jp-route="notebook"','notebook','Cuaderno',active==='notebook')}${tab('data-jp-route="videos"','videos','Videos',active==='videos')}${tab('data-jp-route="typing" data-desktop-only','typing','Escribir',active==='typing')}${tab('data-jp-route="profile"','profile','Perfil',active==='profile')}</div>`;
    }
    if(section==='Hoy')this.setBreadcrumb?.([this.definition.name]);
  },
  renderActivity(){
    const activity=this.lesson?.activities?.[this.activityIndex];
    if(activity?.picture)return this.renderPictureActivity(activity,this.lesson.activities.length);
    if(activity?.rule||activity?.task)return this.renderTeacherCard(activity,this.lesson.activities.length);
    original.renderActivity.call(this);
    // Los ejercicios de la clase ya explican todo en el mensaje: no hay más detalles.
    if(this.dailyMode&&activity?.tags?.includes('daily'))this.root.querySelectorAll('.jp-learning-review,[data-jp-action="review-explanation"]').forEach(element=>element.remove());
    if(this.dailyMode){const type=this.root.querySelector('.jp-type');if(type&&this.dailyStep?.phase){const entry=currentClass(this.daily),steps=entry?this.classSteps(entry):[],step=steps.indexOf(this.dailyStep.phase)+1;type.textContent=`${this.dailyStep.phase.title.toUpperCase()}${step?` · PASO ${step} DE ${steps.length}`:''}`;}}
  },
  renderTeachingActivity(activity,total){
    original.renderTeachingActivity.call(this,activity,total);
    // Lecciones de letras de coreano: el bloque se arma delante del alumno.
    if(this.language==='Korean'&&['hangul-foundations','reading'].includes(this.unit?.id)&&!this.root.querySelector('.hb-anim')){
      const syllables=syllablesForCard(activity),html=syllables.length?blockAnimationHTML(syllables,{highlight:/^[ㄱ-ㅣ]$/u.test(String(activity.target).trim())?String(activity.target).trim():''}):'';
      if(html)(this.root.querySelector('.jp-teach-symbol')||this.root.querySelector('.jp-question h1'))?.insertAdjacentHTML('afterend',html);
    }
    // Lecciones de kana: sonido y gemelo, combinaciones (が, きゃ) y tiempos de cada palabra.
    if(this.language==='Japanese'&&['reading-foundations','hiragana-01','katakana','rhythm'].includes(this.unit?.id)&&!this.root.querySelector('.hb-anim')){
      const html=kanaAnimationHTML(activity);
      if(html)(this.root.querySelector('.jp-teach-symbol')||this.root.querySelector('.jp-question h1'))?.insertAdjacentHTML('afterend',html);
    }
    const meaning=String(activity.meaning||activity.explanation||'').trim(),svg=meaning&&illustrationFor(meaning);
    const target=this.root.querySelector('.jp-teach-symbol');
    if(svg&&target&&!this.root.querySelector('.dc-illustration'))target.insertAdjacentHTML('beforebegin',`<figure class="dc-illustration" aria-hidden="true">${svg}</figure>`);
    if(this.dailyMode){const heading=this.root.querySelector('.jp-question h1');if(heading?.textContent.trim()==='Aprende y escucha')heading.remove();}
  },
  async continue(){
    // Un segundo toque mientras se guarda el final de una parte no debe llegar al motor
    // viejo (que lo trataría como lección del mapa y mostraría el mapa antiguo).
    if(this.finishingDaily||(!this.dailyMode&&String(this.lesson?.id||'').startsWith('daily-')))return;
    if(this.dailyMode&&this.lesson&&this.activityIndex>=this.lesson.activities.length-1){this.cancelSpeech();this.finishingDaily=true;try{return await this.finishDailyActivities();}finally{this.finishingDaily=false;}}
    await original.continue.call(this);
    // Salir a media parte no borra lo hecho: la próxima vez sigue en la misma pregunta.
    if(this.dailyMode&&this.dailyStep?.kind==='set'){const entry=currentClass(this.daily);entry.resume={phase:this.dailyStep.phase.id,index:this.activityIndex,id:this.lesson.activities[this.activityIndex]?.id,answers:this.answers};this.saveDaily();}
  },
  renderRoute(){
    // Atrás desde Hoy deja el hash vacío: se vuelve al inicio, no al mapa antiguo.
    if(dailyEnabled(this)&&this.active&&!location.hash.startsWith(`#/${this.definition.slug}`)){this.stop();this.onExit?.();return;}
    // Curso, Repaso y las páginas de unidad o resultado del mapa viejo viven ahora dentro de Hoy.
    if(dailyEnabled(this)&&/^#\/[^/]+(\/(course|review|course\/unit\/[^/]+|course\/result\/[^/]+))?\/?$/.test(location.hash)){history.replaceState(null,'',`#/${this.definition.slug}/today`);}
    return original.renderRoute.call(this);
  },
  mountToday(){
    if(!dailyEnabled(this))return original.mountToday.call(this);
    if(this.root.querySelector('.dc-today'))return;
    const path=this.root.querySelector('.jp-learning-path');
    if(!path||this.root.querySelector('.jp-today-plan'))return;
    path.insertAdjacentHTML('beforebegin','<section class="jp-today-plan"><div><span>HOY</span><h2>Tu clase del día</h2><p>Repaso, una conversación, lo nuevo, práctica y uso real.</p></div><button class="primary" data-jp-route="today">Abrir la clase de hoy</button></section>');
  },
  stop(){this.dailyPlayToken=null;this.recapPlayer?.destroy();this.recapPlayer=null;return original.stop.call(this);},
  speakTts(text,rate=1,onState=null){
    const voice=voiceFor(this.dailySpeaker||'',this.dailyGender||'',this.definition.languageCode||this.definition.htmlLang);
    if(!voice)return original.speakTts.call(this,text,rate,onState);
    return new Promise(resolve=>{
      const synth=window.speechSynthesis,utterance=new SpeechSynthesisUtterance(String(text));
      utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=Math.max(.5,Math.min(1.5,rate*(this.ttsRate||1)));
      let finished=false;const done=ok=>{if(finished)return;finished=true;if(this.finishPlayback===done)this.finishPlayback=null;onState?.(ok?'idle':'error');resolve(ok);};
      this.finishPlayback=done;utterance.onstart=()=>onState?.('playing');utterance.onend=()=>done(true);utterance.onerror=()=>done(false);
      synth.cancel();synth.speak(utterance);
    });
  },
  playLine(line,mode='normal'){this.dailySpeaker=line?.speakerKo||'';this.dailyGender=line?.gender||'';return this.playKeyAudio(line.audio,mode,false).finally(()=>{this.dailySpeaker='';this.dailyGender='';});},
  handleClick(event){
    const leave=event.target.closest('[data-jp-action="leave-lesson"]');
    if(leave&&this.dailyMode){const kind=this.dailyStep?.kind,ipa=kind==='ipa'||kind==='ipa-review',sounds=this.dailyStep?.origin==='sounds'||kind==='sounds-review';this.dailyMode=false;this.cancelSpeech();this.showToast(ipa?'Puedes retomar la lección cuando quieras.':'Tu avance está guardado.');return ipa?this.navigate('ipa'):sounds?this.navigate('sounds'):this.renderToday();}
    const action=event.target.closest('[data-dc-action]');
    if(!action)return original.handleClick.call(this,event);
    const name=action.dataset.dcAction;
    if(!['play-line','play-all','shadow-again','shadow-slow','role-again'].includes(name)&&!name.startsWith('recap')){this.dailyPlayToken=null;this.stopPlayback?.();}
    if(name==='start-phase')return this.startPhase(action.dataset.dcPhase);
    if(name==='to-today'){this.dailyMode=false;return this.renderToday();}
    if(name==='retry-lesson')return this.runLesson(this.dailyRetryRef,{origin:this.dailyRetryOrigin||''});
    if(name==='play-all')return this.playLines();
    if(name==='play-line'){const index=Number(action.dataset.dcLine);this.dailyPlayToken=null;this.highlightLine(index);return this.playLine(this.dailyListen.lines[index]);}
    if(name==='listen-step'){this.dailyShadowIndex=0;this.dailyRoleIndex=0;this.dailyRoleShown=false;this.dailyRoleSaid=null;return this.renderListen(this.dailyListen.lines,Number(action.dataset.dcStep));}
    if(name==='shadow-again')return this.shadowLine('normal');
    if(name==='shadow-slow')return this.shadowLine('slow');
    if(name==='shadow-next'){this.dailyShadowIndex=(this.dailyShadowIndex||0)+1;return this.renderListen(this.dailyListen.lines,2);}
    if(name==='listen-finish'){if(this.dailyListen?.replay){this.dailyListen=null;return this.renderToday();}if(this.dailyListen?.phase==='story'){const entry=currentClass(this.daily),phase=DAILY_PHASES.find(item=>item.id==='story');this.dailyListen=null;const checks=[...buildTextChecks({questions:entry.longread.questions},`${entry.number}-story`),...buildReadingChecks(entry.longread.lines,{seed:`${entry.number}-story`,dictate:1}).slice(2)];return this.runSet(phase,checks);}if(this.dailyListen?.phase==='reading'){const lines=this.dailyListen.lines,entry=currentClass(this.daily),phase=DAILY_PHASES.find(item=>item.id==='reading');this.dailyListen=null;return this.runSet(phase,buildReadingChecks(lines,{seed:`${entry.number}-reading`}));}const listenPhase=this.dailyListen?.phase==='deep'?'deep':'listen';this.dailyListen=null;return this.finishPhase(DAILY_PHASES.find(phase=>phase.id===listenPhase),null);}
    if(name==='replay-listen'){const lines=this.listenLines(currentClass(this.daily));if(!lines.length)return;this.renderListen(lines,1);this.dailyListen.replay=true;return;}
    if(name==='role-speak')return this.roleSpeak();
    if(name==='role-show'){this.dailyRoleShown=true;return this.renderRole();}
    if(name==='role-again'){const script=roleplayScript(this.dailyListen.lines);return this.playLine(script.turns[this.dailyRoleIndex||0].line);}
    if(name==='role-next'){this.dailyRoleIndex=(this.dailyRoleIndex||0)+1;this.dailyRoleShown=false;this.dailyRoleSaid=null;return this.renderRole();}
    if(name==='card-show'){const entry=currentClass(this.daily),{key}=this.dailyDeck||{};if(!entry?.[key])return this.renderToday();entry[key]={...entry[key],revealed:true};this.renderDeck();return this.playLine(currentCard(entry[key]));}
    if(name==='card-play'||name==='card-slow'){const entry=currentClass(this.daily),card=currentCard(entry?.[this.dailyDeck?.key]);return card&&this.playLine(card,name==='card-slow'?'slow':'normal');}
    if(name==='card-grade')return this.gradeDeck(action.dataset.dcGrade);
    if(name==='keep-review')return this.startKeepReview();
    if(name==='placement')return this.startPlacement();
    if(name==='free-practice')return this.startFreePractice();
    if(name==='sound-lesson')return this.runSoundLesson();
    if(name==='recap')return this.renderRecap(action.dataset.dcStyle);
    if(name==='recap-play')return this.recapPlayer?.toggle();
    if(name==='recap-prev')return this.recapPlayer?.step(-1);
    if(name==='recap-next')return this.recapPlayer?.step(1);
    if(name==='recap-cc'||name==='recap-sound'){const on=action.getAttribute('aria-pressed')!=='true';action.setAttribute('aria-pressed',String(on));action.classList.toggle('on',on);return name==='recap-cc'?this.recapPlayer?.setSubtitles(on):this.recapPlayer?.setSound(on);}
    if(name==='recap-full'){const stage=this.root.querySelector('.dc-recap-stage');return document.fullscreenElement?document.exitFullscreen():stage?.requestFullscreen?.();}
    if(name==='advance')return this.ensureTodayClass(true).then(()=>this.renderToday());
  },
});
