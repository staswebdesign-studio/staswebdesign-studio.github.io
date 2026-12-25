'use strict';
(() => {
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const header = $('.header');
  const menu = $('#menu');
  const toggle = $('[data-ares-menu]');
  const desktop = window.matchMedia('(min-width:1024px)');

  function updateHeader() {
    header.classList.toggle('solid', window.scrollY > 24);
  }
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive:true });
  const sections = all('.desktop-nav a').map(a => [a, $(a.hash)]);
  const visibleSections = new Set();
  const current = new IntersectionObserver(records => {
    for (const entry of records) {
      if (entry.isIntersecting) visibleSections.add(entry.target);
      else visibleSections.delete(entry.target);
    }
    const first = sections.find(([,section]) => visibleSections.has(section));
    for (const [link] of sections) {
      if (link === first?.[0]) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }, { rootMargin:'-100px 0px -25% 0px' });
  sections.forEach(([,section]) => current.observe(section));

  toggle.addEventListener('click', event => {
    menu.classList.toggle('instant', event.detail === 0);
    menu.showModal();
    menu.scrollTop = 0;
    toggle.setAttribute('aria-expanded','true');
  });
  menu.addEventListener('close', () => {
    toggle.setAttribute('aria-expanded','false');
  });
  $('[data-ares-close]').addEventListener('click', () => menu.close());
  menu.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    menu.close();
    if (link.hash) {
      const destination = $(link.hash);
      destination.setAttribute('tabindex','-1');
      destination.focus({ preventScroll:true });
    }
  });
  desktop.addEventListener('change', event => {
    if (event.matches && menu.open) menu.close();
  });

  const orders = [
    { title:'BMW X5 из Европы', owner:'Леонида', car:'BMW X5', market:'Европа', wish:'Нужна проверка кузова толщиномером и истории автомобиля по базам.' },
    { title:'Универсал из Кореи', owner:'Ивана', car:'Универсал', market:'Южная Корея', wish:'Важен небольшой пробег. Хотелось бы увидеть фото и видео до покупки.' },
    { title:'Audi в Москве', owner:'Елизара', car:'Audi', market:'Любой рынок', wish:'Хочу отслеживать доставку по GPS и получить помощь с постановкой на учёт.' }
  ];
  const hero = $('.hero');
  const frames = all('.frame');
  const reports = all('.report');
  const choices = all('[data-slide]');
  const caption = $('.caption');
  const track = $('.track i');
  let active = 0;
  const fade = (node,shift) => {
    if (reduced.matches || !node.animate) return;
    node.getAnimations().forEach(a => a.cancel());
    node.animate([{opacity:.5,transform:'translateY('+shift+'px)'},{opacity:1,transform:'none'}],
      {duration:260,easing:'cubic-bezier(.23,1,.32,1)'});
  };
  function selectOrder(index, keyboard = false) {
    const next = (index + orders.length) % orders.length;
    if (next === active) return;
    active = next;
    const order = orders[active];
    hero.classList.toggle('instant', keyboard);
    frames.forEach((frame, i) => {
      frame.classList.toggle('current',i === active);
      frame.setAttribute('aria-hidden',String(i !== active));
      reports[i].hidden = i !== active;
    });
    choices.forEach(btn => btn.setAttribute('aria-pressed',String(Number(btn.dataset.slide) === active)));
    $('#serial').textContent = String(active+1).padStart(2,'0');
    track.style.transform = 'translateX('+(active*100)+'%)';
    $('#caption-name').textContent = order.title;
    $('#caption-note').textContent = 'Иллюстрация к\u00a0истории '+order.owner;
    if (!keyboard) {
      fade(caption,6);
      fade(reports[active],8);
    }
  }
  choices.forEach(button => button.addEventListener('click',event => selectOrder(Number(button.dataset.slide),event.detail===0)));
  $('.previous').addEventListener('click',event => selectOrder(active-1,event.detail===0));
  $('.next').addEventListener('click',event => selectOrder(active+1,event.detail===0));
  function handleKeys(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    selectOrder(active+(event.key==='ArrowLeft'?-1:1),true);
    if (event.target.matches('[data-slide]')) {
      event.target.parentElement.querySelector('[data-slide="'+active+'"]').focus({preventScroll:true});
    }
  }
  hero.addEventListener('keydown',handleKeys);
  $('.index').addEventListener('keydown',handleKeys);

  let start = null;
  hero.addEventListener('pointerdown', event => {
    if (!event.isPrimary) { start=null; return; }
    if (event.pointerType==='mouse' || event.target.closest('a,button')) return;
    start={id:event.pointerId,x:event.clientX,y:event.clientY,t:event.timeStamp};
  });
  hero.addEventListener('pointerup',event => {
    if (!start || event.pointerId!==start.id) return;
    const dx=event.clientX-start.x, dy=event.clientY-start.y;
    const speed=Math.abs(dx)/Math.max(1,event.timeStamp-start.t);
    start=null;
    if (Math.abs(dx)>Math.abs(dy)*1.65 && (Math.abs(dx)>48 || (Math.abs(dx)>23 && speed>.32))) {
      selectOrder(active+(dx<0?1:-1));
    }
  });
  hero.addEventListener('pointercancel',()=>{ start=null; });

  const form = $('#order');
  const car = $('#car'), budget = $('#budget'), details = $('#details');
  const markets = all('input[name="market"]');
  const draft = $('#draft'), notice = $('.notice');
  const chat = $('#write');
  const recipient = form.getAttribute('action');
  const format = new Intl.NumberFormat('ru-RU');
  const digits = value => value.replace(/\D/g,'').slice(0,10);
  function message(model, origin, money, note) {
    const lines=['Здравствуйте! Хочу заказать автомобиль с доставкой в Москву.'];
    if (model) lines.push('Интересует '+(model==='Универсал'?'универсал':model)+'.');
    if (origin==='Европа') lines.push('Рассматриваю варианты из Европы.');
    if (origin==='Южная Корея') lines.push('Рассматриваю варианты из Южной Кореи.');
    if (!model && origin==='Любой рынок') lines.push('Помогите подобрать модель и страну покупки.');
    if (money) lines.push('Бюджет с доставкой до '+format.format(money)+' ₽.');
    if (note) lines.push(note);
    lines.push('Подскажите, пожалуйста, сроки и полную стоимость с учётом доставки и оформления.');
    return lines.join('\n');
  }
  function updateMessage() {
    const origin=markets.find(i=>i.checked).value;
    const text=message(car.value.trim(),origin,Number(digits(budget.value)),details.value.trim());
    draft.textContent=text;
    chat.href=recipient+'?text='+encodeURIComponent(text);
    notice.textContent='';
  }
  budget.addEventListener('input', () => {
    const amount=Number(digits(budget.value));
    budget.value=amount ? format.format(amount) : '';
  });
  form.addEventListener('input',updateMessage);
  form.addEventListener('change',updateMessage);
  // The reset event fires before the browser restores the initial field values.
  form.addEventListener('reset',()=>setTimeout(updateMessage,0));
  form.addEventListener('submit',event=>{
    event.preventDefault();
    updateMessage();
    chat.click();
  });
  all('[data-pick]').forEach(link=>link.addEventListener('click',()=>{
    const order = orders[Number(link.dataset.pick)];
    car.value=order.car;
    markets.forEach(item=>{ item.checked=(item.value===order.market); });
    if (!details.value.trim() || orders.some(item=>item.wish===details.value)) details.value=order.wish;
    updateMessage();
  }));
  $('#copy-message').addEventListener('click',async()=>{
    try {
      await navigator.clipboard.writeText(draft.textContent);
      notice.textContent='Сообщение скопировано';
    } catch {
      const range=document.createRange();
      range.selectNodeContents(draft);
      const selection=window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      notice.textContent='Текст выделен. Выберите «Копировать».';
    }
  });
  updateMessage();
  window.addEventListener('pageshow',updateMessage);

  // Only request the visible OSM tiles after a visitor selects the map.
  const map=$('#map'), tiles=$('.tiles'), status=$('.map-status');
  const house=$('#show-house'), showMap=$('#show-map');
  const [plus,minus]=all('.zooms button');
  const lat=55.822505, lon=37.517713;
  let zoom=16, generation=0;
  function showHouse() {
    generation++;
    map.hidden=true;
    house.setAttribute('aria-pressed','true');
    showMap.setAttribute('aria-pressed','false');
    status.textContent='';
  }
  function drawMap() {
    if (showMap.getAttribute('aria-pressed')!=='true') return;
    const width=map.parentElement.clientWidth;
    const height=map.parentElement.clientHeight;
    const id=++generation;
    const scale=2**zoom;
    const x0=Math.round((lon+180)/360*scale*256-width/2);
    const y0=Math.round((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*scale*128-height/2);
    const batch=[], images=[];
    for(let x=Math.floor(x0/256);x*256<x0+width;x++){
      for(let y=Math.floor(y0/256);y*256<y0+height;y++){
        const image=new Image(256,256);
        image.alt='';
        image.style.left=(x*256-x0)+'px';
        image.style.top=(y*256-y0)+'px';
        images.push(image);
        batch.push(new Promise((resolve,reject)=>{
          image.onload=resolve;
          image.onerror=reject;
          image.src='https://tile.openstreetmap.org/'+zoom+'/'+x+'/'+y+'.png';
        }));
      }
    }
    status.textContent='Загружаем карту…';
    plus.disabled=zoom>=18;
    minus.disabled=zoom<=13;
    Promise.all(batch).then(()=>{
      if (id!==generation) return;
      tiles.replaceChildren(...images);
      map.hidden=false;
      status.textContent='';
    }).catch(()=>{
      if (id!==generation) return;
      showHouse();
      status.textContent='Карта недоступна. Откройте адрес в 2ГИС или перейдите к маршруту.';
    });
  }
  showMap.addEventListener('click',()=>{
    if(showMap.getAttribute('aria-pressed')==='true') return;
    house.setAttribute('aria-pressed','false');
    showMap.setAttribute('aria-pressed','true');
    drawMap();
  });
  house.addEventListener('click',showHouse);
  function setZoom(delta){
    const next=Math.min(18,Math.max(13,zoom+delta));
    if(next===zoom) return;
    zoom=next;
    drawMap();
  }
  plus.addEventListener('click',()=>setZoom(1));
  minus.addEventListener('click',()=>setZoom(-1));
  map.addEventListener('keydown',event=>{
    if(['+','=','-'].includes(event.key)){
      event.preventDefault();
      setZoom(event.key==='-'?-1:1);
    }
  });
  let resize;
  window.addEventListener('resize',()=>{
    if(showMap.getAttribute('aria-pressed')!=='true') return;
    clearTimeout(resize);
    resize=setTimeout(drawMap,180);
  });
})();
