// Biblioteca: cuentos de dominio público adaptados por HanStudio, para leer y escuchar.
// La voz es la del sistema (gratis, sin conexión). Mientras suena se resalta la palabra;
// al tocar una palabra se pausa y se ve su significado; al tocarla otra vez sigue desde ahí.
// Lo que guardes entra al repaso de la clase del día (como mucho 10 por día).
import{JapaneseCourseApp}from'./japanese_course_app.js';
import{pickVoice,speechLangFor,voicesFor,voiceChoices,voiceQualityLabel}from'./voices.js';
import{storySentences,storyWordCount,seenWords,isNewWord,saveLibraryWord,removeLibraryWord,isSavedWord,tokenAt,LIBRARY_PER_DAY}from'./reader_logic.js';
import{ui}from'./ui_icons.js';

const esc=value=>String(value??'').replace(/[&<>'"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));
const proto=JapaneseCourseApp.prototype,original={renderRoute:proto.renderRoute,handleClick:proto.handleClick,sectionSwitch:proto.sectionSwitch,stop:proto.stop};
const readerRoute=slug=>new RegExp(`^#/${slug}/library(?:/([^/?]+))?`);
const SPEEDS=[.75,1,1.25];
const SENTENCE_GAP=250;
let indexCache=null;

const loadIndex=app=>indexCache??=app.fetch('library/reader/index.json').catch(()=>({stories:[]}));
const minutesFor=words=>Math.max(1,Math.round(words/120));

Object.assign(proto,{
  readerCode(){return this.definition.languageCode||this.definition.htmlLang;},
  readerRecordId(){return`reader:${this.definition.slug}:v1`;},
  async loadReaderState(){
    if(this.readerState)return this.readerState;
    const saved=await this.get('metadata',this.readerRecordId()).catch(()=>null);
    return this.readerState={id:this.readerRecordId(),positions:{},reports:[],settings:{translation:false,marks:true,speed:1},...(saved||{})};
  },
  saveReaderState(){this.readerState.updatedAt=new Date().toISOString();return this.put('metadata',this.readerState).catch(()=>{});},
  async readerStories(){const index=await loadIndex(this),code=this.readerCode();return(index.stories||[]).filter(story=>story.languages?.[code]);},

  // La pestaña aparece solo en los idiomas que ya tienen cuentos.
  sectionSwitch(active){
    const html=original.sectionSwitch.call(this,active);
    if(!this.readerHasStories)return html;
    return html.replace('</nav>',`<button data-jp-route="library" class="${active==='library'?'active':''}" ${active==='library'?'aria-current="page"':''}>Biblioteca</button></nav>`);
  },

  async renderLibrary(){
    const[stories,state]=await Promise.all([this.readerStories(),this.loadReaderState()]),code=this.readerCode(),lang=esc(this.definition.htmlLang);
    const position=story=>state.positions[`${story.id}:${code}`];
    const percent=story=>{const pos=position(story);return pos?.done?100:pos?.total?Math.round(pos.sentence/pos.total*100):0;};
    const reading=stories.filter(story=>percent(story)>0&&percent(story)<100).sort((a,b)=>String(position(b).updatedAt).localeCompare(String(position(a).updatedAt)))[0];
    const cover=story=>`<span class="rd-cover" style="--rd-a:${esc(story.colors?.[0]||'#8aa')};--rd-b:${esc(story.colors?.[1]||'#466')}" aria-hidden="true">${esc(story.cover||'📖')}</span>`;
    const card=story=>{const info=story.languages[code],p=percent(story);return`<li><button class="rd-book" data-rd-open="${esc(story.id)}">${cover(story)}<span class="rd-book-text"><strong lang="${lang}">${esc(info.title)}</strong><small>${esc(story.titleEs)} · ${esc(story.author)}</small><small>${esc(info.level)} · ${info.words} palabras · ${minutesFor(info.words)} min</small>${p?`<span class="rd-book-bar"><i style="width:${p}%"></i></span>`:''}</span>${p===100?`<span class="rd-book-done">${ui('check',{size:16})}</span>`:''}</button></li>`;};
    const reports=(state.reports||[]).filter(item=>item.lang===code);
    const continueCard=reading?`<section class="rd-continue"><div><span>Seguir leyendo</span><strong lang="${lang}">${esc(reading.languages[code].title)}</strong><small>${percent(reading)} % leído</small></div><button class="primary" data-rd-open="${esc(reading.id)}">Seguir ${ui('arrow',{size:18})}</button></section>`:'';
    const saved=(this.daily?.library||[]).length;
    this.shell(`<section class="rd-library">${this.sectionSwitch('library')}<div class="rd-head"><h1>Biblioteca</h1><p>Cuentos de dominio público adaptados por HanStudio a tu nivel. Escúchalos, toca las palabras que no conozcas y guárdalas: entran al repaso de la clase del día (hasta ${LIBRARY_PER_DAY} por día).</p>${saved?`<p class="rd-saved-count">${saved} ${saved===1?'palabra guardada':'palabras guardadas'}</p>`:''}</div>${continueCard}<ul class="rd-books">${stories.map(card).join('')}</ul>${reports.length?`<details class="rd-reports"><summary>Frases que marcaste con un posible error (${reports.length})</summary><ul>${reports.map(item=>`<li><span lang="${lang}">${esc(item.text)}</span><small>${esc(item.storyTitle)} · ${esc(item.date)}</small></li>`).join('')}</ul><p>Pásamelas para corregirlas.</p></details>`:''}<p class="rd-note">Las adaptaciones las escribe HanStudio con IA a partir de obras de dominio público: pueden tener algún error. La voz es la de tu dispositivo.</p></section>`,'Biblioteca');
  },

  async openStory(id){
    const[stories,state]=await Promise.all([this.readerStories(),this.loadReaderState()]),code=this.readerCode(),meta=stories.find(story=>story.id===id);
    if(!meta)return this.navigate('library');
    await this.loadDaily?.();
    const story=await this.fetch(`library/reader/${id}/${code}.json`),sentences=storySentences(story),key=`${id}:${code}`,saved=state.positions[key];
    const start=saved&&!saved.done?Math.min(saved.sentence,sentences.length-1):0;
    this.rd={id,key,meta,story,sentences,code,pos:{sentence:start,char:saved&&!saved.done?saved.char||0:0},playing:false,version:0,sheet:null,speed:state.settings.speed||1,seen:seenWords(this.daily,code)};
    this.renderReader();
  },

  renderReader(){
    const rd=this.rd,state=this.readerState,lang=esc(this.definition.htmlLang),marks=state.settings.marks,translation=state.settings.translation;
    const word=(s,token)=>{const isNew=marks&&isNewWord(token,rd.seen,rd.code),saved=isSavedWord(this.daily,token.text);return`<span class="rd-w${isNew?' rd-new':''}${saved?' rd-saved':''}" data-rd-word data-s="${s.index}" data-k="${token.start}">${esc(token.text)}</span>`;};
    const sentence=s=>`<span class="rd-s${/^[«„“"「『]/.test(s.text)?' rd-dlg':''}" data-rd-s="${s.index}">${s.tokens.map(token=>token.word?word(s,token):esc(token.text)).join('')}</span>${translation?`<span class="rd-tr">${esc(s.translation)}</span>`:''} `;
    const paragraphs=[];for(const s of rd.sentences){const key=`${s.chapter}:${s.paragraph}`;if(paragraphs.at(-1)?.key!==key)paragraphs.push({key,sentences:[]});paragraphs.at(-1).sentences.push(s);}
    const body=paragraphs.map(p=>`<p class="rd-p${translation?' with-tr':''}" lang="${lang}">${p.sentences.map(sentence).join('')}</p>`).join('');
    this.shell(`<section class="rd-reader"><header class="rd-top"><button data-rd-action="close" aria-label="Volver a la Biblioteca">${ui('close')}</button><div><strong lang="${lang}">${esc(rd.story.title)}</strong><small>${esc(rd.meta.titleEs)} · ${esc(rd.meta.author)} · ${esc(rd.story.level)}</small></div><button data-rd-action="settings" aria-label="Opciones de lectura" class="rd-aa">Aa</button></header><div class="rd-options" hidden><label><input type="checkbox" data-rd-setting="translation" ${translation?'checked':''}> Traducción bajo cada frase</label><label><input type="checkbox" data-rd-setting="marks" ${marks?'checked':''}> Subrayar palabras que no viste en tus clases</label><label class="rd-voice">Voz <select data-rd-voice></select><button data-rd-action="try-voice">Probar</button></label><small class="rd-voice-note"></small></div><article class="rd-text">${body}<div class="rd-end" hidden></div></article><div class="rd-sheet" hidden></div><footer class="rd-player"><div class="rd-progress"><i></i></div><div class="rd-controls"><button data-rd-action="prev" aria-label="Frase anterior">${ui('prev')}</button><button class="rd-play primary" data-rd-action="play" aria-label="Reproducir">${ui('play',{size:26})}</button><button data-rd-action="next" aria-label="Frase siguiente">${ui('next')}</button><button class="rd-speed" data-rd-action="speed" aria-label="Velocidad">${rd.speed}×</button></div></footer></section>`,'Biblioteca');
    this.root.querySelectorAll('[data-rd-setting]').forEach(input=>input.addEventListener('change',()=>this.readerSetting(input.dataset.rdSetting,input.checked)));
    this.root.querySelector('[data-rd-voice]')?.addEventListener('change',event=>{const playing=rd.playing;this.readerState.settings.voices={...(this.readerState.settings.voices||{}),[rd.code]:event.target.value};this.saveReaderState();if(playing)this.rdSpeak(rd.pos.sentence,rd.pos.char);});
    this.rdVoiceOptions();
    // Las voces se cargan tarde en algunos navegadores.
    if(window.speechSynthesis&&!this.rdVoicesHooked){this.rdVoicesHooked=true;window.speechSynthesis.addEventListener?.('voiceschanged',()=>{if(this.rd)this.rdVoiceOptions();});}
    this.rdMark();
    this.root.querySelector(`[data-rd-s="${rd.pos.sentence}"]`)?.scrollIntoView({block:'center'});
  },

  async readerSetting(name,value){this.readerState.settings[name]=value;await this.saveReaderState();const playing=this.rd.playing;this.rdPause();this.renderReader();this.root.querySelector('.rd-options').hidden=false;if(playing)this.rdSpeak(this.rd.pos.sentence,this.rd.pos.char);},

  // ── Voz ─────────────────────────────────────────────────────────────
  // La voz que elegiste en «Aa»; si no elegiste ninguna, la de mejor calidad (Superior > Mejorada > Básica).
  rdVoice(){const chosen=this.readerState?.settings?.voices?.[this.rd.code],voices=voicesFor(this.rd.code);return voices.find(voice=>voice.voiceURI===chosen)||pickVoice(this.rd.code,{voices});},
  rdVoiceOptions(){
    const select=this.root.querySelector('[data-rd-voice]');if(!select)return;
    const current=this.rdVoice(),voices=voiceChoices(this.rd.code,{chosen:current?.voiceURI});
    select.innerHTML=voices.length?voices.map(voice=>`<option value="${esc(voice.voiceURI)}" ${voice.voiceURI===current?.voiceURI?'selected':''}>${esc(voice.name.replace(/\s*\((superior|premium|mejorada|enhanced|optimizada)\)/i,""))} · ${voiceQualityLabel(voice)}</option>`).join(''):'<option>No hay voces para este idioma</option>';
    const best=voicesFor(this.rd.code)[0];
    const note=this.root.querySelector('.rd-voice-note');
    if(note)note.textContent=!voices.length?'Descarga una voz en Ajustes › Accesibilidad › Contenido leído › Voces.':voiceQualityLabel(best)==='Superior'?'':`La mejor que encuentro es «${voiceQualityLabel(best)}». Si descargas la versión Superior en Ajustes › Accesibilidad › Contenido leído › Voces, aparecerá aquí.`;
  },
  rdUtterance(text){
    const utterance=new SpeechSynthesisUtterance(text),voice=this.rdVoice();
    utterance.lang=voice?.lang||speechLangFor(this.rd.code);if(voice)utterance.voice=voice;
    utterance.rate=Math.min(2,Math.max(.5,Number(this.ttsRate||1)*this.rd.speed));
    return utterance;
  },
  rdSpeak(index,offset=0){
    const rd=this.rd,synth=window.speechSynthesis;
    if(!synth)return this.showToast?.('Este navegador no tiene voz sintetizada.');
    if(index>=rd.sentences.length)return this.rdFinish();
    const sentence=rd.sentences[Math.max(0,index)],version=++rd.version,text=sentence.text.slice(offset);
    synth.cancel();
    rd.pos={sentence:sentence.index,char:offset};rd.playing=true;this.rdCloseSheet();this.rdMark();this.rdSave();
    const utterance=this.rdUtterance(text);
    utterance.onboundary=event=>{
      if(version!==rd.version||(event.name&&event.name!=='word'))return;
      const token=tokenAt(sentence.tokens,event.charIndex+offset);
      if(token){rd.pos.char=token.start;this.rdWord(sentence.index,token.start);}
    };
    // Si la voz no suena (sin voces o sin audio), la frase «termina» al instante: no recorrer el cuento de golpe.
    const started=Date.now();
    utterance.onend=()=>{
      if(version!==rd.version||!rd.playing)return;
      if(Date.now()-started<150&&text.trim().length>8){rd.failures=(rd.failures||0)+1;if(rd.failures>=2){rd.playing=false;rd.failures=0;this.rdMark();return this.showToast?.('La voz del dispositivo no está respondiendo. Revisa el volumen o prueba en otro navegador.');}}else rd.failures=0;
      setTimeout(()=>{if(version===rd.version&&rd.playing)this.rdSpeak(sentence.index+1,0);},SENTENCE_GAP);
    };
    utterance.onerror=event=>{if(version!==rd.version||['interrupted','canceled'].includes(event.error))return;rd.playing=false;this.rdMark();};
    synth.speak(utterance);
  },
  rdPause(){const rd=this.rd;if(!rd)return;rd.version++;rd.playing=false;window.speechSynthesis?.cancel();this.rdMark();this.rdSave();},
  rdSpeakWord(text){const synth=window.speechSynthesis;if(!synth)return;this.rd.version++;this.rd.playing=false;synth.cancel();synth.speak(this.rdUtterance(text));this.rdMark();},

  // ── Pantalla ────────────────────────────────────────────────────────
  rdMark(){
    const rd=this.rd,root=this.root;if(!root.querySelector('.rd-reader'))return;
    root.querySelectorAll('.rd-s.on').forEach(node=>node.classList.remove('on'));
    root.querySelector(`[data-rd-s="${rd.pos.sentence}"]`)?.classList.add('on');
    this.rdWord(rd.pos.sentence,rd.pos.char,false);
    const play=root.querySelector('.rd-play');
    if(play){play.innerHTML=ui(rd.playing?'pause':'play',{size:26});play.setAttribute('aria-label',rd.playing?'Pausar':'Reproducir');}
    const bar=root.querySelector('.rd-progress i');if(bar)bar.style.width=`${Math.round(rd.pos.sentence/Math.max(1,rd.sentences.length-1)*100)}%`;
    const speed=root.querySelector('.rd-speed');if(speed)speed.textContent=`${rd.speed}×`;
  },
  rdWord(sentence,start,scroll=true){
    this.root.querySelectorAll('.rd-w.on').forEach(node=>node.classList.remove('on'));
    const node=this.root.querySelector(`[data-s="${sentence}"][data-k="${start}"]`);
    if(!node)return;
    node.classList.add('on');
    if(scroll){const box=node.getBoundingClientRect(),limit=window.innerHeight-(this.root.querySelector('.rd-player')?.offsetHeight||120)-40;if(box.bottom>limit||box.top<60)node.scrollIntoView({block:'center',behavior:'smooth'});}
  },
  rdToken(sentence,start){return this.rd.sentences[sentence]?.tokens.find(token=>token.word&&token.start===start)||null;},
  rdOpenSheet(sentence,start){
    const rd=this.rd,token=this.rdToken(sentence,start),s=rd.sentences[sentence];if(!token)return;
    rd.sheet={sentence,start,full:false};
    const sheet=this.root.querySelector('.rd-sheet'),lang=esc(this.definition.htmlLang),saved=isSavedWord(this.daily,token.text);
    sheet.innerHTML=`<div class="rd-sheet-head"><div><strong lang="${lang}">${esc(token.text)}</strong>${token.lemma&&token.lemma!==token.text?`<small lang="${lang}">${esc(token.lemma)}</small>`:''}</div><button data-rd-action="report" class="rd-report" aria-label="Avisar de un error en esta frase" title="Avisar de un error">⚠</button></div><p class="rd-meaning">${esc(token.meaning||'—')}</p>${token.prefix?`<p class="rd-prefix"><b lang="${lang}">${esc(token.prefix.text)}</b> = ${esc(token.prefix.meaning)}</p>`:''}<div class="rd-sheet-actions"><button data-rd-action="say" aria-label="Oír la palabra">${ui('sound')}</button><button class="rd-save ${saved?'saved':''}" data-rd-action="save">${saved?'✓ Guardada':'Guardar'}</button><button data-rd-action="sentence">Ver frase</button></div><div class="rd-full" hidden><p lang="${lang}">${esc(s.text)}</p><p class="rd-full-es">${esc(s.translation)}</p></div><p class="rd-hint">Toca la palabra otra vez para seguir escuchando desde ahí.</p>`;
    sheet.hidden=false;
    this.root.querySelectorAll('.rd-w.picked').forEach(node=>node.classList.remove('picked'));
    this.root.querySelector(`[data-s="${sentence}"][data-k="${start}"]`)?.classList.add('picked');
  },
  rdCloseSheet(){const rd=this.rd;if(rd)rd.sheet=null;const sheet=this.root.querySelector('.rd-sheet');if(sheet)sheet.hidden=true;this.root.querySelectorAll('.rd-w.picked').forEach(node=>node.classList.remove('picked'));},
  rdSave(){
    const rd=this.rd,state=this.readerState;if(!rd||!state)return;
    const old=state.positions[rd.key]||{};
    state.positions[rd.key]={...old,sentence:rd.pos.sentence,char:rd.pos.char,total:rd.sentences.length,done:old.done&&rd.pos.sentence===0?true:false,updatedAt:new Date().toISOString()};
    clearTimeout(this.rdSaveTimer);this.rdSaveTimer=setTimeout(()=>this.saveReaderState(),400);
  },
  rdFinish(){
    const rd=this.rd;rd.playing=false;rd.version++;
    rd.pos={sentence:0,char:0};
    this.readerState.positions[rd.key]={sentence:0,char:0,total:rd.sentences.length,done:true,updatedAt:new Date().toISOString()};
    this.saveReaderState();this.rdMark();
    const savedHere=(this.daily?.library||[]).filter(item=>item.story===rd.key).length,end=this.root.querySelector('.rd-end');
    if(end){end.hidden=false;end.innerHTML=`<strong>Terminaste el cuento</strong><p>${storyWordCount(rd.story)} palabras leídas y escuchadas.${savedHere?` Guardaste ${savedHere} ${savedHere===1?'palabra':'palabras'} para el repaso.`:''}</p><div><button data-rd-action="again">Leer otra vez</button><button class="primary" data-rd-action="close">Volver a la Biblioteca</button></div>`;end.scrollIntoView({block:'center',behavior:'smooth'});}
  },
  async rdToggleSave(){
    const rd=this.rd,sheet=rd.sheet;if(!sheet)return;
    const token=this.rdToken(sheet.sentence,sheet.start),s=rd.sentences[sheet.sentence];
    await this.loadDaily?.();
    const saved=isSavedWord(this.daily,token.text);
    this.daily=saved?removeLibraryWord(this.daily,token.text):saveLibraryWord(this.daily,{target:token.text,meaning:token.meaning,lemma:token.lemma,context:s.text,contextMeaning:s.translation,story:rd.key});
    await this.saveDaily?.();
    const button=this.root.querySelector('.rd-save');if(button){button.classList.toggle('saved',!saved);button.textContent=saved?'Guardar':'✓ Guardada';}
    this.root.querySelectorAll('[data-rd-word]').forEach(node=>{const t=this.rdToken(Number(node.dataset.s),Number(node.dataset.k));if(t&&t.text.toLowerCase()===token.text.toLowerCase())node.classList.toggle('rd-saved',!saved);});
    if(!saved){const later=this.daily.library.at(-1);if(later?.from!==later?.saved)this.showToast?.(`Hoy ya guardaste ${LIBRARY_PER_DAY}: esta entra al repaso un día después.`);}
  },
  async rdReport(){
    const rd=this.rd,s=rd.sentences[rd.sheet?.sentence];if(!s)return;
    const state=this.readerState;state.reports=state.reports||[];
    if(!state.reports.some(item=>item.lang===rd.code&&item.text===s.text))state.reports.push({story:rd.id,storyTitle:rd.story.title,lang:rd.code,sentence:s.index,text:s.text,date:new Date().toISOString().slice(0,10)});
    await this.saveReaderState();
    this.showToast?.('Frase marcada. La verás en la Biblioteca para pasármela.');
  },

  handleClick(event){
    const open=event.target.closest('[data-rd-open]');
    if(open){location.hash=`#/${this.definition.slug}/library/${encodeURIComponent(open.dataset.rdOpen)}`;return;}
    if(!this.rd||!this.root.querySelector('.rd-reader'))return original.handleClick.call(this,event);
    const rd=this.rd,wordNode=event.target.closest('[data-rd-word]'),action=event.target.closest('[data-rd-action]');
    if(wordNode){
      const sentence=Number(wordNode.dataset.s),start=Number(wordNode.dataset.k);
      if(rd.sheet&&rd.sheet.sentence===sentence&&rd.sheet.start===start)return this.rdSpeak(sentence,start);
      if(rd.playing)this.rdPause();
      rd.pos={sentence,char:start};this.rdMark();this.rdSave();
      return this.rdOpenSheet(sentence,start);
    }
    if(!action){if(rd.sheet&&!event.target.closest('.rd-sheet'))this.rdCloseSheet();return;}
    const name=action.dataset.rdAction;
    if(name==='play')return rd.playing?this.rdPause():this.rdSpeak(rd.pos.sentence,rd.pos.char);
    if(name==='prev'||name==='next'){const target=Math.max(0,Math.min(rd.sentences.length-1,rd.pos.sentence+(name==='next'?1:-1)));if(rd.playing)return this.rdSpeak(target,0);rd.pos={sentence:target,char:0};this.rdMark();this.rdSave();this.root.querySelector(`[data-rd-s="${target}"]`)?.scrollIntoView({block:'center',behavior:'smooth'});return;}
    if(name==='speed'){rd.speed=SPEEDS[(SPEEDS.indexOf(rd.speed)+1)%SPEEDS.length];this.readerState.settings.speed=rd.speed;this.saveReaderState();this.rdMark();if(rd.playing)this.rdSpeak(rd.pos.sentence,rd.pos.char);return;}
    if(name==='settings'){const box=this.root.querySelector('.rd-options');box.hidden=!box.hidden;return;}
    if(name==='close'){this.rdPause();this.rd=null;return this.navigate('library');}
    if(name==='again'){this.root.querySelector('.rd-end').hidden=true;return this.rdSpeak(0,0);}
    if(name==='try-voice'){event.preventDefault();return this.rdSpeakWord(rd.sentences[rd.pos.sentence]?.text||rd.story.title);}
    if(name==='say'){const token=this.rdToken(rd.sheet.sentence,rd.sheet.start);return this.rdSpeakWord(token.text);}
    if(name==='save')return this.rdToggleSave();
    if(name==='sentence'){const full=this.root.querySelector('.rd-full');full.hidden=!full.hidden;action.textContent=full.hidden?'Ver frase':'Ocultar frase';return;}
    if(name==='report')return this.rdReport();
  },

  async renderRoute(){
    const match=this.active&&location.hash.match(readerRoute(this.definition.slug));
    if(!this.readerChecked){this.readerChecked=true;this.readerHasStories=(await this.readerStories()).length>0;}
    if(!match){if(this.rd){this.rdPause();this.rd=null;}return original.renderRoute.call(this);}
    this.root.className='japanese-guided-course guided-course';
    this.root.style.setProperty('--jp-orange',this.definition.accent);
    if(!this.rd||this.rd.id!==decodeURIComponent(match[1]||'')){this.rdPause?.();this.rd=null;this.root.innerHTML='<div class="jp-loading compact"><i></i></div>';}
    await this.loadDaily?.();
    await(match[1]?this.openStory(decodeURIComponent(match[1])):this.renderLibrary());
    if(!match[1])window.scrollTo({top:document.querySelector('main')?.offsetTop||0,behavior:'auto'});
  },
  stop(){if(this.rd){this.rdPause();this.rd=null;}return original.stop.call(this);},
});
