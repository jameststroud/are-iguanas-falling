/* Shared script for the four main pages (index.html, cold.html, why.html, seen.html).
   Each page only has some of the elements below; anything missing is replaced by a detached
   placeholder, so code for another page runs harmlessly instead of failing. The heavy parts
   (the live map and the simulator) check that their element exists before drawing. */
{
const FALL=44, CHILLY=60; /* 44 and below: falling. 45 to 60: chilly, no sunglasses. Above 60: sunglasses. */
const INAT="https://www.inaturalist.org/projects/are-iguanas-falling";
const CITIES=[
 {n:"Miami",lat:25.76,lon:-80.19,side:"r"},{n:"Fort Lauderdale",lat:26.12,lon:-80.14,side:"r"},
 {n:"West Palm Beach",lat:26.71,lon:-80.05,side:"r"},{n:"Naples",lat:26.14,lon:-81.79,side:"l"},
 {n:"Fort Myers",lat:26.64,lon:-81.87,side:"l"},{n:"Key West",lat:24.56,lon:-81.78,side:"r"},
 {n:"Tampa",lat:27.95,lon:-82.46,side:"l"},{n:"Orlando",lat:28.54,lon:-81.38,side:"r"},
 {n:"Port St. Lucie",lat:27.29,lon:-80.35,side:"r"},
 {n:"Sarasota",lat:27.34,lon:-82.53,side:"l"},{n:"Sebring",lat:27.50,lon:-81.44,side:"t"}];
const SAMPLE=[66,67,65,63,62,72,60,58,62,61,59];
const K=Math.cos(28*Math.PI/180),P=(lo,la)=>[(lo+87.7)*K*55+10,(31.1-la)*55+10];
const FL="M117.0,15.6L140.9,15.3L147.6,31.3L214.1,34.9L276.3,39.1L278.7,50.9L284.5,50.6L286.7,39.4L284.8,29.2L289.3,25.0L300.5,29.5L313.8,31.6L316.7,55.4L322.8,82.2L336.9,117.5L358.5,155.1L355.3,157.8L356.4,175.3L365.4,194.9L379.5,234.3L382.4,246.7L382.1,259.3L376.8,304.8L372.3,305.7L367.5,319.9L369.1,324.4L359.8,334.6L356.1,332.2L347.0,336.4L331.6,338.9L327.1,333.1L329.2,324.7L318.3,300.3L309.8,295.8L302.4,299.1L296.5,285.5L294.9,274.4L284.8,262.0L282.4,253.9L284.0,242.2L278.4,240.1L279.8,247.0L274.7,248.8L259.3,219.0L253.2,211.4L267.8,189.4L258.2,190.7L251.8,197.6L245.4,186.7L254.0,156.6L255.5,131.6L249.7,125.6L247.8,117.5L238.5,115.6L227.6,102.4L218.8,97.0L218.3,88.8L212.2,85.8L207.1,76.8L188.5,64.7L172.3,67.4L173.1,75.9L167.8,74.4L147.6,84.6L126.0,87.0L126.6,81.0L121.5,73.8L96.2,57.5L78.1,50.6L61.9,48.8L48.4,50.0L18.8,55.1L26.0,47.0L22.3,42.4L24.2,33.4L13.2,22.9L14.8,15.6L117.0,15.6Z";
const keys=[[358,341],[349,347],[338,353],[326,358],[316,363],[306,367],[298,369]];
const _ph={};
const $=id=>document.getElementById(id)||_ph[id]||(_ph[id]=document.createElement(id==="iykyk"||id==="lb"?"dialog":"div"));
const has=id=>!!document.getElementById(id);
const level=t=>t<=FALL?"cold":t<=CHILLY?"chilly":"warm";
const col={cold:"#3d8fd1",chilly:"#e0a325",warm:"#ff7a2f"};

let d="";for(let x=-48;x<=60;x+=9){const y=-21*Math.sqrt(Math.max(0,1-(x/66)**2));const h=6+10*(1-Math.abs(x-20)/80);d+=`M${x-4},${y+2}L${x},${y-h}L${x+4},${y+2}Z`;}
$("crest").setAttribute("d",d);$("crestFrost").setAttribute("d",d);
$("flakes").innerHTML=Array.from({length:26},(_,i)=>`<circle cx="${(i*83)%590+5}" cy="${(i*47)%380+10}" r="${2+i%3}"/>`).join("");

/* °F or °C: the visitor's choice, remembered on their device (falls back to °F) */
let UNIT=(()=>{try{return localStorage.getItem("unit")==="C"?"C":"F";}catch(e){return "F";}})();
const num=f=>Math.round(UNIT==="C"?(f-32)*5/9:f),deg=f=>num(f)+"°"+UNIT;
let lastRows=null;
let whatIf=false,zipPlace=null,selCity=null,rasterKey=null,rasterURL="",lastAns=null,live=null,liveNote="map_plain",liveDate="",liveUpdated=null,grid=null,lastLevel=null,sceneT=70,falls=null,fallPts=null,fallHidden=0;
/* Restart a CSS sequence: "no" = sunglasses land, "yes" = zoom, shiver, fall */
function runSeq(kind){
  const b=document.body,had=b.classList.contains("seq-no");
  b.classList.remove("seq-yes","seq-no","seq-chilly","had-shades");void b.offsetWidth;
  if(kind!=="no"&&had)b.classList.add("had-shades");
  b.classList.add("seq-"+kind);
}
/* The iykyk button shows when the forecast says YES, or when the what-if thermometer
   (slider or "Send a cold front") is in the falling zone */
function updIykyk(){const c=shownCity();
  const fc=!!(c&&!c.north&&Math.round(c.min)<=FALL);
  $("iykykRow").hidden=!(fc||sceneT<=FALL);}
function setScene(t,replay,quiet){
  sceneT=t;if($("iykykRow"))updIykyk();
  const L=level(t);document.body.classList.remove("cold","chilly","warm");document.body.classList.add(L);
  if(!quiet){const kind=L==="cold"?"yes":L==="chilly"?"chilly":"no";
    if(kind!==lastAns||(replay&&kind==="yes"))runSeq(kind);
    lastAns=kind;}
  lastLevel=L;
}
/* ===== Temperature map =====
   Land is coloured by the forecast overnight low, interpolated (inverse-distance weighting
   in map space) between the daily job's forecast grid in status.json, or between the
   cities if the grid is missing. 44°F and below is one blue class (darker = colder);
   above that a sequential ramp runs from pale cream at 45°F to deep orange at 80°F. */
const COLD_STOPS=[[30,"#163f78"],[37,"#2563ab"],[44,"#3f86d1"]];
const WARM_STOPS=[[45,"#f4eedf"],[50,"#f6dfb0"],[55,"#f4c77c"],[60,"#f1aa58"],[65,"#ea8a3f"],[72,"#d96a2c"],[80,"#b44a1c"]];
const hex2=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
function ramp(st,t){if(t<=st[0][0])return hex2(st[0][1]);
  for(let i=1;i<st.length;i++)if(t<=st[i][0]){const[a,ca]=st[i-1],[b,cb]=st[i],f=(t-a)/(b-a),A=hex2(ca),B=hex2(cb);return A.map((v,k)=>Math.round(v+(B[k]-v)*f));}
  return hex2(st[st.length-1][1]);}
const tcol=t=>Math.round(t)<=FALL?ramp(COLD_STOPS,t):ramp(WARM_STOPS,Math.max(45,t));
function idw(pts,x,y){let n=0,d=0;for(const p of pts){const dx=x-p.x,dy=y-p.y,r2=dx*dx+dy*dy;if(r2<1e-6)return p.t;const w=1/(r2*r2/400+r2);n+=w*p.t;d+=w;}return n/d;}
/* Approximate northern limit of green iguanas, traced on iNaturalist observations (lat, lon) */
const RANGE=[[28.14,-83.13],[28.14,-82.92],[28.16,-82.71],[28.21,-82.5],[28.27,-82.29],[28.35,-82.08],[28.49,-81.87],[28.66,-81.66],[28.83,-81.44],[28.98,-81.23],[29.12,-81.02],[29.22,-80.81],[29.29,-80.6]];
function tempField(pts,S){
  const W=545*S,H=400*S,step=3,cols=Math.ceil(W/step)+1,rows=Math.ceil(H/step)+1,T=new Float32Array(cols*rows);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)T[j*cols+i]=idw(pts,(i*step)/S-10,(j*step)/S);
  return {W,H,step,cols,T};}
