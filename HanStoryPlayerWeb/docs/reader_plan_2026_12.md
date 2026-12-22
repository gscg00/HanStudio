# Biblioteca: plan de libros (diciembre 2026)

Cada libro es `library/reader/<id>/<código>.json` (mismo formato que los cuentos A1 actuales) y se revisa con
`node scripts/check_reader_story.mjs <archivo>`. Japonés y chino separan cada palabra con «|».

Niveles: A1 → A2 → B1 → B2. Un nivel se abre cuando el anterior está terminado y cada libro se leyó 3 veces.

## Libros comunes a los 10 idiomas (escritos por HanStudio)

Categoría `animales` (divulgación sencilla: el alumno aprende algo real) y `mito` (mitos contados de nuevo,
dominio público). Los datos de cada ficha son los que hay que respetar.

### A1 · Animales
- **abejas** · «Las abejas» 🐝 — Viven juntas en una colmena. Hay una reina, muchas obreras y algunos zánganos.
  Las obreras vuelan de flor en flor, toman néctar y polen. Con el néctar hacen miel. Al visitar flores las
  polinizan: sin abejas habría menos frutas. Bailan para decir a las otras dónde hay flores. Una abeja vive
  unas semanas en verano. 120–180 palabras.
- **pulpo** · «El pulpo» 🐙 — Vive en el mar. Tiene ocho brazos con ventosas, tres corazones y sangre azul.
  Cambia de color para esconderse. Es muy inteligente: abre frascos, resuelve problemas. Si tiene miedo, suelta
  tinta negra y escapa. Come cangrejos y peces. 120–180 palabras.

### A2 · Animales
- **mariposa-monarca** · «La mariposa monarca» 🦋 — Naranja y negra. Cada otoño millones viajan desde Canadá
  y Estados Unidos hasta los bosques de oyamel de Michoacán y el Estado de México (unos 4 000 km). Pasan el
  invierno juntas en los árboles. En primavera vuelven al norte; el viaje completo lo hacen varias generaciones.
  La oruga come solo algodoncillo (asclepia), que la hace venenosa para los pájaros. Está en peligro por la
  pérdida de bosques y de algodoncillo. 220–300 palabras.
- **ballena-azul** · «La ballena azul» 🐋 — El animal más grande que ha existido: hasta unos 30 m y 150
  toneladas. Su corazón pesa unos 180 kilos (no «como un coche»: ese dato es falso). Come kril (pequeños crustáceos), hasta varias toneladas al
  día, filtrándolo con barbas. Canta: su sonido viaja cientos de kilómetros. Respira aire: sube a la superficie
  y lanza un chorro. Casi desaparece por la caza; hoy está protegida. Se puede ver en el Golfo de California.
  220–300 palabras.
- **ajolote** · «El ajolote» 🦎 — Anfibio de los canales de Xochimilco (Ciudad de México). Parece que siempre
  sonríe; tiene branquias como plumas a los lados de la cabeza. Se queda «niño» toda la vida (neotenia): vive
  en el agua. Puede regenerar patas, cola y hasta partes del corazón. Su nombre viene del náhuatl; se asocia
  con el dios Xólotl. En la naturaleza está en peligro crítico por la contaminación y peces introducidos.
  220–300 palabras.

### A2 · Mitología
- **conejo-luna** · «El conejo en la luna» 🐇 (México, tradición mexica) — Quetzalcóatl baja a la tierra como
  un hombre y camina mucho. Tiene hambre y está cansado. Un conejo que come hierba le ofrece hierba; él no come
  hierba. El conejo se ofrece a sí mismo como comida. Quetzalcóatl, conmovido, lo levanta hasta la luna para que
  todos recuerden su bondad: por eso vemos un conejo en la luna. 200–280 palabras.
