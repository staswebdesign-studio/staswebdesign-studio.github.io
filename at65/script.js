(function(){
"use strict";
var WA = "79241999924";
var WA2 = "79140876950";
function wa(text, num){ return "https://wa.me/" + (num || WA) + "?text=" + encodeURIComponent(text); }
function rub(n){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f") + "\u00a0₽"; }
function $(s, r){ return (r || document).querySelector(s); }
function $$(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]; }); }

/* ---------- прайс ---------- */
var CATS = [
  {id:"service", name:"Обслуживание коробки"},
  {id:"repair", name:"Ремонт коробки"},
  {id:"engine", name:"Двигатель"},
  {id:"chassis", name:"Ходовая и тормоза"}
];
var PRICES = [
  {c:"service", n:"Диагностика АКПП, вариатора или DSG", d:"сканер, ошибки, проверка масла, поездка с вами", p:1500},
  {c:"service", n:"Частичная замена масла в АКПП", d:"слив из поддона и долив", p:2000},
  {c:"service", n:"Полная замена масла в АКПП", d:"с промывкой и заменой фильтра", p:5000},
  {c:"service", n:"Замена жидкости и фильтра вариатора", d:"с проверкой уровня на прогретой коробке", p:4500},
  {c:"service", n:"Полная замена жидкости вариатора", d:"с фильтром и чисткой поддона", p:7000},
  {c:"service", n:"Замена масла в DSG", d:"мокрое сцепление", p:4000},
  {c:"service", n:"Замена масла в раздатке", d:"", p:1500},
  {c:"service", n:"Замена масла в редукторе", d:"передний или задний мост", p:1200},
  {c:"service", n:"Сброс и адаптация АКПП", d:"после ремонта или замены масла", p:1500},
  {c:"repair", n:"Замена соленоида", d:"без снятия коробки, если позволяет конструкция", p:6000},
  {c:"repair", n:"Ремонт гидроблока", d:"переборка, чистка каналов, замена плит и клапанов", p:12000},
  {c:"repair", n:"Замена датчиков давления DSG", d:"", p:12000},
  {c:"repair", n:"Регулировка тросика селектора", d:"при пинках на N, D и R", p:1000},
  {c:"repair", n:"Снятие и установка коробки", d:"передний привод, без учёта ремонта", p:12000},
  {c:"repair", n:"Замена подшипников вариатора", d:"со снятием и переборкой", p:30000},
  {c:"repair", n:"Замена маховика", d:"со снятием коробки", p:10000},
  {c:"repair", n:"Капитальный ремонт АКПП", d:"разборка, дефектовка, фрикционы, сальники, прокладки", p:45000},
  {c:"repair", n:"Капитальный ремонт вариатора", d:"разборка, дефектовка, подшипники, ремень по состоянию", p:50000},
  {c:"engine", n:"Замена масла в двигателе", d:"с фильтром", p:800},
  {c:"engine", n:"Компьютерная диагностика двигателя", d:"", p:1000},
  {c:"engine", n:"Замена прокладки клапанной крышки", d:"", p:2500},
  {c:"engine", n:"Замена ремня или цепи ГРМ", d:"с роликами", p:8000},
  {c:"engine", n:"Замена двигателя на контрактный", d:"снятие, установка, перенос навесного", p:25000},
  {c:"chassis", n:"Диагностика ходовой", d:"", p:500},
  {c:"chassis", n:"Замена тормозных колодок", d:"одна ось, с чисткой и смазкой направляющих", p:1200},
  {c:"chassis", n:"Обслуживание суппортов", d:"одна ось", p:2000},
  {c:"chassis", n:"Замена тормозных трубок", d:"", p:2000},
  {c:"chassis", n:"Замена амортизаторов", d:"пара, одна ось", p:3000},
  {c:"chassis", n:"Замена ступичного подшипника", d:"одна сторона", p:2500},
  {c:"chassis", n:"Замена шаровой опоры", d:"одна сторона", p:1500}
];
PRICES.forEach(function(x, i){ x.id = i; });
var picked = {};
var curCat = "service";
var tabs = $("[data-tabs]"), plist = $("[data-plist]"), search = $("[data-search]");

