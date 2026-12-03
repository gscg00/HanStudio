import test from'node:test';
import assert from'node:assert/strict';
import{CARD_GAP,FIX_MINUTES,FIX_STREAK,applyDeck,createDeck,currentCard,deckFinished,deckResult,deckTimedOut,gradeCard,isLeech,knownGlosses,tickDeck}from'../src/sentence_cards.js';
import{REVIEW_INTERVALS}from'../src/daily_class.js';

const items=['Je suis là.','On y va ?','Il fait beau.','Tu viens ce soir ?','À demain, Paul !'].map((target,index)=>({target,meaning:`frase ${index}`}));
const now=new Date('2026-03-10T12:00:00');

test('fijar: una frase sale solo con dos «Bien» seguidos',()=>{
  let deck=createDeck(items,{mode:'fix',seed:'s',now});
  const first=currentCard(deck).target;
  deck=gradeCard(deck,'good');
  assert.ok(!deckFinished(deck));
  assert.ok(deck.cards.find(card=>card.target===first).streak===1);
  // Vuelve después de otras CARD_GAP tarjetas, no enseguida.
  assert.equal(deck.queue.indexOf(deck.cards.findIndex(card=>card.target===first)),CARD_GAP);
  // Un «Casi» rompe la racha.
  for(let i=0;i<CARD_GAP;i++)deck=gradeCard(deck,'good');
  assert.equal(currentCard(deck).target,first);
  deck=gradeCard(deck,'hard');
  assert.equal(deck.cards.find(card=>card.target===first).streak,0);
});

test('fijar: la sesión termina cuando todas salen bien dos veces',()=>{
  let deck=createDeck(items,{mode:'fix',seed:'s',now}),steps=0;
  while(!deckFinished(deck)&&steps<100){deck=gradeCard(deck,'good');steps++;}
  assert.equal(steps,items.length*FIX_STREAK);
  assert.equal(deckResult(deck).percentage,100);
});

test('«Otra vez» cuenta como fallo y la frase vuelve hasta que sale',()=>{
  let deck=createDeck(items.slice(0,1),{mode:'fix',seed:'s',now});
  for(let i=0;i<LEECH();i++)deck=gradeCard(deck,'again');
  assert.ok(isLeech(currentCard(deck)),'4 fallos: se marca como difícil');
  deck=gradeCard(gradeCard(deck,'good'),'good');
  assert.ok(deckFinished(deck));
  const state=applyDeck({classes:[],memory:{}},deck,now);
  assert.deepEqual(state.memory['Je suis là.'],{box:0,due:'2026-03-11',lapses:4});
});
function LEECH(){return 4;}

test('el tope cuenta solo el tiempo activo, y lo no fijado vuelve mañana primero',()=>{
  let deck=createDeck(items,{mode:'fix',seed:'s',now});
  deck=tickDeck(deck,new Date(now.getTime()+5*3600000)); // pausa de 5 horas: cuenta 2 minutos
  assert.ok(!deckTimedOut(deck));
  for(let minute=0;minute<FIX_MINUTES;minute++)deck=tickDeck(deck,new Date(new Date(deck.lastAt).getTime()+60000));
  assert.ok(deckTimedOut(deck));
  const state=applyDeck({classes:[],memory:{}},deck,now);
  assert.equal(state.memory['Il fait beau.'].failed,true);
  assert.equal(state.memory['Il fait beau.'].due,'2026-03-11');
});

test('repaso: la primera respuesta decide el intervalo',()=>{
  const memory={'Je suis là.':{box:2,due:'2026-03-10'},'On y va ?':{box:2,due:'2026-03-10'},'Il fait beau.':{box:2,due:'2026-03-10'}};
  let deck=createDeck(items.slice(0,3),{mode:'review',seed:'r',memory,now});
  const grades={'Je suis là.':'good','On y va ?':'hard','Il fait beau.':'again'};
  let guard=0;
  while(!deckFinished(deck)&&guard++<20){const card=currentCard(deck);deck=gradeCard(deck,card.first?'good':grades[card.target]);}
  const state=applyDeck({classes:[],memory},deck,now);
  assert.equal(state.memory['Je suis là.'].box,3);
  assert.equal(state.memory['Je suis là.'].due,'2026-03-26'); // +16 días
  assert.equal(state.memory['On y va ?'].box,2);
  assert.equal(state.memory['On y va ?'].due,'2026-03-14'); // la mitad de 7
  assert.deepEqual(state.memory['Il fait beau.'],{box:0,due:'2026-03-11',failed:true,lapses:1});
  assert.deepEqual([...REVIEW_INTERVALS],[1,3,7,16,35,90]);
});

test('palabra por palabra con lo que ya conoces',()=>{
  const known=new Map([['suis',{target:'suis',meaning:'soy, estoy'}],['là',{target:'là',meaning:'allí'}]]);
  assert.deepEqual(knownGlosses('Je suis là.',known).map(item=>item.target),['suis','là']);
});
