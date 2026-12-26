'use strict';
const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const rub = n => n.toLocaleString('ru-RU') + ' ₽';
const query = $('#query');
const tabs = $$('[data-tab]');
const chapters = $$('[data-chapter]');
const courses = $$('.course');
const book = $('.book');
const deliverySymbol = $('.menu-hero p svg');
const rail = $('.category-list');
const small = matchMedia('(max-width: 900px)');
const params = new URLSearchParams(location.search);
const normalize = s => s.toLowerCase().replaceAll('ё','е').replace(/[^0-9а-яa-z]+/g,' ').trim();
const searchable = courses.map(group => {
  const heading = $('h2',group).textContent;
  return {group,heading,rows:$$('li',group).map(row => ({
    row, text:normalize([heading,$('h3',row).textContent,$('p',row)?.textContent].join(' '))
  }))};
});
let current = tabs.find(t => t.dataset.tab === params.get('tab'))?.dataset.tab || 'food';
let visible = [];
let highlighted;
function fade(node) {
  if (reduced.matches) return;
  node.getAnimations().filter(a => a.id === 'swap').forEach(a => a.cancel());
  node.animate([{opacity:.4,translate:'0 6px'},{opacity:1,translate:'none'}],
    {id:'swap',duration:300,easing:'cubic-bezier(.22,.75,.2,1)'});
}
function relocate() {
  $(small.matches ? '.sections-mobile' : 'aside').append(rail);
  highlighted = null;
  highlight();
}
function highlight() {
  if (!visible.length) return;
  const top = $('.browse').getBoundingClientRect().bottom + 64;
  const last = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
  const active = last ? visible.at(-1) : visible.findLast(s => s.group.getBoundingClientRect().top < top) || visible[0];
  if (highlighted === active) return;
  highlighted = active;
  for (const item of visible) {
    if (item === active) item.link.setAttribute('aria-current','location');
    else item.link.removeAttribute('aria-current');
  }
  const a = active.link, behavior = reduced.matches ? 'instant' : 'smooth';
  if (small.matches) rail.scrollTo({left:a.offsetLeft - (rail.clientWidth-a.offsetWidth)/2,behavior});
  else if (rail.scrollHeight > rail.clientHeight) rail.scrollTo({top:a.offsetTop - (rail.clientHeight-a.offsetHeight)/2,behavior});
}
function display(scroll = true) {
  stopScroll();
  const text = normalize(query.value);
  const hero = $('.menu-hero');
  hero.dataset.view=current;
  $('.menu-hero p span').textContent=current==='food'?'Доставка и самовывоз':current==='bar'?'Барная карта':'Услуги в зале';
  const symbol = current === 'food' ? deliverySymbol : $('[data-tab="'+current+'"] svg');
  $('.menu-hero p svg').replaceWith(symbol.cloneNode(true));
  const words = text.split(' ');
  let total = 0;
  visible = [];
  for (const item of searchable) {
    let count = 0;
    for (const {row,text:key} of item.rows) {
      row.hidden = !!text && !words.every(word => key.includes(word));
      if (!row.hidden) count++;
    }
    item.group.hidden = !count;
    if (count && (text || item.group.parentElement.dataset.chapter === current)) {
      visible.push(item);
      total += count;
      const link = document.createElement('a');
      link.href = '#' + item.group.id;
      link.textContent = item.heading;
      const number = document.createElement('span');
      number.textContent = count;
      link.append(number);
      item.link = link;
    }
  }
  for (const chapter of chapters) chapter.hidden = text ? !$('section:not([hidden])',chapter) : chapter.dataset.chapter !== current;
  tabs.forEach(t=>t.setAttribute('aria-pressed',String(!text && t.dataset.tab === current)));
  $('#found').textContent = !text ? '' : total ? 'Найдено позиций — '+total : 'Ничего не нашли. Попробуйте другое название.';
  $('#reset-query').hidden = !text || !!total;
  $('.where').hidden = text ? !visible.some(x => x.group.parentElement.dataset.chapter !== 'food') : current === 'food';
  $('.search-box').classList.toggle('filled',!!query.value);
  rail.replaceChildren(...visible.map(v=>v.link));
  rail.hidden = !visible.length;
  highlighted = null;
  if (scroll) {
    const y = $('#catalog').offsetTop - $('.masthead').offsetHeight;
    if (scrollY > y) scrollTo({top:y,behavior:'instant'});
  }
  measurePage();
  highlight();
}
function chooseTab(tab) {
  current = tab;
  const url = new URL(location.href);
  url.hash = '';
  if (tab === 'food') url.searchParams.delete('tab');
  else url.searchParams.set('tab',tab);
  url.searchParams.delete('dish');
  history.replaceState(null,'',url);
  query.value = '';
  $('.tool-row').classList.remove('looking');
  display();
  fade(book);
}
tabs.forEach(tab=>tab.addEventListener('click',()=>chooseTab(tab.dataset.tab)));
$('.find').onclick = () => {
  $('.tool-row').classList.add('looking');
  query.focus({preventScroll:true});
};
query.addEventListener('input',()=>display());
function clearQuery() {
  query.value='';
  $('.tool-row').classList.remove('looking');
  display();
  $('.find').focus({preventScroll:true});
}
query.addEventListener('keydown',e=>{if (e.key==='Escape') {e.preventDefault();clearQuery()}});
$('.clean').onclick = $('#reset-query').onclick = clearQuery;
relocate();
display(false);
small.addEventListener('change',relocate);
addEventListener('scroll', highlight, {passive:true});
addEventListener('resize', highlight);
if (location.hash && visible.some(s => '#'+s.group.id === location.hash)) {
  requestAnimationFrame(()=>goToSection(location.hash));
}

