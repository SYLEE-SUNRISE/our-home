{
const {calc,idx,mon,n,has}=Fund, $=s=>document.querySelector(s), app=$('#app'), dlg=$('#dlg');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const com=v=>Math.round(v).toLocaleString('ko-KR');
// 1억 9,636만
const man=v=>{const a=Math.round(Math.abs(v)/1e4),e=Math.floor(a/1e4),r=a%1e4;return (v<0&&a?'−':'')+(e?e+'억'+(r?' '+com(r)+'만':''):com(r)+'만')};
const ko=m=>{const[y,k]=m.split('-');return y+'년 '+(+k)+'월'}, sh=m=>m.slice(2).replace('-','.');
// '11월 결산' = 11/24 ~ 12/23 에 쓴 돈, 12월 23일에 결산
const closeDay=m=>{const[y,k]=mon(idx(m)+1).split('-').map(Number);return new Date(y,k-1,data.settings.payDay)};
const span=m=>`${+m.slice(5)}/${data.settings.payDay+1} ~ ${closeDay(m).getMonth()+1}/${data.settings.payDay}`;
const isDue=m=>new Date()>=closeDay(m);
const store={get:k=>{try{return localStorage.getItem('home.'+k)}catch{return null}},set:(k,v)=>{try{v===null?localStorage.removeItem('home.'+k):localStorage.setItem('home.'+k,v)}catch{}}};
let data=null,tab='home',demo=false,what=null,form=null,dirty=false,busy=false,synced=null;

const DEMO={settings:{moveIn:'2029-12',income:6000000,target:3000000,subDefault:0,payDay:23,startMonth:'2026-10',startDeposit:50000000,startParking:30000000,startSub:5000000,depositAfter:50000000,depositMonth:'2027-02',loanAmt:0,loanMonth:'2027-02',finalLoan:350000000},
payments:[{name:'계약금',amount:50000000,month:'',method:'기납부',kind:'분양'},{name:'중도금 1~4차',amount:200000000,month:'',method:'중도금대출',kind:'분양'},{name:'중도금 5차',amount:50000000,month:'2028-12',method:'현금',kind:'분양'},{name:'중도금 6차',amount:50000000,month:'2029-05',method:'현금',kind:'분양'},{name:'입주 잔금',amount:150000000,month:'입주',method:'현금',kind:'분양'},{name:'취득세',amount:15000000,month:'입주',method:'현금',kind:'부대'}],
months:[{month:'2026-10',income:6000000,fixed:1200000,variable:1500000,memo:'예시',invest:0,sub:0},{month:'2026-11',income:6200000,fixed:1200000,variable:1400000,memo:'',invest:0,sub:0}]};

const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2600)};
async function call(action,body={}){
  if(demo)return demoSave(action,body);
  const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),30000);
  let j;try{const r=await fetch(window.API,{method:'POST',body:JSON.stringify({action,token:store.get('token'),by:store.get('name')||'',...body}),signal:ctl.signal});j=await r.json()}
  catch{throw Error('연결이 안 됐어요. 인터넷을 확인하고 다시 눌러 주세요.')}finally{clearTimeout(t)}
  if(j.auth===false){store.set('token',null);data=null;login(j.error);throw Error(j.error||'비밀번호를 다시 입력해 주세요.')}
  if(j.data){data=j.data;synced=new Date()}
  if(!j.ok)throw Error(j.error||'저장하지 못했어요.');
  return j}
function demoSave(a,b){if(a==='saveMonth'){data.months=data.months.filter(m=>m.month!==b.row.month);if(!b.clear)data.months.push({...b.row,by:'예시'});data.months.sort((x,y)=>x.month<y.month?-1:1)}if(a==='saveSettings')Object.assign(data.settings,b.settings);if(a==='savePayments')data.payments=b.payments;return{ok:true}}