- **quetzalcoatl-maiz** · «Quetzalcóatl y el maíz» 🌽 (mexica) — Los primeros humanos comían raíces. El maíz
  estaba escondido dentro de una montaña (Tonacatépetl). Una hormiga roja sabía el camino. Quetzalcóatl se
  convierte en hormiga negra, sigue a la hormiga roja por un camino estrecho, toma un grano y lo lleva a los
  humanos. Desde entonces los humanos siembran maíz. 220–300 palabras.
- **prometeo** · «Prometeo y el fuego» 🔥 (griego) — Prometeo, un titán, quiere a los humanos, que tienen
  frío y comen carne cruda. Zeus no quiere darles fuego. Prometeo roba fuego del Olimpo dentro de una caña
  (tallo de hinojo) y lo baja a la tierra. Zeus se enoja y lo encadena a una roca; un águila le come el hígado
  cada día y crece otra vez. Años después Heracles lo libera. 220–300 palabras.
- **icaro** · «Dédalo e Ícaro» 🪶 (griego) — Dédalo, gran inventor, y su hijo Ícaro están presos en la isla de
  Creta (el rey Minos). Dédalo hace alas con plumas y cera. Advierte: no vueles muy alto (el sol derrite la cera)
  ni muy bajo (el mar moja las plumas). Ícaro, feliz, sube demasiado; la cera se derrite y cae al mar. Dédalo
  llega solo y triste. 220–300 palabras.

### B1 · Mitología (con 2–3 capítulos)
- **persefone** · «Perséfone y las estaciones» 🌸 (griego) — Deméter, diosa de la cosecha; su hija Perséfone
  recoge flores. Hades la lleva al inframundo. Deméter la busca y, triste, deja de cuidar la tierra: nada crece,
  hay hambre. Zeus manda a Hermes. Perséfone comió semillas de granada en el inframundo, así que debe volver
  allí parte del año. Cuando está con su madre: primavera y verano; cuando está con Hades: otoño e invierno.
  400–600 palabras.
- **thor-martillo** · «El martillo de Thor» ⚡ (nórdico) — Thor despierta y su martillo Mjölnir no está. Loki
  descubre que el gigante Thrym lo tiene y solo lo devuelve si se casa con la diosa Freyja. Freyja se niega.
  Heimdall propone que Thor se disfrace de novia, con velo, y Loki de dama de compañía. En el banquete Thor come
  un buey entero y ocho salmones; Loki explica que la novia no comió en ocho días por la emoción. Thrym pone el
  martillo en las rodillas de la «novia» para bendecir la boda; Thor lo toma y vence a los gigantes. 450–650.
- **amaterasu** · «Amaterasu y la cueva» ☀️ (japonés, Kojiki) — Amaterasu, diosa del sol. Su hermano
  Susanoo, dios de las tormentas, hace destrozos. Ella, enojada, se encierra en una cueva (Ama-no-Iwato): el
  mundo queda a oscuras. Los dioses ponen un espejo y joyas en un árbol, hacen cantar a los gallos, y la diosa
  Ame-no-Uzume baila; todos ríen. Amaterasu, curiosa, abre un poco, ve su reflejo brillante en el espejo, sale y
  vuelve la luz. 400–600 palabras.
- **dangun** · «Dangun, el fundador de Corea» 🐻 (coreano, Samguk yusa) — Hwanung, hijo del rey del cielo
  Hwanin, baja al monte Taebaek. Un oso y un tigre quieren ser humanos. Les da ajo y artemisa (ssuk) y les pide
  quedarse 100 días en una cueva sin luz del sol. El tigre se rinde; la osa aguanta (21 días bastan en la
  versión clásica) y se vuelve mujer, Ungnyeo. Tiene un hijo con Hwanung: Dangun, que funda Gojoseon (fecha
  tradicional 2333 a. C.). En Corea se celebra Gaecheonjeol el 3 de octubre. 400–600 palabras.
