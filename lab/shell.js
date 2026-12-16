// Команды читают только виртуальные файлы выбранной комнаты.
const instructions = [
  ['ls', 'Содержимое папки. Для вложенной папки используй ls logs.'],
  ['cd logs', 'Перейти в папку. cd .. поднимает на уровень выше, cd возвращает в начало.'],
  ['pwd', 'Путь к текущей папке.'],
  ['cat readme.txt', 'Прочитать файл. Подставь имя из ls.'],
  ['head -n 3 file', 'Первые три строки. tail -n 3 file покажет последние три.'],
  ['grep ERROR file', 'Найти строки с нужным текстом. Ключ -i отключает учёт регистра.'],
  ['grep 503 web.log | wc -l', 'Передать найденные строки команде подсчёта строк.'],
  ['sort file | uniq -c', 'Отсортировать строки и посчитать повторы.'],
  ['sha256sum copies/*.txt', 'Вычислить SHA-256 всех текстовых файлов в папке copies.'],
  ['echo мой вывод >> notes.txt', 'Дописать строку в блокнот. cat ~/notes.txt выведет заметки.'],
  ['tree','Показать все пути в текущей папке и вложенных папках.'],
  ['cut -d " " -f 3 file','Выбрать третье поле. Разделитель в этом примере — пробел.'],
  ['diff a.txt b.txt','Сравнить два файла по номерам строк.'],
  ['history', 'История текущего сеанса. Стрелки вверх и вниз выбирают команду.'],
  ['clear', 'Очистить окно терминала.']
];
export {instructions};

const usage = 'Введи help для справки. Tab дополняет пути.';
function pathOf(dir, raw) {
  const parts = raw.startsWith('/') || raw.startsWith('~') ? [] : dir.split('/').filter(Boolean);
  for (const piece of raw.split('/')) {
    if (piece==='..') parts.pop();
    else if (piece && piece!=='.' && piece!=='~') parts.push(piece);
  }
  return parts.join('/');
}

function entries(files, path) {
  const prefix=path ? path+'/' : '';
  const names=new Set();
  for (const file of Object.keys(files)) {
    if (!file.startsWith(prefix)) continue;
    const tail=file.slice(prefix.length);
    names.add(tail.includes('/') ? tail.split('/')[0]+'/' : tail);
  }
  return [...names].sort();
}

async function hash(text) {
  const data = new TextEncoder().encode(text);
  const buffer = await crypto.subtle.digest('SHA-256',data);
  return [...new Uint8Array(buffer)].map(b=>b.toString(16).padStart(2,'0')).join('');
}

function expand(files, dir, patterns) {
  return patterns.flatMap(pattern=>{
    const location=pathOf(dir,pattern);
    if(Object.hasOwn(files,location)) return [location];
    if(location.includes('*')){
      const [start,end]=location.split('*');
      const matches=Object.keys(files).filter(name=>name.startsWith(start) && name.endsWith(end) &&
        !name.slice(start.length).includes('/'));
      if(matches.length) return matches;
    }
    throw Error('Файл не найден: '+pattern+'. Проверь путь с помощью ls.');
  });
}

