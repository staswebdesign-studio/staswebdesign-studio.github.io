// Один цикл GSAP на страницу. Разметка должна работать и без этого файла.
(() => {
  let stop;
  function start(setup) {
    stop?.();
    const { Lenis, gsap, ScrollTrigger } = window;
    if (!Lenis || !gsap || !ScrollTrigger) return () => {};
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const lenis = new Lenis({ autoRaf: false, anchors: true, syncTouch: false });
      const tick = seconds => lenis.raf(seconds * 1000);
      const refresh = () => { lenis.resize(); ScrollTrigger.refresh(); };
      const visible = () => { if (!document.hidden) refresh(); };
      const restored = e => { if (e.persisted) refresh(); };
      let active = true, cleanup;
      function release() {
        active = false;
        window.removeEventListener('pageshow', restored);
        document.removeEventListener('visibilitychange', visible);
        gsap.ticker.remove(tick);
        lenis.destroy();
        if (typeof cleanup === 'function') cleanup();
      }
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(tick);
      window.addEventListener('pageshow', restored);
      document.addEventListener('visibilitychange', visible);
      document.fonts?.ready.then(() => { if (active) refresh(); });
      try {
        cleanup = setup({ gsap, ScrollTrigger, lenis });
        refresh();
      } catch (error) {
        release();
        throw error;
      }
      return release;
    });
    stop = () => media.revert();
    return stop;
  }
  window.AresMotion = { start };
})();
