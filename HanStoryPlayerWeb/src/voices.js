// Elección de voces del sistema (Web Speech) para todos los idiomas: la mejor
// calidad disponible y, cuando se pide, una voz femenina o masculina.

// Calidad: Premium («superior») > Mejorada > natural/neural > básica.
const QUALITY=[/premium|superior/i,/enhanced|mejorada|optimizada/i,/natural|neural|online|google/i];
// En el iPhone la calidad viene en el identificador («com.apple.voice.premium.fr-FR.Amelie»), no en el nombre.
export const voiceQuality=voice=>{const text=`${voice?.name||''} ${voice?.voiceURI||''}`,index=QUALITY.findIndex(pattern=>pattern.test(text));return index<0?0:QUALITY.length-index;};
export const voiceQualityLabel=voice=>['Básica','Natural','Mejorada','Superior'][voiceQuality(voice)];
// Voces de efecto de Apple (abuelos, robots, campanas…): no sirven para aprender.
const NOVELTY=/^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|junior|kathy|ralph|fred)\b/i;
export const isNoveltyVoice=voice=>NOVELTY.test(voice?.name||'');
// Para elegir a mano: todas las buenas y como mucho 2 básicas de respaldo (más la elegida, si es otra).
export function voiceChoices(langCode,{voices,chosen='',basics=2}={}){
  const all=voicesFor(langCode,voices),good=all.filter(voice=>voiceQuality(voice)>0),basic=all.filter(voice=>!voiceQuality(voice)&&!isNoveltyVoice(voice));
  const wanted=speechLangFor(String(langCode).split('-')[0]).toLowerCase();
  basic.sort((a,b)=>Number(b.lang?.toLowerCase().replace('_','-')===wanted)-Number(a.lang?.toLowerCase().replace('_','-')===wanted));
  // Voces repetidas sin datos (iPhone): pueden ser las descargadas, se muestran todas.
  const twin=voice=>all.filter(item=>item.name===voice.name).length>1;
  const out=[...good,...basic.filter((voice,index)=>index<basics||twin(voice))],extra=all.find(voice=>voiceKey(voice,all)===chosen);
  return extra&&!out.includes(extra)?[...out,extra]:out;
}
// Las voces de un idioma, de mejor a peor.
export const voicesFor=(langCode,voices=window.speechSynthesis?.getVoices?.()||[])=>{const base=String(langCode).toLowerCase().split('-')[0];return voices.filter(voice=>voice.lang?.toLowerCase().replace('_','-').startsWith(base)).sort((a,b)=>voiceQuality(b)-voiceQuality(a)||a.name.localeCompare(b.name));};

// Nombres de voces de Apple, Google y Microsoft más comunes por género.
const FEMALE=/\b(yuna|sora|heami|sunhi|kyoko|o-ren|nanami|lilian|tingting|ting-ting|meijia|mei-jia|sinji|xiaoxiao|milena|katya|svetlana|audrey|am[eé]lie|marie|aurelie|denise|anna|petra|helena|katja|alice|federica|elsa|paola|joana|catarina|luciana|fernanda|raquel|samantha|karen|moira|serena|tessa|fiona|victoria|allison|ava|susan|zoe|laila|mariam|amira|salma|zariyah|marisol|paulina|m[oó]nica|lucia|flo|sandy|shelley|grandma|female)\b/i;
const MALE=/\b(minsu|injoon|otoya|hattori|ichiro|keita|han|li-mu|yu-shu|yunxi|yuri|maxim|dmitri|thomas|daniel|nicolas|henri|markus|yannick|conrad|luca|diego|cosimo|joaquim|duarte|felipe|antonio|alex|fred|tom|aaron|arthur|oliver|majed|maged|tarik|hamed|jorge|juan|eddy|reed|rocko|grandpa|male)\b/i;

export const speechLangFor=code=>({ko:'ko-KR',ja:'ja-JP',zh:'zh-CN',en:'en-US',fr:'fr-FR',de:'de-DE',it:'it-IT',pt:'pt-PT',ru:'ru-RU',ar:'ar-SA',es:'es-MX'})[code]||code;

// gender: 'f' | 'm' | '' ; seedName varía la voz de personajes secundarios.
export function pickVoice(langCode,{gender='',seedName='',voices=window.speechSynthesis?.getVoices?.()||[]}={}){
  const base=String(langCode).toLowerCase().split('-')[0],wanted=speechLangFor(base).toLowerCase();
  const pool=voices.filter(voice=>voice.lang?.toLowerCase().replace('_','-').startsWith(base));
  if(!pool.length)return null;
  // Variante regional preferida (pt-PT, es-MX…) solo como desempate.
  const score=voice=>voiceQuality(voice)*10+(voice.lang?.toLowerCase().replace('_','-')===wanted?3:0)-(isNoveltyVoice(voice)?8:0);
  const pattern=gender==='f'?FEMALE:gender==='m'?MALE:null,opposite=gender==='f'?MALE:gender==='m'?FEMALE:null;
  let candidates=pattern?pool.filter(voice=>pattern.test(voice.name)&&!opposite.test(voice.name)):pool;
  if(!candidates.length)candidates=pool;
  const ranked=[...candidates].sort((a,b)=>score(b)-score(a));
  if(!seedName)return ranked[0];
  // Personajes secundarios: misma calidad, pero otra voz si la hay.
  const top=ranked.filter(voice=>voiceQuality(voice)===voiceQuality(ranked[0]));
  return top[[...seedName].reduce((sum,ch)=>sum+ch.codePointAt(0),0)%top.length];
}

