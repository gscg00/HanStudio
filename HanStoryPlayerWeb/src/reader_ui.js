// Biblioteca al estilo LingQ: cuentos de dominio público adaptados por HanStudio y textos
// que pegas tú. Se leen por páginas (unas 120 palabras) y capítulos. Cada palabra tiene su
// estado: azul (nueva), amarillo 1–4 (la estás aprendiendo y entra al repaso) o sin color
// (conocida o ignorada). Al pasar de página, las azules de esa página pasan a conocidas.
// La voz es la del sistema: mientras suena se resalta la palabra; al tocar una palabra se
// pausa y se ve su significado; al tocarla otra vez sigue desde ahí.
import{JapaneseCourseApp}from'./japanese_course_app.js';
import{pickVoice,speechLangFor,voicesFor,voiceChoices,voiceQualityLabel,speakSafely,stopSpeech,voiceKey,voiceLabel}from'./voices.js';
import{storySentences,storyWordCount,seenWords,saveLibraryWord,removeLibraryWord,isSavedWord,tokenAt,normWord,LIBRARY_PER_DAY,
  tokenStatus,statusClass,setWordStatus,storyStats,vocabularyCounts,undoFinish,markKnown,importedStory,newImport,IMPORT_MAX,
  paginate,pageOf,chapterList,pageNewKeys,KNOWN,IGNORED,READER_LEVELS,LEVEL_NAMES,REREADS,levelLocks,readsOf}from'./reader_logic.js';
import{ui}from'./ui_icons.js';

