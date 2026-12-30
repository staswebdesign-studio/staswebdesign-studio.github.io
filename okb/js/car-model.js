import * as THREE from './three/three.module.min.js';

const PI = Math.PI;
const TAU = 2 * PI;
const vector = coordinates => new THREE.Vector3(...coordinates);
const range = (count, from, to) => Array.from({length: count}, (_, i) => from + (to - from) * i / (count - 1));
const mix = THREE.MathUtils.lerp;

function profile(stations, x) {
  const end = stations.findIndex(([station]) => station >= x);
  if (end < 0) return stations.at(-1)[1];
  if (!end) return stations[0][1];
  const [a, u] = stations[end - 1];
  const [b, v] = stations[end];
  return mix(u, v, (x - a) / (b - a));
}

export function buildCar() {
  const car = new THREE.Group();
  const finishes = {};
  function material(name, color, shine = 35) {
    finishes[name] = new THREE.MeshPhongMaterial({
      color, shininess: shine, specular: 0x52636c, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
    });
  }
  material('paint', 0x364956, 65);
  material('shoulder', 0x435968, 55);
  material('glass', 0x152832, 88);
  material('pillar', 0x24343f);
  material('trim', 0x1d2c37);
  material('intake', 0x0d1820);
  material('alloy', 0x7d8f97, 60);
  material('rubber', 0x172129);
  material('rotor', 0x34434a);
  material('lamp', 0xc3dce2);
  material('amber', 0xfc7947);
  const inks = {};
  for (const [name,color] of Object.entries({
    edge:0xd9e4e6, panel:0x9fafb8, shade:0x667f8d, faint:0x435967, orange:0xff8a59, white:0xe9f9ff
  })) inks[name] = new THREE.LineBasicMaterial({color});
  function stroke(points, ink = 'panel', close = false) {
    const route = close ? [...points, points[0]] : points;
    const geometry = new THREE.BufferGeometry().setFromPoints(route.map(vector));
    car.add(new THREE.Line(geometry, inks[ink]));
  }
  function patch(rows, finish) {
    const positions = rows.flat().flat();
    const columns = rows[0].length;
    const indices = [];
    for (let r = 0; r < rows.length - 1; r++) {
      for (let c = 0; c < columns - 1; c++) {
        const a = r * columns + c, b = a + columns;
        indices.push(a,b,a + 1,b,b + 1,a + 1);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    car.add(new THREE.Mesh(geometry,finishes[finish]));
  }

  const width = x => profile([[-2.35,.67],[-2.31,.76],[-2.2,.856],[-1.95,.906],[-1.48,.953],[-1.12,.93],[-.65,.91],[.76,.922],[1.44,.964],[1.84,.951],[2.12,.922],[2.28,.866],[2.34,.74]],x);
  const belt = x => profile([[-2.35,.66],[-2.2,.704],[-1.85,.813],[-1.5,.87],[-1.15,.88],[-.87,.898],[.5,.912],[1.48,.977],[1.85,.98],[2.34,.91]],x);
  const crown = x => profile([[-2.35,.045],[-1.8,.072],[-.9,.09],[1.15,.061],[2.34,.038]],x);
  const axles = [-1.47,1.42];
  const wheelY = .37, arch = .436;
  function sill(x) {
    const d = Math.min(...axles.map(pos => Math.abs(x-pos)));
    if (d >= arch) return .207;
    return wheelY + Math.sqrt(Math.max(0,arch*arch-d*d));
  }
  // Body sections follow the wheel openings and taper into both bumpers.
  const stations = [-2.35,-2.31,-2.2,-1.95,-.87,-.57,.35,.76,1.84,2.12,2.28,2.34,...range(70,-2.35,2.34)];
  for (const axle of axles) {
    stations.push(axle-arch-.002,axle+arch+.002);
    for(const angle of range(39,0,PI)) stations.push(axle+arch*Math.cos(angle)*.99999);
  }
  const xs = [...new Set(stations)].sort((a,b) => a-b);
  function side(x,f,sign) {
    const flank = profile([[0,-.076],[.13,-.035],[.45,-.012],[.79,.003],[1,-.024]],f);
    return [x,mix(sill(x),belt(x),f),sign*(width(x)+flank)];
  }
  function deck(x,u) {
    return [x,belt(x)+crown(x)*(1-u*u),u*(width(x)-.024)];
  }
  for(const sign of [-1,1]) {
    const bands = [0,.13,.45,.79,1];
    patch(xs.map(x=>bands.map(f=>side(x,f,sign))),'paint');
    stroke(xs.map(x=>side(x,1,sign)),'edge');
    stroke(xs.map(x=>side(x,0,sign)),'panel');
    // Shoulder crease and rocker molding remain continuous between wheel arches.
    stroke(xs.map(x=>[x,belt(x)-.036,sign*(width(x)-.009)]),'shade');
    for (const f of [.12,.22]) stroke(range(38,-1.022,.968).map(x=>side(x,f,sign)),'panel');
    for(const axle of axles) {
      const curve = range(53,0,PI);
      const archPoint = (a,r,dz) => {
        const x = axle + r*Math.cos(a);
        return [x,wheelY+r*Math.sin(a),sign*(width(x)+dz)];
      };
      patch(curve.map(a=>[archPoint(a,arch,-.054),archPoint(a,arch+.024,-.027)]),'trim');
      stroke(curve.map(a=>archPoint(a,arch+.024,-.026)),'edge');
    }
  }
  patch(xs.map(x=>range(17,-1,1).map(u=>deck(x,u))),'shoulder');
  for(const sign of [-1,1]) {
    const hood = range(35,-2.29,-.88);
    stroke(hood.map(x=>deck(x,sign*mix(.56,.78,(x+2.29)/1.41))),'panel');
    stroke(hood.map(x=>deck(x,sign*mix(.76,.9,(x+2.29)/1.41))),'shade');
    for(const x of [-2.15,-1.97,-1.79,-1.61,-1.43,-1.25,-1.07]) {
      stroke(range(17,.06,.95).map(u=>{
        const pt=deck(x,u*sign);
        pt[1]+=.0018;
        return pt;
      }),'shade');
    }
    stroke(range(22,1.7,2.32).map(x=>deck(x,sign*.77)),'panel');
  }
  // The roof, glass and pillars share a single curved greenhouse profile.
  const cabinHeight = x => profile([[-1.01,0],[-.94,.085],[-.76,.248],[-.54,.431],[-.35,.544],[-.16,.582],[.18,.594],[.55,.593],[.83,.572],[1.05,.516],[1.25,.408],[1.53,.237],[1.78,.086],[1.87,0]],x);
  function cabin(x,t,sign) {
    const h = cabinHeight(x);
    const baseWidth = width(x)-.068;
    const upperWidth = baseWidth - .05-.225*Math.min(1,h/.55);
    return [x,deck(x,.95)[1]+.014+h*t,sign*mix(baseWidth,upperWidth,t)];
  }
  function canopy(x,u) {
    const [_,y,z] = cabin(x,1,1);
    return [x,y+.05*(1-u*u)*Math.min(1,cabinHeight(x)/.42),z*u];
  }
  const overhead = [[-1.01,-.94,'shoulder'],[-.94,-.35,'glass'],[-.35,.94,'paint'],[.94,1.76,'glass'],[1.76,1.87,'paint']];
  for(const [a,b,finish] of overhead) {
    patch(range(22,a,b).map(x=>range(17,-1,1).map(u=>canopy(x,u))),finish);
    stroke(range(22,-1,1).map(u=>canopy(a,u)),'panel');
  }
  for(const sign of [-1,1]) {
    const cabinXs = range(75,-1.01,1.87);
    patch(cabinXs.map(x=>[cabin(x,0,sign),cabin(x,1,sign)]),'pillar');
    stroke(cabinXs.map(x=>canopy(x,sign)),'edge');
    stroke(cabinXs.map(x=>cabin(x,0,sign)),'edge');
    const windows = [
      [-.93,.268,-.33,.25],[.322,1.09,.312,.92],[1.155,1.73,.995,1.17]
    ];
    for(const [bottomLeft,bottomRight,topLeft,topRight] of windows) {
      const windowPoint = (u,t) => {
        const x=mix(mix(bottomLeft,bottomRight,u),mix(topLeft,topRight,u),t);
        const point=cabin(x,mix(.075,.935,t),sign);
        point[2] += sign*.008;
        return point;
      };
      const uv = range(15,0,1);
      patch(uv.map(u=>uv.map(t=>windowPoint(u,t))),'glass');
      stroke([...uv.map(u=>windowPoint(u,0)),...uv.map(t=>windowPoint(1,t)),...uv.slice().reverse().map(u=>windowPoint(u,1)),...uv.slice().reverse().map(t=>windowPoint(0,t))],'panel',true);
    }
    // A restrained line screen gives the pane reflections the character of a drawing.
    for(const x of [-.7,-.64,.58,.635,1.39]) {
      stroke(range(8,.17,.81).map(t=>{
        const pt=cabin(x+.1*t,t,sign);
        pt[2]+=sign*.011;
        return pt;
      }),'faint');
    }
    for (const seam of [
      [[-.87,1],[-.9,.83],[-.91,.54],[-.88,.27],[-.8,.15],[-.58,.12],[.19,.12],[.24,.2],[.257,.56],[.28,.98]],
      [[.28,.98],[.257,.56],[.24,.2],[.19,.12],[.66,.13],[.8,.23],[.97,.64],[1.11,.96]]
    ]) stroke(seam.map(([x,f])=>{const p=side(x,f,sign);p[2]+=sign*.006;return p}),'panel');
    for (const x of [.095,.926]) {
      const y=belt(x)-.077,z=sign*(width(x)+.003);
      patch([[[x-.087,y-.012,z],[x+.064,y-.012,z]],[[x-.082,y+.008,z],[x+.068,y+.009,z]]],'trim');
      stroke([[x-.082,y+.009,z+sign*.003],[x+.067,y+.009,z+sign*.003]],'edge');
    }
    const base=cabin(-.76,.29,sign);
    stroke([base,[-.76,.997,sign*.959],[-.71,1.012,sign*1.007]],'edge');
    const mirror = [
      [[-.848,1.028,.989],[-.816,1.054,1.065],[-.716,1.049,1.105],[-.606,1.03,1.081],[-.6,1.019,1.006]],
      [[-.842,.997,.986],[-.808,.986,1.061],[-.706,.99,1.106],[-.604,1.006,1.078],[-.6,1.019,1.006]]
    ].map(row=>row.map(([x,y,z])=>[x,y,sign*z]));
    patch(mirror,'shoulder');
    patch([mirror[0],mirror[0].map(([x,y])=>[x,y,sign*.983])],'paint');
    stroke(mirror[0],'edge',true);
    stroke(mirror[1],'shade');
  }
  for(const u of [-.8,.8]) {
    stroke(range(42,-.34,.94).map(x=>canopy(x,u)),'shade');
    stroke(range(12,-.9,-.65).map((x,i)=>canopy(x,u*(1-i/40))),'faint');
  }
  for(const x of range(6,1.05,1.64)) stroke(range(21,-.88,.88).map(u=>canopy(x,u)),'shade');

  function endSurface(front, y, z) {
    const tip = front ? -2.35 : 2.34;
    const sign = front ? 1 : -1;
    return [tip+sign*(-.09+.095*Math.pow(Math.abs(z)/.85,3)+.037*Math.pow((y-.51)/.28,2)),y,z];
  }
  for(const front of [true,false]) {
    const x=front?-2.35:2.34;
    const endPoint=(t,u)=>{
      const y=mix(.22,deck(x,u)[1],t);
      return endSurface(front,y,u*(width(x)-.024+.05*Math.sin(PI*t)));
    };
    patch(range(15,0,1).map(t=>range(31,-1,1).map(u=>endPoint(t,u))),'paint');
    patch(range(35,-1,1).map(u=>[endPoint(1,u),deck(x,u)]),'shoulder');
    patch(range(35,-1,1).map(u=>[endPoint(0,u),[x,.217,u*width(x)]]),'trim');
    for(const t of [0,.11,.73,1]) stroke(range(31,-1,1).map(u=>endPoint(t,u)),'panel');
    for(const sign of [-1,1]) {
      patch(range(18,0,1).map(t=>[endPoint(t,sign),side(x,t,sign)]),'paint');
    }
  }
  // Recessed front grille, stacked mesh slats, corner intakes and light blades.
  const frontDetail = (y,z,lift=.01) => {
    const p=endSurface(true,y,z);
    p[0]-=lift;
    return p;
  };
  function grillePoint(u,t) {
    const w=mix(.48,.574,t);
    return frontDetail(.307 + .228*t + .019*u*u,u*w,.016);
  }
  patch(range(8,0,1).map(t=>range(21,-1,1).map(u=>grillePoint(u,t))),'intake');
  stroke([...range(22,-1,1).map(u=>grillePoint(u,0)),grillePoint(1,1),...range(22,1,-1).map(u=>grillePoint(u,1))],'edge',true);
  for(const t of range(7,.09,.91)) stroke(range(16,-.98,.98).map(u=>grillePoint(u,t)),'shade');
  for(const u of range(17,-.94,.94)) stroke([grillePoint(u,0),grillePoint(u*.96,1)],'faint');
  for(const sign of [-1,1]) {
    const face = (y,z) => frontDetail(y,z*sign,.022);
    // Two light guides wrap around the outer corners of the nose.
    const headTop=[face(.565,.32),face(.608,.449),face(.651,.613),face(.66,.728),[-2.304,.67,sign*.77],[-2.19,.705,sign*.843]];
    const headBottom=[face(.542,.33),face(.537,.457),face(.548,.615),face(.572,.726),[-2.3,.594,sign*.77],[-2.19,.673,sign*.843]];
    patch([headTop,headBottom],'intake');
    stroke(headTop,'edge');
    stroke(headBottom,'shade');
    for(const level of [.19,.67]) {
      const guide = (u,bias) => headTop.map((point,index)=>point.map((c,k)=>
        mix(c,headBottom[index][k],u)+(k===0?-.003:k===1?bias:sign*.002)));
      const top=guide(level,.003),bottom=guide(level+.065,-.002);
      patch([top,bottom],level<.5?'lamp':'amber');
      stroke(top,level<.5?'white':'orange');
    }
    const vent=[face(.284,.555),face(.313,.672),face(.483,.72),face(.454,.608)];
    patch([[vent[0],vent[1]],[vent[3],vent[2]]],'intake');
    stroke(vent,'shade',true);
    stroke([face(.27,.29),face(.262,.54),face(.28,.65)],'orange');
    const tail=(x,y,z)=>[x,y,sign*z];
    const tailOuter = [tail(1.982,.915,.919),tail(2.19,.898,.884),tail(2.31,.875,.76),tail(2.357,.867,.35)];
    const tailLower = tailOuter.map(([x,y,z])=>[x+.002,y-.057,z+sign*.002]);
    patch([tailOuter,tailLower],'trim');
    stroke(tailOuter,'orange');stroke(tailLower,'shade');
  }
  stroke(range(17,-.42,.42).map(z=>frontDetail(.581,z,.013)),'shade');

  // Revolved tires and barrels, ventilated rotors and machined split spokes.
  for(const axle of axles) for(const sign of [-1,1]) {
    const wheelZ = .916;
    const point=(r,a,offset)=>[axle + r*Math.cos(a),wheelY+r*Math.sin(a),sign*(wheelZ+offset)];
    const angles=range(61,0,TAU);
    const ring=(r,offset,ink)=>stroke(angles.map(a=>point(r,a,offset)),ink);
    function lathe(profile,finish) {
      patch(angles.map(a=>profile.map(([r,d])=>point(r,a,d))),finish);
    }
    lathe([[.26,-.17],[.329,-.17],[.359,-.142],[.37,-.114],[.37,-.021],[.36,.002],[.329,.019],[.269,.019]],'rubber');
    ring(.364,-.006,'shade');ring(.34,.014,'faint');ring(.32,.021,'shade');
    for(const a of range(49,0,TAU).slice(1)) {
      stroke([point(.367,a-.018,-.109),point(.372,a,-.067),point(.37,a+.014,-.028),point(.357,a+.027,.005)],'faint');
    }
    lathe([[.273,.024],[.282,.019],[.278,.005],[.246,-.05],[.239,-.065]],'alloy');
    ring(.281,.021,'edge');ring(.264,.021,'panel');
    lathe([[.001,-.059],[.209,-.059],[.216,-.052],[.217,-.045],[.001,-.045]],'rotor');
    ring(.209,-.044,'shade');ring(.154,-.043,'faint');
    for(const a of range(29,0,TAU).slice(1)) stroke([point(.17,a,-.041),point(.192,a+.026,-.041)],'faint');
    patch([[-.36,-.14].map(a=>point(.169,a,-.029)),[-.36,-.14].map(a=>point(.229,a,-.026))],'amber');
    for(let i=0;i<5;i++) {
      const a=i*TAU/5+.1;
      for(const fan of [-1,1]) {
        const l=[point(.064,a-.15,.032),point(.134,a-.06+fan*.058,.033),point(.247,a-.16+fan*.21,.02),point(.268,a-.148+fan*.236,.019)];
        const r=[point(.064,a+.12,.035),point(.134,a+.047+fan*.058,.039),point(.247,a-.065+fan*.21,.027),point(.268,a-.064+fan*.236,.023)];
        patch([l,r],'alloy');
        stroke(l,'panel');stroke(r,'edge');
      }
    }
    lathe([[.001,.039],[.067,.039],[.072,.03],[.068,.022]],'trim');
    ring(.062,.04,'panel');ring(.027,.041,'orange');
    for(let i=0;i<5;i++) {
      const a=i*TAU/5;
      stroke([point(.042,a,.041),point(.052,a,.041)],'edge');
    }
  }
  return car;
}
