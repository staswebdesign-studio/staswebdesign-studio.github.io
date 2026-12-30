const figure = document.querySelector('.technical');
if (figure) {
  async function loadDrawing() {
    try {
      const [THREE, {buildCar}] = await Promise.all([
        import('./three/three.module.min.js'), import('./car-model.js')
      ]);
      mountDrawing(THREE, buildCar);
    } catch {
      // The still rendering and checklist also work without WebGL.
    }
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        loadDrawing();
      }
    }, {rootMargin:'380px'});
    observer.observe(figure);
  } else loadDrawing();
}

function mountDrawing(THREE, buildCar) {
  const stage = figure.querySelector('.model-stage');
  const controls = figure.querySelector('.model-toolbar');
  const poster = figure.querySelector('.model-poster');
  const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true, powerPreference:'low-power'});
  renderer.setClearColor(0,0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,2));
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','Объёмный чертёж автомобиля. Стрелки поворачивают модель, плюс и минус меняют масштаб. Клавиша Home возвращает исходный ракурс.');
  stage.append(canvas);
  const scene = new THREE.Scene();
  scene.add(buildCar());
  scene.add(new THREE.HemisphereLight(0xebf6ff,0x8293a0,1.77));
  const key = new THREE.DirectionalLight(0xdce9f0,2.1);
  key.position.set(-4,7,3);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xa6c0d0,1.7);
  rim.position.set(3,3,-4);
  scene.add(rim);

  const camera = new THREE.OrthographicCamera(-3,3,2,-2,.1,80);
  const initial = {angle:-.74, height:.31, zoom:1};
  const state = {...initial};
  const limits = {near:1.55, far:.75};
  const clamped = THREE.MathUtils.clamp;
  let frame = 0;
  let lost = false;
  let transition = null;
  let previousWidth = 0, previousHeight = 0;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function draw(now = performance.now()) {
    frame = 0;
    if (lost || !stage.clientWidth || !stage.clientHeight) return;
    const w=stage.clientWidth,h=stage.clientHeight,aspect=w/h;
    if (w !== previousWidth || h !== previousHeight) {
      renderer.setSize(w,h,false);
      previousWidth=w;
      previousHeight=h;
    }
    if (transition) {
      const t = reducedMotion.matches ? 1 : Math.min(1,(now-transition.start)/220);
      const ease = 1-Math.pow(1-t,3);
      for (const key of ['angle','height','zoom']) state[key] = THREE.MathUtils.lerp(transition.from[key],transition.to[key],ease);
      if (t===1) transition=null;
      else invalidate();
    }
    const halfWidth = Math.max(2.62,aspect*1.25)/state.zoom;
    camera.left=-halfWidth;camera.right=halfWidth;
    camera.top=halfWidth/aspect;camera.bottom=-camera.top;
    const r=9, targetY=.73;
    const distance = r*Math.cos(state.height);
    camera.position.set(distance*Math.sin(state.angle),targetY+r*Math.sin(state.height),distance*Math.cos(state.angle));
    camera.lookAt(0,targetY,0);
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    controls.hidden=false;
    poster.hidden=true;
    figure.dataset.ready='true';
  }
  function invalidate() {
    if (!frame && !lost) frame=requestAnimationFrame(draw);
  }
  function act(action) {
    const target = {...(transition?.to || state)};
    if(action==='left') target.angle-=Math.PI/12;
    if(action==='right') target.angle+=Math.PI/12;
    if(action==='up') target.height=clamped(target.height+.10,.08,.98);
    if(action==='down') target.height=clamped(target.height-.10,.08,.98);
    if(action==='minus') target.zoom=clamped(target.zoom-.15,limits.far,limits.near);
    if(action==='plus') target.zoom=clamped(target.zoom+.15,limits.far,limits.near);
    if(action==='reset') {
      Object.assign(target,initial);
      const delta=initial.angle-state.angle;
      target.angle=state.angle+Math.atan2(Math.sin(delta),Math.cos(delta));
    }
    controls.querySelector('[data-view="minus"]').disabled=target.zoom<=limits.far;
    controls.querySelector('[data-view="plus"]').disabled=target.zoom>=limits.near;
    if (reducedMotion.matches) {
      transition=null;
      Object.assign(state,target);
    } else transition={start:performance.now(),from:{...state},to:target};
    invalidate();
  }
  controls.addEventListener('click',event=>{
    const button=event.target.closest('button[data-view]');
    if(button) act(button.dataset.view);
  });
  const commands = {ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down','+':'plus','=':'plus','-':'minus',Home:'reset'};
  canvas.addEventListener('keydown',event=>{
    if(commands[event.key]) {event.preventDefault();act(commands[event.key]);}
  });
  let drag=null;
  canvas.addEventListener('pointerdown',event=>{
    if(!event.isPrimary || event.button!==0) return;
    transition=null;
    controls.querySelector('[data-view="minus"]').disabled=state.zoom<=limits.far;
    controls.querySelector('[data-view="plus"]').disabled=state.zoom>=limits.near;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,angle:state.angle,height:state.height};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event=>{
    if(!drag || event.pointerId!==drag.id) return;
    state.angle=drag.angle-(event.clientX-drag.x)*.011;
    state.height=clamped(drag.height+(event.clientY-drag.y)*.005,.08,.98);
    invalidate();
  });
  const release = () => {drag=null};
  canvas.addEventListener('lostpointercapture',release);
  canvas.addEventListener('pointercancel',release);
  canvas.addEventListener('pointerup',release);
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    lost=true;
    poster.hidden=false;
    canvas.hidden=true;
    controls.hidden=true;
    delete figure.dataset.ready;
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    lost=false;
    canvas.hidden=false;
    invalidate();
  });
  if ('ResizeObserver' in window) new ResizeObserver(invalidate).observe(stage);
  else window.addEventListener('resize',invalidate);
  draw();
}
