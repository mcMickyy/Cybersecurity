'use strict';

// Plain text is a message. A pair is a simulated notification, never a live link.
const turn = (messages, ...choices) => ({messages, choices});
const end = (messages, title, why, tip) => ({messages, result: [title, why, tip]});
const call = ['Позвонить Максу по его номеру', 'call', 'call'];
const refuse = ['Нет, код останется у меня.', 'stop'];
const pass = ['Переслать код', 'sent', 'send'];
const codeNotice = ['Уведомление игры', 'Код для входа в твой аккаунт: ••• •••. Никому его не сообщай.'];
const checkGame = ['Проверить розыгрыш в самой игре', 'official', 'game'];
const ignore = ['Заблокировать отправителя', 'blocked', 'block'];
const help = ['Показать переписку взрослому', 'help', 'shield'];
const report = ['Сохранить чат и пожаловаться', 'report', 'flag'];
const scenarios = [
  { id: 'code', name: 'Макс', preview: 'Привет! Ты тут?', scenes: {
    first: turn(['Привет!', 'Ты тут? Выручишь с конкурсом? Тебе сейчас придёт код от игры. Перешли его сюда, пожалуйста.', codeNotice],
      ['Привет! Что случилось?', 'contest'],
      ['Ты про игру?', 'game'], pass,
      ['Я занят. Это срочно?', 'hurry']),
    contest: turn(['Да я рисунок на конкурс отправил', 'До победы одного голоса не хватает. Проголосуешь?'],
      ['Конечно! Куда зайти?', 'vote'], ['А где сам рисунок?', 'show'], call),
    game: turn(['Ага, помнишь наш домик в игре?', 'Я его нарисовал для конкурса. Можешь за меня проголосовать?'],
      ['А как голосовать?', 'vote'], ['Покажи, как получилось!', 'show'], call),
    hurry: turn(['Да, через минуту закроют голосование за мой рисунок!', 'Очень нужен твой голос'],
      ['Ладно, что делать?', 'vote'], ['Почему так поздно пишешь?', 'late'], call),
    show: turn(['Сейчас не грузится, потом скину', 'Тебе уже пришёл код? Перешли мне, и голос засчитают', codeNotice],
      [ 'Стоп, тут написано «для входа».', 'push'], pass, call),
    late: turn(['Только заметил, что мы на втором месте', 'Перешли цифры из уведомления, это для голоса', codeNotice],
      [ 'Это же код для входа!', 'push'], call, pass),
    vote: turn(['Сейчас тебе придёт код', codeNotice, 'Скинь сюда цифры, я сам подтвержу голос'],
      ['Зачем тебе код для входа?', 'push'], pass, call),
    push: turn(['Да там у всех так написано', 'Ну пожалуйста, время идёт!'],
      [ 'Макс, это точно ты?', 'identity'], call, refuse),
    identity: turn(['Ну да, это я. Ты же видишь мою аватарку'],
      call, refuse, pass),
    stop: end([['Игра', 'Вход с нового устройства не подтверждён.']], 'Код остался у тебя',
      'В сообщении от игры было написано, что код нужен для входа. У собеседника была другая история про голосование.',
      'Свяжись с Максом по знакомому номеру. Предупреди, что с его аккаунта просят коды.'),
    call: turn([['Звонок Максу', '«Какой конкурс? Я ничего не отправлял. У меня с утра не открывается профиль!»']],
      ['Предупредить Макса и пожаловаться на чат', 'warn', 'flag'],
      ['Вернуться в чат и спросить, кто пишет', 'who', 'back']),
    who: turn(['Не слушай его, это мой старый номер. Ты мне поможешь или нет?'],
      ['Прекратить разговор и подать жалобу', 'warn', 'flag'],
      ['Больше не пиши мне.', 'warnBlock']),
    warnBlock: end([], 'Ты остановился вовремя',
      'Настоящий Макс по телефону сказал, что ничего не отправлял. Тот, кто пишет с его профиля, попытался заставить тебя усомниться в этом.',
      'Не продолжай спор. Покажи сообщения взрослому, пожалуйся на профиль и заблокируй его до тех пор, пока друг не вернёт доступ.'),
    warn: end([['Мессенджер', 'Жалоба отправлена. Макс знает, что с его профиля пишет кто-то другой.']], 'Звонок всё прояснил',
      'Ты связался с другом по номеру, который знал раньше. Так удалось проверить просьбу за пределами подозрительного чата.',
      'Имя и аватарка остаются прежними, даже если аккаунт захватили. Код для входа держи при себе.'),
    sent: turn([['Игра', 'В твой аккаунт вошли с нового устройства.'], 'Спасибо! Ещё один код пришёл?'],
      ['Открыть настройки игры со взрослым', 'recover', 'shield'],
      ['Верни мне аккаунт!', 'return']),
    return: turn(['Отправь ещё один код, тогда верну'],
      ['Начать восстановление через игру', 'recover', 'shield'],
      ['Просто закрыть чат', 'lost', 'block']),
    recover: end([['Игра', 'Пароль изменён. Другие сеансы завершены.']], 'Ты вернул доступ',
      'Код позволил собеседнику войти в игру. Ты вовремя прервал разговор и вместе со взрослым сменил пароль и завершил чужие сеансы.',
      'Проверь, к какой почте привязан профиль. Если войти уже не получается, обратись в официальную поддержку.'),
    lost: end([['Игра', 'На другом устройстве всё ещё открыт твой профиль.']], 'Чужой вход остался активным',
      'Закрытие чата не завершает сеанс в игре. В уведомлении был код для входа в твой аккаунт.',
      'Попроси взрослого помочь сменить пароль и завершить чужие сеансы. Если доступ потерян, обратитесь в поддержку игры.')
  }},
  { id: 'prize', name: 'Игровой клуб', preview: 'Привет! Твой ник попал в список…', scenes: {
    first: turn(['Привет!', 'Твой ник попал в список победителей! Вот ссылка, чтобы забрать приз.', ['Сообщение со ссылкой', 'Получить костюм']],
      ['Открыть ссылку для получения приза', 'form', 'link'], ['Привет, а что я выиграл?', 'gift'], ['Я нигде не участвовал.', 'random'], ignore),
    gift: turn(['Редкий костюм для персонажа. Какой хочешь?', 'Есть чёрный и серебряный'],
      ['Давай чёрный!', 'black'], ['А кто проводил розыгрыш?', 'random'], checkGame),
    black: turn(['Чёрный за тобой. Забирай, пока бронь не сгорела!', ['Сообщение со ссылкой', 'Получить костюм · осталось 02:00']],
      ['Открыть ссылку из чата', 'form', 'link'], checkGame, ['А можно через игру?', 'rush']),
    random: turn(['Мы выбираем среди всех игроков. Тебе повезло!', ['Сообщение со ссылкой', 'Забрать приз · осталось 02:00']],
      [ 'Почему всего две минуты?', 'rush'], checkGame, ['Открыть ссылку из чата', 'form', 'link']),
    rush: turn(['Забрать можно только по этой ссылке. Потом костюм уйдёт другому'],
      checkGame, ['Открыть ссылку из чата', 'form', 'link'], ignore),
    official: turn([['Новости игры', 'В списке событий такого розыгрыша нет.'], 'Ты где? Осталась минута!'],
      ['Пожаловаться на сообщение', 'checked', 'flag'], ['Всё-таки открыть ссылку', 'form', 'link']),
    form: turn([['Страница по ссылке', 'Чтобы получить приз, введи логин и пароль от игры.']],
      ['Закрыть страницу и проверить игру', 'officialAfter', 'game'],
      ['Ввести пароль на странице', 'entered', 'key']),
    officialAfter: turn([['Новости игры', 'Такого розыгрыша нет.'], 'Эй, у тебя получилось войти?'],
      ['Закрыть чат и пожаловаться', 'closed', 'flag'], ['А зачем вам пароль?', 'ask']),
    ask: turn(['Без него мы не узнаем, кому выдать приз'],
      ['Прервать разговор', 'closed', 'block'], ['Ввести пароль на странице', 'entered', 'key']),
    entered: turn([['Игра', 'Попытка входа с нового устройства. Это ты?']],
      ['Отклонить вход и сменить пароль в игре', 'fixed', 'shield'],
      ['Подтвердить вход ради приза', 'taken', 'key']),
    fixed: end([['Игра', 'Вход отклонён. Пароль изменён.']], 'Чужой вход остановлен',
      'Ты ввёл пароль на странице из чата, но вовремя заметил чужую попытку входа.',
      'Вместе со взрослым проверь активные сеансы. Если тот же пароль использовался где-то ещё, смени его и там.'),
    taken: end([['Игра', 'В аккаунт вошли с другого устройства.']], 'Доступ получил другой человек',
      'Страница попросила пароль, а игра предупредила о новом входе. Приз был предлогом.',
      'Скажи взрослому. Открой игру обычным способом, смени пароль и заверши чужие сеансы. При потере доступа обратись в поддержку.'),
    closed: end([], 'Пароль остался у тебя',
      'Ты закрыл страницу до ввода данных. Даже знакомый логотип на ней не доказывает, что это сайт игры.',
      'Открывай игру самостоятельно и проверяй объявления внутри приложения.'),
    checked: end([['Мессенджер', 'Жалоба отправлена.']], 'Ты проверил новость',
      'Обещание редкого приза и таймер подталкивали тебя скорее открыть ссылку. В самой игре подтверждения не нашлось.',
      'Если сомневаешься, обратись в поддержку через приложение игры.'),
    blocked: end([], 'Отправитель заблокирован',
      'Тебе сообщили о неожиданном выигрыше. Можно прекратить такую переписку в любой момент.',
      'Чтобы узнать, есть ли приз, открой игру самостоятельно и проверь уведомления.')
  }},
  { id: 'pressure', name: 'Артём', preview: 'Привет, мы вчера играли вместе', scenes: {
    first: turn(['Привет, мы вчера играли вместе', 'Хочешь в команду на школьный турнир? Могу записать по фото пропуска.'],
      ['Привет! А что за турнир?', 'team'], ['Я тебя не помню. Какой у тебя ник?', 'nick'], ignore, ['Отправить фото пропуска', 'photo', 'photo']),
    team: turn(['В субботу играем против другой школы', 'Нужен ещё один игрок. Записывать?'],
      ['Что нужно для записи?', 'id'], ['Спрошу у учителя.', 'secret'], help),
    nick: turn(['Я был с другого аккаунта. Ты здорово играл!', 'Давай к нам, последнее место осталось'],
      ['Какие условия?', 'id'], ['Я сначала спрошу у родителей.', 'secret'], ignore),
    id: turn(['Скинь фото школьного пропуска, чтобы подтвердить возраст', 'Только родителям пока не говори'],
      ['Не буду отправлять фото.', 'threat'], help, ['Отправить фото пропуска', 'photo', 'photo']),
    secret: turn(['Не надо никого спрашивать, это секрет', 'Просто скинь фото пропуска из школы'],
      [ 'Зачем тебе мой пропуск?', 'threat'], help, ignore),
    threat: turn(['Не пришлёшь фото — я напишу всем, что ты жульничал в игре'],
      help, report, ['Отправить фото, чтобы он отстал', 'photo', 'photo']),
    help: turn([['Взрослый рядом', '«Спасибо, что показал. Я рядом. Давай разберёмся вместе».']],
      report, ['Вместе уточнить у учителя про турнир', 'teacher', 'call']),
    photo: turn(['Теперь ещё нужен твой адрес. Иначе покажу пропуск всему чату'],
      ['Рассказать взрослому и сохранить угрозу', 'support', 'shield'],
      ['Удали фото, пожалуйста!', 'again']),
    again: turn(['Сначала напиши адрес'],
      ['Показать сообщения взрослому', 'support', 'shield'], ['Перестать отвечать и заблокировать', 'after', 'block']),
    support: end([['Взрослый рядом', '«Ты правильно сделал, что рассказал. Давай вместе сообщим в школу».']], 'Ты обратился за помощью',
      'После фото последовало новое требование. В угрозах виноват тот, кто угрожает. Ты можешь обратиться за помощью, даже если уже что-то отправил.',
      'Вместе со взрослым сохрани переписку, пожалуйся на угрозы и заблокируй отправителя. Сообщите в школу о фото пропуска.'),
    after: end([], 'Ты остановил разговор',
      'Собеседник больше не может писать в этот чат. У него всё ещё может быть фото пропуска.',
      'Расскажи взрослому, которому доверяешь. Вместе сообщите в школу, что произошло. Ты не виноват в угрозах.'),
    teacher: end([['Учитель', '«У нас нет такого турнира. Спасибо, что спросили!»']], 'Ты проверил приглашение',
      'Просьба о секретности мешала тебе посоветоваться со взрослым. Ты всё равно обратился к нему и сохранил свои данные.',
      'На школьном пропуске могут быть имя, фотография и номер школы. Не отправляй его незнакомым людям.'),
    report: end([['Мессенджер', 'Жалоба отправлена. Чат сохранён.']], 'Переписка сохранена',
      'Ты сохранил сообщения и не отправил документы. Переписка поможет взрослому разобраться в том, что случилось.',
      'Покажи чат взрослому, которому доверяешь, и заблокируй отправителя. Не пересылай переписку одноклассникам.'),
    blocked: end([], 'Ты прекратил переписку',
      'Тебе не обязательно отвечать незнакомому человеку, даже если он говорит, что вы играли вместе.',
      'Если хочешь узнать про турнир, спроси учителя или тренера. Покажи настораживающие сообщения взрослому.')
  }}
];

