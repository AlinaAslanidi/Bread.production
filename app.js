const BREADS=[
["MM","Մեծ մատնաքաշ"],["PM","Փոքր մատնաքաշ"],["MidM","Միջին մատնաքաշ"],
["MH","Մեծ Հրազդան"],["PH","Փոքր Հրազդան"],["MidH","Միջին Հրազդան"],
["MS","Մեծ Սերի"],["PS","Փոքր Սերի"],["MidS","Միջին Սերի"],
["R","Ռամաշկա"],["MTS","Մեծ Ծաղիկ"],["PTS","Փոքր Ծաղիկ"],["MidTS","Միջին Ծաղիկ"],
["KM","Կլոր մատնաքաշ"],["P","Պուրի"],["B","Բաֆոն"],["Bran","Թեփով հաց"]
];
const LOCS=[
["Shop1","Խանութ 1"],["Shop2","Խանութ 2"],["Courier","Առաքիչ"],
["Continental","Կոնտինենտալ"],["Employees","Աշխատակիցներ"],["Azo","Ազո"]
];
const breadMap=Object.fromEntries(BREADS.map(x=>[x[0],x[1]]));
const locMap=Object.fromEntries(LOCS.map(x=>[x[0],x[1]]));

const DB_NAME="bread-production-db";
const DB_VERSION=1;
let db=null;
let currentDate=new Date().toISOString().slice(0,10);
let toastTimer=null;

const $=id=>document.getElementById(id);
const els={datePicker:$("datePicker"),todayBtn:$("todayBtn"),quickInput:$("quickInput"),quickBtn:$("quickBtn"),
prodBread:$("prodBread"),prodQty:$("prodQty"),prodBtn:$("prodBtn"),distLocation:$("distLocation"),
distBread:$("distBread"),distQty:$("distQty"),distBtn:$("distBtn"),mainTable:$("mainTable"),
reportTable:$("reportTable"),reportStatus:$("reportStatus"),historyList:$("historyList"),toast:$("toast")};