const tempImage=pts=>paintField(tempField(pts,2),0);
/* shift: degrees added everywhere (the simulator moves the whole state up or down together) */
function paintField(F,shift){
  const {W,H,step,cols,T}=F;
  const cv=document.createElement("canvas");cv.width=W;cv.height=H;const g=cv.getContext("2d"),img=g.createImageData(W,H),cold=new Uint8Array(W*H);
  for(let y=0;y<H;y++){const j=Math.floor(y/step),fy=y/step-j;
    for(let x=0;x<W;x++){const i=Math.floor(x/step),fx=x/step-i,a=j*cols+i;
      const t=shift+T[a]*(1-fx)*(1-fy)+T[a+1]*fx*(1-fy)+T[a+cols]*(1-fx)*fy+T[a+cols+1]*fx*fy;
      const c=tcol(t),k=(y*W+x)*4;img.data[k]=c[0];img.data[k+1]=c[1];img.data[k+2]=c[2];img.data[k+3]=255;cold[y*W+x]=Math.round(t)<=FALL?1:0;}}
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const a=cold[y*W+x];if(a!==cold[y*W+x-1]||a!==cold[(y-1)*W+x])
    for(const[dx,dy]of[[0,0],[1,0],[0,1],[-1,0],[0,-1]]){const k=((y+dy)*W+x+dx)*4;img.data[k]=img.data[k+1]=img.data[k+2]=255;}}
  g.putImageData(img,0,0);return cv.toDataURL();
}
function drawLegendIguanas(){document.querySelectorAll(".legig").forEach(s=>{s.innerHTML=miniIguana(0,0,"warm",false);});}
function drawScale(){
  drawLegendIguanas();
  const lo=30,hi=80,pct=t=>((hi-t)/(hi-lo)*100).toFixed(2)+"%",st=[];
  for(let t=hi;t>=lo;t-=1){const c=tcol(t===45?45:t);st.push(`rgb(${c}) ${pct(t+0.5)} ${pct(t-0.5)}`);}
  $("scaleBar").style.background=`linear-gradient(to bottom,${st.join(",")})`;
  /* the cartoon iguana for each band, level with the middle of its temperatures:
     warm above 60°F, chilly (scarf) 45-60°F, cold (belly-up) 44°F and below */
  $("scaleMoods").innerHTML=[["warm",(CHILLY+1+hi)/2],["chilly",(FALL+1+CHILLY)/2],["cold",(lo+FALL)/2]]
    .map(([m,t])=>`<svg viewBox="-17 -9 34 18" style="top:${pct(t)}">${miniIguana(0,0,m,false)}</svg>`).join("");
  const row=(t,z)=>`<span style="top:${pct(t)}"><b>${num(t)}°</b>${z?` <span class="z">${window.t(z)}</span>`:""}</span>`;
  $("scaleLab").innerHTML=`<span style="top:0;transform:none"><b>°${UNIT}</b></span>`+
    row(72,"zone_bask")+row(60)+row(50,"zone_slug")+
    `<span class="fz" style="top:${pct(44.5)}">↓ ${num(FALL)}° ${window.t("zone_fall")}</span>`+
    `<span class="tim" style="top:${pct(33)}"><span class="z">${window.t("zone_timber")}</span></span>`;
}
function drawDate(){
  const d=liveUpdated?new Date(liveUpdated):new Date();
  try{$("mapdate").textContent=d.toLocaleDateString(window.getLang()==="es"?"es-US":"en-US",{timeZone:"America/New_York",weekday:"short",month:"short",day:"numeric",year:"numeric"});}catch(e){$("mapdate").textContent="";}
}
/* The place whose forecast the page is showing: a ZIP code, else the city picked on the map,
   else the coldest city */
/* Temperature for the cartoon: north of the iguana range it can shiver but never falls */
const sceneTemp=c=>c.north?Math.max(FALL+1,Math.round(c.min)):Math.round(c.min);
function shownCity(){if(!live)return null;if(zipPlace)return zipPlace;return (selCity&&live.find(c=>c.n===selCity))||live.reduce((a,b)=>b.min<a.min?b:a);}
function selectCity(n){
  whatIf=false;
  $("sharePanel").hidden=true;
  if(zipPlace){zipPlace=null;$("zipClear").hidden=true;$("zipMsg").textContent="";selCity=null;}
  selCity=selCity===n?null:n;
  if(window.track)window.track(selCity?"city-"+selCity.toLowerCase().replace(/\s+/g,"-"):"city-all");
  if(!live)return;
  drawMap(live);words();const c=shownCity();setScene(sceneTemp(c));
}
function drawChips(){
  if(!live)return;
  $("citySel").innerHTML=`<option value="">${window.t("city_all")}</option>`+
    (zipPlace?`<option value="__zip">${window.t("zip_opt",{z:zipPlace.zip})} · ${deg(zipPlace.min)}</option>`:"")+
    live.map(c=>`<option value="${c.n}"${selCity===c.n?" selected":""}>${c.n} · ${deg(c.min)}</option>`).join("");
  $("citySel").value=zipPlace?"__zip":selCity||"";
}
$("citySel").addEventListener("change",e=>{const n=e.target.value;if(n==="__zip")return;
  if(n)selectCity(n);else if(zipPlace)clearZip();else if(selCity)selectCity(selCity);});

