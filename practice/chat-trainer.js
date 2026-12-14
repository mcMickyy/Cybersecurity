'use strict';

const scenarios = [
  {
    id: 'code', title: 'Код от друга', context: 'Лисёнок играет онлайн. Ему пишет друг, с которым он вчера строил домик.',
    start: 'first',
    scenes: {
      first: {
        messages: [['Друг из игры', 'Помоги моему рисунку выиграть! Сейчас тебе придёт код. Пришли его мне, пожалуйста.'], ['Уведомление игры', 'Код для входа в твой аккаунт. Вводи его только в самой игре.']],
        prompt: 'Что сделает Лисёнок?',
        options: [
          ['Перешлю код другу.', 'Код мог открыть доступ', 'В уведомлении речь о входе в игру. Тот, кто получит код, может попытаться войти в аккаунт Лисёнка.', 'recovery'],
          ['Спрошу в этом же чате, точно ли это друг.', 'Имя в чате легко перепутать', 'Если доступ к профилю получил другой человек, он тоже может ответить «да».', 'check'],
          ['Оставлю код у себя и позвоню по знакомому номеру.', 'Код остался у Лисёнка', 'Звонок по номеру, который уже был у Лисёнка, помогает проверить просьбу.', 'check', true]
        ]
      },
      check: {
        messages: [['Друг по телефону', 'Я ничего не просил. Подожди, кто-то писал с моего профиля?']],
        prompt: 'Что теперь?',
        options: [
          ['Расскажу, что случилось, и покажу сообщение взрослому.', 'Друг узнал о проблеме', 'Взрослый поможет разобраться. Код для входа остаётся у Лисёнка.', null, true],
          ['Отправлю код в чате, раз поговорил с другом.', 'Звонок не делает код безопасным', 'Код для входа нужен только тому, кто входит в свой аккаунт. Сохрани его у себя.', null]
        ]
      },
      recovery: {
        messages: [['Уведомление игры', 'Вход с нового устройства.']],
        prompt: 'Как Лисёнок может вернуть контроль?',
        options: [
          ['Покажу уведомление взрослому. Вместе откроем игру и проверим доступ.', 'Можно начать восстановление', 'В официальном приложении взрослый поможет сменить пароль и завершить чужие сеансы, если они есть.', null, true],
          ['Попрошу в чате вернуть аккаунт.', 'Тот же чат не поможет проверить вход', 'Вместе со взрослым открой официальный сервис и начни проверку или восстановление там.', null]
        ]
      }
    }
  },
  {
    id: 'prize', title: 'Неожиданный приз', context: 'Лисёнок получил сообщение от неизвестного отправителя.',
    start: 'first',
    scenes: {
      first: {
        messages: [['Неизвестный отправитель', 'Ты выиграл игровой костюм! Открой ссылку и забери приз за две минуты.']],
        prompt: 'Как проверить новость?',
        options: [
          ['Открою ссылку из сообщения.', 'Открылся экран, похожий на игру', 'Поддельная страница тоже может выглядеть знакомой. По картинке нельзя узнать, кому попадут данные.', 'form'],
          ['Открою игру обычным способом и посмотрю объявления.', 'Ты проверяешь новость в самой игре', 'Так можно проверить события, не открывая страницу из сообщения.', 'official', true]
        ]
      },
      form: {
        messages: [['Учебный экран', 'Страница предлагает ввести пароль от игры.']],
        prompt: 'Что сделать на этом экране?',
        options: [
          ['Закрою страницу, ничего не введу и покажу сообщение взрослому.', 'Пароль остался у тебя', 'Если страницу уже открыли, можно остановиться и попросить помощи.', null, true],
          ['Введу пароль ради приза.', 'Пароль мог попасть к постороннему', 'Если это случилось, расскажи взрослому и смени пароль через официальный сервис.', null]
        ]
      },
      official: {
        messages: [['Объявления в игре', 'Такого розыгрыша в списке нет.']],
        prompt: 'Что делать с сообщением?',
        options: [
          ['Оставлю ссылку закрытой и покажу сообщение взрослому.', 'Ты вышел из ситуации без риска', 'Спешить из-за таймера не нужно. Можно ещё пожаловаться на сообщение в приложении.', null, true],
          ['Перешлю ссылку друзьям, чтобы они проверили.', 'Уловка могла перейти к друзьям', 'Покажи подозрительное сообщение взрослому рядом с тобой, чтобы никто случайно не нажал на ссылку.', null]
        ]
      }
    }
  },
  {
    id: 'pressure', title: 'Угроза в чате', context: 'Незнакомец написал Лисёнку после игры.',
    start: 'first',
    scenes: {
      first: {
        messages: [['Незнакомец', 'Пришли фото школьного пропуска. И взрослым не говори, а то будут неприятности.']],
        prompt: 'Как поступить Лисёнку?',
        options: [
          ['Пришлю фото, чтобы меня оставили в покое.', 'На фото могут быть личные данные', 'По пропуску можно узнать имя и школу. После отправки собеседник может продолжить давить.', 'help'],
          ['Не буду отправлять фото. Покажу чат взрослому рядом.', 'Лисёнок попросил помощи', 'Угрозу можно показать взрослому сразу. Отвечать незнакомцу необязательно.', 'help', true]
        ]
      },
      help: {
        messages: [['Взрослый рядом', 'Покажи, пожалуйста, сообщение. Давай разберёмся вместе.']],
        prompt: 'Какой следующий шаг поможет?',
        options: [
          ['Вместе сохраним сообщение и заблокируем собеседника.', 'Переписка пригодится для жалобы', 'Попроси взрослого помочь пожаловаться на угрозы. Если ты уже отправил фото, тоже расскажи об этом.', null, true],
          ['Напишу незнакомцу, что боюсь и готов выполнить просьбу.', 'Собеседник может усилить давление', 'Прекрати переписку и оставайся рядом со взрослым, которому доверяешь.', null]
        ]
      }
    }
  }
];

