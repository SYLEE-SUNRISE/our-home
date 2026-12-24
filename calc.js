// 입주 자금 계산 엔진 (엑셀 '월별정산'·'요약' 시트와 같은 규칙)
(function(root){
const idx=m=>{const[y,n]=m.split('-').map(Number);return y*12+n-1};
const mon=i=>Math.floor(i/12)+'-'+String(i%12+1).padStart(2,'0');
const n=v=>(v===null||v===undefined||v==='')?0:Number(v)||0;
const has=v=>v!==null&&v!==undefined&&v!=='';
function calc(d,opt={}){
  const s=d.settings, end=idx(s.moveIn), start=idx(s.startMonth);
  const plan=opt.save??s.target;                       // 결산 전인 달에 가정하는 저축금
  const pm=p=>p.month==='입주'?s.moveIn:p.month;
  const pays=d.payments.map(p=>({...p,amount:n(p.amount),ym:p.method==='현금'?pm(p):''}));
  const sum=(f)=>pays.filter(f).reduce((a,p)=>a+p.amount,0);
  const byM=Object.fromEntries(d.months.map(m=>[m.month,m]));
  const rows=[]; let pv=null,last=-1;
  for(let i=start;i<=end;i++){
    const ym=mon(i), m=byM[ym]||{}, first=i===start;
    const done=has(m.fixed)||has(m.variable);
    const income=has(m.income)?n(m.income):n(s.income);
    const spend=done?n(m.fixed)+n(m.variable):null, rest=done?income-spend:null;
    const invest=n(m.invest), saving=done?(has(m.saving)?n(m.saving):rest-invest):null;
    const sub=has(m.sub)?n(m.sub):n(s.subDefault);
    const due=pays.filter(p=>p.method==='현금'&&p.ym===ym&&i<end), pay=due.reduce((a,p)=>a+p.amount,0);
    const deposit=i>=idx(s.depositMonth)?n(s.depositAfter):n(s.startDeposit);
    const depUp=first?0:Math.max(0,deposit-pv.deposit);
    const loanIn=ym===s.loanMonth?n(s.loanAmt):0, repay=n(m.repay);
    const r={ym,done,income,fixed:n(m.fixed),variable:n(m.variable),spend,rest,invest,saving,sub,memo:m.memo||'',by:m.by||'',at:m.at||'',
      ok:done?rest>=n(s.target):null,due,pay,deposit,depUp,loanIn,repay};
    if(first){ r.subs=n(s.startSub); r.expected=n(s.startParking); r.inv=0; r.own=sum(p=>p.method==='기납부')+pay; r.loan=loanIn-repay; }
    else{
      r.subs=pv.subs+sub; r.inv=pv.inv+invest; r.own=pv.own+pay; r.loan=pv.loan+loanIn-repay;
      r.expected=pv.parking+(done?saving-sub:plan-sub)-pay-depUp+loanIn-repay;
    }
    r.actual=done&&has(m.actual)?n(m.actual):null;
    r.parking=r.actual??r.expected;
    r.net=r.deposit+r.subs+r.parking+r.inv+r.own-r.loan;
    rows.push(r); pv=r; if(done)last=rows.length-1;
  }
  const cur=rows[Math.max(last,0)], fin=rows[rows.length-1], ci=idx(cur.ym), left=Math.max(0,end-ci);
  const contract=sum(p=>p.kind==='분양'), extra=sum(p=>p.kind==='부대');
  const loanPaid=sum(p=>p.method==='중도금대출');
  const before=sum(p=>p.method==='현금'&&p.ym&&idx(p.ym)>ci&&idx(p.ym)<end);
  const atMove=contract+extra-cur.own-loanPaid-before;  // 입주 때 낼 돈 (잔금+옵션+부대)
  const need=before+atMove;
  const cash=cur.parking+cur.subs+cur.deposit-cur.loan, moreLoan=n(s.finalLoan)-loanPaid;
  const gap=Math.max(0,need-cash-moreLoan);
  const fut=rows.slice(Math.max(last,0));
  const low=fut.reduce((a,r)=>r.parking<a.parking?r:a,fut[0]);
  const finalGap=fin.parking+fin.deposit+fin.subs-fin.loan+moreLoan-atMove;
  // 도중에 한 번도 마이너스가 안 되려면 매달 얼마?
  let noMinus=0,noMinusAt=null;
  fut.slice(1).forEach((r,k)=>{const x=plan-r.parking/(k+1);if(x>noMinus){noMinus=x;noMinusAt=r.ym}});
  const next=rows[last+1]||null;
  const np=rows.slice(last+1).find(r=>r.due.length||r.depUp);
  return{rows,cur,last,left,next,contract,extra,total:contract+extra,loanPaid,before,atMove,need,cash,moreLoan,gap,
    perMonth:left?gap/left:gap,low,finalGap,noMinus,noMinusAt,nextPay:np,pays,
    done:rows.filter(r=>r.done),prev:last>0?rows[last-1]:null};
}
const api={calc,idx,mon,n,has}; if(typeof module!=='undefined')module.exports=api; else root.Fund=api;
})(this);