scenarios.push(...additionalStories.map(buildChatStory));

const art = {
  code:'<path fill="#d9d9d6" d="M0 0h64v64H0z"/><path d="M11 45 13 13Q14 8 26 20Q32 18 38 20Q52 7 52 15L54 43Q55 58 32 58Q10 58 11 45Z"/><path fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" d="M23 33v5m18-5v5M28 43q4 5 8 0"/><path fill="none" stroke="#414141" stroke-width="3" d="M8 37C7 0 57 0 56 37"/><rect x="4" y="32" width="9" height="16" rx="4" fill="#555"/><rect x="51" y="32" width="9" height="16" rx="4" fill="#555"/>',
  prize:'<circle cx="32" cy="32" r="32"/><g stroke="white" fill="none" stroke-width="3"><path d="M21 17h22v11a11 11 0 0 1-22 0zM20 21h-6q0 11 9 11m21-11h6q0 11-9 11M32 40v7m-9 1h18"/></g>',
  pressure:'<path fill="#c8c8c7" d="M0 0h64v64H0z"/><circle fill="#fafafa" cx="47" cy="20" r="10"/><path fill="#747474" d="M0 40 14 24 48 64H0Z"/><path d="M0 63 39 27 64 48V64H0"/><path fill="#f3f3f2" d="m27 38 12-11 13 11-9-3-3 3-5-4Z"/>'
};
const icons = {
  reply:'M5 19 18 6M6 6h12v12',
  send:'M3 11 21 3l-7 18-3-8-8-2zm8 2L21 3',
  call:'M4 3h4l2 5-2 2c1 3 3 5 6 6l2-2 5 2v4q-3 3-10-1T3 7Z',
  flag:'M5 21V4q4-3 8-1t7 0v11q-3 2-7 0t-8 1',
  block:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM6 6l12 12',
  game:'M4 8Q5 5 9 6h6q4-1 5 2l2 9q0 4-6-2H8q-6 6-6 2zM6 11h4m-2-2v4m7-2h.2M18 9h.2',
  link:'M9 10 5 14a4 4 0 0 0 6 6l4-4M9 8l4-4a4 4 0 0 1 6 6l-4 4M8 16l8-8',
  key:'M14 13a5 5 0 1 0-3-3L3 18v3h4v-3h3z',
  shield:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM9 12l2 2 4-5',
  photo:'M3 5h18v14H3zM3 16l6-6 5 5 3-3 4 4M16 9h.2',
  back:'M10 5 3 12l7 7M3 12h18',
  next:'m9 6 6 6-6 6',
  check:'m4 12 5 5 11-11',
  bell:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4zM10 20q2 3 4 0'
};
const $ = id => document.getElementById(id);
function make(tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  return el;
}
function icon(name) {
  const box = make('span');
  box.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[name]+'"/></svg>';
  return box.firstChild;
}
function portrait(id) {
  const item=scenarios.find(s=>s.id===id);
  const initials=item.name.split(' ').slice(0,2).map(word=>word[0]).join('').toUpperCase();
  const monogram='<rect width="64" height="64" rx="32" fill="#40413e"/><text x="32" y="40" text-anchor="middle" fill="white" font-size="24" font-family="sans-serif">'+initials+'</text>';
  return '<svg viewBox="0 0 64 64" aria-hidden="true">'+(art[id]||monogram)+'</svg>';
}
const log = $('log'), options = $('options'), overlay = $('overlay');
const motionOff = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'off';
const now = () => new Date().toLocaleTimeString('ru-RU', {hour:'2-digit',minute:'2-digit'});
function tick(){ $('clock').textContent = now(); }
tick();
setInterval(tick, 15000);
let profile = 0;
try {
  const saved = JSON.parse(localStorage.getItem('school-class-v1'));
  if(Number.isInteger(saved?.current)) profile=saved.current;
} catch {}
const completionKey = 'kiber-chat-complete-'+profile;
function readCompleted(){
  try {
    const saved=JSON.parse(localStorage.getItem(completionKey));
    return new Set(scenarios.map(s=>s.id).filter(id=>Array.isArray(saved)&&saved.includes(id)));
  } catch {return new Set()}
}
let completed=readCompleted();
let story, generation=0, focusBefore, activeResult, follow=true;
const wait = ms => new Promise(resolve => setTimeout(resolve, motionOff() ? 0 : ms));
function scrollDown(smooth = true) {
  log.scrollTo({top:log.scrollHeight,behavior:smooth && !motionOff() ? 'smooth':'instant'});
}
log.addEventListener('wheel', ev => { if(ev.deltaY < 0) follow=false; },{passive:true});
log.addEventListener('touchstart', () => {follow=false;},{passive:true});
log.addEventListener('scroll', () => {if(log.scrollHeight-log.scrollTop-log.clientHeight < 3) follow=true;});
new ResizeObserver(() => { if(follow) scrollDown(false); }).observe(log);

