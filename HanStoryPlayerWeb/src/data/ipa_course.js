// Curso «Leer el IPA»: los símbolos del Alfabeto Fonético Internacional que usa cada idioma,
// para leer la pronunciación de cualquier palabra en un diccionario sin tener que buscar el audio.
// Cada símbolo trae cómo se produce (comparado con el español), los símbolos con los que se
// confunde y palabras de ejemplo con su transcripción. Las grabaciones son de hablantes nativos
// (Wikimedia Commons / Lingua Libre) y las de los sonidos sueltos, de la tabla IPA de Wikipedia;
// sus autores y licencias están en library/ipa/credits.json.
// `alone` es la clave de la grabación del sonido aislado (null si no existe una fiable).
export const IPA_COURSES=Object.freeze({
  French:{
    code:'fr',
    variant:'francés de Francia',
    dictionaries:'Wiktionary, Le Robert y la mayoría de diccionarios bilingües',
    lessons:[
      {id:'fr-ipa-01',title:'Cómo se lee una transcripción',intro:'La pronunciación va entre barras: /ami/. Cada símbolo es un sonido, siempre el mismo. Las letras que no suenan desaparecen: «pas» se escribe /pa/.',symbols:[
        {ipa:'a',name:'a',how:'Como la «a» del español.',spanish:'Igual que en español.',alone:'a',contrast:['ɑ̃','ə'],words:[{w:'ami',ipa:'ami',es:'amigo'},{w:'pas',ipa:'pa',es:'no, en las negaciones'}]},
        {ipa:'i',name:'i',how:'Como la «i» del español, con los labios bien estirados.',spanish:'Igual que en español.',alone:'i',contrast:['y','e'],words:[{w:'lit',ipa:'li',es:'cama'},{w:'midi',ipa:'midi',es:'mediodía'}]},
        {ipa:'p',name:'p, t, k, b, d, m, n, l, f, s',how:'Estas consonantes suenan como en español. La /s/ siempre es como la «s» de «sol», nunca como «z» española.',spanish:'Igual que en español.',alone:null,contrast:['b'],words:[{w:'papa',ipa:'papa',es:'papá'},{w:'sac',ipa:'sak',es:'bolso'}]},
      ]},
      {id:'fr-ipa-02',title:'Tres «e» distintas',intro:'El francés tiene tres sonidos de «e». En el IPA cada uno tiene su símbolo, y es lo que más te ayudará a leer bien.',symbols:[
        {ipa:'e',name:'e cerrada',how:'Una «e» con la boca casi cerrada y los labios estirados, más cerca de la «i» que la «e» española.',spanish:'Parecida a la «e» de «pena», pero más cerrada.',alone:'e',contrast:['ɛ','i'],words:[{w:'été',ipa:'ete',es:'verano'},{w:'nez',ipa:'ne',es:'nariz'}]},
        {ipa:'ɛ',name:'e abierta',how:'Una «e» con la boca más abierta, casi a mitad de camino hacia la «a».',spanish:'Como la «e» de «perro», un poco más abierta.',alone:'ɛ',contrast:['e','a'],words:[{w:'mère',ipa:'mɛʁ',es:'madre'},{w:'lait',ipa:'lɛ',es:'leche'}]},
        {ipa:'ə',name:'e muda (schwa)',how:'Una vocal corta y relajada, sin fuerza, entre la «e» y la «o» con los labios un poco redondeados. A menudo desaparece al hablar rápido.',spanish:'No existe en español.',alone:'ə',contrast:['e','ø'],words:[{w:'le',ipa:'lə',es:'el'},{w:'petit',ipa:'pəti',es:'pequeño'}]},
      ]},
      {id:'fr-ipa-03',title:'Dos «o» y la «ou»',intro:'La «o» francesa puede ser cerrada u abierta, y lo que se escribe «ou» es nuestra «u».',symbols:[
        {ipa:'o',name:'o cerrada',how:'Una «o» con los labios muy redondeados y casi cerrados.',spanish:'Más cerrada que la «o» española, cerca de la «u».',alone:'o',contrast:['ɔ','u'],words:[{w:'beau',ipa:'bo',es:'bonito'},{w:'mot',ipa:'mo',es:'palabra'}]},
        {ipa:'ɔ',name:'o abierta',how:'Una «o» con la boca más abierta.',spanish:'Como la «o» de «sol», un poco más abierta.',alone:'ɔ',contrast:['o','ɔ̃'],words:[{w:'porte',ipa:'pɔʁt',es:'puerta'},{w:'bol',ipa:'bɔl',es:'tazón'}]},
        {ipa:'u',name:'u',how:'La «u» del español. En francés se escribe «ou».',spanish:'Igual que en español.',alone:'u',contrast:['y','o'],words:[{w:'fou',ipa:'fu',es:'loco'},{w:'nous',ipa:'nu',es:'nosotros'}]},
      ]},
      {id:'fr-ipa-04',title:'Las vocales que no existen en español',intro:'Tres vocales redondeadas que el español no tiene. El truco: la lengua dice una vocal y los labios, otra.',symbols:[
        {ipa:'y',name:'u francesa',how:'Di «i» y, sin mover la lengua, redondea los labios como para silbar.',spanish:'No existe en español. No es «u» ni «i».',alone:'y',contrast:['u','i'],words:[{w:'tu',ipa:'ty',es:'tú'},{w:'rue',ipa:'ʁy',es:'calle'}]},
        {ipa:'ø',name:'eu cerrada',how:'Di «e» cerrada y redondea los labios como para decir «o».',spanish:'No existe en español.',alone:'ø',contrast:['œ','o'],words:[{w:'peu',ipa:'pø',es:'poco'},{w:'deux',ipa:'dø',es:'dos'}]},
        {ipa:'œ',name:'eu abierta',how:'Lo mismo que /ø/ pero con la boca más abierta: di «e» de «perro» con los labios redondeados.',spanish:'No existe en español.',alone:'œ',contrast:['ø','ɔ'],words:[{w:'peur',ipa:'pœʁ',es:'miedo'},{w:'fleur',ipa:'flœʁ',es:'flor'}]},
      ]},
      {id:'fr-ipa-05',title:'Vocales nasales',intro:'La tilde (~) encima de una vocal significa que el aire sale también por la nariz. La «n» o la «m» escritas no se pronuncian.',symbols:[
        {ipa:'ɑ̃',name:'an / en nasal',how:'Una «a» abierta y profunda, con el aire saliendo también por la nariz. No cierres con «n».',spanish:'No existe en español. No digas «an».',alone:null,contrast:['ɔ̃','a'],words:[{w:'blanc',ipa:'blɑ̃',es:'blanco'},{w:'temps',ipa:'tɑ̃',es:'tiempo'}]},
        {ipa:'ɔ̃',name:'on nasal',how:'Una «o» con los labios redondeados y el aire por la nariz. Sin «n» al final.',spanish:'No existe en español. No digas «on».',alone:null,contrast:['ɑ̃','ɔ'],words:[{w:'bon',ipa:'bɔ̃',es:'bueno'},{w:'nom',ipa:'nɔ̃',es:'nombre'}]},
        {ipa:'ɛ̃',name:'in / ain nasal',how:'Una «e» abierta, casi «a», con el aire por la nariz. Sin «n» al final.',spanish:'No existe en español. No digas «in».',alone:null,contrast:['ɑ̃','ɛ'],words:[{w:'vin',ipa:'vɛ̃',es:'vino'},{w:'pain',ipa:'pɛ̃',es:'pan'}]},
      ]},
      {id:'fr-ipa-06',title:'Consonantes nuevas',intro:'Estas consonantes no existen en español o se escriben con otra letra.',symbols:[
        {ipa:'ʁ',name:'r francesa',how:'Se produce al fondo de la garganta, como una «j» española suave y vibrando la voz.',spanish:'No es la «r» española: se parece más a una «j» suave con voz.',alone:'ʁ',contrast:['l'],words:[{w:'rouge',ipa:'ʁuʒ',es:'rojo'},{w:'Paris',ipa:'paʁi',es:'París'}]},
        {ipa:'ʃ',name:'ch',how:'El sonido de «shh» para pedir silencio.',spanish:'Como la «sh» de «show».',alone:'ʃ',contrast:['ʒ','s'],words:[{w:'chat',ipa:'ʃa',es:'gato'},{w:'chose',ipa:'ʃoz',es:'cosa'}]},
        {ipa:'ʒ',name:'j / g suave',how:'Como /ʃ/ pero haciendo vibrar la voz.',spanish:'Como la «ll» o «y» rioplatense de «yo».',alone:'ʒ',contrast:['ʃ','z'],words:[{w:'jour',ipa:'ʒuʁ',es:'día'},{w:'manger',ipa:'mɑ̃ʒe',es:'comer'}]},
        {ipa:'z',name:'s sonora',how:'Una «s» haciendo vibrar la voz, como el zumbido de una abeja. Aparece en «z» y en la «s» entre vocales.',spanish:'No es la «z» española: es una «s» con voz.',alone:'z',contrast:['s','ʒ'],words:[{w:'rose',ipa:'ʁoz',es:'rosa'},{w:'zéro',ipa:'zeʁo',es:'cero'}]},
        {ipa:'v',name:'v',how:'Los dientes de arriba tocan el labio de abajo y la voz vibra.',spanish:'No es la «b» española: el labio toca los dientes.',alone:'v',contrast:['b','f'],words:[{w:'vous',ipa:'vu',es:'ustedes'},{w:'vie',ipa:'vi',es:'vida'}]},
        {ipa:'ɲ',name:'gn',how:'La «ñ» del español.',spanish:'Igual que la «ñ».',alone:'ɲ',contrast:['n'],words:[{w:'montagne',ipa:'mɔ̃taɲ',es:'montaña'},{w:'ligne',ipa:'liɲ',es:'línea'}]},
      ]},
      {id:'fr-ipa-07',title:'Semivocales',intro:'Tres sonidos cortos que se pegan a la vocal siguiente.',symbols:[
        {ipa:'j',name:'y',how:'La «i» de «pie» o la «y» de «yo» suave. En IPA la /j/ nunca es la «j» española.',spanish:'Como la «i» de «pie».',alone:'j',contrast:['ʒ','i'],words:[{w:'fille',ipa:'fij',es:'hija'},{w:'pied',ipa:'pje',es:'pie'}]},
        {ipa:'w',name:'w',how:'La «u» de «huevo» o «cuatro».',spanish:'Como la «u» de «huevo».',alone:'w',contrast:['ɥ','v'],words:[{w:'oui',ipa:'wi',es:'sí'},{w:'moi',ipa:'mwa',es:'yo'}]},
        {ipa:'ɥ',name:'u corta',how:'Una /y/ francesa muy corta pegada a la vocal siguiente: labios redondeados y lengua de «i».',spanish:'No existe en español.',alone:'ɥ',contrast:['w','j'],words:[{w:'lui',ipa:'lɥi',es:'él'},{w:'huit',ipa:'ɥit',es:'ocho'}]},
      ]},
    ],
  },
  German:{
    code:'de',
    variant:'alemán estándar de Alemania',
    dictionaries:'Duden, Wiktionary y la mayoría de diccionarios bilingües',
    lessons:[
      {id:'de-ipa-01',title:'Cómo se lee una transcripción',intro:'La pronunciación va entre barras: /man/. Cada símbolo es un sonido. En alemán hay dos signos clave: «ː» alarga la vocal y «ˈ» va antes de la sílaba fuerte.',symbols:[
        {ipa:'a',name:'a corta',how:'Una «a» como la española, pero breve.',spanish:'Igual que en español, corta.',alone:'a',contrast:['aː','ɐ'],words:[{w:'Mann',ipa:'man',es:'hombre'},{w:'Hand',ipa:'hant',es:'mano'}]},
        {ipa:'aː',name:'a larga',how:'La misma «a», pero sostenida el doble de tiempo. Los dos puntos ː significan «larga».',spanish:'Como una «a» española alargada: «aa».',alone:'a',contrast:['a'],words:[{w:'Bahn',ipa:'baːn',es:'tren'},{w:'Tag',ipa:'taːk',es:'día'}]},
        {ipa:'ˈ',name:'acento',how:'Esta marca no es un sonido: va justo antes de la sílaba que se pronuncia con más fuerza. En /ˈnaːmə/ la fuerza va en «na».',spanish:'Hace el papel de la tilde española.',alone:null,contrast:[],words:[{w:'Name',ipa:'ˈnaːmə',es:'nombre'},{w:'Tante',ipa:'ˈtantə',es:'tía'}]},
      ]},
      {id:'de-ipa-02',title:'i y e: largas y cortas',intro:'En alemán cada vocal tiene una versión larga y cerrada y otra corta y abierta. Cambian el significado, así que fíjate en el símbolo y en «ː».',symbols:[
        {ipa:'iː',name:'i larga',how:'Una «i» española larga y tensa.',spanish:'Como «ii».',alone:'i',contrast:['ɪ','eː'],words:[{w:'sie',ipa:'ziː',es:'ella'},{w:'wie',ipa:'viː',es:'cómo'}]},
        {ipa:'ɪ',name:'i corta',how:'Una «i» corta y relajada, que suena un poco hacia la «e».',spanish:'No existe en español: entre «i» y «e».',alone:'ɪ',contrast:['iː','ɛ'],words:[{w:'ist',ipa:'ɪst',es:'es'},{w:'Kind',ipa:'kɪnt',es:'niño'}]},
        {ipa:'eː',name:'e larga',how:'Una «e» muy cerrada y larga, cerca de la «i».',spanish:'Más cerrada que la «e» española.',alone:'e',contrast:['ɛ','iː'],words:[{w:'See',ipa:'zeː',es:'lago'},{w:'Tee',ipa:'teː',es:'té'}]},
        {ipa:'ɛ',name:'e corta',how:'Una «e» corta y abierta.',spanish:'Como la «e» de «perro».',alone:'ɛ',contrast:['eː','ɪ'],words:[{w:'Bett',ipa:'bɛt',es:'cama'},{w:'Welt',ipa:'vɛlt',es:'mundo'}]},
      ]},
      {id:'de-ipa-03',title:'o y u: largas y cortas',intro:'Lo mismo pasa con la «o» y la «u»: larga y cerrada, o corta y abierta.',symbols:[
        {ipa:'oː',name:'o larga',how:'Una «o» muy cerrada y larga, con los labios redondeados.',spanish:'Más cerrada que la «o» española, cerca de la «u».',alone:'o',contrast:['ɔ','uː'],words:[{w:'Boot',ipa:'boːt',es:'barco'},{w:'so',ipa:'zoː',es:'así'}]},
        {ipa:'ɔ',name:'o corta',how:'Una «o» corta y abierta.',spanish:'Como la «o» de «sol», más abierta.',alone:'ɔ',contrast:['oː','ʊ'],words:[{w:'Sonne',ipa:'ˈzɔnə',es:'sol'},{w:'kommt',ipa:'kɔmt',es:'viene'}]},
        {ipa:'uː',name:'u larga',how:'Una «u» española larga.',spanish:'Como «uu».',alone:'u',contrast:['ʊ','oː'],words:[{w:'gut',ipa:'ɡuːt',es:'bueno'},{w:'du',ipa:'duː',es:'tú'}]},
        {ipa:'ʊ',name:'u corta',how:'Una «u» corta y relajada, que suena un poco hacia la «o».',spanish:'No existe en español: entre «u» y «o».',alone:'ʊ',contrast:['uː','ɔ'],words:[{w:'und',ipa:'ʊnt',es:'y'},{w:'Mutter',ipa:'ˈmʊtɐ',es:'madre'}]},
      ]},
      {id:'de-ipa-04',title:'Las vocales con diéresis',intro:'Ä, Ö y Ü tienen sonidos propios. Ö y Ü no existen en español: la lengua dice una vocal y los labios, otra.',symbols:[
        {ipa:'yː',name:'ü larga',how:'Di «i» y, sin mover la lengua, redondea los labios como para silbar. Sostenla.',spanish:'No existe en español.',alone:'y',contrast:['ʏ','uː','iː'],words:[{w:'müde',ipa:'ˈmyːdə',es:'cansado'},{w:'früh',ipa:'fʁyː',es:'temprano'}]},
        {ipa:'ʏ',name:'ü corta',how:'La misma ü, corta y más relajada.',spanish:'No existe en español.',alone:'ʏ',contrast:['yː','ʊ','ɪ'],words:[{w:'fünf',ipa:'fʏnf',es:'cinco'},{w:'Glück',ipa:'ɡlʏk',es:'suerte'}]},
        {ipa:'øː',name:'ö larga',how:'Di «e» cerrada y redondea los labios como para «o». Sostenla.',spanish:'No existe en español.',alone:'ø',contrast:['œ','oː','eː'],words:[{w:'schön',ipa:'ʃøːn',es:'bonito'},{w:'böse',ipa:'ˈbøːzə',es:'malo'}]},
        {ipa:'œ',name:'ö corta',how:'Di la «e» de «perro» con los labios redondeados, corta.',spanish:'No existe en español.',alone:'œ',contrast:['øː','ɔ','ɛ'],words:[{w:'zwölf',ipa:'tsvœlf',es:'doce'},{w:'können',ipa:'ˈkœnən',es:'poder'}]},
        {ipa:'ɛː',name:'ä larga',how:'Una «e» abierta y larga.',spanish:'Como la «e» de «perro», alargada.',alone:'ɛ',contrast:['eː','ɛ'],words:[{w:'Käse',ipa:'ˈkɛːzə',es:'queso'},{w:'spät',ipa:'ʃpɛːt',es:'tarde'}]},
      ]},
      {id:'de-ipa-05',title:'El final de las palabras y la r',intro:'Las sílabas sin acento se relajan: la «-e» final es /ə/ y la «-er» final es /ɐ/. La «r» alemana se dice en la garganta.',symbols:[
        {ipa:'ə',name:'e átona',how:'Una vocal muy corta y relajada, sin fuerza.',spanish:'No existe en español: una «e» floja.',alone:'ə',contrast:['ɐ','ɛ'],words:[{w:'bitte',ipa:'ˈbɪtə',es:'por favor'},{w:'Tante',ipa:'ˈtantə',es:'tía'}]},
        {ipa:'ɐ',name:'-er final',how:'Una «a» corta y floja. Es como suena «-er» al final: la «r» no se pronuncia.',spanish:'Como una «a» débil. No digas «er».',alone:'ɐ',contrast:['ə','a'],words:[{w:'Vater',ipa:'ˈfaːtɐ',es:'padre'},{w:'besser',ipa:'ˈbɛsɐ',es:'mejor'}]},
        {ipa:'ʁ',name:'r alemana',how:'Se produce al fondo de la garganta, como una «j» española suave con la voz vibrando.',spanish:'No es la «r» española: se parece a una «j» suave con voz.',alone:'ʁ',contrast:['x','l'],words:[{w:'rot',ipa:'ʁoːt',es:'rojo'},{w:'Brot',ipa:'bʁoːt',es:'pan'}]},
      ]},
      {id:'de-ipa-06',title:'Diptongos',intro:'Dos vocales en una sola sílaba. El arco ̯ debajo de la segunda indica que es breve.',symbols:[
        {ipa:'aɪ̯',name:'ei / ai',how:'Como «ai» en español. Se escribe «ei».',spanish:'Como «ai» de «hay».',alone:null,contrast:['aʊ̯','ɔʏ̯'],words:[{w:'mein',ipa:'maɪ̯n',es:'mi'},{w:'Zeit',ipa:'tsaɪ̯t',es:'tiempo'}]},
        {ipa:'aʊ̯',name:'au',how:'Como «au» en español.',spanish:'Como «au» de «aula».',alone:null,contrast:['aɪ̯','ɔʏ̯'],words:[{w:'Haus',ipa:'haʊ̯s',es:'casa'},{w:'auch',ipa:'aʊ̯x',es:'también'}]},
        {ipa:'ɔʏ̯',name:'eu / äu',how:'Una «o» abierta seguida de una ü breve; suena parecido a «oi».',spanish:'Parecido a «oi» de «hoy».',alone:null,contrast:['aɪ̯','aʊ̯'],words:[{w:'heute',ipa:'ˈhɔʏ̯tə',es:'hoy'},{w:'neu',ipa:'nɔʏ̯',es:'nuevo'}]},
      ]},
      {id:'de-ipa-07',title:'Consonantes de la «ch» y la «sch»',intro:'La «ch» alemana tiene dos sonidos según la vocal de antes, y el IPA los distingue.',symbols:[
        {ipa:'ç',name:'ch suave',how:'Pon la lengua como para decir «i» y sopla sin voz, como un gato que bufa. Va después de i, e, ä, ö, ü y de consonantes.',spanish:'No existe en español. No es «sh» ni «j».',alone:'ç',contrast:['x','ʃ'],words:[{w:'ich',ipa:'ɪç',es:'yo'},{w:'nicht',ipa:'nɪçt',es:'no'}]},
        {ipa:'x',name:'ch fuerte',how:'La «j» del español de España, al fondo de la boca. Va después de a, o, u, au.',spanish:'Como la «j» de «jamón».',alone:'x',contrast:['ç','h'],words:[{w:'Buch',ipa:'buːx',es:'libro'},{w:'acht',ipa:'axt',es:'ocho'}]},
        {ipa:'ʃ',name:'sch',how:'El sonido de «shh» para pedir silencio. También la «s» de «st» y «sp» al inicio.',spanish:'Como la «sh» de «show».',alone:'ʃ',contrast:['ç','s'],words:[{w:'Schule',ipa:'ˈʃuːlə',es:'escuela'},{w:'Stadt',ipa:'ʃtat',es:'ciudad'}]},
        {ipa:'ts',name:'z',how:'Una «t» y una «s» juntas, en un solo golpe. Es como suena la «z» alemana.',spanish:'Como «ts» en «tsunami».',alone:null,contrast:['s','z'],words:[{w:'zehn',ipa:'tseːn',es:'diez'},{w:'Zeit',ipa:'tsaɪ̯t',es:'tiempo'}]},
      ]},
      {id:'de-ipa-08',title:'Consonantes que se escriben distinto',intro:'Varias consonantes alemanas suenan distinto de cómo las leería un hispanohablante.',symbols:[
        {ipa:'z',name:'s sonora',how:'Una «s» haciendo vibrar la voz, como una abeja. Es la «s» antes de vocal.',spanish:'No es la «z» española: es una «s» con voz.',alone:'z',contrast:['s','ts'],words:[{w:'Sonne',ipa:'ˈzɔnə',es:'sol'},{w:'sie',ipa:'ziː',es:'ella'}]},
        {ipa:'v',name:'w',how:'Los dientes de arriba tocan el labio de abajo y la voz vibra. Se escribe «w».',spanish:'No es la «b» española ni la «u»: el labio toca los dientes.',alone:'v',contrast:['f','b'],words:[{w:'Wasser',ipa:'ˈvasɐ',es:'agua'},{w:'wie',ipa:'viː',es:'cómo'}]},
        {ipa:'f',name:'f',how:'Como la «f» española. Se escribe «f» o «v».',spanish:'Igual que la «f».',alone:null,contrast:['v'],words:[{w:'Vater',ipa:'ˈfaːtɐ',es:'padre'},{w:'vier',ipa:'fiːɐ̯',es:'cuatro'}]},
        {ipa:'j',name:'j',how:'La «y» suave de «yo». En IPA la /j/ nunca es la «j» española.',spanish:'Como la «y» de «yo».',alone:'j',contrast:['ʃ','x'],words:[{w:'ja',ipa:'jaː',es:'sí'},{w:'jung',ipa:'jʊŋ',es:'joven'}]},
        {ipa:'h',name:'h aspirada',how:'Solo un soplo suave de aire, como al empañar un cristal.',spanish:'Más suave que la «j» española.',alone:'h',contrast:['x'],words:[{w:'Haus',ipa:'haʊ̯s',es:'casa'},{w:'hier',ipa:'hiːɐ̯',es:'aquí'}]},
        {ipa:'ŋ',name:'ng',how:'La «n» de «tengo»: con la parte de atrás de la lengua. No se oye ninguna «g».',spanish:'Como la «n» de «tengo», sin la «g».',alone:'ŋ',contrast:['n'],words:[{w:'lang',ipa:'laŋ',es:'largo'},{w:'jung',ipa:'jʊŋ',es:'joven'}]},
      ]},
    ],
  },
  English:{
    code:'en',
    variant:'inglés de Estados Unidos',
    dictionaries:'Cambridge, Oxford, Merriam-Webster y Wiktionary',
    lessons:[
      {id:'en-ipa-01',title:'Cómo se lee una transcripción',intro:'La pronunciación va entre barras: /siːt/. Cada símbolo es un sonido, sin importar cómo se escriba la palabra. «ː» alarga la vocal y «ˈ» va antes de la sílaba fuerte.',symbols:[
        {ipa:'iː',name:'i larga',how:'Una «i» española larga y tensa, con los labios estirados.',spanish:'Como «ii».',alone:'i',contrast:['ɪ','e'],words:[{w:'seat',ipa:'siːt',es:'asiento'},{w:'leave',ipa:'liːv',es:'irse'}]},
        {ipa:'ɪ',name:'i corta',how:'Una «i» corta y relajada, que suena un poco hacia la «e».',spanish:'No existe en español: entre «i» y «e».',alone:'ɪ',contrast:['iː','e'],words:[{w:'sit',ipa:'sɪt',es:'sentarse'},{w:'live',ipa:'lɪv',es:'vivir'}]},
        {ipa:'ˈ',name:'acento',how:'Esta marca no es un sonido: va justo antes de la sílaba fuerte. En /ˈwɑːtɚ/ la fuerza va en «wa».',spanish:'Hace el papel de la tilde española.',alone:null,contrast:[],words:[{w:'water',ipa:'ˈwɑːtɚ',es:'agua'},{w:'banana',ipa:'bəˈnænə',es:'plátano'}]},
      ]},
      {id:'en-ipa-02',title:'Tres vocales entre la «e» y la «a»',intro:'Para un hispanohablante, /e/, /æ/ y /ʌ/ suenan parecidas, pero cambian el significado.',symbols:[
        {ipa:'e',name:'e',how:'Como la «e» española. Algunos diccionarios la escriben /ɛ/.',spanish:'Como la «e» de «perro».',alone:'ɛ',contrast:['æ','ɪ'],words:[{w:'bed',ipa:'bed',es:'cama'},{w:'pen',ipa:'pen',es:'bolígrafo'}]},
        {ipa:'æ',name:'a abierta',how:'Abre la boca como para «a» y di «e». Suena entre las dos.',spanish:'No existe en español: entre «a» y «e».',alone:'æ',contrast:['e','ʌ'],words:[{w:'cat',ipa:'kæt',es:'gato'},{w:'bad',ipa:'bæd',es:'malo'}]},
        {ipa:'ʌ',name:'a breve',how:'Una «a» corta, con la boca poco abierta y relajada.',spanish:'Parecida a una «a» española corta y apagada.',alone:'ʌ',contrast:['æ','ɑː'],words:[{w:'cup',ipa:'kʌp',es:'taza'},{w:'but',ipa:'bʌt',es:'pero'}]},
      ]},
      {id:'en-ipa-03',title:'a larga, o y u',intro:'Vocales de la parte de atrás de la boca. Fíjate en «ː»: separa pares como /ʊ/ y /uː/.',symbols:[
        {ipa:'ɑː',name:'a larga',how:'Una «a» abierta, profunda y larga. En inglés británico «hot» se escribe con /ɒ/, una «o» abierta corta.',spanish:'Como una «a» española, más atrás y más larga.',alone:'ɑ',contrast:['ʌ','ɔː'],words:[{w:'hot',ipa:'hɑːt',es:'caliente'},{w:'car',ipa:'kɑːr',es:'coche'}]},
        {ipa:'ɔː',name:'o abierta larga',how:'Una «o» abierta y larga, con los labios redondeados.',spanish:'Como una «o» española abierta y larga.',alone:'ɔ',contrast:['ɑː','oʊ'],words:[{w:'door',ipa:'dɔːr',es:'puerta'},{w:'more',ipa:'mɔːr',es:'más'}]},
        {ipa:'ʊ',name:'u corta',how:'Una «u» corta y relajada, sin redondear del todo los labios.',spanish:'No existe en español: entre «u» y «o».',alone:'ʊ',contrast:['uː','ʌ'],words:[{w:'book',ipa:'bʊk',es:'libro'},{w:'good',ipa:'ɡʊd',es:'bueno'}]},
        {ipa:'uː',name:'u larga',how:'Una «u» española larga.',spanish:'Como «uu».',alone:'u',contrast:['ʊ','oʊ'],words:[{w:'food',ipa:'fuːd',es:'comida'},{w:'blue',ipa:'bluː',es:'azul'}]},
      ]},
      {id:'en-ipa-04',title:'Las vocales débiles y la «r»',intro:'La vocal más frecuente del inglés es /ə/: toda sílaba sin fuerza tiende a sonar así. Con «r» se escribe /ɚ/ o /ɝː/.',symbols:[
        {ipa:'ə',name:'schwa',how:'Una vocal muy corta y relajada, sin fuerza, como un «eh» flojo.',spanish:'No existe en español.',alone:'ə',contrast:['ʌ','e'],words:[{w:'banana',ipa:'bəˈnænə',es:'plátano'},{w:'sofa',ipa:'ˈsoʊfə',es:'sofá'}]},
        {ipa:'ɝː',name:'er fuerte',how:'Una vocal con la lengua curvada hacia atrás como para la «r» inglesa, en sílaba fuerte. En británico se escribe /ɜː/ y no se curva la lengua.',spanish:'No existe en español.',alone:null,contrast:['ɔː','ɑː'],words:[{w:'bird',ipa:'bɝːd',es:'pájaro'},{w:'word',ipa:'wɝːd',es:'palabra'}]},
        {ipa:'ɚ',name:'er débil',how:'La misma vocal con «r», corta y sin fuerza, en sílabas átonas como «-er». En británico es /ə/.',spanish:'No existe en español. No digas «er».',alone:null,contrast:['ə','ɑː'],words:[{w:'water',ipa:'ˈwɑːtɚ',es:'agua'},{w:'teacher',ipa:'ˈtiːtʃɚ',es:'profesor'}]},
      ]},
      {id:'en-ipa-05',title:'Diptongos',intro:'Dos vocales en una sola sílaba. Son las que más cambian respecto a cómo se escribe la palabra.',symbols:[
        {ipa:'eɪ',name:'ei',how:'Como «ei» en español.',spanish:'Como «ei» de «rey».',alone:null,contrast:['aɪ','e'],words:[{w:'day',ipa:'deɪ',es:'día'},{w:'name',ipa:'neɪm',es:'nombre'}]},
        {ipa:'aɪ',name:'ai',how:'Como «ai» en español.',spanish:'Como «ai» de «hay».',alone:null,contrast:['eɪ','ɔɪ'],words:[{w:'my',ipa:'maɪ',es:'mi'},{w:'time',ipa:'taɪm',es:'tiempo'}]},
        {ipa:'ɔɪ',name:'oi',how:'Como «oi» en español.',spanish:'Como «oi» de «hoy».',alone:null,contrast:['aɪ','oʊ'],words:[{w:'boy',ipa:'bɔɪ',es:'niño'},{w:'coin',ipa:'kɔɪn',es:'moneda'}]},
        {ipa:'oʊ',name:'ou',how:'Una «o» que termina en «u». En británico se escribe /əʊ/.',spanish:'Como «ou», con la «u» suave.',alone:null,contrast:['ɔː','aʊ'],words:[{w:'go',ipa:'ɡoʊ',es:'ir'},{w:'home',ipa:'hoʊm',es:'casa'}]},
        {ipa:'aʊ',name:'au',how:'Como «au» en español.',spanish:'Como «au» de «aula».',alone:null,contrast:['oʊ','aɪ'],words:[{w:'now',ipa:'naʊ',es:'ahora'},{w:'house',ipa:'haʊs',es:'casa'}]},
      ]},
      {id:'en-ipa-06',title:'Consonantes de la «th» y la «sh»',intro:'Sonidos que el español no tiene o que se escriben con letras distintas.',symbols:[
        {ipa:'θ',name:'th sin voz',how:'La punta de la lengua entre los dientes y sopla, sin voz.',spanish:'Como la «z» de España en «zapato».',alone:'θ',contrast:['ð','s','t'],words:[{w:'think',ipa:'θɪŋk',es:'pensar'},{w:'three',ipa:'θriː',es:'tres'}]},
        {ipa:'ð',name:'th con voz',how:'La misma posición que /θ/, pero haciendo vibrar la voz.',spanish:'Como la «d» suave de «nada».',alone:'ð',contrast:['θ','d'],words:[{w:'this',ipa:'ðɪs',es:'esto'},{w:'mother',ipa:'ˈmʌðɚ',es:'madre'}]},
        {ipa:'ʃ',name:'sh',how:'El sonido de «shh» para pedir silencio.',spanish:'Como la «sh» de «show».',alone:'ʃ',contrast:['tʃ','s'],words:[{w:'she',ipa:'ʃiː',es:'ella'},{w:'shop',ipa:'ʃɑːp',es:'tienda'}]},
        {ipa:'tʃ',name:'ch',how:'Como la «ch» del español.',spanish:'Igual que la «ch».',alone:'tʃ',contrast:['ʃ','dʒ'],words:[{w:'chair',ipa:'tʃer',es:'silla'},{w:'teacher',ipa:'ˈtiːtʃɚ',es:'profesor'}]},
        {ipa:'dʒ',name:'j inglesa',how:'Como /tʃ/ pero con voz: la «y» fuerte de «cónyuge».',spanish:'Como la «y» fuerte de «yo» enfático.',alone:'dʒ',contrast:['tʃ','j'],words:[{w:'job',ipa:'dʒɑːb',es:'trabajo'},{w:'June',ipa:'dʒuːn',es:'junio'}]},
        {ipa:'ʒ',name:'zh',how:'Como /ʃ/ pero haciendo vibrar la voz.',spanish:'Como la «ll» rioplatense de «yo».',alone:'ʒ',contrast:['ʃ','dʒ'],words:[{w:'vision',ipa:'ˈvɪʒən',es:'visión'},{w:'measure',ipa:'ˈmeʒɚ',es:'medida'}]},
      ]},
      {id:'en-ipa-07',title:'Otras consonantes',intro:'Consonantes que se parecen a las españolas pero suenan distinto.',symbols:[
        {ipa:'r',name:'r inglesa',how:'La lengua se curva hacia atrás sin tocar nada; no vibra. Algunos diccionarios la escriben /ɹ/.',spanish:'No es la «r» española: no vibra.',alone:'ɹ',contrast:['l','w'],words:[{w:'red',ipa:'red',es:'rojo'},{w:'very',ipa:'ˈveri',es:'muy'}]},
        {ipa:'v',name:'v',how:'Los dientes de arriba tocan el labio de abajo y la voz vibra.',spanish:'No es la «b» española: el labio toca los dientes.',alone:'v',contrast:['b','f'],words:[{w:'very',ipa:'ˈveri',es:'muy'},{w:'voice',ipa:'vɔɪs',es:'voz'}]},
        {ipa:'z',name:'z',how:'Una «s» haciendo vibrar la voz, como una abeja. Muchas «s» escritas suenan así.',spanish:'No es la «z» española: es una «s» con voz.',alone:'z',contrast:['s','θ'],words:[{w:'zoo',ipa:'zuː',es:'zoológico'},{w:'is',ipa:'ɪz',es:'es'}]},
        {ipa:'h',name:'h aspirada',how:'Solo un soplo suave de aire.',spanish:'Más suave que la «j» española.',alone:'h',contrast:[''],words:[{w:'hat',ipa:'hæt',es:'sombrero'},{w:'who',ipa:'huː',es:'quién'}]},
        {ipa:'j',name:'y',how:'La «y» suave de «yo». En IPA la /j/ nunca es la «j» española.',spanish:'Como la «i» de «pie».',alone:'j',contrast:['dʒ'],words:[{w:'yes',ipa:'jes',es:'sí'},{w:'you',ipa:'juː',es:'tú'}]},
        {ipa:'ŋ',name:'ng',how:'La «n» de «tengo»: con la parte de atrás de la lengua. No se oye la «g».',spanish:'Como la «n» de «tengo», sin la «g».',alone:'ŋ',contrast:['n'],words:[{w:'sing',ipa:'sɪŋ',es:'cantar'},{w:'long',ipa:'lɑːŋ',es:'largo'}]},
      ]},
    ],
  },
});