function openDB(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(DB_NAME,DB_VERSION);
  req.onupgradeneeded=e=>{
   const d=e.target.result;
   if(!d.objectStoreNames.contains("days")) d.createObjectStore("days",{keyPath:"date"});
   if(!d.objectStoreNames.contains("history")){
    const h=d.createObjectStore("history",{keyPath:"id",autoIncrement:true});
    h.createIndex("date","date");
   }
  };
  req.onsuccess=e=>{db=e.target.result;resolve()};
  req.onerror=()=>reject(req.error);
 });
}
function emptyDay(date){
 return {date,data:Object.fromEntries(BREADS.map(([c])=>[c,{
  produced:0,removed:0,dist:Object.fromEntries(LOCS.map(([l])=>[l,0]))
 }]))};
}
function getDay(date){
 return new Promise((resolve,reject)=>{
  const r=db.transaction("days","readonly").objectStore("days").get(date);
  r.onsuccess=()=>resolve(r.result||emptyDay(date));r.onerror=()=>reject(r.error);
 });
}
function saveDay(day){
 return new Promise((resolve,reject)=>{
  const r=db.transaction("days","readwrite").objectStore("days").put(day);
  r.onsuccess=()=>resolve();r.onerror=()=>reject(r.error);
 });
}
function addHistory(item){
 return new Promise((resolve,reject)=>{
  const r=db.transaction("history","readwrite").objectStore("history").add(item);
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
 });
}
function removeHistory(id){
 return new Promise((resolve,reject)=>{
  const r=db.transaction("history","readwrite").objectStore("history").delete(id);
  r.onsuccess=()=>resolve();r.onerror=()=>reject(r.error);
 });
}
function getHistory(date){
 return new Promise((resolve,reject)=>{
  const r=db.transaction("history","readonly").objectStore("history").index("date").getAll(date);
  r.onsuccess=()=>resolve(r.result.sort((a,b)=>b.ts-a.ts));r.onerror=()=>reject(r.error);
 });
}
function totals(day){
 let produced=0,removed=0,dist=0;
 for(const [code] of BREADS){
  const x=day.data[code];produced+=x.produced;removed+=x.removed;
  dist+=Object.values(x.dist).reduce((a,b)=>a+b,0);
 }
 return {produced,removed,net:produced-removed,dist,remain:produced-removed-dist};
}
function breadRow(day,code){
 const x=day.data[code];
 const net=x.produced-x.removed;
 const totalDistributed=Object.values(x.dist).reduce((a,b)=>a+b,0);
 return {x,net,totalDistributed,remaining:net-totalDistributed};
}
function makeTable(day){
 let html=`<table><thead><tr><th>Հացի տեսակ</th><th>Արտադրված</th><th>Հեռացված</th><th>Մաքուր արտադրանք</th>`;
 LOCS.forEach(([,name])=>html+=`<th>${name}</th>`);
 html+=`<th>Ընդ․ բաշխված</th><th>Մնացորդ</th></tr></thead><tbody>`;
 BREADS.forEach(([code,name])=>{
  const r=breadRow(day,code);
  html+=`<tr><td><b>${name}</b><br><span class="small">${code}</span></td>
  <td class="num">${r.x.produced}</td><td class="num">${r.x.removed}</td><td class="num">${r.net}</td>`;
  LOCS.forEach(([loc])=>html+=`<td class="num">${r.x.dist[loc]}</td>`);
  html+=`<td class="num">${r.totalDistributed}</td><td class="num ${r.remaining<0?"negative":""}">${r.remaining}</td></tr>`;
 });
 const t=totals(day);
 html+=`</tbody><tfoot><tr><th>ԸՆԴԱՄԵՆԸ</th><th>${t.produced}</th><th>${t.removed}</th><th>${t.net}</th>`;
 LOCS.forEach(([loc])=>{
  let sum=0;BREADS.forEach(([c])=>sum+=day.data[c].dist[loc]);html+=`<th>${sum}</th>`;
 });
 html+=`<th>${t.dist}</th><th>${t.remain}</th></tr></tfoot></table>`;
 return html;
}
function setStatus(t){
 const diff=t.net-(t.dist+t.remain);
 $("status").className="status "+(diff===0?"ok":"bad");
 $("status").textContent=diff===0?"Հաշվարկը ճիշտ է":`Հաշվարկի սխալ․ տարբերությունը ${diff>0?"+":""}${diff}`;
 const rs=diff===0?`<div class="status ok">✓ Հաշվարկը ճիշտ է․ Մաքուր արտադրանք = Բաշխված + Մնացորդ</div>`
 :`<div class="status bad">⚠ Հաշվարկի սխալ․ տարբերությունը ${diff>0?"+":""}${diff}</div>`;
 els.reportStatus.innerHTML=rs;
}
async function refresh(){
 const day=await getDay(currentDate),t=totals(day);
 $("sProduced").textContent=t.produced;$("sRemoved").textContent=t.removed;$("sNet").textContent=t.net;
 $("sDist").textContent=t.dist;$("sRemain").textContent=t.remain;
 $("tableDate").textContent=currentDate;$("reportDate").textContent=currentDate;$("historyDate").textContent=currentDate;
 setStatus(t);els.mainTable.innerHTML=makeTable(day);els.reportTable.innerHTML=makeTable(day);
 await renderHistory();
}
async function production(code,qty){
 const day=await getDay(currentDate);day.data[code].produced+=qty;await saveDay(day);
 await addHistory({date:currentDate,ts:Date.now(),action:"production",bread:code,qty});await refresh();
}
async function removal(code,qty){
 const day=await getDay(currentDate),x=day.data[code];
 const available=x.produced-x.removed-Object.values(x.dist).reduce((a,b)=>a+b,0);
 if(qty>available){showToast(`Սխալ․ հասանելի քանակը ${available} է։`,true);return}
 x.removed+=qty;await saveDay(day);await addHistory({date:currentDate,ts:Date.now(),action:"removal",bread:code,qty});await refresh();
}
async function distribution(location,code,qty){
 const day=await getDay(currentDate),x=day.data[code];
 const available=x.produced-x.removed-Object.values(x.dist).reduce((a,b)=>a+b,0);
 if(qty>available){showToast(`Սխալ․ «${breadMap[code]}»-ի հասանելի քանակը ${available} է։`,true);return}
 x.dist[location]+=qty;await saveDay(day);
 await addHistory({date:currentDate,ts:Date.now(),action:"distribution",bread:code,qty,location});await refresh();
}
function parseQuick(value){
 const p=value.trim().split(/\s+/);
 if(p.length===2){
  const qty=Number(p[1]);
  if(!Number.isInteger(qty)||qty===0)return null;
  if(breadMap[p[0]]) return {type:qty>0?"production":"removal",bread:p[0],qty:Math.abs(qty)};
  if(breadMap[p[1]] && qty<0) return {type:"removal",bread:p[1],qty:Math.abs(qty)};
 }
 if(p.length===3){
  const qty=Number(p[2]);
  if(locMap[p[0]]&&breadMap[p[1]]&&Number.isInteger(qty)&&qty>0)return {type:"distribution",location:p[0],bread:p[1],qty};
 }
 return null;
}
async function runQuick(){
 const command=parseQuick(els.quickInput.value);
 if(!command){showToast("Հրամանը ճիշտ չէ։ Օր․ MM 30, -4 PM կամ Shop1 PM 40",true);return}
 if(command.type==="production")await production(command.bread,command.qty);
 if(command.type==="removal")await removal(command.bread,command.qty);
 if(command.type==="distribution")await distribution(command.location,command.bread,command.qty);
 els.quickInput.value="";els.quickInput.focus();
}
function fillSelects(){
 const breadOptions=`<option value="">Ընտրեք հացի տեսակը</option>`+BREADS.map(([c,n])=>`<option value="${c}">${n} (${c})</option>`).join("");
 els.prodBread.innerHTML=breadOptions;els.distBread.innerHTML=breadOptions;
 els.distLocation.innerHTML=`<option value="">Ընտրեք վայրը</option>`+LOCS.map(([c,n])=>`<option value="${c}">${n}</option>`).join("");
}
async function renderHistory(){
 const arr=await getHistory(currentDate);
 if(!arr.length){els.historyList.innerHTML=`<div class="small">Այս օրվա գործողություններ չկան։</div>`;return}
 els.historyList.innerHTML=arr.map(h=>{
  const time=new Date(h.ts).toLocaleTimeString("hy-AM",{hour:"2-digit",minute:"2-digit"});
  let text=h.action==="production"?`${breadMap[h.bread]} +${h.qty} արտադրություն`
   :h.action==="removal"?`${breadMap[h.bread]} -${h.qty} հեռացում`
   :`${locMap[h.location]} · ${breadMap[h.bread]} +${h.qty}`;
  return `<div class="historyitem"><span class="time">${time}</span><span>${text}</span><button class="undo" data-undo="${h.id}">Հետարկել</button></div>`;
 }).join("");
 els.historyList.querySelectorAll("[data-undo]").forEach(b=>b.addEventListener("click",()=>undo(Number(b.dataset.undo))));
}
async function undo(id){
 const history=await getHistory(currentDate),h=history.find(x=>x.id===id);if(!h)return;
 const day=await getDay(currentDate),x=day.data[h.bread];
 if(h.action==="production")x.produced-=h.qty;
 if(h.action==="removal")x.removed-=h.qty;
 if(h.action==="distribution")x.dist[h.location]-=h.qty;
 const invalid=x.produced<0||x.removed<0||Object.values(x.dist).some(v=>v<0);
 if(invalid){showToast("Այս գործողությունը հնարավոր չէ հետարկել։",true);return}
 await saveDay(day);await removeHistory(id);showToast("Գործողությունը հետարկվեց։");await refresh();
}
function showToast(message,error=false){
 clearTimeout(toastTimer);els.toast.textContent=message;els.toast.className=`toast show${error?" error":""}`;
 toastTimer=setTimeout(()=>els.toast.className="toast",3000);
}
function download(content,filename,type){
 const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
}
async function exportCSV(){
 const day=await getDay(currentDate),rows=[["Հացի տեսակ","Արտադրություն","Հեռացված","Մաքուր արտադրանք",...LOCS.map(x=>x[1]),"Ընդհանուր բաշխված","Մնացորդ"]];
 BREADS.forEach(([c,n])=>{const r=breadRow(day,c);rows.push([n,r.x.produced,r.x.removed,r.net,...LOCS.map(([l])=>r.x.dist[l]),r.totalDistributed,r.remaining])});
 const csv="\uFEFF"+rows.map(row=>row.map(v=>`"${String(v).replaceAll('"','""')}"`).join(";")).join("\n");
 download(csv,`haci-${currentDate}.csv`,"text/csv;charset=utf-8");
}
async function exportExcel(){
 const day=await getDay(currentDate);
 const table=makeTable(day).replace('<table>','<table border="1">');
 const html=`<!doctype html><html lang="hy"><head><meta charset="utf-8"></head><body><h2>Հացի արտադրության հաշվետվություն — ${currentDate}</h2>${table}</body></html>`;
 download("\uFEFF"+html,`haci-${currentDate}.xls`,"application/vnd.ms-excel;charset=utf-8");
}
function navigate(page){
 document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));
 document.getElementById(page).classList.add("active");
 document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
 window.scrollTo({top:0,behavior:"smooth"});refresh();
}
async function init(){
 els.datePicker.value=currentDate;fillSelects();await openDB();await refresh();
}
document.querySelectorAll(".nav-btn").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.page)));
els.datePicker.addEventListener("change",()=>{currentDate=els.datePicker.value;refresh()});
els.todayBtn.addEventListener("click",()=>{currentDate=new Date().toISOString().slice(0,10);els.datePicker.value=currentDate;refresh()});
els.quickBtn.addEventListener("click",runQuick);els.quickInput.addEventListener("keydown",e=>{if(e.key==="Enter")runQuick()});
els.prodBtn.addEventListener("click",()=>{const q=Number(els.prodQty.value);if(els.prodBread.value&&q>0)production(els.prodBread.value,q);else showToast("Ընտրեք հացի տեսակը և գրեք քանակը։",true)});
els.distBtn.addEventListener("click",()=>{const q=Number(els.distQty.value);if(els.distLocation.value&&els.distBread.value&&q>0)distribution(els.distLocation.value,els.distBread.value,q);else showToast("Լրացրեք բոլոր դաշտերը։",true)});
$("csvBtn").addEventListener("click",exportCSV);$("excelBtn").addEventListener("click",exportExcel);
init().catch(()=>showToast("Տվյալների բազան հասանելի չէ այս բրաուզերում։",true));