// Only kitchen items are orderable. Names and prices come from the current catalogue.
const dishes = new Map($$('.dish').map(card=>[card.dataset.id,{
  id:card.dataset.id, title:$('h3',card).textContent, price:Number(card.dataset.price),
  portion:$('small',card)?.textContent || '', picture:$('img',card), card, step:$('.stepper',card)
}]));
const storageKey = 'bunker.food.v1';
const basket = new Map();
try {
  for (const [id,n] of JSON.parse(sessionStorage.getItem(storageKey)||'[]')) {
    if (dishes.get(id)?.step && Number.isInteger(n) && n>0 && n<=99) basket.set(id,n);
  }
} catch { /* An in-memory order also works without browser storage. */ }

const cart = $('#cart');
const detail = $('#detail');
const form = $('#order');
const lines = $('#order-lines');
let selected;
function showDialog(panel,from) {
  stopScroll();
  panel.opener = from;
  panel.showModal();
  panel.scrollTop = 0;
}
async function hideDialog(panel) {
  if (!panel.open || panel.classList.contains('leaving')) return;
  panel.classList.add('leaving');
  if (!reduced.matches) await Promise.allSettled(panel.getAnimations().map(a => a.finished));
  panel.close();
  panel.classList.remove('leaving');
  panel.opener?.focus({preventScroll:true});
}
for(const dialog of [cart,detail]) {
  $('.dismiss',dialog).onclick=()=>hideDialog(dialog);
  dialog.addEventListener('cancel',e=>{e.preventDefault();hideDialog(dialog)});
  dialog.addEventListener('click',e=>{if(e.target===dialog)hideDialog(dialog)});
}
function controls(root,item) {
  const n=basket.get(item.id)||0;
  const wasAdded=root.classList.contains('added');
  root.classList.toggle('added',n>0);
  root.dataset.key=item.id;
  if (!root.childElementCount || wasAdded!==!!n) {
    root.innerHTML = n
      ? '<button type="button" data-change="-1">−</button><span></span><button type="button" data-change="1">+</button>'
      : '<button type="button" data-change="1"><span class="add-text">В корзину</span>+</button>';
  }
  const plus=$('[data-change="1"]',root);
  plus.setAttribute('aria-label','Добавить в корзину — '+item.title);
  plus.disabled=n>=99;
  if(n){
    $('span',root).textContent=n;
    $('[data-change="-1"]',root).setAttribute('aria-label','Уменьшить количество — '+item.title);
  }
}
function totals(){
  let count=0, price=0;
  for(const [id,n] of basket) {
    count+=n;
    price+=dishes.get(id).price*n;
  }
  return {count,price};
}
function update() {
  const {count,price}=totals();
  $$('[data-total]').forEach(el=>el.textContent=rub(price));
  $('.basket [data-total]').hidden=!count;
  $('.floating').hidden=!count;
  $('[data-count]').textContent=count;
  $('.basket').setAttribute('aria-label','Корзина, порций — '+count+', сумма — '+rub(price));
  $('#empty').hidden=!!count;
  $('.cart-bottom').hidden=!count;
}
function drawCart() {
  lines.replaceChildren();
  for (const [id,n] of basket){
    const item=dishes.get(id), li=document.createElement('li');
    li.dataset.line=id;
    li.innerHTML='<div><h3></h3><small></small><div class="stepper"></div></div><div class="line-cost"><button type="button" class="delete"></button><b></b></div>';
    li.prepend(item.picture.cloneNode());
    $('h3',li).textContent=item.title;
    $('small',li).textContent=[item.portion,rub(item.price)+' за порцию'].filter(Boolean).join(' · ');
    $('b',li).textContent=rub(item.price*n);
    const remove=$('.delete',li);
    remove.setAttribute('aria-label','Убрать из корзины — '+item.title);
    remove.append($('.dismiss svg').cloneNode(true));
    controls($('.stepper',li),item);
    lines.append(li);
  }
}
function setQuantity(id,n) {
  const item=dishes.get(id);
  if (!item?.step || n>99) return;
  if (n>0) basket.set(id,n);
  else basket.delete(id);
  try {sessionStorage.setItem(storageKey,JSON.stringify([...basket]))} catch {}
  controls(item.step,item);
  if (detail.open) updateDetail();
  if (cart.open) {
    const row=$('[data-line="'+id+'"]',lines);
    if (!n) {
      const next = row.nextElementSibling || row.previousElementSibling;
      row.remove();
      if(next) $('.stepper button',next).focus({preventScroll:true});
      else $('.dismiss',cart).focus({preventScroll:true});
    } else {
      controls($('.stepper',row),item);
      $('b',row).textContent=rub(item.price*n);
    }
  }
  update();
  $('#notice').textContent=item.title+(n?' — '+n+' шт.':' убрано из корзины');
  if (!reduced.matches) {
    const target=cart.open ? $('.cart-bottom strong') : detail.open ? $('#detail [data-cart]') : $('.basket svg');
    target.animate([{scale:1},{scale:1.09},{scale:1}],{duration:250});
  }
}
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-change]');
  if (button) {
    const root=button.closest('.stepper');
    const id=root.dataset.key;
    const focus=document.activeElement===button;
    setQuantity(id,(basket.get(id)||0)+Number(button.dataset.change));
    if(focus && !button.isConnected && root.isConnected) $('[data-change="1"]',root).focus({preventScroll:true});
  }
  const remove=e.target.closest('.delete');
  if (remove) setQuantity(remove.closest('li').dataset.line,0);
});
function updateDetail(){
  const root=$('.stepper',detail);
  root.hidden=!selected.step;
  if(selected.step)controls(root,selected);
  $('[data-cart]',detail).hidden=!basket.has(selected.id);
}
function openDish(item) {
  selected=item;
  $('#dish-title').textContent=item.title;
  $('.full-image',detail).src=item.picture.src;
  $('.ingredients',detail).textContent=$('p',item.card)?.textContent || '';
  $('.rate',detail).replaceChildren(...[...$('.rate',item.card).children].map(c=>c.cloneNode(true)));
  updateDetail();
  showDialog(detail,$('.visual',item.card));
}
for (const item of dishes.values()) {
  if(item.step) controls(item.step,item);
  item.card.addEventListener('click',e=>{if(!e.target.closest('.stepper')) openDish(item)});
}

