// Tarjetas de frases, al estilo Anki: ves la frase en español, la dices de memoria, miras la
// respuesta y te calificas. Lógica pura (sin DOM) para probarla con node:test.
//
//  · «Fija las frases» (mode 'fix', al final de la clase): una frase sale de la sesión
//    cuando la sacas «Bien» FIX_STREAK veces seguidas, con otras tarjetas en medio.
//  · Repaso (mode 'review', al empezar la clase): basta un «Bien»; la primera respuesta
//    decide el próximo intervalo, y lo que falles vuelve en la misma sesión.
//  · Tope de FIX_MINUTES: lo que no salió queda para mañana, primero en la cola.
import{dateKey,REVIEW_INTERVALS}from'./daily_class.js';

export const FIX_STREAK=2,FIX_MINUTES=15,LEECH_LAPSES=4,CARD_GAP=3;
export const GRADES=Object.freeze(['again','hard','good']);

const hash=text=>{let value=2166136261;for(const char of String(text)){value^=char.codePointAt(0);value=Math.imul(value,16777619);}return value>>>0;};
const addDays=(key,days)=>{const date=new Date(`${key}T12:00:00`);date.setDate(date.getDate()+days);return dateKey(date);};

export function createDeck(items,{mode='fix',seed='deck',memory={},now=new Date()}={}){
  const cards=items.map(item=>({target:item.target,meaning:item.meaning,audio:item.audio||item.target,slowAudio:item.slowAudio||item.audio||item.target,file:item.file||'',reading:item.reading||'',box:memory[item.target]?.box||0,lapses:memory[item.target]?.lapses||0,streak:0,again:0,first:null,done:false}));
  const queue=cards.map((_,index)=>index).sort((a,b)=>hash(`${seed}|${cards[a].target}`)-hash(`${seed}|${cards[b].target}`));
  return{mode,cards,queue,elapsed:0,lastAt:now.toISOString(),revealed:false};
}

// Solo cuenta el tiempo activo: entre dos respuestas se suman como mucho 2 minutos, así
// una pausa (o retomar al día siguiente) no agota el tope.
const IDLE_CAP=2*60000;
export function tickDeck(deck,now=new Date()){
  const gap=Math.max(0,now-new Date(deck.lastAt||now));
  return{...deck,elapsed:(deck.elapsed||0)+Math.min(gap,IDLE_CAP),lastAt:now.toISOString()};
}

export const currentCard=deck=>deck?.queue?.length?deck.cards[deck.queue[0]]:null;
export const deckFinished=deck=>!deck?.queue?.length;
export const deckTimedOut=deck=>(deck.elapsed||0)>=FIX_MINUTES*60000;
export const isLeech=card=>card.lapses+card.again>=LEECH_LAPSES;

// Califica la tarjeta actual y la recoloca: si aún no está fijada vuelve CARD_GAP tarjetas
// después (o la siguiente posición libre), para que no se responda con la memoria inmediata.
export function gradeCard(deck,grade){
  if(!GRADES.includes(grade))throw new Error(`grade ${grade}`);
  const index=deck.queue[0],card={...deck.cards[index]},rest=deck.queue.slice(1);
  card.first??=grade;
  if(grade==='good')card.streak+=1;else{card.streak=0;if(grade==='again')card.again+=1;}
  card.done=card.streak>=(deck.mode==='fix'?FIX_STREAK:1);
  const cards=deck.cards.map((other,at)=>at===index?card:other);
  const queue=card.done?rest:[...rest.slice(0,CARD_GAP),index,...rest.slice(CARD_GAP)];
  return{...deck,cards,queue,revealed:false};
}

// Pasa el resultado de la sesión a la memoria de la clase (state.memory[frase]).
export function applyDeck(state,deck,now=new Date()){
  const today=dateKey(now),memory={...state.memory};
  for(const card of deck.cards){
    const before=memory[card.target]||{},lapses=(before.lapses||0)+card.again;
    if(deck.mode==='fix'){
      // Fijada hoy: primer repaso mañana. Sin fijar (se acabó el tiempo): mañana, la primera.
      memory[card.target]={box:0,due:addDays(today,1),lapses,...(card.done?{}:{failed:true})};
      continue;
    }
    if(!card.first)continue; // no llegó a salir antes del tope: sigue pendiente
    const box=before.box||0;
    if(card.first==='good'){const next=Math.min(REVIEW_INTERVALS.length-1,box+1);memory[card.target]={box:next,due:addDays(today,REVIEW_INTERVALS[next]),lapses};}
    else if(card.first==='hard')memory[card.target]={box,due:addDays(today,Math.max(1,Math.round(REVIEW_INTERVALS[box]/2))),lapses};
    else memory[card.target]={box:Math.max(0,box-2),due:addDays(today,1),failed:true,lapses};
  }
  return{...state,memory};
}

export function deckResult(deck){
  const total=deck.cards.length,correct=deck.cards.filter(card=>deck.mode==='fix'?card.done:card.first==='good').length;
  return{correct,total,percentage:total?Math.round(correct/total*100):100,errors:[]};
}

// Palabra por palabra con lo que ya conoces: para las frases que se te resisten.
export function knownGlosses(sentence,knownWords,language=''){
  const tokens=String(sentence).toLowerCase().split(/[\s.,;:!?¿¡…"«»“”„()]+/).filter(Boolean),out=[],seen=new Set();
  for(const token of tokens){
    const plain=token.replace(/^(l|d|j|qu|n|s|c|m|t)['’]/,'');
    const hit=knownWords.get(token)||knownWords.get(plain)||(language==='Korean'?[...knownWords.entries()].find(([word])=>[...word].length>=2&&token.startsWith(word))?.[1]:null);
    if(hit&&!seen.has(hit.target)){seen.add(hit.target);out.push(hit);}
  }
  return out;
}
