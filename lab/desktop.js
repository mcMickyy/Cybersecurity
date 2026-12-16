import {rooms} from './rooms.js?v=2';
import {eventsView} from './events.js';
import {mountTerminal,instructions} from './shell.js?v=2';

const $=selector=>document.querySelector(selector);
const icon=name=>'<svg aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const apps={
  rooms:['Комнаты','layers'],
  files:['Файлы','folder-closed'],
  terminal:['Терминал','terminal'],
  events:['События','history'],
  notes:['Блокнот','notebook-pen'],
  help:['Справка','circle-help']
};
const desktop=$('#desktop');
const dialog=$('#dialog');
const narrow=matchMedia('(max-width:860px)');
const windows=new Map();
const sessions=new Map();
const difficulty=['Базовая','Средняя','Высокая'];
let filter='all';
let query='';
let levelFilter='';
let focusId='';
let active;
const home={id:'home',title:'Свободный режим',tasks:[],files:{
  'readme.txt':'Добро пожаловать в КиберОС. Здесь можно освоиться без заданий и оценок.\n\nОткрой терминал и введи ls. Чтобы найти отключение в журнале, выполни grep offline logs/status.log.\n\nЗаметки свободного режима хранятся отдельно. Для начала расследования открой «Комнаты».',
  'system/info.txt':'КиберОС 2.0\nПользователь analyst\nУчебная среда в браузере\nФайлы учебных задач доступны только для чтения. Твои записи хранятся в ~/notes.txt.',
  'logs/status.log':'14:00 gateway online\n14:03 chat online\n14:05 chat offline\n14:07 chat online'
}};
let toastTimer;
let local=true;
let profile=0;
try{
  const school=JSON.parse(localStorage.getItem('school-class-v1'));
  if(Number.isInteger(school?.current))profile=school.current;
  if(school?.motion===false)document.documentElement.dataset.motion='off';
}catch{}
const storageKey='cyber-os-1-'+profile;
let state={};
try{state=JSON.parse(localStorage.getItem(storageKey))||{}}catch{}
if(typeof state!=='object'||Array.isArray(state))state={};
for(const room of [home,...rooms]){
  const done=state[room.id]?.done;
  const note=state[room.id]?.note;
  state[room.id]={started:!!state[room.id]?.started||!!done,done:Number.isInteger(done)&&done>=0&&done<=room.tasks.length?done:0,
    draft:typeof state[room.id]?.draft==='string'?state[room.id].draft.slice(0,90):'',
    note:typeof note==='string'?note.slice(0,8000):''};
}
function save(){
  try{localStorage.setItem(storageKey,JSON.stringify(state))}
  catch{local=false;$('#status').textContent='Только текущий сеанс';toast('Браузер заблокировал сохранение. Прогресс доступен до закрытия страницы.')}
}
function toast(text){
  clearTimeout(toastTimer);
  $('#toast').hidden=false;
  $('#toast').textContent=text;
  toastTimer=setTimeout(()=>$('#toast').hidden=true,3200);
}
function tick(){
  const now=new Date();
  $('#clock').textContent=now.toLocaleString('ru-RU',{...(narrow.matches?{}:{day:'numeric',month:'short'}),hour:'2-digit',minute:'2-digit'});
}
tick();
setInterval(tick,10000);
$('#full').hidden=!document.fullscreenEnabled;
$('#full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{toast('Браузер не разрешил полноэкранный режим.')}
};
document.onfullscreenchange=()=>{
  const on=!!document.fullscreenElement;
  $('#full').innerHTML=icon(on?'minimize':'maximize');
  $('#full').ariaLabel=$('#full').title=on?'Выйти из полноэкранного режима':'На весь экран';
};
function setTheme(dark){
  document.documentElement.dataset.theme=dark?'dark':'light';
  $('#theme').setAttribute('aria-pressed',String(dark));
  $('#theme').title=$('#theme').ariaLabel=dark?'Включить светлую тему':'Включить тёмную тему';
}
setTheme(state.dark===true);
$('#theme').onclick=()=>{state.dark=!state.dark;setTheme(state.dark);save()};
$('#support').onclick=()=>openApp('help');

