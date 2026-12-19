const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
class Node{
 constructor(tag){this.tag=tag;this.children=[];this._text='';this.style={};this.value='';this.hidden=false;this.attributes={};this.files=[]}
 set textContent(v){this._text=String(v);this.children=[]}
 get textContent(){return this._text+this.children.map(n=>n.textContent).join(' ')}
 append(...nodes){this.children.push(...nodes)}
 prepend(...nodes){this.children.unshift(...nodes)}
 replaceChildren(...nodes){this.children=nodes;this._text=''}
 insertBefore(node,before){const i=this.children.indexOf(before);this.children.splice(i<0?this.children.length:i,0,node)}
 setAttribute(k,v){this.attributes[k]=v}
 querySelectorAll(tag){return this.children.flatMap(n=>[...(n.tag===tag?[n]:[]),...n.querySelectorAll(tag)])}
 click(){return this.onclick?.()}
 remove(){}
}
const ids={};const doc={createElement:t=>new Node(t),createTextNode:t=>{const n=new Node('#text');n.textContent=t;return n},getElementById:id=>ids[id]??(ids[id]=new Node(id)),body:new Node('body')};
const calls=[];let unauthorized=false;let mode='normal';
const fixture={id:'mock-id',created_at:'2026-12-19T13:00:00Z',name:'測試裝置',kind:'pi5',last_seen_at:new Date().toISOString(),revoked_at:null,title:'測試課堂',status:'completed',content:'<script>不執行</script>',approved:false,category:'測試',topic:'測試議事',rounds:2,provider:'provider',round_no:1,provenance:'record',session_id:'session',task_type:'text_inference',worker_device_id:null,requester_device_id:'r',result:{text:'測試答覆'},question:'題目',answer:'回答',review:'複審',metrics:{temp:12},size_bytes:200,sha256:null,device_id:'device',event_type:'audit',scenario:'drill',mode:'test',expected_sim_activation:false,external_dispatch:false};
const sandbox={document:doc,URLSearchParams,URL,Blob,Date,Promise,AbortSignal,crypto:require('node:crypto').webcrypto,setTimeout,console,Error,fetch:async(url,opts)=>{
 calls.push({url,opts});
 if(url.includes('/auth/v1/token'))return {ok:true,status:200,json:async()=>({access_token:'testtoken',user:{id:'mock-owner'}})};
 if(url.includes('/auth/v1/logout'))return {ok:true,status:204};
 if(unauthorized)return {ok:false,status:401};
 return {ok:true,status:200,json:async()=>mode==='empty'?[]:[fixture]};
}};
vm.createContext(sandbox);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'..','app.js'),'utf8'),sandbox);
async function go(page){await vm.runInContext('go('+JSON.stringify(page)+')',sandbox)}
function byText(s){return ids.view.querySelectorAll('button').find(b=>b.textContent===s)}
async function run(){
 await go('系統總覽');assert.equal(calls.length,0);assert.match(ids.view.textContent,/課堂學習/);assert.equal(doc.getElementById('nav').querySelectorAll('button').length,16);
 await go('知識記憶');assert.equal(calls.length,0);assert.match(ids.view.textContent,/登入後/);
 doc.getElementById('email').value='test';doc.getElementById('password').value='test';await ids.login.onsubmit({preventDefault(){}});
 const modules=['系統總覽','設備互聯','遠端研發','算力分配','AI 聊天','課堂學習','AI 聯合議事','雲端導師','知識記憶','自主創作','手機鏡頭','雲端同步','全屋智能','LifeGuard','智慧農業','安全管理'];
 for(const name of modules){await go(name);assert.equal(ids.heading.textContent,name);assert.ok(ids.view.children.length,name)}
 await go('知識記憶');const detail=byText('查看內容');assert.ok(detail);await detail.onclick();assert.match(ids.view.textContent,/<script>不執行<\/script>/);
 for(const c of calls.filter(c=>c.url.includes('/rest/v1/'))){const u=new URL(c.url);assert.equal(u.searchParams.get('user_id'),'eq.mock-owner');assert.equal(c.opts.headers.Authorization,'Bearer testtoken');assert.ok(Number(u.searchParams.get('limit'))<=30);}
 await go('課堂學習');const textarea=ids.view.querySelectorAll('textarea')[0],search=ids.view.querySelectorAll('input').find(x=>x.attributes['aria-label']!=='匯入 TXT 逐字稿'&&x.maxLength===250);textarea.value='第一行\n防災作業\n第三行';textarea.oninput();search.value='防災';search.oninput();assert.match(ids.view.textContent,/2: 防災作業/);
 await go('自主創作');const inputs=ids.view.querySelectorAll('textarea');inputs[0].value='原創測試';inputs[0].oninput();await byText('帶入 AI 聊天草稿').onclick();assert.match(vm.runInContext('chatState.draft',sandbox),/原創測試/);
 await go('LifeGuard');assert.match(ids.view.textContent,/演練專用/);
 mode='empty';await go('課堂學習');assert.match(ids.view.textContent,/目前沒有可見的雲端紀錄/);
 unauthorized=true;await go('設備互聯');assert.equal(ids.login.hidden,false);assert.equal(ids.tools.hidden,true);assert.equal(vm.runInContext('local.lesson.text',sandbox),'');assert.equal(vm.runInContext('chatState.draft',sandbox),'');
 console.log('PASS: 16 routes, unauthenticated isolation, owner filter, safe details, local transcript search, creative draft, dry-run warning, empty state, 401 reset')
}
run().catch(e=>{console.error(e);process.exitCode=1})
