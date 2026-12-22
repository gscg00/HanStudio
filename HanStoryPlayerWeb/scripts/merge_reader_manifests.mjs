#!/usr/bin/env node
// Junta en library/reader/index.json los libros nuevos que describen los manifiestos
// (<código>-<ola>.json). Recalcula las palabras con el validador y no duplica entradas.
// Uso: node scripts/merge_reader_manifests.mjs <carpeta de manifiestos>
import fs from 'node:fs';
import path from 'node:path';
import{storyWordCount,storyProblems}from'../src/reader_logic.js';

const ROOT=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..','library','reader');
const SHARED={
  'norse-dioses':{titleEs:'Los dioses de Asgard',author:'Tradicional',origin:'Mito nórdico',cover:'🏰',colors:['#cdb4db','#3c2a4d'],category:'mito',series:'nordicos',order:1,extra:true},
  'thor-cabras':{titleEs:'Thor y sus cabras',author:'Tradicional',origin:'Mito nórdico',cover:'🐐',colors:['#e9c46a','#5c4a1c'],category:'mito',series:'nordicos',order:2,extra:true},
  'nueve-mundos':{titleEs:'Los nueve mundos',author:'Tradicional',origin:'Mito nórdico',cover:'🌳',colors:['#95d5b2','#1b4332'],category:'mito',series:'nordicos',order:3,extra:true},
  'zorra-uvas':{titleEs:'La zorra y las uvas',author:'Esopo',origin:'Fábula griega',cover:'🍇',colors:['#c77dff','#3c096c'],category:'cuento',extra:true},
  'leon-raton':{titleEs:'El león y el ratón',author:'Esopo',origin:'Fábula griega',cover:'🦁',colors:['#ffd166','#7a4f01'],category:'cuento',extra:true},
  'cigarra-hormiga':{titleEs:'La cigarra y la hormiga',author:'Esopo',origin:'Fábula griega',cover:'🐜',colors:['#b5e48c','#34502b'],category:'cuento',extra:true},
  'cuervo-zorra':{titleEs:'El cuervo y la zorra',author:'Esopo',origin:'Fábula griega',cover:'🧀',colors:['#fde68a','#3f3f46'],category:'cuento',extra:true},
  lobo:{titleEs:'El lobo',author:'HanStudio',origin:'Divulgación',cover:'🐺',colors:['#ced4da','#343a40'],category:'animales',extra:true},
  pinguino:{titleEs:'El pingüino',author:'HanStudio',origin:'Divulgación',cover:'🐧',colors:['#caf0f8','#023e8a'],category:'animales',extra:true},
  colibri:{titleEs:'El colibrí',author:'HanStudio',origin:'Divulgación',cover:'🐦',colors:['#80ed99','#22577a'],category:'animales',extra:true},
  'tortuga-marina':{titleEs:'La tortuga marina',author:'HanStudio',origin:'Divulgación',cover:'🐢',colors:['#90e0ef','#0b525b'],category:'animales',extra:true},
  elefante:{titleEs:'El elefante',author:'HanStudio',origin:'Divulgación',cover:'🐘',colors:['#d6ccc2','#4a4e69'],category:'animales',extra:true},
  repka:{titleEs:'El nabo gigante',author:'Tradicional',origin:'Cuento ruso',cover:'🥕',colors:['#ffb703','#6a4c00'],category:'cuento',extra:true},
  kolobok:{titleEs:'Kolobok, el panecito',author:'Tradicional',origin:'Cuento ruso',cover:'🍞',colors:['#f4a261','#6b3e1f'],category:'cuento',extra:true},
  'hacha-oro':{titleEs:'El hacha de oro y el hacha de plata',author:'Tradicional',origin:'Cuento coreano',cover:'🪓',colors:['#ffe066','#5c4b00'],category:'cuento',extra:true},
  kongjwi:{titleEs:'Kongjwi y Patjwi',author:'Tradicional',origin:'Cuento coreano',cover:'👡',colors:['#ffc8dd','#6d2e46'],category:'cuento',extra:true},
  'olla-dulce':{titleEs:'La olla mágica',author:'Hermanos Grimm',origin:'Cuento alemán',cover:'🍯',colors:['#ffd6a5','#7f4f24'],category:'cuento',extra:true},
  guante:{titleEs:'El guante',author:'Tradicional',origin:'Cuento ucraniano',cover:'🧤',colors:['#bde0fe','#1d3557'],category:'cuento',extra:true},
  abejas:{titleEs:'Las abejas',author:'HanStudio',origin:'Divulgación',cover:'🐝',colors:['#ffd166','#b07d12'],category:'animales'},
  pulpo:{titleEs:'El pulpo',author:'HanStudio',origin:'Divulgación',cover:'🐙',colors:['#f28482','#7d2e46'],category:'animales'},
  'mariposa-monarca':{titleEs:'La mariposa monarca',author:'HanStudio',origin:'Divulgación',cover:'🦋',colors:['#f4a261','#8a3b12'],category:'animales'},
  'ballena-azul':{titleEs:'La ballena azul',author:'HanStudio',origin:'Divulgación',cover:'🐋',colors:['#90caf9','#1d4e89'],category:'animales'},
  ajolote:{titleEs:'El ajolote',author:'HanStudio',origin:'Divulgación',cover:'🦎',colors:['#f7b2bd','#8c4a62'],category:'animales'},
  'conejo-luna':{titleEs:'El conejo en la luna',author:'Tradicional',origin:'Mito mexica',cover:'🐇',colors:['#cdb4db','#3c3a6e'],category:'mito'},
  'quetzalcoatl-maiz':{titleEs:'Quetzalcóatl y el maíz',author:'Tradicional',origin:'Mito mexica',cover:'🌽',colors:['#f6d55c','#3a7d44'],category:'mito'},
  prometeo:{titleEs:'Prometeo y el fuego',author:'Tradicional',origin:'Mito griego',cover:'🔥',colors:['#f8961e','#7a1f1f'],category:'mito'},
  icaro:{titleEs:'Dédalo e Ícaro',author:'Tradicional',origin:'Mito griego',cover:'🪶',colors:['#a2d2ff','#3d5a80'],category:'mito'},
  persefone:{titleEs:'Perséfone y las estaciones',author:'Tradicional',origin:'Mito griego',cover:'🌸',colors:['#ffafcc','#6d3b5c'],category:'mito'},
  'norse-creacion':{titleEs:'El origen del mundo',author:'Tradicional',origin:'Mito nórdico',cover:'🌌',colors:['#a9def9','#1b2a49'],category:'mito',series:'nordicos',order:4},
  'odin-ojo':{titleEs:'El ojo de Odín',author:'Tradicional',origin:'Mito nórdico',cover:'👁️',colors:['#c9ada7','#22223b'],category:'mito',series:'nordicos',order:5},
  'cabello-sif':{titleEs:'El cabello de Sif',author:'Tradicional',origin:'Mito nórdico',cover:'✨',colors:['#ffe066','#8a6d1d'],category:'mito',series:'nordicos',order:6},
  'thor-martillo':{titleEs:'El martillo de Thor',author:'Tradicional',origin:'Mito nórdico',cover:'⚡',colors:['#bde0fe','#2b3a55'],category:'mito',series:'nordicos',order:7},
  'thor-utgarda':{titleEs:'Thor en Utgard',author:'Tradicional',origin:'Mito nórdico',cover:'🏔️',colors:['#dee2e6','#3d405b'],category:'mito',series:'nordicos',order:8},
  'idun-manzanas':{titleEs:'Las manzanas de Idun',author:'Tradicional',origin:'Mito nórdico',cover:'🍏',colors:['#b5e48c','#386641'],category:'mito',series:'nordicos',order:9},
  fenrir:{titleEs:'Fenrir y la cadena',author:'Tradicional',origin:'Mito nórdico',cover:'🐺',colors:['#adb5bd','#343a40'],category:'mito',series:'nordicos',order:10},
  'muralla-asgard':{titleEs:'La muralla de Asgard',author:'Tradicional',origin:'Mito nórdico',cover:'🐎',colors:['#e9c46a','#5c4d3c'],category:'mito',series:'nordicos',order:11},
  'muerte-baldr':{titleEs:'La muerte de Baldr',author:'Tradicional',origin:'Mito nórdico',cover:'🌿',colors:['#caffbf','#2d6a4f'],category:'mito',series:'nordicos',order:12},
  'castigo-loki':{titleEs:'El castigo de Loki',author:'Tradicional',origin:'Mito nórdico',cover:'🐍',colors:['#9bf6ff','#1d3557'],category:'mito',series:'nordicos',order:13},
  ragnarok:{titleEs:'Ragnarök',author:'Tradicional',origin:'Mito nórdico',cover:'🔥',colors:['#ffadad','#590d22'],category:'mito',series:'nordicos',order:14},
  amaterasu:{titleEs:'Amaterasu y la cueva',author:'Tradicional',origin:'Mito japonés',cover:'☀️',colors:['#ffd6a5','#a4452c'],category:'mito'},
  dangun:{titleEs:'Dangun, el fundador de Corea',author:'Tradicional',origin:'Mito coreano',cover:'🐻',colors:['#d4a373','#5e3b1f'],category:'mito'},
  nuwa:{titleEs:'Nüwa y el cielo roto',author:'Tradicional',origin:'Mito chino',cover:'🌈',colors:['#b8e0d2','#40607a'],category:'mito'},
};
const dir=process.argv[2];if(!dir)throw new Error('Falta la carpeta de manifiestos');
const indexFile=path.join(ROOT,'index.json'),index=JSON.parse(fs.readFileSync(indexFile,'utf8'));
let added=0;const errors=[];
for(const file of fs.readdirSync(dir).filter(name=>/^[a-z]{2}-w\d+\.json$/.test(name)).sort()){
  const code=file.slice(0,2);
  for(const entry of JSON.parse(fs.readFileSync(path.join(dir,file),'utf8'))){
    const storyFile=path.join(ROOT,entry.id,`${code}.json`);
    if(!fs.existsSync(storyFile)){errors.push(`${file}: falta ${entry.id}/${code}.json`);continue;}
    const data=JSON.parse(fs.readFileSync(storyFile,'utf8')),problems=storyProblems(data);
    if(problems.length){errors.push(`${entry.id}/${code}: ${problems.length} problemas (${problems[0]})`);continue;}
    let story=index.stories.find(item=>item.id===entry.id);
    if(!story){
      const meta=SHARED[entry.id]||{titleEs:entry.titleEs,author:entry.author,origin:entry.origin,cover:entry.cover,colors:entry.colors,category:entry.category};
      const{extra,...rest}=meta;story={id:entry.id,...rest,languages:{}};index.stories.push(story);
    }
    if(!story.category)story.category=entry.category||'cuento';
    story.languages[code]={title:data.title,level:data.level||entry.level,words:storyWordCount(data),...(entry.credit?{credit:entry.credit}:{}),...(entry.extra||SHARED[entry.id]?.extra?{extra:true}:{})};
    added++;
  }
}
// Orden: por el primer nivel en que aparece, y dentro por categoría.
const levelRank=story=>Math.min(...Object.values(story.languages).map(info=>['A1','A2','B1','B2'].indexOf(info.level)));
index.stories.sort((a,b)=>levelRank(a)-levelRank(b));
fs.writeFileSync(indexFile,JSON.stringify(index,null,2)+'\n');
console.log(`${added} libros en el índice.`);
if(errors.length){console.log('Con problemas (no añadidos):');for(const error of errors)console.log('  '+error);process.exitCode=1;}