function checkout(on) {
  $('#cart-title').textContent = on ? 'Оформление' : 'Корзина';
  $('#edit').hidden = $('#send').hidden = form.hidden = !on;
  $('#next').hidden = lines.hidden = on;
  $('.cart-content').scrollTop=0;
  if (cart.open) {
    fade($('.cart-content'));
    $('#cart-title').tabIndex=-1;
    $('#cart-title').focus({preventScroll:true});
  }
}
async function openCart(from) {
  if (detail.open) {
    from=detail.opener;
    await hideDialog(detail);
  }
  drawCart();
  checkout(false);
  showDialog(cart,from);
  $('.cart-content').scrollTop=0;
}
$$('[data-cart]').forEach(button=>button.onclick=()=>openCart(button));
$('#choose').onclick=async()=>{
  await hideDialog(cart);
  chooseTab('food');
  goToSection('food-0');
};
$('#next').onclick=()=>checkout(true);
$('#edit').onclick=()=>checkout(false);
const fields=form.elements;
function mode() {
  const delivery=fields.mode.value==='Доставка';
  $('#pickup').hidden=delivery;
  $('#destination').hidden=fields.address.disabled=!delivery;
  $('#fee').hidden=!delivery;
  const later=fields.schedule.value==='later';
  $('#when').hidden=fields.wanted.disabled=!later;
}
form.addEventListener('change',mode);
form.addEventListener('input',e=>e.target.setCustomValidity(''));
form.addEventListener('submit',e=>{
  e.preventDefault();
  if (!basket.size) return;
  for (const key of ['customer','address','wanted']) {
    const input=fields[key];
    if (!input.disabled && !input.value.trim()){
      input.setCustomValidity('Заполните это поле');
      input.reportValidity();
      return;
    }
  }
  const delivery=fields.mode.value==='Доставка';
  const order=[...basket].map(([id,n],i)=>{
    const item=dishes.get(id);
    return (i+1)+'. '+item.title+' × '+n+' — '+rub(n*item.price);
  });
  const text=[
    'Здравствуйте! Хочу сделать заказ в Bunker.',
    '', ...order, '', 'Сумма блюд — '+rub(totals().price), '',
    'Имя: '+fields.customer.value.trim(),
    delivery?'Доставка по адресу: '+fields.address.value.trim():'Самовывоз с Лазо, 23',
    'Когда: '+(fields.schedule.value==='soon'?'Как можно скорее':fields.wanted.value.trim()),
    ...(fields.comment.value.trim()?['Комментарий: '+fields.comment.value.trim()]:[]),
    '', delivery?'Подтвердите, пожалуйста, время и итоговую сумму с доставкой.':'Подтвердите, пожалуйста, заказ и время готовности.'
  ].join('\n');
  const url=new URL('https://wa.me/79622977979');
  url.searchParams.set('text',text);
  window.open(url.href,'_blank','noopener,noreferrer');
});
mode();
update();
if (!reduced.matches && 'IntersectionObserver' in window) {
  const revealCards=new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('enter');
      revealCards.unobserve(entry.target);
    }
  },{rootMargin:'0px 0px 30px'});
  for (const {card} of dishes.values()) revealCards.observe(card);
}
const initial=dishes.get(params.get('dish'));
if(initial?.step){
  openDish(initial);
  const url=new URL(location.href);
  url.searchParams.delete('dish');
  history.replaceState(null,'',url);
}