- **nuwa** · «Nüwa y el cielo roto» 🌈 (chino) — Nüwa, diosa con cuerpo de serpiente, está sola y forma
  personas con barro amarillo del río; luego, cansada, moja una cuerda en el barro y la sacude: cada gota es una
  persona. Más tarde un pilar del cielo se rompe (pelea de Gonggong): fuego, inundaciones. Nüwa funde piedras de
  cinco colores y repara el cielo, y usa las patas de una tortuga gigante como nuevos pilares. 400–600 palabras.

## Libros propios de cada idioma (dominio público o licencia CC BY, adaptados)

Ver la lista en el encargo de cada agente. Siempre: texto adaptado por HanStudio al nivel, ortografía moderna,
y `credit` con autor original, licencia y fuente.

## Serie «Mitos nórdicos» (prioridad del alumno: mucho contenido de Thor, Odín, Loki…)

Fuente: Edda prosaica de Snorri y Edda poética (dominio público); versiones propias de HanStudio.
Personajes con nombre fijo en todos los idiomas (forma habitual de cada idioma): Odín, Thor, Loki, Frigg,
Freyja, Baldr, Tyr, Heimdall, Idun, Sif, Fenrir, Jörmungandr, Hel, Sleipnir, Mjölnir, Asgard, Midgard,
Yggdrasil, Valhalla, Ragnarök. Categoría `mito`, serie `nordicos` con su número de orden.

### A2 (200–300 palabras)
1. **norse-creacion** · «El origen del mundo» 🌌 — Al principio solo hay un gran vacío (Ginnungagap) entre
   el hielo (Niflheim) y el fuego (Muspelheim). Del hielo que se derrite nace el gigante Ymir y la vaca
   Audhumla, que lame el hielo salado y libera a Buri, abuelo de Odín. Odín y sus hermanos Vili y Vé vencen a
   Ymir y hacen el mundo con su cuerpo: tierra (carne), mar (sangre), montañas (huesos), cielo (cráneo).
   El fresno Yggdrasil une los nueve mundos. De dos troncos en la playa hacen a los primeros humanos, Ask y Embla.
2. **odin-ojo** · «El ojo de Odín» 👁️ — Odín quiere saberlo todo. El pozo de Mímir, bajo una raíz de
   Yggdrasil, da sabiduría. Mímir pide un ojo; Odín se lo da y bebe. Después se cuelga nueve noches del árbol,
   herido por su lanza, sin comer ni beber, y descubre las runas. Tiene dos cuervos, Hugin (pensamiento) y
   Munin (memoria), que vuelan cada día por el mundo y le cuentan todo; y el caballo de ocho patas Sleipnir.
3. **cabello-sif** · «El cabello de Sif» ✨ — Loki, por broma, corta el cabello dorado de Sif, esposa de
   Thor. Thor, furioso, lo amenaza. Loki promete arreglarlo: los enanos hijos de Ivaldi hacen un cabello de
   oro que crece, el barco Skidbladnir y la lanza Gungnir. Loki apuesta su cabeza con los enanos Brokk y
   Sindri a que no hacen mejores tesoros; se convierte en mosca y los molesta. Hacen el anillo Draupnir, el
   jabalí de oro y el martillo Mjölnir, con el mango un poco corto por la mosca. Los dioses eligen Mjölnir.
   Loki no pierde la cabeza (la cabeza sí, el cuello no), pero le cosen los labios.

### B1 (400–650 palabras, 2–3 capítulos)
4. **thor-martillo** · «El martillo de Thor» (ficha de arriba).
5. **thor-utgarda** · «Thor en Utgarda» 🏔️ — Thor, Loki y el joven Thjalfi viajan a la tierra de los
   gigantes. Duermen en una «casa» que es el guante del gigante Skrymir. En Utgarda, el rey Utgarda-Loki los
   pone a prueba: Loki come contra Logi y pierde; Thjalfi corre contra Hugi y pierde; Thor no puede vaciar un
   cuerno, ni levantar un gato, y la anciana Elli lo derriba. Al irse, el rey confiesa la magia: Logi era el
   fuego, Hugi el pensamiento, el cuerno estaba unido al mar (bajó la marea), el gato era la serpiente de
   Midgard y Elli era la vejez. Thor levanta el martillo, pero el castillo desaparece.