function append(item) {
  log.append(item);
  if(follow) scrollDown();
}
function bubble(text,mine) {
  const line = make('p', mine?'line mine':'line',text);
  const stamp=make('span','stamp',now());
  if(mine) stamp.insertAdjacentHTML('beforeend','<svg aria-hidden="true" viewBox="0 0 19 14"><path d="m1 8 4 4L15 2"/><path d="m8 10 2 2 8-9"/></svg>');
  line.append(stamp);
  line.setAttribute('aria-label',(mine?'Ты':story.name)+'. '+text);
  append(line);
  return line;
}
function presence(typing=false){
  $('presence').textContent=typing?'печатает…':'в сети';
  $('presence').classList.toggle('busy',typing);
}
function showButtons(...items) {
  options.replaceChildren(...items);
}
function button(text, fn, cls='wide'){
  const b=make('button',cls,text);
  b.onclick=fn;
  return b;
}
const activity = {
  call:'Звонок Максу', warn:'Жалоба отправлена', who:'Возвращение в чат',
  sent:'Код переслан', recover:'Настройки безопасности', lost:'Чат закрыт',
  official:'Проверка новостей в игре', blocked:'Отправитель заблокирован',
  form:'Ссылка открыта', checked:'Жалоба отправлена', officialAfter:'Страница закрыта',
  entered:'Пароль введён', fixed:'Вход отклонён', taken:'Вход подтверждён',
  closed:'Чат закрыт', help:'Разговор со взрослым', report:'Переписка сохранена',
  photo:'Фото отправлено', support:'Разговор со взрослым', after:'Отправитель заблокирован',
  teacher:'Звонок учителю'
};
const riskByDestination = {
  sent:'Код из уведомления подтверждает вход в твой аккаунт. Получив его, собеседник сможет попробовать войти от твоего имени.',
  form:'Ссылка пришла из неожиданного сообщения о призе. Проверь розыгрыш в самой игре.',
  entered:'Страница из переписки получит введённый пароль. Проверь объявление через приложение игры.',
  taken:'Уведомление относится к входу с другого устройства. Подтверждение даст этому устройству доступ.',
  photo:'На пропуске видны личные данные. Уточнить участие в турнире можно у учителя.',
  lost:'Чужой сеанс в игре останется активным после закрытия чата. Восстанови контроль в настройках игры.',
  return:'Просьба вернуть аккаунт не завершает чужой сеанс. Открой настройки игры или официальное восстановление.'
};
let mistakes = 0;
function choices(list, token) {
  let selected = -1;
  let locked = false;
  const composer = make('div','composer');
  const draft = button('Выбрать ответ', openReplies, 'draft');
  const send = button('', submit, 'send-reply');
  const draftLabel=make('small','draft-caption','Твой ответ');
  const draftText=make('span','','Выбрать ответ…');
  draft.replaceChildren(draftLabel,draftText);
  draft.setAttribute('aria-haspopup','dialog');
  send.append(icon('send'));send.setAttribute('aria-label','Отправить');send.title='Отправить';send.disabled=true;
  composer.append(draft,send);
  const hint=make('p','composer-hint','Выбери реплику и нажми стрелку, чтобы отправить.');
  showButtons(composer,hint);
  function openReplies(){
    if(locked || token!==generation)return;
    const buttons=list.map(([text,next,action],i)=>{
      const b=button('',()=>{
        selected=i;
        draftText.textContent=text;
        draftLabel.textContent=action?'Выбранное действие':'Твой ответ';
        send.disabled=false;
        send.setAttribute('aria-label',action?'Выполнить действие':'Отправить');
        send.title=send.getAttribute('aria-label');
        hint.textContent='Коснись текста, чтобы изменить выбор.';
        hideSheet();
        send.focus({preventScroll:true});
      },'reply-pick');
      b.setAttribute('aria-pressed',String(i===selected));
      b.append(icon(action||'reply'),make('span','',text));
      return b;
    });
    sheet('Выбери ответ',...buttons);
  }
  function submit(){
    if(locked || token!==generation || selected<0)return;
    locked=true;
    const [text,next,action]=list[selected];
    const reason=story.risks?.[next] || riskByDestination[next];
    follow=true;
    const sent=action?make('p','event',activity[next]||text):bubble(text,true);
    if(action)append(sent);
    if(!reason){
      showButtons();
      play(next,sent);
      return;
    }
    mistakes++;
    sent.classList.add('bad-reply');
    const card=make('div','answer-error');
    card.setAttribute('role','alert');
    card.append(make('strong','','Неверно'),make('p','',reason));
    const retry=button('Ответить иначе',()=>{
      if(token!==generation)return;
      sent.remove();choices(list,token);
      options.querySelector('.draft').focus({preventScroll:true});
    },'retry-reply');
    const consequence=button('Посмотреть последствие',()=>{
      if(token!==generation)return;
      showButtons();
      play(next,sent);
    },'try-branch');
    showButtons(card,retry,consequence);
    retry.focus({preventScroll:true});
    scrollDown(false);
  }
}


