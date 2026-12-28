let data={years:[],ideas:[]},tab='C',path=[],db;
const app=document.getElementById('app');
const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n};
const store=m=>db.transaction('s',m).objectStore('s');
const save=()=>{const r=store('readwrite').put(data,'data');r.transaction.onerror=()=>alert('Could not save. Is the phone storage full?')};
const update=()=>{save();draw()};
const drop=(list,i)=>{if(confirm('Delete this? It cannot be undone.')){list.splice(i,1);update()}};
const addBtn=(label,fn)=>el('p',{},el('button',{textContent:label,onclick:fn}));
function ask(label,fn){const v=prompt(label);if(v&&v.trim()){fn(v.trim());update()}}
function folder(list,label,make){
  list.forEach((item,i)=>app.append(el('div',{className:'row'},
    el('button',{className:'open',textContent:item.name,onclick:()=>{path.push(item);draw()}}),
    el('button',{className:'x',textContent:'✕',ariaLabel:'Delete',onclick:()=>drop(list,i)}))));
  app.append(addBtn('Add '+label,()=>ask('Name of the '+label,name=>list.push({name,...make()}))));
}
function checklist(title,list){
  app.append(el('h2',{textContent:title}));
  list.forEach((it,i)=>app.append(el('div',{className:'row'},
    el('input',{type:'checkbox',checked:it.done,onchange:e=>{it.done=e.target.checked;save()}}),
    el('span',{className:'open',textContent:it.text}),
    el('button',{className:'x',textContent:'✕',ariaLabel:'Delete',onclick:()=>drop(list,i)}))));
  app.append(addBtn('Add item',()=>ask(title,text=>list.push({text}))));
}
async function shrink(file){
  const img=new Image();img.src=URL.createObjectURL(file);await img.decode();
  const s=Math.min(1,1400/Math.max(img.width,img.height));
  const c=el('canvas',{width:img.width*s,height:img.height*s});
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  URL.revokeObjectURL(img.src);return c.toDataURL('image/jpeg',.82);
}
const picker=(label,accept,multiple,fn)=>el('label',{className:'btn'},label,el('input',{type:'file',accept,multiple,hidden:true,onchange:e=>fn([...e.target.files])}));
const photoPicker=list=>picker('Add photos','image/*',true,async files=>{for(const f of files)list.push(await shrink(f));update()});
const photos=list=>el('div',{className:'grid'},...list.map((src,i)=>el('div',{},el('img',{src,alt:'Photo'}),el('button',{className:'x',textContent:'Delete',onclick:()=>drop(list,i)}))));
const note=(obj,key,ph)=>el('textarea',{value:obj[key]||'',placeholder:ph,oninput:e=>{obj[key]=e.target.value;save()}});
function draw(){
  app.replaceChildren();
  for(const t of 'CIB')document.getElementById('tab'+t).className=t===tab?'on':'';
  if(tab==='I'){
    app.append(el('h1',{textContent:'Ideas'}),
      addBtn('Add sticky note',()=>{data.ideas.unshift({text:''});update()}),
      photoPicker(data.photos||=[]),
      el('div',{className:'grid'},...data.ideas.map((n,i)=>el('div',{className:'sticky'},note(n,'text','Idea'),el('button',{className:'x',textContent:'Delete',onclick:()=>drop(data.ideas,i)})))),
      photos(data.photos));
  }else if(tab==='B'){
    app.append(el('h1',{textContent:'Backup'}),el('p',{textContent:'Your content is stored only on this phone. Save a backup regularly, for example to iCloud Drive.'}),
      addBtn('Save backup',backup),
      picker('Restore backup','.json',false,async([f])=>{try{const d=JSON.parse(await f.text());if(!Array.isArray(d.years)||!Array.isArray(d.ideas))throw 0;if(confirm('Replace everything in the app with this backup?')){data=d;path=[];update()}}catch{alert('This is not an Atelier backup file.')}}));
  }else{
    const cur=path.at(-1);
    if(cur)app.append(el('button',{textContent:'Back',onclick:()=>{path.pop();draw()}}));
    app.append(el('h1',{textContent:cur?cur.name:'Collections'}));
    if(path.length===0)folder(data.years,'year',()=>({items:[]}));
    else if(path.length===1)folder(cur.items,'collection',()=>({items:[]}));
    else if(path.length===2)folder(cur.items,'outfit',()=>({notes:'',shopping:[],fabrics:[],stock:[],photos:[]}));
    else{
      app.append(el('h2',{textContent:'Notes'}),note(cur,'notes','Fit, construction, details'));
      checklist('Shopping list',cur.shopping);checklist('Fabrics',cur.fabrics);checklist('Inventory stock',cur.stock);
      app.append(el('h2',{textContent:'Pictures'}),photos(cur.photos),photoPicker(cur.photos));
    }
  }
}
async function backup(){
  const file=new File([JSON.stringify(data)],'atelier-backup-'+new Date().toISOString().slice(0,10)+'.json',{type:'application/json'});
  if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file]})}catch{}return}
  el('a',{href:URL.createObjectURL(file),download:file.name}).click();
}
for(const t of 'CIB')document.getElementById('tab'+t).onclick=()=>{tab=t;path=[];draw()};
const open=indexedDB.open('atelier',1);
open.onupgradeneeded=()=>open.result.createObjectStore('s');
open.onsuccess=()=>{db=open.result;const r=store('readonly').get('data');r.onsuccess=()=>{data=r.result||data;data.photos||=[];draw()}};
open.onerror=()=>app.textContent='Storage is not available. Open the app outside private browsing.';
navigator.storage?.persist?.();
navigator.serviceWorker?.register('sw.js');
