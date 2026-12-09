'use strict';
const model=window.PUBLIC_DATA;
const GROUPS={day:{name:'日照・級距參考比較',color:'#267b91',basis:'依立案級距；確認加購範圍'},matched:{name:'長照・同系統品項對應',color:'#db9449',basis:'品項對應；仍須核對計費數量'},missing:{name:'長照・無品項老客戶',color:'#ba5962',basis:'119元暫代基準，需人工查核'},legacy:{name:'長照・舊方案',color:'#759d85',basis:'119元暫代基準，需人工查核'},addon:{name:'日照・安心寶另列',color:'#83929e',basis:'排除基本系統價格比較'},incomplete:{name:'日照・資料不足',color:'#83929e',basis:'先補齊計算必要資料'},over90:{name:'日照・超過90人待核定',color:'#83929e',basis:'確認適用級距與牌價'},conflict:{name:'長照・系統品項衝突',color:'#83929e',basis:'先確認系統與品項'}};
const COMPARE=['day','matched','missing','legacy'];
const BINS=['低於50%','50%–未滿70%','70%–未滿85%','85%–未滿95%','95%–105%','高於105%'];
const $=s=>document.querySelector(s),nf=new Intl.NumberFormat('zh-TW');
const fmt=n=>n===null?'無法計算':n===0?'0':nf.format(n);
const pct=n=>n===null?'無法計算':(n*100).toFixed(1)+'%';
const state={system:'all',group:'all',scope:'all',points:new Set(),cell:null,search:'',page:0,descending:true};
let filtered=[],listRows=[];
function node(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function add(parent,tag,text,cls){const e=node(tag,text,cls);parent.append(e);return e;}
function svg(tag,attrs={},text){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);if(text!==undefined)e.textContent=text;return e;}
for(const[k,g]of Object.entries(GROUPS)){$('#group').append(new Option(g.name,k));}
function baseRows(){return model.rows.filter(r=>(state.system==='all'||r.system===state.system)&&(state.group==='all'||r.group===state.group)&&(state.scope==='all'||(state.scope==='low'?r.low:r.rate===null)));}
function changeFilters(){state.points.clear();state.cell=null;state.page=0;hideTip();render();}
for(const id of ['system','group','scope']){$('#'+id).addEventListener('change',e=>{state[id]=e.target.value;changeFilters();});}
$('#reset').addEventListener('click',()=>{Object.assign(state,{system:'all',group:'all',scope:'all',cell:null,search:'',page:0,descending:true});state.points.clear();for(const id of ['system','group','scope'])$('#'+id).value='all';$('#search').value='';hideTip();render();});
$('#clear-selection').addEventListener('click',()=>{state.points.clear();state.cell=null;state.page=0;hideTip();renderSelection();renderList();});
$('#search').addEventListener('input',e=>{state.search=e.target.value.trim().toUpperCase();state.page=0;renderList();});
$('#previous').addEventListener('click',()=>{state.page=Math.max(0,state.page-1);renderList();});
$('#next').addEventListener('click',()=>{state.page++;renderList();});
$('#sort').addEventListener('click',()=>{state.descending=!state.descending;state.page=0;renderList();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){state.points.clear();state.cell=null;state.page=0;hideTip();renderSelection();renderList();}});
function render(){filtered=baseRows();const valid=filtered.filter(r=>r.rate!==null);$('#filter-count').textContent=`${nf.format(filtered.length)} 家客戶 · ${nf.format(valid.length)} 家可比較`;renderScatter(valid);renderHeat();renderSelection();renderList();}
function tip(r){const el=$('#point-tip');el.replaceChildren();add(el,'strong',r.id+' · '+GROUPS[r.group].name);add(el,'div','參考價格實現率 '+pct(r.rate));add(el,'div','參考月差額 NT$'+fmt(r.gap));add(el,'div','合約MRR NT$'+fmt(r.mrr));add(el,'small',GROUPS[r.group].basis);el.hidden=false;}
function hideTip(){$('#point-tip').hidden=true;}
function choose(r,event){if(!event.shiftKey){const same=state.points.size===1&&state.points.has(r.id);state.points.clear();if(!same)state.points.add(r.id);}else if(state.points.has(r.id))state.points.delete(r.id);else state.points.add(r.id);state.cell=null;state.page=0;hideTip();renderSelection();renderList();}
function renderScatter(rows){const el=$('#scatter');el.replaceChildren();const W=800,H=410,L=62,R=22,T=24,B=62,xMax=3,yMax=55000;const x=v=>L+(W-L-R)*v/xMax,y=v=>H-B-(H-T-B)*v/yMax;
 el.append(svg('title',{},`目前${rows.length}家可比較客戶；點選散點可篩選下方客戶清單`));
 for(const v of [0,10000,20000,30000,40000,50000]){el.append(svg('line',{x1:L,x2:W-R,y1:y(v),y2:y(v),class:'grid-line'}));el.append(svg('text',{x:L-10,y:y(v)+4,'text-anchor':'end',class:'tick'},v===0?'0':v/1000+'k'));}
 for(const v of [0,.5,1,1.5,2,2.5,3]){el.append(svg('line',{x1:x(v),x2:x(v),y1:T,y2:H-B,class:'grid-line'}));el.append(svg('text',{x:x(v),y:H-B+26,'text-anchor':'middle',class:'tick'},v*100+'%'));}
 el.append(svg('line',{x1:x(.85),x2:x(.85),y1:T,y2:H-B,class:'ref-line'}));el.append(svg('text',{x:x(.85)-5,y:15,'text-anchor':'end',class:'tick'},'85% 探索分界'));
 el.append(svg('text',{x:L,y:H-3,class:'axis-label'},'參考價格實現率（100%＝參考月額）'));
 el.append(svg('text',{x:L,y:15,class:'axis-label'},'參考月差額（元／月）'));
 const marks=svg('g',{'aria-label':'可比較客戶'});el.append(marks);
 for(const r of rows){const c=svg('circle',{cx:x(r.rate),cy:y(r.gap),r:4.2,fill:GROUPS[r.group].color,class:'point','data-id':r.id,tabindex:0,role:'button','aria-label':`${r.id}，${GROUPS[r.group].name}，實現率${pct(r.rate)}，參考月差額${fmt(r.gap)}元`,'aria-pressed':'false'});c.append(svg('title',{},`${r.id}｜實現率${pct(r.rate)}｜月差額${fmt(r.gap)}元`));c.addEventListener('mouseenter',()=>tip(r));c.addEventListener('mouseleave',hideTip);c.addEventListener('focus',()=>tip(r));c.addEventListener('blur',hideTip);c.addEventListener('click',e=>choose(r,e));c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(r,e);}});marks.append(c);}
 el.onclick=e=>{if(e.target.tagName!=='circle'&&state.points.size){state.points.clear();state.page=0;hideTip();renderSelection();renderList();}};
 if(!rows.length){el.append(svg('rect',{x:L,y:T,width:W-L-R,height:H-T-B,fill:'#f8fafb'}));el.append(svg('text',{x:W/2,y:H/2,'text-anchor':'middle',class:'axis-label'},'此範圍沒有可計算的圖點，請查閱下方清單。'));}
 const legend=$('#legend');legend.replaceChildren();for(const k of COMPARE){if(!rows.some(r=>r.group===k))continue;const item=add(legend,'span',undefined,'legend-item');const dot=add(item,'i',undefined,'legend-dot');dot.style.background=GROUPS[k].color;add(item,'span',GROUPS[k].name);}
}
function renderHeat(){const wrap=$('#heatmap');wrap.replaceChildren();const table=add(wrap,'table',undefined,'heat-table');add(table,'caption','各客群的價格實現率分布','sr-only');const head=add(add(table,'thead'),'tr');add(head,'th','比較客群').scope='col';BINS.forEach(b=>add(head,'th',b).scope='col');const body=add(table,'tbody');let count=0;
 for(const k of COMPARE){const rows=filtered.filter(r=>r.group===k&&r.bin!==null);if(!rows.length)continue;count++;const tr=add(body,'tr');const label=add(tr,'td');add(label,'strong',GROUPS[k].name);add(label,'small',`${nf.format(rows.length)} 家可比較`);for(let bin=0;bin<6;bin++){const n=rows.filter(r=>r.bin===bin).length,p=n/rows.length;const td=add(tr,'td');const btn=add(td,'button',String(n),'heat-button');btn.type='button';const light=97-p*65;btn.style.background=`hsl(176 32% ${light}%)`;if(p>.42)btn.classList.add('heat-dark');btn.dataset.group=k;btn.dataset.bin=bin;btn.setAttribute('aria-label',`${GROUPS[k].name}，${BINS[bin]}，${n}家，占${pct(p)}，點選篩選清單`);add(btn,'small',pct(p));btn.addEventListener('click',()=>{const same=state.cell&&state.cell.group===k&&state.cell.bin===bin;state.cell=same?null:{group:k,bin};state.points.clear();state.page=0;renderSelection();renderList();});}}
 if(!count){wrap.replaceChildren(node('p','此範圍無可計算的客群，資料不足者仍保留在清單。','empty'));}
}
function renderSelection(){for(const c of document.querySelectorAll('.point')){const id=c.dataset.id;const selected=state.points.has(id);c.classList.toggle('selected',selected);c.classList.toggle('dimmed',state.points.size>0&&!selected);c.setAttribute('aria-pressed',String(selected));}for(const b of document.querySelectorAll('.heat-button')){const active=!!state.cell&&b.dataset.group===state.cell.group&&Number(b.dataset.bin)===state.cell.bin;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));}$('#clear-selection').disabled=!state.points.size&&!state.cell;$('#heat-selection').textContent=state.cell?`清單已篩選：${GROUPS[state.cell.group].name} · ${BINS[state.cell.bin]}。點同一格或「取消選點」可恢復。`:state.points.size?`清單顯示已選取的 ${state.points.size} 位客戶。`:'熱圖依上方篩選條件計算；點格子可查看對應客戶。';}
function renderList(){listRows=filtered.filter(r=>(!state.points.size||state.points.has(r.id))&&(!state.cell||(r.group===state.cell.group&&r.bin===state.cell.bin))&&(!state.search||r.id.includes(state.search)));listRows.sort((a,b)=>{if(a.gap===null&&b.gap!==null)return 1;if(b.gap===null&&a.gap!==null)return -1;const diff=(a.gap??0)-(b.gap??0);return (state.descending?-diff:diff)||a.id.localeCompare(b.id);});const size=15,pages=Math.max(1,Math.ceil(listRows.length/size));state.page=Math.max(0,Math.min(state.page,pages-1));const start=state.page*size,shown=listRows.slice(start,start+size);$('#list-status').textContent=`符合條件 ${nf.format(listRows.length)} 家。月差額排序僅供查核，暫代基準客群尚未確認可執行調價。`;$('#sort').textContent='參考月差額 '+(state.descending?'↓':'↑');$('#sort').closest('th').setAttribute('aria-sort',state.descending?'descending':'ascending');const body=$('#customers');body.replaceChildren();
 for(const r of shown){const tr=add(body,'tr');add(tr,'td',r.id);const basis=add(tr,'td',r.system);add(basis,'small',GROUPS[r.group].name);if(r.group==='missing'||r.group==='legacy')add(basis,'small','119元暫代基準','temp');add(tr,'td',r.mrr===null?'資料缺漏':'NT$ '+fmt(r.mrr));add(tr,'td',pct(r.rate));add(tr,'td',r.gap===null?'無法計算':'NT$ '+fmt(r.gap));add(tr,'td',r.issues.join('；'));}
 if(!shown.length){const tr=add(body,'tr');const td=add(tr,'td','沒有符合條件的客戶，請調整篩選或搜尋代碼。','empty');td.colSpan=6;}
 $('#page-status').textContent=listRows.length?`第 ${start+1}–${Math.min(start+size,listRows.length)} 家，共 ${nf.format(listRows.length)} 家`:'0 家客戶';$('#previous').disabled=state.page===0;$('#next').disabled=state.page>=pages-1;
}
render();
