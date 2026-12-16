// Учебные записи внутри одной комнаты относятся к одному дню.
function collect(room) {
  const entries=[];
  for(const [file,text] of Object.entries(room.files)){
    text.split('\n').forEach((line,index)=>{
      if(!line.trim())return;
      const time=line.match(/^(\d\d):(\d\d)(?::(\d\d))?\s+/);
      const utc=room.id==='clock' && file==='sessions.log';
      let stamp='',seconds=null;
      if(time){
        const hour=Number(time[1])+(utc?3:0);
        seconds=hour*3600+Number(time[2])*60+Number(time[3]||0);
        stamp=String(hour).padStart(2,'0')+':'+time[2]+(time[3]?':'+time[3]:'');
      }
      entries.push({file,number:index+1,line,stamp,seconds,utc,body:line.slice(time?.[0].length||0)});
    });
  }
  return entries.sort((a,b)=>(a.seconds??Infinity)-(b.seconds??Infinity));
}

function interval(rows){
  if(rows.length<2 || rows.some(e=>e.seconds===null))return '';
  const seconds=Math.abs(rows[0].seconds-rows[1].seconds);
  const minutes=Math.floor(seconds/60);
  return [minutes?minutes+' мин':'',seconds%60||!minutes?seconds%60+' с':''].filter(Boolean).join(' ');
}

export function eventsView(host,room,session,showFile,toast){
  const rows=session.rows??=collect(room);
  const hasTime=rows.some(r=>r.stamp);
  const view=session.events??={query:'',file:'',all:!hasTime,picks:[]};
  host.innerHTML=`<section class="events">
    <h2>${hasTime?'Лента событий':'Поиск по материалам'}</h2>
    <p class="small">${room.id==='clock'?'Время приведено к UTC+3. Исходные отметки есть в файлах. ':''}${hasTime?'Отметь две записи, чтобы узнать разницу во времени.':'Выбери строки для сравнения и сохрани их в блокнот.'}</p>
    <div class="event-tools">
      <input type="search" placeholder="Поиск по записям" aria-label="Поиск по записям">
      <select aria-label="Источник"><option value="">Все файлы</option></select>
    </div>
    <label class="include" ${hasTime?'':'hidden'}><input type="checkbox"> Показывать и строки без времени</label>
    <div class="evidence"><output aria-live="polite"></output><button class="ghost reset">Сбросить</button><button class="primary pin">В блокнот</button></div>
    <div class="feed"></div>
  </section>`;
  const search=host.querySelector('[type=search]'),source=host.querySelector('select');
  const all=host.querySelector('[type=checkbox]'),list=host.querySelector('.feed');
  const pin=host.querySelector('.pin'),reset=host.querySelector('.reset');
  for(const file of Object.keys(room.files))source.add(new Option(file,file));
  search.value=view.query;source.value=view.file;all.checked=view.all;
  function update(){
    const gap=interval(view.picks);
    host.querySelector('output').textContent=gap?'Разница: '+gap:'Выбрано: '+view.picks.length+' из 2';
    pin.disabled=!view.picks.length;reset.hidden=pin.disabled;
    for(const input of list.querySelectorAll('input')){
      input.checked=view.picks.includes(rows[input.value]);
      input.disabled=!input.checked&&view.picks.length===2;
    }
  }
  function render(){
    view.query=search.value;view.file=source.value;view.all=all.checked;
    const term=view.query.trim().toLowerCase();
    list.replaceChildren();
    rows.forEach((row,i)=>{
      if(!view.all&&!row.stamp || view.file&&row.file!==view.file)return;
      if(![row.line,row.stamp,row.file].join(' ').toLowerCase().includes(term))return;
      const item=document.createElement('article');
      item.innerHTML='<label><input type="checkbox"><time></time><span></span></label><button></button>';
      const check=item.querySelector('input');
      check.value=i;
      check.onchange=()=>{
        if(check.checked)view.picks.push(row);
        else view.picks=view.picks.filter(r=>r!==row);
        update();
      };
      item.querySelector('time').textContent=row.stamp||'Стр. '+row.number;
      item.querySelector('span').textContent=row.body;
      const link=item.querySelector('button');
      link.textContent=row.file+' · '+row.number+(row.utc&&row.stamp?' · в файле '+row.line.split(' ')[0]+' UTC':'');
      link.title='Открыть исходную строку';
      link.onclick=()=>showFile(row.file,row.number);
      list.append(item);
    });
    if(!list.childElementCount)list.textContent='Нет совпадений. Измени запрос или выбери другой файл.';
    update();
  }
  search.oninput=source.onchange=all.onchange=render;
  reset.onclick=()=>{view.picks=[];update()};
  pin.onclick=()=>{
    const gap=interval(view.picks);
    const lines=view.picks.map(r=>r.file+':'+r.number+'  '+r.line+(r.utc&&r.stamp?' UTC':''));
    if(gap)lines.push('Разница: '+gap);
    try{session.appendNote(lines.join('\n'));reset.click();toast('Запись добавлена в блокнот')}
    catch(error){toast(error.message)}
  };
  render();
}
