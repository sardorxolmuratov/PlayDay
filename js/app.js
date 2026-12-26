import {models, offers, library, money, quote, mismatch} from './catalog.js';

import {covers} from './covers.js';
const $=q=>document.querySelector(q);
const icon=name=>`<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const btn=(act,title,cls='pill black',data='')=>`<button type="button" class="${cls}" data-act="${act}" ${data}>${title}</button>`;
const row=(a,b)=>`<div class="row"><span>${a}</span>${b}</div>`;
const moneyRow=(name,n)=>row(name,`<strong>${money(n)}</strong>`);
const panel=$('#panel'), inner=$('#inner'), toast=$('#toast');
const header=$('#header');
const featured=['GTA 6','FIFA 25','MK1','Cyberpunk 2077','RDR2','Spider-Man 2','It Takes Two','NFS Heat'];
const names=[...featured,...[...library.keys()].filter(n=>!featured.includes(n))];
const kitOf=c=>offers[c.model].kits[c.kit-1];
const emptyCart=model=>({model,days:1,pickup:false,kit:1,pads:0,extras:[]});
const when=s=>s.split('-').reverse().join('.');
const guestKey='playday.guest.v1';
let cart=null,user=null,orders=[],favorites=[],draft,view='',busy=false,afterLogin=false;
let query='',filter='',limit=8,timer,pending=Promise.resolve();

function tell(message) {
 clearTimeout(timer);
 (panel.open?panel:document.body).append(toast);
 toast.textContent=message;
 toast.classList.add('show');
 timer=setTimeout(()=>toast.classList.remove('show'),3800);
}
function show(page,title,html) {
 const keep=panel.open&&page===view;
 const top=keep?panel.scrollTop:0;
 const last=keep&&document.activeElement?.dataset;
 view=page;
 toast.classList.remove('show');
 inner.innerHTML=`<div class="panelhead"><h2 id="panelTitle">${title}</h2>${btn('close',icon('close'),'round','aria-label="Yopish"')}</div><div class="content">${html}</div>`;
 if(!panel.open)panel.showModal();
 if(last?.act){
   const active=[...inner.querySelectorAll('[data-act]')].find(n=>n.dataset.act===last.act&&n.dataset.id===last.id);
   active?.focus({preventScroll:true});
 }else inner.querySelector('button').focus({preventScroll:true});
 panel.scrollTop=top;
}
function close(){
 panel.close();
 view='';
}
panel.addEventListener('cancel',e=>{if(busy)e.preventDefault();else view=''});
panel.addEventListener('click',e=>{if(e.target===panel&&!busy)close()});
async function api(path,data){
 let res,body;
 try{
   res=await fetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{cache:'no-store'});
   body=await res.json();
 }catch{throw Error('Server bilan aloqa uzildi. Qayta urinib ko‘ring.')}
 if(!res.ok)throw Object.assign(Error(body.error||'So‘rov bajarilmadi.'),{status:res.status});
 return body;
}
function guest(){
 let previous;
 try{previous=JSON.parse(localStorage.getItem(guestKey))}catch{}
 favorites=Array.isArray(previous?.favorites)?previous.favorites.filter(g=>library.has(g)):[];
 try{quote(previous.cart);cart=previous.cart}catch{cart=null}
}
function accountState(s){
 user=s.user;cart=s.cart||null;orders=s.orders||[];favorites=s.favorites||[];
}
function save(){
 paint();
 if(!user){
  try{localStorage.setItem(guestKey,JSON.stringify({cart,favorites}))}catch{tell('Tanlov brauzerda saqlanmadi.')}
  return;
 }
 const state=structuredClone({uid:user.id,cart,favorites});
 pending=pending.then(()=>api('state',state)).catch(e=>{
  if(e.status===401&&state.uid===user?.id){accountState({user:null});guest();paint()}
  tell(e.message);
 });
}
guest();
let phoneOnly=false;
const start=api('me').then(s=>{
 phoneOnly=!!s.phoneOnly;
 if(s.user)accountState(s);
}).catch(()=>{phoneOnly=true}).finally(paint);
function phoneOrder(){
 show('phone','Telefon orqali ijara',(cart?cartSummary(cart)+moneyRow('Ijara jami',quote(cart)):'')+
 '<p>Hozir profilga kirish vaqtincha yopiq. Buyurtma berish uchun bizga qo‘ng‘iroq qiling.</p><a class="service" href="tel:+998773551151">+998 77 355-11-51</a><a class="service" href="tel:+998997958585">+998 99 795-85-85</a>');
}

function badge(id,n){$(id).textContent=n;$(id).hidden=!n}
function paint(){
 $('#username').textContent=user?user.name:'Kirish';
 $('[data-act=account]').setAttribute('aria-label',user?'Profil':'Kirish');
 badge('#cartCount',cart?1:0);
 badge('#favCount',favorites.length);
 $('#selection').hidden=!cart;
 $('#selection').innerHTML=cart?`<span>${cart.model} · ${cart.days} sutka · #${cart.kit} to‘plam · ${money(quote(cart))}</span><div>${btn('edit','O‘zgartirish','mini')}${btn('cart',icon('bag')+' Savat')}</div>`:'';
 renderGames();
}
function normalize(str){
 return str.toLowerCase().replace(/[^a-z0-9]/g,'').replace('grandtheftauto','gta').replace('needforspeed','nfs').replace('mortalkombat','mk').replace('reddeadredemption','rdr').replace('callofduty','cod').replace('vedmak','witcher').replace('orgimchakodam','spiderman').replace(/^eafc|^fc/,'fifa');
}
function gameButtons(g,id){
 const inKit=cart&&kitOf(cart).games.includes(g);
 const added=cart?.extras.includes(g);
 const label=inKit?'To‘plamda bor':added?'Savatdan olish':'Savatga qo‘shish';
 const attrs=`data-id="${id}"`;
 return btn('like',icon('heart'),'round like',`${attrs} aria-pressed="${favorites.includes(g)}" aria-label="${esc(g)} sevimlilarda"`)+
 btn('add',icon(inKit||added?'check':'plus'),'round add'+(inKit?' included':added?' chosen':''),`${attrs} aria-label="${esc(g)}. ${label}" title="${label}" ${inKit?'disabled':''}`);
}
function renderGames(){
 $('#filters').innerHTML=['',...models].map(m=>btn('filter',m||'Barchasi','',`data-id="${m}" aria-pressed="${m===filter}"`)).join('');
 const result=names.filter(n=>(!filter||library.get(n).includes(filter))&&normalize(n).includes(normalize(query)));
 $('.more').hidden=result.length<=limit;
 $('#games').innerHTML=result.slice(0,limit).map(g=>{
  const i=names.indexOf(g);
  const status=cart&&kitOf(cart).games.includes(g)?'To‘plamda':cart?.extras.includes(g)?'Savatda':'';
  return `<article class="game"><div class="game-art" style="--art:${['#076bb9','#973020','#23746e','#864abc','#ba5c0b'][i%5]}"><b>${esc(g)}</b><img loading="lazy" alt="" src="assets/game${covers.get(g)}.webp"></div>
  <div class="row"><div><h3>${esc(g)}</h3><p>${library.get(g).join(' · ')} ${status?' <em>'+status+'</em>':''}</p></div>${gameButtons(g,i)}</div></article>`;
 }).join('')||'<p class="noresult">O‘yin topilmadi. Nomini yoki konsol filtrini o‘zgartiring.</p>';
}
$('#games').addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.hidden=true},true);
$('#searchGames').oninput=e=>{query=e.target.value;limit=8;renderGames()};
function browse(){
 close();
 filter=cart?.model||'';query='';limit=8;$('#searchGames').value='';renderGames();
 $('#oyinlar').scrollIntoView();
}
function favoriteWindow(){
 show('favorites','Sevimlilar',(favorites.length?favorites.map(g=>`<div class="savedgame row"><img alt="" src="assets/game${covers.get(g)}.webp"><div>${esc(g)}<small>${library.get(g).join(' · ')}</small></div>${gameButtons(g,names.indexOf(g))}</div>`).join(''):'<p>Yoqtirgan o‘yinlaringizni yurak tugmasi bilan saqlang.</p>')+
 `<div class="buttons">${btn('browse','O‘yinlarni ko‘rish')}${cart?btn('cart','Savat','pill red'):''}</div>`);
}
function addGame(g){
 if(!cart){
  show('choose','Konsolni tanlang',`<p>O‘yin qo‘shishdan oldin PS3, PS4 yoki PS5 tanlang.</p><div class="choose">${models.map(m=>btn('select',`<img src="assets/${m.toLowerCase()}.svg" alt="">${m}`,'mini',`data-model="${m}"`)).join('')}</div>`);
  return;
 }
 if(!library.get(g).includes(cart.model))return tell(mismatch);
 if(kitOf(cart).games.includes(g))return tell('Bu o‘yin to‘plamda bor.');
 const added=cart.extras.includes(g);
 cart.extras=added?cart.extras.filter(n=>n!==g):[...cart.extras,g];
 save();
 if(view==='cart')cartWindow();
 else if(view==='favorites')favoriteWindow();
 tell(g+(added?' savatdan olindi.':' savatga qo‘shildi.'));
}
function segments(act,values,value,label=String){
 return `<div class="seg ${act}">${values.map(n=>btn(act,label(n),'',`data-id="${n}" aria-pressed="${value===n}"`)).join('')}</div>`;
}
function gameList(kit){
 return `<div class="chips">${kit.games.map(g=>`<span>${esc(g)}</span>`).join('')}</div>`;
}
function configure(){
 const {model,kit,days,pickup,pads}=draft;
 const o=offers[model],chosen=kitOf(draft);
 const pickupAvailable=o.pickup&&days===1;
 const extras=(cart?.extras||[]).filter(g=>library.get(g).includes(model)&&!chosen.games.includes(g));
 draft.extras=extras;
 const dropped=(cart?.extras||[]).filter(g=>!library.get(g).includes(model));
 show('config','Ijara shartlari',`
 ${segments('model',models,model)}
 <h3>Ijara muddati</h3>
 ${segments('days',[1,2,3],days,n=>n+' sutka<small>'+money(o.rates[n-1])+'</small>')}
 ${pickupAvailable?`<h3>Qabul qilish</h3>${segments('pickup',[0,1],+pickup,n=>n?'O‘zim olaman<small>130 000 so‘m</small>':'Yetkazib berish<small>Bepul</small>')}`:'<p class="delivery">'+icon('check')+' Toshkent bo‘ylab bepul yetkazib berish</p>'}
 <h3>O‘yinlar to‘plami <small>${chosen.games.length} ta o‘yin</small></h3>
 ${segments('kit',o.kits.map((k,i)=>i+1),kit,n=>'#'+n)}
 <p class="sub">${esc(chosen.description)}</p>
 ${gameList(chosen)}
 ${o.pad?`<div class="pads row"><div>Qo‘shimcha geympad<small>Har biri +${money(o.pad)}</small></div><div class="counter">${btn('pad','−','round',`data-id="-1" aria-label="Kamaytirish" ${pads===0?'disabled':''}`)}<b>${pads}</b>${btn('pad','+','round',`data-id="1" aria-label="Ko‘paytirish" ${pads===3?'disabled':''}`)}</div></div>`:''}
 ${dropped.length?`<p class="warn">Bu modelga mos kelmagani uchun savatdan olinadi — ${esc(dropped.join(', '))}.</p>`:''}
 <div class="total">${moneyRow('Ijara jami',quote(draft))}
 <div class="buttons">${btn('save-browse','O‘yin qo‘shish','pill outline')}${btn('save-cart','Savatga '+icon('arrow'),'pill red')}</div></div>`);
}
function cartSummary(c,editable=false){
 const {model,days,kit,pickup,pads,extras}=c;
 const o=offers[model],chosen=kitOf(c);
 return `<div class="summary row"><img alt="" src="assets/${model.toLowerCase()}.svg"><div><strong>PlayStation ${model[2]}</strong><small>${days} sutka · #${kit} to‘plam · Oflayn</small></div>${editable?btn('edit','Tahrirlash','text'):''}</div>
 <details><summary>To‘plamdagi o‘yinlar (${chosen.games.length})</summary>${gameList(chosen)}</details>
 ${extras.length?`<h3>Qo‘shimcha o‘yinlar</h3>${extras.map(g=>row(esc(g),editable?btn('add',icon('close'),'remove',`data-id="${names.indexOf(g)}" aria-label="${esc(g)}ni olib tashlash"`):'')).join('')}<p class="sub">O‘yin yozish shartlarini telefon orqali kelishamiz.</p>`:''}
 ${editable?btn('browse',icon('plus')+' O‘yin qo‘shish','text addmore'):''}
 <div class="bill">${moneyRow('Konsol ijarasi',pickup?o.pickup:o.rates[days-1])}
 ${pads?moneyRow('Geympad × '+pads,pads*o.pad):''}
 ${pickup?row('O‘zim olib ketaman',''):moneyRow('Yetkazib berish',0)}</div>`;
}
function cartWindow(){
 show('cart','Savat',cart?`${cartSummary(cart,true)}<div class="total">${moneyRow('Ijara jami',quote(cart))}<div class="buttons">${btn('clear','Olib tashlash','text')}${btn('checkout','Davom etish '+icon('arrow'),'pill red')}</div></div>`:
 '<p>Savat hozircha bo‘sh. Avval konsolni tanlang.</p><div class="buttons">'+btn('consoles','Konsol tanlash '+icon('arrow'))+'</div>');
}
function profile(){
 if(!user)return auth(false);
 show('profile','Profil',`<div class="identity"><strong>${esc(user.name)}</strong><p>${esc(user.phone)}</p>${esc(user.email)}</div>
 <div class="buttons">${btn('favorites',icon('heart')+' Sevimlilar ('+favorites.length+')','pill outline')}${btn('cart','Savat '+icon('bag'))}</div>
 <h3>Buyurtmalar tarixi</h3>${orders.map(o=>`<details class="history"><summary>#${o.id} · ${o.details.model} · ${when(o.requested)}<small>${money(o.total)}</small></summary>${cartSummary(o.details)}<p>${esc(o.address)}</p><p>${esc(o.note)}</p></details>`).join('')||'<p>Hali buyurtma bermagansiz.</p>'}
 ${btn('logout','Profildan chiqish','text logout')}`);
}
function auth(register){
 if(phoneOnly)return phoneOrder();
 show('auth',register?'Ro‘yxatdan o‘tish':'Kirish',`
 ${afterLogin?'<p class="sub">Buyurtmani yakunlash uchun profilingizga kiring yoki ro‘yxatdan o‘ting.</p>':''}
 <form id="${register?'register':'login'}">
 ${register?`<label>Ism<input required name="name" autocomplete="name" maxlength="60"></label>
 <label>Telefon raqami<input type="tel" required name="phone" autocomplete="tel" placeholder="+998 90 123 45 67" maxlength="24"></label>
 <label>Email (ixtiyoriy)<input type="email" name="email" autocomplete="email" maxlength="160"></label>`:
 '<label>Telefon yoki email<input required name="login" autocomplete="username" maxlength="160"></label>'}
 <label>Parol<input type="password" required name="password" autocomplete="${register?'new':'current'}-password" minlength="8" maxlength="128" placeholder="Kamida 8 ta belgi"></label>
 <button class="pill red">${register?'Ro‘yxatdan o‘tish':'Kirish'} ${icon('arrow')}</button>
 </form>${btn(register?'login':'register',register?'Profilingiz bormi? Kirish':'Ro‘yxatdan o‘tish','text switch')}`);
}
function checkout(){
 if(!cart)return cartWindow();
 if(!user){afterLogin=true;auth(false);return}
 const today=new Date(Date.now()+5*3600000).toISOString().slice(0,10);
 show('checkout','Buyurtma',`${cartSummary(cart)}${moneyRow('Ijara jami',quote(cart))}
 <form id="order" data-request="${crypto.randomUUID?.()||crypto.getRandomValues(new Uint32Array(4)).join('-')}">
 <label>Ijara boshlanadigan sana<input name="date" type="date" min="${today}" value="${today}" required></label>
 ${cart.pickup?'<p>Olib ketish joyini telefon orqali kelishamiz.</p>':'<label>Toshkentdagi manzil<input required name="address" minlength="4" maxlength="250" autocomplete="street-address" placeholder="Tuman, ko‘cha, uy"></label>'}
 <label>Izoh (ixtiyoriy)<textarea rows="2" maxlength="500" name="note" placeholder="Masalan, qulay vaqt"></textarea></label>
 <p class="sub">Bog‘lanish uchun raqam — ${esc(user.phone)}</p>
 <button class="pill red">Buyurtma berish ${icon('arrow')}</button></form>${btn('cart','Savatga qaytish','text switch')}`);
}
document.addEventListener('submit',async e=>{
 e.preventDefault();
 if(busy)return;
 const form=e.target,submit=form.querySelector('button'),values=Object.fromEntries(new FormData(form));
 busy=submit.disabled=true;
 try{
  await pending;
  if(form.id==='order'){
   const s=await api('order',{...values,uid:user.id,cart,requestId:form.dataset.request});
   accountState(s);paint();
   show('success','Buyurtma olindi',`<p>${esc(user.name)}, #${orders[0].id} buyurtmangiz saqlandi. Sana va vaqtni telefon orqali tasdiqlaymiz.</p><a class="service" href="tel:+998773551151">${icon('phone')} +998 77 355-11-51</a><div class="buttons">${btn('account','Buyurtmalar tarixi')}${btn('close','Yopish','pill outline')}</div>`);
  }else{
   const s=await api(form.id,values);
   const localCart=cart,liked=favorites;
   accountState(s);
   cart=localCart||cart;
   favorites=[...new Set([...favorites,...liked])];
   try{localStorage.removeItem(guestKey)}catch{}
   save();
   if(afterLogin)checkout();else profile();
   afterLogin=false;
  }
 }catch(err){
  if(err.status===401&&form.id==='order'){accountState({user:null});guest();paint();auth(false)}
  tell(err.message);
 }finally{busy=submit.disabled=false}
});
function menu(open){
 header.classList.toggle('open',open);
 $('.toggle').setAttribute('aria-expanded',open);
 $('.toggle').innerHTML=icon(open?'close':'menu');
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
document.addEventListener('click',async e=>{
 const button=e.target.closest('button[data-act]');
 if(!button){if(header.classList.contains('open'))menu(false);return}
 if(busy)return;
 const {act,id,model}=button.dataset;
 if(act==='menu')return menu(!header.classList.contains('open'));
 if(header.classList.contains('open'))menu(false);
 await start;
 const g=names[Number(id)];
 switch(act){
  case 'close':return close();
  case 'favorites':return favoriteWindow();
  case 'cart':return cartWindow();
  case 'account':afterLogin=false;return profile();
  case 'login':case 'register':return auth(act==='register');
  case 'logout':
    busy=true;
    try{await pending;await api('logout',{});accountState({user:null});guest();paint();close();tell('Profildan chiqdingiz.')}
    catch(err){tell(err.message)}finally{busy=false}
    return;
  case 'select':case 'edit':
    draft=act==='edit'||model===cart?.model?structuredClone(cart):emptyCart(model);return configure();
  case 'model':if(id!==draft.model)draft=emptyCart(id);return configure();
  case 'days':draft.days=Number(id);draft.pickup=false;return configure();
  case 'pickup':draft.pickup=Boolean(+id);return configure();
  case 'kit':draft.kit=Number(id);return configure();
  case 'pad':draft.pads=Math.max(0,Math.min(3,draft.pads+Number(id)));return configure();
  case 'save-browse':case 'save-cart':
   cart=structuredClone(draft);save();return act==='save-browse'?browse():cartWindow();
  case 'checkout':return checkout();
  case 'clear':cart=null;save();return cartWindow();
  case 'consoles':close();return $('#konsollar').scrollIntoView();
  case 'browse':return browse();
  case 'more':limit+=12;return renderGames();
  case 'filter':filter=id;limit=8;return renderGames();
  case 'add':return addGame(g);
  case 'like':
    favorites=favorites.includes(g)?favorites.filter(n=>n!==g):[...favorites,g];
    save();if(view==='favorites')favoriteWindow();return;
 }
});
const links=[...document.querySelectorAll('#links a')];
function followScroll(){
 header.classList.toggle('scrolled',scrollY>15);
 const current=scrollY+innerHeight>=document.documentElement.scrollHeight-6?links.at(-1):links.findLast(a=>$(a.hash).getBoundingClientRect().top<innerHeight*.38);
 links.forEach(a=>a.classList.toggle('active',a===current));
}
addEventListener('scroll',followScroll,{passive:true});followScroll();
$('.ribbon>div').innerHTML=['Bepul yetkazib berish','PlayStation ijarasi','Toshkent shahri','O‘yin yozib berish'].map((t,i)=>`<span><img alt="" src="assets/${['triangle','cross','circle','square'][i]}.webp">${t}</span>`).join('').repeat(4);
const reveal=new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting){e.target.classList.add('in');reveal.unobserve(e.target)}
},{threshold:.04});
document.querySelectorAll('.section-head,.console,.stepgrid article,.contact,.steps h2').forEach(el=>{
 el.classList.add('reveal');
 if(el.tagName==='ARTICLE')el.style.setProperty('--delay',Array.from(el.parentNode.children).indexOf(el)*.08+'s');
 reveal.observe(el);
});