function login(err){
  app.innerHTML=`<main class="login"><form id="lf"><h1>우리집<br>입주 자금</h1>${window.API?`
  <label class="f" for="pw">비밀번호<div class="in"><input class="t" id="pw" type="password" autocomplete="current-password" required></div></label>
  <label class="f" for="nm">내 이름<small>누가 결산했는지 표시돼요</small><div class="in"><input class="t" id="nm" maxlength="10" required value="${esc(store.get('name'))}"></div></label>
  <p class="red" id="le" role="alert" style="margin-bottom:10px;font-weight:600">${esc(err)}</p><button class="big" id="lb">들어가기</button>`:
  `<p style="margin-bottom:18px">구글 시트를 연결하면 바로 쓸 수 있어요.</p>`}<button type="button" id="dm" style="width:100%;font-weight:600;margin-top:8px">예시 숫자로 둘러보기</button></form></main>`;
  $('#dm').onclick=()=>{demo=true;data=structuredClone(DEMO);render()};
  $('#lf').onsubmit=async e=>{e.preventDefault();const b=$('#lb');b.disabled=true;b.textContent='확인하는 중…';store.set('name',$('#nm').value.trim());
    try{const j=await call('login',{password:$('#pw').value});store.set('token',j.token);render()}catch(x){const l=$('#le');if(l){l.textContent=x.message;$('#lb').disabled=false;$('#lb').textContent='들어가기'}}}}