/* ===== ZIP code forecast =====
   The ZIP is looked up in assets/fl-zips.json (GeoNames postal codes, CC BY 4.0) inside the
   browser; it is never sent anywhere. The low is interpolated from the same forecast grid
   that colours the map, so it always agrees with the map and costs no extra API calls.
   Only if the grid is missing does the page ask Open-Meteo for that one point. */
let ZIPS=null;
const esc2=x=>String(x).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function zipMsg(key,vars,err){$("zipMsg").textContent=key?window.t(key,vars):"";$("zipMsg").classList.toggle("err",!!err);}
/* north of the green iguana range line (RANGE) at this longitude? */
function northOfRange(lat,lon){
  const r=RANGE;if(lon<=r[0][1])return lat>r[0][0];if(lon>=r[r.length-1][1])return lat>r[r.length-1][0];
  for(let i=1;i<r.length;i++)if(lon<=r[i][1]){const f=(lon-r[i-1][1])/(r[i][1]-r[i-1][1]);return lat>r[i-1][0]+f*(r[i][0]-r[i-1][0]);}
  return false;
}
let zipFromGrid=true;
async function lowAt(lat,lon){
  const fresh=grid&&grid.length&&liveNote==="map_live";zipFromGrid=!!fresh;
  if(fresh){const[x,y]=P(lon,lat);return idw(grid.map(p=>{const[px,py]=P(p.lon,p.lat);return{x:px,y:py,t:p.min};}),x,y);}
  try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}${OM_HOURLY}`);
    if(!r.ok)throw 0;return nightLow(await r.json());}
  catch(e){if(!live)throw e;const[x,y]=P(lon,lat);return idw(live.map(c=>{const[px,py]=P(c.lon,c.lat);return{x:px,y:py,t:c.min};}),x,y);}
}
async function lookupZip(z){
  if(!/^\d{5}$/.test(z)){zipMsg("zip_bad",null,true);return;}
  zipMsg("zip_loading",{z});
  try{if(!ZIPS){const r=await fetch("assets/fl-zips.json?v=1");if(!r.ok)throw 0;ZIPS=await r.json();}}
  catch(e){zipMsg("zip_fail",{z},true);return;}
  const hit=ZIPS[z];
  if(!hit){zipMsg("zip_notfl",{z},true);return;}
  const[lat,lon,name]=hit;let t;
  try{t=await lowAt(lat,lon);}catch(e){zipMsg("zip_fail",{z},true);return;}
  zipPlace={n:`${name} (${z})`,sn:name,zip:z,lat,lon,min:Math.round(t*10)/10,north:northOfRange(lat,lon),grid:zipFromGrid};
  selCity=null;whatIf=false;$("zipClear").hidden=false;$("sharePanel").hidden=true;
  if(window.track)window.track("zip-lookup");
  zipStatus();
  if(live){drawMap(live);words();setScene(sceneTemp(zipPlace));}
}
function zipStatus(){if(!zipPlace)return;zipMsg(zipPlace.grid?"zip_ok":"zip_ok_point",{p:zipPlace.n});}
function clearZip(){whatIf=false;$("sharePanel").hidden=true;zipPlace=null;$("zipClear").hidden=true;$("zip").value="";zipMsg("");
  if(live){drawMap(live);words();setScene(sceneTemp(shownCity()));}}
$("zipForm").addEventListener("submit",e=>{e.preventDefault();lookupZip($("zip").value.trim());});
$("zip").addEventListener("input",e=>{const v=e.target.value.replace(/\D/g,"").slice(0,5);if(v!==e.target.value)e.target.value=v;});
$("zipClear").addEventListener("click",clearZip);
$("cityHits").addEventListener("click",e=>{const b=e.target.closest(".cityhit");if(b)selectCity(b.dataset.city);});
/* ZIP pin on the map; its ZIP and low go in a badge under the date (no label clashes) */
/* Tiny version of the cartoon iguana for each city, in the animation's colours:
   warm = green with sunglasses, chilly = muted and sleepy, cold = icy blue and belly-up */
const MOOD={warm:{ig:"#6fb53a",ig2:"#3d7a22",belly:"#c4df82"},chilly:{ig:"#7fae55",ig2:"#456f30",belly:"#cbdc9f"},cold:{ig:"#86b8d8",ig2:"#3a6a8e",belly:"#e2f2fc"}};
const IG_SIL='<path d="M-50,-12 C-90,-12 -125,-6 -160,10 C-166,14 -162,19 -155,17 C-120,7 -90,12 -50,14 Z"/><ellipse cx="0" cy="0" rx="66" ry="21"/><path d="M50,-15 C76,-26 102,-22 114,-9 C121,-2 118,7 108,9 C90,12 70,14 50,14 Z"/><path d="M-30,18 C-36,26 -44,30 -54,30 M40,16 C44,26 50,30 60,30"/>';
const SCARF_MINI='<path d="M48,12 C44,26 50,34 42,48 L58,50 C62,36 58,24 62,14 Z" fill="#c93a3a"/><path d="M38,-20 C48,-26 62,-26 72,-20 L74,18 C62,24 48,24 36,18 Z" fill="#d64545"/><path d="M37,-4 L73,-4" stroke="#f4e6c8" stroke-width="7"/>';
function miniIguana(x,y,mood,sel){
  const c=MOOD[mood],SX=0.115,SY=0.21;
  const flip=mood==="cold"?' rotate(180 -20 2)':'';
  const eye=mood==="warm"?'<rect x="79" y="-20" width="42" height="6" rx="3" fill="#111"/><path d="M80,-17 H103 V-11 C103,-5 99,-2 93,-2 C86,-2 80,-6 80,-11 Z" fill="#141414"/><path d="M106,-17 H119 V-12 C119,-7 117,-4 113,-4 C109,-4 106,-7 106,-12 Z" fill="#141414"/>'
    :mood==="chilly"?'<circle cx="93" cy="-10" r="7" fill="#2b1a0e"/><path d="M84,-12 C87,-20 99,-20 102,-12 Z" fill="'+c.ig2+'"/>'
    :'<path d="M85,-11 C88,-16 98,-16 101,-11" stroke="#2b1a0e" stroke-width="4" fill="none" stroke-linecap="round"/>';
  return `<g class="mini" transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${SX},${SY}) translate(20,-2)${flip}">
    <g fill="${sel?"#ff7a2f":"#fff"}" stroke="${sel?"#ff7a2f":"#fff"}" stroke-width="${sel?30:18}" stroke-linejoin="round" stroke-linecap="round">${IG_SIL}</g>
    <path d="M-50,-12 C-90,-12 -125,-6 -160,10 C-166,14 -162,19 -155,17 C-120,7 -90,12 -50,14 Z" fill="${c.ig}"/>
    <path d="M-30,18 C-36,26 -44,30 -54,30 M40,16 C44,26 50,30 60,30" stroke="${c.ig2}" stroke-width="9" stroke-linecap="round" fill="none"/>
    <ellipse cx="0" cy="0" rx="66" ry="21" fill="${c.ig}"/><ellipse cx="2" cy="10" rx="56" ry="9" fill="${c.belly}"/>
    <path d="M50,-15 C76,-26 102,-22 114,-9 C121,-2 118,7 108,9 C90,12 70,14 50,14 Z" fill="${c.ig}"/>${eye}${mood==="chilly"?SCARF_MINI:""}</g>`;
}
function zipPin(){
  $("mapzip").hidden=!zipPlace;
  if(!zipPlace)return "";
  $("mapzip").textContent=`${zipPlace.sn} ${zipPlace.zip} · ${deg(zipPlace.min)}`;
  const[x,y]=P(zipPlace.lon,zipPlace.lat);
  return `<g class="zippin"><path d="M${x},${y} c-6,-9 -10,-13 -10,-19 a10,10 0 1 1 20,0 c0,6 -4,10 -10,19z"/><circle cx="${x}" cy="${y-19}" r="3.5" fill="#fff"/></g>`;}
/* sea, coloured land, coast and the iguana range line: shared by the live map and the simulator */
function mapBody(url,clip){
  const rp=RANGE.map(([la,lo])=>P(lo,la)),rd="M"+rp.map(p=>p.map(v=>v.toFixed(1)).join(",")).join("L"),[rx,ry]=rp[0];
  return `<defs><clipPath id="${clip}"><path d="${FL}"/>${keys.map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="4" ry="2"/>`).join("")}</clipPath></defs>
    <rect x="-10" width="545" height="400" class="sea" rx="12"/>
    <image href="${url}" x="-10" y="0" width="545" height="400" preserveAspectRatio="none" clip-path="url(#${clip})"/>
    <path d="${FL}" class="coast"/>${keys.map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="4" ry="2" class="coast"/>`).join("")}
    <path d="${rd}" class="range-halo"/><path d="${rd}" class="range"/>
    <text class="rlab" text-anchor="end" x="${rx-6}" y="${ry-24}"><tspan x="${rx-6}">${window.t("range_l1")}</tspan><tspan x="${rx-6}" dy="14">${window.t("range_l2")}</tspan></text>`;}
function pinsFor(rows,sel){return rows.map(c=>{const[x,y]=P(c.lon,c.lat);const r=c.side==="r",bl=c.side==="t",dy=c.dy||0; /* side: r right, l left, t above */
    return `<g class="city${sel===c.n?" sel":""}" data-city="${c.n}">${miniIguana(x,y,level(Math.round(c.min)),sel===c.n)}
    <text x="${bl?x:r?x+20:x-20}" y="${(bl?y-12:y+4.5)+dy}" text-anchor="${bl?"middle":r?"start":"end"}">${c.n} <tspan class="t">${num(c.min)}°</tspan></text></g>`}).join("");}
function drawMap(rows){
  lastRows=rows;if(!has("map"))return;
  const srcRows=grid&&grid.length?grid:rows;
  if(rasterKey!==srcRows){rasterKey=srcRows;rasterURL=tempImage(srcRows.map(p=>{const[x,y]=P(p.lon,p.lat);return{x,y,t:p.min};}));}
  const url=rasterURL;
  const pins=pinsFor(rows,selCity);lastRows=rows;
  $("map").innerHTML=mapBody(url,"flclip")+pins+zipPin();
  $("maphow").textContent=grid&&grid.length?window.t("map_how",{n:grid.length,z:deg(FALL)}):window.t("map_how_cities",{z:deg(FALL)});
  drawDate();
  /* invisible buttons over each city dot and label, so the map itself is clickable */
  $("cityHits").innerHTML=[...$("map").querySelectorAll(".city")].map(g=>{const b=g.getBBox(),pad=3;
    const x=(b.x-pad+10)/545*100,y=(b.y-pad)/400*100,w=(b.width+2*pad)/545*100,h=(b.height+2*pad)/400*100,n=g.dataset.city;
    return `<button type="button" class="cityhit" data-city="${n}" aria-pressed="${selCity===n}" aria-label="${window.t("city_btn",{c:n})}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%;width:${w.toFixed(2)}%;height:${h.toFixed(2)}%"></button>`;}).join("");
  drawChips();
}
/* The big answer: YES (44°F and below), orange NOT YET. (45-55°F), NO (above 55°F) */
function setAnswer(L){const el=$("answer");
  el.textContent=window.t(L==="cold"?"yes":L==="chilly"?"notyet":"no");
  el.classList.toggle("notyet",L==="chilly");fitAnswer();}
/* keep the big answer on one line: shrink it until it fits its column */
function fitAnswer(){const el=$("answer");el.style.fontSize="";
  let fs=parseFloat(getComputedStyle(el).fontSize);
  while(el.scrollWidth>el.clientWidth+1&&fs>36){fs-=4;el.style.fontSize=fs+"px";}}
addEventListener("resize",()=>fitAnswer());
if(document.fonts)document.fonts.ready.then(()=>fitAnswer());
function words(){
  if(!live)return;
  const c=shownCity();const t=Math.round(c.min);const L=c.north?"warm":level(t);
  $("qh").textContent=(selCity||zipPlace)?window.t("q_city",{c:c.n}):window.t("q");
  zipStatus();
  updIykyk();
  if(whatIf){ /* the what-if thermometer drives the big answer; the real forecast stays in the line below */
    const W=level(sceneT),real=window.t("wi_real",{a:window.t(L==="cold"?"yes_word":L==="chilly"?"notyet_word":"no_word"),t:t,c:esc2(c.sn||c.n)});
    setAnswer(W);
    $("why").innerHTML=window.t("why_wi_"+W,{t:sceneT,r:real});
  }else{
    setAnswer(L);
    $("why").innerHTML=c.north?window.t("why_north",{c:esc2(c.n),t:deg(c.min)}):window.t("why_"+L,{c:esc2(c.n),t:deg(c.min)});
  }
  if(liveUpdated)liveDate=new Date(liveUpdated).toLocaleString(window.getLang()==="es"?"es":"en",{weekday:"short",hour:"numeric",minute:"2-digit"});
  $("mapcap").textContent=window.t(liveNote,{d:liveDate});
  drawTracker();
  if(falls!==null){$("count").hidden=false;$("countN").textContent=falls;$("countL").textContent=window.t(falls===1?"count_one":"count_many");}
  drawFalls();
}
function show(rows,note){
  live=rows;if(note)liveNote=note;drawMap(rows);words();drawSim();
  $("share").hidden=liveNote==="map_sample";
  const c=shownCity();setScene(sceneTemp(c));
}
/* ===== Reported falls (falls.json, written by the daily job) =====
   The counter and the markers come from the same file, so they always agree.
   Obscured and private iNaturalist records are never in the file; they only add to "hidden". */
const fmtDay=d=>{try{return new Date(d+"T12:00:00").toLocaleDateString(window.getLang()==="es"?"es-US":"en-US",{month:"long",day:"numeric",year:"numeric"});}catch(e){return d;}};
let openPin=null;
function closePop(focusPin){$("pop").hidden=true;if(openPin){openPin.setAttribute("aria-expanded","false");if(focusPin)openPin.focus();}openPin=null;}
function drawFalls(){
  const pts=fallPts||[];
  $("legFall").hidden=!pts.length;
  $("hidnote").hidden=!fallHidden;
  if(fallHidden)$("hidnote").textContent=window.t(fallHidden===1?"falls_hidden_one":"falls_hidden_many",{h:fallHidden});
  closePop(false);
  $("pins").innerHTML=pts.map((f,i)=>{const[x,y]=P(f.lon,f.lat);
    return `<button type="button" class="pin" data-i="${i}" aria-expanded="false" aria-controls="pop" style="left:${((x+10)/545*100).toFixed(2)}%;top:${(y/400*100).toFixed(2)}%" aria-label="${window.t("fall_pin",{d:fmtDay(f.date)})}"></button>`}).join("");
}
$("pins").addEventListener("click",e=>{
  const b=e.target.closest(".pin");if(!b)return;
  if(openPin===b){closePop(true);return;}
  closePop(false);
  const f=fallPts[+b.dataset.i];openPin=b;b.setAttribute("aria-expanded","true");
  $("popD").textContent=fmtDay(f.date);$("popA").href=f.url;
  const pop=$("pop"),W=$("mapwrap").clientWidth,left=b.offsetLeft+22,top=b.offsetTop+22;
  pop.hidden=false;
  pop.style.left=Math.max(0,Math.min(left-pop.offsetWidth/2,W-pop.offsetWidth))+"px";
  pop.style.top=(top>pop.offsetHeight+30?top-pop.offsetHeight-16:top+18)+"px";
  $("popA").focus();
});
$("popX").addEventListener("click",()=>closePop(true));
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("pop").hidden)closePop(true);});
async function loadFalls(){
  try{const r=await fetch("falls.json",{cache:"no-store"});if(!r.ok)throw 0;const j=await r.json();
    if(typeof j.count!=="number"||!Array.isArray(j.points))throw 0;
    falls=j.count;fallHidden=Math.max(0,j.count-j.points.length);
    fallPts=j.points.filter(p=>isFinite(p.lat)&&isFinite(p.lon)&&/^https:\/\/www\.inaturalist\.org\//.test(p.url));
    words();drawFalls();return true;
  }catch(e){return false;}
}
/* Same rule as scripts/update_forecast.py: a night runs 6 pm to 10 am Florida time; the forecast is
   the coldest hour of the next two nights, ignoring hours that have already passed. */
const OM_HOURLY="&hourly=temperature_2m&temperature_unit=fahrenheit&timezone=America%2FNew_York&forecast_days=3";
function nightLow(loc){
  const nowFL=new Date(Date.now()+loc.utc_offset_seconds*1000).toISOString().slice(0,13)+":00"; /* Florida clock time */
  const nights={};
  loc.hourly.time.forEach((t,i)=>{const v=loc.hourly.temperature_2m[i];if(v==null||t<nowFL)return;
    const h=+t.slice(11,13);let d=t.slice(0,10);
    if(h<10){const x=new Date(d+"T12:00:00Z");x.setUTCDate(x.getUTCDate()-1);d=x.toISOString().slice(0,10);}
    else if(h<18)return;
    (nights[d]=nights[d]||[]).push(v);});
  const keys=Object.keys(nights).sort().slice(0,2);
  return Math.min(...keys.map(k=>Math.min(...nights[k])));
}
/* status.json is written once a day; older than this (a missed daily run) counts as stale,
   and the page fetches the forecast directly instead */
const STALE_MS=26*60*60*1000;
async function load(){
  let stale=null;
  try{const r=await fetch("status.json",{cache:"no-store"});if(!r.ok)throw 0;const j=await r.json();
    if(fallPts===null&&j.falls&&typeof j.falls.count==="number")falls=j.falls.count;
    liveUpdated=j.updated;liveDate=new Date(j.updated).toLocaleString(window.getLang()==="es"?"es":"en",{weekday:"short",hour:"numeric",minute:"2-digit"});
    const rows=j.cities.map((c,i)=>({...CITIES[i],...c}));
    const age=Date.now()-Date.parse(j.updated);
    if(!(age<STALE_MS)){stale=rows;throw 0;}
    if(Array.isArray(j.grid))grid=j.grid.filter(p=>isFinite(p.lat)&&isFinite(p.lon)&&isFinite(p.min));
    show(rows,"map_live");return}catch(e){}
  try{const q=`https://api.open-meteo.com/v1/forecast?latitude=${CITIES.map(c=>c.lat)}&longitude=${CITIES.map(c=>c.lon)}${OM_HOURLY}`;
    const r=await fetch(q);if(!r.ok)throw 0;const j=await r.json();
    show(CITIES.map((c,i)=>({...c,min:nightLow(j[i])})),"map_plain");return}catch(e){}
  if(stale){show(stale,"map_stale");return}
  show(CITIES.map((c,i)=>({...c,min:SAMPLE[i]})),"map_sample");
}

