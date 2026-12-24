/* Cube Lab: exact integer cube model and dependency-free Canvas renderer. */
export const COLORS = Object.freeze({
  U: '#f3ce48', R: '#ed9454', F: '#4fb691', D: '#f1f1e8', L: '#ee655b', B: '#609be6',
});
// Standard BOY scheme, reoriented to white down and green front.
// The right face is orange in this grip; red is on the left.
export const COLOR_NAMES = Object.freeze({ U: 'yellow', R: 'orange', F: 'green', D: 'white', L: 'red', B: 'blue' });
const FACE_DATA = {
  U: { n: [0,1,0], h: [1,0,0], v: [0,0,1] },
  R: { n: [1,0,0], h: [0,0,-1], v: [0,-1,0] },
  F: { n: [0,0,1], h: [1,0,0], v: [0,-1,0] },
  D: { n: [0,-1,0], h: [1,0,0], v: [0,0,-1] },
  L: { n: [-1,0,0], h: [0,0,1], v: [0,-1,0] },
  B: { n: [0,0,-1], h: [-1,0,0], v: [0,-1,0] },
};
const FACE_NAMES = { U:'upper', R:'right', F:'front', D:'down', L:'left', B:'back' };
const BASE_MOVES = {
  R: { axis:0, layers:[1], dir:-1 }, L: { axis:0, layers:[-1], dir:1 },
  U: { axis:1, layers:[1], dir:-1 }, D: { axis:1, layers:[-1], dir:1 },
  F: { axis:2, layers:[1], dir:-1 }, B: { axis:2, layers:[-1], dir:1 },
  M: { axis:0, layers:[0], dir:1 }, E: { axis:1, layers:[0], dir:1 }, S: { axis:2, layers:[0], dir:-1 },
  r: { axis:0, layers:[0,1], dir:-1 }, l: { axis:0, layers:[-1,0], dir:1 },
  u: { axis:1, layers:[0,1], dir:-1 }, d: { axis:1, layers:[-1,0], dir:1 },
  f: { axis:2, layers:[0,1], dir:-1 }, b: { axis:2, layers:[-1,0], dir:1 },
  x: { axis:0, layers:[-1,0,1], dir:-1 }, y: { axis:1, layers:[-1,0,1], dir:-1 }, z: { axis:2, layers:[-1,0,1], dir:-1 },
};
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const add = (a,b) => a.map((x,i)=>x+b[i]);
const scale = (a,s) => a.map(x=>x*s);
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