async function run(session,line) {
  const stages=line.split('|').map(s=>s.trim());
  let rows=null;
  for(const stage of stages) {
    const [cmd,...args]=stage.match(/"[^"]*"|'[^']*'|[^\s]+/g)||[];
    if(!cmd)throw Error('После | нужна команда.');
    const files=session.data();
    const dir=session.dir;
    const read=()=>{
      if(!args.length && rows===null) throw Error('Укажи имя файла. '+usage);
      return args.length ? expand(files,dir,args).flatMap(name=>files[name]?files[name].split('\n'):[]) : rows;
    };
    switch(cmd) {
      case 'pwd': rows=['/'+dir];break;
      case 'ls':{
        const path=pathOf(dir,args.find(a=>!a.startsWith('-'))||'');
        rows=entries(files,path);
        if(!rows.length) throw Error('Папка не найдена. Вернись в начало командой cd.');
        break;
      }
      case 'cd':{
        const path=pathOf(dir,args[0]||'/');
        if(!entries(files,path).length) throw Error('Папка не найдена.');
        session.dir=path;
        rows=[];
        break;
      }
      case 'tree':{
        const prefix=dir?dir+'/':'';
        rows=Object.keys(files).filter(name=>name.startsWith(prefix)).map(name=>name.slice(prefix.length)).sort();
        break;
      }
      case 'diff':{
        const paths=expand(files,dir,args);
        if(paths.length!==2)throw Error('Укажи два файла, например diff a.txt b.txt.');
        const [left,right]=paths.map(path=>files[path].split('\n'));
        rows=[];
        for(let i=0;i<Math.max(left.length,right.length);i++){
          if(left[i]!==right[i])rows.push('Строка '+(i+1)+'\n< '+(left[i]??'∅')+'\n> '+(right[i]??'∅'));
        }
        if(!rows.length)rows=['Файлы совпадают'];
        break;
      }
      case 'cut':{
        const sep=args[0]==='-d'?args.splice(0,2)[1]?.replace(/^["']|["']$/g,''):'\t';
        const field=args[0]==='-f'?Number(args.splice(0,2)[1]):0;
        if(!sep||sep.length!==1||!Number.isInteger(field)||field<1)throw Error('Пример: cut -d " " -f 3 file');
        rows=read().map(line=>line.includes(sep)?line.split(sep)[field-1]||'':line);
        break;
      }
      case 'cat':rows=read();break;
      case 'head':
      case 'tail':{
        const n=args[0]==='-n'?Number(args.splice(0,2)[1]):10;
        if(!Number.isInteger(n)||n<1) throw Error('Укажи число строк, например head -n 3 file.');
        rows=cmd==='head'?read().slice(0,n):read().slice(-n);
        break;
      }
      case 'grep':{
        const ignore=args[0]==='-i';
        if(ignore) args.shift();
        let term=args.shift();
        if(!term) throw Error('Пример: grep ERROR logs/stream.log');
        if(/^["']/.test(term)){
          while(args.length && !term.endsWith(term[0])) term+=' '+args.shift();
          term=term.slice(1,-1);
        }
        rows=read().filter(s=>ignore?s.toLowerCase().includes(term.toLowerCase()):s.includes(term));
        break;
      }
      case 'wc':
        if(args[0]==='-l') args.shift();
        rows=[String(read().length)];break;
      case 'sort':rows=read().sort();break;
      case 'uniq':{
        const count=args[0]==='-c';
        if(count) args.shift();
        const groups=[];
        for(const row of read()){
          if(groups.at(-1)?.text===row) groups.at(-1).n++;
          else groups.push({text:row,n:1});
        }
        rows=groups.map(g=>count?g.n+' '+g.text:g.text);break;
      }
      case 'sha256sum':{
        if(!args.length) throw Error('Укажи файл или маску, например copies/*.txt.');
        const names=expand(files,dir,args);
        rows=await Promise.all(names.map(async name=>(await hash(files[name]))+'  '+name));
        break;
      }
      case 'echo':
        if(args.at(-2)==='>>' && ['notes.txt','~/notes.txt','/notes.txt'].includes(args.at(-1))){
          session.appendNote(args.slice(0,-2).join(' '));
          rows=['Записано в ~/notes.txt'];
        }else rows=[args.join(' ')];
        break;
      case 'history':rows=session.history.map((s,i)=>(i+1)+'  '+s);break;
      case 'whoami':rows=['analyst'];break;
      case 'help':rows=instructions.map(([name,desc])=>name+'\n  '+desc);break;
      default:throw Error('В КиберОС нет команды «'+cmd+'». '+usage);
    }
  }
  return rows.join('\n');
}

export function mountTerminal(host, session) {
  const shell=document.createElement('div');
  shell.className='console';
  shell.innerHTML='<pre role="log" aria-live="polite"></pre><form autocomplete="off"><span class="prompt"></span><input aria-label="Команда" maxlength="400" autocapitalize="off" spellcheck="false" autocomplete="off"></form>';
  host.replaceChildren(shell);
  const output=shell.querySelector('pre');
  const input=shell.querySelector('input');
  const label=shell.querySelector('.prompt');
  function refresh(){
    output.textContent=session.transcript;
    label.textContent='analyst@os:~'+(session.dir?'/'+session.dir:'')+' $';
    host.scrollTop=host.scrollHeight;
  }
  const bar=document.createElement('div');
  bar.className='console-tools';
  for(const command of ['ls','tree','cat ','grep ','history','help']){
    const shortcut=document.createElement('button');
    shortcut.type='button';
    shortcut.textContent=command;
    shortcut.onclick=()=>{
      input.value=command;
      input.focus();
      input.scrollIntoView({block:'nearest'});
    };
    bar.append(shortcut);
  }
  shell.prepend(bar);
  const history=session.history;
  let index=history.length;
  shell.addEventListener('click',()=>{if(!window.getSelection().toString())input.focus()});
  input.onkeydown=e=>{
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      e.preventDefault();
      index=Math.max(0,Math.min(history.length,index+(e.key==='ArrowUp'?-1:1)));
      input.value=history[index]||'';
    }else if(e.key==='Tab'&&!e.shiftKey && input.value.includes(' ')){
      const term=input.value.split(' ').pop();
      const prefix=term.slice(0,term.lastIndexOf('/')+1);
      const matches=entries(session.data(),pathOf(session.dir,prefix)).map(k=>prefix+k).filter(k=>k.startsWith(term));
      if(matches.length===1){
        e.preventDefault();
        input.value=input.value.slice(0,input.value.length-term.length)+matches[0];
      }
    }else if(e.key==='l'&&e.ctrlKey){
      e.preventDefault();session.transcript='';refresh();
    }
  };
  shell.querySelector('form').onsubmit=async e=>{
    e.preventDefault();
    const line=input.value.trim();
    if(!line||input.readOnly) return;
    history.push(line);
    if(history.length>80)history.shift();
    index=history.length;
    input.value='';input.readOnly=true;
    session.transcript+=label.textContent+' '+line+'\n';
    if(line==='clear') session.transcript='';
    else {
      try {
        const result=await run(session,line);
        if(result)session.transcript+=result+'\n';
      } catch(err){session.transcript+=err.message+'\n'}
    }
    session.transcript=session.transcript.slice(-45000);
    input.readOnly=false;
    refresh();
  };
  refresh();
}

