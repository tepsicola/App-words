const $=i=>document.getElementById(i);
const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
const F=[['needs','საჭიროებები','help'],['family','ოჯახი','baby'],['animals','ცხოველები','cow'],['food','საჭმელი','food'],['fruit','ხილი','apple'],['clothes','ტანსაცმელი','shirt'],['home','სახლი','house']];
const W={needs:'მინდა:want,კიდევ:more,არა:no,ტუალეტი:toilet,დამეხმარე:help,კი:yes,წყალი:water,საჭმელი:food,მტკივა:hurt',family:'დედა:woman,მამა:man,ბებია:woman,ბაბუა:man,ბავშვი:baby',animals:'ძროხა:cow,ძაღლი:dog,კატა:cat,ცხენი:horse,ღორი:pig,ცხვარი:sheep,იხვი:duck,ქათამი:chicken',food:'პური:bread,რძე:milk,კვერცხი:egg,ყველი:cheese,წვნიანი:food,წყალი:water',fruit:'ვაშლი:apple,ბანანი:banana,ყურძენი:grapes,საზამთრო:melon,მსხალი:pear,ბალი:cherry,ფორთოხალი:orange',clothes:'მაისური:shirt,შარვალი:pants,ფეხსაცმელი:shoe,წინდა:sock,კაბა:dress',home:'სახლი:house,საწოლი:bed,სკამი:chair,მაგიდა:table,კარი:door,ტელევიზორი:tv'};
const starter=()=>({folders:F.map(f=>({id:f[0],name:f[1],icon:f[2]})),cards:Object.entries(W).flatMap(([f,l])=>l.split(',').map((x,i)=>{const[word,icon]=x.split(':');return{id:f+i,word,icon,folder:f}}))});
let data=starter(),db=null,canSave=true,here=null,editing=false,game=null,cur=null,isFolder=false,recorder=null,audio=null,timer=null,armed=false;
const say=t=>$('msg').textContent=t;
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
function merge(d,old){
 for(const c of old){const{owner,emoji,...x}=c;
  const same=d.cards.find(a=>a.id===x.id)||d.cards.find(a=>a.word===x.word&&!a.img&&!a.audio);
  if(same){if(x.img)same.img=x.img;if(x.audio)same.audio=x.audio;if(x.folder){same.word=x.word;same.folder=x.folder}}
  else if(x.img||x.audio||x.id[0]==='c'){if(!x.folder){x.folder='mine';if(!d.folders.some(f=>f.id==='mine'))d.folders.push({id:'mine',name:'ჩემი ბარათები',icon:'folder'})}d.cards.push(x)}}
}
async function load(){try{const r=indexedDB.open('sityvebi',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');db=await req(r);const get=k=>req(db.transaction('s').objectStore('s').get(k));const d=await get('data');if(d)data=d;else{const old=await get('cards');if(old){merge(data,old);persist()}}}catch(e){canSave=false;say('შენახვა ვერ ხერხდება.')}draw()}
function persist(){if(!canSave)return;try{const t=db.transaction('s','readwrite');t.objectStore('s').put(data,'data');t.onerror=t.onabort=()=>say('ვერ შეინახა.')}catch(e){say('ვერ შეინახა.')}}
function sound(src){if(audio)audio.pause();if(!src)return;audio=new Audio(src);audio.play().catch(()=>say('ხმა ვერ დაუკრა.'))}
function pic(o){const d=el('div',null,'pic');if(o.img||o.pic){const i=el('img');i.src=o.img||o.pic;i.alt='';d.append(i)}else d.innerHTML=ICONS[o.icon]||ICONS.folder;return d}
function tile(o,cls){const b=el('button',null,'tile '+(cls||''));b.append(pic(o),el('span',o.word||o.name));return b}
function show(c){const t=tile(c);$('big').replaceChildren(t);$('big').hidden=false;sound(c.audio);say(c.audio?'':'ხმა ჯერ არ არის ჩაწერილი.');clearTimeout(timer);timer=setTimeout(()=>$('big').hidden=true,2000)}
$('big').onclick=()=>$('big').hidden=true;
const list=()=>here?data.cards.filter(c=>c.folder===here):data.folders;
function move(arr,o,step){const items=list(),j=items[items.indexOf(o)+step];if(!j)return;const a=arr.indexOf(o),b=arr.indexOf(j);[arr[a],arr[b]]=[arr[b],arr[a]];persist();draw()}
function wrap(t,o,arr,folder){if(!editing)return t;const w=el('div'),bar=el('div',null,'tools');w.append(t,bar);[['◀',()=>move(arr,o,-1)],['✎',()=>form(o,folder)],['▶',()=>move(arr,o,1)]].forEach(([x,f])=>{const b=el('button',x);b.onclick=f;bar.append(b)});return w}
function button(text,f){const b=el('button',text);b.onclick=f;$('bar').append(b)}
function draw(){
 const folder=data.folders.find(f=>f.id===here);
 $('title').textContent=game?'სად არის?':folder?folder.name:'ჩემი სიტყვები';
 $('back').hidden=!here&&!game&&!editing;$('burger').hidden=!!game;$('needs').hidden=!!game||!!here;$('bar').replaceChildren();
 $('needs').replaceChildren(...data.cards.filter(c=>c.folder==='needs').slice(0,5).map(c=>{const b=tile(c);b.onclick=()=>show(c);return b}));
 if(game)return drawGame();
 $('grid').replaceChildren(...list().map(o=>{if(here){const t=tile(o);t.onclick=()=>editing?form(o,false):show(o);return wrap(t,o,data.cards,false)}
  const t=tile(o,'folder');t.onclick=()=>{here=o.id;draw()};return wrap(t,o,data.folders,true)}));
 if(editing){button(here?'+ ახალი ბარათი':'+ ახალი ფოლდერი',()=>form({},!here));button('რედაქტირების დასრულება',()=>{editing=false;draw()})}
 else if(!here||list().length>1)button('🔍 თამაში „სად არის?“',()=>{game={n:2};round();draw()});
}
const shuffle=a=>a.map(x=>[Math.random(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
function round(){let pool=here?data.cards.filter(c=>c.folder===here):data.cards.filter(c=>c.folder!=='needs');const seen=new Set();pool=shuffle(pool).filter(c=>!seen.has(c.word)&&seen.add(c.word));
 if(pool.length>1&&pool[0].word===game.last)pool.push(pool.shift());
 const voiced=pool.find(c=>c.audio&&c.word!==game.last),target=voiced||pool[0];const others=pool.filter(c=>c!==target).slice(0,game.n-1);
 game.target=target;game.last=target&&target.word;game.opts=shuffle([target,...others].filter(Boolean));game.done=false;if(target)sound(target.audio)}
function drawGame(){
 const g=game;say(g.target?'სად არის '+g.target.word+'?':'ამ ფოლდერში ბარათები არ არის.');
 $('grid').replaceChildren(...g.opts.map(c=>{const b=tile(c);b.onclick=()=>{if(g.done)return;if(c!==g.target){b.classList.add('dim');sound(g.target.audio);return}g.done=true;b.classList.add('win');say('ყოჩაღ! ⭐');sound(c.audio);setTimeout(()=>{if(game===g){round();draw()}},2200)};return b}));
 button('🔊 კიდევ მოსმენა',()=>sound(g.target&&g.target.audio));button(g.n===2?'3 ბარათი':'2 ბარათი',()=>{g.n=g.n===2?3:2;round();draw()});
}
$('back').onclick=()=>{say('');if(game)game=null;else if(here)here=null;else editing=false;draw()};
let hold=null;
$('burger').onpointerdown=()=>{say('მენიუსთვის გეჭიროთ 2 წამი…');hold=setTimeout(()=>{hold=null;say('');$('medit').textContent=editing?'რედაქტირების დასრულება':'რედაქტირება';$('menu').showModal()},2000)};
['pointerup','pointerleave','pointercancel'].forEach(n=>$('burger').addEventListener(n,()=>{if(hold){clearTimeout(hold);hold=null}}));
$('burger').oncontextmenu=e=>e.preventDefault();
$('medit').onclick=()=>{editing=!editing;$('menu').close();draw()};
$('mclose').onclick=()=>$('menu').close();
function form(o,folder){cur={o,d:{...o}};isFolder=folder;armed=false;$('word').value=o.word||o.name||'';$('photo').value=$('afile').value='';$('note').textContent=o.audio?'ხმა ჩაწერილია':'';
 ['where','rec','alabel','play'].forEach(i=>$(i).hidden=folder);$('where').replaceChildren(...data.folders.map(f=>new Option(f.name,f.id)));$('where').value=o.folder||here||'needs';
 $('del').textContent=folder?'ფოლდერის წაშლა':'ბარათის წაშლა';$('del').hidden=!o.id||o.id==='needs';$('rec').textContent='ხმის ჩაწერა';$('dlg').showModal()}
const url=f=>new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(f)});
$('photo').onchange=async e=>{const f=e.target.files[0];if(!f)return;const t=cur.d;try{const i=new Image();i.src=await url(f);await i.decode();const k=Math.min(1,600/Math.max(i.width,i.height)),v=el('canvas');v.width=i.width*k;v.height=i.height*k;const g=v.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,v.width,v.height);g.drawImage(i,0,0,v.width,v.height);t.img=v.toDataURL('image/jpeg',.85);$('note').textContent='ფოტო დაემატა'}catch(x){$('note').textContent='ფოტო ვერ ჩაიტვირთა'}};
$('afile').onchange=async e=>{const f=e.target.files[0],t=cur.d;if(f){t.audio=await url(f);$('note').textContent='ხმა დაემატა'}};
const recording=()=>recorder&&recorder.state==='recording';
$('rec').onclick=async()=>{if(recording())return recorder.stop();const t=cur.d;try{const s=await navigator.mediaDevices.getUserMedia({audio:true}),parts=[],r=new MediaRecorder(s);recorder=r;r.ondataavailable=e=>parts.push(e.data);r.onstop=async()=>{s.getTracks().forEach(x=>x.stop());t.audio=await url(new Blob(parts,{type:r.mimeType}));$('rec').textContent='თავიდან ჩაწერა';$('note').textContent='ხმა ჩაწერილია'};r.start();$('rec').textContent='⏹ გაჩერება';$('note').textContent='იწერება…'}catch(x){$('note').textContent='მიკროფონი მიუწვდომელია.'}};
$('play').onclick=()=>sound(cur.d.audio);
$('dlg').onclose=()=>{if(recording())recorder.stop()};
$('close').onclick=()=>$('dlg').close();
$('save').onclick=()=>{if(recording())return $('note').textContent='ჯერ გააჩერეთ ჩაწერა.';const name=$('word').value.trim();if(!name)return $('note').textContent='ჩაწერეთ სახელი.';const d=cur.d,arr=isFolder?data.folders:data.cards;if(isFolder){d.name=name;d.icon=d.icon||'folder'}else{d.word=name;d.folder=$('where').value;d.icon=d.icon||'folder'}if(d.id)arr[arr.indexOf(cur.o)]=d;else{d.id='c'+Date.now();arr.push(d)}persist();draw();$('dlg').close()};
$('del').onclick=()=>{if(!armed){armed=true;$('del').textContent=isFolder?'წაიშლება ბარათებიც. დააჭირეთ ისევ':'დააჭირეთ ისევ წასაშლელად';return}if(isFolder){data.folders=data.folders.filter(f=>f!==cur.o);data.cards=data.cards.filter(c=>c.folder!==cur.o.id)}else data.cards=data.cards.filter(c=>c!==cur.o);persist();draw();$('dlg').close()};
$('exp').onclick=async()=>{const f=new File([JSON.stringify(data)],'sityvebi-asli.json',{type:'application/json'});try{if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f]});else{const l=el('a');l.href=URL.createObjectURL(f);l.download=f.name;l.click()}}catch(x){}};
$('impb').onclick=()=>$('imp').click();
$('imp').onchange=async e=>{try{const v=JSON.parse(await e.target.files[0].text()),ok=s=>!s||String(s).startsWith('data:'),cards=Array.isArray(v)?v:v.cards;if(!cards.every(c=>c.id&&c.word&&ok(c.img)&&ok(c.pic)&&ok(c.audio)))throw 0;if(!Array.isArray(v)){if(!v.folders.every(f=>f.id&&f.name&&ok(f.img)&&ok(f.pic)))throw 0;for(const f of v.folders){const i=data.folders.findIndex(a=>a.id===f.id);if(i<0)data.folders.push(f);else data.folders[i]=f}for(const c of cards){const i=data.cards.findIndex(a=>a.id===c.id);if(i<0)data.cards.push(c);else data.cards[i]=c}}else merge(data,cards);persist();draw();say('აღდგენილია.')}catch(x){say('ეს ფაილი ასლი არ არის.')}e.target.value='';$('menu').close()};
draw();load().then(pictures);
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
const Q={'მინდა':'want','კიდევ':'more','არა':'no','ტუალეტი':'toilet','დამეხმარე':'help','კი':'yes','წყალი':'water','საჭმელი':'food','მტკივა':'pain','დედა':'mother','ბებია':'grandmother','მამა':'father','ბაბუა':'grandfather','ბავშვი':'child','ძროხა':'cow','ძაღლი':'dog','კატა':'cat','ცხენი':'horse','ღორი':'pig','ცხვარი':'sheep','იხვი':'duck','ქათამი':'hen','პური':'bread','რძე':'milk','კვერცხი':'egg','ყველი':'cheese','წვნიანი':'soup','ვაშლი':'apple','ბანანი':'banana','ყურძენი':'grapes','საზამთრო':'watermelon','მსხალი':'pear','ბალი':'cherry','ფორთოხალი':'orange','მაისური':'t-shirt','შარვალი':'trousers','ფეხსაცმელი':'shoes','წინდა':'socks','კაბა':'dress','სახლი':'house','საწოლი':'bed','სკამი':'chair','მაგიდა':'table','კარი':'door','ტელევიზორი':'television','საჭიროებები':'help','ოჯახი':'family','ცხოველები':'animals','ხილი':'fruit','ტანსაცმელი':'clothes'};
async function pictures(){
 const todo=[...data.folders,...data.cards].filter(o=>!o.img&&!o.pic&&Q[o.word||o.name]);let done=0,failed=0;
 for(const o of todo){const name=o.word||o.name;say('სურათები იტვირთება… '+(++done)+'/'+todo.length);
  try{const r=await fetch('https://api.arasaac.org/api/pictograms/en/bestsearch/'+encodeURIComponent(Q[name]));if(!r.ok)throw 0;const id=(await r.json())[0]._id;
   const p=await fetch('https://static.arasaac.org/pictograms/'+id+'/'+id+'_500.png');if(!p.ok)throw 0;const u=await url(await p.blob());
   for(const x of [...data.folders,...data.cards])if((x.word||x.name)===name&&!x.pic)x.pic=u;persist();draw()}catch(e){failed++;if(failed>3)break}}
 if(todo.length)say(failed?'ზოგი სურათი ვერ ჩაიტვირთა. შეამოწმეთ ინტერნეტი და თავიდან გახსენით აპი.':'სურათები შენახულია.');
}
