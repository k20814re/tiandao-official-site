'use strict';const BASE='https://neudoobubihlenjnvvpz.supabase.co';const KEY='sb_publishable_3Mo2hHZR-qTTHtDIx0rp1Q_NE6Tgvlf';const $=id=>document.getElementById(id);let token='',uid='',epoch=0,page='設備互聯';const routes={'AI 聊天':null,'AI 聯合議事':null,'設備互聯':['devices','name,kind,last_seen_at,revoked_at'],'手機鏡頭':['vision_tasks','id,status,created_at,photo_deleted_at'],'課堂學習':null,'雲端同步':null,'知識記憶':null,'算力分配':['compute_tasks','id,status,created_at'],'全屋智能':null,'自主創作':null,'安全管理':null,'雲端導師':['teacher_tasks','id,status,created_at'],'LifeGuard':['lifeguard_drills','id,scenario,status,created_at,expected_sim_activation,external_dispatch']};
// CIYA cloud record views. Existing owner-only RLS is authoritative.
const recordViews={
 '課堂學習':{note:'課堂端仍使用 VoiceLink 本機轉寫。以下是已同步至雲端的場次與上傳紀錄；不代表即時字幕、完整課程或錄音已驗收。',sections:[
  {title:'課堂場次',table:'classroom_sessions',fields:'id,title,status,created_at',display:x=>[x.title||'未命名課堂','狀態：'+x.status]},
  {title:'課堂及設備上傳（所有類型）',table:'device_uploads',fields:'id,size_bytes,sha256,created_at',display:x=>['上傳紀錄','大小：'+(x.size_bytes==null?'未提供':Number(x.size_bytes).toLocaleString('zh-TW')+' bytes'),'SHA-256：'+(x.sha256?'已記錄，未於此頁驗證':'未提供')]}]},
 '雲端同步':{note:'以下只顯示雲端收到的紀錄，不代表設備本機與雲端已逐檔比對。',sections:[
  {title:'設備上傳',table:'device_uploads',fields:'id,size_bytes,sha256,created_at',display:x=>['上傳紀錄','大小：'+(x.size_bytes==null?'未提供':Number(x.size_bytes).toLocaleString('zh-TW')+' bytes'),'SHA-256：'+(x.sha256?'已記錄':'未提供')]}]},
 '知識記憶':{note:'唯讀查詢，核准狀態取自資料庫。未核准資料不可當作正式記憶；本頁不修改任何核准結果。',sections:[
  {title:'知識',table:'knowledge',fields:'id,title,approved,created_at',display:x=>[x.title||'未命名知識',x.approved===true?'已核准':'未核准']},
  {title:'記憶',table:'memories',fields:'id,category,approved,created_at',display:x=>['類別：'+x.category,x.approved===true?'已核准':'未核准']}]},
 'AI 聯合議事':{note:'顯示既有 public 議事紀錄；與自動議事複審資料庫分開。本頁不啟動新議事或替代複審。',sections:[
  {title:'議事場次',table:'council_sessions',fields:'id,topic,rounds,status,created_at',display:x=>[x.topic||'議事','預定輪數：'+x.rounds,'狀態：'+x.status]},
  {title:'議事回應索引',table:'council_messages',fields:'id,provider,round_no,provenance,created_at',display:x=>[x.provider||'未標示來源','第 '+x.round_no+' 輪','來源：'+x.provenance]}]},
 '安全管理':{note:'唯讀稽核紀錄；無紀錄不代表沒有事件。設備控制、救援通報及權限變更仍須專用驗收。',sections:[
  {title:'安全稽核',table:'audit_logs',fields:'id,event_type,created_at',display:x=>[x.event_type||'稽核事件']}]}
};
async function renderRecordView(spec,my){
 const root=$('view');
 root.append(el('p',spec.note));
 const blocks=spec.sections.map(section=>{
  const block=el('article',''),h=el('h3',section.title),summary=el('p','正在讀取…');block.append(h,summary);root.append(block);
  return {section,block,summary};
 });
 await Promise.all(blocks.map(async({section,block,summary})=>{
  try{
   const params=new URLSearchParams({select:section.fields,user_id:'eq.'+uid,order:'created_at.desc',limit:'30'});
   const rows=await request('/rest/v1/'+section.table+'?'+params);
   if(my!==epoch)return;
   if(!Array.isArray(rows))throw Error('回傳格式異常');
   summary.textContent=rows.length?'顯示最近 '+rows.length+' 筆（最多 30 筆）':'目前沒有可見的雲端紀錄。';
   for(const x of rows){const item=el('section','');item.style.padding='10px 0';item.style.borderTop='1px solid #4d4029';
    for(const [i,line] of section.display(x).entries())item.append(el(i===0?'h4':'p',line));
    item.append(el('small','時間：'+date(x.created_at)));block.append(item);}
  }catch(e){
   if(my!==epoch)return;
   if(e.code===401){clear();status('登入已失效，請重新登入');return;}
   summary.textContent='讀取失敗：'+e.message+'；不顯示假資料。';
  }
 }));
 if(my===epoch)status('雲端已登入 · 最近查詢 '+date(new Date()));
}
function el(tag,t){let n=document.createElement(tag);n.textContent=t;return n}function status(t){$('status').textContent=t}function clear(){chatState=newChat();epoch++;token='';uid='';$('view').replaceChildren();$('login').hidden=false;$('tools').hidden=true;status('尚未登入')}
async function request(path,opts={},auth=token){let r=await fetch(BASE+path,{...opts,cache:'no-store',headers:{apikey:KEY,...(auth?{Authorization:'Bearer '+auth}:{}),...(opts.headers||{})},signal:AbortSignal.timeout(12000)});if(!r.ok){let e=new Error('HTTP '+r.status);e.code=r.status;throw e}return r.status===204?null:r.json()}
function date(v){return v?new Date(v).toLocaleString('zh-TW',{timeZone:'Asia/Taipei'}):'無紀錄'}function renderRow(x){let a=el('article','');if(page==='設備互聯'){a.append(el('h3',x.name||'未命名設備'),el('p','種類：'+x.kind),el('p','最後心跳：'+date(x.last_seen_at)));let age=Date.now()-Date.parse(x.last_seen_at);a.append(el('p',x.revoked_at?'已撤銷':Number.isFinite(age)&&age>=0&&age<180000?'近期有心跳（3分鐘內）':'心跳逾時或未知；不等同設備故障'))}else{a.append(el('h3',x.scenario||x.status||'紀錄'),el('p','時間：'+date(x.created_at)),el('small','ID：'+x.id));if(page==='LifeGuard')a.append(el('p','演練規則預期 SIM：'+(x.expected_sim_activation?'啟動':'不啟動')+'；外部通報：'+(x.external_dispatch?'異常：需查核':'禁止')));if(page==='手機鏡頭')a.append(el('p','原始照片清理：'+date(x.photo_deleted_at)))}return a}
async function load(){let my=++epoch,p=page;$('heading').textContent=p;$('view').replaceChildren();for(const b of $('nav').children)b.setAttribute('aria-current',String(b.textContent===p));if(!token){$('view').append(el('p','請先登入。'));return}if(p==='AI 聊天'){renderChat();return}if(recordViews[p]){await renderRecordView(recordViews[p],my);return}if(p==='LifeGuard')$('view').append(el('article','演練專用，未接通實體 SIM、119 或正式救援通報。空白紀錄不代表安全。'));if(p==='手機鏡頭'){let a=el('a','前往既有手機相機頁面');a.href='https://ciya-ai.pages.dev/camera.html';a.rel='noreferrer';$('view').append(a)}let route=routes[p];if(!route){$('view').append(el('article','尚未整合至本控制中心；不提供模擬操作。'));return}let loading=el('p','讀取真實雲端資料…');$('view').append(loading);try{let [table,fields]=route;let q=new URLSearchParams({select:fields,user_id:'eq.'+uid,order:table==='devices'?'last_seen_at.desc.nullslast':'created_at.desc',limit:'30'});let rows=await request('/rest/v1/'+table+'?'+q);if(my!==epoch)return;loading.remove();if(!Array.isArray(rows))throw Error('回傳格式異常');if(!rows.length)$('view').append(el('p','目前沒有可見紀錄。'));else rows.forEach(x=>$('view').append(renderRow(x)));status('雲端已登入 · 最近查詢 '+date(new Date()))}catch(e){if(my!==epoch)return;if(e.code===401){clear();status('登入已失效，請重新登入');return}loading.textContent='讀取失敗：'+e.message+'；不顯示假資料。'}}

