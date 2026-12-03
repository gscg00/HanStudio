// «Leer la pronunciación (IPA)»: dentro de «Leer y pronunciar», un curso corto para leer las
// transcripciones de los diccionarios. Lecciones en orden, repaso, tabla de símbolos con audio
// y la página de créditos de las grabaciones (hablantes nativos de Wikimedia Commons).
import{JapaneseCourseApp}from'./japanese_course_app.js';
import{IPA_COURSES}from'./data/ipa_course.js';
import{IPA_PASS,buildIpaLesson,buildIpaReview,slash,soundAudioKey,wordAudioKey}from'./ipa_course_logic.js';
import{ui}from'./ui_icons.js';

const esc=value=>String(value??'').replace(/[&<>'"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));
const proto=JapaneseCourseApp.prototype,original={renderRoute:proto.renderRoute,handleClick:proto.handleClick,playKeyAudio:proto.playKeyAudio};
const ipaRoute=slug=>new RegExp(`^#/${slug}/ipa(?:/(table|credits))?$`);
const REVIEW_ITEMS=12;
let audioIndex=null;

const loadAudioIndex=app=>audioIndex??=app.fetch('library/ipa/audio.json').catch(()=>({words:{},sounds:{}}));

Object.assign(proto,{
  ipaCourse(){return IPA_COURSES[this.language]||null;},
  ipaRecordId(){return`ipa:${this.definition.slug}:v1`;},
  async loadIpa(){
    const [saved,index]=await Promise.all([this.get('metadata',this.ipaRecordId()).catch(()=>null),loadAudioIndex(this)]);
    this.ipaState={id:this.ipaRecordId(),done:[],scores:{},...(saved||{})};
    this.ipaAudio=index;
  },
  saveIpa(){return this.put('metadata',this.ipaState).catch(()=>{});},
  ipaHasSound(symbol){return Boolean(this.ipaAudio?.sounds?.[symbol]);},

  // La tarjeta que lleva al curso, dentro de «Leer y pronunciar».
  ipaCard(){
    const course=this.ipaCourse();if(!course)return'';
    return`<section class="dc-card ipa-entry"><span class="ipa-entry-mark" aria-hidden="true">/ə/</span><div><h2>Leer la pronunciación (IPA)</h2><p>Los diccionarios escriben cómo suena cada palabra con símbolos como /ʃɑ̃bʁ/. Aprende a leerlos y no tendrás que buscar el audio.</p></div><button class="primary" data-jp-route="ipa">Abrir ${ui('arrow',{size:18})}</button></section>`;
  },

  ipaLessons(){
    const course=this.ipaCourse(),done=new Set(this.ipaState?.done||[]);let open=true;
    return course.lessons.map(lesson=>{const finished=done.has(lesson.id),entry={lesson,done:finished,open:finished||open};if(!finished)open=false;return entry;});
  },

  async renderIpa(){
    const course=this.ipaCourse();if(!course)return this.navigate('sounds');
    await this.loadIpa();
    const lessons=this.ipaLessons(),done=lessons.filter(entry=>entry.done).length,next=lessons.find(entry=>!entry.done),percent=Math.round(done/lessons.length*100);
    const row=(entry,index)=>`<li class="sd-lesson ${entry.done?'done':entry.open?'open':'locked'}"><button data-ipa-lesson="${esc(entry.lesson.id)}" ${entry.open?'':'disabled'}><span class="sd-dot" aria-hidden="true">${entry.done?ui('check',{size:16}):index+1}</span><span class="sd-name">${esc(entry.lesson.title)}<small class="ipa-symbols">${entry.lesson.symbols.map(symbol=>symbol.ipa==='ˈ'?'ˈ':slash(symbol.ipa)).join(' ')}</small></span>${entry.done?`<small>${this.ipaState.scores[entry.lesson.id]??100}%</small>`:next===entry?'<small>Ahora</small>':''}</button></li>`;
    this.shell(`<section class="sd-view ipa-view">${this.sectionSwitch('sounds')}
      <header class="sd-head dc-hero"><span class="dc-glyph" aria-hidden="true">/ə/</span><span class="dc-eyebrow">${esc(this.definition.name.toUpperCase())} · IPA</span><h1>${next?'Leer la pronunciación':'Ya lees el IPA'}</h1><p>Aprende los símbolos que usan ${esc(course.dictionaries)} para el ${esc(course.variant)}. Cada sonido lo dicen hablantes nativos.</p>
        <div class="dc-course-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><i style="width:${percent}%"></i></div><small class="sd-count">${done} de ${lessons.length} lecciones</small></header>
      ${next?`<section class="dc-card sd-today"><h2>${done?'Siguiente':'Primera'} lección</h2><p class="ipa-next"><b>${esc(next.lesson.title)}</b> · ${next.lesson.symbols.length} símbolos</p><button class="primary dc-cta" data-ipa-lesson="${esc(next.lesson.id)}">${done?'Seguir':'Empezar'} ${ui('arrow',{size:18})}</button></section>`:`<section class="dc-card sd-today"><h2>Curso terminado</h2><p>Cuando busques una palabra, lee su transcripción antes de escucharla. Si dudas de un símbolo, consulta la tabla.</p></section>`}
      <section class="sd-tools"><button data-jp-route="ipa/table">${ui('sound',{size:18})}<span><b>Tabla de símbolos</b><small>Cada símbolo con su sonido y ejemplos</small></span></button><button data-ipa-action="review" ${done?'':'disabled'}>${ui('replay',{size:18})}<span><b>Repasar</b><small>${done?`${REVIEW_ITEMS} preguntas de lo que ya viste`:'Se abre al terminar la primera lección'}</small></span></button></section>
      <section class="sd-unit"><h2>Lecciones</h2><ol class="sd-lessons">${lessons.map(row).join('')}</ol></section>
      <p class="ipa-foot"><button class="dc-link" data-jp-route="sounds">‹ Volver a Leer y pronunciar</button><button class="dc-link" data-jp-route="ipa/credits">Créditos de las grabaciones</button></p>
    </section>`,'Hoy');
  },

  async renderIpaTable(){
    const course=this.ipaCourse();if(!course)return this.navigate('sounds');
    await this.loadIpa();
    const play=(key,label)=>`<button class="ipa-play" data-jp-audio="normal" data-jp-audio-key="${esc(key)}" aria-label="Escuchar ${esc(label)}">${ui('play',{size:16})}</button>`;
    const rows=lesson=>lesson.symbols.map(symbol=>`<li class="ipa-row"><div class="ipa-sym">${symbol.ipa==='ˈ'?'ˈ':esc(symbol.ipa)}${symbol.ipa!=='ˈ'&&symbol.alone&&this.ipaHasSound(symbol.alone)?play(soundAudioKey(symbol.alone),`el sonido ${symbol.ipa}`):''}</div><div class="ipa-info"><b>${esc(symbol.name)}</b><p>${esc(symbol.spanish)}</p><ul>${symbol.words.map(word=>`<li><span lang="${esc(this.definition.htmlLang)}">${esc(word.w)}</span> <code>${esc(slash(word.ipa))}</code> <small>${esc(word.es)}</small>${play(wordAudioKey(course.code,word.w),word.w)}</li>`).join('')}</ul></div></li>`).join('');
    this.shell(`<section class="sd-view ipa-view ipa-table">${this.sectionSwitch('sounds')}
      <header class="ipa-table-head"><button class="dc-link" data-jp-route="ipa">‹ Leer la pronunciación</button><h1>Tabla de símbolos</h1><p>Los símbolos del ${esc(course.variant)}. Toca ${ui('play',{size:14})} para oír el sonido o la palabra.</p></header>
      ${course.lessons.map(lesson=>`<section class="sd-unit"><h2>${esc(lesson.title)}</h2><ol class="ipa-rows">${rows(lesson)}</ol></section>`).join('')}
    </section>`,'Hoy');
  },

  async renderIpaCredits(){
    await this.loadIpa();
    const course=this.ipaCourse(),code=course?.code,words=Object.entries(this.ipaAudio?.words||{}).filter(([key])=>key.startsWith(`${code}:`)),sounds=Object.entries(this.ipaAudio?.sounds||{});
    const item=(label,entry)=>`<li><b>${esc(label)}</b> — ${esc(entry.author||'Autor desconocido')} · <a href="${esc(entry.page)}" target="_blank" rel="noopener">${esc(entry.license||'Ver licencia')}</a></li>`;
    this.shell(`<section class="sd-view ipa-view ipa-credits"><header class="ipa-table-head"><button class="dc-link" data-jp-route="ipa">‹ Leer la pronunciación</button><h1>Créditos de las grabaciones</h1><p>Las grabaciones vienen de Wikimedia Commons y Lingua Libre, publicadas por sus autores con licencias libres. Se recortaron los silencios y se igualó el volumen.</p></header>
      <section class="sd-unit"><h2>Palabras</h2><ul class="ipa-credit-list">${words.map(([key,entry])=>item(key.split(':').slice(1).join(':'),entry)).join('')||'<li>Sin grabaciones todavía.</li>'}</ul></section>
      <section class="sd-unit"><h2>Sonidos sueltos</h2><ul class="ipa-credit-list">${sounds.map(([symbol,entry])=>item(slash(symbol),entry)).join('')}</ul></section></section>`,'Hoy');
  },

  async startIpaLesson(id){
    await this.loadIpa();
    const course=this.ipaCourse(),entry=this.ipaLessons().find(item=>item.lesson.id===id);
    if(!course||!entry?.open)return this.renderIpa();
    const activities=buildIpaLesson(course,entry.lesson,{hasSound:symbol=>this.ipaHasSound(symbol)});
    this.beginActivities(activities,{kind:'ipa',lessonId:id,phase:{id:`ipa-${id}`,title:entry.lesson.title}},entry.lesson.title);
  },
  async startIpaReview(){
    await this.loadIpa();
    const course=this.ipaCourse(),activities=buildIpaReview(course,this.ipaState.done,{limit:REVIEW_ITEMS,seed:`${Date.now()}`});
    if(!activities.length)return this.renderIpa();
    this.beginActivities(activities,{kind:'ipa-review',phase:{id:'ipa-review',title:'Repaso de IPA'}},'Repaso de IPA');
  },

  async finishIpa(step,result){
    const score=result.percentage??0,passed=score>=IPA_PASS;
    if(step.kind==='ipa'){
      const scores={...this.ipaState.scores};scores[step.lessonId]=Math.max(scores[step.lessonId]||0,score);
      this.ipaState={...this.ipaState,scores,done:passed&&!this.ipaState.done.includes(step.lessonId)?[...this.ipaState.done,step.lessonId]:this.ipaState.done};
      await this.saveIpa();
    }
    const next=this.ipaLessons().find(entry=>!entry.done),review=step.kind==='ipa-review';
    const title=review?`${score}%`:passed?'Lección superada':score>=50?'Casi':'Todavía no';
    const text=review?(score>=IPA_PASS?'Lees las transcripciones con seguridad.':'Algunos símbolos aún se confunden. Mira la tabla y repite el repaso mañana.'):passed?`${score}% de aciertos. Ya reconoces estos símbolos: pruébalos buscando una palabra en el diccionario.`:`${score}% de aciertos. Necesitas ${IPA_PASS}% para pasar. Vuelve a escuchar los ejemplos de las tarjetas y repítela.`;
    this.shell(`<section class="dc-checkpoint ${passed||review?'complete':''}"><span class="dc-check" aria-hidden="true">${ui(passed?'check':'replay',{size:28})}</span><span class="dc-eyebrow">${review?'REPASO DE IPA':'LEER LA PRONUNCIACIÓN'}</span><h1>${title}</h1><p>${text}</p>${!review&&!passed?`<button class="primary" data-ipa-lesson="${esc(step.lessonId)}">Repetir la lección</button>`:next&&!review?`<button class="primary" data-ipa-lesson="${esc(next.lesson.id)}">Siguiente: ${esc(next.lesson.title)}</button>`:''}<button class="${(!review&&!passed)||(next&&!review)?'dc-link':'primary'}" data-jp-route="ipa">Volver al curso de IPA</button></section>`,'Hoy');
  },

  // Las grabaciones del curso viven en library/ipa/, fuera del curso de cada idioma.
  async playKeyAudio(key,mode='normal',notify=true,onState=null){
    const text=String(key||'');
    if(!text.startsWith('ipa:'))return original.playKeyAudio.call(this,key,mode,notify,onState);
    await loadAudioIndex(this).then(index=>{this.ipaAudio=index;});
    this.stopPlayback();
    const version=this.playbackVersion,[,scope,...rest]=text.split(':'),name=rest.join(':');
    const entry=scope==='sound'?this.ipaAudio?.sounds?.[name]:this.ipaAudio?.words?.[`${scope}:${name}`];
    const rounds=mode==='repeat'?3:1,rate=mode==='slow'?.7:1;
    for(let round=0;round<rounds;round++){
      if(version!==this.playbackVersion)return false;
      let ok=entry?await this.playFile(`../../ipa/${entry.file}`,rate,onState):false;
      // Sin grabación, la palabra la dice la voz del sistema; un sonido suelto no se puede sintetizar.
      if(!ok&&scope!=='sound')ok=await this.speakTts(name,rate*.9,onState);
      if(!ok){onState?.('error');if(notify)this.showToast('No hay audio para este sonido.');return false;}
    }
    return true;
  },

  async renderRoute(){
    const match=this.active&&location.hash.match(ipaRoute(this.definition.slug));
    if(!match)return original.renderRoute.call(this);
    this.root.className='japanese-guided-course guided-course';
    this.root.style.setProperty('--jp-orange',this.definition.accent);
    this.dailyMode=false;
    if(match[1]==='table')await this.renderIpaTable();
    else if(match[1]==='credits')await this.renderIpaCredits();
    else await this.renderIpa();
    window.scrollTo({top:document.querySelector('main')?.offsetTop||0,behavior:'auto'});
  },

  handleClick(event){
    const lesson=event.target.closest('[data-ipa-lesson]'),action=event.target.closest('[data-ipa-action]');
    if(lesson)return this.startIpaLesson(lesson.dataset.ipaLesson);
    if(action?.dataset.ipaAction==='review')return this.startIpaReview();
    return original.handleClick.call(this,event);
  },
});