/** Accepts common cubing notation, wide aliases, and repeated parenthesized groups. */
export function parseAlgorithm(input) {
  if (Array.isArray(input)) input = input.join(' ');
  if (typeof input !== 'string') throw new TypeError('An algorithm must be text or an array of moves.');
  const str = input.replace(/[’′`]/g,"'").replace(/²/g,'2').replace(/[·|]/g,' ');
  let i = 0;
  const readGroup = (nested=false) => {
    const moves=[];
    while(i<str.length) {
      if (/\s/.test(str[i])) { i++; continue; }
      if(str[i]===')') {
        if(!nested) throw new Error(`Unexpected closing parenthesis at character ${i+1}.`);
        i++; return moves;
      }
      if(str[i]==='(') {
        i++;
        const inner=readGroup(true);
        const match=str.slice(i).match(/^[2-9]/);
        const repeats=match?Number(match[0]):1;
        if(match) i++;
        for(let k=0;k<repeats;k++) moves.push(...inner);
      } else {
        const m=str.slice(i).match(/^([URFDLB](?:w)?|[urfdlbMESxyz])(2'?|'2|')?/);
        if(!m) throw new Error(`Unknown move near “${str.slice(i,i+12)}”. Use R U F L D B, M E S, r u f l d b, or x y z.`);
        let base=m[1];
        if(base.endsWith('w')) base=base[0].toLowerCase();
        const suffix=m[2]?.includes('2')?'2':m[2]||'';
        moves.push(base+suffix); i+=m[0].length;
      }
      if(moves.length>512) throw new Error('Use 512 moves or fewer per algorithm.');
    }
    if(nested) throw new Error('A closing parenthesis is missing.');
    return moves;
  };
  return readGroup();
}

export function invertAlgorithm(input) {
  return parseAlgorithm(input).reverse().map(m=>m.endsWith('2')?m:m.endsWith("'")?m.slice(0,-1):m+"'");
}

export function getMoveDefinition(token) {
  const moves=parseAlgorithm(token);
  if(moves.length!==1) throw new Error('Expected one move.');
  const move=moves[0], base=move[0], def=BASE_MOVES[base];
  const amount=move.endsWith('2')?2:move.endsWith("'")?-1:1;
  return {...def,layers:[...def.layers],base,token:move,amount,angle:def.dir*amount*Math.PI/2};
}

export function moveInfo(token) {
  const {base,amount}=getMoveDefinition(token);
  const turn=amount===2?'half turn (180°)':amount<0?'counterclockwise (90°)':'clockwise (90°)';
  if('xyz'.includes(base)) return `Rotate the whole cube ${turn}, in the ${ {x:'R',y:'U',z:'F'}[base] } direction.`;
  if('MES'.includes(base)) return `Middle slice ${turn}, in the ${ {M:'L',E:'D',S:'F'}[base] } direction.`;
  const wide=base===base.toLowerCase(), face=base.toUpperCase();
  return `${wide?'Two '+FACE_NAMES[face]+' layers':FACE_NAMES[face][0].toUpperCase()+FACE_NAMES[face].slice(1)+' face'} ${turn}, as viewed from that face.`;
}

function rotateInteger(v,axis,quarter) {
  const q=((quarter%4)+4)%4;
  let [x,y,z]=v;
  for(let j=0;j<q;j++) {
    if(axis===0) [y,z]=[-z,y];
    else if(axis===1) [x,z]=[z,-x];
    else [x,y]=[-y,x];
  }
  return [x||0,y||0,z||0];
}
function rotate(v,axis,angle) {
  const [x,y,z]=v,c=Math.cos(angle),s=Math.sin(angle);
  if(axis===0) return [x,y*c-z*s,y*s+z*c];
  if(axis===1) return [x*c+z*s,y,-x*s+z*c];
  return [x*c-y*s,x*s+y*c,z];
}

export class Cube {
  constructor(state) { state?this.setState(state):this.reset(); }
  reset() {
    this.stickers=[];
    for(const [face,{n,h,v}] of Object.entries(FACE_DATA)) {
      for(let row=0;row<3;row++) for(let col=0;col<3;col++) {
        this.stickers.push({p:add(n,add(scale(h,col-1),scale(v,row-1))),n:[...n],c:face});
      }
    }
    return this;
  }
  clone() { return new Cube(this.getState()); }
  getState() { return this.stickers.map(s=>({p:[...s.p],n:[...s.n],c:s.c})); }
  setState(state) {
    if(!Array.isArray(state)||state.length!==54) throw new Error('A cube state needs 54 stickers.');
    this.stickers=state.map(s=>({p:[...s.p],n:[...s.n],c:s.c}));
    return this;
  }
  apply(token) {
    const {axis,layers,dir,amount}=getMoveDefinition(token);
    for(const s of this.stickers) if(layers.includes(s.p[axis])) {
      s.p=rotateInteger(s.p,axis,dir*amount); s.n=rotateInteger(s.n,axis,dir*amount);
    }
    return this;
  }
  applyAlgorithm(input) { for(const move of parseAlgorithm(input)) this.apply(move); return this; }
  getFaces() {
    const faces={};
    for(const [face,{n,h,v}] of Object.entries(FACE_DATA)) {
      const grid=Array(9);
      for(const s of this.stickers) if(dot(s.n,n)===1) grid[(dot(s.p,v)+1)*3+dot(s.p,h)+1]=s.c;
      faces[face]=grid;
    }
    return faces;
  }
  isSolved() { return Object.values(this.getFaces()).every(f=>f.every(c=>c===f[4])); }
}

/** A compact last-layer recognition diagram, or 3-face diagram for F2L/triggers. */
export function caseSVG(cube,{stage='OLL',size=88}={}) {
  const f=cube.getFaces(), top=f.U[4];
  const isOLL=/OLL/.test(stage), gray='#344253';
  const fill=c=>isOLL?(c===top?COLORS[top]:gray):COLORS[c];
  const square=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${fill(c)}"/>`;
  if(/F2L|Cross|Trigger/i.test(stage)) {
    const polygons=[];
    const iso=(x,y,z)=>[48+(x-z)*13,45+(x+z)*6-y*14];
    for(const face of ['U','F','R']) {
      const {n,h,v}=FACE_DATA[face];
      for(let row=0;row<3;row++)for(let col=0;col<3;col++){
        const center=add(scale(n,1.5),add(scale(h,col-1),scale(v,row-1)));
        const pts=[[-.45,-.45],[.45,-.45],[.45,.45],[-.45,.45]].map(([a,b])=>iso(...add(center,add(scale(h,a),scale(v,b)))));
        // Project with z positive to front-left; R is front-right.
        polygons.push(`<polygon points="${pts.map(p=>p.map(x=>x.toFixed(1)).join(',')).join(' ')}" fill="${COLORS[f[face][row*3+col]]}" stroke="#101824" stroke-width="1" stroke-linejoin="round"/>`);
      }
    }
    return `<svg viewBox="0 0 96 96" width="${size}" height="${size}" role="img" aria-label="Cube case diagram" xmlns="http://www.w3.org/2000/svg">${polygons.join('')}</svg>`;
  }
  let shapes='';
  for(let r=0;r<3;r++)for(let c=0;c<3;c++) shapes+=square(20+c*19,20+r*19,17,17,f.U[r*3+c]);
  for(let i=0;i<3;i++) {
    shapes+=square(20+i*19,8,17,8,f.B[2-i]);
    shapes+=square(20+i*19,79,17,8,f.F[i]);
    shapes+=square(8,20+i*19,8,17,f.L[i]);
    shapes+=square(79,20+i*19,8,17,f.R[2-i]);
  }
  return `<svg viewBox="0 0 96 96" width="${size}" height="${size}" role="img" aria-label="${isOLL?'Yellow sticker orientation':'Last layer permutation'} case viewed from above; front is at the bottom" xmlns="http://www.w3.org/2000/svg">${shapes}<path d="M44 92h8" stroke="#8190a4" stroke-width="2" stroke-linecap="round"/></svg>`;
}

const CUBIE_POSITIONS=[];
for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++) if(x||y||z) CUBIE_POSITIONS.push([x,y,z]);

export class CubeRenderer {
  constructor(canvas,cube,options={}) {
    this.canvas=canvas; this.ctx=canvas.getContext('2d'); this.cube=cube;
    this.options=options; this.labels=true; this.mode='orbit'; this.zoom=1;this.trackedSticker=null;
    this.yaw=-.58; this.pitch=.48; this.animation=null; this._generation=0; this._chain=Promise.resolve();
    this.pointers=new Map(); this.hitFaces=[]; this._listeners=[];
    canvas.style.touchAction='none';
    const listen=(name,fn)=>{canvas.addEventListener(name,fn);this._listeners.push([name,fn]);};
    listen('pointerdown',e=>this._pointerDown(e));
    listen('pointermove',e=>this._pointerMove(e));
    listen('pointerup',e=>this._pointerUp(e));
    listen('pointercancel',e=>this._pointerUp(e,true));
    listen('wheel',e=>{e.preventDefault();this.zoom=Math.max(.65,Math.min(1.5,this.zoom*Math.exp(-e.deltaY*.001)));this.draw();});
    this._resize=()=>this.resize();
    if(typeof ResizeObserver!=='undefined') {this.observer=new ResizeObserver(this._resize);this.observer.observe(canvas);}
    else if(typeof window!=='undefined')window.addEventListener('resize',this._resize);
    this.resize();
  }
  resize() {
    const rect=this.canvas.getBoundingClientRect();
    this.width=Math.max(1,rect.width||400);this.height=Math.max(1,rect.height||400);
    this.dpr=Math.min(typeof devicePixelRatio==='number'?devicePixelRatio:1,3);
    this.canvas.width=Math.round(this.width*this.dpr);this.canvas.height=Math.round(this.height*this.dpr);
    this.draw();
  }
  setSize(w,h) { this.canvas.style.width=w+'px';this.canvas.style.height=h+'px';this.resize(); }
  setCube(cube) {this.cancelAnimation();this.cube=cube;this.draw();}
  setLabels(value) {this.labels=!!value;this.draw();}
  setTrackedSticker(index) {this.trackedSticker=Number.isInteger(index)&&index>=0&&index<54?index:null;this.draw();}
  setInteractionMode(mode) {this.mode=mode==='turn'?'turn':'orbit';}
  resetView() {this.yaw=-.58;this.pitch=.48;this.zoom=1;this.draw();}
  cancelAnimation() {this._generation++;this.animation=null;this._chain=Promise.resolve();this.draw();}
  destroy() {this.cancelAnimation();this.observer?.disconnect();for(const [n,fn]of this._listeners)this.canvas.removeEventListener(n,fn);if(typeof window!=='undefined')window.removeEventListener('resize',this._resize);}
  turn(token,duration=350) {
    const gen=this._generation;
    const run=()=>new Promise(resolve=>{
      if(gen!==this._generation){resolve(false);return;}
      const def=getMoveDefinition(token),cube=this.cube;
      const reduced=typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const time=reduced?0:Math.max(0,Math.min(3000,Number(duration)||0));
      this.options.onTurnStart?.(def.token,cube.getState());
      if(!time){this.options.onTurnProgress?.({progress:1,eased:1});cube.apply(def.token);this.draw();this.options.onMove?.(def.token);resolve(true);return;}
      let start=null;
      const frame=now=>{
        if(gen!==this._generation){resolve(false);return;}
        if(start===null)start=now;
        const progress=Math.min(1,(now-start)/time), eased=progress<.5?4*progress**3:1-(-2*progress+2)**3/2;
        this.animation={...def,currentAngle:def.angle*eased}; this.draw();
        this.options.onTurnProgress?.({progress,eased});
        if(progress<1)requestAnimationFrame(frame);
        else {cube.apply(def.token);this.animation=null;this.draw();this.options.onMove?.(def.token);resolve(true);}
      };
      requestAnimationFrame(frame);
    });
    this._chain=this._chain.then(run,run);return this._chain;
  }
  _view(v) {return rotate(rotate(v,1,this.yaw),0,this.pitch);}
  _project(v) {
    const q=this._view(v),camera=9, factor=camera/(camera-q[2]);
    const unit=Math.min(this.width/6.1,this.height/6.3)*this.zoom;
    return [this.width/2+q[0]*unit*factor,this.height*.40-q[1]*unit*factor,q[2]];
  }
  _animated(v,p,normal=false) {
    const a=this.animation;
    return a&&a.layers.includes(p[a.axis])?rotate(v,a.axis,a.currentAngle):v;
  }
  draw() {
    if(!this.ctx||!this.cube)return;
    const ctx=this.ctx,w=this.width||400,h=this.height||400;
    ctx.setTransform(this.dpr||1,0,0,this.dpr||1,0,0);ctx.clearRect(0,0,w,h);
    const shadow=ctx.createRadialGradient(w/2,h*.83,0,w/2,h*.83,w*.34);
    shadow.addColorStop(0,'rgba(0,0,0,.24)');shadow.addColorStop(.7,'rgba(0,0,0,.07)');shadow.addColorStop(1,'rgba(0,0,0,0)');
    ctx.save();ctx.translate(0,h*.63);ctx.scale(1,.25);ctx.fillStyle=shadow;ctx.fillRect(0,0,w,h*1.6);ctx.restore();
    const polygons=[],lookup=new Map(this.cube.stickers.map((s,index)=>[s.p.join(',')+'|'+s.n.join(','),{c:s.c,index}]));
    for(const p of CUBIE_POSITIONS)for(const [face,{n,h:horizontal,v:vertical}]of Object.entries(FACE_DATA)) {
      const nRot=this._animated(n,p,true),centerRot=this._animated(add(p,scale(n,.485)),p),viewN=this._view(nRot),viewC=this._view(centerRot);
      if(dot(viewN,[-viewC[0],-viewC[1],9-viewC[2]])<=0)continue;
      const sticker=lookup.get(p.join(',')+'|'+n.join(',')),color=sticker?.c;
      const bodyPoints=[[-.477,-.477],[.477,-.477],[.477,.477],[-.477,.477]].map(([a,b])=>this._project(this._animated(add(add(p,scale(n,.485)),add(scale(horizontal,a),scale(vertical,b))),p)));
      const depth=bodyPoints.reduce((s,q)=>s+q[2],0)/4;
      const shading=Math.max(.3,Math.min(1,.62+.28*viewN[1]+.17*viewN[0]+.2*viewN[2]));
      polygons.push({points:bodyPoints,depth,color:'#111a25',stroke:'#223040',shade:shading,body:true});
      if(color) {
        const points=[[-.415,-.415],[.415,-.415],[.415,.415],[-.415,.415]].map(([a,b])=>this._project(this._animated(add(add(p,scale(n,.491)),add(scale(horizontal,a),scale(vertical,b))),p)));
        polygons.push({points,depth:depth+.008,color:COLORS[color],shade:shading,face,p,n,colorId:color,stickerIndex:sticker.index,body:false});
      }
    }
    polygons.sort((a,b)=>a.depth-b.depth);
    this.hitFaces=[];
    for(const poly of polygons) {
      const {points}=poly;
      ctx.beginPath();points.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1]));ctx.closePath();
      ctx.fillStyle=poly.color;ctx.fill();
      if(poly.body){ctx.strokeStyle=poly.stroke;ctx.lineWidth=.6;ctx.stroke();}
      else {
        ctx.save();ctx.clip();
        ctx.fillStyle=`rgba(6,15,26,${Math.max(0,(1-poly.shade)*.26)})`;ctx.fillRect(0,0,w,h);
        const minY=Math.min(...points.map(p=>p[1])),maxY=Math.max(...points.map(p=>p[1]));
        const gleam=ctx.createLinearGradient(0,minY,0,maxY);gleam.addColorStop(0,'rgba(255,255,255,.10)');gleam.addColorStop(.6,'rgba(255,255,255,0)');gleam.addColorStop(1,'rgba(0,0,0,.05)');ctx.fillStyle=gleam;ctx.fillRect(0,0,w,h);ctx.restore();
        ctx.strokeStyle='rgba(255,255,255,.14)';ctx.lineWidth=.65;ctx.stroke();
        if(poly.stickerIndex===this.trackedSticker){ctx.strokeStyle='#fffefa';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='#24332e';ctx.lineWidth=2.5;ctx.stroke();}
        this.hitFaces.push(poly);
        if(this.labels&&poly.p.every((v,i)=>v===poly.n[i])) {
          const center=points.reduce((s,p)=>[s[0]+p[0]/4,s[1]+p[1]/4],[0,0]);
          ctx.fillStyle=poly.colorId==='D'||poly.colorId==='U'?'rgba(30,39,46,.65)':'rgba(7,24,31,.62)';
          ctx.font=`700 ${Math.max(11,Math.min(w,h)*.037*this.zoom)}px ui-sans-serif, system-ui, -apple-system, sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(poly.face,center[0],center[1]);
        }
      }
    }
  }
  _point(e) {const r=this.canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
  _hit(point) {
    for(let i=this.hitFaces.length-1;i>=0;i--){
      const poly=this.hitFaces[i],pts=poly.points;let inside=false;
      for(let j=0,k=pts.length-1;j<pts.length;k=j++) if(((pts[j][1]>point[1])!==(pts[k][1]>point[1]))&&(point[0]<(pts[k][0]-pts[j][0])*(point[1]-pts[j][1])/(pts[k][1]-pts[j][1])+pts[j][0]))inside=!inside;
      if(inside)return poly;
    }
    return null;
  }
  _pointerDown(e) {
    e.preventDefault();this.canvas.setPointerCapture?.(e.pointerId);
    const point=this._point(e);this.pointers.set(e.pointerId,{start:point,last:point,hit:this._hit(point),moved:false});
    this.options.onInteraction?.();
    if(this.pointers.size===2){const p=[...this.pointers.values()];for(const item of p)item.hadMulti=true;this._pinchDistance=Math.hypot(p[0].last[0]-p[1].last[0],p[0].last[1]-p[1].last[1]);}
  }
  _pointerMove(e) {
    const p=this.pointers.get(e.pointerId);if(!p)return;
    const point=this._point(e),dx=point[0]-p.last[0],dy=point[1]-p.last[1];
    p.last=point;if(Math.hypot(point[0]-p.start[0],point[1]-p.start[1])>7)p.moved=true;
    if(this.pointers.size>=2){
      const pp=[...this.pointers.values()],distance=Math.hypot(pp[0].last[0]-pp[1].last[0],pp[0].last[1]-pp[1].last[1]);
      if(this._pinchDistance>0)this.zoom=Math.max(.65,Math.min(1.5,this.zoom*distance/this._pinchDistance));this._pinchDistance=distance;this.draw();
    } else if(this.mode==='orbit'||!p.hit) {
      this.yaw+=dx*.008;this.pitch=Math.max(-1.25,Math.min(1.25,this.pitch+dy*.008));this.draw();
    }
  }
  _pointerUp(e,cancelled=false) {
    const p=this.pointers.get(e.pointerId),wasMulti=this.pointers.size>1;this.pointers.delete(e.pointerId);this._pinchDistance=null;
    if(!p||cancelled||wasMulti||p.hadMulti||this.mode!=='turn'||!p.hit||this.animation)return;
    const end=this._point(e),drag=[end[0]-p.start[0],end[1]-p.start[1]];
    if(Math.hypot(...drag)<18)return;
    const face=p.hit.face,center=this._project(scale(FACE_DATA[face].n,1.5));
    // A face swipe follows its circular direction around that face's center.
    let radial=[p.start[0]-center[0],p.start[1]-center[1]];
    if(Math.hypot(...radial)<12)radial=[0,-40];
    const screenCross=radial[0]*drag[1]-radial[1]*drag[0];
    const token=face+(screenCross<0?"'":'');
    if(this.options.onTurnRequest)this.options.onTurnRequest(token);
    else this.turn(token,280);
  }
}