/* ===== Share tonight's answer =====
   Always shares the real forecast (live), never the what-if slider value. */
const SITE="https://www.areiguanasfallinginflorida.com/";
const PAL={warm:{"--sky1":"#33507a","--sky2":"#0b1a33","--ground":"#35553a","--ig":"#6fb53a","--ig2":"#3d7a22","--belly":"#c4df82"},
           chilly:{"--sky1":"#33507a","--sky2":"#0b1a33","--ground":"#35553a","--ig":"#7fae55","--ig2":"#456f30","--belly":"#cbdc9f"},
           cold:{"--sky1":"#4a6c96","--sky2":"#0f2340","--ground":"#6f8c86","--ig":"#86b8d8","--ig2":"#3a6a8e","--belly":"#e2f2fc"}};
function realAnswer(){
  if(!live||liveNote==="map_sample")return null;
  const c=shownCity();const t=Math.round(c.min);
  return {yes:t<=FALL&&!c.north,notyet:!c.north&&t>FALL&&t<=CHILLY,c:c.sn||c.n,t:t,city:!!(selCity||zipPlace)};
}
/* The page's own cartoon scene, frozen in the YES (fallen) or NO (on the branch) pose */
function sceneImage(yes,t){
  const mood=yes?"cold":(t!=null&&t<=CHILLY)?"chilly":"warm";
  const svg=document.querySelector(".scene").cloneNode(true);
  const cx=-58,cy=4; /* same fixed pivot as the CSS fall */
  const ig=svg.querySelector("#ig");ig.removeAttribute("class");
  ig.setAttribute("transform",yes?`translate(-14,229) rotate(180 ${cx} ${cy})`:"");
  svg.querySelector(".lid").setAttribute("opacity",1);
  svg.querySelector(".zzz").setAttribute("opacity",yes?0:1);
  svg.querySelector(".flake").setAttribute("opacity",yes?1:0);
  svg.querySelector(".sun").setAttribute("opacity",1);
  svg.querySelector("#cam").removeAttribute("id");
  const vis=(sel,on)=>svg.querySelectorAll(sel).forEach(e=>e.setAttribute("opacity",on?1:0));
  vis(".shades",mood==="warm");vis(".scarf",mood==="chilly");vis(".frost,.ice",yes);vis(".brow",mood!=="warm");vis(".mouth,.puff,.brrr,.spark",false);
  svg.setAttribute("width",600);svg.setAttribute("height",480);
  let x=new XMLSerializer().serializeToString(svg);
  const pal=PAL[mood];
  x=x.replace(/var\((--[a-z0-9]+)\)/g,(m,k)=>pal[k]||m);
  return new Promise((ok,bad)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=bad;
    im.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(x);});
}
function wrap(g,text,x,y,maxW,lh){
  const words=text.split(" ");let line="";
  for(const w of words){const test=line?line+" "+w:w;
    if(g.measureText(test).width>maxW&&line){g.fillText(line,x,y);line=w;y+=lh;}else line=test;}
  g.fillText(line,x,y);return y;
}
let logoP=null;
function labLogo(){return logoP||(logoP=new Promise((ok,bad)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>{logoP=null;bad();};im.src="assets/stroud-lab-logo.png";}));}
async function makeShareImage(a){
  await document.fonts.ready;
  await Promise.all(['400 100px "Archivo Black"','700 40px Archivo','400 40px Archivo'].map(f=>document.fonts.load(f).catch(()=>{})));
  const W=1080,H=1350,M=72,cv=document.createElement("canvas");cv.width=W;cv.height=H;
  const g=cv.getContext("2d"),ink="#13261d",soft="#3d5246";
  g.fillStyle=a.yes?"#e9f4fb":"#fff6e0";g.fillRect(0,0,W,H);
  g.fillStyle="#ff7a2f";g.fillRect(0,0,W,18);
  g.textBaseline="alphabetic";g.fillStyle=ink;
  g.font='400 58px "Archivo Black", sans-serif';
  wrap(g,window.t("share_q"),M,138,W-2*M,66);
  g.fillStyle=a.yes?"#2f7fc0":a.notyet?"#b86e00":"#2f7d32";
  const word=window.t(a.yes?"yes":a.notyet?"notyet":"no");let bs=270;
  g.font=`400 ${bs}px "Archivo Black", sans-serif`;
  while(g.measureText(word).width>W-2*M+8&&bs>120){bs-=10;g.font=`400 ${bs}px "Archivo Black", sans-serif`;}
  g.fillText(word,M-8,420);
  g.fillStyle=ink;g.font='700 46px Archivo, sans-serif';
  const y=wrap(g,window.t(a.yes?"share_line_yes":a.notyet?"share_line_notyet":a.city?"share_line_no_city":"share_line_no",{c:a.c}),M,500,W-2*M,54);
  g.fillStyle=soft;g.font='400 42px Archivo, sans-serif';
  g.fillText(window.t(a.yes?"share_temp_yes":a.city?"share_temp_city":"share_temp_no",{c:a.c,t:deg(a.t)}),M,y+58);
  const im=await sceneImage(a.yes,a.t);
  const top=y+100,h=Math.min(600,H-150-top),sh=h*600/(W-2*M);
  g.save();g.beginPath();g.roundRect(M,top,W-2*M,h,32);g.clip();
  g.drawImage(im,0,Math.max(0,450-sh),600,sh,M,top,W-2*M,h);g.restore();
  /* Instagram handle on a white tag over the picture, so every repost credits the account */
  {const tag="@iguanasarefalling";g.font='700 34px Archivo, sans-serif';const tw=g.measureText(tag).width,ph=58,pw=tw+40+38,px=M+24,py=top+h-24-ph;
   g.fillStyle="rgba(255,255,255,.94)";g.beginPath();g.roundRect(px,py,pw,ph,29);g.fill();
   g.strokeStyle="#c13584";g.lineWidth=3;g.beginPath();g.roundRect(px+18,py+16,26,26,8);g.stroke();
   g.beginPath();g.arc(px+31,py+29,6.5,0,7);g.stroke();g.fillStyle="#c13584";g.beginPath();g.arc(px+38.5,py+21.5,2,0,7);g.fill();
   g.fillStyle=ink;g.fillText(tag,px+56,py+40);}
  const date=new Date().toLocaleDateString(window.getLang()==="es"?"es-US":"en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric"});
  g.fillStyle=ink;g.font='700 36px Archivo, sans-serif';g.fillText(date,M,H-92);
  g.fillStyle=soft;g.font='400 32px Archivo, sans-serif';g.fillText(SITE.replace("https://","").replace("www.","").replace(/\/$/,""),M,H-46);
  /* Stroud Lab logo, bottom right (same-origin image, so the canvas stays exportable) */
  /* Stroud Lab logo, bottom right: top lines up with the top of the date's letters, bottom with
     the bottom of the web address's letters (same-origin image, so the canvas stays exportable) */
  const addr=SITE.replace("https://","").replace("www.","").replace(/\/$/,"");
  g.font='700 36px Archivo, sans-serif';const dm=g.measureText(date);
  g.font='400 32px Archivo, sans-serif';const um=g.measureText(addr);
  const lTop=H-92-dm.actualBoundingBoxAscent,lBot=H-46+um.actualBoundingBoxDescent;
  try{const logo=await labLogo(),ar=logo.naturalWidth/logo.naturalHeight,room=W-2*M-Math.max(dm.width,um.width)-36;
    let lh=lBot-lTop,lw=lh*ar;
    if(lw>room){lw=room;lh=lw/ar;}               /* long dates (Spanish): shrink and centre on the text block */
    g.drawImage(logo,W-M-lw,lTop+((lBot-lTop)-lh)/2,lw,lh);}catch(e){}
  return new Promise(ok=>cv.toBlob(b=>ok(b),"image/png"));
}
function shareText(a){return window.t(a.yes?"share_text_yes":a.city?"share_text_no_city":"share_text_no",{c:a.c,t:deg(a.t),u:SITE});}
let shareURL=null;
async function openPanel(a,blob,keepFocus){
  if(shareURL)URL.revokeObjectURL(shareURL);
  shareURL=URL.createObjectURL(blob);
  $("shareImg").src=shareURL;$("shareDl").href=shareURL;
  $("shareImg").alt=window.t("share_alt",{a:window.t(a.yes?"yes":a.notyet?"notyet":"no"),l:window.t(a.yes?"share_line_yes":a.notyet?"share_line_notyet":a.city?"share_line_no_city":"share_line_no",{c:a.c}),m:window.t(a.yes?"share_temp_yes":a.city?"share_temp_city":"share_temp_no",{c:a.c,t:deg(a.t)})});
  $("shareText").value=shareText(a);$("shareMsg").textContent="";
  $("sharePanel").hidden=false;if(!keepFocus)$("shareH").focus();
}
$("share").addEventListener("click",async()=>{
  const a=realAnswer();if(!a)return;
  const btn=$("share");btn.disabled=true;btn.textContent=window.t("share_making");
  try{
    const blob=await makeShareImage(a);
    if(window.track)window.track("share");
    const file=new File([blob],"are-iguanas-falling.png",{type:"image/png"});
    if(navigator.canShare&&navigator.share&&navigator.canShare({files:[file]})){
      try{await navigator.share({files:[file],text:shareText(a),title:window.t("share_q")});}
      catch(e){if(e.name!=="AbortError")await openPanel(a,blob);}
    }else await openPanel(a,blob);
  }catch(e){$("sharePanel").hidden=false;$("shareMsg").textContent=window.t("share_fail");}
  finally{btn.disabled=false;btn.textContent=window.t("share_btn");}
});
$("shareCopy").addEventListener("click",async()=>{
  const txt=$("shareText").value;
  try{await navigator.clipboard.writeText(txt);$("shareMsg").textContent=window.t("share_copied");}
  catch(e){$("shareText").select();$("shareMsg").textContent=window.t("share_copy_fail");}
});
$("shareClose").addEventListener("click",()=>{$("sharePanel").hidden=true;$("share").focus();});
window.onLangChange(async()=>{const a=realAnswer();if(a&&!$("sharePanel").hidden){try{await openPanel(a,await makeShareImage(a),true);}catch(e){}}});
/* ===== Tracker under the answer: how many cities are in the falling zone, and when the forecast was updated ===== */
function drawTracker(){
  const box=$("tracker");if(!live||liveNote==="map_sample"){box.hidden=true;return;}
  const n=live.filter(c=>!c.north&&Math.round(c.min)<=FALL).length;
  $("trkN").classList.toggle("cold",n>0);
  $("trkN").lastElementChild.textContent=window.t("track_n",{n,m:live.length});
  const u=liveUpdated?new Date(liveUpdated):null;
  $("trkU").hidden=!u;
  if(u)try{$("trkU").lastElementChild.textContent=window.t("track_upd",{d:u.toLocaleString(window.getLang()==="es"?"es-US":"en-US",{timeZone:"America/New_York",weekday:"short",hour:"numeric",minute:"2-digit"})});}catch(e){}
  box.hidden=false;
}
/* ===== Cold-snap simulator =====
   The slider sets tonight's low in Miami; every other place moves up or down by the same
   number of degrees, so north Florida stays colder than Miami, as it is on a real night. */
