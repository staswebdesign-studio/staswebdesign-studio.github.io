(() => {
  'use strict';

  const one = selector => document.querySelector(selector);
  const sheet = one('#choices');
  const italian = one('[value="it"]');
  const english = one('[value="en"]');
  const draft = one('#draft');
  const send = one('#send');
  const copy = one('#copy');
  const label = copy.querySelector('span');
  const copyText = label.textContent;
  const contact = send.href.split('?')[0];
  const questions = {
    none: draft.textContent.trim(),
    both: 'Евгения, здравствуйте! Как проходят уроки итальянского и английского? Сколько стоит урок по каждому языку?'
  };
  let copyTimer;

  // Keep the direct links usable until the local draft is available.
  for (const link of document.querySelectorAll('[data-language]')) {
    const language = link.dataset.language;
    questions[language] = new URL(link.href).searchParams.get('text');
    link.href = '#vopros';
    link.addEventListener('click', event => {
      if (modified(event)) return;
      (language === 'it' ? italian : english).checked = true;
      updateDraft();
    });
  }

  function modified(event) {
    return event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey ||
      event.altKey || event.button !== 0;
  }

  function updateDraft() {
    const key = italian.checked ? (english.checked ? 'both' : 'it') : (english.checked ? 'en' : 'none');
    const text = questions[key];
    clearTimeout(copyTimer);
    label.textContent = copyText;
    draft.textContent = text;
    send.href = contact + '?text=' + encodeURIComponent(text);
  }

  copy.addEventListener('click', async () => {
    const text = draft.textContent;
    let result;
    try {
      await navigator.clipboard.writeText(text);
      result = 'Текст скопирован';
    } catch {
      // A preview in an iframe may not permit clipboard access.
      if (text !== draft.textContent) return;
      const range = document.createRange();
      range.selectNodeContents(draft);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      result = 'Скопируйте выделенный текст';
    }
    if (text !== draft.textContent) return;
    clearTimeout(copyTimer);
    label.textContent = result;
    copyTimer = setTimeout(() => { label.textContent = copyText; }, 3000);
  });
  sheet.addEventListener('change', updateDraft);
  window.addEventListener('pageshow', updateDraft);
  sheet.hidden = false;
  copy.hidden = false;
  updateDraft();

  const story = one('.story');
  const first = one('#italiano');
  const second = one('#english');
  const bay = one('[data-ares-motion]');
  const replies = story.querySelectorAll('details');

  window.AresMotion?.start(({ gsap, ScrollTrigger, lenis }) => {
    story.classList.add('is-moving');

    // One navigation owner. Keep native fragment links, history and keyboard focus.
    lenis.options.wrapper.removeEventListener('click', lenis.onClick);
    function travel(event) {
      if (modified(event)) return;
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
      target.focus({ preventScroll: true });
      lenis.scrollTo(target, { immediate: event.detail === 0, duration: .78 });
    }
    document.addEventListener('click', travel);

    function sceneBoundary(lesson) {
      const style = getComputedStyle(lesson);
      const offset = parseFloat(style.scrollMarginTop) || 0;
      // In a single column the middle 80% runs while the artwork is sticky.
      // Leave equal space to enter and leave with each heading in full view.
      const edge = style.getPropertyValue('--panel') ? first.offsetHeight / 8 : 0;
      return 'top ' + (offset + (lesson === first ? edge : -edge)) + 'px';
    }
    const timeline = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        id: 'ares-story',
        trigger: first,
        endTrigger: second,
        start: () => sceneBoundary(first),
        end: () => sceneBoundary(second),
        scrub: true,
        invalidateOnRefresh: true
      }
    });
    // Align the view with the lens (28 units below centre) before revealing its rim.
    timeline.to(bay, { scale: .5, duration: 1, ease: 'power1.inOut' }, 0)
      .to(bay, { yPercent: 7, '--corners': '50%', duration: .32, ease: 'power1.inOut' }, .12)
      .to('.rail .key', { yPercent: 4, xPercent: -8, opacity: 0, duration: .2 }, .1)
      .to('.rail .left', { xPercent: 20, yPercent: -5, duration: .35 }, .08)
      .to('.rail .right', { xPercent: -20, yPercent: -5, duration: .35 }, .08)
      .to('.rail .shutter', { opacity: 0, duration: .15 }, .2)
      .to('.rail .arch', { scale: .8, yPercent: 4.66667, duration: .44, ease: 'power1.in' }, 0)
      .to('.rail .arch', { opacity: 0, duration: .14 }, .28)
      .fromTo('.rail .camera', { scale: .92, rotation: -4, opacity: 0 },
        { scale: 1, rotation: 0, opacity: 1, duration: .2, ease: 'power1.out' }, .26);
    gsap.to('.sail', {
      xPercent: -20, ease: 'none',
      scrollTrigger: { trigger: '.cover', start: 'top top', end: 'bottom top', scrub: true }
    });

    const resize = () => {
      lenis.resize();
      ScrollTrigger.refresh();
    };
    for (const details of replies) details.addEventListener('toggle', resize);
    return () => {
      document.removeEventListener('click', travel);
      for (const details of replies) details.removeEventListener('toggle', resize);
      story.classList.remove('is-moving');
    };
  });
})();