const roleNames=['原始小 o','8+9','毒舌','管家','工程師','老師','搞笑','冷酷','自訂角色'];
function newChat(){return {role:'1',custom:'',draft:'',messages:[],busy:false,status:'請選擇角色後輸入訊息。'}}
let chatState=newChat();
function renderChat(){
 const root=$('view');root.replaceChildren();
 root.append(el('p','電腦小 o · GPU 文字運算。訊息與人格指令會透過 CIYA 雲端佇列送至你的電腦；電腦 Worker 必須在線。本頁人格不會更改 Pi 5 設定。'));
 const history=el('article','');history.setAttribute('aria-label','本頁對話');
 for(const m of chatState.messages){const p=el('p','');p.style.whiteSpace='pre-wrap';p.style.overflowWrap='anywhere';p.append(el('strong',m.who+'：'),document.createTextNode(m.text));history.append(p);}
 if(!chatState.messages.length)history.append(el('p','尚無對話。'));
 root.append(history);
 const form=el('form','');const roleLabel=el('label','人格：');const role=el('select','');role.setAttribute('aria-label','人格');roleNames.forEach((name,i)=>{const op=el('option',name);op.value=String(i+1);role.append(op)});role.value=chatState.role;role.disabled=chatState.busy;roleLabel.append(role);form.append(roleLabel);
 const customLabel=el('label','自訂風格（最多500字）：');const custom=el('textarea','');custom.maxLength=500;custom.rows=2;custom.value=chatState.custom;custom.disabled=chatState.busy;customLabel.hidden=chatState.role!=='9';customLabel.append(custom);form.append(customLabel);
 role.onchange=()=>{chatState.role=role.value;customLabel.hidden=role.value!=='9'};custom.oninput=()=>{chatState.custom=custom.value};
 const label=el('label','訊息（最多2500字）：');const input=el('textarea','');input.rows=4;input.maxLength=2500;input.required=true;input.value=chatState.draft;input.disabled=chatState.busy;input.oninput=()=>{chatState.draft=input.value};label.append(input);form.append(label);
 const send=el('button',chatState.busy?'運算中…':'送出給電腦小 o');send.disabled=chatState.busy;form.append(send);const msg=el('p',chatState.status);msg.setAttribute('role','status');form.append(msg);root.append(form);
 form.onsubmit=async e=>{
 e.preventDefault();if(chatState.busy||!token)return;const text=input.value.trim(),id=role.value,style=custom.value.trim();if(!text)return;if(id==='9'&&!style){chatState.status='請填寫自訂風格。';msg.textContent=chatState.status;return;}
 const state=chatState,session=token;const valid=()=>chatState===state&&token===session;const paint=()=>{if(valid()&&page==='AI 聊天')renderChat()};
 state.busy=true;state.status='提交運算任務…';state.messages.push({who:'你',text});state.draft='';paint();
 let task='';
 try{
 const submitted=await request('/functions/v1/ciya-web-chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({request_key:crypto.randomUUID(),text,role:id,custom:style})},session);
 if(!valid())return;if(typeof submitted?.id!=='string')throw Error('任務回傳格式異常');task=submitted.id;state.status='已提交，等待電腦 Worker。';paint();
 const end=Date.now()+180000;
 while(valid()&&Date.now()<end){
 const params=new URLSearchParams({select:'id,status,result',id:'eq.'+task,user_id:'eq.'+uid,limit:'1'});
 const rows=await request('/rest/v1/compute_tasks?'+params,{},session);if(!valid())return;const item=Array.isArray(rows)?rows[0]:null;
 if(!item)throw Error('任務不存在或無讀取權限');
 if(item.status==='completed'){if(typeof item.result?.text!=='string'||!item.result.text.trim())throw Error('電腦未回傳有效文字');state.messages.push({who:'小 o · '+roleNames[Number(id)-1],text:item.result.text});state.status='電腦運算完成。';return;}
 if(['failed','cancelled'].includes(item.status))throw Error('任務已失敗或取消');
 state.status=item.status==='running'?'電腦已領取，正在運算…':'排隊等待電腦 Worker…';paint();
 await new Promise(resolve=>setTimeout(resolve,3000));
 }
 if(valid())state.status='等待逾時。任務可能仍在運算，請至算力分配查看，不要重複送出。';
 }catch(err){if(!valid())return;if(err.code===401){clear();status('登入已失效，請重新登入');return;}state.status=err.code===409?'任務無法提交：佇列已滿或沒有已註冊的電腦。':err.code===429?'已達提交頻率限制。':'運算未確認完成：'+err.message+(task?'；請至算力分配確認原任務。':'；請先檢查算力分配，避免重複提交。');}
 finally{if(valid()){state.busy=false;if(state.messages.length>40)state.messages.splice(0,state.messages.length-40);paint();}}
 };
}

Object.keys(routes).forEach(p=>{let b=el('button',p);b.onclick=()=>{page=p;load()};$('nav').append(b)});$('login').onsubmit=async e=>{e.preventDefault();$('signin').disabled=true;try{let r=await request('/auth/v1/token?grant_type=password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:$('email').value,password:$('password').value})},'');if(!r.access_token||!r.user?.id)throw Error('登入回傳不完整');token=r.access_token;uid=r.user.id;$('login').hidden=true;$('tools').hidden=false;await load()}catch(e){status('登入失敗：'+e.message)}finally{$('password').value='';$('signin').disabled=false}};$('refresh').onclick=load;$('logout').onclick=async()=>{let old=token;clear();try{await request('/auth/v1/logout?scope=local',{method:'POST'},old)}catch{status('已清除本頁登入；伺服器登出未確認')}};load();

