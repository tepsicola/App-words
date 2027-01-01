const $=i=>document.getElementById(i);
const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
const F=[['needs','საჭიროებები','help'],['family','ოჯახი','baby'],['animals','ცხოველები','cow'],['food','საჭმელი','food'],['fruit','ხილი','apple'],['clothes','ტანსაცმელი','shirt'],['home','სახლი','house']];
const W={needs:'მინდა:want,კიდევ:more,არა:no,ტუალეტი:toilet,დამეხმარე:help,კი:yes,წყალი:water,საჭმელი:food,მტკივა:hurt',family:'დედა:woman,მამა:man,ბებია:woman,ბაბუა:man,ბავშვი:baby',animals:'ძროხა:cow,ძაღლი:dog,კატა:cat,ცხენი:horse,ღორი:pig,ცხვარი:sheep,იხვი:duck,ქათამი:chicken',food:'პური:bread,რძე:milk,კვერცხი:egg,ყველი:cheese,წვნიანი:food,წყალი:water',fruit:'ვაშლი:apple,ბანანი:banana,ყურძენი:grapes,საზამთრო:melon,მსხალი:pear,ბალი:cherry,ფორთოხალი:orange',clothes:'მაისური:shirt,შარვალი:pants,ფეხსაცმელი:shoe,წინდა:sock,კაბა:dress',home:'სახლი:house,საწოლი:bed,სკამი:chair,მაგიდა:table,კარი:door,ტელევიზორი:tv'};
const starter=()=>({folders:F.map(f=>({id:f[0],name:f[1],icon:f[2]})),cards:Object.entries(W).flatMap(([f,l])=>l.split(',').map((x,i)=>{const[word,icon]=x.split(':');return{id:f+i,word,icon,folder:f}}))});
let data={...starter(),set:{count:0}},db=null,canSave=true,here=null,screen='home',editing=false,game=null,gen=0,cur=null,isFolder=false,recorder=null,audio=null,timer=null,armed=false;
const say=t=>$('msg').textContent=t;
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
function merge(d,old){
 for(const c of old){const{owner,emoji,...x}=c;
  const same=d.cards.find(a=>a.id===x.id)||d.cards.find(a=>a.word===x.word&&!a.img&&!a.audio);
  if(same){if(x.img)same.img=x.img;if(x.audio)same.audio=x.audio;if(x.folder){same.word=x.word;same.folder=x.folder}}
  else if(x.img||x.audio||x.id[0]==='c'){if(!x.folder){x.folder='mine';if(!d.folders.some(f=>f.id==='mine'))d.folders.push({id:'mine',name:'ჩემი ბარათები',icon:'folder'})}d.cards.push(x)}}
}
async function load(){try{const r=indexedDB.open('sityvebi',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');db=await req(r);const get=k=>req(db.transaction('s').objectStore('s').get(k));const d=await get('data');if(d)data=d;else{const old=await get('cards');if(old){merge(data,old);persist()}}data.set=data.set||{count:0}}catch(e){canSave=false;say('შენახვა ვერ ხერხდება.')}draw()}
function persist(){if(!canSave)return;try{const t=db.transaction('s','readwrite');t.objectStore('s').put(data,'data');t.onerror=t.onabort=()=>say('ვერ შეინახა.')}catch(e){say('ვერ შეინახა.')}}
function sound(src){if(audio)audio.pause();if(!src)return;audio=new Audio(src);audio.play().catch(()=>say('ხმა ვერ დაუკრა.'))}
function pic(o){const d=el('div',null,'pic');const src=o.img||o.photo||o.pic;if(src){const i=el('img');i.src=src;i.alt='';d.append(i)}else d.innerHTML=ICONS[o.icon]||ICONS.folder;return d}

function tile(o,cls){const b=el('button',null,'tile '+(cls||''));b.append(pic(o),el('span',o.word||o.name));return b}
const list=()=>here?data.cards.filter(c=>c.folder===here):data.folders;
function move(arr,o,step){const items=list(),j=items[items.indexOf(o)+step];if(!j)return;const a=arr.indexOf(o),b=arr.indexOf(j);[arr[a],arr[b]]=[arr[b],arr[a]];persist();draw()}
function wrap(t,o,arr,folder){if(!editing)return t;const w=el('div'),bar=el('div',null,'tools');w.append(t,bar);[['◀',()=>move(arr,o,-1)],['✎',()=>form(o,folder)],['▶',()=>move(arr,o,1)]].forEach(([x,f])=>{const b=el('button',x);b.onclick=f;bar.append(b)});return w}
function button(text,f){const b=el('button',text);b.onclick=f;$('bar').append(b);return b}
const shuffle=a=>a.map(x=>[Math.random(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
const pool=id=>{const seen=new Set();return data.cards.filter(c=>id==='mix'?c.folder!=='needs':c.folder===id).filter(c=>!seen.has(c.word)&&seen.add(c.word))};
function stopAll(){gen++;game=null;sound();$('over').hidden=true}
function go(s,f){stopAll();screen=s;here=f||null;say('');draw()}
function draw(){
 const folder=data.folders.find(f=>f.id===here);
 $('title').textContent={home:'ჩემი სიტყვები',cards:folder?folder.name:'ფლეშკარდები',quiz:'სად არის?',repeat:'გაიმეორე'}[screen];
 $('back').hidden=screen==='home';$('bar').replaceChildren();$('grid').style.cssText='';$('grid').className=screen==='home'?'home':'';
 if(game)return;
 if(screen==='home'){$('grid').replaceChildren(...[['cards','ფლეშკარდები','folder'],['quiz','სად არის?','help'],['repeat','გაიმეორე','baby']].map(([id,name,icon])=>{const t=tile({name,icon},'folder');t.onclick=()=>go(id);return t}));return}
 if(screen!=='cards'){const items=[...data.folders.filter(f=>f.id!=='needs'&&pool(f.id).length>1),{id:'mix',name:'შერეული',icon:'folder'}];$('grid').replaceChildren(...items.map(f=>{const t=tile(f,'folder');t.onclick=()=>start(f.id);return t}));return}
 $('grid').replaceChildren(...list().map(o=>{if(here){const t=tile(o);t.onclick=()=>{if(editing)return form(o,false);t.classList.add('tap');sound(o.audio);say(o.audio?'':'ხმა ჯერ არ არის ჩაწერილი.');setTimeout(()=>t.classList.remove('tap'),900)};return wrap(t,o,data.cards,false)}
  const t=tile(o,'folder');t.onclick=()=>{here=o.id;draw()};return wrap(t,o,data.folders,true)}));
 if(editing){button(here?'+ ახალი ბარათი':'+ ახალი ფოლდერი',()=>form({},!here));button('რედაქტირების დასრულება',()=>{editing=false;draw()})}
}
function start(id){const n=pool(id).length;if(!n)return say('ამ ფოლდერში ბარათები არ არის.');game={id,level:data.set.count||4,row:0,miss:0,last:null};draw();screen==='quiz'?quiz():repeat()}
function quiz(){
 const g=game,mine=gen,all=shuffle(pool(g.id));if(all.length<2)return;
 const fresh=all.filter(c=>c.word!==g.last),voiced=fresh.filter(c=>c.audio),target=(voiced.length?voiced:fresh)[0];
 const opts=shuffle([target,...all.filter(c=>c!==target).slice(0,(data.set.count||g.level)-1)]);g.last=target.word;
 let locked=true,missed=false;
 $('grid').className='full';const n=opts.length,wide=innerWidth>innerHeight,cols=n===2?(wide?2:1):n<=4?2:wide?3:2;
 $('grid').style.cssText='grid-template-columns:repeat('+cols+',1fr);grid-template-rows:repeat('+Math.ceil(n/cols)+',1fr)';
 say('სად არის '+target.word+'?');sound(target.audio);
 const unlock=ms=>setTimeout(()=>{if(mine===gen)locked=false},ms);unlock(1000);
 $('grid').replaceChildren(...opts.map(c=>{const b=tile(c);b.onclick=()=>{if(locked)return;locked=true;
  if(c!==target){b.classList.add('dim');b.disabled=true;missed=true;g.row=0;if(++g.miss>=2){g.miss=0;g.level=Math.max(2,g.level-2)}setTimeout(()=>{if(mine===gen){sound(target.audio);unlock(800)}},700);return}
  b.classList.add('win');if(!missed){g.miss=0;if(++g.row>=3){g.row=0;g.level=Math.min(6,g.level+2)}}
  praise(mine,()=>{gen++;quiz()})};return b}));
 $('bar').replaceChildren();button('🔊 კიდევ მოსმენა',()=>sound(target.audio));
}
function praise(mine,next){
 const o=$('over');o.replaceChildren(el('div','ყოჩაღ! ⭐'));o.hidden=false;sound(data.praise);
 let last=Date.now();const begin=last,touch=()=>last=Date.now();o.onpointerdown=o.onpointerup=touch;
 const t=setInterval(()=>{if(mine!==gen)return clearInterval(t);if(Date.now()-begin>=3000&&Date.now()-last>=1500){clearInterval(t);o.hidden=true;next()}},100);
}
function repeat(){
 const g=game;gen++;const mine=gen,all=pool(g.id),fresh=all.filter(c=>c.word!==g.last),c=shuffle(fresh.length?fresh:all)[0];g.last=c.word;
 let clip=null;$('grid').className='one';$('grid').replaceChildren(tile(c));$('bar').replaceChildren();
 const word=()=>sound(c.audio);
 const listen=async()=>{say('გისმენ…');try{const s=await navigator.mediaDevices.getUserMedia({audio:true});const stop=()=>s.getTracks().forEach(x=>x.stop());if(mine!==gen)return stop();
   const ac=new(window.AudioContext||window.webkitAudioContext)(),an=ac.createAnalyser();ac.createMediaStreamSource(s).connect(an);await ac.resume();const buf=new Uint8Array(an.fftSize);let heard=0;
   const parts=[],r=new MediaRecorder(s);r.ondataavailable=e=>parts.push(e.data);r.onstop=async()=>{stop();ac.close();if(mine!==gen)return;clip=await url(new Blob(parts,{type:r.mimeType}));say(heard>3?'ყოჩაღ, რომ სცადე!':'ხმა ვერ გავიგე, ვცადოთ ისევ.')};
   r.start();const t=setInterval(()=>{an.getByteTimeDomainData(buf);if(buf.some(v=>Math.abs(v-128)>20))heard++},100);setTimeout(()=>{clearInterval(t);r.stop()},4000)}catch(e){say('მიკროფონი მიუწვდომელია.')}};
 say(c.word);word();setTimeout(()=>{if(mine===gen)listen()},1800);
 button('✓ ყოჩაღ',()=>{if(mine!==gen)return;gen++;praise(gen,repeat)});let busy=0;button('↻ კიდევ ერთხელ',()=>{if(Date.now()-busy<6000)return;busy=Date.now();repeatSame()});button('▶ ბავშვის ხმა',()=>clip&&sound(clip));
 function repeatSame(){word();setTimeout(()=>{if(mine===gen)listen()},1800)}
}
$('back').onclick=()=>{if(game){stopAll();say('');draw()}else if(here){here=null;draw()}else{editing=false;go('home')}};
let hold=null;
$('burger').onpointerdown=()=>{say('მენიუსთვის გეჭიროთ 2 წამი…');hold=setTimeout(()=>{hold=null;say('');label();$('menu').showModal()},2000)};
['pointerup','pointerleave','pointercancel'].forEach(n=>$('burger').addEventListener(n,()=>{if(hold){clearTimeout(hold);hold=null}}));
$('burger').oncontextmenu=e=>e.preventDefault();
function label(){$('count').textContent='ბარათები კვიზში: '+(data.set.count||'ავტომატური');$('praise').textContent=data.praise?'„ყოჩაღ“ — თავიდან ჩაწერა':'ჩაწერეთ „ყოჩაღ“'}
$('medit').onclick=()=>{$('menu').close();editing=true;go('cards')};
$('count').onclick=()=>{const a=[0,2,4,6];data.set.count=a[(a.indexOf(data.set.count)+1)%4];persist();label();if(game)go(screen)};
$('praise').onclick=async()=>{if(recording())return recorder.stop();try{const s=await navigator.mediaDevices.getUserMedia({audio:true}),parts=[],r=new MediaRecorder(s);recorder=r;r.ondataavailable=e=>parts.push(e.data);r.onstop=async()=>{s.getTracks().forEach(x=>x.stop());data.praise=await url(new Blob(parts,{type:r.mimeType}));persist();label()};r.start();$('praise').textContent='⏹ გაჩერება'}catch(e){$('praise').textContent='მიკროფონი მიუწვდომელია'}};
$('menu').onclose=()=>{if(recording())recorder.stop()};
$('mclose').onclick=()=>$('menu').close();
function form(o,folder){cur={o,d:{...o}};isFolder=folder;armed=false;$('word').value=o.word||o.name||'';$('photo').value=$('afile').value='';$('note').textContent=o.audio?'ხმა ჩაწერილია':'';
 ['where','rec','alabel','play'].forEach(i=>$(i).hidden=folder);$('where').replaceChildren(...data.folders.map(f=>new Option(f.name,f.id)));$('where').value=o.folder||here||'needs';
 $('other').hidden=folder;$('choices').replaceChildren();$('del').textContent=folder?'ფოლდერის წაშლა':'ბარათის წაშლა';$('del').hidden=!o.id||o.id==='needs';$('rec').textContent='ხმის ჩაწერა';$('dlg').showModal()}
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
$('imp').onchange=async e=>{try{const v=JSON.parse(await e.target.files[0].text()),ok=s=>!s||String(s).startsWith('data:'),cards=Array.isArray(v)?v:v.cards;if(!cards.every(c=>c.id&&c.word&&ok(c.img)&&ok(c.pic)&&ok(c.photo)&&ok(c.audio)))throw 0;if(!Array.isArray(v)){if(!v.folders.every(f=>f.id&&f.name&&ok(f.img)&&ok(f.pic)&&ok(f.photo)))throw 0;for(const f of v.folders){const i=data.folders.findIndex(a=>a.id===f.id);if(i<0)data.folders.push(f);else data.folders[i]=f}for(const c of cards){const i=data.cards.findIndex(a=>a.id===c.id);if(i<0)data.cards.push(c);else data.cards[i]=c}}else merge(data,cards);if(v.praise&&ok(v.praise))data.praise=v.praise;data.set=data.set||{count:0};persist();draw();say('აღდგენილია.')}catch(x){say('ეს ფაილი ასლი არ არის.')}e.target.value='';$('menu').close()};
const Q={'მინდა':'want','კიდევ':'more','არა':'no','ტუალეტი':'toilet','დამეხმარე':'help','კი':'yes','წყალი':'water','საჭმელი':'food','მტკივა':'pain','დედა':'mother','ბებია':'grandmother','მამა':'father','ბაბუა':'grandfather','ბავშვი':'child','ძროხა':'cow','ძაღლი':'dog','კატა':'cat','ცხენი':'horse','ღორი':'pig','ცხვარი':'sheep','იხვი':'duck','ქათამი':'hen','პური':'bread','რძე':'milk','კვერცხი':'egg','ყველი':'cheese','წვნიანი':'soup','ვაშლი':'apple','ბანანი':'banana','ყურძენი':'grapes','საზამთრო':'watermelon','მსხალი':'pear','ბალი':'cherry','ფორთოხალი':'orange','მაისური':'t-shirt','შარვალი':'trousers','ფეხსაცმელი':'shoes','წინდა':'socks','კაბა':'dress','სახლი':'house','საწოლი':'bed','სკამი':'chair','მაგიდა':'table','კარი':'door','ტელევიზორი':'television','საჭიროებები':'help','ოჯახი':'family','ცხოველები':'animals','ხილი':'fruit','ტანსაცმელი':'clothes'};
const NOPHOTO=['want','more','no','yes','help','pain','food','mother','father','grandmother','grandfather','child','animals','family','clothes','fruit'];
const TITLE={cow:'Cattle',dog:'Dog',cat:'Cat',horse:'Horse',pig:'Pig',sheep:'Sheep',duck:'Mallard',hen:'Chicken',egg:'Egg as food',grapes:'Grape',cherry:'Cherry',orange:'Orange (fruit)',trousers:'Trousers',shoes:'Shoe',socks:'Sock',toilet:'Flush toilet',water:'Drinking water',television:'Television set'};
const get=async u=>{const r=await fetch(u);if(!r.ok)throw 0;return r};
const grab=async u=>url(await(await get(u)).blob());
async function pictures(){
 const all=[...data.folders,...data.cards],todo=all.filter(o=>{const q=Q[o.word||o.name];return q&&!o.img&&!o.photo&&!(NOPHOTO.includes(q)&&o.pic)});let done=0,failed=0;
 for(const o of todo){const name=o.word||o.name,q=Q[name],real=!NOPHOTO.includes(q);if(screen==='home')say('სურათები იტვირთება… '+(++done)+'/'+todo.length);
  try{let u,key;if(real){const j=await(await get('https://en.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(TITLE[q]||q))).json();u=await grab(j.thumbnail.source);key='photo'}
   else{const id=(await(await get('https://api.arasaac.org/api/pictograms/en/bestsearch/'+encodeURIComponent(q))).json())[0]._id;u=await grab('https://static.arasaac.org/pictograms/'+id+'/'+id+'_500.png');key='pic'}
   for(const x of [...data.folders,...data.cards])if((x.word||x.name)===name&&!x[key])x[key]=u;persist();if(screen==='home'&&!game)draw()}catch(e){failed++}}
 if(todo.length&&screen==='home')say(failed?'ზოგი სურათი ვერ ჩაიტვირთა. ინტერნეტით თავიდან გახსენით აპი.':'სურათები შენახულია.');
}
$('other').onclick=async()=>{const q=Q[$('word').value.trim()]||$('word').value.trim();if(!q)return;const t=cur.d;$('note').textContent='ვეძებ…';
 try{const j=await(await get('https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url&iiurlwidth=400&gsrsearch='+encodeURIComponent('filetype:bitmap '+q))).json();
  $('choices').replaceChildren(...Object.values(j.query.pages).map(p=>{const i=el('img');i.src=p.imageinfo[0].thumburl;i.alt='';i.onclick=async()=>{try{t.img=await grab(i.src);$('note').textContent='ფოტო არჩეულია'}catch(e){$('note').textContent='ვერ ჩაიტვირთა'}};return i}));$('note').textContent='დააჭირეთ სასურველ ფოტოს'}catch(e){$('note').textContent='ვერ მოიძებნა. საჭიროა ინტერნეტი; ახალი სიტყვა ინგლისურად მოძებნეთ.'}};
draw();load().then(pictures);
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
