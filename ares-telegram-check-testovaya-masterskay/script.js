'use strict';

const burger = document.querySelector('#burger');
const mobileMenu = document.querySelector('#mm');
const main = document.querySelector('main');
const footer = document.querySelector('footer');

function lock(on) {
  document.body.style.overflow = on ? 'hidden' : '';
}

function menu(open, restoreFocus = true) {
  document.body.classList.toggle('mopen', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  mobileMenu.inert = !open;
  main.inert = open;
  footer.inert = open;
  lock(open);
  if (open) {
    window.scrollTo({top: 0, behavior: 'instant'});
    mobileMenu.querySelector('a').focus({preventScroll: true});
  }
  else if (restoreFocus) burger.focus({preventScroll: true});
}

burger.addEventListener('click', () => menu(!document.body.classList.contains('mopen')));
window.addEventListener('resize', () => {
  if (innerWidth > 780 && document.body.classList.contains('mopen')) menu(false, false);
});
mobileMenu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  menu(false, false);
  const target = link.hash && document.getElementById(link.hash.slice(1));
  if (target) {
    target.tabIndex = -1;
    target.focus({preventScroll: true});
  }
}));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.body.classList.contains('mopen')) menu(false);
});

const heroImage = document.querySelector('#hero-photo');
const slides = [
  ['wheel', 'На гончарном круге', 'Руки гончара вытягивают стенки сосуда'],
  ['dry', 'Перед обжигом', 'Глиняные изделия сохнут на доске'],
  ['glaze', 'Нанесение глазури', 'Кисть покрывает керамику светлой глазурью'],
  ['kiln', 'После обжига', 'Готовая керамика в остывшей печи']
];
let slideIndex = 0;
document.querySelectorAll('[data-slide]').forEach(button => button.addEventListener('click', () => {
  slideIndex = (slideIndex + Number(button.dataset.slide) + slides.length) % slides.length;
  const [image, caption, alt] = slides[slideIndex];
  heroImage.src = 'img/' + image + '.webp';
  heroImage.alt = alt;
  document.querySelector('#slide-name').textContent = caption;
  document.querySelector('.slide-count b').textContent = String(slideIndex + 1).padStart(2, '0');
}));
const filters = [...document.querySelectorAll('[data-filter]')];
filters.forEach(button => button.addEventListener('click', () => {
  filters.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
  let count = 0;
  document.querySelectorAll('.card').forEach(card => {
    card.hidden = button.dataset.filter !== 'Все формы' && card.dataset.category !== button.dataset.filter;
    if (!card.hidden) count++;
  });
  document.querySelector('#filter-status').textContent = 'Показано форм: ' + count;
}));
document.querySelectorAll('.step').forEach(step => step.addEventListener('toggle', () => {
  if (!step.open) return;
  const image = document.querySelector('#stage-photo');
  image.src = 'img/' + step.dataset.pic + '.webp';
  image.alt = step.dataset.alt;
}));