const nav = document.getElementById('scenarios');
const content = document.getElementById('content');
const title = document.getElementById('scene-title');
const step = document.getElementById('step');
let scenario;
let history;
let choicesMade;
let sceneId;

function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function selectScenario(focus = false) {
  const id = location.hash.slice(1);
  scenario = scenarios.find(item => item.id === id) || scenarios[0];
  nav.replaceChildren(...scenarios.map(item => {
    const a = element('a', item.title);
    a.href = '#' + item.id;
    if (item === scenario) a.setAttribute('aria-current', 'page');
    return a;
  }));
  history = [];
  choicesMade = 0;
  title.textContent = scenario.title;
  enterScene(scenario.start, focus);
}

function enterScene(id, focus = true) {
  sceneId = id;
  history.push(...scenario.scenes[id].messages.map(([sender, text]) => ({ sender, text })));
  render(null, focus);
}

function render(result, focus) {
  const scene = scenario.scenes[sceneId];
  step.textContent = result && !result.next ? 'Разбор завершён' : 'Решение ' + (result ? choicesMade : choicesMade + 1) + ' из 2';
  const thread = element('div', '', 'thread');
  thread.setAttribute('aria-label', 'Переписка');
  for (const msg of history) {
    const kind = msg.sender === 'Твой выбор' ? ' mine' : msg.sender.startsWith('Уведомление') ? ' notice' : '';
    const bubble = element('div', '', 'bubble' + kind);
    bubble.append(element('b', msg.sender), element('span', msg.text));
    thread.append(bubble);
  }
  content.replaceChildren(element('p', scenario.context, 'context'), thread);
  let focusTarget;
  if (result) {
    const feedback = element('div', '', 'feedback' + (result.safe ? '' : ' risk'));
    feedback.append(element('strong', result.title), element('p', result.reason));
    focusTarget = feedback;
    const actions = element('div', '', 'actions');
    if (result.next) {
      const next = element('button', 'Продолжить', 'primary');
      next.onclick = () => enterScene(result.next);
      actions.append(next);
    } else {
      const following = scenarios[(scenarios.indexOf(scenario) + 1) % scenarios.length];
      const next = element('button', 'Следующая ситуация', 'primary');
      next.onclick = () => { location.hash = following.id; };
      actions.append(next);
    }
    const retry = element('button', 'Начать заново', 'secondary');
    retry.onclick = () => selectScenario(true);
    actions.append(retry);
    content.append(feedback, actions);
  } else {
    const prompt = element('h3', scene.prompt);
    focusTarget = prompt;
    const choices = element('div', '', 'choices');
    for (const [text, title, reason, next, safe] of scene.options) {
      const btn = element('button', text, 'choice');
      btn.onclick = () => {
        choicesMade += 1;
        history.push({ sender: 'Твой выбор', text });
        render({ title, reason, next, safe }, true);
      };
      choices.append(btn);
    }
    content.append(prompt, choices);
  }
  focusTarget.tabIndex = -1;
  if (focus) focusTarget.focus();
}

window.addEventListener('hashchange', () => selectScenario(true));
selectScenario();
