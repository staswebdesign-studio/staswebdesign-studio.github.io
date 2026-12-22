'use strict';
(() => {
  const selector = document.querySelector('.wx-selector');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (selector) {
    const list = selector.querySelector('.wx-options');
    const tabs = Array.from(list.querySelectorAll('a'));
    const panels = tabs.map(tab => document.querySelector(tab.hash));

    function select(index, focus = false) {
      tabs.forEach((tab, i) => {
        tab.setAttribute('aria-selected', String(i === index));
        tab.tabIndex = i === index ? 0 : -1;
        panels[i].hidden = i !== index;
      });
      if (focus) tabs[index].focus({preventScroll:true});
    }

    list.setAttribute('role','tablist');
    for (const [index, tab] of tabs.entries()) {
      tab.setAttribute('role','tab');
      tab.setAttribute('aria-controls', panels[index].id);
      panels[index].setAttribute('role','tabpanel');
      panels[index].setAttribute('aria-labelledby', tab.id);
      tab.addEventListener('click', event => {
        event.preventDefault();
        if (tab.getAttribute('aria-selected') === 'true') return;
        select(index);
        if (!reduced.matches && panels[index].animate) {
          panels[index].animate([{opacity:.55},{opacity:1}], {duration:230,easing:'ease-out'});
        }
      });
      tab.addEventListener('keydown', event => {
        switch (event.key) {
          case 'ArrowDown': case 'ArrowRight':
            select((index + 1) % tabs.length, true); break;
          case 'ArrowUp': case 'ArrowLeft':
            select((index + tabs.length - 1) % tabs.length, true); break;
          case 'Home': select(0,true); break;
          case 'End': select(tabs.length - 1,true); break;
          case ' ': tab.click(); break;
          default: return;
        }
        event.preventDefault();
      });
    }
    const selected = panels.findIndex(panel => '#' + panel.id === location.hash);
    select(selected < 0 ? 0 : selected);
  }

  document.querySelectorAll('[data-wx-rate]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const field = document.querySelector('.rates input[name="' + link.dataset.wxRate + '"]');
      if (!field) return;
      window.wheelUI.addRate(field);
    });
  });

  // Keep the native summary accessible while animating both ends of a toggle.
  document.querySelectorAll('.wx-questions details').forEach(item => {
    const summary = item.querySelector('summary');
    const answer = item.querySelector('.wx-answer');
    let transition = null;
    let opening = false;
    summary.addEventListener('click', event => {
      if (reduced.matches || !item.animate) return;
      event.preventDefault();
      const start = item.getBoundingClientRect().height;
      opening = transition ? !opening : !item.open;
      if (transition) transition.cancel();
      item.open = true;
      item.style.overflow = 'hidden';
      const border = item.offsetHeight - item.clientHeight;
      const end = summary.getBoundingClientRect().height + border +
        (opening ? answer.getBoundingClientRect().height : 0);
      transition = item.animate(
        [{height:start+'px'},{height:end+'px'}],
        {duration:240,easing:'cubic-bezier(.22,.75,.22,1)'}
      );
      transition.onfinish = () => {
        item.open = opening;
        item.style.removeProperty('overflow');
        transition = null;
      };
    });
  });

  if ('IntersectionObserver' in window) {
    const art = document.querySelector('.wx-wheel-art');
    if (art) {
      const observer = new IntersectionObserver(entries => {
        art.classList.toggle('wx-in-view', entries[0].isIntersecting);
      });
      observer.observe(art);
    }
  }
})();