const composer = document.querySelector('#composer');
if (composer) {
  const canvas = document.querySelector('#drawing');
  const status = document.querySelector('#save-state');
  const names = {cup: 'Чашка', bowl: 'Пиала', vase: 'Ваза'};
  const outlines = {
    cup: 'M143 177 Q144 155 299 152 Q437 150 440 168 L429 324 Q427 367 302 370 Q171 370 162 336 Z',
    bowl: 'M92 195 Q115 299 245 337 L248 350 Q305 372 371 348 L376 334 Q470 306 533 193 Q346 230 92 195 Z',
    vase: 'M266 98 Q292 89 351 98 C343 146 344 158 370 180 C436 216 461 258 439 315 C426 347 377 374 343 382 Q294 392 255 378 C200 357 160 323 162 273 C165 219 215 192 249 169 C267 153 272 141 266 98 Z'
  };
  let returnTarget;

  function selected(name) {
    return composer.querySelector('input[name="' + name + '"]:checked');
  }

  function draw() {
    const ctx = canvas.getContext('2d');
    const shape = selected('shape').value;
    const color = selected('color').value;
    const ridged = selected('texture').value === 'Рельефная';
    const body = new Path2D(outlines[shape]);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.fillStyle = '#5841261b';
    ctx.beginPath();
    ctx.ellipse(315, shape === 'bowl' ? 361 : 384, 152, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#6e5944';
    ctx.fillStyle = color;
    if (shape === 'cup') {
      const handle = new Path2D('M420 194 C536 140 570 304 425 313 L428 286 C527 284 513 187 431 222 Z');
      ctx.fill(handle);
      ctx.stroke(handle);
    }
    ctx.fillStyle = color;
    ctx.fill(body);
    ctx.stroke(body);
    ctx.save();
    ctx.clip(body);
    const shade = ctx.createLinearGradient(130, 0, 480, 0);
    shade.addColorStop(0, '#33200f35');
    shade.addColorStop(.35, '#ffffff22');
    shade.addColorStop(1, '#28140040');
    ctx.fillStyle = shade;
    ctx.fillRect(70, 80, 480, 330);
    for (let i = 1; i <= 1800; i++) {
      const x = (i * 113.7 + Math.sin(i) * 43) % 500 + 75;
      const y = (i * 139.2 + Math.cos(i) * 41) % 320 + 80;
      ctx.fillStyle = i % 3 ? '#58381f30' : '#ffeed844';
      ctx.fillRect(x, y, i % 5 === 0 ? 1.8 : 1, 1.5);
    }
    if (ridged) {
      ctx.lineWidth = 3;
      for (let y = 108; y < 389; y += 13) {
        ctx.strokeStyle = '#5e452a4d';
        ctx.beginPath();
        ctx.moveTo(76, y);
        ctx.quadraticCurveTo(300, y + 36, 545, y - 3);
        ctx.stroke();
      }
    }
    ctx.restore();
    const rim = {cup:[292,169,148,18,-.025],bowl:[312,195,220,23,-.005],vase:[309,98,43,6,0]}[shape];
    ctx.beginPath();
    ctx.ellipse(...rim, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.fillStyle = '#4729124a';
    ctx.fill();
    ctx.lineWidth=4;
    ctx.strokeStyle=color;
    ctx.stroke();
    ctx.restore();
    document.querySelector('#preview-label').textContent = names[shape];
    canvas.setAttribute('aria-label', [names[shape], selected('color').dataset.title, selected('texture').value].join(', '));
  }

  function openComposer(button) {
    const wasMenu = document.body.classList.contains('mopen');
    if (wasMenu) menu(false, false);
    returnTarget = wasMenu ? burger : button;
    if (button.dataset.shape) composer.querySelector('input[value="' + button.dataset.shape + '"]').checked = true;
    draw();
    status.textContent = 'Карточка сохранится на вашем устройстве.';
    composer.showModal();
    lock(true);
  }
  document.querySelectorAll('[data-composer],[data-shape]').forEach(button => button.addEventListener('click', () => openComposer(button)));
  composer.querySelector('[data-close]').addEventListener('click', () => composer.close());
  composer.addEventListener('click', event => {
    if (event.target !== composer) return;
    const box = composer.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) composer.close();
  });
  composer.addEventListener('close', () => {
    lock(false);
    returnTarget?.focus({preventScroll:true});
  });
  composer.addEventListener('change', () => {
    draw();
    status.textContent = 'Карточка сохранится на вашем устройстве.';
  });

  document.querySelector('#download').addEventListener('click', () => {
    const shapeName = names[selected('shape').value];
    const card = document.createElement('canvas');
    card.width = 900;
    card.height = 940;
    const ctx = card.getContext('2d');
    ctx.fillStyle = '#f9f6ef';
    ctx.fillRect(0, 0, 900, 940);
    ctx.fillStyle = '#984e32';
    ctx.font = '24px "Studio Sans", sans-serif';
    ctx.fillText('Глина  /  Мастерская керамики  /  Владивосток', 54, 70);
    ctx.fillStyle = '#342c25';
    ctx.font = '68px "Studio Serif", serif';
    ctx.fillText('Моя идея. ' + shapeName, 54, 175);
    ctx.fillStyle = '#f2ede3';
    ctx.fillRect(54, 220, 792, 514);
    ctx.drawImage(canvas, 120, 220, 658, 514);
    ctx.font = '30px "Studio Sans", sans-serif';
    ctx.fillStyle = '#342c25';
    ctx.fillText('Оттенок: ' + selected('color').dataset.title, 54, 817);
    ctx.fillText('Поверхность: ' + selected('texture').value.toLowerCase(), 54, 872);
    card.toBlob(blob => {
      if (!blob) { status.textContent = 'Не удалось сохранить изображение. Попробуйте ещё раз.'; return; }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Идея керамики - ' + shapeName + '.png';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      status.textContent = 'Карточка готова. Проверьте загрузки браузера.';
    }, 'image/png');
  });
}