async function play(id,sent) {
  const token=++generation;
  const scene=story.scenes[id];
  await wait(sent?450:260);
  if(token!==generation) return;
  sent?.classList.add('read');
  for(const msg of scene.messages) {
    if(Array.isArray(msg)){
      await wait(600);
      if(token!==generation) return;
      const notice=make('div','notice');
      const heading=make('strong','',msg[0]);
      heading.prepend(icon(msg[0].startsWith('Звонок')?'call':'bell'));
      notice.append(heading,make('p','',msg[1]));
      append(notice);
    }else{
      presence(true);
      const dots=make('div','line dots');
      dots.setAttribute('aria-hidden','true');
      dots.append(make('i'),make('i'),make('i'));
      append(dots);
      await wait(Math.min(1450,380+msg.length*17));
      if(token!==generation) return;
      dots.remove();
      presence();
      bubble(msg,false);
    }
    await wait(330);
    if(token!==generation) return;
  }
  if(scene.choices) return choices(scene.choices,token);
  completed=new Set([...completed,...readCompleted(),story.id]);
  try {localStorage.setItem(completionKey,JSON.stringify([...completed]))} catch {}
  activeResult=scene.result;
  $('presence').textContent='переписка завершена';
  showButtons(button('Посмотреть разбор',summary,'wide primary'));
  await wait(scene.messages.length?1300:540);
  if(token===generation && overlay.hidden && follow && document.activeElement!==log) summary();
}

