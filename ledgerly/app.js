const $=id=>document.getElementById(id);
const paths={Overview:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',Expenses:'<path d="M4 7h15m-4-4 4 4-4 4M20 17H5m4-4-4 4 4 4"/>',Invoices:'<path d="M5 3l2 1 2-1 3 1 3-1 2 1 2-1v18l-3-2-4 2-4-2-3 2zM9 8h6m-6 4h6"/>',Food:'<path d="M4 3v5q3 5 6 0V3M7 3v18m12 0V3q-6 3-5 11h5"/>',Travel:'<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M8 7V4h8v3M7 7v13m10-13v13"/>',Entertainment:'<path d="M9 17V6l11-3v12M9 17c0 4-7 5-7 1s7-5 7-1zm11-2c0 4-7 5-7 1s7-5 7-1z"/>',Study:'<path d="m2 9 10-5 10 5-10 5zM6 12v5q6 5 12 0v-5"/>',Utilities:'<path d="m14 2-9 12h7l-2 8 10-13h-7z"/>',Other:'<rect x="4" y="6" width="16" height="15" rx="2"/><path d="M8 7V5a4 4 0 0 1 8 0v2"/>',wallet:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M5 6V4l12-2v4m4 5h-6v5h6"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5m10-5v5M3 11h18"/>',plus:'<path d="M12 5v14M5 12h14"/>',arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',wifi:'<path d="M2 8q10-9 20 0M5 12q7-6 14 0m-11 4q4-4 8 0m-4 4h.01"/>'};
const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[n]+'</svg>';
const cats={Food:['#efad43','#fff2db','#a77221'],Travel:['#7296dc','#eaf0fc','#4d73b6'],Entertainment:['#a389ca','#f2ebfa','#8969b0'],Study:['#6caf98','#e6f4ef','#3d866f'],Utilities:['#dc8d71','#fceee7','#b56c4e'],Other:['#9aa3ae','#eef0f3','#6b7582']};
const now=new Date(), iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'),today=iso(now),month=today.slice(0,7);
paths.Health='<path d="M20 4c-3-2-6 0-8 2-2-2-5-4-8-2-5 4-1 9 8 16 9-7 13-12 8-16z"/>';
cats.Health=['#65aaa7','#ddf5f2','#307470'];
// Fictional starter entries, dated in the current month.
const examples=[
  ['01','Neighborhood market','Food',1260],
  ['02','City rail pass','Travel',850],
  ['03','Sketching workshop','Study',640],
  ['04','Cinema tickets','Entertainment',480],
  ['05','Home internet','Utilities',720],
  ['06','Lunch at Juniper Cafe','Food',345],
  ['07','Swimming session','Health',290]
].map(([day,name,cat,amount],i)=>({id:'sample-expense-'+i,date:month+'-'+day,name,cat,amount,type:'expense',currency:'INR'}));
examples.push(
  {id:'sample-music',date:month+'-09',name:'Echo Music',cat:'Entertainment',amount:149,type:'subscription',interval:'Monthly',currency:'INR'},
  {id:'sample-learning',date:month+'-18',name:'Studio Classes',cat:'Study',amount:399,type:'subscription',interval:'Monthly',currency:'INR'},
  {id:'sample-invoice',date:month+'-22',name:'Water service',cat:'Utilities',amount:420,type:'invoice',currency:'INR'}
);
const storageKey='new-era-ledgerly-v1';
function loadRecords(){
  const saved=localStorage.getItem(storageKey);
  return saved===null?examples:JSON.parse(saved);
}
let records=loadRecords(),page='Overview',period=records.some(r=>r.date.startsWith(month))?month:(records.find(r=>r.currency==='INR')?.date.slice(0,7)||month),currency='INR';
const categoryLabel=c=>c==='Food'?'Food &amp; Dining':c;
const money=v=>v.toLocaleString(currency==='INR'?'en-IN':'en-US',{style:'currency',currency}), esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),fmt=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'}),sum=a=>a.reduce((s,r)=>s+r.amount,0);
const tile=(cat,n)=>'<span class="tile" style="background:'+cats[cat][1]+';color:'+cats[cat][2]+'">'+icon(n||cat)+'</span>';
const head=(title,sub,link)=>'<div class="cardhead"><div><h2>'+title+'</h2><p>'+sub+'</p></div>'+(link?'<button class="textbtn" data-page="'+link+'">View all '+icon('arrow')+'</button>':'')+'</div>';
paths.Subscriptions='<path d="M20 8a8 8 0 0 0-14-2L3 9m0-5v5h5m-4 7a8 8 0 0 0 14 2l3-3m0 5v-5h-5"/>';
const intervals=['Weekly','Every two weeks','Monthly','Quarterly','Yearly'];
function scheduledCharges(plans,reportMonth){
  const [year,monthNumber]=reportMonth.split('-').map(Number);
  const days=new Date(Date.UTC(year,monthNumber,0)).getUTCDate();
  const charges=[];
  for(const plan of plans){
    const [startYear,startMonth,startDay]=plan.date.split('-').map(Number);
    const monthGap=(year-startYear)*12+monthNumber-startMonth;
    if(monthGap<0)continue;
    const first=Date.UTC(startYear,startMonth-1,startDay);
    for(let day=1;day<=days;day++){
      const dayGap=(Date.UTC(year,monthNumber-1,day)-first)/86400000;
      if(dayGap<0)continue;
      const weeks={'Weekly':7,'Every two weeks':14};
      const months={'Monthly':1,'Quarterly':3,'Yearly':12};
      const due=weeks[plan.interval]?dayGap%weeks[plan.interval]===0:
        monthGap%months[plan.interval]===0 && day===Math.min(days,startDay);
      if(due)charges.push({...plan,due:reportMonth+'-'+String(day).padStart(2,'0')});
    }
  }
  return charges.sort((a,b)=>a.due.localeCompare(b.due));
}
let summaryMode='Monthly';
let anchor=period===month?today:period+'-01';
function bounds(day,mode){
  const date=new Date(day+'T00:00:00Z');
  const year=date.getUTCFullYear(),m=date.getUTCMonth();
  const start=new Date(date),end=new Date(date);
  if(mode==='Weekly'){
    start.setUTCDate(date.getUTCDate()-(date.getUTCDay()+6)%7);
    end.setTime(start.getTime()+6*86400000);
  }else if(mode==='Yearly'){
    start.setUTCMonth(0,1);end.setUTCMonth(11,31);
  }else{
    start.setUTCDate(1);end.setUTCFullYear(year,m+1,0);
  }
  return [start,end].map(d=>d.toISOString().slice(0,10));
}
function reportMonths(start,end){
  const result=[];
  const cursor=new Date(start.slice(0,7)+'-01T00:00:00Z');
  while(cursor.toISOString().slice(0,7)<=end.slice(0,7)){
    result.push(cursor.toISOString().slice(0,7));cursor.setUTCMonth(cursor.getUTCMonth()+1);
  }
  return result;
}
function render(){
$('nav').innerHTML=['Overview','Expenses','Subscriptions','Invoices'].map(n=>'<button data-page="'+n+'" class="'+(n===page?'active':'')+'">'+icon(n)+n+'</button>').join('');
$('crumb').textContent=page;$('title').textContent=page==='Overview'?'Financial overview':page;$('subtitle').textContent={Overview:'A snapshot of your spending, subscriptions, and recent activity.',Expenses:'Review your spending across all categories.',Subscriptions:'Manage recurring charges and autopay schedules.',Invoices:'Manage your bills and track payments.'}[page];
const ledger=records.filter(r=>r.currency===currency);
const mode=summaryMode;
const unit={Weekly:'week',Monthly:'month',Yearly:'year'}[mode];
const [start,end]=bounds(anchor,mode);
const within=d=>d>=start && d<=end;
const expenses=ledger.filter(r=>(r.type==='expense'||r.paid)&&within(r.paid||r.date)).sort((a,b)=>(b.paid||b.date).localeCompare(a.paid||a.date));
const bills=ledger.filter(r=>r.type==='invoice'&&within(r.date)).sort((a,b)=>a.date.localeCompare(b.date)),open=bills.filter(r=>!r.paid),total=sum(expenses);
const plans=ledger.filter(r=>r.type==="subscription");
const charges=reportMonths(start,end).flatMap(m=>scheduledCharges(plans,m)).filter(r=>within(r.due));
const dateLabel=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
const rangeLabel=mode==='Weekly'?dateLabel(start)+' &ndash; '+dateLabel(end):mode==='Yearly'?start.slice(0,4):new Date(start+'T12:00:00').toLocaleDateString('en-US',{month:'long',year:'numeric'});
const modes=['Weekly','Monthly','Yearly'].map(m=>'<option value="'+m+'" '+(m===mode?'selected':'')+'>'+m+(page==='Overview'?' summary':'')+'</option>').join('');
const modeSelect='<select id="mode" aria-label="Summary period" class="summary-select">'+modes+'</select>';
const heading=page==='Overview'?modeSelect:'<span class="eyebrow">'+page.toUpperCase()+'</span>';
const reportControls=(page==='Overview'?'':modeSelect)+'<div class="range"><button data-shift="-1" aria-label="Previous '+unit+'">&#8249;</button><span>'+rangeLabel+'</span><button data-shift="1" aria-label="Next '+unit+'">&#8250;</button></div>';
const currencies=records.some(r=>r.currency==='USD')?'<select aria-label="Currency" id="currency"><option '+(currency==='INR'?'selected':'')+'>INR</option><option '+(currency==='USD'?'selected':'')+'>USD</option></select>':'';
let html='<div class="sectionbar">'+heading+'<div class="filters">'+currencies+(page==='Subscriptions'?'':reportControls)+'</div></div>';
function controls(r){
  return '<span class="actions"><button data-edit="'+r.id+'" aria-label="Edit '+esc(r.name)+'">Edit</button><button data-remove="'+r.id+'" aria-label="Delete '+esc(r.name)+'">Delete</button></span>';
}
function table(rows,editable=false){return rows.length?'<div class="tablewrap"><table><thead><tr><th>Description</th><th>Category</th><th>Date</th><th>Amount</th>'+(editable?'<th>Actions</th>':'')+'</tr></thead><tbody>'+rows.map(r=>'<tr><td><div class="item">'+tile(r.cat)+'<strong>'+esc(r.name)+'</strong></div></td><td><span class="badge" style="background:'+cats[r.cat][1]+';color:'+cats[r.cat][2]+'">'+categoryLabel(r.cat)+'</span></td><td class="muted">'+fmt(r.paid||r.date)+'</td><td><b>'+money(r.amount)+'</b></td>'+(editable?'<td>'+controls(r)+'</td>':'')+'</tr>').join('')+'</tbody></table></div>':'<div class="empty">No expenses this '+unit+'.</div>'}
function billRows(rows,action){return '<div class="bills">'+(rows.length?rows.map(r=>'<div class="bill">'+tile(r.cat,r.name==='Internet bill'?'wifi':r.cat)+'<div><strong>'+esc(r.name)+'</strong><div class="date">Due '+fmt(r.date)+'</div></div><div class="amount"><strong>'+money(r.amount)+'</strong><br><span class="status '+(r.paid?'paid':'')+'">'+(r.paid?'Paid':r.date<today?'Overdue':'Unpaid')+'</span></div>'+(action&&!r.paid?'<button class="secondary" data-pay="'+r.id+'">Mark paid</button>':'')+(action?controls(r):'')+'</div>').join(''):'<div class="empty">No bills to show.</div>')+'</div>'}
function planRows(rows,editable){
  if(!rows.length)return '<div class="empty">'+(editable?'Add a subscription to track recurring payments.':'No recurring charges scheduled this '+unit+'.')+'</div>';
  return '<div class="bills">'+rows.map(r=>'<div class="bill">'+tile(r.cat)+'<div><strong>'+esc(r.name)+'</strong><div class="date">'+r.interval+' &middot; '+(editable?'From '+r.date:fmt(r.due))+'</div></div><strong class="amount">'+money(r.amount)+'</strong>'+(editable?controls(r):'')+'</div>').join('')+'</div>';
}
if(page==='Overview'){
const stats=[['Total spending',money(total),'Across all categories','wallet','#423a2c','#ffca65'],['Subscriptions',money(sum(charges)),'Scheduled this '+unit,'Subscriptions','#fff2d9','#a9782d'],['Transactions',expenses.length,'Expenses this '+unit,'Expenses','#e8effa','#6283bd']];
html+='<div class="stats">'+stats.map(([n,v,s,i,b,c])=>'<div class="card stat"><div class="stathead"><span class="iconbox" style="background:'+b+';color:'+c+'">'+icon(i)+'</span>'+n+'</div><strong>'+v+'</strong><small>'+s+'</small></div>').join('')+'</div>';
let at=0;const parts=[],legend=Object.entries(cats).map(([cat,[color]])=>{const val=sum(expenses.filter(e=>e.cat===cat)),end=at+(total?val/total*100:0);if(val)parts.push(color+' '+at+'% '+end+'%');at=end;return '<div><i style="background:'+color+'"></i>'+categoryLabel(cat)+'<b>'+money(val)+'</b></div>'}).join('');
html+='<div class="panels"><section class="card">'+head('Spending breakdown','Expenses by category')+'<div class="chartbody"><div class="donut" style="background:'+(parts.length?'conic-gradient('+parts.join(',')+')':'#eceef1')+'"><div class="hole"><span>Total spent</span><b>'+money(total)+'</b></div></div><div class="legend">'+legend+'</div></div></section><section class="card">'+head('Subscription schedule','Recurring charges this '+unit,'Subscriptions')+planRows(charges.slice(0,3),false)+'</section></div><section class="card">'+head('Recent expenses','Your latest spending activity','Expenses')+table(expenses.slice(0,5))+'</section>';
}else if(page==='Subscriptions'){
  html+='<section class="card">'+head('Recurring payments',plans.length+' subscriptions')+planRows(plans,true)+'</section>';
}else html+='<section class="card">'+(page==='Expenses'?head('Expense history',expenses.length+' transactions')+table(expenses,true):head('Bill invoices',open.length+' awaiting payment')+billRows(bills,true))+'</section>';
$('content').innerHTML=html;
if($('currency'))$('currency').onchange=e=>{currency=e.target.value;anchor=records.find(r=>r.currency===currency)?.date||today;render()};
if($('mode'))$('mode').onchange=e=>{summaryMode=e.target.value;render();$('mode').focus()};
}
function save(){localStorage.setItem(storageKey,JSON.stringify(records));render()}
document.addEventListener('click',e=>{
  if(!e.target.closest('#addMenu'))$('addMenu').open=false;
  const button=e.target.closest('button');
  if(!button)return;
  const {page:next,pay,edit,remove}=button.dataset;
  if(button.dataset.create){
    $('addMenu').open=false;
    openEditor(null,button.dataset.create);
    return;
  }
  if(button.dataset.shift){
    const offset=Number(button.dataset.shift);
    const date=new Date(bounds(anchor,summaryMode)[0]+'T00:00:00Z');
    if(summaryMode==='Weekly')date.setUTCDate(date.getUTCDate()+7*offset);
    else if(summaryMode==='Monthly')date.setUTCMonth(date.getUTCMonth()+offset);
    else date.setUTCFullYear(date.getUTCFullYear()+offset);
    anchor=date.toISOString().slice(0,10);
    render();return;
  }
  if(next){page=next;render();return}
  const record=records.find(r=>r.id===(pay||edit||remove));
  if(!record)return;
  if(edit)openEditor(record);
  if(pay){record.paid=today;save()}
  if(remove && window.confirm('Delete "'+record.name+'" from your tracker?')){
    records=records.filter(r=>r.id!==remove);
    save();
  }
});
function openEditor(record,type=record.type){
  const form=$('form');
  form.innerHTML='<div class="row"><h2>'+(record?'Edit ':'Add ')+type+'</h2><button class="close" type="button" aria-label="Close">&times;</button></div><label>'+(type==='invoice'?'Bill name':type==='subscription'?'Subscription name':'Description')+'<input required maxlength="100" name="name" autofocus></label><label>Amount ('+currency+')<input name="amount" type="number" step=".01" min=".01" max="999999999" required></label><label>Category<select name="cat">'+Object.keys(cats).map(c=>'<option value="'+c+'">'+categoryLabel(c)+'</option>').join('')+'</select></label>'+(type==='subscription'?'<label>Repeat<select name="interval">'+intervals.map(i=>'<option>'+i+'</option>').join('')+'</select></label>':'')+'<label>'+(type==='invoice'?'Due date':type==='subscription'?'First charge date':'Expense date')+'<input name="date" type="date" required></label><button class="primary">Save '+(record?'changes':type)+'</button>';
  const fields=form.elements;
  if(type==='subscription')fields.interval.value=record?.interval||'Monthly';
  fields.name.value=record?.name||'';
  fields.amount.value=record?.amount??'';
  fields.cat.value=record?.cat||'Food';
  fields.date.value=record?.date||today;
  fields.name.oninput=()=>fields.name.setCustomValidity('');
  form.querySelector('.close').onclick=()=>$('modal').close();
  form.onsubmit=e=>{
    e.preventDefault();
    const name=fields.name.value.trim();
    if(!name){fields.name.setCustomValidity('Enter a description.');fields.name.reportValidity();return}
    const values={name,cat:fields.cat.value,date:fields.date.value,amount:Number(fields.amount.value)};
    if(type==="subscription")values.interval=fields.interval.value;
    if(record)Object.assign(record,values);
    else records.unshift({...values,id:crypto.randomUUID(),type,currency});
    if(!record && page!=='Overview')page={expense:'Expenses',subscription:'Subscriptions',invoice:'Invoices'}[type];
    anchor=(page!=='Invoices'&&record?.paid)||values.date;
    save();
    $('modal').close();
  };
  $('modal').showModal();
}
document.addEventListener('keydown',e=>{if(e.key==='Escape' && $('addMenu').open){$('addMenu').open=false;$('addMenu').querySelector('summary').focus()}});
render();