function dockItem(id){return document.querySelector('[data-app="'+id+'"]')}
for(const [id,[label,symbol]] of Object.entries(apps)){
  const b=document.createElement('button');
  b.dataset.app=id;b.ariaLabel=label;
  b.innerHTML='<span class="appicon">'+icon(symbol)+'</span><span class="tip">'+label+'</span>';
  b.onclick=()=>{
    if(focusId===id && !narrow.matches)minimize(id);
    else openApp(id);
  };
  $('#dock').append(b);
}

function arrange(id){
  const w=windows.get(id);
  if(!w)return;
  const W=desktop.clientWidth,H=desktop.clientHeight;
  const space=14;
  const leftWidth=Math.min(470,Math.max(345,W*.345));
  const split=!!active&&['rooms','files','terminal','notes','events'].includes(id);
  let width=Math.min(W-32,id==='rooms'?875:id==='notes'?470:680);
  let height=Math.min(H-34,id==='rooms'?635:515);
  let left=(W-width)/2,top=(H-height)/2;
  if(split){
    width=id==='rooms'?leftWidth:W-leftWidth-space*3;
    height=H-2*space;
    left=id==='rooms'?space:leftWidth+space*2;
    top=space;
  }
  Object.assign(w.style,{width:width+'px',height:height+'px',left:left+'px',top:top+'px'});
}
function bring(id){
  focusId=id;
  const current=windows.get(id);
  if(current){
    current.hidden=false;
    windows.delete(id);windows.set(id,current);
  }
  let layer=1;
  for(const [key,w] of windows){
    w.style.zIndex=String(layer++);
    w.classList.toggle('front',key===id);
    w.inert=narrow.matches&&key!==id;
    dockItem(key).toggleAttribute('data-front',key===id);
  }
  if(id==='terminal'&&!narrow.matches)current.querySelector('input')?.focus({preventScroll:true});
}
function minimize(id,remove=false){
  const win=windows.get(id);
  win.hidden=true;
  if(remove){
    win.remove();windows.delete(id);
    dockItem(id).removeAttribute('data-open');
    dockItem(id).removeAttribute('data-front');
  }
  const last=[...windows.keys()].reverse().find(k=>!windows.get(k).hidden);
  bring(last||'');
}
function createWindow(id){
  const win=document.createElement('section');
  const [label,symbol]=apps[id];
  win.className='window';win.dataset.id=id;win.ariaLabel=label;
  const controls=[['min','minus','Свернуть'],['max','square','Развернуть или восстановить'],['close','x','Закрыть']];
  win.innerHTML='<div class="bar">'+icon(symbol)+'<span>'+label+'</span>'+
    controls.map(([key,svg,name])=>'<button data-win="'+key+'" title="'+name+'" aria-label="'+name+'">'+icon(svg)+'</button>').join('')+
    '</div><div class="content"></div>';
  desktop.append(win);
  windows.set(id,win);
  dockItem(id).setAttribute('data-open','');
  arrange(id);
  const title=win.querySelector('.bar');
  win.onpointerdown=()=>{if(focusId!==id)bring(id)};
  win.onfocusin=()=>{if(focusId!==id)bring(id)};
  const maximize=()=>win.classList.toggle('max');
  title.ondblclick=e=>{if(!e.target.closest('button')&&!narrow.matches)maximize()};
  title.onclick=e=>{
    const action=e.target.closest('button')?.dataset.win;
    if(action==='max')maximize();
    if(action==='min'||action==='close')minimize(id,action==='close');
  };
  title.onpointerdown=e=>{
    if(e.button!==0||narrow.matches||e.target.closest('button')||win.classList.contains('max'))return;
    const dx=e.clientX-win.offsetLeft,dy=e.clientY-win.offsetTop;
    title.setPointerCapture(e.pointerId);
    title.onpointermove=move=>{
      win.style.left=Math.max(0,Math.min(desktop.clientWidth-win.offsetWidth,move.clientX-dx))+'px';
      win.style.top=Math.max(0,Math.min(desktop.clientHeight-win.offsetHeight,move.clientY-dy))+'px';
    };
    title.onlostpointercapture=()=>title.onpointermove=null;
  };
  display(id);
  return win;
}
function content(id){return windows.get(id).querySelector('.content')}
function openApp(id){
  if(!windows.has(id))createWindow(id);
  bring(id);
  if(id==='terminal')content(id).scrollTop=content(id).scrollHeight;
}
function display(id){
  const el=content(id);
  el.scrollTop=0;
  if(id==='rooms')return active?mission(el):library(el);
  if(id==='help')return handbook(el);
  const session=getSession(active||home);
  if(id==='terminal')mountTerminal(el,session);
  if(id==='files')filesView(el,session);
  if(id==='events')eventsView(el,active||home,session,(file,line)=>{
    session.file=file;
    openApp('files');
    filesView(content('files'),session,line);
  },toast);
  if(id==='notes')notesView(el,session);
}
new ResizeObserver(()=>{
  for(const id of windows.keys())arrange(id);
  if(focusId)bring(focusId);
  tick();
}).observe(desktop);
function art(room){
  if(room.symbol)return '<span class="art symbol">'+icon(room.symbol)+'</span>';
  const i=rooms.indexOf(room);
  return '<span class="art" style="--x:'+(i%3)*50+'%;--y:'+Math.floor(i/3)*100+'%"></span>';
}
function level(room){
  const bars=[1,2,3].map(n=>'<i style="height:'+(n*4+1)+'px" class="'+(n<=room.level?'on':'')+'"></i>').join('');
  return '<span class="level" aria-label="Сложность '+difficulty[room.level-1]+'"><span class="bars">'+bars+'</span><span class="name">'+difficulty[room.level-1]+'</span></span>';
}
function progress(done,total){
  return '<div class="progress"><i style="width:'+done/total*100+'%"></i></div>';
}
const solved=r=>state[r.id].done===r.tasks.length;
function library(el){
  const count=rooms.filter(solved).length;
  const xp=rooms.reduce((sum,r)=>sum+state[r.id].done*r.level*10,0);
  const filters=[['all','grid-2x2','Все комнаты'],['current','history','В процессе'],['done','circle-check','Пройденные']];
  const shown=rooms.filter(r=>filter==='all'||(filter==='current'?state[r.id].started&&!solved(r):solved(r)));
  el.innerHTML=`<div class="library"><aside>
    <div class="identity"><span class="rank">${icon('terminal')}</span><div><strong>${xp>=240?'Эксперт':xp>=90?'Аналитик':'Стажёр'}</strong><small>${xp} XP</small></div></div>
    ${filters.map(([id,g,t])=>`<button data-filter="${id}" class="${filter===id?'selected':''}">${icon(g)}${t}</button>`).join('')}
    <button class="resume" hidden>${icon('play')} Продолжить</button>
    <button class="guide">${icon('circle-help')} Как работать</button>
    </aside><section class="listing"><div class="summary"><h1>Лаборатория</h1><small>Пройдено ${count} из ${rooms.length}<span class="mobile-xp">${xp} XP</span></small></div>
    ${progress(count,rooms.length)}
    <div class="room-tools"><label>${icon('search')}<input type="search" placeholder="Найти комнату или тему" aria-label="Поиск комнат"></label>
    <select aria-label="Сложность"><option value="">Все уровни</option>${difficulty.map((item,i)=>'<option value="'+(i+1)+'">'+item+'</option>').join('')}</select></div>
    <div class="rooms"></div></section></div>`;
  el.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;library(el)});
  el.querySelector('.guide').onclick=()=>openApp('help');
  const recent=rooms.find(r=>r.id===state.lastRoom&&!solved(r));
  if(recent){
    const resume=el.querySelector('.resume');
    resume.hidden=false;resume.title=recent.title;
    resume.onclick=()=>start(recent);
    const quick=document.createElement('button');
    quick.className='mobile-resume';
    quick.innerHTML='<strong>Продолжить · '+recent.title+'</strong>'+icon('arrow-right');
    quick.onclick=resume.onclick;
    el.querySelector('.room-tools').after(quick);
  }
  const list=el.querySelector('.rooms');
  const search=el.querySelector('input'),select=el.querySelector('select');
  search.value=query;select.value=levelFilter;
  search.oninput=select.onchange=draw;
  function draw(){
    list.replaceChildren();
    query=search.value;levelFilter=select.value;
    const matches=shown.filter(r=>(!levelFilter||r.level===Number(levelFilter)) &&
      (r.title+' '+r.topic).toLowerCase().includes(query.trim().toLowerCase()));
    for(const r of matches){
    const row=document.createElement('button');
    row.className='room';
    const mark=solved(r)?'Пройдено':state[r.id].started?'Шаг '+(state[r.id].done+1)+' из 3':r.minutes+' мин';
    row.innerHTML=art(r)+'<span class="info"><strong>'+r.title+'</strong><small>'+r.topic+' · '+mark+'</small></span>'+level(r)+icon(solved(r)?'circle-check':'chevron-right');
    row.onclick=()=>briefing(r);
    list.append(row);
  }
  if(!matches.length){
    list.innerHTML='<p class="empty">'+(query||levelFilter?'По этим условиям комнат нет.':filter==='current'?'Открытых заданий пока нет.':'Здесь появятся пройденные комнаты.')+'</p><button class="secondary">Все комнаты</button>';
    list.querySelector('button').onclick=()=>{filter='all';query=levelFilter='';library(el)};
  }
  }
  draw();
}
function modal(markup,handler){
  dialog.innerHTML='<div class="splash">'+markup+'</div>';
  dialog.onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    dialog.close();
    if(b.dataset.confirm)handler();
  };
  dialog.showModal();
}
function briefing(r){
  const btn=solved(r)?'Посмотреть разбор':state[r.id].started?'Продолжить':'Запустить комнату';
  modal(`${art(r)}<h2>${r.title}</h2><p>${r.intro}</p>
  <small>${difficulty[r.level-1]} сложность · ${r.minutes} мин · ${r.level*30} XP</small>
  <div class="actions"><button class="primary" data-confirm="yes">${icon('play')}${btn}</button><button class="ghost">Отмена</button></div>`,()=>start(r));
}
function changeWorkspace(){
  for(const id of [...windows.keys()]){
    if(id!=='rooms')minimize(id,true);
  }
  if(windows.has('rooms')){
    windows.get('rooms').classList.remove('max');
    arrange('rooms');display('rooms');
  }
  openApp('rooms');
  if(local)$('#status').textContent=active?.title||'';
}
function getSession(room){
  if(!sessions.has(room.id)){
    sessions.set(room.id,{
      dir:'',history:[],file:Object.keys(room.files)[0],
      transcript:'КиберОС  •  '+room.title+'\nУчебный терминал. Введи ls для списка файлов или help для справки.\n\n',
      data:()=>({...room.files,'notes.txt':state[room.id].note}),
      appendNote(text){
        const record=state[room.id];
        const note=record.note?record.note+'\n'+text:text;
        if(note.length>8000)throw Error('Блокнот заполнен.');
        record.note=note;save();
        if(windows.has('notes'))display('notes');
        if(windows.has('files'))display('files');
      }
    });
  }
  return sessions.get(room.id);
}
function start(room){
  active=room;
  state.lastRoom=room.id;
  state[room.id].started=true;save();
  changeWorkspace();
  if(!narrow.matches&&!solved(room))openApp(room.symbol?'events':['console','copy'].includes(room.id)?'terminal':'files');
}
function back(){
  active=null;filter='all';changeWorkspace();
}
function mission(el){
  const r=active,record=state[r.id],index=record.done;
  el.innerHTML=`<section class="mission">
    <button class="ghost back">${icon('arrow-left')} Все комнаты</button>
    <h2>${r.title}</h2><p class="brief">${r.intro}</p>
    ${progress(index,r.tasks.length)}
    <div class="task"></div>
    <footer>${['files','terminal','events','notes'].map(key=>`<button data-tool="${key}">${icon(apps[key][1])}${apps[key][0]}</button>`).join('')}</footer>
    </section>`;
  el.querySelector('.back').onclick=back;
  el.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>openApp(b.dataset.tool));
  const box=el.querySelector('.task');
  if(solved(r)){
    const next=rooms.find(item=>!solved(item));
    box.innerHTML=`<div class="success">${icon('trophy')} Пройдено · ${30*r.level} XP</div><p>${r.end}</p>
      ${r.tasks.map(t=>`<details><summary>${t.title}</summary><p>${t.why}</p></details>`).join('')}
      <div class="actions"><button class="primary next">${next?'Следующая комната':'Все комнаты'}${icon('arrow-right')}</button>
      <button class="ghost restart">${icon('rotate-ccw')} Заново</button></div>`;
    box.querySelector('.next').onclick=()=>next?briefing(next):back();
    box.querySelector('.restart').onclick=()=>modal('<h2>Пройти ещё раз?</h2><p>Сбросится результат этой комнаты и её XP. Заметки сохранятся.</p><div class="actions"><button class="primary" data-confirm="yes">Начать заново</button><button class="ghost">Отмена</button></div>',()=>{
      record.done=0;sessions.delete(r.id);start(r);
    });
    return;
  }
  const task=r.tasks[index];
  box.innerHTML=`<small>Задание ${index+1} из ${r.tasks.length} · ${r.level*10} XP</small>
    <h3>${task.title}</h3><p>${task.question}</p>
    <form autocomplete="off">${task.choices?task.choices.map((s,i)=>`<button class="secondary pick" data-answer="${i}">${s}</button>`).join(''):
      '<input aria-label="Ответ" placeholder="Твой ответ" maxlength="90" autocapitalize="off" spellcheck="false" required><button class="primary">Проверить</button>'}</form>
    <div role="status" class="message"></div>
    <details><summary>Подсказка</summary><p>${task.hint}</p></details>`;
  const form=box.querySelector('form');
  const input=form.querySelector('input');
  if(input){
    input.value=record.draft||'';
    input.oninput=()=>{record.draft=input.value;save()};
  }
  form.onsubmit=e=>{
    e.preventDefault();
    if(active!==r||record.done!==index)return;
    const btn=e.submitter;
    const value=task.choices?Number(btn.dataset.answer):form.querySelector('input').value.trim().toLowerCase().replace(/\/$/,'');
    const correct=task.choices?value===task.answer:value===task.answer.toLowerCase();
    const feedback=box.querySelector('.message');
    if(!correct){
      feedback.textContent='Неверно. Пока не сходится. '+task.hint;
      if(task.choices)btn.disabled=true;
      else form.querySelector('input').select();
      return;
    }
    delete record.draft;record.done++;save();
    el.querySelector('.progress i').style.width=record.done/r.tasks.length*100+'%';
    form.remove();box.querySelector('details').remove();
    feedback.innerHTML=`<div class="success">${icon('check-check')} Верно · +${10*r.level} XP</div><p>${task.why}</p><button class="primary">${solved(r)?'К итогам':'Дальше'}${icon('arrow-right')}</button>`;
    feedback.querySelector('button').onclick=()=>display('rooms');
    feedback.querySelector('button').focus();
  };
}

