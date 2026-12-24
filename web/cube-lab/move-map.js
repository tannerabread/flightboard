/* Cube Lab's flat sticker-position graph, driven by the same animation as the cube. */
import { Cube, COLORS, COLOR_NAMES, moveInfo } from './cube.js';
import { SLOTS, slotId, stateAtSlots, analyzePermutation } from './permutation.js';

const NS = 'http://www.w3.org/2000/svg';
const FACES = ['U', 'L', 'F', 'R', 'B', 'D'];
const FACE_NAMES = {U:'up',L:'left',F:'front',R:'right',B:'back',D:'down'};
const ORIGINS = {U:[188,28],L:[14,202],F:[188,202],R:[362,202],B:[536,202],D:[188,376]};
const SIZE = 44, PITCH = 48;
const pretty = value => String(value).replaceAll("'", '′');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const copyState = state => state.map(s => ({p:[...s.p],n:[...s.n],c:s.c}));
const POINTS = Object.fromEntries(SLOTS.map(s => [s.id, {x:ORIGINS[s.face][0]+s.col*PITCH+SIZE/2,y:ORIGINS[s.face][1]+s.row*PITCH+SIZE/2}]));
let mapSerial = 0;

function makeSVG(tag, attributes={}) {
  const element=document.createElementNS(NS,tag);
  for(const [name,value] of Object.entries(attributes))element.setAttribute(name,String(value));
  return element;
}
function route(from,to) {
  const a=POINTS[from],b=POINTS[to],dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1;
  const bend=Math.min(50,Math.max(18,length*.17));
  return {a,b,c:{x:(a.x+b.x)/2-dy/length*bend,y:(a.y+b.y)/2+dx/length*bend}};
}
function onRoute(path,t) {
  const {a,b,c}=path,u=1-t;
  return {x:u*u*a.x+2*u*t*c.x+t*t*b.x,y:u*u*a.y+2*u*t*c.y+t*t*b.y};
}
function arrowPath(path) {
  const {a,b,c}=path,first=Math.hypot(c.x-a.x,c.y-a.y)||1,last=Math.hypot(b.x-c.x,b.y-c.y)||1;
  const x1=a.x+(c.x-a.x)/first*17,y1=a.y+(c.y-a.y)/first*17;
  const x2=b.x-(b.x-c.x)/last*20,y2=b.y-(b.y-c.y)/last*20;
  return `M ${x1} ${y1} Q ${c.x} ${c.y} ${x2} ${y2}`;
}
function defaultCycle(analysis) {
  return Math.max(0,analysis.cycles.findIndex(cycle => new Set(cycle.map(id=>id[0])).size>1));
}