const ICON={home:'<path d="M5 21V4h9v17M14 10h5v11M3 21h18M8 8h3M8 12h3M8 16h3"/>',settle:'<path d="M4 20l1-4L16 5l3 3L8 19zM13 21h8"/>',pay:'<path d="M4 6h16v15H4zM4 10h16M8 3v4M16 3v4M8 15h4"/>',set:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'};
function render(){
  if(!data)return login();
  const c=calc(data);
  app.innerHTML=(demo?'<div class="demo">예시 숫자입니다. 실제 데이터가 아니에요.</div>':'')+`<main id="v">${{home,settle,pay:pays,set:sets}[tab](c)}</main><nav><div>${[['home','현황'],['settle','결산'],['pay','납부 일정'],['set','설정']].map(([k,t])=>`<button data-tab="${k}" ${k===tab?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${t}</button>`).join('')}</div></nav>`;
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>go(b.dataset.tab));
  ({home:homeOn,settle:settleOn,pay:payOn,set:setOn})[tab](c)}
function go(t,ym){tab=t;dirty=false;form=ym||null;render();scrollTo(0,0)}

/* ── 현황 ── */
function building(c){
  const T=c.total,parts=[['paid',c.cur.own],['loan',c.loanPaid+c.moreLoan],['cash',Math.max(0,c.cash)]];
  let acc=0;const cut=parts.map(([k,v])=>[k,Math.min(100,Math.round((acc+=v)/T*100))]);
  let w='';for(let i=0;i<100;i++){const f=Math.floor(i/5),x=16+(i%5)*20,y=292-f*14.2,k=(cut.find(z=>i<z[1])||['empty'])[0];
    w+=`<rect x="${x}" y="${y}" width="15" height="9.6" rx="1.5" fill="var(--${k})" ${k==='empty'?'stroke="var(--red)" stroke-width="1.2" stroke-dasharray="2.5 2"':''}/>`}
  const pct=Math.min(100,Math.round(acc/T*100));
  return{pct,svg:`<svg viewBox="0 0 128 326" role="img" aria-label="총 ${man(T)}원 중 ${pct}% 준비됨"><path d="M48 14V4h32v10" fill="var(--paid)"/><rect x="6" y="12" width="116" height="314" fill="var(--soft)"/><path d="M110 12h12v314h-12z" fill="var(--line)"/>${w}<rect x="50" y="307" width="28" height="19" fill="var(--paid)"/></svg>`}}
function home(c){
  const b=building(c),r=c.cur,s=data.settings,today=new Date(),d=Math.max(0,Math.ceil((new Date(...s.moveIn.split('-').map((x,i)=>x-i),1)-today)/864e5));
  const g=(k)=>c.prev?r[k]-c.prev[k]:0,dl=v=>v?`<span class="${v>0?'grn':'red'}">지난달보다 ${v>0?'+':''}${man(v)}</span>`:'';
  const due=c.next&&isDue(c.next.ym);
  const A=[['행복주택 보증금',r.deposit,'cash'],['파킹통장',r.parking,'loan'],['청약·적금',r.subs,'gold'],['투자',r.inv,'sun'],['분양권 (낸 돈)',r.own,'paid']],at=A.reduce((x,y)=>x+Math.max(0,y[1]),0);
  const np=c.nextPay;
  return`<section class="hero"><div class="top"><span>입주까지 ${com(d)}일</span><button id="rf">${synced?`${synced.getHours()}:${String(synced.getMinutes()).padStart(2,'0')} 기준 · `:''}새로고침</button></div>
  <h1>${c.gap?man(c.gap)+'원<br>더 모으면 돼요':'입주 자금<br>다 모았어요'}</h1><p>총 ${man(c.total)}원 중 ${b.pct}% 준비됐어요</p>
  <div class="apt">${b.svg}<div class="keys">
   ${c.gap?`<div><i style="border:1.5px dashed var(--red)"></i><span>더 모을 돈</span><b class="red">${man(c.gap)}</b></div>`:''}
   <div><i style="background:var(--cash)"></i><span>가진 돈 (통장·보증금)</span><b>${man(c.cash)}</b></div>
   <div><i style="background:var(--loan)"></i><span>대출로 낼 돈</span><b>${man(c.loanPaid+c.moreLoan)}</b></div>
   <div><i style="background:var(--paid)"></i><span>이미 낸 돈</span><b>${man(r.own)}</b></div>
   <p class="sub" style="color:inherit">창문 한 칸이 1%예요</p></div></div></section>
  ${c.next?`<section><button class="call" id="ns"><span><b>${due?`${+c.next.ym.slice(5)}월 결산할 차례예요`:`다음 결산은 ${closeDay(c.next.ym).getMonth()+1}월 ${s.payDay}일`}</b>${+c.next.ym.slice(5)}월 결산 · ${span(c.next.ym)}에 쓴 돈</span><span aria-hidden="true" style="font-size:22px">→</span></button></section>`:''}
  ${r.done?`<section><h2>${+r.ym.slice(5)}월 결산</h2><p class="num ${r.ok?'grn':'red'}">${man(r.rest)}원 남겼어요</p><p class="sub">목표 ${man(s.target)}원보다 ${man(Math.abs(r.rest-s.target))}원 ${r.ok?'더 모았어요':'모자라요'}</p></section>`:''}
  <section><h2>매달 얼마씩 모을까?</h2><p class="num"><span id="wv"></span>원씩 모으면</p><p id="wr" style="font-weight:600;min-height:48px"></p>
  <input type="range" id="wi" min="2000000" max="10000000" step="100000" aria-label="매달 모을 금액"><div class="sub" style="margin-bottom:14px;display:flex;justify-content:space-between"><span>200만</span><button class="ghost" id="w0">목표 ${man(s.target)}으로</button><span>1,000만</span></div>
  <p class="sub">파킹통장 예상 잔고</p><svg id="chart" role="img" aria-label="입주까지 파킹통장 예상 잔고"></svg><p id="tip"></p></section>
  ${np?`<section><h2>다음에 나갈 돈</h2><p class="num">${man(np.pay+np.depUp-np.loanIn)}원</p><p class="sub">${ko(np.ym)} · ${esc([...np.due.map(p=>p.name),...(np.depUp?['보증금 증액'+(np.loanIn?` (대출 ${man(np.loanIn)} 빼고)`:'')]:[])].join(', '))}</p><p class="sub">내고 나면 파킹통장에 ${man(np.parking)}원 남을 예정</p></section>`:''}
  <section><h2>우리 자산 ${man(r.net)}원</h2><p style="font-size:14px;font-weight:600">${dl(g('net'))}</p><div class="stack">${A.filter(a=>a[1]>0).map(a=>`<i style="width:${a[1]/at*100}%;background:var(--${a[2]})"></i>`).join('')}</div>
  ${A.filter(a=>a[1]).map(a=>`<div class="row"><span><i class="dot" style="background:var(--${a[2]})"></i>${a[0]}</span><b>${man(a[1])}</b></div>`).join('')}${r.loan?`<div class="row"><span>대출</span><b class="red">−${man(r.loan)}</b></div>`:''}</section>`}
function homeOn(c){
  $('#rf').onclick=()=>demo?0:sync(true);if($('#ns'))$('#ns').onclick=()=>go('settle',c.next.ym);
  const wi=$('#wi');const up=()=>{const v=+wi.value,k=calc(data,{save:v});what=v;$('#wv').textContent=man(v);
    const f=k.rows.slice(Math.max(k.last,0)).find(r=>r.parking<0),e=$('#wr');
    e.className=f||k.finalGap<-1e4?'red':'grn';
    e.textContent=f?`${ko(f.ym)}에 ${man(-f.parking)}원이 모자라요${f.due.length?` (${f.due.map(p=>p.name).join(', ')})`:''}`:k.finalGap<-1e4?`입주할 때 ${man(-k.finalGap)}원이 모자라요`:`입주할 때까지 모자라지 않아요. ${man(k.finalGap)}원 남아요`;
    chart(k)};
  wi.value=what??data.settings.target;wi.oninput=up;$('#w0').onclick=()=>{wi.value=data.settings.target;up()};up()}
function chart(c){
  const el=$('#chart'),W=el.clientWidth||340,H=230,R=c.rows,pt=30,pb=24,ys=R.map(r=>r.parking),hi=Math.max(...ys)*1.05,lo=Math.min(0,...ys)*1.15;
  const X=i=>6+i*(W-12)/(R.length-1),Y=v=>pt+(hi-v)/(hi-lo||1)*(H-pt-pb),z=Y(0),pts=R.map((r,i)=>X(i).toFixed(1)+','+Y(r.parking).toFixed(1)).join(' ');
  const area=`M${X(0)},${z} L${pts.replace(/ /g,' L')} L${X(R.length-1)},${z}Z`;
  const yr=R.map((r,i)=>r.ym.endsWith('-01')?`<text x="${X(i)}" y="${H-5}">${r.ym.slice(0,4)}</text><path d="M${X(i)} ${pt}V${H-pb}" stroke="var(--line)"/>`:'').join('');
  const ev=R.map((r,i)=>{const v=r.pay+r.depUp-r.loanIn;if(v<5e6||!i)return'';const t=r.depUp?'보증금':r.due.map(p=>p.name).join(','),y=Math.max(12,Y(R[i-1].parking)-9);return`<text x="${Math.max(44,Math.min(W-4,X(i)-4))}" y="${y}" text-anchor="end" style="font-weight:700;fill:var(--ink);paint-order:stroke;stroke:var(--bg);stroke-width:4px">${esc(t)}</text>`}).join('');
  el.setAttribute('viewBox',`0 0 ${W} ${H}`);
  el.innerHTML=`<defs><clipPath id="u"><rect width="${W}" height="${z}"/></clipPath><clipPath id="d"><rect y="${z}" width="${W}" height="${H}"/></clipPath></defs>${yr}<g clip-path="url(#u)"><path d="${area}" fill="var(--cash)" opacity=".2"/><polyline points="${pts}" fill="none" stroke="var(--cash)" stroke-width="2.5"/></g><g clip-path="url(#d)"><path d="${area}" fill="var(--red)" opacity=".28"/><polyline points="${pts}" fill="none" stroke="var(--red)" stroke-width="2.5"/></g><path d="M0 ${z}H${W}" stroke="var(--sub)"/><text x="2" y="${z+(lo<0?13:-4)}">0원</text>${ev}<g id="cur"></g>`;
  const show=i=>{const r=R[i];$('#cur').innerHTML=`<path d="M${X(i)} ${pt-6}V${H-pb}" stroke="var(--ink)" stroke-dasharray="3 3"/><circle cx="${X(i)}" cy="${Y(r.parking)}" r="5" fill="${r.parking<0?'var(--red)':'var(--cash)'}" stroke="var(--bg)" stroke-width="2"/>`;$('#tip').textContent=`${ko(r.ym)} ${r.done?'':'예상 '}${man(r.parking)}원`};
  el.onpointermove=el.onpointerdown=e=>{const b=el.getBoundingClientRect();show(Math.max(0,Math.min(R.length-1,Math.round((e.clientX-b.left-6)/(W-12)*(R.length-1)))))};
  show(R.indexOf(c.low))}

/* ── 결산 ── */
const fld=(id,t,v,h='')=>`<label class="f" for="${id}">${t}${h?`<small>${h}</small>`:''}<div class="in"><input id="${id}" inputmode="numeric" autocomplete="off" data-won value="${has(v)?com(v):''}" placeholder="0"><em>원</em></div></label>`;
const val=id=>{const t=$('#'+id).value.replace(/[^\d-]/g,'');return t===''||t==='-'?null:Number(t)};
const won=(root,cb)=>root.querySelectorAll('[data-won]').forEach(e=>e.addEventListener('input',()=>{const neg=e.value.trim().startsWith('-'),d=e.value.replace(/\D/g,''),after=e.value.slice(e.selectionStart).replace(/\D/g,'').length;e.value=(neg?'-':'')+(d?com(+d):'');let p=e.value.length,k=after;while(k>0&&p>0){p--;if(/\d/.test(e.value[p]))k--}e.setSelectionRange(p,p);cb&&cb()}));
function settle(c){
  form=form||(c.next&&(isDue(c.next.ym)||!c.cur.done)?c.next.ym:c.cur.ym);const i=c.rows.findIndex(r=>r.ym===form),r=c.rows[i],m=data.months.find(x=>x.month===form)||{},pv=c.rows[i-1],s=data.settings,max=c.rows.indexOf(c.next||c.cur);
  return`<section><div class="mpick"><button id="mp" aria-label="이전 달" ${i<1?'disabled':''}>‹</button><div style="text-align:center"><b>${ko(form)} 결산</b><div class="sub">${span(form)}${r.done?' · 결산 완료'+(r.by?' ('+esc(r.by)+')':''):''}</div></div><button id="mn" aria-label="다음 달" ${i>=max?'disabled':''}>›</button></div>
  <form id="sf">${fld('income','들어온 돈',r.income)}${fld('fixed','고정지출',m.fixed)}${fld('variable','유동지출',m.variable)}
  <label class="f" for="memo">메모<div class="in"><input class="t" id="memo" maxlength="100" value="${esc(m.memo)}" placeholder="큰 지출이 있었다면"></div></label>
  <div class="res" id="rs"></div>
  ${fld('sub','청약·적금에 넣은 돈',has(m.sub)?m.sub:(pv&&pv.done?pv.sub:s.subDefault),r.done?'':'지난달 금액으로 채워 뒀어요')}${fld('invest','투자한 돈',m.invest||0)}
  <details ${has(m.actual)||n(m.repay)?'open':''}><summary>대출 상환 · 통장 잔고 맞추기</summary>${fld('repay','대출 갚은 돈',m.repay||0)}${fld('actual','파킹통장 실제 잔고',m.actual,'계산과 다를 때만 넣으세요. 이 금액부터 이어서 계산해요')}</details>
  <div id="af"></div><button class="big" id="sb">${r.done?'고쳐서 저장':'결산 저장'}</button>${r.done&&i===c.last&&i>0?'<button type="button" id="cl" class="red" style="width:100%;margin-top:6px;font-weight:600">이 달 결산 취소</button>':''}</form></section>
  <section><h2>지난 결산</h2>${c.done.length?[...c.done].reverse().map(x=>{const mx=Math.max(...c.done.map(y=>y.rest),s.target)*1.05;return`<button class="hist" data-m="${x.ym}"><span><b>${ko(x.ym)}</b><b class="${x.ok?'grn':'red'}">${man(x.rest)} 남김</b></span><span class="sub"><span>번 돈 ${man(x.income)} · 쓴 돈 ${man(x.spend)}</span></span><span class="bar"><i style="width:${Math.max(0,x.rest/mx*100)}%;background:var(--${x.ok?'cash':'red'})"></i><u style="left:${s.target/mx*100}%"></u></span>${x.memo?`<span class="sub">${esc(x.memo)}</span>`:''}</button>`}).join('')+`<p class="sub" style="margin-top:10px">세로선이 목표 ${man(s.target)}이에요. 누르면 고칠 수 있어요.</p>`:'<p class="sub">아직 결산한 달이 없어요.</p>'}</section>`}
function rowOf(){const o={month:form,memo:$('#memo').value.trim()};for(const k of['income','fixed','variable','sub','invest','repay','actual'])o[k]=val(k);
  if(o.fixed===null&&o.variable===null)return o;o.fixed=n(o.fixed);o.variable=n(o.variable);if(o.income===null)o.income=0;o.saving=o.income-o.fixed-o.variable-n(o.invest);return o}
function settleOn(c){
  const old=data.months.find(x=>x.month===form);
  const live=()=>{const o=rowOf(),rs=$('#rs'),af=$('#af'),sb=$('#sb');
    if(o.fixed===null){rs.className='res';rs.innerHTML='<b>지출을 넣으면 결과가 바로 나와요</b>';af.innerHTML='';sb.disabled=true;return}
    sb.disabled=busy;const k=calc({...data,months:[...data.months.filter(m=>m.month!==form),o]}),r=k.rows.find(x=>x.ym===form),t=data.settings.target;
    rs.className='res '+(r.ok?'ok':'no');rs.innerHTML=`<p class="num">${man(r.rest)}원 남았어요</p><b>목표보다 ${man(Math.abs(r.rest-t))}원 ${r.ok?'더 모았어요':'모자라요'}</b>`;
    const w=n(o.invest)+n(o.sub)>r.rest&&r.rest>=0;
    af.innerHTML=`<div class="res">${r.pay||r.depUp?`<div class="row"><span>${esc([...r.due.map(p=>p.name),...(r.depUp?['보증금 증액']:[])].join(', '))}</span><b>−${man(r.pay+r.depUp)}</b></div>`:''}${r.loanIn?`<div class="row"><span>대출 받은 돈</span><b>+${man(r.loanIn)}</b></div>`:''}<div class="row"><span>파킹통장 잔고<br><span class="sub">${com(r.expected)}원으로 계산됨</span></span><b>${man(r.parking)}</b></div><div class="row"><span>앞으로 더 모을 돈</span><b>${man(k.gap)}</b></div>${w?'<p class="red" style="font-size:14px;font-weight:600">적금과 투자가 남은 돈보다 많아요. 모자란 만큼 파킹통장에서 빠져요.</p>':''}</div>`};
  won($('#sf'),live);$('#sf').addEventListener('input',()=>{dirty=true});live();
  const mv=k=>()=>{if(dirty){ask('저장하지 않은 내용이 있어요','저장하지 않고 다른 달로 갈까요?','이동하기',()=>go('settle',k))}else go('settle',k)};
  $('#mp').onclick=mv(mon(idx(form)-1));$('#mn').onclick=mv(mon(idx(form)+1));
  document.querySelectorAll('[data-m]').forEach(b=>b.onclick=mv(b.dataset.m));
  const send=async(row,clear)=>{const b=$('#sb'),m=form;busy=true;b.disabled=true;b.textContent='저장하는 중…';
    try{await call('saveMonth',{row,clear,prevAt:old?.at||''});busy=false;go('home');toast(clear?'결산을 취소했어요':`${+m.slice(5)}월 결산을 저장했어요`)}
    catch(e){busy=false;toast(e.message);if($('#sb')){$('#sb').textContent='다시 저장';$('#sb').disabled=false}}};
  $('#sf').onsubmit=e=>{e.preventDefault();if(!busy)send(rowOf())};
  if($('#cl'))$('#cl').onclick=()=>ask('결산을 취소할까요?',ko(form)+'에 넣은 지출과 메모가 지워져요.','취소하기',()=>send({month:form},true))}

/* ── 납부 일정 ── */
function pays(c){
  const L=data.payments.map((p,i)=>({...p,i,ym:p.method==='현금'?(p.month==='입주'?data.settings.moveIn:p.month):'',amount:n(p.amount)})),ci=idx(c.cur.ym);
  const isPaid=p=>p.method==='기납부'||(p.ym&&idx(p.ym)<=ci&&p.ym<data.settings.moveIn);
  const g=[['앞으로 우리 돈으로 낼 것',L.filter(p=>p.method==='현금'&&!isPaid(p)&&p.month!=='입주').sort((a,b)=>a.ym<b.ym?-1:1)],['입주할 때 낼 것',L.filter(p=>p.month==='입주')],['대출로 내는 것',L.filter(p=>p.method==='중도금대출')],['이미 낸 것',L.filter(isPaid)]];
  return g.filter(x=>x[1].length).map(([t,a],k)=>`<section><h2 style="display:flex;justify-content:space-between"><span>${t}</span><span>${man(a.reduce((s,p)=>s+p.amount,0))}</span></h2>${a.map(p=>`<button class="pay ${isPaid(p)?'x':''}" data-p="${p.i}"><time>${p.ym?sh(p.ym):p.method==='기납부'?'완료':'대출'}</time><span>${esc(p.name)}</span><b>${man(p.amount)}</b></button>`).join('')}${k?'':'<button class="ghost" id="ap" style="margin-top:14px;width:100%">+ 낼 돈 추가</button>'}</section>`).join('')+
  `<section><h2>입주할 때 돈이 되는 것</h2>${[['행복주택 보증금',c.rows.at(-1).deposit],['잔금대출 (중도금 갚고 남는 돈)',c.moreLoan],['청약·적금',c.rows.at(-1).subs]].map(x=>`<div class="row"><span>${x[0]}</span><b>${man(x[1])}</b></div>`).join('')}</section>`}
function payOn(){document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>payEdit(+b.dataset.p));if($('#ap'))$('#ap').onclick=()=>payEdit(-1)}
function payEdit(i){
  const p=i<0?{name:'',amount:null,month:'입주',method:'현금',kind:'부대'}:data.payments[i],cash=p.method==='현금';
  dlg.innerHTML=`<form id="pf"><h2>${i<0?'낼 돈 추가':'납부 고치기'}</h2><label class="f" for="pn">이름<div class="in"><input class="t" id="pn" required maxlength="30" value="${esc(p.name)}"></div></label>${fld('pa','금액',p.amount)}
  ${cash?`<label class="f" for="pt" style="display:flex;align-items:center;gap:10px"><input type="checkbox" id="pt" style="width:22px;height:22px" ${p.month==='입주'?'checked':''}>입주할 때 내기</label><label class="f" for="pm" id="pw2">내는 달<div class="in"><input class="t" id="pm" type="month" value="${p.month==='입주'?'':esc(p.month)}"></div></label>`:''}
  <div class="two"><button type="button" class="ghost" id="px">닫기</button><button class="big" id="ps">저장</button></div>${i<0?'':'<button type="button" class="red" id="pd" style="width:100%;font-weight:600;margin-top:6px">삭제</button>'}</form>`;
  dlg.showModal();won(dlg);const tg=()=>{if(cash){$('#pw2').hidden=$('#pt').checked;$('#pm').required=!$('#pt').checked}};tg();if(cash)$('#pt').onchange=tg;$('#px').onclick=()=>dlg.close();
  const base=JSON.stringify(data.payments),save=async list=>{$('#ps').disabled=true;try{await call('savePayments',{payments:list,base});dlg.close();render();toast('저장했어요')}catch(e){toast(e.message);if($('#ps'))$('#ps').disabled=false}};
  $('#pf').onsubmit=e=>{e.preventDefault();const q={...p,name:$('#pn').value.trim(),amount:n(val('pa'))};if(cash)q.month=$('#pt').checked?'입주':$('#pm').value;if(cash&&!/^(입주|\d{4}-\d\d)$/.test(q.month))return toast('내는 달을 2029-05처럼 넣어 주세요');const l=[...data.payments];i<0?l.push(q):l[i]=q;save(l)};
  if($('#pd'))$('#pd').onclick=()=>{const nm=p.name;ask('삭제할까요?',nm+' '+man(n(p.amount))+'원',"삭제",()=>call('savePayments',{payments:data.payments.filter((_,k)=>k!==i),base}).then(()=>{render();toast('삭제했어요')},e=>toast(e.message)))}}
