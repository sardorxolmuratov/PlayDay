import test from 'node:test';
import assert from 'node:assert/strict';
import {Readable} from 'node:stream';
import {existsSync} from 'node:fs';
import {offers,models,library,quote,mismatch} from '../js/catalog.js';
import {covers} from '../js/covers.js';

// Exercise the same handler in process. No network or production database is required.
const url='https://test.example.invalid';
process.env.SITE_URL=url;
process.env.PLAYDAY_DB=':memory:';
const {handleRequest}=await import('../server.js');
async function sendRequest(path,{method='GET',headers={},body}={}){
 const req=Readable.from(body?[Buffer.from(body)]:[]);
 req.url=new URL(path).pathname;
 req.method=method;
 req.socket={remoteAddress:'127.0.0.1'};
 req.headers=Object.fromEntries(new Headers(headers));
 const result=new Headers();
 const res={statusCode:200,setHeader:(k,v)=>result.set(k,v),end(data){this.body=data}};
 await handleRequest(req,res);
 return new Response(res.body,{status:res.statusCode,headers:result});
}
function client(){
 let cookie='';
 return async (path,data,status=200)=>{
  const res=await sendRequest(url+'/api/'+path,{method:data?'POST':'GET',headers:{cookie,'Content-Type':'application/json',origin:url},body:JSON.stringify(data)});
  const result=await res.json();
  assert.equal(res.status,status,JSON.stringify(result));
  if(res.headers.has('set-cookie')){
   const session=res.headers.get('set-cookie');
   assert.match(session,/HttpOnly; SameSite=Lax/);
   cookie=session.split(';')[0];
  }
  return result;
 };
}
const cart={model:'PS5',kit:1,days:3,pickup:false,pads:0,extras:[]};
test('12 kits, PS5 includes GTA 6, 82 covers and platform labels',()=>{
 assert.deepEqual(models.map(m=>offers[m].kits.length),[2,3,7]);
 assert.equal(library.size,82);
 for(const k of offers.PS5.kits)assert.ok(k.games.includes('GTA 6'));
 assert.deepEqual(library.get('GTA 6'),['PS5']);
 assert.deepEqual(library.get('GTA 5'),models);
 assert.equal(covers.size,library.size);
 for(const name of library.keys())assert.ok(existsSync(`assets/game${covers.get(name)}.webp`),name);
});
test('Fixed totals on every kit, per-controller extras, pickup only for PS4 day one',()=>{
 const expected={PS3:[120000,100000,80000],PS4:[160000,130000,120000],PS5:[220000,200000,180000]};
 for(const model of models)for(let kit=1;kit<=offers[model].kits.length;kit++){
  for(const days of [1,2,3]){
   const c={...cart,model,kit,days};
   assert.equal(quote(c),expected[model][days-1]);
   if(model==='PS4'&&days===1)assert.equal(quote({...c,pickup:true}),130000);
   else assert.throws(()=>quote({...c,pickup:true}));
  }
 }
 assert.equal(quote({...cart,pads:2}),240000);
 assert.equal(quote({...cart,model:'PS3',pads:3}),110000);
 for(const invalid of [{model:'PS4',pads:1},{days:4},{days:0},{kit:0},{kit:8},{model:'PS2'},{pads:-1},{pads:4},{extras:['GTA 6']},{extras:['Doom','Doom']}]){
  assert.throws(()=>quote({...cart,...invalid}));
 }
});
test('Reject incompatible games and missing console',()=>{
 assert.throws(()=>quote(null),/PS3, PS4 yoki PS5/);
 assert.throws(()=>quote({...cart,model:'PS4',extras:['GTA 6']}),{message:mismatch});
 assert.throws(()=>quote({...cart,extras:['Blur']}),{message:mismatch});
 assert.equal(quote({...cart,extras:['Cyberpunk 2077']}),180000);
});
test('Registration, persistent cart, login by phone and email, orders and user separation',async()=>{
 const request=client(),other=client();
 const input={name:'Test A',phone:'+998 00 000 00 01',email:'test@example.invalid',password:'TryInMemoryOnly'};
 assert.deepEqual(await request('me'),{user:null});
 await request('register',{...input,phone:'abc'},400);
 const account=await request('register',input);
 const uid=account.user.id;
 assert.equal(account.user.phone,'+998000000001');
 assert.equal(account.user.secret,undefined);
 const favorites=['Blur','GTA 6'];
 const c={...cart,extras:['Cyberpunk 2077'],pads:1};
 await request('state',{uid,favorites,cart:c});
 assert.deepEqual((await request('me')).favorites,favorites);
 await request('logout',{});
 await request('state',{uid,favorites,cart:c},401);
 await request('login',{login:input.email,password:'incorrect'},401);
 const again=await request('login',{login:input.email.toUpperCase(),password:input.password});
 assert.deepEqual(again.cart,c);
 const order={uid,cart:c,total:1,requestId:'isolated-test-order-001',date:'2099-12-09',address:'Test street 8',note:'Test'};
 const bad=await request('order',{...order,cart:{...cart,model:'PS4',extras:['GTA 6']}},400);
 assert.equal(bad.error,mismatch);
 await request('order',{...order,date:'2099-02-30'},400);
 await request('order',{...order,address:''},400);
 const placed=await request('order',order);
 assert.equal(placed.cart,null);
 assert.equal(placed.orders[0].total,210000);
 assert.deepEqual(placed.orders[0].details,c);
 assert.equal((await request('order',order)).orders.length,1);
 await request('logout',{});
 const logged=await request('login',{login:'000000001',password:input.password});
 assert.equal(logged.orders.length,1);
 assert.deepEqual(logged.favorites,favorites);
 await other('register',input,409);
 const b=await other('register',{name:'Test B',phone:'000000002',password:input.password});
 assert.equal(b.user.email,null);
 assert.deepEqual(b.orders,[]);
 await other('order',order,401);
 const pickup=await other('order',{...order,uid:b.user.id,cart:{...cart,model:'PS4',days:1,pickup:true},address:''});
 assert.equal(pickup.orders[0].total,130000);
 assert.equal((await request('me')).orders.length,1);
});
test('Static assets, SEO and private data boundary',async()=>{
 const html=await (await sendRequest(url)).text();
 assert.ok(html.includes(`rel="canonical" href="${url}/"`));
 const schema=JSON.parse(html.match(/application\/ld\+json">([^<]+)/)[1]);
 assert.equal(schema.name,'PlayDay');
 assert.ok((await (await sendRequest(url+'/sitemap.xml')).text()).includes(url+'/'));
 assert.ok((await (await sendRequest(url+'/robots.txt')).text()).includes(url+'/sitemap.xml'));
 for(const path of ['/assets/dualsense.glb','/assets/share.png','/credits.html','/js/vendor/LICENSE.txt','/js/scene.js','/js/app.js','/js/covers.js','/style.css']){
  const res=await sendRequest(url+path);
  assert.equal(res.status,200,path);assert.ok((await res.arrayBuffer()).byteLength>100);
 }
 for(const path of ['/data/playday.sqlite','/server.js','/dev/preview.cjs','/orders.js'])assert.equal((await sendRequest(url+path)).status,404);
});
