'use strict';
const BASE='https://neudoobubihlenjnvvpz.supabase.co';
const KEY='sb_publishable_3Mo2hHZR-qTTHtDIx0rp1Q_NE6Tgvlf';
const $=id=>document.getElementById(id);
let token='',uid='',epoch=0,page='系統總覽';
const groups=[
 ['總覽',['系統總覽','設備互聯','遠端研發','算力分配']],
 ['AI 與學習',['AI 聊天','課堂學習','AI 聯合議事','雲端導師','知識記憶','自主創作']],
 ['聯網與防災',['手機鏡頭','雲端同步','全屋智能','LifeGuard','智慧農業']],
 ['管理',['安全管理']]
];
const descriptions={
 '系統總覽':'掌握整個刺鴨系統的模組與最新設備心跳。','設備互聯':'已配對裝置、最近連線狀態與遙測紀錄。','遠端研發':'整理研發委託與裝置連線前置條件。','算力分配':'查看雲端運算任務和接單狀態。','AI 聊天':'使用電腦小 o 的文字 AI 與九種人格。','課堂學習':'課堂紀錄、文字整理與課後複習。','AI 聯合議事':'查閱既有議事場次與回應，保留來源。','雲端導師':'查閱導師的題目、回答與複審。','知識記憶':'查閱知識、對話和記憶核准狀態。','自主創作':'建立創作簡報、原創草稿與 AI 輔助提示。','手機鏡頭':'查閱視覺任務與照片清理狀態。','雲端同步':'上傳紀錄、時間與完整性資訊。','全屋智能':'八大家庭領域與設備接入規劃。','LifeGuard':'家庭防災演練紀錄與安全準備。','智慧農業':'災前備災、農田巡查及災後復原規劃。','安全管理':'帳號隔離、稽核事件與設備安全邊界。'
};
const modules=[
 ['設備互聯','雲端紀錄','已登錄裝置與心跳'],['算力分配','雲端紀錄','運算任務和結果'],['AI 聊天','須電腦 Worker','連接既有文字運算'],['課堂學習','雲端紀錄／本頁工具','課堂場次與文字複習'],['AI 聯合議事','雲端紀錄','既有場次與來源'],['雲端導師','雲端紀錄','題目、答覆與複審'],['知識記憶','雲端紀錄','核准狀態與內容'],['自主創作','本頁工具','原創需求草稿'],['手機鏡頭','雲端紀錄','視覺任務與清理狀態'],['雲端同步','雲端紀錄','上傳索引與雜湊'],['全屋智能','設備規劃','八大家庭領域'],['LifeGuard','演練紀錄','家庭防災，非正式救援'],['智慧農業','設備規劃','災前決策與田間巡查'],['遠端研發','本頁工具','委託草稿及連線檢查'],['安全管理','雲端紀錄','安全稽核與使用限制']
];
function el(tag,t=''){const n=document.createElement(tag);n.textContent=String(t);return n}
function button(t,fn,secondary=false){const b=el('button',t);b.type='button';if(secondary)b.className='secondary';b.onclick=fn;return b}
function note(t){const n=el('div',t);n.className='notice';return n}
function block(title,desc){const n=el('article');n.append(el('h3',title));if(desc)n.append(el('p',desc));return n}
function grid(){const n=el('div');n.className='grid';return n}
function status(t){$('status').textContent=t}
function date(v){if(!v)return '無紀錄';const d=new Date(v);return Number.isFinite(d.getTime())?d.toLocaleString('zh-TW',{timeZone:'Asia/Taipei'}):'無效日期'}
function pretty(v){if(v==null)return '未提供';return typeof v==='string'?v:JSON.stringify(v,null,2)}
function go(p){if(!descriptions[p])return;page=p;return load()}
function textField(root,title,value,callback,rows=0,max=10000){const l=el('label',title),n=el(rows?'textarea':'input');if(rows)n.rows=rows;n.maxLength=max;n.value=value||'';n.oninput=()=>callback(n.value);l.append(n);root.append(l);return n}
function picker(root,title,options,value,callback){const l=el('label',title),n=el('select');for(const item of options){const op=el('option',item);op.value=item;n.append(op)}n.value=value;n.onchange=()=>callback(n.value);l.append(n);root.append(l);return n}
function downloadText(name,content){const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));const a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function newLocal(){return {lesson:{title:'',text:'',notes:'',query:''},creation:{type:'寫作',title:'',goal:'',notes:'',sources:''},home:{domain:'保全門禁',equipment:'',requirement:''},farm:{name:'',stage:'作物成熟度待確認',notes:''},dev:{target:'Pi 5 小 o',task:'',acceptance:''}}}
let local=newLocal();
function clear(){chatState=newChat();local=newLocal();epoch++;token='';uid='';page='系統總覽';$('view').replaceChildren();$('login').hidden=false;$('tools').hidden=true;status('尚未登入');load()}
async function request(path,opts={},auth=token){const r=await fetch(BASE+path,{...opts,cache:'no-store',headers:{apikey:KEY,...(auth?{Authorization:'Bearer '+auth}:{}),...(opts.headers||{})},signal:AbortSignal.timeout(12000)});if(!r.ok){const e=new Error('HTTP '+r.status);e.code=r.status;throw e}return r.status===204?null:r.json()}
async function getRows(table,fields,extra={},limit=30){if(!token||!uid)throw Error('請先登入');const q=new URLSearchParams({select:fields,user_id:'eq.'+uid,order:table==='devices'?'last_seen_at.desc.nullslast':'created_at.desc',limit:String(limit),...extra});const rows=await request('/rest/v1/'+table+'?'+q);if(!Array.isArray(rows))throw Error('回傳格式異常');return rows}
function errorText(e,my,n){if(my!==epoch)return;if(e.code===401){clear();status('登入已失效，請重新登入');return}n.textContent='讀取失敗：'+e.message+'；不顯示假資料。';n.className='warn'}
function heartbeat(x){if(x.revoked_at)return '已撤銷';const age=Date.now()-Date.parse(x.last_seen_at);return Number.isFinite(age)&&age>=0&&age<180000?'3 分鐘內有心跳':'心跳逾時或未知'}
const rec={
 devices:{title:'裝置清單',table:'devices',fields:'id,name,kind,last_seen_at,revoked_at,created_at',display:x=>[x.name||'未命名設備','種類：'+x.kind,heartbeat(x),'最後心跳：'+date(x.last_seen_at)]},
 telemetry:{title:'裝置遙測',table:'device_telemetry',fields:'id,device_id,created_at',display:x=>['遙測資料','設備：'+x.device_id],detail:'metrics',detailName:'查看遙測'},
 tasks:{title:'運算任務',table:'compute_tasks',fields:'id,task_type,status,created_at,worker_device_id,requester_device_id',display:x=>[x.task_type||'運算任務','狀態：'+x.status,x.worker_device_id?'已有執行設備':'尚無執行設備'],detail:'result',detailName:'查看結果'},
 lessons:{title:'課堂場次',table:'classroom_sessions',fields:'id,title,status,created_at',display:x=>[x.title||'未命名課堂','狀態：'+x.status]},
 uploads:{title:'設備上傳',table:'device_uploads',fields:'id,size_bytes,sha256,created_at',display:x=>['上傳索引','大小：'+(x.size_bytes==null?'未提供':Number(x.size_bytes).toLocaleString('zh-TW')+' bytes'),'SHA-256：'+(x.sha256?'已記錄，未於此頁驗證':'未提供')]},
 knowledge:{title:'知識庫',table:'knowledge',fields:'id,title,approved,created_at',display:x=>[x.title||'未命名知識',x.approved===true?'已核准':'未核准'],detail:'content'},
 memories:{title:'記憶庫',table:'memories',fields:'id,category,approved,created_at',display:x=>['類別：'+x.category,x.approved===true?'已核准':'未核准'],detail:'content'},
 conversations:{title:'雲端對話紀錄',table:'conversations',fields:'id,role,session_id,created_at',display:x=>['角色：'+x.role,'場次：'+x.session_id],detail:'content'},
 council:{title:'議事場次',table:'council_sessions',fields:'id,topic,rounds,status,created_at',display:x=>[x.topic||'議事','預定輪數：'+x.rounds,'狀態：'+x.status]},
 turns:{title:'議事回應',table:'council_messages',fields:'id,provider,round_no,provenance,created_at,session_id',display:x=>[x.provider||'未標示來源','第 '+x.round_no+' 輪','來源：'+x.provenance,'場次：'+x.session_id],detail:'content'},
 teacher:{title:'導師題目及複審',table:'teacher_tasks',fields:'id,status,created_at,expires_at',display:x=>['導師任務','狀態：'+x.status,'期限：'+date(x.expires_at)],detail:'question,answer,review',detailName:'查看題目、回答與複審'},
 vision:{title:'視覺任務',table:'vision_tasks',fields:'id,status,created_at,photo_deleted_at',display:x=>['視覺任務','狀態：'+x.status,'原始照片清理：'+date(x.photo_deleted_at)],detail:'result',detailName:'查看辨識結果'},
 audit:{title:'安全稽核',table:'audit_logs',fields:'id,event_type,created_at',display:x=>[x.event_type||'稽核事件']},
 drills:{title:'LifeGuard 演練紀錄',table:'lifeguard_drills',fields:'id,scenario,status,mode,created_at,expected_sim_activation,external_dispatch',display:x=>[x.scenario||'演練','模式：'+x.mode,'狀態：'+x.status,'演練規則預期 SIM：'+(x.expected_sim_activation?'啟動':'不啟動'),'外部通報：'+(x.external_dispatch?'異常：需查核':'禁止')]}
};
function recordRow(spec,x,my){
 const n=el('div');n.className='record';
 for(const [i,line] of spec.display(x).entries())n.append(el(i===0?'h4':'p',line));
 n.append(el('small','紀錄時間：'+date(x.created_at)));
 if(spec.detail){const result=el('pre');result.className='data-output';result.hidden=true;const b=button(spec.detailName||'查看內容',async()=>{
  if(!result.hidden){result.hidden=true;return}
  b.disabled=true;result.hidden=false;result.textContent='正在取得內容…';
  try{const rows=await getRows(spec.table,'id,'+spec.detail,{id:'eq.'+x.id},1);if(my!==epoch)return;if(!rows.length)throw Error('紀錄不存在或無讀取權限');result.textContent=spec.detail.split(',').map(k=>k+'：\n'+pretty(rows[0][k])).join('\n\n')}
  catch(e){errorText(e,my,result)}finally{b.disabled=false}
 },true);n.append(b,result)}
 return n
}
async function sectionRecords(root,spec,my){
 const panel=block(spec.title),summary=el('p','正在讀取…'),list=el('div');panel.append(summary,list);root.append(panel);
 try{const rows=await getRows(spec.table,spec.fields);if(my!==epoch)return;summary.textContent=rows.length?'顯示最近 '+rows.length+' 筆（最多 30 筆）':'目前沒有可見的雲端紀錄。';if(!rows.length)return;
 const search=el('input');search.type='search';search.placeholder='篩選本頁已載入的紀錄';search.setAttribute('aria-label','篩選'+spec.title);panel.insertBefore(search,list);
 function paint(){const q=search.value.trim().toLowerCase(),matched=rows.filter(x=>spec.display(x).join(' ').toLowerCase().includes(q));list.replaceChildren(...matched.map(x=>recordRow(spec,x,my)));if(!matched.length)list.append(el('p','無符合的紀錄。'))}
 search.oninput=paint;paint();
 }catch(e){errorText(e,my,summary)}
}
function moduleCards(root){const g=grid();for(const [name,state,desc] of modules){const c=block(name,desc),badge=el('span',state);badge.className='status-label';c.prepend(badge);c.append(button('開啟'+name,()=>go(name),true));g.append(c)}root.append(g)}
async function overview(root,my){root.append(note('雲端資料可在設備關機時查看；即時語音、運算和硬體控制需對應設備在線。'));if(token){const g=grid();const c=block('設備連線','正在查詢…');g.append(c);for(const key of ['課堂學習','算力分配','安全管理']){const a=block(key,descriptions[key]);a.append(button('查看紀錄',()=>go(key),true));g.append(a)}root.append(g);try{const rows=await getRows('devices','id,name,kind,last_seen_at,revoked_at,created_at');if(my!==epoch)return;c.replaceChildren(el('h3','設備連線'));if(!rows.length)c.append(el('p','沒有可見裝置'));for(const x of rows)c.append(el('h4',x.name||'未命名裝置'),el('p',heartbeat(x)+' · '+date(x.last_seen_at)));c.append(button('設備詳細資料',()=>go('設備互聯'),true))}catch(e){if(my!==epoch)return;const err=el('p');c.replaceChildren(el('h3','設備連線'),err);errorText(e,my,err)}}if(my===epoch)moduleCards(root)}
function localClassroom(root,my){
 const state=local.lesson,p=block('本頁課堂文字工作台','匯入自己的 TXT 逐字稿或貼上文字。只在本頁記憶體處理；不傳至雲端，不自動錄音，也不宣稱 AI 已辨識。');
 const title=textField(p,'課程名稱',state.title,v=>state.title=v,0,120),file=el('input');file.type='file';file.accept='.txt,text/plain';file.setAttribute('aria-label','匯入 TXT 逐字稿');p.append(file);
 const body=textField(p,'逐字稿',state.text,v=>{state.text=v;update()},8,2000000);
 const search=textField(p,'查找關鍵字',state.query,v=>{state.query=v;update()},0,250),output=el('pre');output.className='data-output';output.setAttribute('aria-label','文字查找結果');
 const counts=el('p');counts.className='local-summary';p.append(counts,output);
 textField(p,'複習筆記／待確認問題',state.notes,v=>state.notes=v,5,30000);
 const info=el('p');p.append(info);
 function update(){counts.textContent='文字 '+state.text.length.toLocaleString('zh-TW')+' 字；'+(state.text?state.text.split(/\r?\n/).length:0)+' 行';const q=state.query.trim().toLowerCase();if(!q){output.hidden=true;return}output.hidden=false;const matches=state.text.split(/\r?\n/).map((line,i)=>({line,i})).filter(x=>x.line.toLowerCase().includes(q));output.textContent=matches.length?matches.slice(0,200).map(x=>(x.i+1)+': '+x.line).join('\n')+(matches.length>200?'\n（僅顯示前 200 行）':''):'找不到符合內容'}
 file.onchange=async()=>{const f=file.files?.[0];if(!f)return;if(f.size>2*1024*1024||!f.name.toLowerCase().endsWith('.txt')){info.textContent='請選擇不超過 2 MB 的 TXT 檔。';return}try{const t=await f.text();if(my!==epoch||state!==local.lesson)return;state.text=t;body.value=t;if(!state.title){state.title=f.name.replace(/\.txt$/i,'');title.value=state.title}update();info.textContent='已載入本頁，未上傳。'}catch{info.textContent='無法讀取 TXT。'}};
 const actions=el('div');actions.className='controls';actions.append(button('下載逐字稿與筆記',()=>downloadText('CIYA_Classroom_Notes.txt','課程：'+state.title+'\n\n逐字稿（未核實）\n'+state.text+'\n\n複習筆記\n'+state.notes)),button('清除本頁草稿',()=>{local.lesson={title:'',text:'',notes:'',query:''};go('課堂學習')},true));p.append(actions);root.append(p);update()
}
function creation(root){const s=local.creation,p=block('原創工作台','先整理創作方向與素材來源，再自行修訂。這裡是本機草稿，不會假裝生成完成的音樂、圖像或程式。');picker(p,'創作類型',['寫作','插畫／角色','音樂企劃','遊戲設計','程式設計','專題報告'],s.type,v=>s.type=v);textField(p,'作品名稱',s.title,v=>s.title=v,0,150);textField(p,'創作目標',s.goal,v=>s.goal=v,4,5000);textField(p,'原創構想／草稿',s.notes,v=>s.notes=v,5,10000);textField(p,'素材、授權與來源備註',s.sources,v=>s.sources=v,3,5000);const get=()=>['類型：'+s.type,'作品：'+s.title,'目標：'+s.goal,'原創構想：'+s.notes,'來源授權：'+s.sources,'限制：自主創作，不抄襲，第三方素材須核實授權。'].join('\n');p.append(button('下載創作簡報',()=>downloadText('CIYA_Creation_Brief.txt',get())),button('帶入 AI 聊天草稿',()=>{chatState.draft=get().slice(0,2500);go('AI 聊天')},true));root.append(p)}
const homeDomains=[['保全門禁','門窗、門鎖與入侵感測'],['照明空調','照明、室溫、通風與冷氣'],['娛樂','喇叭、音樂與影音設備'],['清潔','掃地設備、清潔排程'],['能源','電力、UPS 與用電監測'],['健康','健康提醒與生活紀錄'],['烘焙廚房','烘焙計時與設備狀態'],['養寵','寵物飲水、餵食與環境']];
function home(root){root.append(note('家庭硬體控制尚未接入網頁。以下是設備接入清單，沒有啟動門鎖、電源、家電或任何實體裝置。'));const g=grid();for(const [name,d] of homeDomains){const p=block(name,d),tag=el('span','待設備接入');tag.className='status-label';p.append(tag,button('規劃此領域',()=>{local.home.domain=name;go('全屋智能')},true));g.append(p)}root.append(g);const s=local.home,p=block('家庭設備接入規劃','將設備與使用需求整理成可下載的規格；實際控制須獨立驗證和授權。');picker(p,'領域',homeDomains.map(x=>x[0]),s.domain,v=>s.domain=v);textField(p,'設備型號與待接感測器',s.equipment,v=>s.equipment=v,3,3000);textField(p,'安全條件與需求',s.requirement,v=>s.requirement=v,3,3000);p.append(button('下載接入規格',()=>downloadText('CIYA_Home_Device_Plan.txt',s.domain+'\n設備：'+s.equipment+'\n需求：'+s.requirement+'\n目前未接入實機')));root.append(p)}
function farm(root){root.append(note('目前為農業防災規劃，無田間實體設備、作物成熟度與即時氣象資料接入，不發出馬達、無人機或災害指令。'));const g=grid();for(const [a,b] of [['災前 72 小時','查證官方預報、能源與可用設備。'],['災前 48 小時','盤點作物成熟度、人工協作與可行資源。'],['災前 24 小時','成熟作物評估安全搶收；未成熟作物評估保護措施。'],['災後復原','等待安全確認、巡查損害並記錄復原。']])g.append(block(a,b));root.append(g);const s=local.farm,p=block('農田備災紀錄','僅輸入規劃資料並下載，人工確認後才能執行。');textField(p,'農田／作物名稱',s.name,v=>s.name=v,0,150);picker(p,'成熟度',['作物成熟度待確認','未成熟','成熟','分區混合'],s.stage,v=>s.stage=v);textField(p,'作物、電量、設備、安全檢查備註',s.notes,v=>s.notes=v,6,5000);p.append(button('下載農田備災紀錄',()=>downloadText('CIYA_Agriculture_Plan.txt','農田：'+s.name+'\n成熟度：'+s.stage+'\n備註：'+s.notes+'\n規劃用，不觸發自動控制')));root.append(p)}
function dev(root){root.append(note('尚未建立遠端指令代理。此頁可建立研發委託，不傳送或執行任何終端機命令。未開機設備無法進行實機測試。'));const s=local.dev,p=block('研發委託草稿','整理待修功能、測試條件並下載交接；保留備份後才部署。');picker(p,'開發設備',['Pi 5 小 o','電腦小 o','兩台協作','CIYA Cloud／網站'],s.target,v=>s.target=v);textField(p,'工作內容',s.task,v=>s.task=v,5,8000);textField(p,'驗收標準',s.acceptance,v=>s.acceptance=v,4,5000);p.append(button('下載研發委託',()=>downloadText('CIYA_Dev_Request.txt','設備：'+s.target+'\n工作：'+s.task+'\n驗收：'+s.acceptance+'\n安全：備份、最小權限、測試、授權後部署；不含密碼或金鑰。')));root.append(p)}
async function load(){
 const my=++epoch,p=page,root=$('view');$('heading').textContent=p;$('module-desc').textContent=descriptions[p];root.replaceChildren();for(const b of $('nav').querySelectorAll('button'))b.setAttribute('aria-current',String(b.textContent===p));$('mobile-nav').value=p;
 if(!token){if(p==='系統總覽')await overview(root,my);else root.append(note('登入後開啟'+p+'。裝置資料與本頁工具不對外開放。'));return}
 if(p==='系統總覽'){await overview(root,my);return}
 if(p==='AI 聊天'){renderChat();return}
 let specs=[];
 switch(p){
 case '設備互聯':root.append(note('心跳只能證明最近曾回報，不保證語音、算力或控制功能可用。'));specs=[rec.devices,rec.telemetry];break;
 case '遠端研發':dev(root);specs=[rec.devices];break;
 case '算力分配':root.append(note('電腦小 o 主算，Pi 5 保留離線能力。僅顯示真實任務，未接單不代表已執行。'));specs=[rec.devices,rec.tasks];break;
 case '課堂學習':root.append(note('現場收音、跨網字幕及完整課程須等 Pi 5 與電腦實機驗收。文字工作台不需錄音權限。'));localClassroom(root,my);specs=[rec.lessons,rec.uploads];break;
 case 'AI 聯合議事':root.append(note('以下為既有 public 議事紀錄。自動議事複審使用獨立資料表，尚未提供本頁的安全查詢 API。'));specs=[rec.council,rec.turns];break;
 case '雲端導師':root.append(note('只查閱既有學習題目、答案與複審。不會自動核准長期記憶。'));specs=[rec.teacher];break;
 case '知識記憶':root.append(note('未核准內容不代表正式知識。本頁唯讀，不會擅自變更核准狀態。'));specs=[rec.knowledge,rec.memories,rec.conversations];break;
 case '自主創作':creation(root);break;
 case '手機鏡頭':{root.append(note('辨識紀錄不等於即時監視器。開相機之前請取得必要同意。'));const a=el('a','開啟既有手機相機頁面');a.href='https://ciya-ai.pages.dev/camera.html';a.rel='noreferrer';root.append(a);specs=[rec.vision];break}
 case '雲端同步':root.append(note('上傳索引不代表兩端已逐檔驗證。資料表沒有可靠的復原狀態前，不宣稱備份完成。'));specs=[rec.uploads];break;
 case '全屋智能':home(root);break;
 case 'LifeGuard':root.append(note('演練專用，未接通實體 SIM、119 或正式救援通報。緊急危險應使用正式求助管道。'));{const g=grid();for(const [t,d] of [['家庭警示','煙霧、瓦斯與用電異常需獨立合規告警設備。'],['求助與通報','保留人工確認及正式救援管道。'],['離線備援','供電與連線中斷時須維持基本警示能力。'],['安全驗收','先以模擬訊號驗證，實機測試需管控風險。']])g.append(block(t,d));root.append(g)}specs=[rec.drills];break;
 case '智慧農業':farm(root);break;
 case '安全管理':root.append(note('當前使用既有 CIYA 帳號及擁有者資料隔離。設備控制、記憶核准、原始音訊留存及權限變更均需專門審查。'));{const g=grid();for(const [t,d] of [['連線權限','瀏覽器權杖僅保存在記憶體。'],['資料保護','本頁文字和規劃草稿不會自動上傳。'],['設備狀態','設備撤銷及最後心跳由雲端紀錄提供。'],['實機安全','本頁不提供任意命令、實體馬達與緊急通報。']])g.append(block(t,d));root.append(g)}specs=[rec.devices,rec.audit];break;
 }
 await Promise.all(specs.map(s=>sectionRecords(root,s,my)));if(my===epoch&&token&&specs.length)status('雲端已登入 · 最近查詢 '+date(new Date()))
}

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


for(const [group,names] of groups){const h=el('div',group);h.className='nav-group';$('nav').append(h);const options=el('optgroup');options.label=group;for(const name of names){const b=button(name,()=>go(name));b.className='nav-item';$('nav').append(b);const op=el('option',name);op.value=name;options.append(op)}$('mobile-nav').append(options)}
$('mobile-nav').onchange=()=>go($('mobile-nav').value);
$('login').onsubmit=async e=>{e.preventDefault();$('signin').disabled=true;try{const r=await request('/auth/v1/token?grant_type=password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:$('email').value,password:$('password').value})},'');if(!r.access_token||!r.user?.id)throw Error('登入回傳不完整');token=r.access_token;uid=r.user.id;$('login').hidden=true;$('tools').hidden=false;status('雲端已登入');await load()}catch(e){status('登入失敗：'+e.message)}finally{$('password').value='';$('signin').disabled=false}};
$('refresh').onclick=load;$('logout').onclick=async()=>{const old=token;clear();try{await request('/auth/v1/logout?scope=local',{method:'POST'},old)}catch{status('已清除本頁登入；伺服器登出未確認')}};load();