function ask(t,b,ok,fn){dlg.innerHTML=`<h2>${esc(t)}</h2><p style="margin-bottom:18px">${esc(b)}</p><div class="two"><button class="ghost" id="an">그대로 두기</button><button class="big" id="ay">${esc(ok)}</button></div>`;if(!dlg.open)dlg.showModal();$('#an').onclick=()=>dlg.close();$('#ay').onclick=()=>{dlg.close();fn()}}

/* ── 설정 ── */
const SF=[['target','매달 모을 목표','이보다 적게 남기면 실패로 표시돼요'],['income','한 달 수입 (기본값)','결산할 때 미리 채워지는 금액'],['finalLoan','잔금대출 총액','중도금대출을 갚는 금액까지 포함'],['depositAfter','증액 후 행복주택 보증금',''],['loanAmt','보증금 증액 때 받을 대출','']];
const mf=(id,t)=>`<label class="f" for="${id}">${t}<div class="in"><input class="t" id="${id}" type="month" required value="${esc(data.settings[id])}"></div></label>`;
function sets(){const s=data.settings;return`<section><h2>기본 계획</h2><form id="tf">${SF.map(([k,t,h])=>fld(k,t,s[k],h)).join('')}<div class="two">${mf('moveIn','입주하는 달')}${mf('depositMonth','보증금 증액하는 달')}</div><button class="big" id="ts">저장</button></form></section>
  <section><h2>이 휴대폰</h2><p>${demo?'예시로 보는 중이에요':esc(store.get('name'))+' 이름으로 결산해요'}</p><button class="ghost" id="lo" style="margin-top:12px">${demo?'예시 끝내기':'로그아웃'}</button></section>${demo||!window.SHEET?'':`<p style="text-align:center;padding:4px 20px 20px"><a class="sub" href="${esc(window.SHEET)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px">구글 시트 원본 보기</a></p>`}`}
