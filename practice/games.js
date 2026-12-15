'use strict';

Object.assign(icons, {
  openGameArrow: 'M6 18 18 6 M6 6h12v12',
  mail: 'M3 5h18v14H3z M3 6l9 7 9-7',
  image: 'M3 4h18v16H3z M3 17l6-6 4 4 3-3 5 5 M15 8h1',
  eye: 'M2 12q10-14 20 0-10 14-20 0z M15 12a3 3 0 11-6 0 3 3 0 016 0',
  link: 'M9 10l-3 3a4 4 0 006 6l3-3 M15 14l3-3a4 4 0 00-6-6l-3 3 M8 16l8-8'
});
const workshopReview = new Map();
const gameDecks = new Map();

function addGameDeck(id, title, winId, rounds) {
  const special = {...gameWorkshops[id].round, key:'workshop:'+id};
  const deck = {...gameWorkshops[id], id, title, winId, rounds:[special,...rounds]};
  gameDecks.set(id, deck);
  for (const q of deck.rounds) {
    if (q.key.startsWith('school:')) continue;
    const answer = q.correct.map(i => q.choices[i]).join(q.mode === 'order' ? ' → ' : ' + ');
    const alternatives = q.correct.length === 1 ? q.choices.filter((_,i) => !q.correct.includes(i))
      : q.mode === 'order' ? [q.choices.slice().reverse().join(' → '), [1,0,2].map(i=>q.choices[i]).join(' → ')]
      : q.choices.filter((_,i) => !q.correct.includes(i)).map(v => q.choices[q.correct[0]]+' + '+v);
    workshopReview.set(q.key,{key:q.key,q:[q.context,q.message,...(q.facts||[]).map(row=>row.join(' — ')),q.prompt].filter(Boolean).join(' '),
      answers:[answer,...alternatives],why:q.why});
  }
}
for (const game of schoolGames) {
  addGameDeck(game.id,game.title,game.id,game.questions.map((q,i) => ({
    ...q, choices:q.options, correct:[q.correct], key:'school:'+game.id+'-'+i,
    mode: game.id==='privacy'?'bins':game.id==='passwords'?'account':'single',
    ...(roundVariants[game.id]?.[i] ? {...roundVariants[game.id][i],key:'interactive:'+game.id+'-'+i} : {})
  })));
}
['mail','secret'].forEach((id, i) => {
  addGameDeck(id,i?'Секрет или нет?':'Почтовый патруль',i,games[i].map(([context,a,b,why],n) => ({
    context, prompt:i?'Кому можно показать материал?':'Как поступишь с этим сообщением?',
    choices:[a,b],correct:[0],why,key:'quick:'+id+'-'+n,mode:'bins'
  })));
});

function gameSession(deck) {
  const student = S();
  student.gameRuns ??= {};
  let run = student.gameRuns[deck.id];
  if (!run || run.version !== 1 || !Number.isInteger(run.at) || run.at<0 || run.at>deck.rounds.length || !Array.isArray(run.misses)) {
    run = {version:1, at:0, solved:false, seed:Math.floor(Math.random()*1e8), misses:[]};
    student.gameRuns[deck.id] = run;
  }
  return run;
}

function displayOrder(count, seed) {
  const indexes = Array.from({length:count}, (_,i)=>i);
  let value = seed >>> 0;
  for (let i=count-1;i>0;i--) {
    value = (Math.imul(value,1664525)+1013904223) >>> 0;
    const next = Math.floor(value/4294967296*(i+1));
    [indexes[i],indexes[next]] = [indexes[next],indexes[i]];
  }
  return indexes;
}

const chatIds = ['code', 'prize', 'pressure', 'parcel', 'stream', 'market', 'photos', 'modfile', 'map', 'jobs', 'meeting', 'voice', 'poll', 'location', 'rumour'];