CATS.forEach(function(c){
  var b = document.createElement("button");
  b.className = "tab"; b.type = "button"; b.setAttribute("role","tab");
  b.textContent = c.name; b.dataset.cat = c.id;
  b.setAttribute("aria-selected", c.id === curCat ? "true" : "false");
  b.addEventListener("click", function(){ curCat = c.id; search.value = ""; $$(".tab", tabs).forEach(function(t){ t.setAttribute("aria-selected", t === b ? "true" : "false"); }); renderList(); });
  tabs.appendChild(b);
});
function renderList(){
  var q = search.value.trim().toLowerCase();
  var stems = q.replace(/ё/g, "е").split(/[\s,.]+/).filter(Boolean).map(function(w){ return w.length > 4 ? w.slice(0, Math.max(3, w.length - 2)) : w; });
  var rows = PRICES.filter(function(x){ if (!q) return x.c === curCat; var hay = (x.n + " " + x.d).toLowerCase().replace(/ё/g, "е"); return stems.every(function(st){ return hay.indexOf(st) > -1; }); });
  if (!rows.length){ plist.innerHTML = '<li class="plist__empty">Такой работы в списке нет. Напишите мастеру, подскажем цену.</li>'; return; }
  plist.innerHTML = rows.map(function(x){
    return '<li class="prow"><div class="prow__name"><b>' + esc(x.n) + '</b>' + (x.d ? '<small>' + esc(x.d) + '</small>' : '') + '</div>' +
      '<div class="prow__p">от\u00a0' + rub(x.p) + '</div>' +
      '<button class="add" type="button" data-id="' + x.id + '" aria-pressed="' + (picked[x.id] ? "true" : "false") + '" aria-label="Добавить в список: ' + esc(x.n) + '"><svg><use href="#i-plus"/></svg></button></li>';
  }).join("");
}
plist.addEventListener("click", function(e){
  var b = e.target.closest(".add"); if (!b) return;
  var id = +b.dataset.id;
  if (picked[id]) delete picked[id]; else picked[id] = true;
  b.setAttribute("aria-pressed", picked[id] ? "true" : "false");
  renderCart();
});
search.addEventListener("input", renderList);
function renderCart(){
  var items = PRICES.filter(function(x){ return picked[x.id]; });
  var sum = items.reduce(function(s, x){ return s + x.p; }, 0);
  $("[data-cart-list]").innerHTML = items.map(function(x){ return '<li><span>' + esc(x.n) + '</span><span>от\u00a0' + rub(x.p) + '</span></li>'; }).join("");
  $("[data-cart-sum]").textContent = rub(sum);
  $("[data-cart-hint]").textContent = items.length ? "Итог ориентировочный, точную цену назовём после осмотра." : "Добавьте работы плюсом, и здесь появится сумма.";
  var engineOnly = items.length && items.every(function(x){ return x.c === "engine" || x.c === "chassis"; });
  var text = items.length
    ? "Здравствуйте! Хочу записаться. Интересуют работы:\n" + items.map(function(x){ return "• " + x.n + " (от " + rub(x.p) + ")"; }).join("\n") + "\nИтого по сайту от " + rub(sum) + ".\nМашина: "
    : "Здравствуйте! Хочу записаться на ремонт. Машина: ";
  $("[data-cart-send]").href = wa(text, engineOnly ? WA2 : WA);
  var bar = $("[data-cartbar]");
  bar.classList.toggle("show", items.length > 0);
  $("[data-cartbar-n]").textContent = items.length + " " + plural(items.length, "работа", "работы", "работ") + ", от\u00a0" + rub(sum);
  $("[data-cartbar-send]").href = $("[data-cart-send]").href;
  document.documentElement.classList.toggle("has-cart", items.length > 0);
}
function plural(n, a, b, c){ var m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; }
renderList(); renderCart();

