const SHELL='hanstory-shell-v254';
const GUIDED_COURSE_LANGUAGES=['English','Korean','Russian','Italian','French','German','Chinese','Portuguese','Arabic'];
const GUIDED_COURSE_UNITS=[
  'reading','survival','essentials','questions','time','vocabulary','reading-bridge','story-bridge',
  'a1-1-identity','a1-1-people','a1-1-home','a1-1-routine','a1-1-food','a1-1-places',
  'a1-2-shopping','a1-2-time','a1-2-transport','a1-2-health','a1-2-weather','a1-2-social',
  'a2-1-past','a2-1-future','a2-1-comparison','a2-1-ability','a2-1-services','a2-1-conversation',
  'a2-2-opinions','a2-2-experiences','a2-2-workStudy','a2-2-technology','a2-2-culture','a2-2-problemSolving',
  'b1-1-narrative','b1-1-cause-effect','b1-1-media','b1-1-emotions','b1-1-society','b1-1-register',
  'b1-2-conditions','b1-2-nuance','b1-2-negotiation','b1-2-projects','b1-2-perspectives','b1-2-conversation'
];
const GUIDED_COURSE_ASSETS=GUIDED_COURSE_LANGUAGES.flatMap(language=>[
  `./library/courses/${language}/course.json`,
  `./library/courses/${language}/audio_manifest.json`,
  ...GUIDED_COURSE_UNITS.map(unit=>`./library/courses/${language}/units/${unit}.json`)
]);
// La ruta histórica /library/courses/Japanese/audio/ también queda cubierta por guidedCourseAudio.
const ASSETS=[
  './','./index.html','./assets/styles.css','./assets/teaching.css','./assets/navigation.css',
  './assets/japanese_course.css','./assets/guided_course_levels.css','./assets/japanese_lesson.css','./assets/icon-192.svg','./assets/icon-512.svg',
  './src/app.js','./src/storage.js','./src/branding.js','./src/config.example.js','./src/config.local.js','./src/public_config.js',
  './src/auth_service.js','./src/local_progress_store.js','./src/cloud_progress_store.js',
  './src/progress_merge.js','./src/sync_service.js','./src/account_ui.js','./src/user_settings.js','./src/xp_service.js','./src/friends_service.js',
  './src/beginner_courses.js','./src/data/zero_courses.js','./src/japanese_course_app.js','./src/guided_phrase_support.js',
  './src/japanese_course_logic.js','./src/guided_course_config.js','./src/guided_course_logic.js',
  './src/guided_course_answers.js','./src/guided_speech_recognition.js','./src/guided_virtual_keyboard.js',
  './src/guided_activity_quality.js','./src/serial_task_queue.js',
  './src/guided_answer_variants.js',
  './src/guided_learning_feedback.js',
  './src/guided_retry.js',
  './src/guided_teaching_links.js',
  './src/daily_class.js','./src/class_plan.js','./src/data/class_rules.js','./src/data/unit_rules.js','./src/data/advanced_classes.js','./src/data/advanced_german.js','./src/data/advanced_french.js','./src/data/advanced_korean.js','./src/data/extra_unit_rules.js','./src/data/word_packs.js','./src/data/output_prompts.js','./src/study_plan.js','./src/sentence_cards.js','./src/reader_logic.js','./src/reader_ui.js','./src/data/long_readings.js','./src/data/comics/French.js','./src/data/comics/German.js','./src/data/comics/Korean.js','./src/data/comics/English.js','./src/data/long_readings_de.js','./src/data/long_readings_fr.js','./src/data/long_readings_ko.js','./src/data/advanced_english_b1plus.js','./src/data/advanced_english_b2.js','./src/syllabus.js','./src/daily_class_ui.js','./src/notebook.js','./src/notebook_ui.js','./src/sounds_ui.js','./src/ipa_ui.js','./src/ipa_course_logic.js','./src/data/ipa_course.js','./src/language_theme.js','./src/data/illustrations.js','./assets/daily_class.css','./assets/redesign.css','./assets/theme.css','./assets/reader.css','./src/home_summary.js','./src/profile_ui.js','./src/videos_ui.js','./src/hangul_blocks.js','./src/native_typing.js','./src/typing_logic.js','./src/typing_ui.js','./src/ui_icons.js','./src/kana_anim.js',
  './src/daily_game.js','./src/voices.js','./src/daily_game_logic.js','./src/recap/recap_timeline.js','./src/recap/recap_player.js','./src/recap/recap_pace.js','./src/recap/lib/h.js','./src/recap/lib/sound.js','./src/recap/styles/index.js','./src/recap/styles/shared.js','./src/recap/styles/whiteboard.js','./src/recap/styles/kawaii.js','./src/recap/styles/shadow.js','./src/recap/styles/techglow.js','./src/recap/styles/papercraft.js','./src/recap/styles/ukiyoe.js','./src/recap/styles/origami.js','./src/recap/styles/noir.js','./src/recap/styles/halftone.js','./src/recap/styles/claymation.js',
  './manifest.webmanifest','./library/library.json','./library/ipa/audio.json','./library/reader/index.json',
  './library/courses/Korean/units/hangul-foundations.json',
  './library/courses/English/units/reading-foundations.json',
  './library/courses/Russian/units/reading-foundations.json',
  './library/courses/Italian/units/reading-foundations.json',
  './library/courses/French/units/reading-foundations.json',
  './library/courses/German/units/reading-foundations.json',
  './library/courses/Chinese/units/reading-foundations.json',
  './library/courses/Portuguese/units/reading-foundations.json',
  './library/courses/Arabic/units/reading-foundations.json',
  './library/courses/Japanese/units/reading-foundations.json',
  './library/courses/Japanese/course.json','./library/courses/Japanese/units/hiragana-01.json',
  './library/courses/Japanese/units/katakana.json','./library/courses/Japanese/units/rhythm.json',
  './library/courses/Japanese/units/first-words.json','./library/courses/Japanese/units/first-sentences.json',
  './library/courses/Japanese/units/basic-verbs.json','./library/courses/Japanese/units/adjectives.json',
  './library/courses/Japanese/units/functional-a1.json','./library/courses/Japanese/units/starter-kanji.json',
  './library/courses/Japanese/units/story-bridge.json',
  './library/courses/Japanese/units/a1-1-identity.json','./library/courses/Japanese/units/a1-1-people.json',
  './library/courses/Japanese/units/a1-1-home.json','./library/courses/Japanese/units/a1-1-routine.json',
  './library/courses/Japanese/units/a1-1-food.json','./library/courses/Japanese/units/a1-1-places.json',
  './library/courses/Japanese/units/a1-2-shopping.json','./library/courses/Japanese/units/a1-2-time.json',
  './library/courses/Japanese/units/a1-2-transport.json','./library/courses/Japanese/units/a1-2-health.json',
  './library/courses/Japanese/units/a1-2-weather.json','./library/courses/Japanese/units/a1-2-social.json',
  './library/courses/Japanese/units/a2-1-past.json','./library/courses/Japanese/units/a2-1-future.json',
  './library/courses/Japanese/units/a2-1-comparison.json','./library/courses/Japanese/units/a2-1-ability.json',
  './library/courses/Japanese/units/a2-1-services.json','./library/courses/Japanese/units/a2-1-conversation.json',
  './library/courses/Japanese/units/a2-2-opinions.json','./library/courses/Japanese/units/a2-2-experiences.json',
  './library/courses/Japanese/units/a2-2-workStudy.json','./library/courses/Japanese/units/a2-2-technology.json',
  './library/courses/Japanese/units/a2-2-culture.json','./library/courses/Japanese/units/a2-2-problemSolving.json',
  './library/courses/Japanese/units/b1-1-narrative.json','./library/courses/Japanese/units/b1-1-cause-effect.json',
  './library/courses/Japanese/units/b1-1-media.json','./library/courses/Japanese/units/b1-1-emotions.json',
  './library/courses/Japanese/units/b1-1-society.json','./library/courses/Japanese/units/b1-1-register.json',
  './library/courses/Japanese/units/b1-2-conditions.json','./library/courses/Japanese/units/b1-2-nuance.json',
  './library/courses/Japanese/units/b1-2-negotiation.json','./library/courses/Japanese/units/b1-2-projects.json',
  './library/courses/Japanese/units/b1-2-perspectives.json','./library/courses/Japanese/units/b1-2-conversation.json',
  './library/courses/Japanese/audio_manifest.json',
  ...GUIDED_COURSE_ASSETS
];
self.addEventListener('install',event=>event.waitUntil(
  caches.open(SHELL).then(cache=>cache.addAll(ASSETS.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting())
));
self.addEventListener('activate',event=>event.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('hanstory-shell-')&&key!==SHELL).map(key=>caches.delete(key)))).then(()=>self.clients.claim())
));
self.addEventListener('fetch',event=>{
  const requestUrl=new URL(event.request.url);
  if(requestUrl.origin!==self.location.origin){event.respondWith(fetch(event.request));return;}
  if(['code','token','access_token','refresh_token','error'].some(key=>requestUrl.searchParams.has(key))||requestUrl.searchParams.has('auth')){event.respondWith(fetch(event.request,{cache:'no-store'}));return;}
  const guidedCourseAudio=/\/library\/courses\/[^/]+\/audio\/|\/library\/ipa\//.test(requestUrl.pathname);
  const fresh=requestUrl.pathname.endsWith('/library/library.json')||['document','script','style'].includes(event.request.destination)||requestUrl.pathname.endsWith('/manifest.webmanifest');
  if(fresh||guidedCourseAudio){
    event.respondWith(fetch(event.request,{cache:'no-store'}).then(response=>{
      const copy=response.clone();
      caches.open(SHELL).then(cache=>cache.put(event.request,copy));
      return response;
    }).catch(()=>caches.match(event.request)));
    return;
  }
  event.respondWith(caches.match(event.request).then(response=>response||fetch(event.request)));
});
self.addEventListener('message',event=>{
  if(event.data?.type==='SKIP_WAITING'){self.skipWaiting();return;}
  if(event.data?.type==='CHECK_UPDATES')fetch(new URL('./library/library.json',self.registration.scope),{cache:'no-store'}).then(response=>caches.open(SHELL).then(cache=>cache.put('./library/library.json',response)));
});
