// A truncated icosahedron, with seams projected onto a sphere.
function football(canvas) {
  const ctx = canvas.getContext('2d'), r = canvas.width / 2;
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross = ([x,y,z],[i,j,k]) => [y*k-z*j,z*i-x*k,x*j-y*i];
  const unit = p => p.map(x => x/Math.hypot(...p));
  const interp = (a,b,t) => unit(a.map((x,i) => x*(1-t)+b[i]*t));
  const corner = (a,b) => interp(a,b,1/3);
  const phi = (1+Math.sqrt(5))/2, vertices = [], panels = [];
  for(const i of [-1,1]) for(const j of [-phi,phi])
    vertices.push(unit([i,j,0]),unit([j,0,i]),unit([0,i,j]));
  function panel(poly,dark=false) {
    const seam = [];
    poly.forEach((p,i) => {
      for(let t=0;t<4;t++) seam.push(interp(p,poly[(i+1)%poly.length],t/4));
    });
    panels.push({seam,dark});
  }
  vertices.forEach((p,i) => {
    const near = vertices.filter(q => dot(p,q)>.4 && dot(p,q)<.5);
    const u = cross(p,near[0]), v = cross(p,u);
    const angle = q => Math.atan2(dot(q,u),dot(q,v));
    near.sort((a,b) => angle(a)-angle(b));
    panel(near.map(q => corner(p,q)),true);
    near.forEach((q,j) => {
      const s = near[(j+1)%5];
      if(vertices.indexOf(q)>i && vertices.indexOf(s)>i)
        panel([corner(p,q),corner(q,p),corner(q,s),corner(s,q),corner(s,p),corner(p,s)]);
    });
  });
  ctx.translate(r,r);ctx.scale(r-2,r-2);
  const light = ctx.createRadialGradient(-.32,-.43,.03,-.11,-.16,1.14);
  for(const [stop,col] of [[0,'#ffffff4a'],[.48,'#f8faff00'],[.77,'#14183140'],[.93,'#070c248a'],[1,'#0b10365c']])
    light.addColorStop(stop,col);
  ctx.lineWidth=.009;
  ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.clip();
  return a => {
    const c=Math.cos(a), s=Math.sin(a), b=.5*Math.cos(a*.83), m=Math.sin(b), n=Math.cos(b);
    ctx.fillStyle='#fff';ctx.fillRect(-1,-1,2,2);
    for(const {seam,dark} of panels) {
      ctx.beginPath();
      let front=false;
      for(const [x,y,z] of seam) {
        const t=c*z-s*x, depth=t*n+m*y;
        if(depth>0) front=true;
        const k=depth<0?1/Math.sqrt(1-depth*depth+.00001):1;
        ctx.lineTo((x*c+s*z)*k,(n*y-m*t)*k);
      }
      if(!front) continue;
      ctx.closePath();ctx.fillStyle=dark?'#0b0e1b':'#fff';
      ctx.fill();ctx.strokeStyle='#50505b';ctx.stroke();
    }
    ctx.fillStyle=light;ctx.fillRect(-1,-1,2,2);
    ctx.strokeStyle='#242839';ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.stroke();
  };
}