function filesView(el,session,highlight){
  el.innerHTML='<div class="explorer"><div class="tree"></div><div class="viewer"><h3></h3><pre></pre></div></div>';
  const tree=el.querySelector('.tree');
  const data=session.data();
  let dir='';
  function read(name,line){
    session.file=name;
    el.querySelector('.viewer h3').textContent=name;
    el.querySelector('pre').textContent=session.data()[name]||'Пока пусто. Открой блокнот, чтобы добавить запись.';
    const viewer=el.querySelector('.viewer');
    viewer.scrollTop=0;
    if(line){
      const pre=viewer.querySelector('pre');
      const lines=pre.textContent.split('\n');
      const mark=document.createElement('mark');
      mark.textContent=lines[line-1];
      pre.replaceChildren(lines.slice(0,line-1).join('\n')+(line>1?'\n':''),mark,'\n'+lines.slice(line).join('\n'));
      mark.scrollIntoView({block:'nearest'});
    }
    for(const b of tree.querySelectorAll('button'))b.classList.toggle('active',b.dataset.name===name);
  }
  for(const name in data){
    const parts=name.split('/');
    if(parts.length>1 && dir!==parts[0]){
      dir=parts[0];
      tree.insertAdjacentHTML('beforeend','<div>'+icon('folder-open')+dir+'</div>');
    }
    const b=document.createElement('button');
    b.dataset.name=name;b.title=name;
    b.innerHTML=icon('file-text')+parts.at(-1);
    if(parts.length>1)b.className='child';
    b.onclick=()=>read(name);
    tree.append(b);
  }
  read(session.file,highlight);
}
function notesView(el,session){
  const record=state[(active||home).id];
  el.innerHTML=`<div class="pad"><h3>${(active||home).title}</h3><textarea aria-label="Заметки" placeholder="Какие факты удалось проверить? Что ещё предстоит выяснить?" maxlength="8000"></textarea><div class="actions"><small></small><button class="secondary">${icon('save')} Скачать .txt</button></div></div>`;
  const area=el.querySelector('textarea');
  area.value=record.note;
  const count=()=>el.querySelector('small').textContent=(local?'В этом браузере':'В этом сеансе')+' · '+area.value.length+'/8000';
  count();
  area.oninput=()=>{
    record.note=area.value;save();count();
    if(windows.has('files')&&session.file==='notes.txt')display('files');
  };
  el.querySelector('.secondary').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([area.value],{type:'text/plain;charset=utf-8'}));
    a.download=(active||home).title+'.txt';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
}
function handbook(el){
  el.innerHTML=`<div class="guidebook"><h2>Как работает КиберОС</h2>
  <p>Для свободной практики открой «Терминал» и введи cat readme.txt. Чтобы начать расследование, открой «Комнаты» на нижней панели. В каждой комнате три задания. Читай файлы в проводнике или через терминал. Вводи ответы в окно заданий.</p>
  <p>На телефоне переключайся между приложениями внизу. На компьютере перетаскивай окна за заголовок. Двойной щелчок по нему разворачивает окно.</p>
  <p>КиберОС моделирует рабочий стол в браузере. Команды работают с учебными файлами. Прогресс и заметки сохраняются в этом браузере. За три уровня сложности даётся 10, 20 или 30 XP за шаг. С 90 XP ты аналитик, с 240 XP эксперт.</p>
  <h3>События и заметки</h3><p>Открой «События», чтобы увидеть записи из разных файлов по времени. Можно отфильтровать источник или найти слово. Отметь две строки для сравнения времени. Нажми на имя файла под событием, чтобы открыть его в исходном журнале. Кнопка «В блокнот» сохранит выбранные строки и интервал.</p>
  <h3>Команды терминала</h3><p>В примерах вместо file подставь название файла своей комнаты. Нажми Enter для запуска.</p>
  ${instructions.map(([line,desc])=>`<code>${line}</code>${desc}`).join('')}</div>`;
}
openApp('rooms');