function gamePage(id) {
  const deck=gameDecks.get(id);
  if(deck) return openGame(deck);
  const completed=S().won;
  const chatCount=readChatProgress(db.current).length;
  const tile = d => {
    const run=S().gameRuns?.[d.id];
    const status = completed.includes(d.winId)?'Пройдено':run && run.at<d.rounds.length?'Продолжить':'';
    return '<a class="game-tile" href="#games/'+d.id+'"><span class="game-symbol">'+ic(d.icon)+'</span><span class="game-tile-copy"><strong>'+E(d.title)+'</strong><span>'+E(d.description)+'</span><small>'+d.rounds.length+' '+roundWord(d.rounds.length)+(status?' · '+status:'')+'</small></span><span class="game-arrow" aria-hidden="true">'+ic('openGameArrow')+'</span></a>';
  };
  view.innerHTML = heading('Мини-игры')+
    '<div class="game-hub"><a class="chat-feature" href="practice/chat-trainer.html"><div><span class="feature-label">'+(chatCount?'Пройдено переписок: '+chatCount+' из '+chatIds.length:chatIds.length+' переписок')+'</span><h2>Тренажёр переписки</h2><p>Курьер просит доплату, сестра присылает голосовое, покупатель торопит с оплатой. Выбери чат и реши, как ответить.</p><strong class="feature-cta">Открыть чаты <span class="game-arrow" aria-hidden="true">'+ic('openGameArrow')+'</span></strong></div><div class="chat-sample" aria-hidden="true"><span>Привет! Ты тут?</span><span>Да, что случилось?</span><span>Выручишь меня на минутку?</span></div></a>'+
    '<h2>Тематические игры</h2><div class="game-tiles">'+[...gameDecks.values()].slice(0,-2).map(tile).join('')+'</div>'+
    '<h2>Быстрые раунды</h2><div class="game-tiles">'+[...gameDecks.values()].slice(-2).map(tile).join('')+'</div></div>';
}
function readChatProgress(profile) {
  try {
    const values=JSON.parse(localStorage.getItem('kiber-chat-complete-'+profile));
    return chatIds.filter(id=>Array.isArray(values)&&values.includes(id));
  } catch {return []}
}
function roundWord(number) {
  return number===1?'раунд':number>=2&&number<=4?'раунда':'раундов';
}
function openGame(deck) {
  const run=gameSession(deck);
  const last=run.at===deck.rounds.length;
  const total=deck.rounds.length;
  const headingText=last?'Результат игры':deck.format;
  const status='<div class="game-toolbar"><a href="#games">← Мини-игры</a><span>'+E(headingText)+'</span></div>';
  if(last) {
    const score=total-run.misses.length;
    view.innerHTML='<section class="game-board">'+status+'<h1>'+E(deck.title)+'</h1><div class="game-result"><span class="game-symbol">'+ic('check')+'</span><h2>Игра пройдена</h2><p>С первой попытки: <b>'+score+' из '+total+'</b>.</p>'+
    (run.misses.length?'<p>Раунды с ошибками можно разобрать в разделе «Мои ошибки».</p>':'')+
    '<div class="game-actions"><a class="g-main" href="#games">Все игры</a><button type="button" class="g-outline" id="game-replay">Сыграть заново</button></div></div></section>';
    $('#game-replay').onclick=()=>{delete S().gameRuns[deck.id];save();openGame(deck)};
    return;
  }
  const q=deck.rounds[run.at];
  let picks=[];
  const order=['phrase','photo'].includes(q.mode)?q.choices.map((_,i)=>i):displayOrder(q.choices.length,run.seed+17*run.at);
  if(q.mode==='order' && order.every((v,i)=>v===q.correct[i]))order.reverse();
  const context=q.from||q.message ? '<div class="g-message">'+(q.from?'<small>'+E(q.from)+'</small>':'')+'<p>'+E(q.message)+'</p></div>':'';
  const facts=(q.facts||[]).map(([label,value])=>'<div><dt>'+E(label)+'</dt><dd>'+E(value)+'</dd></div>').join('');
  const question = deck.id==='privacy' && q.mode==='bins' ? 'Можно ли опубликовать эту информацию?' : q.prompt;
  view.innerHTML='<section class="game-board">'+status+'<h1>'+E(deck.title)+'</h1><div class="g-meter" aria-label="Раунд '+(run.at+1)+' из '+total+'"><span>'+String(run.at+1).padStart(2,'0')+' / '+String(total).padStart(2,'0')+'</span><div>'+deck.rounds.map((_,i)=>'<i class="'+(i<run.at?'done':i===run.at?'current':'')+'"></i>').join('')+'</div></div>'+
    '<div class="g-panel">'+context+(q.address?'<div class="g-address">'+ic('globe')+'<code>'+E(q.address)+'</code></div>':'')+
    (q.context?'<p class="g-context">'+E(q.context)+'</p>':'')+(facts?'<dl class="g-facts">'+facts+'</dl>':'')+
    (deck.id==='privacy'&&q.mode==='bins'?'<blockquote>'+E(q.prompt)+'</blockquote>':'')+
    '<h2 id="game-question">'+E(question)+'</h2><div id="game-answers" class="g-options mode-'+q.mode+'" role="group" aria-labelledby="game-question"></div>'+
    '<div id="game-feedback" aria-live="polite"></div><div class="game-actions"><button type="button" class="g-main" id="game-submit" disabled>Проверить</button></div></div></section>';
  const list=$('#game-answers'),feedback=$('#game-feedback'),submit=$('#game-submit');
  const multi=['multi','photo','toggle','order'].includes(q.mode);
  const flags=order.map(i=>{
    const btn=document.createElement('button');
    btn.type='button';btn.className='g-option';btn.dataset.index=i;btn.setAttribute('aria-pressed','false');
    btn.innerHTML='<span class="g-mark" aria-hidden="true"></span><span>'+E(q.choices[i])+'</span>';
    btn.onclick=()=>select(i);
    return btn;
  });
  const hot=[];
  if(q.mode==='photo') {
    const photo=document.createElement('div');photo.className='g-photo';
    photo.innerHTML='<img src="practice/desk.webp" alt="На столе лежат школьный пропуск, рисунок гор и подписанный конверт.">';
    q.choices.forEach((v,i)=>{
      const b=document.createElement('button');b.type='button';b.textContent=String(i+1);b.className='g-spot spot-'+i;
      b.setAttribute('aria-label',v);b.setAttribute('aria-pressed','false');b.onclick=()=>select(i);photo.append(b);hot.push(b);
    });list.append(photo);
  }
  flags.forEach(b=>list.append(b));
  function refresh(){
    flags.forEach(btn=>{
      const i=Number(btn.dataset.index),pos=picks.indexOf(i);
      btn.setAttribute('aria-pressed',String(pos!==-1));
      btn.firstElementChild.textContent=q.mode==='order'?(pos<0?'·':pos+1):q.mode==='photo'?i+1:pos<0?'':'✓';
    });
    hot.forEach((b,i)=>b.setAttribute('aria-pressed',String(picks.includes(i))));
    submit.disabled=picks.length===0||(q.mode==='order'&&picks.length!==q.choices.length);
  }
  function select(index){
    if(run.solved)return;
    if(multi){picks=picks.includes(index)?picks.filter(v=>v!==index):[...picks,index]}
    else picks=[index];
    feedback.replaceChildren();feedback.className='';refresh();
  }
  function success(){
    const a=run.at+1===total;
    feedback.className='g-feedback correct-game';feedback.innerHTML='<strong>Верно</strong><p>'+E(q.why)+'</p>';
    for(const b of [...flags,...hot])b.disabled=true;
    submit.disabled=false;submit.textContent=a?'Посмотреть результат':'Следующий раунд';
    submit.onclick=()=>{run.at++;run.solved=false;save();openGame(deck);view.scrollIntoView({block:'start'});view.querySelector('h2')?.setAttribute('tabindex','-1');view.querySelector('h2')?.focus({preventScroll:true})};
  }
  submit.onclick=()=>{
    if(!view.contains(submit)||run.solved||submit.disabled)return;
    const matches=picks.length===q.correct.length && (q.mode==='order'?picks.every((v,i)=>v===q.correct[i]):q.correct.every(i=>picks.includes(i)));
    S().attempts++;
    if(matches){
      run.solved=true;
      if(!run.misses.includes(run.at))S().wrong=S().wrong.filter(k=>k!==q.key);
      if(run.at+1===total&&!S().won.includes(deck.winId))S().won.push(deck.winId);
      success();
    }else{
      if(!run.misses.includes(run.at))run.misses.push(run.at);
      if(!S().wrong.includes(q.key))S().wrong.push(q.key);
      feedback.className='g-feedback incorrect-game';
      feedback.innerHTML='<strong>Неверно</strong><p>'+E(q.why)+'</p>';
      picks=[];refresh();
      flags[0].focus({preventScroll:true});
      feedback.scrollIntoView({block:'nearest'});
    }
    save();
  };
  refresh();
  if(run.solved){picks=q.correct.slice();refresh();success()}
}
window.addEventListener('pageshow', event=>{if(event.persisted && location.hash==='#games')gamePage()});