/* ---------- симптомы ---------- */
var SYMS = [
  {id:"jerk", icon:"s-jerk", t:"Пинается при переключении", s:"толчки при разгоне, на N, D или R",
   causes:["старое или недоливное масло","износ фрикционов","соленоид или клапан в гидроблоке","сбились адаптации","натяжение тросика селектора"],
   check:["ошибки сканером","уровень и запах масла","поездка с вами, на каких передачах пинок"],
   from:1500, rep:"от 2 000 ₽", repNote:"от замены масла до ремонта гидроблока",
   kase:{t:"Toyota Surf 185", x:"Дёргало на N, D и R. Ослабили тросик, всё прошло, денег не взяли."}},
  {id:"check", icon:"s-check", t:"Горит чек, аварийный режим", s:"AT OIL TEMP, мигает O/D, не выше третьей",
   causes:["неисправный соленоид","датчик температуры или давления","перегрев масла","проводка и разъёмы"],
   check:["коды ошибок и живые данные","температуру и состояние масла","сопротивление соленоидов"],
   from:1500, rep:"от 6 000 ₽", repNote:"замена соленоида или датчика",
   kase:{t:"Subaru, вариатор", x:"Загорелся AT OIL TEMP. Причина в соленоиде: утром оставил, в обед забрал."}},
  {id:"noise", icon:"s-noise", t:"Гул или вой на скорости", s:"растёт вместе со скоростью",
   causes:["подшипники вариатора","износ ремня или цепи вариатора","подшипник ступицы, если гул не от коробки"],
   check:["откуда шум: коробка, ступица или мост","стружку в масле и на магнитах","поездку на разных скоростях"],
   from:1500, rep:"от 30 000 ₽", repNote:"замена подшипников вариатора",
   kase:{t:"Toyota Noah, вариатор", x:"Шумели подшипники. Заменили, сделали полную диагностику, поменяли жидкость и фильтр."}},
  {id:"slip", icon:"s-slip", t:"Буксует, обороты растут", s:"машина едет вяло или не едет",
   causes:["износ фрикционов","низкое давление масла","проскальзывание ремня вариатора","засорённый фильтр"],
   check:["давление в магистрали","уровень и цвет масла","ошибки и пробуксовку на ходу"],
   from:1500, rep:"от 45 000 ₽", repNote:"переборка или капитальный ремонт",
   kase:{t:"Toyota 1NZ-FE, вариатор", x:"Машина не ехала. Сняли, перебрали, восстановили за 1 день."}},
  {id:"dsg", icon:"s-dsg", t:"DSG дёргает на старте", s:"рывки, вибрация, ошибки мехатроника",
   causes:["датчики давления","мехатроник","износ сцепления","нужна адаптация"],
   check:["ошибки мехатроника","давление и адаптации","поведение на старте и в пробке"],
   from:1500, rep:"от 12 000 ₽", repNote:"замена датчиков давления",
   kase:{t:"Коробка DSG", x:"Единственные в Южном, кто взялся поменять датчики давления. Через неделю проверили."}},
  {id:"stop", icon:"s-stop", t:"Стук или не едет совсем", s:"удары, хруст, машину пришлось тащить",
   causes:["маховик или муфта","механика внутри коробки","гидротрансформатор","масляный насос"],
   check:["без подъёмника: что и где стучит","механику и муфту","масло на стружку"],
   from:1500, rep:"от 10 000 ₽", repNote:"от замены маховика до переборки",
   kase:{t:"Infiniti", x:"2,5 месяца по мастерским. Нашли лопнувший маховик, на следующий день машина была готова."}},
  {id:"oil", icon:"s-oil", t:"Пора менять масло", s:"плановое обслуживание без жалоб",
   causes:["прошло 40 000 или 60 000 км","куплена машина с неизвестной историей","перед долгой дорогой"],
   check:["уровень и состояние масла","магниты и фильтр","ошибки, чтобы не пропустить начало проблемы"],
   from:0, rep:"от 2 000 ₽", repNote:"частичная замена, полная от 5 000 ₽",
   kase:{t:"Nissan Murano, вариатор", x:"Поменяли масло быстро. Расходники клиент купил сам, старое масло с фильтрами показали."}}
];
var symBox = $("[data-syms]"), panel = $("[data-panel]");
var curSym = SYMS[0];
SYMS.forEach(function(s){
  var b = document.createElement("button");
  b.type = "button"; b.className = "sym"; b.setAttribute("aria-pressed", s === curSym ? "true" : "false");
  b.innerHTML = '<span class="sym__lamp"><svg><use href="#' + s.icon + '"/></svg></span><span><b>' + s.t + '</b><small>' + s.s + '</small></span>';
  b.addEventListener("click", function(){
    curSym = s;
    $$(".sym", symBox).forEach(function(x){ x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    renderPanel(true);
    if (window.innerWidth < 960) panel.scrollIntoView({behavior:"smooth", block:"start"});
  });
  symBox.appendChild(b);
});
var form = {car:"", box:"АКПП"};
function renderPanel(anim){
  var s = curSym;
  panel.innerHTML =
    '<div class="' + (anim ? "fade" : "") + '">' +
    '<div class="panel__title">' + s.t + '</div><p class="panel__sub">' + s.s.charAt(0).toUpperCase() + s.s.slice(1) + '. Вот с чего начнём.</p>' +
    '<div class="panel__cols"><div><h4>Частые причины</h4><ul>' + s.causes.map(function(c){ return "<li>" + c + "</li>"; }).join("") + '</ul></div>' +
    '<div><h4>Что проверим</h4><ul>' + s.check.map(function(c){ return "<li>" + c + "</li>"; }).join("") + '</ul></div></div>' +
    '<div class="panel__money"><div><span>Диагностика</span><b>' + (s.from ? "от\u00a0" + rub(s.from) : "входит") + '</b></div><div><span>' + s.repNote + '</span><b>' + s.rep + '</b></div></div>' +
    '<div class="panel__case"><b>Похожий случай: ' + s.kase.t + '</b>' + s.kase.x + '<svg class="rating" role="img" aria-label="5 из 5 звёзд"><use href="#five-stars"/></svg></div>' +
    '<div class="panel__form"><label class="field">Марка и модель<input type="text" data-car placeholder="Например, Toyota Noah" value="' + esc(form.car) + '"></label>' +
    '<label class="field">Коробка<select data-box>' + ["АКПП","Вариатор","DSG или робот","Не знаю"].map(function(o){ return "<option" + (o === form.box ? " selected" : "") + ">" + o + "</option>"; }).join("") + '</select></label></div>' +
    '<a class="btn btn--accent" target="_blank" rel="noopener" data-sym-send data-cta href="#"><svg><use href="#i-wa"/></svg>Записаться с этим симптомом</a>' +
    '<p class="agree">Нажимая кнопку, вы соглашаетесь с <a href="politika.html">политикой обработки персональных данных</a>.</p></div>';
  var car = $("[data-car]", panel), box = $("[data-box]", panel), send = $("[data-sym-send]", panel);
  function upd(){
    form.car = car.value.trim(); form.box = box.value;
    send.href = wa("Здравствуйте! Хочу записаться на диагностику.\nСимптом: " + s.t + " (" + s.s + ").\nМашина: " + (form.car || "") + "\nКоробка: " + form.box);
  }
  car.addEventListener("input", upd); box.addEventListener("change", upd); upd();
}
renderPanel(false);

/* ссылки WhatsApp с готовым текстом */
$$("[data-wa]").forEach(function(a){ a.href = wa(a.dataset.wa); });

/* ---------- шапка, меню ---------- */
var hdr = $(".hdr"), fab = $(".fab"), burger = $(".burger"), mm = $(".mmenu");
function onScroll(){
  var y = window.scrollY;
  hdr.classList.toggle("is-scrolled", y > 10);
  fab.classList.toggle("show", y > window.innerHeight * .7);
}
window.addEventListener("scroll", onScroll, {passive:true}); onScroll();
function setMenu(open){
  document.documentElement.classList.toggle("menu-open", open);
  burger.setAttribute("aria-expanded", open ? "true" : "false");
  mm.setAttribute("aria-hidden", open ? "false" : "true");
  if (lenis) open ? lenis.stop() : lenis.start();
  document.body.style.overflow = open ? "hidden" : "";
}
burger.addEventListener("click", function(){ setMenu(!document.documentElement.classList.contains("menu-open")); });
$$("a", mm).forEach(function(a){ a.addEventListener("click", function(){ setMenu(false); }); });
document.addEventListener("keydown", function(e){ if (e.key === "Escape") setMenu(false); });

/* ---------- плавная прокрутка ---------- */
var lenis = null;
var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (window.Lenis && !reduce){
  lenis = new Lenis({lerp:.1, smoothWheel:true});
  (function raf(t){ lenis.raf(t); requestAnimationFrame(raf); })(0);
}
$$('a[href^="#"]').forEach(function(a){
  a.addEventListener("click", function(e){
    var id = a.getAttribute("href"); if (id.length < 2) return;
    var el = document.querySelector(id); if (!el) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(el, {offset:-80, duration:1.2}); else el.scrollIntoView({behavior:"smooth"});
  });
});

/* ---------- аккордеон ---------- */
$$(".acc__q").forEach(function(q){
  q.addEventListener("click", function(){
    var it = q.parentNode, open = !it.classList.contains("open");
    it.classList.toggle("open", open); q.setAttribute("aria-expanded", open ? "true" : "false");
  });
});

/* ---------- наряды: стрелки ---------- */
var cases = $("[data-cases]");
function step(dir){ var c = cases.querySelector(".order"); cases.scrollBy({left:dir * (c.offsetWidth + 20), behavior:"smooth"}); }
$("[data-prev]").addEventListener("click", function(){ step(-1); });
$("[data-next]").addEventListener("click", function(){ step(1); });

/* ---------- открыто сейчас (время Сахалина, UTC+11) ---------- */
(function(){
  var now = new Date(Date.now() + (new Date().getTimezoneOffset() + 660) * 60000);
  var d = now.getDay(), m = now.getHours() * 60 + now.getMinutes();
  var close = d === 0 ? 0 : d === 6 ? 15 * 60 : 18 * 60;
  var open = d !== 0 && m >= 600 && m < close;
  var dot = $("[data-open-dot]"), txt = $("[data-open-text]");
  if (dot){ dot.classList.toggle("on", open); txt.textContent = open ? "открыто до " + (d === 6 ? "15:00" : "18:00") : "откроемся в 10:00"; }
  $$('[data-hours] [data-d="' + d + '"]').forEach(function(x){ x.classList.add("today"); });
})();

/* ---------- появление ---------- */
if ("IntersectionObserver" in window && !reduce){
  var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting){ e.target.classList.add("vis"); io.unobserve(e.target); } }); }, {rootMargin:"0px 0px -8% 0px"});
  $$(".rv-in").forEach(function(el){ io.observe(el); });
} else { $$(".rv-in").forEach(function(el){ el.classList.add("vis"); }); }