export class MoveMap {
  constructor(rootElement, options={}) {
    this.root=rootElement;this.options=options;this.id=++mapSerial;
    this.state=new Cube().getState();this.context={nextToken:null,nextLabel:'Explore',busy:false,sequence:[],step:0,free:true};
    this.localToken='R';this.override=false;this.showIds=false;this.trackedIndex=null;this.trackPath=[];this.animation=null;
    this.analysis=analyzePermutation('R');this.cycleIndex=defaultCycle(this.analysis);this.currentToken='R';
    this.reducedMotion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.root.classList.add('move-map');
    this.root.innerHTML=`
      <div class="mm-heading"><div><p class="mm-eyebrow">THE STICKER MAP</p><h3>Follow the color.</h3></div><span class="mm-mode" data-mm="mode"></span></div>
      <p class="mm-intro">The cube, unfolded. Tap a sticker to follow it through every move.</p>
      <div class="mm-controls"><label class="mm-picker-label" for="mm-move-${this.id}">Explore a turn<select id="mm-move-${this.id}" data-mm="move" aria-label="Move to explore">${this._moveOptions()}</select></label><button class="mm-turn" data-mm="execute">Turn R <span aria-hidden="true">→</span></button><button class="mm-follow" data-mm="follow" hidden>Follow algorithm</button><button class="mm-id-toggle" data-mm="ids" aria-pressed="false">Position IDs</button></div>
      <div class="mm-net-scroll" tabindex="0" aria-label="Flat cube net; swipe sideways if needed"><svg class="mm-net" viewBox="0 0 696 536" aria-label="Unfolded cube with sticker positions and movement arrows" role="group"><defs><marker id="mm-arrow-${this.id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="#284f42"/></marker></defs><g data-mm="faces"></g><g data-mm="slots"></g><g data-mm="arrows" aria-hidden="true"></g><g data-mm="flyers" aria-hidden="true"></g></svg></div>
      <p class="mm-mobile-hint">Swipe the map sideways to see every face.</p>
      <div class="mm-summary"><span data-mm="stats"></span><span class="mm-key"><i></i> One cycle highlighted</span></div>
      <div class="mm-cycle-picker" data-mm="cycles" aria-label="Choose a sticker cycle"></div>
      <div class="mm-cycle-card"><div class="mm-cycle-top"><strong data-mm="cycle-title"></strong><span data-mm="repeat"></span></div><div class="mm-cycle-path" data-mm="cycle-path"></div><p data-mm="cycle-description"></p></div>
      <div class="mm-tracking" data-mm="tracking"><div><strong data-mm="tracking-title">Pick a sticker to track</strong><p data-mm="tracking-detail">Its ring follows that exact sticker, even beside another of the same color.</p></div><button data-mm="clear" hidden>Clear tracking</button></div>
      <details class="mm-explainer"><summary>How this is a graph</summary><p>Each sticker <strong>position</strong> is a node. An arrow points to where the sticker at that position goes after the shown turn. The highlighted loop is a <strong>cycle</strong>. Follow its arrows to see what repeating that same turn does.</p><p>The arrows connect destinations on this flat map; they are not the physical path around the 3D cube. Position numbers run left to right, top to bottom on each face, viewed from outside.</p><p>This is a graph of 54 sticker positions, rather than a graph containing every possible scrambled cube.</p></details>
      <div class="mm-demos"><span>Try a pattern</span><button data-demo="R" data-demo-name="One R turn">One R turn</button><button data-demo="R R R R" data-demo-name="Four R turns">R × 4</button><button data-demo="R U R' U'" data-demo-name="Sexy Move">R U R′ U′</button></div>
      <p class="mm-sr-status" data-mm="status" role="status" aria-live="polite"></p>`;
    this.elements=Object.fromEntries([...this.root.querySelectorAll('[data-mm]')].map(el=>[el.dataset.mm,el]));
    this.nodes=new Map();this.faceLabels=new Map();
    this._buildNet();this._bind();this._render();
  }
  _moveOptions() {
    return [['Face turns',['U','R','F','D','L','B']],['Whole cube',['x','y','z']],['Middle slices',['M','E','S']],['Two layers',['r','u','f','l','d','b']]].map(([label,bases])=>`<optgroup label="${label}">${bases.flatMap(base=>['',"'",'2'].map(suffix=>{const token=base+suffix;return `<option value="${esc(token)}">${esc(pretty(token))} · ${suffix==='2'?'half turn':suffix?'reverse':'quarter turn'}</option>`;})).join('')}</optgroup>`).join('');
  }
  _buildNet() {
    for(const face of FACES) {
      const [x,y]=ORIGINS[face];
      const panel=makeSVG('rect',{x:x-5,y:y-5,width:150,height:150,rx:10,fill:'#eeeee6',stroke:'#dce1d5','stroke-width':1});
      this.elements.faces.append(panel);
      const label=makeSVG('text',{x,y:y-12,class:'mm-face-label'});this.elements.faces.append(label);this.faceLabels.set(face,label);
    }
    for(const slot of SLOTS) {
      const p=POINTS[slot.id];
      const group=makeSVG('g',{transform:`translate(${p.x} ${p.y})`,role:'button',tabindex:'0','data-slot':slot.id,class:'mm-node','aria-pressed':'false'});
      const rect=makeSVG('rect',{x:-22,y:-22,width:44,height:44,rx:6,class:'mm-sticker'});
      const rim=makeSVG('rect',{x:-20,y:-20,width:40,height:40,rx:5,class:'mm-selection'});
      const text=makeSVG('text',{x:0,y:4,'text-anchor':'middle',class:'mm-position-label'});
      const pin=makeSVG('circle',{cx:12,cy:-12,r:4.5,class:'mm-pin'});
      group.append(rect,rim,text,pin);this.elements.slots.append(group);
      this.nodes.set(slot.id,{group,rect,rim,text,pin});
    }
    // A compact orientation note occupies the unused corner of the net.
    const note=makeSVG('text',{x:388,y:430,class:'mm-net-note'});
    for(const [i,line] of ['All six faces, viewed from outside.','Face names stay fixed; stickers move.'].entries()) {
      const part=makeSVG('tspan',{x:388,dy:i?19:0});part.textContent=line;note.append(part);
    }
    this.elements.faces.append(note);
  }
  _bind() {
    this.elements.move.addEventListener('change',()=>{if(this.animation)return;this.localToken=this.elements.move.value;this.override=true;this._setAnalysis(this.localToken);this._render();});
    this.elements.execute.addEventListener('click',()=>{if(this.context.busy||this.animation)return;this.options.onExecute?.(this.currentToken,{guided:!this.override&&!!this.context.nextToken});});
    this.elements.follow.addEventListener('click',()=>{this.override=false;this._setAnalysis(this.context.nextToken||this.localToken);this._render();});
    this.elements.ids.addEventListener('click',()=>{this.showIds=!this.showIds;this._renderNet();this.elements.ids.setAttribute('aria-pressed',String(this.showIds));});
    this.elements.clear.addEventListener('click',()=>this.resetTracking());
    this.elements.slots.addEventListener('click',event=>{const node=event.target.closest('[data-slot]');if(node)this._selectSticker(node.dataset.slot);});
    this.elements.slots.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){const node=event.target.closest('[data-slot]');if(node){event.preventDefault();event.stopPropagation();this._selectSticker(node.dataset.slot);}}});
    this.elements.cycles.addEventListener('click',event=>{
      const button=event.target.closest('[data-cycle]');if(!button||this.animation||this.context.busy)return;
      this.trackedIndex=null;this.trackPath=[];this.options.onTrackChange?.(null);this.cycleIndex=Number(button.dataset.cycle);this._render();
      this.elements.cycles.querySelector(`[data-cycle="${this.cycleIndex}"]`)?.focus({preventScroll:true});
    });
    this.root.querySelector('.mm-demos').addEventListener('click',event=>{const button=event.target.closest('[data-demo]');if(button&&!this.context.busy)this.options.onRequestDemo?.(button.dataset.demo,button.dataset.demoName);});
  }
  _setAnalysis(token) {
    if(!token)token=this.localToken;
    if(token!==this.currentToken){this.currentToken=token;this.analysis=analyzePermutation(token);this.cycleIndex=defaultCycle(this.analysis);}
    this._followTrackedCycle();
  }
  _followTrackedCycle() {
    if(this.trackedIndex!==null&&this.state[this.trackedIndex]) {
      const position=slotId(this.state[this.trackedIndex]);
      this.cycleIndex=this.analysis.cycles.findIndex(cycle=>cycle.includes(position));
    }
  }
  _selectSticker(id) {
    if(this.animation||this.context.busy)return;
    const sticker=stateAtSlots(this.state)[id];
    if(this.trackedIndex===sticker.stickerIndex){this.resetTracking();return;}
    this.trackedIndex=sticker.stickerIndex;this.trackPath=[id];this._followTrackedCycle();
    this.options.onTrackChange?.(this.trackedIndex);this._render();
    this.elements.status.textContent=`Tracking the ${COLOR_NAMES[sticker.color]} sticker at ${id}.`;
  }
  setContext(context={}) {
    const previous=this.context;
    const changedStep=context.step!==undefined&&context.step!==previous.step;
    const changedSequence=context.sequence!==undefined&&context.sequence.join(' ')!==(previous.sequence||[]).join(' ');
    const changedMode=context.free!==undefined&&context.free!==previous.free;
    this.context={...previous,...context};
    if(changedStep||changedSequence||changedMode)this.override=false;
    if(this.animation){this._renderControls();return;}
    if(context.state){
      this.state=copyState(context.state);
      if(this.trackedIndex!==null){const position=slotId(this.state[this.trackedIndex]);if(this.trackPath.at(-1)!==position)this.trackPath=[position];}
    }
    this._setAnalysis(!this.override&&this.context.nextToken?this.context.nextToken:this.localToken);
    this._render();
  }
  beginTurn(token,beforeState) {
    this.state=copyState(beforeState);this._setAnalysis(token);
    this.animation={token,before:copyState(beforeState),progress:0,flyers:[]};
    this._render();
    const positions=stateAtSlots(this.state),cycle=new Set(this.analysis.cycles[this.cycleIndex]||[]);
    this.elements.flyers.replaceChildren();
    for(const source of SLOTS) {
      const destination=this.analysis.permutation[source.id];if(destination===source.id)continue;
      const sticker=positions[source.id],p=POINTS[source.id];
      const group=makeSVG('g',{transform:`translate(${p.x} ${p.y})`,class:`mm-flyer${cycle.has(source.id)?' in-cycle':''}${sticker.stickerIndex===this.trackedIndex?' tracked':''}`});
      group.append(makeSVG('rect',{x:-21,y:-21,width:42,height:42,rx:6,fill:COLORS[sticker.color]}));
      if(sticker.stickerIndex===this.trackedIndex)group.append(makeSVG('circle',{cx:12,cy:-12,r:4.5,class:'mm-pin'}));
      this.elements.flyers.append(group);this.animation.flyers.push({group,path:route(source.id,destination)});
    }
    this.elements.status.textContent=`Turning ${pretty(token)}. ${this.analysis.moved} stickers move.`;
  }
  setProgress(value) {
    if(!this.animation)return;
    const progress=Math.max(0,Math.min(1,Number(value)||0));this.animation.progress=progress;
    const shown=this.reducedMotion?(progress===1?1:0):progress;
    for(const flyer of this.animation.flyers){const p=onRoute(flyer.path,shown);flyer.group.setAttribute('transform',`translate(${p.x} ${p.y})`);}
  }
  finishTurn(afterState) {
    const token=this.animation?.token;this.animation=null;this.elements.flyers.replaceChildren();
    this.state=copyState(afterState);
    if(this.trackedIndex!==null&&token) {
      const current=slotId(this.state[this.trackedIndex]);this.trackPath.push(current);
      if(this.trackPath.length>17)this.trackPath=this.trackPath.slice(-17);
    }
    if(token)this.localToken=token;
    this._followTrackedCycle();this._render();
  }
  cancelTurn(currentState) {
    this.animation=null;this.elements.flyers.replaceChildren();if(currentState)this.state=copyState(currentState);
    this._setAnalysis(!this.override&&this.context.nextToken?this.context.nextToken:this.localToken);this._render();
  }
  resetTracking() {
    this.trackedIndex=null;this.trackPath=[];this.options.onTrackChange?.(null);
    this.cycleIndex=defaultCycle(this.analysis);this._render();
  }
  resize() { /* SVG scales with its container. */ }
  _render() {this._renderControls();this._renderNet();this._renderDetails();}
  _renderControls() {
    const busy=!!this.animation||this.context.busy,guided=!this.override&&!!this.context.nextToken;
    const title=this.animation?'Turning':guided?(this.context.nextLabel||'Next move'):'Explore';
    this.elements.mode.innerHTML=`${esc(title)} <strong>${esc(pretty(this.currentToken))}</strong>`;
    this.elements.move.value=this.currentToken;
    this.elements.execute.innerHTML=`${guided?'Next move':'Turn'} ${esc(pretty(this.currentToken))} <span aria-hidden="true">→</span>`;
    this.elements.execute.title=moveInfo(this.currentToken);this.elements.execute.disabled=busy;
    this.elements.move.disabled=busy;this.elements.follow.hidden=!this.override||!this.context.nextToken;this.elements.follow.disabled=busy;
    this.elements.clear.disabled=busy;
    this.root.querySelectorAll('[data-demo]').forEach(button=>button.disabled=busy||!this.options.onRequestDemo);
  }
  _renderNet() {
    const positions=stateAtSlots(this.state),cycle=new Set(this.analysis.cycles[this.cycleIndex]||[]);
    const tracked=this.trackedIndex===null?null:slotId(this.state[this.trackedIndex]);
    for(const face of FACES) {
      const color=COLOR_NAMES[positions[face+'5'].color];
      this.faceLabels.get(face).textContent=`${face} · ${FACE_NAMES[face]} · ${color}`;
    }
    for(const slot of SLOTS) {
      const node=this.nodes.get(slot.id),sticker=positions[slot.id],isTracked=slot.id===tracked,moved=this.analysis.permutation[slot.id]!==slot.id;
      node.rect.setAttribute('fill',COLORS[sticker.color]);
      node.group.classList.toggle('in-cycle',cycle.has(slot.id));node.group.classList.toggle('tracked',isTracked);
      node.group.classList.toggle('mm-vacated',!!this.animation&&moved);
      node.text.textContent=this.showIds||cycle.has(slot.id)||isTracked?slot.id:'';
      node.pin.style.display=isTracked?'':'none';
      node.group.setAttribute('aria-label',`${COLOR_NAMES[sticker.color]} sticker at ${slot.id}, ${FACE_NAMES[slot.face]} face${isTracked?', tracking this sticker':''}. ${moved?`After ${pretty(this.currentToken)} it goes to ${this.analysis.permutation[slot.id]}.`:'It stays here for this turn.'}`);
      node.group.setAttribute('aria-pressed',String(isTracked));
      node.group.setAttribute('aria-disabled',String(!!this.animation||!!this.context.busy));
    }
    const arrows=[];
    for(const source of cycle) {
      const path=arrowPath(route(source,this.analysis.permutation[source]));
      arrows.push(makeSVG('path',{d:path,class:'mm-arrow-halo'}));
      arrows.push(makeSVG('path',{d:path,class:'mm-arrow','marker-end':`url(#mm-arrow-${this.id})`}));
    }
    this.elements.arrows.replaceChildren(...arrows);
  }
  _renderDetails() {
    const {cycles,moved,fixed,order}=this.analysis,cycle=cycles[this.cycleIndex]||[];
    this.elements.stats.innerHTML=`<strong>${moved}</strong> move <span>·</span> <strong>${fixed}</strong> stay <span>·</span> <strong>${cycles.length}</strong> cycles`;
    this.elements.cycles.innerHTML=cycles.map((item,index)=>`<button data-cycle="${index}" aria-pressed="${index===this.cycleIndex}"${this.animation||this.context.busy?' disabled':''}>Cycle ${index+1}<span>${item.length}</span></button>`).join('');
    this.root.querySelector('.mm-key').innerHTML=cycle.length?'<i></i> One cycle highlighted':'<i></i> Tracked position stays';
    this.elements['cycle-title'].textContent=cycle.length?`${cycle.length} positions, one loop`:'This sticker stays put';
    this.elements.repeat.textContent=`${pretty(this.currentToken)} × ${order} returns every sticker`;
    this.elements['cycle-path'].innerHTML=cycle.length?[...cycle,cycle[0]].map((position,index)=>`${index?'<span class="mm-chain-arrow" aria-hidden="true">→</span>':''}<span class="mm-chain-node">${position}</span>`).join(''):'<span class="mm-fixed-mark">●</span> A fixed position';
    this.elements['cycle-description'].textContent=cycle.length?`Each ${pretty(this.currentToken)} moves a sticker one arrow along this cycle.`:`The selected position does not move during ${pretty(this.currentToken)}. Pick another sticker or cycle to see movement.`;
    if(this.trackedIndex!==null) {
      const sticker=this.state[this.trackedIndex],position=slotId(sticker),destination=this.analysis.permutation[position];
      this.elements['tracking-title'].innerHTML=`<i style="background:${COLORS[sticker.c]}"></i>Tracking ${esc(COLOR_NAMES[sticker.c])} · now at ${position}`;
      const routeText=this.trackPath.length>1?`Completed turns: ${this.trackPath.join(' → ')}. `:'';
      this.elements['tracking-detail'].textContent=routeText+(destination===position?`${pretty(this.currentToken)} leaves this sticker at ${position}.`:`Next ${pretty(this.currentToken)}: ${position} → ${destination}.`);
      this.elements.tracking.classList.add('has-selection');this.elements.clear.hidden=false;
    } else {
      this.elements['tracking-title'].textContent='Pick a sticker to track';
      this.elements['tracking-detail'].textContent='Its ring follows that exact sticker, even beside another of the same color.';
      this.elements.tracking.classList.remove('has-selection');this.elements.clear.hidden=true;
    }
  }
}
