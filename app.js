let line=null,data={v:2,years:[],boards:[],inventory:[]},db,tab='Collections',path=[],sub='Notes',open=null,timer,held=false;
const $=s=>document.querySelector(s),app=$('#app');
function h(tag,p={},...k){const n=Object.assign(document.createElement(tag),p);n.append(...k.flat().filter(Boolean));return n}
const btn=(t,fn,c='')=>h('button',{textContent:t,className:c,onclick:fn});
const flush=()=>{clearTimeout(timer);timer=null;const t=db.transaction('s','readwrite');t.objectStore('s').put(data,'v2');t.onerror=()=>alert('Could not save. Is the storage full?')};
const save=()=>{clearTimeout(timer);timer=setTimeout(flush,400)};
const update=()=>{save();draw()};
document.addEventListener('touchstart',()=>{},{passive:true});
addEventListener('visibilitychange',()=>timer&&flush());
function hold(n,fn){let t,x,y;n.classList.add('hold');const stop=()=>clearTimeout(t);
 n.addEventListener('pointerdown',e=>{e.stopPropagation();held=false;x=e.clientX;y=e.clientY;t=setTimeout(()=>{held=true;fn()},550)});
 n.addEventListener('pointermove',e=>Math.hypot(e.clientX-x,e.clientY-y)>10&&stop());
 n.addEventListener('pointerup',stop);n.addEventListener('pointercancel',stop);
 n.addEventListener('click',e=>{if(held){e.preventDefault();e.stopPropagation();held=false}},true);return n}
function sheet(actions){const o=h('div',{className:'over'});const born=Date.now();
 for(const [t,fn] of [...actions,['Cancel',()=>{}]])o.append(btn(t,()=>{if(Date.now()-born<400)return;o.remove();fn()}));document.body.append(o)}
const ask=(label,old,fn)=>{const v=prompt(label,old);if(v&&v.trim()){fn(v.trim());update()}};
const remove=(list,x)=>{if(confirm('Delete this? It cannot be undone.')){list.splice(list.indexOf(x),1);update()}};
const menu=(list,x,extra=[])=>()=>sheet([...extra,...('name' in x?[['Change Name',()=>ask('New name',x.name,v=>x.name=v)]]:[]),['Delete',()=>remove(list,x)]]);
async function shrink(f){const i=new Image();i.src=URL.createObjectURL(f);await i.decode();const s=Math.min(1,1200/Math.max(i.width,i.height));const c=h('canvas',{width:i.width*s,height:i.height*s});c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(i.src);return{src:c.toDataURL('image/jpeg',.8),w:c.width,h:c.height}}
function pick(fn,multiple){h('input',{type:'file',accept:'image/*',multiple,onchange:async e=>{for(const f of e.target.files)fn(await shrink(f));update()}}).click()}
const photo=(o,c='')=>{const n=o.img?h('img',{src:o.img,className:'thumb '+c}):h('div',{className:'thumb '+c,textContent:'+'});n.onclick=()=>o.img?view(o.img):pick(p=>o.img=p.src);return n};
const view=src=>{const o=h('div',{className:'over',onclick:()=>o.remove()},h('img',{src}),btn('Close'));document.body.append(o)};
const field=(o,key,ph,tag='textarea',cls='field',rows=3)=>{const n=h(tag,{className:cls,placeholder:ph,value:o[key]||'',oninput:()=>{o[key]=n.value;save()}});if(tag==='textarea')n.rows=rows;return n};
const fab=fn=>app.append(btn('+',fn,'fab'));
const go=x=>{path.push(x);sub='Notes';draw();scrollTo(0,0)};
const newLook=name=>({name,desc:'',notes:'',pictures:[],research:[],shopping:[],fabrics:[],garments:[]});
// hold, then move = drag; hold and release = menu
function dragger(n,onDrop,onMenu){let t,x,y,lift=false,ghost=null,done=false;n.classList.add('hold');
 const end=()=>{clearTimeout(t);lift=false;n.classList.remove('lift');ghost?.remove();ghost=null};
 n.addEventListener('pointerdown',e=>{e.stopPropagation();x=e.clientX;y=e.clientY;done=false;t=setTimeout(()=>{lift=true;n.classList.add('lift')},300)});
 n.addEventListener('touchmove',e=>lift&&e.preventDefault(),{passive:false});
 n.addEventListener('pointermove',e=>{const far=Math.hypot(e.clientX-x,e.clientY-y)>8;if(!lift){if(far)clearTimeout(t);return}
  if(!ghost){if(!far)return;ghost=n.cloneNode(true);ghost.classList.remove('lift');ghost.classList.add('drag');ghost.style.width=n.offsetWidth+'px';document.body.append(ghost)}
  ghost.style.left=e.clientX-n.offsetWidth/2+'px';ghost.style.top=e.clientY-n.offsetHeight/2+'px'});
 n.addEventListener('pointerup',e=>{const was=lift,moved=!!ghost;end();if(!was)return;done=true;if(moved)onDrop(e.clientX,e.clientY);else onMenu?.()});
 n.addEventListener('pointercancel',end);
 n.addEventListener('contextmenu',e=>e.preventDefault());
 n.addEventListener('click',e=>{if(done){e.stopPropagation();e.preventDefault();done=false}},true);return n}