6. **idun-manzanas** · «Las manzanas de Idun» 🍏 — Las manzanas de Idun mantienen jóvenes a los dioses. El
   gigante Thjazi, en forma de águila, atrapa a Loki y lo obliga a prometer que le llevará a Idun. Loki la saca
   de Asgard con engaños; Thjazi se la lleva. Los dioses envejecen. Amenazan a Loki; él, con el traje de plumas
   de halcón de Freyja, vuela a buscarla, la convierte en nuez y la trae. Thjazi lo persigue como águila; los
   dioses encienden fuego en la muralla y el águila se quema. Los dioses vuelven a ser jóvenes.
7. **fenrir** · «Fenrir y la cadena» 🐺 — Fenrir, hijo de Loki, es un lobo que crece demasiado. Los dioses
   temen una profecía. Rompe dos cadenas (Leding y Dromi). Los enanos hacen Gleipnir, fina como una cinta, con
   seis cosas que no existen: el ruido de los pasos de un gato, la barba de una mujer, las raíces de una
   montaña, los tendones de un oso, el aliento de un pez y la saliva de un pájaro. Fenrir desconfía y pide que
   un dios ponga la mano en su boca. Solo Tyr se atreve. Fenrir no puede soltarse y le arranca la mano.
8. **muralla-asgard** · «La muralla de Asgard» 🐎 — Un constructor ofrece levantar una muralla en un invierno a
   cambio de Freyja, el sol y la luna. Loki aconseja aceptar con condiciones imposibles. El constructor trabaja
   con su caballo Svadilfari y casi termina. Los dioses culpan a Loki. Loki se convierte en yegua y se lleva al
   caballo; la obra no se termina; el constructor era un gigante y Thor lo vence. Loki tiene después un potro
   gris de ocho patas: Sleipnir, que regala a Odín.

### B2 (700–1100 palabras, 3 capítulos)
9. **muerte-baldr** · «La muerte de Baldr» 🌿 — Baldr, el dios más bello y querido, sueña con su muerte. Su
   madre Frigg hace jurar a todas las cosas que no le harán daño, menos al muérdago, que le parece demasiado
   joven. Los dioses juegan a lanzarle cosas. Loki, disfrazado, lo averigua, hace un dardo de muérdago y se lo
   da a Hödr, el hermano ciego, que lo lanza: Baldr muere. Hermod cabalga en Sleipnir nueve noches hasta Hel;
   Hel lo dejará volver si todas las cosas lloran por él. Todo llora menos una giganta, Thökk (Loki disfrazado).
10. **castigo-loki** · «El castigo de Loki» 🐍 — Loki huye y se esconde en una casa con cuatro puertas; de día
   se convierte en salmón. Inventa la red y la quema al ver llegar a los dioses; ellos ven las cenizas y hacen
   otra. Thor lo atrapa por la cola (por eso el salmón es fino por detrás). Lo atan a tres rocas; Skadi pone una
   serpiente que gotea veneno sobre su cara. Su esposa Sigyn sostiene un cuenco; cuando lo vacía, el veneno cae y
   Loki se retuerce: así se explican los terremotos. Estará atado hasta el Ragnarök.
11. **ragnarok** · «Ragnarök» 🔥 — Tres inviernos sin verano (Fimbulvetr), guerras entre hermanos. Los lobos
   se tragan al sol y a la luna. Fenrir y Loki se liberan; Heimdall toca el cuerno Gjallarhorn. Batalla en la
   llanura de Vigrid: Fenrir devora a Odín y Vidar lo venga; Thor mata a Jörmungandr, da nueve pasos y muere
   por el veneno; Loki y Heimdall se matan; Surt incendia el mundo, que se hunde en el mar. Después la tierra
   surge verde, vuelven Baldr y Hödr, y dos humanos, Líf y Lífthrasir, que se escondieron en Yggdrasil, empiezan
   de nuevo.