function setOn(){won($('#tf'));$('#tf').addEventListener('input',()=>{dirty=true});
  $('#tf').onsubmit=async e=>{e.preventDefault();const o={};SF.forEach(([k])=>o[k]=n(val(k)));for(const k of['moveIn','depositMonth']){o[k]=$('#'+k).value;if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(o[k]))return toast('달은 2029-12처럼 넣어 주세요')}o.loanMonth=o.depositMonth;
    const last=calc(data).cur.ym;if(o.moveIn<=last)return toast('입주하는 달은 마지막 결산보다 뒤여야 해요');
    const b=$('#ts');b.disabled=true;try{await call('saveSettings',{settings:o});what=null;dirty=false;render();toast('저장했어요')}catch(x){toast(x.message);if($('#ts'))$('#ts').disabled=false}};
  $('#lo').onclick=()=>{store.set('token',null);demo=false;data=null;tab='home';login()}}

async function sync(loud){if(demo||busy||!store.get('token'))return;const b=JSON.stringify(data);
  try{await call('load');if(!dirty&&!dlg.open&&(loud||JSON.stringify(data)!==b)){const y=scrollY;render();scrollTo(0,y)}if(loud)toast('최신 상태예요')}catch(e){if(loud||!data){toast(e.message)}if(!data&&store.get('token')){app.innerHTML=`<main class="login"><form><h1>불러오지 못했어요</h1><button class="big">다시 시도</button></form></main>`;$('form').onsubmit=x=>{x.preventDefault();start()}}}}
function start(){if(window.API&&store.get('token')){app.innerHTML='<main class="login"><form><h1>우리집<br>입주 자금</h1><p>불러오는 중…</p></form></main>';sync().then(()=>data&&render())}else login()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&data)sync()});setInterval(()=>{if(!document.hidden&&data)sync()},60000);
let rw=innerWidth;addEventListener('resize',()=>{if(innerWidth!==rw){rw=innerWidth;if(tab==='home'&&data)render()}});
start();
}