function hideSheet(){
  if(overlay.hidden) return;
  overlay.hidden=true;
  document.querySelector('header').inert=false;
  for(const el of overlay.parentNode.children) el.inert=false;
  if(focusBefore?.isConnected) focusBefore.focus({preventScroll:true});
}
function sheet(title,...content) {
  if(overlay.hidden) focusBefore=document.activeElement;
  document.querySelector('header').inert=true;
  $('sheetTitle').textContent=title;
  $('body').replaceChildren(...content);
  for(const el of overlay.parentNode.children) el.inert=el!==overlay;
  overlay.hidden=false;
  overlay.firstElementChild.scrollTop=0;
  $('close').focus({preventScroll:true});
}
function summary() {
  const [title,why,tip]=activeResult;
  const pending=scenarios.find(item=>!completed.has(item.id));
  const next=pending?button('Следующая переписка',()=>go(pending),'wide primary'):button('Все переписки пройдены · К играм',()=>location.assign('../#games'),'wide primary');
  sheet(title,make('p','',why),make('p','',tip),make('p','','Ошибок в этой переписке: '+mistakes),next,button('Попробовать ещё раз',start));
}
function inbox(){
  const rows=scenarios.map(item=>{
    const row=button('',()=>go(item),'person');
    const face=make('span','face');
    face.innerHTML=portrait(item.id);
    const desc=make('span');
    desc.append(make('strong','',item.name),make('small','',item.preview+(completed.has(item.id)?' · Пройдено':'')));
    row.append(face,desc,icon(completed.has(item.id)?'check':'next'));
    return row;
  });
  sheet('Переписки · '+completed.size+' из '+scenarios.length,...rows,make('p','', 'Все чаты учебные. При смене переписки разговор начнётся заново.'));
}
function go(item){
  hideSheet();
  if(location.hash.slice(1)!==item.id) location.hash=item.id;
}
function start() {
  hideSheet();
  story=scenarios.find(item=>item.id===location.hash.slice(1))||scenarios[0];
  activeResult=null;
  mistakes=0;
  follow=true;
  $('name').textContent=story.name;
  $('avatar').innerHTML=portrait(story.id);
  presence();
  showButtons();
  log.replaceChildren(make('p','day','Сегодня'));
  play('first');
}
$('replay').onclick=()=>sheet('Начать заново?',make('p','','История этого разговора очистится.'),button('Начать заново',start,'wide primary'),button('Продолжить разговор',hideSheet));
$('inbox').onclick=inbox;
$('close').onclick=hideSheet;
overlay.onclick=ev=>{if(ev.target===overlay) hideSheet();};
document.addEventListener('keydown',ev=>{
  if(overlay.hidden) return;
  if(ev.key==='Escape') hideSheet();
  if(ev.key==='Tab'){
    const buttons=overlay.querySelectorAll('button'),first=buttons[0],last=buttons[buttons.length-1];
    if(ev.shiftKey && document.activeElement===first){ ev.preventDefault(); last.focus(); }
    else if(!ev.shiftKey && document.activeElement===last){ ev.preventDefault(); first.focus(); }
  }
});
function routeChat(){
  start();
  if(!location.hash || location.hash==='#inbox') inbox();
}
window.addEventListener('hashchange',routeChat);
routeChat();