let simKey=null,simF=null,simQueued=false;
function drawSim(){
  if(!has("simMap"))return;
  const base=live||lastRows;if(!base)return;
  const t=+$("simT").value,mia=base.find(c=>c.n==="Miami")||base[0],sh=t-mia.min;
  const rows=base.map(c=>({...c,min:c.min+sh}));
  const src=grid&&grid.length?grid:base;
  if(simKey!==src){simKey=src;simF=tempField(src.map(p=>{const[x,y]=P(p.lon,p.lat);return{x,y,t:p.min};}),1);}
  $("simMap").innerHTML=mapBody(paintField(simF,sh),"flclip2")+pinsFor(rows,null);
  const n=rows.filter(c=>Math.round(c.min)<=FALL).length,L=level(t);
  $("simCount").innerHTML=`<b>${window.t("sim_n",{n,m:rows.length})}</b>${window.t("sim_cities")}`;
  const other=UNIT==="C"?Math.round(t)+"°F":Math.round((t-32)*5/9)+"°C";
  $("simTv").innerHTML=`${deg(t)}<small>${other}</small>`;
  $("simctl").classList.toggle("warm",L==="warm");
  [30,FALL,CHILLY,85].forEach((v,i)=>{$("tk"+i).textContent=i===1?window.t("sim_tick_fall",{t:deg(v)}):deg(v);});
  $("simIg").innerHTML=miniIguana(0,0,L,false);
  const st=$("simState");st.className="simstate "+L;st.textContent=window.t("sim_st_"+L);
  $("simWhy").textContent=window.t("sim_why_"+L,{z:deg(FALL),c:deg(CHILLY)});
  $("simIykykRow").hidden=L!=="cold";
}
$("simT").addEventListener("input",()=>{if(simQueued)return;simQueued=true;requestAnimationFrame(()=>{simQueued=false;drawSim();});});
$("simT").addEventListener("change",()=>{if(window.track)window.track("sim-"+$("simT").value);});
/* ===== °F / °C switch ===== */
function setUnit(u){UNIT=u==="C"?"C":"F";try{localStorage.setItem("unit",UNIT);}catch(e){}
  document.querySelectorAll(".unit button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.unit===UNIT)));
  document.documentElement.dataset.unit=UNIT;
  drawScale();if(live)drawMap(live);words();drawSim();}
document.querySelectorAll(".unit button").forEach(b=>b.addEventListener("click",()=>{setUnit(b.dataset.unit);if(window.track)window.track("unit-"+UNIT);}));
document.querySelectorAll(".unit button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.unit===UNIT)));
window.onLangChange(()=>{drawScale();if(live)drawMap(live);drawSim();});
window.onLangChange(words);
window.applyI18n();
$("why").textContent=window.t("checking");
/* "iykyk": the retro animation (iykyk.html) full screen, starting at the forecast low being shown */
let iyFrom=null;
function openIykyk(t,from){iyFrom=from;$("iykykFrame").src="iykyk.html?t="+Math.max(30,Math.min(85,t));$("iykyk").showModal();$("iykykClose").focus();}
$("iykykBtn").addEventListener("click",()=>{const c=shownCity();
  const fc=c&&!c.north?Math.round(c.min):99;openIykyk(fc<=FALL?fc:38,$("iykykBtn"));});
$("simIykyk").addEventListener("click",()=>openIykyk(+$("simT").value,$("simIykyk")));
$("iykykClose").addEventListener("click",()=>$("iykyk").close());
$("iykyk").addEventListener("close",()=>{$("iykykFrame").src="about:blank";if(iyFrom)iyFrom.focus();});
/* ===== Photo slideshow: photos and captions are listed in assets/photos/slides.js ===== */
(function(){
  const S=(window.SLIDES||[]).filter(x=>x&&x.file);if(!S.length)return;
  const box=$("slideshow"),frame=$("ssFrame"),thumbs=$("ssThumbs"),play=$("ssPlay"),lb=$("lb");
  const enc=f=>encodeURIComponent(f);
  const web=f=>`assets/photos/web/${enc(f)}`,thumb=f=>`assets/photos/thumbs/${enc(f)}`,orig=f=>`assets/photos/${enc(f)}`;
  const es=()=>document.documentElement.lang==="es";
  const cap=x=>(es()?x.es||x.en:x.en||x.es)||"";
  const alt=x=>(es()?x.alt_es||x.alt_en:x.alt_en||x.alt_es)||cap(x);
  const credit=x=>window.t("ss_credit",{who:x.credit||"James Stroud"});
  const fallback=im=>{im.onerror=()=>{im.onerror=null;im.src=orig(im.dataset.f);};};
  const rm=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cur=0,timer=null,paused=rm,hover=false;
  const imgs=S.map((x,i)=>{const im=new Image();im.dataset.f=x.file;fallback(im);im.decoding="async";if(i>1)im.loading="lazy";im.src=web(x.file);frame.appendChild(im);return im;});
  const tb=S.map((x,i)=>{const b=document.createElement("button");b.type="button";const im=new Image();im.dataset.f=x.file;fallback(im);im.loading="lazy";im.alt="";im.src=thumb(x.file);b.appendChild(im);b.onclick=()=>show(i);thumbs.appendChild(b);return b;});
  function label(){
    imgs.forEach((im,i)=>{im.alt=alt(S[i]);im.setAttribute("aria-hidden",i===cur?"false":"true");});
    tb.forEach((b,i)=>b.setAttribute("aria-label",window.t("ss_go",{n:i+1})+": "+alt(S[i])));
    $("ssCap").innerHTML=`${esc2(cap(S[cur]))}<span class="cr">${esc2(credit(S[cur]))}</span>`;
    $("ssN").textContent=window.t("ss_count",{n:cur+1,total:S.length});
    play.setAttribute("aria-label",window.t(paused?"ss_play":"ss_pause"));play.dataset.i18nAria=paused?"ss_play":"ss_pause";
    play.firstElementChild.innerHTML=paused?"&#9654;":"&#10074;&#10074;";
    if(lb.open)lbDraw();
  }
  function show(i){cur=(i+S.length)%S.length;imgs.forEach((im,k)=>im.classList.toggle("on",k===cur));
    tb.forEach((b,k)=>b.setAttribute("aria-current",k===cur?"true":"false"));
    const b=tb[cur];const r=thumbs;if(b.offsetLeft<r.scrollLeft||b.offsetLeft+b.offsetWidth>r.scrollLeft+r.clientWidth)r.scrollLeft=b.offsetLeft-r.clientWidth/2+b.offsetWidth/2;
    label();arm();}
  function arm(){clearTimeout(timer);if(!paused&&!hover&&!lb.open&&S.length>1)timer=setTimeout(()=>show(cur+1),7000);}
  function lbDraw(){const im=$("lbImg");im.dataset.f=S[cur].file;fallback(im);im.src=web(S[cur].file);im.alt=alt(S[cur]);
    $("lbCap").innerHTML=`${esc2(cap(S[cur]))}<span class="cr">${esc2(credit(S[cur]))}</span>`;}
  frame.onclick=()=>{lbDraw();lb.showModal();clearTimeout(timer);};
  lb.addEventListener("close",()=>{arm();frame.focus();});
  lb.addEventListener("click",e=>{if(e.target===lb)lb.close();});
  lb.addEventListener("keydown",e=>{if(e.key==="ArrowLeft")show(cur-1);if(e.key==="ArrowRight")show(cur+1);});
  $("lbPrev").onclick=()=>show(cur-1);$("lbNext").onclick=()=>show(cur+1);$("lbClose").onclick=()=>lb.close();
  $("ssPrev").onclick=()=>show(cur-1);$("ssNext").onclick=()=>show(cur+1);
  play.onclick=()=>{paused=!paused;label();arm();};
  const ss=box.querySelector(".ss");
  ss.addEventListener("mouseenter",()=>{hover=true;arm();});ss.addEventListener("mouseleave",()=>{hover=false;arm();});
  ss.addEventListener("focusin",()=>{hover=true;arm();});ss.addEventListener("focusout",()=>{hover=false;arm();});
  if(S.length<2){$("ssPrev").hidden=$("ssNext").hidden=play.hidden=thumbs.hidden=true;}
  box.hidden=false;show(0);window.onLangChange(label);
})();

drawMap(CITIES.map((c,i)=>({...c,min:SAMPLE[i]})));setScene(70,false,true);drawSim();
loadFalls().then(load).then(()=>{try{const z=new URLSearchParams(location.search).get("zip");if(z){$("zip").value=z.replace(/\D/g,"").slice(0,5);lookupZip($("zip").value);}}catch(e){}});
/* ===== "Did you see one fall?" page: copy the tags, and the Instagram gallery ===== */
(function(){
  if(!has("igGallery"))return;
  const msg=$("igMsg");
  $("igCopy").addEventListener("click",async()=>{const txt="@iguanasarefalling #iguanasarefalling";
    try{await navigator.clipboard.writeText(txt);msg.textContent=window.t("ig_copied");}catch(e){msg.textContent=txt;}});
  const posts=(window.IG_POSTS||[]).filter(u=>/^https:\/\/www\.instagram\.com\/(p|reel|tv)\/[A-Za-z0-9_-]+\/?/.test(u));
  if(!posts.length)return;                 /* keep the "Be the first" card */
  $("galEmpty").hidden=true;$("galGate").hidden=false;
  const KEY="igOk";let ok=false;try{ok=localStorage.getItem(KEY)==="1";}catch(e){}
  function show(){
    $("galGate").hidden=true;const g=$("galGrid");g.hidden=false;
    g.innerHTML=posts.map(u=>{const clean=u.split("?")[0].replace(/\/?$/,"/");
      return `<blockquote class="instagram-media" data-instgrm-permalink="${clean}?utm_source=ig_embed" data-instgrm-version="14"><a href="${clean}" rel="noopener">${window.t("gal_view")}</a></blockquote>`;}).join("");
    if(window.instgrm&&window.instgrm.Embeds){window.instgrm.Embeds.process();return;}
    const s=document.createElement("script");s.async=true;s.src="https://www.instagram.com/embed.js";document.body.appendChild(s);
  }
  $("galShow").addEventListener("click",()=>{try{localStorage.setItem(KEY,"1");}catch(e){}show();});
  if(ok)show();
})();

}