const esc=value=>String(value??'').replace(/[&<>'"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));
const proto=JapaneseCourseApp.prototype,original={renderRoute:proto.renderRoute,handleClick:proto.handleClick,sectionSwitch:proto.sectionSwitch,stop:proto.stop};
const readerRoute=slug=>new RegExp(`^#/${slug}/library(?:/([^/?]+))?`);
const SPEEDS=[.75,1,1.25];
const SENTENCE_GAP=250;
const STATUS_HELP={new:'Nueva para ti',1:'1 · nueva, la estoy viendo',2:'2 · la reconozco',3:'3 · casi la sé',4:'4 · la sé, falta fijarla',[KNOWN]:'La sé',[IGNORED]:'Ignorada (nombre propio, etc.)'};
// Diccionarios externos para los textos importados (que no traen glosario).
const WORDREFERENCE={fr:'fres',it:'ites',pt:'ptes',en:'enes'};
let indexCache=null;
const storyCache=new Map();

const loadIndex=app=>indexCache??=app.fetch('library/reader/index.json').catch(()=>({stories:[]}));
const CATEGORIES={cuento:'Cuento',mito:'Mitología',animales:'Animales',clasico:'Clásico'};
const SERIES={nordicos:'Mitos nórdicos'};
const savedKeys=daily=>new Set((daily?.library||[]).map(item=>normWord(item.target)));

Object.assign(proto,{
  readerCode(){return this.definition.languageCode||this.definition.htmlLang;},
  readerRecordId(){return`reader:${this.definition.slug}:v1`;},
  async loadReaderState(){
    if(this.readerState)return this.readerState;
    const saved=await this.get('metadata',this.readerRecordId()).catch(()=>null);
    return this.readerState={id:this.readerRecordId(),positions:{},reports:[],words:{},meanings:{},imports:[],...(saved||{}),settings:{translation:false,marks:true,speed:1,autoKnown:true,...(saved?.settings||{})}};
  },
  saveReaderState(){this.readerState.updatedAt=new Date().toISOString();return this.put('metadata',this.readerState).catch(()=>{});},
  async readerStories(){const index=await loadIndex(this),code=this.readerCode();return(index.stories||[]).filter(story=>story.languages?.[code]);},
  readerContext(seen){return{words:this.readerState?.words||{},seen:seen||seenWords(this.daily,this.readerCode()),saved:savedKeys(this.daily),lang:this.readerCode()};},
  async readerStory(id){
    const code=this.readerCode(),imported=id.startsWith('imp-')?(this.readerState.imports||[]).find(item=>item.id===id):null;
    if(imported)return importedStory(imported,code);
    const key=`${id}:${code}`;
    if(!storyCache.has(key))storyCache.set(key,this.fetch(`library/reader/${id}/${code}.json`).catch(error=>{storyCache.delete(key);throw error;}));
    return storyCache.get(key);
  },

  // La pestaña está en todos los idiomas: aunque no haya cuentos, puedes importar textos.
  sectionSwitch(active){
    const html=original.sectionSwitch.call(this,active);
    if(!html.includes('</nav>'))return html;
    return html.replace('</nav>',`<button data-jp-route="library" class="${active==='library'?'active':''}" ${active==='library'?'aria-current="page"':''}>Biblioteca</button></nav>`);
  },

  // ── Estantería ──────────────────────────────────────────────────────
  async renderLibrary(){
    const[stories,state]=await Promise.all([this.readerStories(),this.loadReaderState()]),code=this.readerCode(),lang=esc(this.definition.htmlLang);
    const imports=state.imports||[];
    const position=id=>state.positions[`${id}:${code}`];
    const percent=id=>{const pos=position(id);return pos?.done?100:pos?.total?Math.round(pos.sentence/pos.total*100):0;};
    const titleOf=id=>{const story=stories.find(item=>item.id===id);return story?story.languages[code].title:imports.find(item=>item.id===id)?.title||'';};
    const reading=[...stories.map(story=>story.id),...imports.map(item=>item.id)].filter(id=>percent(id)>0&&percent(id)<100).sort((a,b)=>String(position(b).updatedAt).localeCompare(String(position(a).updatedAt)))[0];
    const cover=(emoji,colors)=>`<span class="rd-cover" style="--rd-a:${esc(colors?.[0]||'#8aa')};--rd-b:${esc(colors?.[1]||'#466')}" aria-hidden="true">${esc(emoji||'📖')}</span>`;
    const bar=id=>{const p=percent(id);return p?`<span class="rd-book-bar"><i style="width:${p}%"></i></span>`:'';};
    const done=id=>percent(id)===100?`<span class="rd-book-done">${ui('check',{size:16})}</span>`:'';
    const locks=levelLocks(stories.map(story=>({id:story.id,title:story.languages[code].title,level:story.languages[code].level,extra:Boolean(story.languages[code].extra||story.extra)})),state.positions,code);
    const reads=id=>readsOf(position(id));
    const readLine=id=>{const n=reads(id);return n?`<small class="rd-reads${n>=REREADS?' ok':''}">${n>=REREADS?`${ui('check',{size:13})} Leído ${n} veces`:`Leído ${n} de ${REREADS} veces`}</small>`:'';};
    const card=(story,locked)=>{const info=story.languages[code],tag=CATEGORIES[story.category||'cuento'];return`<li><button class="rd-book${locked?' locked':''}" ${locked?'disabled aria-disabled="true"':`data-rd-open="${esc(story.id)}"`}>${cover(locked?'🔒':story.cover,story.colors)}<span class="rd-book-text"><span class="rd-tags"><span class="rd-tag rd-tag-${esc(story.category||'cuento')}">${esc(tag)}</span>${info.extra||story.extra?'<span class="rd-tag rd-tag-extra">Extra</span>':''}${story.series?`<span class="rd-tag rd-tag-serie">${esc(SERIES[story.series]||story.series)} · ${story.order}</span>`:''}</span><strong lang="${lang}">${esc(info.title)}</strong><small>${esc(story.titleEs)} · ${esc(story.author)}</small><small>${info.words} palabras</small>${locked?'':`<small class="rd-book-meta" data-rd-meta="${esc(story.id)}"></small>${readLine(story.id)}`}${locked?'':bar(story.id)}</span>${locked?'':done(story.id)}</button></li>`;};
    const shelf=level=>{const own=stories.filter(story=>story.languages[code].level===level).sort((a,b)=>(a.series?1:0)-(b.series?1:0)||(a.order||0)-(b.order||0)),lock=locks[level];if(!own.length)return'';
      const prev=READER_LEVELS[READER_LEVELS.indexOf(level)-1];
      const note=lock.locked&&lock.blockedBy.level!==prev?`<p class="rd-lock-note">${ui('star',{size:15})} Se abre después del nivel ${esc(prev)}.</p>`:lock.locked?`<p class="rd-lock-note">${ui('star',{size:15})} Se abre cuando termines todos los libros ${esc(lock.blockedBy.level)} y leas cada uno ${REREADS} veces. Te faltan: ${lock.blockedBy.missing.map(item=>`«${esc(item.title)}» (${item.reads} de ${REREADS})`).join(', ')}.</p>`:lock.missing.length&&locks[READER_LEVELS[READER_LEVELS.indexOf(level)+1]]?`<p class="rd-level-goal">Para abrir el siguiente nivel, lee ${REREADS} veces cada libro${own.some(story=>story.languages[code].extra)?' (los «Extra» no hacen falta)':''}. Releer es como lo hace LingQ: cada vez entiendes más.</p>`:'';
      return`<section class="rd-level${lock.locked?' locked':''}"><h2 class="rd-shelf">${esc(level)} · ${esc(LEVEL_NAMES[level]||'')}</h2>${note}<ul class="rd-books">${own.map(story=>card(story,lock.locked)).join('')}</ul></section>`;};
    const own=item=>`<li class="rd-own-item"><button class="rd-book" data-rd-open="${esc(item.id)}">${cover('📝',['#9fb4c7','#4a6378'])}<span class="rd-book-text"><strong lang="${lang}">${esc(item.title)}</strong><small>Importado el ${esc(item.created)}</small><small class="rd-book-meta" data-rd-meta="${esc(item.id)}"></small>${bar(item.id)}</span>${done(item.id)}</button><button class="rd-delete" data-rd-lib="delete" data-id="${esc(item.id)}" aria-label="Borrar «${esc(item.title)}»">${ui('close',{size:16})}</button></li>`;
    const pos=reading?position(reading):null;
    const continueCard=reading?`<section class="rd-continue"><div><span>Seguir leyendo</span><strong lang="${lang}">${esc(titleOf(reading))}</strong><small>${pos.pages?`Página ${(pos.page||0)+1} de ${pos.pages} · `:''}${percent(reading)} % leído</small></div><button class="primary" data-rd-open="${esc(reading)}">Seguir ${ui('arrow',{size:18})}</button></section>`:'';
    const counts=vocabularyCounts(state.words,seenWords(this.daily,code),savedKeys(this.daily));
    const reports=(state.reports||[]).filter(item=>item.lang===code);
    const name=this.definition.name.toLowerCase();
    this.shell(`<section class="rd-library">${this.sectionSwitch('library')}
      <div class="rd-head"><h1>Biblioteca</h1><p>Lee por páginas y toca las palabras: <b class="rd-chip rd-st-new">azul</b> = nueva, <b class="rd-chip rd-st-1">amarillo</b> = la estás aprendiendo (entra al repaso de la clase del día, hasta ${LIBRARY_PER_DAY} por día). Al pasar de página, las azules que no tocaste pasan a conocidas.</p></div>
      <div class="rd-stats"><span><b>${counts.known}</b> palabras conocidas</span><span><b>${counts.learning}</b> aprendiendo</span></div>
      ${continueCard}
      ${READER_LEVELS.map(shelf).join('')}
      <div class="rd-shelf-head"><h2 class="rd-shelf">Tus textos</h2><button data-rd-lib="import-toggle">${ui('pencil',{size:16})} Importar un texto</button></div>
      <div class="rd-import" hidden><label>Título <input data-rd-import="title" maxlength="80" placeholder="Por ejemplo: Noticia del día"></label><label>Texto en ${esc(name)} <textarea data-rd-import="text" rows="9" maxlength="${IMPORT_MAX}" lang="${lang}" placeholder="Pega aquí una noticia, una canción, un capítulo… Deja una línea en blanco entre párrafos. Para dividirlo en capítulos, escribe una línea que empiece con # (# Capítulo 2)."></textarea></label><div class="rd-import-actions"><button data-rd-lib="import-toggle">Cancelar</button><button class="primary" data-rd-lib="import-save">Crear lección</button></div><small>Se guarda solo en este dispositivo. Los textos importados no traen significados: escribe el tuyo o búscalo en el diccionario desde la palabra.</small></div>
      ${imports.length?`<ul class="rd-books">${imports.map(own).join('')}</ul>`:'<p class="rd-empty">Todavía no importaste ningún texto.</p>'}
      ${reports.length?`<details class="rd-reports"><summary>Frases que marcaste con un posible error (${reports.length})</summary><ul>${reports.map(item=>`<li><span lang="${lang}">${esc(item.text)}</span><small>${esc(item.storyTitle)} · ${esc(item.date)}</small></li>`).join('')}</ul><p>Pásamelas para corregirlas.</p></details>`:''}
      <p class="rd-note">Los cuentos los adapta HanStudio con IA a partir de obras de dominio público: pueden tener algún error. La voz es la de tu dispositivo.</p></section>`,'Biblioteca');
    this.rdFillMeta([...stories.filter(story=>!locks[story.languages[code].level]?.locked).map(story=>story.id),...imports.map(item=>item.id)]);
  },
  // Porcentaje de palabras nuevas, capítulos y páginas de cada libro (se calcula después de pintar).
  async rdFillMeta(ids){
    const context=this.readerContext();
    for(const id of ids){
      const story=await this.readerStory(id).catch(()=>null),node=this.root.querySelector(`[data-rd-meta="${CSS.escape(id)}"]`);
      if(!story||!node)continue;
      const sentences=storySentences(story),pages=paginate(sentences,{lang:story.lang}),chapters=chapterList(story,pages),stats=storyStats(sentences,context);
      node.innerHTML=`<b class="rd-pct${stats.percentNew>25?' high':''}">${stats.percentNew} % nuevas</b> · ${chapters.length>1?`${chapters.length} capítulos · `:''}${pages.length} ${pages.length===1?'página':'páginas'}`;
    }
  },
  async rdImport(){
    const title=this.root.querySelector('[data-rd-import="title"]')?.value,text=this.root.querySelector('[data-rd-import="text"]')?.value;
    const item=newImport({title,text});
    if(!item)return this.showToast?.('Pega primero el texto.');
    this.readerState.imports=[...(this.readerState.imports||[]),item];
    await this.saveReaderState();
    location.hash=`#/${this.definition.slug}/library/${item.id}`;
  },
  async rdDeleteImport(id){
    const item=(this.readerState.imports||[]).find(entry=>entry.id===id);
    if(!item||!window.confirm(`¿Borrar «${item.title}»? Las palabras que marcaste se quedan.`))return;
    this.readerState.imports=this.readerState.imports.filter(entry=>entry.id!==id);
    delete this.readerState.positions[`${id}:${this.readerCode()}`];
    await this.saveReaderState();
    this.renderLibrary();
  },

  // ── Lector ──────────────────────────────────────────────────────────
  async openStory(id){
    const[stories,state]=await Promise.all([this.readerStories(),this.loadReaderState()]),code=this.readerCode();
    const imported=(state.imports||[]).find(item=>item.id===id),info=stories.find(story=>story.id===id);
    if(!imported&&!info)return this.navigate('library');
    if(info){const locks=levelLocks(stories.map(story=>({id:story.id,title:story.languages[code].title,level:story.languages[code].level,extra:Boolean(story.languages[code].extra||story.extra)})),state.positions,code);if(locks[info.languages[code].level]?.locked){this.showToast?.('Ese libro todavía está cerrado: termina el nivel anterior.');return this.navigate('library');}}
    await this.loadDaily?.();
    const story=await this.readerStory(id).catch(()=>null);
    if(!story)return this.navigate('library');
    const meta=imported?{titleEs:'Texto importado',author:'Tú'}:{...info,credit:info.languages[code].credit||info.credit};
    const sentences=storySentences(story),pages=paginate(sentences,{lang:code}),key=`${id}:${code}`,saved=state.positions[key];
    const start=saved&&!saved.done?Math.min(saved.sentence,sentences.length-1):0;
    this.rd={id,key,meta,story,sentences,pages,chapters:chapterList(story,pages),page:pageOf(pages,start),code,pos:{sentence:start,char:saved&&!saved.done?saved.char||0:0},playing:false,version:0,sheet:null,speed:state.settings.speed||1,seen:seenWords(this.daily,code),turned:null};
    this.renderReader();
  },
  rdCtx(){return this.readerContext(this.rd.seen);},

  renderReader(){
    const rd=this.rd,state=this.readerState,lang=esc(this.definition.htmlLang),{translation,marks,autoKnown}=state.settings;
    const sub=[rd.meta.titleEs,rd.meta.author,rd.story.level].filter(Boolean).map(esc).join(' · ');
    const chapters=rd.chapters.length>1||rd.pages.length>1?`<div class="rd-chapters" hidden><strong>Capítulos</strong><ol>${rd.chapters.map(chapter=>`<li><button data-rd-action="chapter" data-page="${chapter.firstPage}"><span>${esc(chapter.title)}</span><small>${chapter.pages} ${chapter.pages===1?'página':'páginas'} · ${chapter.words} palabras</small></button></li>`).join('')}</ol><p>Para un día, un capítulo es una buena medida.</p></div>`:'';
    this.shell(`<section class="rd-reader"><header class="rd-top"><button data-rd-action="close" aria-label="Volver a la Biblioteca">${ui('close')}</button><div><strong lang="${lang}">${esc(rd.story.title)}</strong><small class="rd-where"></small></div>${chapters?`<button data-rd-action="chapters" aria-label="Capítulos">${ui('list')}</button>`:''}<button data-rd-action="settings" aria-label="Opciones de lectura" class="rd-aa">Aa</button></header>
      <div class="rd-options" hidden><small>${sub}</small>${rd.meta.credit?`<small class="rd-credit">${esc(rd.meta.credit.text)}${rd.meta.credit.license?` · ${esc(rd.meta.credit.license)}`:''}${rd.meta.credit.url?` · <a href="${esc(rd.meta.credit.url)}" target="_blank" rel="noopener">fuente</a>`:''}</small>`:''}<label><input type="checkbox" data-rd-setting="translation" ${translation?'checked':''}> Traducción bajo cada frase</label><label><input type="checkbox" data-rd-setting="marks" ${marks?'checked':''}> Colorear palabras nuevas (azul) y en aprendizaje (amarillo)</label><label><input type="checkbox" data-rd-setting="autoKnown" ${autoKnown?'checked':''}> Al pasar de página, las azules pasan a conocidas</label><label class="rd-voice">Voz <select data-rd-voice></select><button data-rd-action="try-voice">Probar</button></label><small class="rd-voice-note"></small></div>
      ${chapters}<article class="rd-text"></article><div class="rd-sheet" hidden></div>
      <footer class="rd-player"><div class="rd-progress"><i></i></div><div class="rd-controls"><button data-rd-action="prev" aria-label="Frase anterior">${ui('prev')}</button><button class="rd-play primary" data-rd-action="play" aria-label="Reproducir">${ui('play',{size:26})}</button><button data-rd-action="next" aria-label="Frase siguiente">${ui('next')}</button><button class="rd-speed" data-rd-action="speed" aria-label="Velocidad">${rd.speed}×</button></div></footer></section>`,'Biblioteca');
    this.root.querySelectorAll('[data-rd-setting]').forEach(input=>input.addEventListener('change',()=>this.readerSetting(input.dataset.rdSetting,input.checked)));
    this.root.querySelector('[data-rd-voice]')?.addEventListener('change',event=>{const playing=rd.playing;rd.voiceFailed=false;this.readerState.settings.voices={...(this.readerState.settings.voices||{}),[rd.code]:event.target.value};this.saveReaderState();if(playing)this.rdSpeak(rd.pos.sentence,rd.pos.char);});
    this.rdVoiceOptions();
    // Las voces se cargan tarde en algunos navegadores.
    if(window.speechSynthesis&&!this.rdVoicesHooked){this.rdVoicesHooked=true;window.speechSynthesis.addEventListener?.('voiceschanged',()=>{if(this.rd)this.rdVoiceOptions();});}
    // Flechas del teclado para pasar de página.
    if(!this.rdKeysHooked){this.rdKeysHooked=true;document.addEventListener('keydown',event=>{if(!this.rd||!this.root.querySelector('.rd-reader')||event.target.closest?.('input,textarea,select')||event.altKey||event.metaKey||event.ctrlKey)return;if(event.key==='ArrowRight'){event.preventDefault();this.rdGoPage(this.rd.page+1);}if(event.key==='ArrowLeft'){event.preventDefault();this.rdGoPage(this.rd.page-1);}});}
    this.rdRenderPage();
    this.root.querySelector(`[data-rd-s="${rd.pos.sentence}"]`)?.scrollIntoView({block:'center'});
  },
  // Solo se pinta la página actual.
  rdRenderPage(){
    const rd=this.rd,state=this.readerState,lang=esc(this.definition.htmlLang),{translation,marks}=state.settings,page=rd.pages[rd.page],ctx=this.rdCtx();
    const chapter=rd.chapters.find(item=>item.index===page.chapter),firstOfChapter=chapter&&chapter.firstPage===rd.page&&rd.chapters.length>1;
    const word=(s,token)=>{const cls=marks?statusClass(tokenStatus(token,ctx)):'';return`<span class="rd-w${cls?` ${cls}`:''}" data-rd-word data-s="${s.index}" data-k="${token.start}">${esc(token.text)}</span>`;};
    const sentence=s=>`<span class="rd-s${/^[«„“"「『]/.test(s.text)?' rd-dlg':''}" data-rd-s="${s.index}">${s.tokens.map(token=>token.word?word(s,token):esc(token.text)).join('')}</span>${translation&&s.translation?`<span class="rd-tr">${esc(s.translation)}</span>`:''} `;
    const own=rd.sentences.slice(page.from,page.to+1),paragraphs=[];
    for(const s of own){const key=`${s.chapter}:${s.paragraph}`;if(paragraphs.at(-1)?.key!==key)paragraphs.push({key,sentences:[]});paragraphs.at(-1).sentences.push(s);}
    const last=rd.page===rd.pages.length-1,turned=rd.turned?.page===rd.page&&rd.turned.keys.length;
    const text=this.root.querySelector('.rd-text');
    text.innerHTML=`${turned?`<p class="rd-turned">${rd.turned.keys.length} ${rd.turned.keys.length===1?'palabra azul de la página anterior pasó':'palabras azules de la página anterior pasaron'} a conocidas. <button data-rd-action="undo-turn">Deshacer</button></p>`:''}${firstOfChapter?`<h2 class="rd-chapter-title">${esc(chapter.title)}</h2>`:''}${paragraphs.map(p=>`<p class="rd-p${translation?' with-tr':''}" lang="${lang}">${p.sentences.map(sentence).join('')}</p>`).join('')}
      <nav class="rd-pager" aria-label="Páginas"><button data-rd-action="page-prev" ${rd.page?'':'disabled'} aria-label="Página anterior">${ui('chevron',{size:18})}</button><span>Página ${rd.page+1} de ${rd.pages.length}</span>${last?`<button class="primary rd-finish" data-rd-action="finish">Terminé ${ui('check',{size:18})}</button>`:`<button class="primary" data-rd-action="page-next" aria-label="Página siguiente">${ui('chevron',{size:18})}</button>`}</nav><div class="rd-end" hidden></div>`;
    const where=this.root.querySelector('.rd-where');if(where)where.textContent=`${rd.chapters.length>1&&chapter?`${chapter.title} · `:''}Página ${rd.page+1} de ${rd.pages.length}`;
    this.root.querySelectorAll('[data-rd-action="chapter"]').forEach(button=>button.classList.toggle('active',rd.chapters.find(item=>item.firstPage===Number(button.dataset.page))?.index===page.chapter));
    this.rdMark();
  },
  // Pasar de página. Hacia adelante, las azules de la página que dejas pasan a conocidas.
  async rdGoPage(target,{keepPlaying=false,sentence=null}={}){
    const rd=this.rd;if(!rd||target<0||target>=rd.pages.length||target===rd.page)return;
    if(!keepPlaying&&rd.playing)this.rdPause();
    rd.turned=null;
    if(target===rd.page+1&&this.readerState.settings.autoKnown){
      const keys=pageNewKeys(rd.sentences,rd.pages[rd.page],this.rdCtx());
      if(keys.length){Object.assign(this.readerState,markKnown(this.readerState,keys));rd.turned={page:target,keys};this.saveReaderState();}
    }
    rd.page=target;
    const first=sentence??rd.pages[target].from;
    rd.pos={sentence:first,char:0};this.rdCloseSheet();this.rdRenderPage();this.rdSave();
    if(!keepPlaying)this.root.querySelector('.rd-reader')?.scrollIntoView({block:'start'});
  },

  async readerSetting(name,value){this.readerState.settings[name]=value;await this.saveReaderState();const playing=this.rd.playing;this.rdPause();this.renderReader();this.root.querySelector('.rd-options').hidden=false;if(playing)this.rdSpeak(this.rd.pos.sentence,this.rd.pos.char);},

  // ── Voz ─────────────────────────────────────────────────────────────
  // La voz que elegiste en «Aa»; si no elegiste ninguna, la de mejor calidad (Superior > Mejorada > Básica).
  rdVoice(voices=voicesFor(this.rd.code)){const chosen=this.readerState?.settings?.voices?.[this.rd.code];return voices.find(voice=>voiceKey(voice,voices)===chosen)||pickVoice(this.rd.code,{voices});},
  rdVoiceOptions(){
    const select=this.root.querySelector('[data-rd-voice]');if(!select)return;
    const all=voicesFor(this.rd.code),current=this.rdVoice(all),voices=voiceChoices(this.rd.code,{voices:all,chosen:current?voiceKey(current,all):''});
    select.innerHTML=voices.length?voices.map(voice=>`<option value="${esc(voiceKey(voice,all))}" ${voice===current?'selected':''}>${esc(voiceLabel(voice,voices))}</option>`).join(''):'<option>No hay voces para este idioma</option>';
    const best=voicesFor(this.rd.code)[0];
    const note=this.root.querySelector('.rd-voice-note');
    const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    if(note)note.textContent=!voices.length?'Descarga una voz en Ajustes › Accesibilidad › Contenido leído › Voces.':voiceQualityLabel(best)==='Superior'?'':`La mejor que encuentro es «${voiceQualityLabel(best)}». Si descargas la versión Superior en Ajustes › Accesibilidad › Contenido leído › Voces, aparecerá aquí.`;
    // En iPhone la voz de las páginas web se calla con el modo silencio.
    if(note&&ios)note.textContent=`${note.textContent} Si no se oye nada, quita el modo silencio.`.trim();
    // En iPhone las voces pueden llegar sin nombre propio: escucha cada una con «Probar».
    // Los datos que da el navegador, por si hace falta revisarlos.
    if(note&&ios&&all.some(voice=>all.filter(item=>item.name===voice.name).length>1)){
      note.textContent='En iPhone el navegador no da el nombre ni la calidad de cada voz: elige una y tócale «Probar» para oírla. Si no se oye nada, quita el modo silencio.';
      this.root.querySelector('.rd-voice-data')?.remove();
      note.insertAdjacentHTML('afterend',`<details class="rd-voice-data"><summary>Datos de las voces</summary><small>${all.map((voice,index)=>`${index+1}. ${esc(voice.name)} · ${esc(voice.voiceURI)} · ${esc(voice.lang)}${voice.localService?'':' · en línea'}${voice.default?' · por defecto':''}`).join('<br>')}</small></details>`);
    }
  },
  rdUtterance(text){
    // Si la voz elegida no suena en este dispositivo, se usa la del idioma.
    const utterance=new SpeechSynthesisUtterance(text),voice=this.rd.voiceFailed?null:this.rdVoice();
    utterance.lang=voice?.lang||speechLangFor(this.rd.code);if(voice)utterance.voice=voice;
    utterance.rate=Math.min(2,Math.max(.5,Number(this.ttsRate||1)*this.rd.speed));
    return utterance;
  },
  rdSpeak(index,offset=0){
    const rd=this.rd,synth=window.speechSynthesis;
    if(!synth)return this.showToast?.('Este navegador no tiene voz sintetizada.');
    if(index>=rd.sentences.length)return this.rdFinish();
    const sentence=rd.sentences[Math.max(0,index)],version=++rd.version,text=sentence.text.slice(offset);
    // La voz pasa de página sola al llegar al final de la página.
    const page=pageOf(rd.pages,sentence.index);
    if(page!==rd.page){rd.playing=true;this.rdGoPage(page,{keepPlaying:true,sentence:sentence.index});}
    rd.pos={sentence:sentence.index,char:offset};rd.playing=true;this.rdCloseSheet();this.rdMark();this.rdSave();
    const utterance=this.rdUtterance(text);
    utterance.onboundary=event=>{
      if(version!==rd.version||(event.name&&event.name!=='word'))return;
      const token=tokenAt(sentence.tokens,event.charIndex+offset);
      if(token){rd.pos.char=token.start;this.rdWord(sentence.index,token.start);}
    };
    // Si la voz no suena (sin voces o sin audio), la frase «termina» al instante: no recorrer el texto de golpe.
    const started=Date.now();
    utterance.onend=()=>{
      if(version!==rd.version||!rd.playing)return;
      if(Date.now()-started<150&&text.trim().length>8&&utterance.voice&&!rd.voiceFailed){rd.voiceFailed=true;return this.rdSpeak(sentence.index,offset);}
      if(Date.now()-started<150&&text.trim().length>8){rd.failures=(rd.failures||0)+1;if(rd.failures>=2){rd.playing=false;rd.failures=0;this.rdMark();return this.showToast?.('La voz del dispositivo no está respondiendo. Revisa el volumen o prueba en otro navegador.');}}else rd.failures=0;
      setTimeout(()=>{if(version===rd.version&&rd.playing)this.rdSpeak(sentence.index+1,0);},SENTENCE_GAP);
    };
    utterance.onerror=event=>{if(version!==rd.version||['interrupted','canceled'].includes(event.error))return;rd.playing=false;this.rdMark();};
    speakSafely(utterance,{synth});
  },
  rdPause(){const rd=this.rd;if(!rd)return;rd.version++;rd.playing=false;stopSpeech();this.rdMark();this.rdSave();},
  rdSpeakWord(text){const synth=window.speechSynthesis;if(!synth)return;this.rd.version++;this.rd.playing=false;speakSafely(this.rdUtterance(text),{synth});this.rdMark();},

  // ── Pantalla ────────────────────────────────────────────────────────
  rdMark(){
    const rd=this.rd,root=this.root;if(!root.querySelector('.rd-reader'))return;
    root.querySelectorAll('.rd-s.on').forEach(node=>node.classList.remove('on'));
    root.querySelector(`[data-rd-s="${rd.pos.sentence}"]`)?.classList.add('on');
    this.rdWord(rd.pos.sentence,rd.pos.char,false);
    const play=root.querySelector('.rd-play');
    if(play){play.innerHTML=ui(rd.playing?'pause':'play',{size:26});play.setAttribute('aria-label',rd.playing?'Pausar':'Reproducir');}
    const bar=root.querySelector('.rd-progress i');if(bar)bar.style.width=`${Math.round((rd.page+1)/rd.pages.length*100)}%`;
    const speed=root.querySelector('.rd-speed');if(speed)speed.textContent=`${rd.speed}×`;
  },
  rdWord(sentence,start,scroll=true){
    this.root.querySelectorAll('.rd-w.on').forEach(node=>node.classList.remove('on'));
    const node=this.root.querySelector(`[data-s="${sentence}"][data-k="${start}"]`);
    if(!node)return;
    node.classList.add('on');
    if(scroll){const box=node.getBoundingClientRect(),limit=window.innerHeight-(this.root.querySelector('.rd-player')?.offsetHeight||120)-40;if(box.bottom>limit||box.top<60)node.scrollIntoView({block:'center',behavior:'smooth'});}
  },
  // Vuelve a colorear las palabras de la página (tras cambiar un estado).
  rdPaint(){
    if(!this.readerState.settings.marks)return;
    const ctx=this.rdCtx();
    this.root.querySelectorAll('[data-rd-word]').forEach(node=>{const token=this.rdToken(Number(node.dataset.s),Number(node.dataset.k));if(!token)return;node.classList.remove('rd-st-new','rd-st-1','rd-st-2','rd-st-3','rd-st-4');const cls=statusClass(tokenStatus(token,ctx));if(cls)node.classList.add(cls);});
  },
  rdToken(sentence,start){return this.rd.sentences[sentence]?.tokens.find(token=>token.word&&token.start===start)||null;},
  rdMeaning(token){return token.meaning||this.readerState.meanings?.[token.key]||(this.daily?.library||[]).find(item=>normWord(item.target)===normWord(token.text))?.meaning||'';},
  rdOpenSheet(sentence,start){
    const rd=this.rd,token=this.rdToken(sentence,start),s=rd.sentences[sentence];if(!token)return;
    rd.sheet={sentence,start};
    const sheet=this.root.querySelector('.rd-sheet'),lang=esc(this.definition.htmlLang),status=tokenStatus(token,this.rdCtx()),meaning=this.rdMeaning(token);
    const q=encodeURIComponent(token.lemma||token.text),wr=WORDREFERENCE[rd.code];
    const links=[wr&&`<a href="https://www.wordreference.com/${wr}/${q}" target="_blank" rel="noopener">WordReference</a>`,rd.code==='ko'&&`<a href="https://korean.dict.naver.com/koesdict/#/search?query=${q}" target="_blank" rel="noopener">Naver</a>`,`<a href="https://translate.google.com/?sl=${esc(rd.code)}&tl=es&text=${q}&op=translate" target="_blank" rel="noopener">Google Traductor</a>`].filter(Boolean).join('');
    const button=(value,label,title)=>`<button data-rd-action="status" data-status="${value}" class="rd-status-${value}${status===value?' active':''}" title="${esc(title)}" aria-pressed="${status===value}">${label}</button>`;
    sheet.innerHTML=`<div class="rd-sheet-head"><div><strong lang="${lang}">${esc(token.text)}</strong>${token.lemma&&token.lemma!==token.text?`<small lang="${lang}">${esc(token.lemma)}</small>`:''}</div><button data-rd-action="say" aria-label="Oír la palabra">${ui('sound')}</button></div>
      ${token.meaning?`<p class="rd-meaning">${esc(token.meaning)}</p>`:`<label class="rd-own-meaning">Significado <input data-rd-meaning value="${esc(meaning)}" placeholder="Escribe lo que significa"></label>`}
      ${token.prefix?`<p class="rd-prefix"><b lang="${lang}">${esc(token.prefix.text)}</b> = ${esc(token.prefix.meaning||'—')}</p>`:''}
      <div class="rd-status" role="group" aria-label="¿Qué tanto la conoces?">${[1,2,3,4].map(value=>button(value,value,STATUS_HELP[value])).join('')}${button(KNOWN,ui('check',{size:18}),'La sé')}${button(IGNORED,'Ignorar',STATUS_HELP[IGNORED])}</div>
      <p class="rd-status-note">${esc(STATUS_HELP[status]??'')}${status>=1&&status<=4?' · está en tu repaso':''}</p>
      <div class="rd-sheet-actions"><button data-rd-action="sentence">Ver frase</button>${links?`<span class="rd-dicts">${links}</span>`:''}<button data-rd-action="report" class="rd-report" aria-label="Avisar de un error en esta frase" title="Avisar de un error">⚠</button></div>
      <div class="rd-full" hidden><p lang="${lang}">${esc(s.text)}</p>${s.translation?`<p class="rd-full-es">${esc(s.translation)}</p>`:`<p class="rd-full-es"><a href="https://translate.google.com/?sl=${esc(rd.code)}&tl=es&text=${encodeURIComponent(s.text)}&op=translate" target="_blank" rel="noopener">Traducir la frase</a></p>`}</div>
      <p class="rd-hint">Toca la palabra otra vez para seguir escuchando desde ahí.</p>`;
    sheet.hidden=false;
    sheet.querySelector('[data-rd-meaning]')?.addEventListener('change',event=>this.rdSaveMeaning(token,event.target.value));
    this.root.querySelectorAll('.rd-w.picked').forEach(node=>node.classList.remove('picked'));
    this.root.querySelector(`[data-s="${sentence}"][data-k="${start}"]`)?.classList.add('picked');
  },
  async rdSaveMeaning(token,value){
    const meaning=String(value||'').trim();
    this.readerState.meanings={...(this.readerState.meanings||{}),[token.key]:meaning};
    await this.saveReaderState();
    if(isSavedWord(this.daily,token.text)){this.daily={...this.daily,library:this.daily.library.map(item=>normWord(item.target)===normWord(token.text)?{...item,meaning}:item)};await this.saveDaily?.();}
  },
  rdCloseSheet(){const rd=this.rd;if(rd)rd.sheet=null;const sheet=this.root.querySelector('.rd-sheet');if(sheet)sheet.hidden=true;this.root.querySelectorAll('.rd-w.picked').forEach(node=>node.classList.remove('picked'));},
  // 1–4 la guarda para el repaso; «La sé» e «Ignorar» le quitan el color.
  async rdSetStatus(value){
    const rd=this.rd,sheet=rd.sheet;if(!sheet)return;
    const token=this.rdToken(sheet.sentence,sheet.start),s=rd.sentences[sheet.sentence];if(!token)return;
    await this.loadDaily?.();
    Object.assign(this.readerState,setWordStatus(this.readerState,token.key,value));
    await this.saveReaderState();
    const saved=isSavedWord(this.daily,token.text);
    if(value>=1&&value<=4&&!saved){
      this.daily=saveLibraryWord(this.daily,{target:token.text,meaning:this.rdMeaning(token),lemma:token.lemma,context:s.text,contextMeaning:s.translation,story:rd.key});
      await this.saveDaily?.();
      const later=this.daily.library.at(-1);if(later?.from!==later?.saved)this.showToast?.(`Hoy ya guardaste ${LIBRARY_PER_DAY}: esta entra al repaso un día después.`);
    }
    if(value===IGNORED&&saved){this.daily=removeLibraryWord(this.daily,token.text);await this.saveDaily?.();}
    this.rdPaint();this.rdOpenSheet(sheet.sentence,sheet.start);
  },
  rdSave(){
    const rd=this.rd,state=this.readerState;if(!rd||!state)return;
    const old=state.positions[rd.key]||{};
    state.positions[rd.key]={...old,sentence:rd.pos.sentence,char:rd.pos.char,total:rd.sentences.length,page:rd.page,pages:rd.pages.length,reads:readsOf(old),done:old.done&&rd.pos.sentence===0?true:false,updatedAt:new Date().toISOString()};
    clearTimeout(this.rdSaveTimer);this.rdSaveTimer=setTimeout(()=>this.saveReaderState(),400);
  },
  // Fin del texto: las azules de la última página pasan a conocidas, como al pasar página.
  rdFinish(){
    const rd=this.rd;rd.playing=false;rd.version++;stopSpeech();
    const keys=this.readerState.settings.autoKnown?pageNewKeys(rd.sentences,rd.pages[rd.page],this.rdCtx()):[];
    if(keys.length)Object.assign(this.readerState,markKnown(this.readerState,keys));
    rd.finished=keys;rd.pos={sentence:rd.pages[rd.page].from,char:0};
    const reads=readsOf(this.readerState.positions[rd.key])+1;
    this.readerState.positions[rd.key]={sentence:0,char:0,page:0,pages:rd.pages.length,total:rd.sentences.length,done:true,reads,updatedAt:new Date().toISOString()};
    this.saveReaderState();this.rdPaint();this.rdMark();
    const savedHere=(this.daily?.library||[]).filter(item=>item.story===rd.key).length,end=this.root.querySelector('.rd-end');
    if(end){end.hidden=false;end.innerHTML=`<strong>Terminaste «${esc(rd.story.title)}»</strong><p class="rd-reads-line">${rd.meta.titleEs==='Texto importado'?'':reads>=REREADS?`Leído ${reads} veces: este libro ya cuenta para abrir el siguiente nivel.`:`Lectura ${reads} de ${REREADS}. Reléelo: cada vez entenderás más y te costará menos.`}</p><p>${storyWordCount(rd.story)} palabras leídas.${savedHere?` ${savedHere} ${savedHere===1?'palabra está':'palabras están'} en tu repaso.`:''}${keys.length?` ${keys.length} ${keys.length===1?'palabra azul pasó':'palabras azules pasaron'} a conocidas. <button class="rd-link" data-rd-action="undo-finish">Deshacer</button>`:''}</p><div><button data-rd-action="again">Leer otra vez</button><button class="primary" data-rd-action="close">Volver a la Biblioteca</button></div>`;end.scrollIntoView({block:'center',behavior:'smooth'});}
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
    const lib=event.target.closest('[data-rd-lib]');
    if(lib&&this.root.querySelector('.rd-library')){
      const name=lib.dataset.rdLib;
      if(name==='import-toggle'){const box=this.root.querySelector('.rd-import');box.hidden=!box.hidden;if(!box.hidden)box.querySelector('textarea')?.focus();return;}
      if(name==='import-save')return this.rdImport();
      if(name==='delete')return this.rdDeleteImport(lib.dataset.id);
    }
    if(!this.rd||!this.root.querySelector('.rd-reader'))return original.handleClick.call(this,event);
    if(event.target.closest('a[href^="http"]'))return;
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
    if(name==='prev'||name==='next'){
      const target=Math.max(0,Math.min(rd.sentences.length-1,rd.pos.sentence+(name==='next'?1:-1)));
      if(rd.playing)return this.rdSpeak(target,0);
      const page=pageOf(rd.pages,target);if(page!==rd.page)return this.rdGoPage(page,{sentence:target});
      rd.pos={sentence:target,char:0};this.rdMark();this.rdSave();this.root.querySelector(`[data-rd-s="${target}"]`)?.scrollIntoView({block:'center',behavior:'smooth'});return;
    }
    if(name==='page-next')return this.rdGoPage(rd.page+1);
    if(name==='page-prev')return this.rdGoPage(rd.page-1);
    if(name==='chapter'){this.root.querySelector('.rd-chapters').hidden=true;return this.rdGoPage(Number(action.dataset.page));}
    if(name==='chapters'){const box=this.root.querySelector('.rd-chapters');box.hidden=!box.hidden;return;}
    if(name==='undo-turn'){Object.assign(this.readerState,undoFinish(this.readerState,rd.turned?.keys||[]));rd.turned=null;this.saveReaderState();return this.rdRenderPage();}
    if(name==='undo-finish'){Object.assign(this.readerState,undoFinish(this.readerState,rd.finished||[]));rd.finished=[];this.saveReaderState();this.rdPaint();action.closest('p').querySelector('.rd-link')?.remove();return;}
    if(name==='finish')return this.rdFinish();
    if(name==='status')return this.rdSetStatus(Number(action.dataset.status));
    if(name==='speed'){rd.speed=SPEEDS[(SPEEDS.indexOf(rd.speed)+1)%SPEEDS.length];this.readerState.settings.speed=rd.speed;this.saveReaderState();this.rdMark();if(rd.playing)this.rdSpeak(rd.pos.sentence,rd.pos.char);return;}
    if(name==='settings'){const box=this.root.querySelector('.rd-options');box.hidden=!box.hidden;return;}
    if(name==='close'){this.rdPause();this.rd=null;return this.navigate('library');}
    if(name==='again'){rd.turned=null;rd.page=0;rd.pos={sentence:0,char:0};this.rdRenderPage();this.root.querySelector('.rd-reader')?.scrollIntoView({block:'start'});return this.rdSpeak(0,0);}
    if(name==='try-voice'){event.preventDefault();return this.rdSpeakWord(rd.sentences[rd.pos.sentence]?.text||rd.story.title);}
    if(name==='say'){const token=this.rdToken(rd.sheet.sentence,rd.sheet.start);return this.rdSpeakWord(token.text);}
    if(name==='sentence'){const full=this.root.querySelector('.rd-full');full.hidden=!full.hidden;action.textContent=full.hidden?'Ver frase':'Ocultar frase';return;}
    if(name==='report')return this.rdReport();
  },

  async renderRoute(){
    const match=this.active&&location.hash.match(readerRoute(this.definition.slug));
    if(!match){if(this.rd){this.rdPause();this.rd=null;}return original.renderRoute.call(this);}
    this.root.className='japanese-guided-course guided-course';
    this.root.style.setProperty('--jp-orange',this.definition.accent);
    if(!this.rd||this.rd.id!==decodeURIComponent(match[1]||'')){this.rdPause?.();this.rd=null;this.root.innerHTML='<div class="jp-loading compact"><i></i></div>';}
    await this.loadDaily?.();
    await this.loadReaderState();
    await(match[1]?this.openStory(decodeURIComponent(match[1])):this.renderLibrary());
    if(!match[1])window.scrollTo({top:document.querySelector('main')?.offsetTop||0,behavior:'auto'});
  },
  stop(){if(this.rd){this.rdPause();this.rd=null;}return original.stop.call(this);},
});
