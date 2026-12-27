// Холст лежит поверх постера. Модуль и WebGL нужны только видимой сцене.
(() => {
  const url = new URL('./three/three.module.min.js', document.currentScript.src);
  window.AresMotion.scene = function (canvas, build) {
    let active = true, visible = false, loading = false, progress = 0, task = 0;
    let renderer, camera, scene, model;
    function draw() {
      task = 0;
      if (!visible || !active || document.hidden || !renderer) return;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      if (camera.aspect !== w / h || canvas.width !== Math.floor(w * renderer.getPixelRatio())
          || canvas.height !== Math.floor(h * renderer.getPixelRatio())) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
      model.update(progress);
      renderer.render(scene, camera);
      canvas.dataset.aresFrame = String(progress);
      canvas.style.visibility = 'visible';
    }
    function schedule() {
      if (!active || !visible || document.hidden || task) return;
      if (renderer) task = requestAnimationFrame(draw);
      else if (!loading) init();
    }
    async function init() {
      loading = true;
      try {
        const THREE = await import(url.href);
        if (!active) return;
        const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
        if (!context || context.isContextLost()) return dispose();
        renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        camera = new THREE.PerspectiveCamera(40, 1, 0.05, 100);
        camera.position.z = 5;
        scene = new THREE.Scene();
        model = build({ THREE, scene, camera });
        schedule();
      } catch (error) {
        dispose();
        console.warn('Оставлен статичный кадр', error);
      }
    }
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    const resize = new ResizeObserver(schedule);
    function dispose() {
      if (!active) return;
      active = false;
      cancelAnimationFrame(task);
      view.disconnect();
      resize.disconnect();
      document.removeEventListener('visibilitychange', schedule);
      canvas.removeEventListener('webglcontextlost', dispose);
      canvas.style.visibility = 'hidden';
      model?.dispose?.();
      renderer?.dispose();
    }
    canvas.style.visibility = 'hidden';
    canvas.addEventListener('webglcontextlost', dispose);
    document.addEventListener('visibilitychange', schedule);
    view.observe(canvas);
    resize.observe(canvas);
    return { seek(value) { progress = value; schedule(); }, dispose };
  };
})();