// Hablar sin perder la frase en Safari del iPhone:
// · speak() justo después de cancel() a veces no suena: se espera un momento;
// · la voz puede quedarse en pausa al volver de segundo plano: resume();
// · si la frase no tiene referencia, Safari puede soltarla antes de terminar;
// · si con la voz elegida no empieza en 2 s, se repite con la voz por defecto del idioma.
let held=null;
export function stopSpeech(synth=globalThis.speechSynthesis){held=null;synth?.cancel();}
export function speakSafely(utterance,{synth=globalThis.speechSynthesis,wait=2000}={}){
  if(!synth||!utterance)return false;
  held=utterance;
  const busy=synth.speaking||synth.pending;
  if(busy)synth.cancel();
  let heard=false;const mark=()=>{heard=true;};
  utterance.addEventListener?.('start',mark);utterance.addEventListener?.('end',mark);utterance.addEventListener?.('error',mark);
  const go=()=>{if(held!==utterance)return;if(synth.paused)synth.resume();synth.speak(utterance);};
  if(busy)setTimeout(go,80);else go();
  if(utterance.voice&&wait)setTimeout(()=>{
    if(heard||held!==utterance)return;
    const again=new SpeechSynthesisUtterance(utterance.text);
    again.lang=utterance.lang;again.rate=utterance.rate;again.pitch=utterance.pitch;
    for(const name of['onstart','onend','onerror','onboundary']){again[name]=utterance[name];utterance[name]=null;}
    synth.cancel();held=again;setTimeout(()=>{if(held===again)synth.speak(again);},80);
  },wait);
  return true;
}

// En iPhone varias voces pueden llegar con el mismo nombre (y a veces el mismo identificador).
// Clave única para guardarlas y un nombre que las distinga.
export function voiceKey(voice,voices=[]){
  const same=voices.filter(item=>item.voiceURI===voice?.voiceURI);
  return same.length>1?`${voice.voiceURI}#${same.indexOf(voice)}`:voice?.voiceURI||'';
}
const REGION={'fr-FR':'Francia','fr-CA':'Canadá','fr-BE':'Bélgica','fr-CH':'Suiza','de-DE':'Alemania','de-AT':'Austria','de-CH':'Suiza','ru-RU':'Rusia','ko-KR':'Corea','en-US':'EE. UU.','en-GB':'Reino Unido','en-AU':'Australia','en-IE':'Irlanda','en-IN':'India','en-ZA':'Sudáfrica','pt-PT':'Portugal','pt-BR':'Brasil','es-ES':'España','es-MX':'México','it-IT':'Italia','zh-CN':'China','zh-TW':'Taiwán','zh-HK':'Hong Kong','ja-JP':'Japón','ar-SA':'Arabia Saudí'};
const cleanName=name=>String(name||'').replace(/\s*\((superior|premium|mejorada|enhanced|optimizada)\)/i,'').trim();
// El nombre real suele venir al final del identificador: «com.apple.voice.premium.fr-FR.Amelie».
const uriName=uri=>{if(!/^[\w-]+(\.[\w-]+)+$/.test(String(uri||'')))return'';const tail=String(uri||'').split(/[./]/).pop()||'';return tail.replace(/[-_](compact|premium|enhanced|super-compact)$/i,'').replace(/[-_]/g,' ');};
export function voiceLabel(voice,voices=[]){
  const name=cleanName(voice.name),lang=voice.lang?.replace('_','-'),quality=voiceQualityLabel(voice);
  const twins=voices.filter(item=>cleanName(item.name)===name);
  if(twins.length<2)return`${name} · ${quality}`;
  const fromUri=uriName(voice.voiceURI);
  const parts=[name];
  if(fromUri&&fromUri.toLowerCase()!==name.toLowerCase()&&!/^\d+$/.test(fromUri)&&twins.filter(item=>uriName(item.voiceURI)===fromUri).length<twins.length)parts[0]=fromUri;
  if(twins.some(item=>item.lang!==voice.lang))parts.push(REGION[lang]||lang);
  parts.push(quality);
  let label=parts.join(' · ');
  // Si aun así se repite, numerarlas.
  const same=twins.filter(item=>{const a=uriName(item.voiceURI);return(a&&a.toLowerCase()!==name.toLowerCase()?a:name)===parts[0]&&item.lang===voice.lang&&voiceQualityLabel(item)===quality;});
  // Sin nada que las distinga (iPhone): no inventar nombre ni calidad, solo numerarlas.
  if(same.length>1)return[`Voz ${same.indexOf(voice)+1}`,...parts.slice(1,-1)].join(' · ');
  return label;
}