// move garment g to the spot under the finger; lists are the allowed target containers
function place2(g,from,x,y,boxes){const hit=document.elementFromPoint(x,y),box=hit?.closest('.drop');if(!box||!boxes.includes(box))return false;
 const over=hit.closest('.gar'),to=box.list;if(over?.g===g)return false;
 from.splice(from.indexOf(g),1);let i=to.length;
 if(over){const r=over.getBoundingClientRect();i=to.indexOf(over.g)+(y>r.top+r.height/2?1:0)}
 to.splice(i,0,g);return true}
function lineup(){
 const {looks,draft}=line,changed=()=>draft.some((d,i)=>d.length!==looks[i].garments.length||d.some((g,j)=>g!==looks[i].garments[j]));
 const leave=()=>{line=null;draw()};
 app.append(btn('‹ Done',()=>changed()?sheet([['Apply changes to Collections',()=>{looks.forEach((l,i)=>l.garments=draft[i]);save();leave()}],['Discard changes',leave]]):leave(),'back'),
  h('h1',{textContent:'Lineup'}));
 const boxes=[],grid=h('div',{className:'lineup'});
 looks.forEach((l,i)=>{const col=h('div',{className:'col drop'},h('b',{textContent:l.name}));col.list=draft[i];boxes.push(col);
  for(const g of draft[i]){const p=h('div',{className:'piece gar'},g.img?h('img',{src:g.img,alt:g.name}):g.name);p.g=g;
   col.append(dragger(p,(x,y)=>{if(place2(g,draft[i],x,y,boxes))draw()}))}
  grid.append(col)});
 app.append(looks.length?grid:h('p',{textContent:'Add some looks first.'}));
}
function draw(){
 app.replaceChildren();$('#board')?.remove();$('nav').style.display=line?'none':'flex';
 if(line)return lineup();
 $('nav').replaceChildren(...['Collections','Boards','Inventory','Backup'].map(t=>btn(t,()=>{tab=t;path=[];draw()},t===tab?'on':'')));
 if(path.length&&tab!=='Boards')app.append(btn('‹ Back',()=>{path.pop();draw()},'back'));
 if(tab==='Boards')return path.length?board(path[0]):boards();
 if(tab==='Inventory')return inventory();
 if(tab==='Backup')return backupPage();
 const cur=path.at(-1);
 if(path.length>=3)return detail(cur);
 app.append(h('h1',{textContent:'Collections'}),h('h2',{textContent:['Year',cur?.name,'Looks'][path.length]}));
 if(path.length<2){const list=cur?cur.items:data.years,label=cur?'Project':'Year';
  for(const x of list)app.append(hold(btn(x.name,()=>go(x),'card'),menu(list,x)));
  return fab(()=>ask(label+' name','',name=>list.push({name,items:[]})))}
 app.append(btn('Lineup',()=>{line={looks:cur.items,draft:cur.items.map(l=>[...l.garments])};draw();scrollTo(0,0)},'back undo'));
 for(const look of cur.items){const card=h('div',{className:'card'},btn(look.name,()=>{open=open===look?null:look;draw()},'solidless'));
  card.firstChild.style.cssText='width:100%;font-weight:700;padding:6px';
  hold(card,menu(cur.items,look));
  if(open===look){card.append(btn('Access full Look',()=>go(look),'solid'));
   card.classList.add('drop');card.list=look.garments;
   for(const g of look.garments){const row=h('div',{className:'card line gar',onclick:()=>go(g)},g.img?h('img',{src:g.img,className:'thumb',draggable:false}):h('div',{className:'thumb',textContent:'+'}),h('div',{textContent:g.name}));row.g=g;
    card.append(dragger(row,(x,y)=>{if(place2(g,look.garments,x,y,[card]))update()},menu(look.garments,g)))}
   card.append(h('div',{className:'card ghost line',onclick:()=>ask('Garment name, e.g. Jacket','',n=>look.garments.push(newLook(n)))},h('div',{className:'thumb',textContent:'+'}),h('div',{textContent:'Add garment…'})))}
  app.append(card)}
 fab(()=>ask('Look name','#'+(cur.items.length+1),name=>cur.items.push(newLook(name))));
}
function detail(x){
 const cover=hold(photo(x,'cover'),()=>sheet([['Change Photo',()=>pick(p=>x.img=p.src)]]));
 app.append(h('div',{className:'head'},cover,h('div',{},h('h1',{textContent:x.name,style:'font-size:26px;margin-bottom:8px'}),field(x,'desc','Add Description…','textarea','field',5))),
  h('div',{className:'tabs'},['Notes','Pictures','Research','Shopping List','Fabrics and Trims'].map(t=>btn(t,()=>{sub=t;draw()},t===sub?'on':''))));
 const addPics=list=>pick(p=>list.push({img:p.src}),true);
 const tile=(list,i)=>hold(i.img?h('img',{src:i.img,onclick:()=>view(i.img)}):h('div',{className:'sticky'},field(i,'text','Note…','textarea','',5)),menu(list,i));
 if(sub==='Notes')app.append(field(x,'notes','Add Notes…','textarea','paper'));
 else if(sub==='Pictures'){app.append(h('div',{className:'grid'},x.pictures.map(i=>tile(x.pictures,i))));fab(()=>addPics(x.pictures))}
 else if(sub==='Research'){app.append(h('div',{className:'grid'},x.research.map(i=>tile(x.research,i))));fab(()=>sheet([['Add Picture',()=>addPics(x.research)],['Add Sticky Note',()=>{x.research.push({text:''});update()}]]))}
 else if(sub==='Shopping List'){const list=x.shopping;
  const add=at=>{list.splice(at,0,{text:''});update();app.querySelectorAll('.item input')[at].focus()};
  if(!list.length)list.push({text:''});
  const paper=h('div',{className:'paper',onclick:e=>{if(e.target!==paper)return;if(list.at(-1).text)add(list.length);else[...paper.querySelectorAll('input')].at(-1).focus()}},list.map((i,n)=>{const inp=field(i,'text',n?'':'Start typing…','input','');inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();add(n+1)}if(e.key==='Backspace'&&!inp.value&&list.length>1){e.preventDefault();list.splice(n,1);update();app.querySelectorAll('.item input')[Math.max(0,n-1)].focus()}};
   return hold(h('div',{className:'item'},btn(i.done?'✓':'',()=>{i.done=!i.done;update()},i.done?'done':''),inp),menu(list,i))}));
  app.append(paper)}
 else{for(const i of x.fabrics)app.append(hold(h('div',{className:'card line'},photo(i),h('div',{},field(i,'desc','Add Description…'))),menu(x.fabrics,i,[['Change Photo',()=>pick(p=>i.img=p.src)]])));
  app.append(h('div',{className:'card ghost line',onclick:()=>{x.fabrics.push({desc:''});update()}},h('div',{className:'thumb',textContent:'+'}),h('div',{textContent:'Add fabric or trim'})))}
}
function inventory(){
 app.append(h('h1',{textContent:'Inventory',style:'margin-bottom:24px'}));const L=data.inventory;
 for(const i of L){const q=field(i,'qty','_','input','field');q.inputMode='decimal';q.style.cssText='width:70px;text-align:center;background:#ddd;padding:4px';
  const name=field(i,'title','Add Description','input','field');
  app.append(hold(h('div',{className:'card line'},photo(i),h('div',{},name,h('p',{},'Quantity ',q))),menu(L,i,[['Edit',()=>name.focus()],['Change Photo',()=>pick(p=>i.img=p.src)]])))}
 app.append(h('div',{className:'card ghost line',onclick:()=>{L.push({title:'',qty:''});update()}},h('div',{className:'thumb',textContent:'+'}),h('div',{textContent:'Add item'})));
}
function boards(){
 const grid=h('div',{className:'boards'}),search=h('input',{className:'field',type:'search',placeholder:'Search'});
 const fill=()=>grid.replaceChildren(...data.boards.filter(b=>b.name.toLowerCase().includes(search.value.toLowerCase())).map(b=>{const w=world(b);
  return hold(h('div',{className:'card',onclick:()=>{path=[b];draw()}},h('div',{className:'prev'},w),h('p',{textContent:b.name})),menu(data.boards,b))}));
 const fit=()=>grid.querySelectorAll('.prev').forEach(p=>{const s=Math.min(p.clientWidth/1000,p.clientHeight/1500);p.firstChild.style.transform=`translate(${(p.clientWidth-1000*s)/2}px,0) scale(${s})`});
 search.oninput=()=>{fill();fit()};app.append(h('h1',{textContent:'Boards',style:'margin-bottom:20px'}),search,grid);fill();fit();
 fab(()=>ask('Board name','Untitled',name=>data.boards.push({name,items:[]})));
}
function node(o){
 const n=h('div',{className:'obj '+o.type});n.o=o;place(n);
 if(o.type==='image')n.append(h('img',{src:o.src}));
 else if(o.type==='draw'){const line=(c,w,cls)=>`<polyline class="${cls}" points="${o.pts.map(p=>p.map(Number).join()).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  n.innerHTML=`<svg viewBox="0 0 ${+o.vw} ${+o.vh}" preserveAspectRatio="none">${line('#111',6,'')}${line('transparent',48,'hit')}</svg>`}
 else{const t=h('textarea',{value:o.text,placeholder:'Text',oninput:()=>{o.text=t.value;save()}});if(o.type==='sticky')t.style.background='#ffe77a';n.append(t)}
 return n}
function place(n){const o=n.o;Object.assign(n.style,{left:o.x+'px',top:o.y+'px',width:o.w+'px',height:o.h+'px'})}
const world=b=>h('div',{className:'world'},b.items.map(node));
function board(b){
 const base=Math.min((innerWidth-24)/1000,(innerHeight-180)/1500),v=b.cam||={s:base,x:(innerWidth-1000*base)/2,y:80},w=world(b),el=h('div',{id:'board'},w),hist=[],pts=new Map();
 let pen=false,sel=null,act=null;
 const del=h('button',{className:'handle',textContent:'✕'}),size=h('button',{className:'handle',textContent:'⤡'}),zoom=h('div',{className:'zoom'});
 const clamp=(n,a,z)=>Math.min(z,Math.max(a,n));
 const fitIn=o=>{o.x=clamp(o.x,-o.w/2,1000-o.w/2);o.y=clamp(o.y,-o.h/2,1500-o.h/2)};
 b.items.forEach(fitIn);w.replaceChildren(...b.items.map(node));
 const handles=()=>{del.hidden=size.hidden=!sel;if(!sel)return;const o=sel.o;
  const set=(n,x,y)=>Object.assign(n.style,{left:clamp(v.x+x*v.s-18,4,innerWidth-40)+'px',top:clamp(v.y+y*v.s-18,90,innerHeight-130)+'px'});set(del,o.x,o.y);set(size,o.x+o.w,o.y+o.h)};
 const move=()=>{v.x=clamp(v.x,80-1000*v.s,innerWidth-80);v.y=clamp(v.y,120-1500*v.s,innerHeight-160);w.style.transform=`translate(${v.x}px,${v.y}px) scale(${v.s})`;zoom.textContent=Math.round(v.s/base*100)+' %';handles()};
 const snap=()=>{hist.push(b.items.map(o=>({...o})));if(hist.length>30)hist.shift()};
 const select=n=>{if(sel&&sel!==n){sel.classList.remove('sel','edit');sel.querySelector('textarea')?.blur()}n?.classList.add('sel');sel=n;handles()};
 const at=(x,y)=>[(x-v.x)/v.s,(y-v.y)/v.s];
 function add(o){snap();const [x,y]=at(innerWidth/2,innerHeight/2);Object.assign(o,{x:x-o.w/2,y:y-o.h/2});fitIn(o);b.items.push(o);const n=node(o);w.append(n);pen=false;tools();select(n);save();return n}
 const write=type=>{const n=add({type,text:'',w:type==='sticky'?300:420,h:type==='sticky'?300:130});n.classList.add('edit');n.querySelector('textarea').focus()};
 const bar=h('div',{className:'tools'});
 function tools(){bar.replaceChildren(btn('✏️ Draw',()=>{pen=!pen;select(null);tools()},pen?'on':''),btn('Text',()=>write('text')),btn('Sticky',()=>write('sticky')),
  btn('Picture',()=>h('input',{type:'file',accept:'image/*',onchange:async e=>{const p=await shrink(e.target.files[0]);add({type:'image',src:p.src,w:420,h:420*p.h/p.w})}}).click()))}
 tools();
 del.onclick=()=>{if(!sel)return;snap();b.items.splice(b.items.indexOf(sel.o),1);sel.remove();sel=null;act=null;pts.clear();handles();save()};
 el.onpointerdown=e=>{
  if(e.isPrimary){pts.clear();act=null}
  if(e.target.closest('.tools,button:not(.handle)')||e.target===del||e.target.closest('.edit textarea'))return;
  e.preventDefault();el.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size===2){act?.line?.remove();const [p,q]=[...pts.values()];act={pinch:Math.hypot(p[0]-q[0],p[1]-q[1]),s:v.s,c:at((p[0]+q[0])/2,(p[1]+q[1])/2)};return}
  const start={px:e.clientX,py:e.clientY};
  if(pen){const line=document.createElementNS('http://www.w3.org/2000/svg','svg');line.style.cssText='position:absolute;overflow:visible;width:1px;height:1px';line.innerHTML='<path fill="none" stroke="#111" stroke-width="6"/>';w.append(line);act={line,pts:[at(e.clientX,e.clientY)]};return}
  const n=e.target===size?sel:e.target.closest('.obj');
  if(n){const again=sel===n;select(n);act={...start,n,again,o:{...n.o},size:e.target===size}}
  else{select(null);act={...start,pan:{...v}}}
 };
 el.onpointermove=e=>{
  if(!pts.has(e.pointerId)||!act)return;pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(act.pinch){const [p,q]=[...pts.values()];if(!q)return;v.s=Math.min(base*6,Math.max(base*.7,act.s*Math.hypot(p[0]-q[0],p[1]-q[1])/act.pinch));v.x=(p[0]+q[0])/2-act.c[0]*v.s;v.y=(p[1]+q[1])/2-act.c[1]*v.s;move();return}
  if(act.line){act.pts.push(at(e.clientX,e.clientY));act.line.firstChild.setAttribute('d','M'+act.pts.join('L'));return}
  const dx=e.clientX-act.px,dy=e.clientY-act.py;
  if(act.pan){v.x=act.pan.x+dx;v.y=act.pan.y+dy;move();return}
  if(!act.moved){if(Math.hypot(dx,dy)<6)return;act.moved=true;snap()}
  const o=act.n.o;
  if(act.size){o.w=Math.max(50,act.o.w+dx/v.s);o.h=Math.max(40,o.w*act.o.h/act.o.w)}else{o.x=act.o.x+dx/v.s;o.y=act.o.y+dy/v.s}
  fitIn(o);place(act.n);handles()};
 el.onpointerup=el.onpointercancel=e=>{
  if(!pts.delete(e.pointerId)||!act)return;
  if(act.line){const p=act.pts;act.line.remove();if(p.length>1){const xs=p.map(a=>a[0]),ys=p.map(a=>a[1]),x=Math.min(...xs),y=Math.min(...ys),W=Math.max(8,Math.max(...xs)-x),H=Math.max(8,Math.max(...ys)-y);
    snap();const o={type:'draw',x,y,w:W,h:H,vw:W,vh:H,pts:p.map(a=>[+(a[0]-x).toFixed(1),+(a[1]-y).toFixed(1)])};b.items.push(o);w.append(node(o))}}
  else if(act.n&&act.again&&!act.moved&&!act.size){const t=act.n.querySelector('textarea');if(t){act.n.classList.add('edit');t.focus()}}
  act=null;save()};
 el.append(btn('‹ Boards',()=>{path=[];draw()},'back'),btn('↶ Undo',()=>{const s=hist.pop();if(s){b.items=s;sel=null;w.replaceChildren(...s.map(node));handles();save()}},'back undo'),zoom,del,size,bar);move();
 document.body.append(el);
}
function backupPage(){
 app.append(h('h1',{textContent:'Backup'}),h('p',{textContent:'Your content is stored only on this phone. Save a backup regularly, for example to iCloud Drive.'}),
  btn('Save Backup',async()=>{const f=new File([JSON.stringify(data)],'atelier-backup-'+new Date().toISOString().slice(0,10)+'.json',{type:'application/json'});
   if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch{}return}h('a',{href:URL.createObjectURL(f),download:f.name}).click()},'solid'),
  btn('Restore Backup',()=>h('input',{type:'file',accept:'.json',onchange:async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(d.v!==2||![d.years,d.boards,d.inventory].every(Array.isArray))throw 0;if(confirm('Replace everything with this backup?')){data=d;path=[];update()}}catch{alert('This is not an Atelier backup file.')}}}).click(),'card'));
}
const req=indexedDB.open('atelier',1);
req.onupgradeneeded=()=>req.result.createObjectStore('s');
req.onsuccess=()=>{db=req.result;const r=db.transaction('s').objectStore('s').get('v2');r.onsuccess=()=>{data=r.result||data;draw()}};
req.onerror=()=>app.textContent='Storage is not available.';
navigator.storage?.persist?.();navigator.serviceWorker?.register('sw.js');