## A1 · Libros extra (ruso, alemán, francés y coreano)

Se leen como cualquier A1, pero son **extra**: no hacen falta para abrir A2 (`extra: true` en el índice).
Frases de 4–10 palabras, presente casi siempre (los mitos y fábulas pueden usar presente narrativo).

### Mitos nórdicos para empezar (serie `nordicos`, órdenes 1–3; la serie A2–B2 pasa a 4–14)
- **norse-dioses** · «Los dioses de Asgard» 🏰 — Presentación: Asgard es la casa de los dioses, en lo alto del
  árbol del mundo. Odín es el rey: es viejo y sabio, tiene un solo ojo, dos cuervos (Hugin y Munin) que le traen
  noticias y un caballo de ocho patas (Sleipnir). Thor es su hijo: es muy fuerte, tiene barba roja y un martillo
  (Mjölnir); cuando lanza el martillo, hay truenos. Loki es listo y bromista; a veces ayuda, a veces hace
  problemas. Freyja es la diosa del amor; tiene un carro tirado por dos gatos. Heimdall vigila el puente del
  arcoíris (Bifröst). 130–200 palabras.
- **thor-cabras** · «Thor y sus cabras» 🐐 — Thor viaja en un carro tirado por dos cabras (Tanngrisnir y
  Tanngnjóstr). Una noche duerme en la casa de un campesino pobre. No hay comida: Thor mata sus cabras, las cocina
  y comparte la cena. Pide a todos poner los huesos sobre las pieles. El hijo del campesino (Thjalfi) rompe un
  hueso para comer el tuétano. En la mañana Thor levanta su martillo y las cabras viven otra vez, pero una cojea.
  Thor se enoja mucho; la familia tiene miedo. Para pedir perdón, le dan a sus dos hijos (Thjalfi y Röskva), que
  se van con Thor como sus ayudantes. 150–220 palabras.
- **nueve-mundos** · «Los nueve mundos» 🌳 — Un árbol enorme, el fresno Yggdrasil, sostiene nueve mundos. Arriba
  está Asgard (los dioses). En el medio está Midgard (las personas), rodeado por el mar y por una serpiente
  gigante. Jotunheim es la tierra de los gigantes (frío, montañas). Hay un mundo de fuego (Muspelheim) y uno de
  hielo y niebla (Niflheim). Los enanos viven bajo la tierra y hacen cosas maravillosas. Abajo está el mundo de
  los muertos (Hel). Una ardilla (Ratatösk) corre por el tronco y lleva mensajes (y chismes) entre un águila
  arriba y un dragón abajo que muerde las raíces. Bifröst, el puente del arcoíris, une Asgard y Midgard.
  130–200 palabras. (No hace falta nombrar los nueve; elige los más claros.)

### Fábulas de Esopo (dominio público, categoría `cuento`, autor «Esopo»), 100–170 palabras, con su moraleja
- **zorra-uvas** · «La zorra y las uvas» 🍇 — La zorra tiene hambre, ve uvas altas, salta y no llega; se va
  diciendo «están verdes». Moraleja: despreciar lo que no podemos tener.
- **leon-raton** · «El león y el ratón» 🦁 — El ratón despierta al león; el león lo deja ir; el ratón promete
  ayudarlo y el león se ríe. Cazadores atrapan al león en una red; el ratón muerde la red y lo libera. Moraleja:
  los pequeños también pueden ayudar.
- **cigarra-hormiga** · «La cigarra y la hormiga» 🐜 — En verano la cigarra canta y la hormiga trabaja y guarda
  comida. En invierno la cigarra tiene hambre y pide comida. (Final amable: la hormiga comparte, pero la cigarra
  aprende.) Moraleja: hay que prepararse.
- **cuervo-zorra** · «El cuervo y la zorra» 🧀 — El cuervo tiene un queso en el pico. La zorra lo halaga: «¡qué
  bonito eres, seguro cantas muy bien!». El cuervo canta, el queso cae y la zorra se lo come. Moraleja: cuidado
  con quien te halaga.