/* ---------- курсор ---------- */
if (window.matchMedia("(hover:hover) and (pointer:fine)").matches){
  var cur = $(".cur"), x, y, cx, cy, frame;
  function follow(){
    cx += (x - cx) * .22;
    cy += (y - cy) * .22;
    var moving = Math.abs(x - cx) + Math.abs(y - cy) > .1;
    if (!moving){ cx = x; cy = y; }
    cur.style.transform = "translate(" + cx + "px," + cy + "px)";
    frame = moving ? requestAnimationFrame(follow) : null;
  }
  function hideCursor(){
    cur.classList.remove("on");
    cancelAnimationFrame(frame);
    frame = null;
  }
  document.addEventListener("mousemove", function(e){
    x = e.clientX;
    y = e.clientY;
    if (!cur.classList.contains("on") || reduce){
      cx = x;
      cy = y;
    }
    if (!frame) follow();
    cur.classList.add("on");
  }, {passive:true});
  document.documentElement.addEventListener("mouseleave", hideCursor);
  window.addEventListener("blur", hideCursor);
  document.addEventListener("visibilitychange", hideCursor);
  document.addEventListener("mouseover", function(e){
    var t = e.target;
    cur.classList.toggle("cta", !!t.closest("[data-cta]"));
    cur.classList.toggle("link", !t.closest("[data-cta]") && !!t.closest("a,button,input,select,label"));
    cur.classList.toggle("img", !t.closest("a,button") && !!t.closest("[data-img]"));
  });
}

/* ---------- карта ---------- */
if (window.L && document.getElementById("map")){
  var pos = [46.922022, 142.726635];
  var map = L.map("map", {scrollWheelZoom:false, zoomControl:true, attributionControl:true}).setView([pos[0] - .0009, pos[1]], 16);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {maxZoom:19, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(map);
  L.marker(pos, {icon:L.divIcon({className:"pin", html:"<span></span>", iconSize:[56,56], iconAnchor:[28,28]})}).addTo(map);
  map.attributionControl.setPrefix(false);
}
})();