### Animales (categoría `animales`), 120–180 palabras, solo datos ciertos
- **lobo** · «El lobo» 🐺 — Vive en manada (una familia), con una pareja que la guía. Aúlla para hablar con su
  manada. Caza en grupo animales grandes (ciervos, alces). Tiene muy buen olfato y oído. Es el antepasado del
  perro. En México vive el lobo mexicano, que casi desapareció y hoy se protege.
- **pinguino** · «El pingüino» 🐧 — Es un ave, pero no vuela: nada muy bien y usa las alas como aletas. Casi todos
  viven en el hemisferio sur (hay uno en las islas Galápagos, en el ecuador). Come peces y kril. El pingüino
  emperador vive en la Antártida; el padre cuida el huevo sobre sus patas durante el invierno.
- **colibri** · «El colibrí» 🐦 — Es el ave más pequeña: algunos pesan unos pocos gramos (el más pequeño, en Cuba,
  menos de dos gramos). Mueve las alas muy rápido (decenas de veces por segundo) y puede volar hacia atrás. Toma
  néctar de las flores con su lengua larga y ayuda a polinizarlas. Vive solo en América; México tiene muchas
  especies.
- **tortuga-marina** · «La tortuga marina» 🐢 — Vive en el mar y respira aire. La hembra sale a la playa de noche,
  cava un hoyo en la arena y pone muchos huevos; luego vuelve al mar. Las crías nacen y corren al mar. Muchas
  vuelven, ya adultas, a la playa donde nacieron. México tiene playas muy importantes para ellas (Oaxaca, por
  ejemplo). Las bolsas de plástico en el mar les hacen daño.
- **elefante** · «El elefante» 🐘 — Es el animal terrestre más grande. Usa la trompa como mano y nariz: toma
  agua, comida y saluda. Hay elefantes en África y en Asia. Vive en familia y una hembra vieja guía la manada.
  Come plantas muchas horas al día. Tiene muy buena memoria. Se comunica con sonidos muy graves.

### Un cuento tradicional propio de cada idioma (categoría `cuento`, «Tradicional»), 150–300 palabras
- ruso: **repka** · «El nabo gigante» 🥕 (Репка: abuelo, abuela, nieta, perrita, gata y ratón jalan juntos) y
  **kolobok** · «Kolobok, el panecito» 🍞 (se escapa rodando; liebre, lobo, oso; la zorra lo engaña y se lo come).
- coreano: **hacha-oro** · «El hacha de oro y el hacha de plata» 🪓 (금도끼 은도끼: el leñador honrado y el
  espíritu del lago; el vecino codicioso pierde su hacha) y **kongjwi** · «Kongjwi y Patjwi» 👡 (콩쥐팥쥐, versión
  corta: la madrastra le da tareas imposibles y la ayudan un sapo, gorriones y una vaca; pierde un zapato y el
  magistrado la busca; final feliz sin crueldad).
- alemán: **olla-dulce** · «La olla mágica» 🍯 (Der süße Brei, Grimm: «Töpfchen, koche!» / «Töpfchen, steh!»;
  la madre olvida las palabras y la papilla llena el pueblo).
- francés: **guante** · «El guante» 🧤 (La moufle, cuento popular ucraniano muy contado en Francia: un niño
  pierde un guante en la nieve; entran ratón, rana, liebre, zorra, jabalí, oso… y al final un grillo/ratoncito
  más y el guante revienta).

### Global Storybooks
Dos cuentos más por idioma, de los más fáciles (nivel 1–2), con licencia exactamente CC-BY, igual que antes.
Antes de elegir, mira `library/reader/index.json`: no repitas un cuento que ya esté en ese idioma. Usa como id el
nombre inglés del archivo de asp-source (`gs-<nombre-en-inglés>`) para que el mismo cuento comparta id.
