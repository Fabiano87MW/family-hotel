/* Family Hotel Trentino-Alto Adige.
   - data.json: il catalogo (fatti sulle strutture). Lo aggiorna il task del lunedi': qui si legge soltanto.
   - archivio condiviso (Apps Script): giudizi, preventivi, modifiche. Lo scrive chi usa l'app.
   - localStorage: filtri, pesi, selezione e dati di chi scrive, solo su questo dispositivo.        */
'use strict';
const SYNC_URL = "https://script.google.com/macros/s/AKfycbw6j95HbLyG2OcdStn0E9VuVuOWAnW9pvlMB1p_-ZVegPQSBPd1gHUnBIHRuFjiKPqC/exec";

const $ = (s,r=document) => r.querySelector(s), $$ = (s,r=document) => [...r.querySelectorAll(s)];
const esc = s => String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sicuro = u => /^https?:\/\//i.test(u||'') ? u : null;
const leggi = (k,d) => { try{ const v=localStorage.getItem(k); return v==null?d:JSON.parse(v); }catch(e){ return d; } };
const scrivi = (k,v) => { try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
const num1 = n => n.toLocaleString('it-IT',{minimumFractionDigits:1,maximumFractionDigits:1});
const eur = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g,'.')+' €';
const plur = (n,uno,piu) => n+' '+(n===1?uno:piu);

/* ---------- icone ---------- */
const P = {
  hotel:'<path d="M3 20 9.5 7l4 7 2-3L21 20z"/><path d="m8 10 1.5 1.5L11 10"/>',
  mappa:'<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',
  euro:'<path d="M18 6.500A7 7 0 1 0 18 17.500"/><path d="M3.500 10.500H13M3.500 13.500H12"/>',
  posta:'<rect x="3" y="5.500" width="18" height="13" rx="1.500"/><path d="m3.500 7 8.500 6.500L20.500 7"/>',
  altro:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  cerca:'<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>',
  filtri:'<path d="M4 6h16M7 12h10M10 18h4"/>',
  cuore:'<path d="M12 20S4 15 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300C20 15 12 20 12 20z"/>',
  scarta:'<circle cx="12" cy="12" r="8.500"/><path d="m6.200 6.200 11.600 11.600"/>',
  dubbio:'<circle cx="12" cy="12" r="8.500"/><path d="M9.700 9.500a2.400 2.400 0 1 1 3.500 2.100c-.8.500-1.200.9-1.200 1.900M12 16.500v.1"/>',
  piu:'<path d="M12 5v14M5 12h14"/>', ok:'<path d="m5 12.500 4.500 4.500L19 7.500"/>', x:'<path d="m6 6 12 12M18 6 6 18"/>',
  indietro:'<path d="m14.500 5-7 7 7 7"/>', penna:'<path d="m4 20 1-4L16 5l3 3L8 19z"/>',
  sito:'<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17"/>',
  strada:'<path d="M4 12 20 4l-5 16-3.500-6.500z"/>',
  piscine:'<path d="M3 15c2 0 2 1.500 4.500 1.500S10 15 12 15s2 1.500 4.500 1.500S19 15 21 15M3 19c2 0 2 1.500 4.500 1.500S10 19 12 19s2 1.500 4.500 1.500S19 19 21 19M8 14V6a2 2 0 0 1 4 0M16 14V6a2 2 0 0 1 4 0M8 10h8"/>',
  giochi:'<rect x="4" y="12" width="8" height="8"/><rect x="12" y="12" width="8" height="8"/><path d="M8 12V8a4 4 0 0 1 8 0v4"/>',
  miniclub:'<circle cx="8" cy="8" r="3"/><circle cx="17" cy="10" r="2.300"/><path d="M2.500 19c0-3.500 2.500-5.500 5.500-5.500s5.500 2 5.500 5.500M15.500 15c3-.6 6 1 6 4"/>',
  spa:'<path d="M12 20c-5 0-8-3-8.500-7.500 3.500 0 6 1.200 8.500 4 2.500-2.800 5-4 8.500-4C20 17 17 20 12 20zM12 16c-3.500-4-3.500-8 0-12 3.500 4 3.500 8 0 12z"/>',
  attivita:'<path d="M5 21 9 9l6 3-2 9M9 9l2-4M15 12l4-1M3 14l4-3"/><circle cx="13" cy="4" r="1.700"/>',
  cucina:'<path d="M7 3v7M4.500 3v4.500a2.500 2.500 0 0 0 5 0V3M7 10v11M17 21v-7M17 14c-2.500 0-3-2-3-5s1.500-6 3-6z"/>'
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

/* ---------- criteri e punteggio (gli stessi pesi li usa anche la caccia del sabato) ---------- */
const CRIT = {
  piscine:["Piscine interne","Piscine","Piscine coperte, scivoli, acquapark"],
  giochi:["Area giochi interna","Giochi","Sale gioco al coperto, per i giorni di pioggia"],
  miniclub:["Miniclub e animazione","Miniclub","Ore al giorno, fasce d'età, personale"],
  spa:["SPA","SPA","Area benessere per i genitori"],
  attivita:["Programma attività","Attività","Escursioni, laboratori, uscite organizzate"],
  cucina:["Cucina","Cucina","Menù bimbi, orari, qualità, allergie"]
};
const PESI0 = {piscine:22,giochi:18,miniclub:18,spa:16,attivita:14,cucina:12,viaggio:10};
const ESITI = {offerta:"Offerta ricevuta",chiuso:"Chiuso",completo:"Completo",minimo:"Soggiorno minimo"};
const VECCHI = {prezzo:"offerta",evasiva:"offerta",pieno:"completo"};
const ORIGINI = [["Castelli Calepio (BG)",45.6167,9.8833],["Bergamo",45.6983,9.6773],["Milano",45.4642,9.1900],
 ["Brescia",45.5416,10.2118],["Verona",45.4384,10.9916],["Trento",46.0679,11.1211],["Bolzano",46.4983,11.3548],
 ["Padova",45.4064,11.8768],["Venezia",45.4408,12.3155],["Bologna",44.4949,11.3426],["Torino",45.0703,7.6869],
 ["Genova",44.4056,8.9463],["Firenze",43.7696,11.2558],["Como",45.8081,9.0852],["Modena",44.6471,10.9252],
 ["Parma",44.8015,10.3279],["Vicenza",45.5455,11.5354],["Udine",46.0711,13.2346],["Innsbruck (A)",47.2692,11.4041]];
const ORDINI = {score:["Punteggio più alto",-1],costo:["Preventivo più basso",1],qp:["Qualità/prezzo",-1],minuti:["Più vicini",1],nome:["Nome",1],
  zona:["Zona",1],stelle:["Più stelle",-1],piscine:["Piscine",-1],giochi:["Area giochi",-1],miniclub:["Miniclub",-1],spa:["SPA",-1],attivita:["Attività",-1],cucina:["Cucina",-1]};
const REQ = ["piscine","giochi","miniclub","attivita","spa"], CAT = ["3","4","5","nd"];

/* ---------- stato locale: stessa chiave e stesso formato di prima, cosi' nessuno perde i filtri ---------- */
const FILTRI0 = () => ({fz:"",fst:"ok",fc:"",fe:"",cmin:"",cmax:"",vmax:"",stars:[true,true,true,true],reqs:[false,false,false,false,false]});
const s0 = leggi('fh_taa_v2',{})||{}, m0 = leggi('fh_taa_mitt',{})||{};
const S = {...FILTRI0(), W:{...PESI0,...s0.W}, maxmin:+s0.maxmin||240, orig:+s0.orig||0, tab:s0.tab||"", ord:ORDINI[s0.ord]?s0.ord:"score", q:"", sel:new Set(s0.sel||[]),
  dArr:s0.dArr||"", dPar:s0.dPar||"", ad:m0.ad||s0.nAd||"2", ba:m0.ba||s0.nBa||"2", eta:m0.eta||s0.etaBa||"", tr:m0.tr||s0.tratt||"mezza pensione",
  n:m0.n||"", m:m0.m||"", t:m0.t||"", x:m0.x||"", inclUnv:true, reinvia:false, corpo:null, soloPref:false};
for(const k in FILTRI0()) if(s0[k]!==undefined && s0[k]!==null) S[k]=s0[k];
function salvaLocale(){
  scrivi('fh_taa_v2',{W:S.W,maxmin:S.maxmin,orig:S.orig,tab:S.tab,ord:S.ord,fz:S.fz,fst:S.fst,fc:S.fc,fe:S.fe,cmin:S.cmin,cmax:S.cmax,vmax:S.vmax,
    stars:S.stars,reqs:S.reqs,sel:[...S.sel],dArr:S.dArr,dPar:S.dPar,nAd:S.ad,nBa:S.ba,etaBa:S.eta,tratt:S.tr});
  scrivi('fh_taa_mitt',{n:S.n,m:S.m,t:S.t,x:S.x,ad:S.ad,ba:S.ba,eta:S.eta,tr:S.tr});
}

/* ================= archivio condiviso =================
   Ogni modifica e' una riga [ramo, chiave, valore] messa in coda. Prima di salvare si rilegge
   l'archivio e ci si riapplica sopra la coda: cosi' un tocco fatto a caricamento in corso, senza rete
   o mentre un altro telefono sta scrivendo non cancella il lavoro degli altri. */
const RAMI = ['verdetti','modifiche','aggiunte','costi','rimossi'];
const A = {verdetti:{},modifiche:{},aggiunte:[],costi:{},rimossi:{},rimbalzi:{},inviate:{},ascolto:null};
let coda = leggi('fh_taa_coda',[]), sync='attesa', occupato=false, timer=null, impronta='';
const hkey = h => h.nome+" · "+h.loc;
function applica([ramo,k,v]){
  if(ramo==='aggiunte'){ A.aggiunte=A.aggiunte.filter(h=>hkey(h)!==k); if(v) A.aggiunte.push(v); }
  else if(v==null) delete A[ramo][k]; else A[ramo][k]=v;
}
function ricevi(d){
  if(!d || typeof d!=='object' || !d.verdetti) throw new Error('archivio non valido');
  for(const r of ['verdetti','modifiche','costi','rimossi','rimbalzi','inviate']) A[r]=(d[r]&&typeof d[r]==='object')?d[r]:{};
  A.aggiunte=Array.isArray(d.aggiunte)?d.aggiunte:[]; A.ascolto=d.ascolto||null;
  coda.forEach(applica);
}
async function chiedi(){
  const r=await fetch(SYNC_URL+"?t="+Date.now(),{cache:"no-store"}); if(!r.ok) throw new Error(r.status); return r.json();
}
async function manda(corpo){
  const r=await fetch(SYNC_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(corpo)});
  if(!r.ok) throw new Error(r.status); return r;
}
function setSync(s){ sync=s; $$('.sync').forEach(e=>{ e.dataset.s=s; e.textContent=SYNCT[s]; }); }
const SYNCT = {attesa:"Carico",ok:"Salvato",salvo:"Salvo",errore:"Non in linea"};
function cambia(...righe){
  righe.forEach(r=>{ coda.push(r); applica(r); }); scrivi('fh_taa_coda',coda);
  setSync('salvo'); disegna(); clearTimeout(timer); timer=setTimeout(sincronizza,600);
}
async function sincronizza(){
  if(occupato) return; occupato=true;
  const n=coda.length;
  try{
    const d=await chiedi(); ricevi(d);
    if(n){
      const corpo={}; RAMI.forEach(r=>corpo[r]=A[r]);
      await manda(corpo);
      coda=coda.slice(n); scrivi('fh_taa_coda',coda);
    }
    setSync(coda.length?'salvo':'ok');
    scrivi('fh_taa_arch',A);
    const f=JSON.stringify(A); if(f!==impronta){ impronta=f; disegna(); }
  }catch(e){ setSync('errore'); }
  finally{ occupato=false; if(coda.length && sync!=='errore'){ clearTimeout(timer); timer=setTimeout(sincronizza,300); } }
}

/* ================= catalogo ================= */
let CATALOGO=[], INFO={};
const valutata = h => Object.keys(CRIT).every(k=>h[k]!=null) && h.nordica!=null;
function minutiDi(h){
  if(h.lat==null||h.lon==null) return h.minuti;
  const o=ORIGINI[S.orig]||ORIGINI[0];
  if(o===ORIGINI[0] && h.minuti!=null) return h.minuti;     /* tempi verificati su strada */
  const p=Math.PI/180, x=Math.sin((h.lat-o[1])*p/2)**2+Math.cos(o[1]*p)*Math.cos(h.lat*p)*Math.sin((h.lon-o[2])*p/2)**2;
  return Math.round(63+.7766*12742*Math.asin(Math.sqrt(x)));   /* stima calibrata su tratte reali */
}
function puntiViaggio(m){ if(m==null) return 2.5; const r=m/S.maxmin; return r<=.55?5 : r<=1?5-(r-.55)*6.7 : r<=1.3?2-(r-1)*5 : .4; }
function punteggio(h){
  let n=0,d=0; for(const k in CRIT) if(h[k]!=null){ n+=h[k]*S.W[k]; d+=S.W[k]; }
  n+=puntiViaggio(h.minuti)*S.W.viaggio; d+=S.W.viaggio;
  return d?Math.round(n/d*200)/10:0;
}
let memo=null;
function tutti(){
  if(memo) return memo;
  return memo=[...CATALOGO,...A.aggiunte.map(h=>({...h,_mia:true}))].map(h=>{
    const k=hkey(h), o=A.modifiche[k]||{}, x={...h,...o,k,_mod:Object.keys(o).filter(f=>f!=='liv'), nome:h.nome, loc:h.loc};
    x.minuti=minutiDi(x); x.score=punteggio(x); x.v=(A.verdetti[k]||{}).v||0; x.via=!!A.rimossi[k];
    const c=A.costi[k]||{}; x.c=c; x.esito=VECCHI[c.esito]||c.esito||""; x.costo=c.tot>0&&c.notti>0?Math.round(c.tot/c.notti):null;
    x.qp=x.prezzo?x.score/(x.prezzo*3)*100:null;
    return x; });
}
const trova = k => tutti().find(h=>h.k===k);
const vive = () => tutti().filter(h=>!h.via);
const catDi = h => h.stelle==null?"nd":h.stelle>=5?"5":h.stelle>=4?"4":"3";
function passa(h,senzaTab){
  if(S.fz && h.zona!==S.fz) return false;
  if(S.stars.some(Boolean) && !S.stars[CAT.indexOf(catDi(h))]) return false;
  if(!senzaTab && S.tab!=="" && String(h.v)!==S.tab) return false;
  if(S.fst==="ok"&&!valutata(h) || S.fst==="todo"&&valutata(h)) return false;
  if((S.fe==="_eliminati")!==h.via) return false;
  if(S.fe==="_nessuno"&&h.esito || S.fe&&S.fe[0]!=="_"&&h.esito!==S.fe) return false;
  if(S.fc==="si"&&h.costo==null || S.fc==="no"&&h.costo!=null) return false;
  if((+S.cmin||+S.cmax)&&h.costo==null || +S.cmin&&h.costo<+S.cmin || +S.cmax&&h.costo>+S.cmax) return false;
  if(+S.vmax && !(h.minuti<=+S.vmax)) return false;
  if(REQ.some((r,i)=>S.reqs[i]&&!(h[r]>=3))) return false;
  const q=S.q.trim().toLowerCase(); return !q || (h.nome+" "+h.loc+" "+h.zona).toLowerCase().includes(q);
}
function visibili(){
  const k=S.ord, d=ORDINI[k][1];
  return tutti().filter(h=>passa(h)).sort((a,b)=>{
    if(a[k]==null||b[k]==null) return (a[k]==null)-(b[k]==null) || b.score-a.score;     /* chi non ha il dato va in fondo */
    return (typeof a[k]==='string'?a[k].localeCompare(b[k],'it'):a[k]-b[k])*d || b.score-a.score; });
}
function nFiltri(){ const f=FILTRI0(); return (S.fz?1:0)+(S.fst!==f.fst?1:0)+(S.fc?1:0)+(S.fe?1:0)+(+S.cmin||+S.cmax?1:0)+(+S.vmax?1:0)+(S.stars.every(Boolean)?0:1)+S.reqs.filter(Boolean).length; }

/* ================= pezzi comuni ================= */
const ore = m => m==null?"n.d.":Math.floor(m/60)+"h"+String(m%60).padStart(2,"0");
const segnavia = (h,g) => `<span class="segnavia${g?' grande':''}" title="Tempo di viaggio">${ore(h.minuti)}</span>`;
const stelle = h => h.stelle==null?'<span class="muto">Categoria n.d.</span>':`<span class="stelle" aria-label="${Math.floor(h.stelle)} stelle${h.stelle%1?' superior':''}">${'★'.repeat(Math.floor(h.stelle))}${h.stelle%1?'<small>S</small>':''}</span>`;
const tacche = n => `<span class="tacche" role="img" aria-label="${n==null?'non valutato':n+' su 5'}">${[1,2,3,4,5].map(i=>`<i${n>=i?' class="p"':''}></i>`).join('')}</span>`;
const dataBreve = d => { const [a,m,g]=String(d).slice(0,10).split('-'); return g+'/'+m+'/'+a; };
const rimbalzo = h => { const r=A.rimbalzi[h.k]; return r&&h.email&&r.indirizzo===String(h.email).toLowerCase()?r:null; };
const link = h => '#/h/'+encodeURIComponent(h.k);
const tagStato = h => h.esito?`<span class="tag ${h.esito}">${ESITI[h.esito]||esc(h.esito)}</span>`:'';
const prezzoDi = h => h.costo!=null?`<span class="prezzo"><b>${eur(h.costo)}</b> a notte</span>`:h.esito==='offerta'?'':(h.prezzo?`<span class="prezzo muto">da <b>${eur(h.prezzo)}</b> ad adulto</span>`:'');
function scheda(h){
  const s=S.sel.has(h.k);
  return `<div class="scheda${aperto===h.k?' att':''}" data-k="${esc(h.k)}">
    <a class="apri" href="${link(h)}"><div class="capo"><div><h3>${esc(h.nome)}</h3><p class="dove">${esc(h.loc)}</p></div><div class="voto" aria-label="Punteggio ${num1(h.score)}">${num1(h.score)}</div></div>
    <div class="dati">${segnavia(h)}${stelle(h)}${prezzoDi(h)}${h.costo==null||h.esito!=='offerta'?tagStato(h):''}</div>
    <div class="livelli">${Object.keys(CRIT).map(c=>`<div class="liv">${CRIT[c][1]}${tacche(h[c])}</div>`).join('')}</div></a>
    <div class="piede"><button class="ico vb" data-az="voto" data-v="1" aria-pressed="${h.v===1}" aria-label="Preferito">${ic('cuore')}</button>
      <button class="ico vb no" data-az="voto" data-v="-1" aria-pressed="${h.v===-1}" aria-label="Scarta">${ic('scarta')}</button><span class="spazio"></span>
      <button class="agg" data-az="sel" aria-pressed="${s}">${ic(s?'ok':'posta')}${s?'Nella richiesta':'Chiedi prezzo'}</button></div></div>`;
}

/* ================= viste ================= */
let vista='elenco', aperto=null, mappa=null, strato=null, scelto=null;
const VISTE = {elenco:["Hotel","hotel"],mappa:["Mappa","mappa"],preventivi:["Prezzi","euro"],scrivi:["Richiesta","posta"],altro:["Altro","altro"]};
function disegnaNav(){
  $('#nav').innerHTML=`<div class="marchio"><img src="icon-192.png" alt="">Family Hotel</div>`+Object.entries(VISTE).map(([k,[t,i]])=>
    `<a href="#/${k}"${vista===k?' aria-current="page"':''}>${ic(i)}${t}${k==='scrivi'&&S.sel.size?`<span class="bollo" aria-label="${S.sel.size} selezionati">${S.sel.size}</span>`:''}</a>`).join('');
}
function vElenco(){
  const el=$('#v-elenco');
  if(!$('.testata',el)) el.innerHTML=`<div class="testata"><div class="su"><h1>Trentino-Alto Adige</h1><span class="sync"></span></div>
    <div class="cerca"><label>${ic('cerca')}<input id="q" type="search" placeholder="Nome o località" aria-label="Cerca nome o località" autocomplete="off"></label></div>
    <div class="chips" id="chips"></div><div class="segmenti" id="segm"></div></div><div class="riepilogo"><span id="conta"></span><select id="ord" aria-label="Ordina per"></select></div><div class="lista" id="lista"></div>`, setSync(sync), $('#q').value=S.q;
  const n=nFiltri(), chip=(on,az,t,x='')=>`<button class="chip" data-az="${az}" ${x} aria-pressed="${on}">${t}</button>`;
  $('#chips').innerHTML=chip(n>0,'filtri',ic('filtri')+'Filtri'+(n?' ('+n+')':''))+chip(+S.vmax===180,'tre','Entro 3 ore')+REQ.map((r,i)=>chip(S.reqs[i],'req',r==='giochi'?'Area giochi':CRIT[r][1]+(r==='piscine'?' interne':''),`data-i="${i}"`)).join('');
  const base=tutti().filter(h=>passa(h,true)), c=v=>base.filter(h=>v===""||String(h.v)===v).length;
  $('#segm').innerHTML=[["","Tutti"],["1","Preferiti"],["0","Da vedere"],["-1","Scartati"]].map(([v,t])=>`<button data-az="tab" data-v="${v}" aria-pressed="${S.tab===v}">${t} <b>${c(v)}</b></button>`).join('');
  $('#ord').innerHTML=Object.entries(ORDINI).map(([k,[t]])=>`<option value="${k}"${S.ord===k?' selected':''}>${t}</option>`).join('');
  const r=visibili(); $('#conta').textContent=plur(r.length,'hotel','hotel');
  $('#lista').innerHTML=r.length?r.map(scheda).join(''):CATALOGO.length?`<div class="vuoto"><h2>Nessun hotel con questi filtri</h2><p>${S.tab==="1"&&!vive().some(h=>h.v===1)?'Tocca il cuore su un hotel per metterlo qui.':'Prova ad allargare la ricerca.'}</p><button class="btn" data-az="azzera">Togli tutti i filtri</button></div>`:'<div class="vuoto"><p>Carico il catalogo.</p></div>';
}
function vHotel(){
  const el=$('#hotel'), h=aperto&&trova(aperto);
  el.hidden=!h||(vista!=='elenco'&&!schermoIntero());
  document.body.classList.toggle('doppio',vista==='elenco'&&!!h);
  if(el.hidden) return;
  if(el.dataset.k===h.k && el.contains(document.activeElement) && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;   /* non cancello quello che stai scrivendo */
  const su=el.dataset.k===h.k?el.scrollTop:0; el.dataset.k=h.k;
  const url=sicuro(h.url), r=rimbalzo(h), s=S.sel.has(h.k), inv=A.inviate[h.k], mot=(A.verdetti[h.k]||{}).m||'';
  const v=(n,i,t,x='')=>`<button class="btn ${x}" data-az="voto" data-v="${n}" aria-pressed="${h.v===n}">${ic(i)}${t}</button>`;
  el.innerHTML=`<div class="colonna" data-k="${esc(h.k)}"><div class="barra"><button class="ico indietro" data-az="indietro" aria-label="Indietro">${ic('indietro')}</button><button class="ico" data-az="modifica" aria-label="Modifica scheda">${ic('penna')}</button></div>
    <div class="intro"><div><h1>${esc(h.nome)}</h1><p class="muto" style="margin-top:6px">${esc(h.loc)}<br>${esc(h.zona)}</p><p style="margin-top:6px">${stelle(h)}</p></div><div class="voto">${num1(h.score)}<small>su 100</small></div></div>
    <div class="viaggio">${segnavia(h,1)}<span>in auto da ${esc((ORIGINI[S.orig]||ORIGINI[0])[0])}</span></div>
    <div class="azioni">${url?`<a class="btn" href="${esc(url)}" target="_blank" rel="noopener">${ic('sito')}Sito</a>`:''}${h.lat!=null?`<a class="btn" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(h.nome+' '+h.loc)}" target="_blank" rel="noopener">${ic('strada')}Naviga</a>`:''}<button class="btn ${s?'':'pieno'}" data-az="sel">${ic(s?'ok':'posta')}${s?'Nella richiesta':'Chiedi prezzo'}</button></div>
    ${h.via?`<div class="avviso-box" style="margin-top:12px">Hai tolto questo hotel dall'elenco. <button class="btn" data-az="rimetti" style="margin-top:8px">Rimetti nell'elenco</button></div>`:''}
    <section class="blocco"><h2>Il vostro giudizio</h2><div class="giudizio">${v(1,'cuore','Preferito')}${v(0,'dubbio','Da vedere')}${v(-1,'scarta','Scartato','no')}</div>
      ${h.v===-1?`<label class="campo" style="margin-top:12px">Perché lo scarti?<input data-cambia="motivo" value="${esc(mot)}" placeholder="Facoltativo"></label>`:''}</section>
    <section class="blocco"><h2>Servizi per la famiglia</h2><div class="criteri">${Object.keys(CRIT).map(c=>`<div class="criterio">${ic(c)}<span>${CRIT[c][0]}${c==='spa'&&h.nordica===2?' <span class="tag" title="Sauna senza costume, dichiarata sul sito">nordica</span>':c==='spa'&&h.nordica===0?' <span class="tag" title="Costume obbligatorio, dichiarato sul sito">con costume</span>':''}</span>${tacche(h[c])}</div>`).join('')}</div></section>
    <section class="blocco"><h2>Prezzo</h2>${h.costo!=null?`<p><span class="cifra">${eur(h.costo)}</span> a notte per tutta la famiglia</p><p class="muto piccolo" style="margin-top:4px">${eur(h.c.tot)} per ${plur(h.c.notti,'notte','notti')}${h.c.periodo?', '+esc(h.c.periodo):''}</p>`:h.prezzo?`<p>Da <b>${eur(h.prezzo)}</b> a notte per adulto${h.tratt&&h.tratt!=='n.d.'?', '+esc(h.tratt):''}</p><p class="muto piccolo">Tariffa minima di bassa stagione, non un preventivo.</p>`:'<p class="muto">Nessun prezzo registrato.</p>'}
      ${h.c.nota?`<p style="margin-top:8px">${esc(h.c.nota)}</p>`:''}
      <div class="stati" style="margin:14px 0" role="group" aria-label="Risposta dell'hotel">${Object.entries(ESITI).map(([k,t])=>`<button class="chip" data-az="esito" data-v="${k}" aria-pressed="${h.esito===k}">${t}</button>`).join('')}</div>
      <button class="btn" data-az="offerta">${h.costo!=null?'Modifica preventivo':'Registra preventivo'}</button></section>
    ${h.note?`<section class="blocco"><h2>Note</h2><p class="nota">${esc(h.note)}</p></section>`:''}
    <section class="blocco"><h2>Contatto</h2>${h.email?`<p style="overflow-wrap:anywhere">${esc(h.email)}</p>`:'<p class="muto">Nessun indirizzo email. Usa il sito.</p>'}
      <p style="margin-top:8px">${r?`<span class="tag chiuso">Indirizzo non valido: ${esc(r.motivo||'consegna fallita')}</span>`:h.email?`<span class="tag ${h.emailv===1?'offerta':'avviso'}">${h.emailv===1?'Letto sul sito ufficiale':'Da confermare'}</span>`:''}${inv?` <span class="tag">Richiesta inviata il ${dataBreve(inv)}</span>`:''}</p></section>
    ${h._mod.length?`<p class="muto piccolo" style="margin-top:12px">Scheda modificata a mano: gli aggiornamenti automatici non toccano questi dati.</p>`:''}</div>`;
  el.scrollTop=su;
}
const schermoIntero = () => aperto && location.hash.startsWith('#/h/');
function vPreventivi(){
  const el=$('#v-preventivi'), L=vive().filter(h=>!S.soloPref||h.v===1), con=L.filter(h=>h.costo!=null).sort((a,b)=>a.costo-b.costo), altri=L.filter(h=>h.esito&&h.costo==null).sort((a,b)=>a.esito.localeCompare(b.esito)||b.score-a.score);
  const riga=h=>`<a class="prev" href="${link(h)}"><span class="eur">${h.costo!=null?eur(h.costo)+`<small>${plur(h.c.notti,'notte','notti')}</small>`:'<small>senza prezzo</small>'}</span><span><strong>${esc(h.nome)}</strong><span class="muto piccolo">${esc(h.c.periodo||h.loc)}</span>${h.esito&&h.esito!=='offerta'?' '+tagStato(h):''}</span><span class="voto">${num1(h.score)}</span></a>`;
  el.innerHTML=`<div class="colonna"><div class="testata"><h1>Prezzi ricevuti</h1><p class="muto piccolo" style="margin-top:4px">Costo a notte per tutta la famiglia, dal più basso. A destra il punteggio.</p><div class="chips"><button class="chip" data-az="solopref" aria-pressed="${S.soloPref}">${ic('cuore')}Solo preferiti</button></div></div>
    ${con.length?`<div style="margin-top:8px">${con.map(riga).join('')}</div>`:`<div class="vuoto"><h2>Nessun prezzo ancora</h2><p>Quando un hotel risponde, apri la sua scheda e registra il preventivo.</p></div>`}
    ${altri.length?`<h2 class="sez">Altre risposte</h2><div>${altri.map(riga).join('')}</div>`:''}</div>`;
}

/* ---------- mappa ---------- */
function carica(src,css){ return new Promise((ok,ko)=>{ if(css){ const l=document.createElement('link'); l.rel='stylesheet'; l.href=css; document.head.append(l); } const s=document.createElement('script'); s.src=src; s.onload=ok; s.onerror=ko; document.head.append(s); }); }
let caricaMappa=null, inquadrata=false;
async function vMappa(){
  const el=$('#v-mappa'), r=visibili().filter(h=>h.lat!=null), n=nFiltri();
  if(!$('#mappa')) el.innerHTML=`<div id="mappa"></div><div class="mappa-su"><span class="etic" id="mconta"></span><button class="btn" data-az="filtri" id="mfiltri"></button></div><div id="mappa-scheda"></div>`;
  $('#mconta').textContent=plur(r.length,'hotel','hotel')+(S.tab==="1"?' preferiti':''); $('#mfiltri').innerHTML=ic('filtri')+'Filtri'+(n?' ('+n+')':'');
  try{ await (caricaMappa=caricaMappa||carica('vendor/leaflet.js','vendor/leaflet.css')); }catch(e){ caricaMappa=null; $('#mappa').innerHTML='<div class="vuoto"><h2>Mappa non disponibile</h2><p>Serve la connessione per aprirla la prima volta.</p></div>'; return; }
  if(vista!=='mappa') return;
  if(!mappa){
    mappa=L.map('mappa',{zoomControl:false}).setView([46.45,11.35],8);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(mappa);
    strato=L.layerGroup().addTo(mappa); mappa.on('click',()=>{ scelto=null; cartina(); }); mappa.on('zoomend',sfoltisci);
  }
  mappa.invalidateSize(); strato.clearLayers();
  if(r.length&&!inquadrata){ inquadrata=true; const q=r.filter(h=>h.zona!=='Fuori regione'), z=q.length?q:r; if(z.length) mappa.fitBounds(z.map(h=>[h.lat,h.lon]),{padding:[36,60]}); }
  /* molte schede hanno le coordinate del paese: quelle nello stesso punto si aprono a ventaglio */
  const gia={};
  r.forEach(h=>{ const p=h.lat.toFixed(3)+h.lon.toFixed(3), i=gia[p]=(gia[p]??-1)+1, g=i*2.4, d=.0042*Math.sqrt(i); h.pos=[h.lat+d*Math.cos(g),h.lon+1.45*d*Math.sin(g)]; });
  segni=[...r].sort((a,b)=>(b.v===1)-(a.v===1)||b.score-a.score).map(h=>({h,m:L.marker(h.pos,{title:h.nome,alt:h.nome}).on('click',()=>{ scelto=h.k; cartina(); })}));
  sfoltisci(); segni.forEach(x=>x.m.addTo(strato));
  cartina();
}
/* Dove i segnaposto si coprono, i piu' alti in classifica tengono il numero e gli altri diventano un punto.
   Avvicinandosi si aprono tutti. */
let segni=[];
function sfoltisci(){
  const presi=[];
  segni.forEach(({h,m})=>{
    const p=mappa.latLngToLayerPoint(h.pos), pieno=!presi.some(q=>Math.abs(p.x-q.x)<38&&Math.abs(p.y-q.y)<34); if(pieno) presi.push(p);
    m.setIcon(L.divIcon({className:(pieno?'pin':'punto')+(h.v===1?' pref':''),html:pieno?Math.round(h.score):''})); m.setZIndexOffset(pieno?5000:h.v===1?100:0);
  });
}
function cartina(){ const e=$('#mappa-scheda'), h=scelto&&trova(scelto); if(e) e.innerHTML=h?scheda(h):''; }

/* ---------- richiesta di preventivo ---------- */
const BLOCCO=30, LIMITE_URL=1800, GIORNI=7, OGGETTO="Richiesta preventivo vacanza in famiglia [FH]";
const gma = v => v?v.split('-').reverse().join('/'):null;
function testoMail(){
  const a=gma(S.dArr), p=gma(S.dPar), ba=+S.ba||0, ad=+S.ad||1;
  const chi=plur(ad,'adulto','adulti')+(ba?' e '+plur(ba,'bambino','bambini')+(S.eta.trim()?` (${S.eta.trim()})`:''):'');
  return `Buongiorno,\n\nsto organizzando una vacanza in famiglia e la vostra struttura rientra tra quelle che sto valutando.\n\n${ad+ba>1?'Siamo':'Siamo in'} ${chi} e vorremmo soggiornare ${a&&p?`dal ${a} al ${p}`:'nel periodo che sto valutando (vi indico volentieri le date esatte)'}${S.tr==='indifferente'?', con qualsiasi trattamento':', in '+S.tr}.\n\nVi chiederei cortesemente:\n\n1. se siete aperti in quel periodo e se avete disponibilità;\n2. il preventivo, con il dettaglio della sistemazione proposta e degli sconti applicati ai bambini;\n3. eventuali offerte o pacchetti attivi per quelle date;\n4. gli orari e le fasce d'età del miniclub, e se l'assistenza è inclusa nella tariffa.\n${S.x.trim()?'\nInoltre: '+S.x.trim()+'\n':''}\nResto in attesa di un vostro riscontro e vi ringrazio in anticipo.\n\nCordiali saluti,\n${S.n.trim()||'[il tuo nome]'}${S.m.trim()?'\n'+S.m.trim():''}${S.t.trim()?'\nTel. '+S.t.trim():''}`;
}
const corpoMail = () => S.corpo==null?testoMail():S.corpo;
const scelti = () => vive().filter(h=>S.sel.has(h.k));
function destinatari(){
  const visti=new Set();      /* ogni indirizzo una volta sola, anche se due schede lo condividono */
  return scelti().filter(h=>{ if(!h.email||rimbalzo(h)||!(h.emailv===1||S.inclUnv)) return false; const e=h.email.toLowerCase(); return !visti.has(e)&&visti.add(e); });
}
const recente = h => A.inviate[h.k] && Date.now()-new Date(A.inviate[h.k]).getTime()<GIORNI*864e5;
/* Il collegamento alla posta viene tagliato in silenzio oltre ~2000 caratteri: si divide in piu' invii. */
function blocchi(){
  const fisso=("mailto:?bcc=&subject=&body="+encodeURIComponent(OGGETTO)+encodeURIComponent(corpoMail())).length, out=[]; let cur=[], len=fisso;
  destinatari().filter(h=>S.reinvia||!recente(h)).forEach(h=>{ const c=encodeURIComponent(h.email).length; if(cur.length&&(cur.length>=BLOCCO||len+c+3>LIMITE_URL)){ out.push(cur); cur=[]; len=fisso; } len+=c+(cur.length?3:0); cur.push(h); });
  if(cur.length) out.push(cur); return out;
}
function vScrivi(){
  const el=$('#v-scrivi'), c=(k,t,tipo,x='')=>`<label class="campo">${t}<input data-s="${k}" type="${tipo}" value="${esc(S[k])}" ${x}></label>`;
  if(!$('#dest',el)) el.innerHTML=`<div class="colonna"><div class="testata"><h1>Richiesta di preventivo</h1><p class="muto piccolo" style="margin-top:4px">Gli hotel la ricevono in copia nascosta: nessuno vede gli altri.</p></div>
    <section class="blocco" id="dest"></section>
    <section class="blocco"><h2>La vacanza</h2><div class="due quattro">${c('dArr','Arrivo','date')}${c('dPar','Partenza','date')}${c('ad','Adulti','number','min="1" max="6"')}${c('ba','Bambini','number','min="0" max="5"')}</div>
      <div class="due" style="margin-top:12px">${c('eta','Età dei bambini','text','placeholder="es. 7 anni"')}<label class="campo">Trattamento<select data-s="tr">${['mezza pensione','pensione completa','all inclusive','indifferente'].map(t=>`<option${S.tr===t?' selected':''}>${t}</option>`).join('')}</select></label></div>
      <label class="campo" style="margin-top:12px">Richieste particolari<textarea data-s="x" rows="2" placeholder="Allergie, culla, camere comunicanti">${esc(S.x)}</textarea></label></section>
    <section class="blocco"><h2>Chi scrive</h2><div class="modulo">${c('n','Nome e cognome','text','autocomplete="name"')}${c('m','Email','email','autocomplete="email"')}${c('t','Telefono (facoltativo)','tel','autocomplete="tel"')}</div></section>
    <section class="blocco"><h2>Testo della mail</h2><label class="campo"><span hidden>Testo</span><textarea id="corpo" rows="13" aria-label="Testo della mail"></textarea></label><div class="azioni" style="margin-top:10px"><button class="btn" data-az="copiatesto">Copia testo</button><button class="btn" data-az="rigenera" id="rigenera">Ripristina il testo automatico</button></div></section>
    <section class="blocco" id="invio"></section></div>`;
  if(document.activeElement!==$('#corpo')) $('#corpo').value=corpoMail(); $('#rigenera').hidden=S.corpo==null;
  const L=scelti(), senza=L.filter(h=>!h.email||rimbalzo(h));
  $('#dest').innerHTML=`<h2>${L.length?plur(L.length,'hotel scelto','hotel scelti'):'Nessun hotel scelto'}</h2>${L.length?`<div class="destinatari">${L.map(h=>`<button data-az="togli" data-k="${esc(h.k)}" class="${!h.email||rimbalzo(h)?'ko':''}" aria-label="Togli ${esc(h.nome)}">${esc(h.nome)}${ic('x')}</button>`).join('')}</div>${senza.length?`<p class="piccolo muto" style="margin-top:10px">In giallo ${senza.length===1?'quello':'quelli'} senza un indirizzo valido: scrivi dal sito.</p>`:''}`:'<p class="muto">Tocca «Chiedi prezzo» sugli hotel che ti interessano.</p>'}
    <div class="azioni" style="margin-top:12px"><button class="btn" data-az="seltutti">Aggiungi i ${visibili().length} dell'elenco filtrato</button>${L.length?'<button class="btn" data-az="selnessuno">Togli tutti</button>':''}</div>`;
  const B=blocchi(), D=destinatari(), asc=A.ascolto&&new Date()<=new Date(A.ascolto.fino);
  $('#invio').innerHTML=`<h2>Invio</h2><label class="spunta"><input type="checkbox" data-s="inclUnv"${S.inclUnv?' checked':''}><span>Scrivi anche agli indirizzi da confermare</span></label><label class="spunta"><input type="checkbox" data-s="reinvia"${S.reinvia?' checked':''}><span>Riscrivi a chi ha già ricevuto la richiesta negli ultimi 7 giorni</span></label>
    <button class="btn pieno largo" style="margin-top:10px" data-az="invia"${B.length?'':' disabled'}>${ic('posta')}${B.length>1?`Apri la mail 1 di ${B.length} (${B[0].length} hotel)`:B.length?`Apri la mail per ${plur(B[0].length,'hotel','hotel')}`:'Apri la mail'}</button>
    <p class="piccolo muto" style="margin-top:10px">${!L.length?'Scegli almeno un hotel.':!B.length&&D.length?'Hai già scritto a tutti negli ultimi 7 giorni.':!B.length?'Nessun hotel scelto ha un indirizzo utilizzabile.':B.length>1?'Gli indirizzi sono troppi per una mail sola. Spedisci la prima, torna qui e apri la successiva.':'Si apre il tuo programma di posta: la mail parte solo quando premi invia lì.'}</p>
    <div class="azioni" style="margin-top:10px"><button class="btn" data-az="copiamail"${D.length?'':' disabled'}>Copia indirizzi</button><button class="btn" data-az="copiasiti"${L.length?'':' disabled'}>Copia elenco siti</button></div>
    <p class="piccolo muto" style="margin-top:14px">${asc?`Controllo le risposte fino al ${new Date(A.ascolto.fino).toLocaleDateString('it-IT')}. <button class="btn" data-az="stopascolto">Interrompi</button>`:"Dopo l'invio la casella viene controllata per qualche giorno, solo per le risposte."}</p>`;
}

/* ---------- altro ---------- */
let installa=null;
addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); installa=e; if(vista==='altro') vAltro(); });
function vAltro(){
  const el=$('#v-altro'); if(el.contains(document.activeElement)&&document.activeElement.type==='range') return;
  const aperti=$$('details[open]',el).map(d=>d.id), W=[...Object.keys(CRIT),'viaggio'];
  el.innerHTML=`<div class="colonna"><div class="testata"><div class="su" style="margin:0"><h1>Altro</h1><span class="sync"></span></div></div>
    ${installa?`<section class="blocco"><h2>Installa l'app</h2><p class="muto" style="margin-bottom:12px">La trovi sulla schermata iniziale, come le altre.</p><button class="btn pieno" data-az="installa">Installa</button></section>`:''}
    <section class="blocco"><h2>Viaggio</h2><div class="modulo"><label class="campo">Si parte da<select data-s="orig">${ORIGINI.map((o,i)=>`<option value="${i}"${S.orig===i?' selected':''}>${o[0]}</option>`).join('')}</select></label><label class="campo">Viaggio massimo comodo, in minuti<input data-s="maxmin" type="number" min="30" max="600" step="15" value="${S.maxmin}"></label><p class="piccolo muto">Oltre questo tempo il punteggio scende in fretta.</p></div></section>
    <details class="blocco" id="d-pesi"><summary>Quanto conta ogni servizio</summary><p class="muto piccolo" style="margin-bottom:12px">Sposta i cursori: la classifica si ricalcola subito, solo su questo dispositivo.</p><div class="modulo">${W.map(k=>`<div class="cursore"><label for="w-${k}">${k==='viaggio'?'Vicinanza':CRIT[k][0]}<b>${S.W[k]}</b></label><input id="w-${k}" type="range" min="0" max="30" data-peso="${k}" value="${S.W[k]}"><span class="muto piccolo">${k==='viaggio'?'Tempo in auto dalla partenza':CRIT[k][2]}</span></div>`).join('')}<button class="btn" data-az="pesi0">Ripristina i valori iniziali</button></div></details>
    <section class="blocco"><h2>Elenco</h2><div class="azioni"><button class="btn" data-az="nuovo">${ic('piu')}Aggiungi un hotel</button><button class="btn" data-az="esporta">Copia di sicurezza</button><button class="btn" data-az="importa">Importa</button></div></section>
    <details class="blocco testo" id="d-info"><summary>Come leggere i dati</summary><p><b>Servizi.</b> Voti da 0 a 5 dati in base a quello che le strutture dichiarano, non alle recensioni.</p><p><b>Prezzi.</b> Non entrano nel punteggio. «Da … ad adulto» è la tariffa minima di bassa stagione: in alta stagione aspettati dal 40 al 70% in più. Il prezzo a notte per la famiglia viene invece dai preventivi che avete registrato.</p><p><b>Tempi.</b> Da Castelli Calepio sono tempi verificati su strada. Dalle altre città sono stime.</p><p><b>Sauna.</b> «Nordica» compare solo se l'hotel dichiara sul sito che si entra senza costume.</p><p><b>Condivisione.</b> Giudizi, prezzi e modifiche sono comuni a tutti quelli che usano l'app. Filtri, pesi e hotel scelti restano su questo dispositivo.</p><p class="muto piccolo">Fonti: consorzi Italy Family Hotels, My Family Hotel e Familienhotels Südtirol, Andalo for Family, portale Val Pusteria, FamilyGO, trentino.com, Open Data Hub Alto Adige, siti delle strutture. Mappa © OpenStreetMap.</p></details>
    <p class="muto piccolo" style="margin-top:16px">${INFO.aggiornato?`Catalogo aggiornato il ${dataBreve(INFO.aggiornato)}: ${CATALOGO.length} hotel.`:''}</p></div>`;
  aperti.forEach(i=>{ const d=document.getElementById(i); if(d) d.open=true; }); setSync(sync);
}

/* ================= finestre ================= */
const dlg=$('#finestra');
function finestra(titolo,corpo,piede){ dlg.innerHTML=`<header><h2>${titolo}</h2><button class="ico" data-az="chiudi" aria-label="Chiudi">${ic('x')}</button></header><div class="corpo">${corpo}</div><footer>${piede}</footer>`; if(!dlg.open) dlg.showModal(); }
dlg.addEventListener('click',e=>{ if(e.target===dlg) dlg.close(); });
function finFiltri(){
  const op=(v,t,c)=>`<option value="${v}"${String(c)===v?' selected':''}>${t}</option>`, zone=[...new Set(tutti().map(h=>h.zona).filter(Boolean))].sort();
  finestra('Filtri',`
    <label class="campo">Zona<select data-s="fz">${op('','Tutte le zone',S.fz)}${zone.map(z=>op(esc(z),esc(z),esc(S.fz))).join('')}</select></label>
    <label class="campo">Viaggio<select data-s="vmax">${op('','Qualsiasi distanza',S.vmax)}${[120,150,180,210,240].map(m=>op(String(m),'Entro '+ore(m),S.vmax)).join('')}</select></label>
    <fieldset><legend>Categoria</legend><div class="stati">${['3 stelle','4 stelle','5 stelle','Non indicata'].map((t,i)=>`<button class="chip" data-az="cat" data-i="${i}" aria-pressed="${S.stars[i]}">${t}</button>`).join('')}</div></fieldset>
    <fieldset><legend>Deve avere</legend><div class="stati">${REQ.map((r,i)=>`<button class="chip" data-az="req" data-i="${i}" aria-pressed="${S.reqs[i]}">${CRIT[r][0]}</button>`).join('')}</div></fieldset>
    <fieldset><legend>Preventivo</legend><div class="modulo"><label class="campo">Prezzo<select data-s="fc">${op('','Con e senza prezzo',S.fc)}${op('si','Solo con prezzo',S.fc)}${op('no','Solo senza prezzo',S.fc)}</select></label>
      <div class="due"><label class="campo">Minimo a notte €<input data-s="cmin" type="number" min="0" step="10" value="${esc(S.cmin)}"></label><label class="campo">Massimo a notte €<input data-s="cmax" type="number" min="0" step="10" value="${esc(S.cmax)}"></label></div>
      <label class="campo">Risposta dell'hotel<select data-s="fe">${op('','Tutte',S.fe)}${Object.entries(ESITI).map(([k,t])=>op(k,t,S.fe)).join('')}${op('_nessuno','Nessuna risposta',S.fe)}${op('_eliminati','Hotel tolti dall\'elenco',S.fe)}</select></label></div></fieldset>
    <label class="campo">Schede<select data-s="fst">${op('ok','Complete',S.fst)}${op('all','Tutte',S.fst)}${op('todo','Solo incomplete',S.fst)}</select></label>`,
    `<button class="btn" data-az="azzera">Azzera</button><button class="btn pieno" data-az="chiudi" id="mostra"></button>`);
  contaFiltri();
}
function contaFiltri(){ const b=$('#mostra'); if(b) b.textContent='Mostra '+plur(visibili().length,'hotel','hotel'); }
function finOfferta(k){
  const h=trova(k), c=h.c;
  finestra('Preventivo',`<p class="muto">${esc(h.nome)}</p><div class="due"><label class="campo">Notti<input id="o-n" type="number" min="1" inputmode="numeric" value="${c.notti??''}"></label><label class="campo">Totale €<input id="o-t" type="number" min="0" inputmode="decimal" value="${c.tot??''}"></label></div><p id="o-c" aria-live="polite"></p>
    <label class="campo">Periodo<input id="o-p" value="${esc(c.periodo)}" placeholder="es. 6-13 febbraio 2027"></label><label class="campo">Nota<input id="o-x" value="${esc(c.nota)}" placeholder="es. mezza pensione, camera family"></label>`,
    `${h.costo!=null?`<button class="btn rosso" data-az="o-via" data-k="${esc(k)}">Elimina</button>`:''}<button class="btn pieno" data-az="o-salva" data-k="${esc(k)}">Salva preventivo</button>`);
  const calc=()=>{ const t=+$('#o-t').value,n=+$('#o-n').value; $('#o-c').innerHTML=t>0&&n>0?`<span class="cifra">${eur(t/n)}</span> a notte`:''; };
  $('#o-t').oninput=$('#o-n').oninput=calc; calc();
}
function finModifica(k){
  const h=k?trova(k):{nome:'',loc:'',tratt:'n.d.',nordica:-1}, orig=k&&(CATALOGO.find(x=>hkey(x)===k)||A.aggiunte.find(x=>hkey(x)===k)), minuti=k?({...orig,...A.modifiche[k]}).minuti:null;
  const c=(id,t,v,x='type="text"')=>`<label class="campo">${t}<input id="e-${id}" ${x} value="${esc(v)}"></label>`, sl=(id,t,L,v)=>`<label class="campo">${t}<select id="e-${id}">${L.map(([a,b])=>`<option value="${esc(a)}"${String(v==null?'':v)===String(a)?' selected':''}>${esc(b)}</option>`).join('')}</select></label>`;
  const zone=[...new Set(CATALOGO.map(x=>x.zona).filter(Boolean))].sort();
  finestra(k?'Modifica scheda':'Aggiungi un hotel',`${k?`<p class="muto">${esc(h.nome)}. Quello che cambi qui vale per tutti e non viene sovrascritto dagli aggiornamenti.</p>`:c('nome','Nome',h.nome)+c('loc','Località',h.loc)}
    ${sl('zona','Zona',zone.map(z=>[z,z]),h.zona)}${c('url','Sito',h.url,'type="url"')}${c('email','Email',h.email,'type="email"')}${sl('emailv','Indirizzo email',[['0','Da confermare'],['1','Letto sul sito ufficiale']],h.emailv??0)}
    <div class="due">${sl('stelle','Categoria',[['','Non indicata'],['3','3 stelle'],['3.5','3 stelle S'],['4','4 stelle'],['4.5','4 stelle S'],['5','5 stelle']],h.stelle)}${c('minuti','Minuti da Castelli Calepio',minuti,'type="number" min="0"')}</div>
    <div class="due">${c('prezzo','Tariffa minima €/adulto',h.prezzo,'type="number" min="0"')}${c('tratt','Trattamento',h.tratt)}</div>
    <fieldset><legend>Servizi, da 0 a 5</legend><div class="due">${Object.keys(CRIT).map(x=>sl(x,CRIT[x][0],[['','Da valutare'],...[0,1,2,3,4,5].map(n=>[n,n])],h[x])).join('')}</div></fieldset>
    ${sl('nordica','Sauna',[['-1','Non dichiarato'],['2','Nordica, senza costume'],['0','Con costume']],h.nordica)}<label class="campo">Note<textarea id="e-note" rows="5">${esc(h.note)}</textarea></label>
    ${k?`<div class="azioni">${h._mod.length&&!h._mia?`<button class="btn" data-az="e-ripristina" data-k="${esc(k)}">Torna ai dati del catalogo</button>`:''}<button class="btn rosso" data-az="e-togli" data-k="${esc(k)}">${h._mia?'Elimina hotel':"Togli dall'elenco"}</button></div>`:''}`,
    `<button class="btn" data-az="chiudi">Annulla</button><button class="btn pieno" data-az="e-salva" data-k="${esc(k||'')}">Salva scheda</button>`);
}
function salvaScheda(k){
  const g=i=>$('#e-'+i).value.trim(), n=v=>v===''?null:Number(v);
  const c={zona:g('zona'),url:g('url')||null,email:g('email')||null,emailv:g('email')?Number(g('emailv')):null,stelle:n(g('stelle')),minuti:n(g('minuti')),prezzo:n(g('prezzo')),tratt:g('tratt')||'n.d.',nordica:Number(g('nordica')),note:g('note')};
  Object.keys(CRIT).forEach(x=>c[x]=n(g(x)));
  if(c.url&&!sicuro(c.url)) return toast("L'indirizzo del sito deve iniziare con https://");
  if(!k){
    const h={...c,nome:g('nome'),loc:g('loc'),lat:null,lon:null}; if(!h.nome||!h.loc) return toast('Servono nome e località.');
    if(trova(hkey(h))) return toast('Questo hotel è già in elenco.');
    dlg.close(); cambia(['aggiunte',hkey(h),h]); toast('Hotel aggiunto'); location.hash=link({k:hkey(h)}); return;
  }
  const mio=A.aggiunte.find(x=>hkey(x)===k); dlg.close();
  if(mio) cambia(['aggiunte',k,{...mio,...c}]);
  else { const b=CATALOGO.find(x=>hkey(x)===k), diff={}; for(const f in c) if(JSON.stringify(c[f]??null)!==JSON.stringify(b[f]??null)&&!(f==='note'&&!c[f]&&!b[f])) diff[f]=c[f]; cambia(['modifiche',k,Object.keys(diff).length?diff:null]); }
  toast('Scheda salvata');
}

/* ================= azioni ================= */
function toast(t){ const e=$('#toast'); if(dlg.open) dlg.append(e); else document.body.append(e); e.textContent=t; e.classList.add('su'); clearTimeout(e._t); e._t=setTimeout(()=>e.classList.remove('su'),2400); }
const copia = (t,m) => navigator.clipboard.writeText(t).then(()=>toast(m),()=>toast('Copia non riuscita su questo dispositivo.'));
const aggiorna = () => { memo=null; salvaLocale(); disegna(); };
const AZ = {
  filtri:finFiltri, chiudi:()=>dlg.close(), indietro:()=>{ if(history.state&&history.state.int) history.back(); else location.hash='#/elenco'; },
  tre:()=>{ S.vmax=+S.vmax===180?"":"180"; aggiorna(); },
  req:b=>{ S.reqs[b.dataset.i]=!S.reqs[b.dataset.i]; b.setAttribute('aria-pressed',S.reqs[b.dataset.i]); aggiorna(); },
  cat:b=>{ S.stars[b.dataset.i]=!S.stars[b.dataset.i]; b.setAttribute('aria-pressed',S.stars[b.dataset.i]); aggiorna(); },
  tab:b=>{ S.tab=b.dataset.v; $('#v-elenco').scrollTop=0; aggiorna(); },
  azzera:()=>{ Object.assign(S,FILTRI0(),{q:""}); if($('#q')) $('#q').value=""; if(!dlg.open) S.tab=""; aggiorna(); if(dlg.open) finFiltri(); },
  voto:(b,k)=>{ const h=trova(k); let v=+b.dataset.v; if(h.v===v&&b.classList.contains('vb')) v=0; if(h.v===v) return; const m=(A.verdetti[k]||{}).m;
    cambia(['verdetti',k,v?{v,...(v===-1&&m?{m}:{})}:null]); toast(v===1?'Aggiunto ai preferiti':v===-1?'Scartato':'Rimesso tra quelli da vedere'); },
  sel:(b,k)=>{ S.sel.has(k)?S.sel.delete(k):S.sel.add(k); aggiorna(); toast(S.sel.has(k)?'Aggiunto alla richiesta':'Tolto dalla richiesta'); },
  togli:b=>{ S.sel.delete(b.dataset.k); aggiorna(); }, seltutti:()=>{ visibili().forEach(h=>S.sel.add(h.k)); aggiorna(); }, selnessuno:()=>{ S.sel.clear(); aggiorna(); },
  solopref:()=>{ S.soloPref=!S.soloPref; disegna(); },
  modifica:(b,k)=>finModifica(k), nuovo:()=>finModifica(null), offerta:(b,k)=>finOfferta(k),
  esito:(b,k)=>{ const h=trova(k), v=b.dataset.v; if(h.esito===v){ if(h.costo!=null) return toast('Per toglierlo elimina il preventivo.'); return cambia(['costi',k,null]); } if(v==='offerta'&&h.costo==null){ cambia(['costi',k,{...h.c,esito:v}]); return finOfferta(k); } cambia(['costi',k,{...h.c,esito:v}]); },
  'o-salva':b=>{ const k=b.dataset.k,t=+$('#o-t').value,n=+$('#o-n').value; if(!(t>0&&n>0)) return toast('Servono le notti e il totale.'); const x={...trova(k).c,esito:'offerta',tot:t,notti:n,periodo:$('#o-p').value.trim(),nota:$('#o-x').value.trim()}; dlg.close(); cambia(['costi',k,x]); toast('Preventivo salvato'); },
  'o-via':b=>{ dlg.close(); cambia(['costi',b.dataset.k,null]); toast('Preventivo eliminato'); },
  'e-salva':b=>salvaScheda(b.dataset.k),
  'e-ripristina':b=>{ dlg.close(); cambia(['modifiche',b.dataset.k,null]); toast('Dati del catalogo ripristinati'); },
  'e-togli':b=>{ const k=b.dataset.k,h=trova(k); if(!confirm(h._mia?'Eliminare questo hotel? Sparisce per tutti.':"Togliere questo hotel dall'elenco di tutti? Lo ritrovi nei filtri, alla voce «Risposta dell'hotel».")) return; S.sel.delete(k); salvaLocale(); dlg.close(); location.hash='#/elenco';
    h._mia?cambia(['aggiunte',k,null],['modifiche',k,null]):cambia(['rimossi',k,{quando:new Date().toISOString().slice(0,10)}]); toast("Tolto dall'elenco"); },
  rimetti:(b,k)=>{ cambia(['rimossi',k,null]); toast("Rimesso nell'elenco"); },
  pesi0:()=>{ S.W={...PESI0}; aggiorna(); },
  installa:async()=>{ const p=installa; installa=null; await p.prompt(); vAltro(); },
  esporta:()=>copia(JSON.stringify({esportato:new Date().toISOString(),modifiche:A.modifiche,aggiunte:A.aggiunte,verdetti:A.verdetti,costi:A.costi,rimossi:A.rimossi},null,1),'Copia di sicurezza negli appunti'),
  importa:()=>finestra('Importa',`<p class="muto">Incolla una copia di sicurezza. Si aggiunge a quello che c'è: dove i dati si sovrappongono, vince quella incollata.</p><label class="campo">Copia di sicurezza<textarea id="imp" rows="8"></textarea></label>`,`<button class="btn" data-az="chiudi">Annulla</button><button class="btn pieno" data-az="importaok">Importa</button>`),
  importaok:()=>{ let d; try{ d=JSON.parse($('#imp').value); }catch(e){ return toast('Il testo non è una copia di sicurezza valida.'); } const r=[]; ['modifiche','verdetti','costi','rimossi'].forEach(x=>Object.entries((d&&d[x])||{}).forEach(([k,v])=>r.push([x,k,v]))); (Array.isArray(d&&d.aggiunte)?d.aggiunte:[]).forEach(h=>h&&h.nome&&r.push(['aggiunte',hkey(h),h])); if(!r.length) return toast('Non c\'è niente da importare.'); dlg.close(); cambia(...r); toast('Importato'); },
  copiatesto:()=>copia(corpoMail(),'Testo copiato'), copiamail:()=>copia(destinatari().map(h=>h.email).join(', '),'Indirizzi copiati'), copiasiti:()=>copia(scelti().map(h=>`${h.nome} (${h.loc}): ${h.url||'sito non indicato'}`).join('\n'),'Elenco copiato'),
  rigenera:()=>{ S.corpo=null; $('#corpo').value=testoMail(); vScrivi(); },
  invia:async()=>{
    const g=blocchi()[0]; if(!g) return;
    const url=`mailto:?bcc=${encodeURIComponent(g.map(h=>h.email).join(","))}&subject=${encodeURIComponent(OGGETTO)}&body=${encodeURIComponent(corpoMail())}`, oggi=new Date().toISOString().slice(0,10);
    g.forEach(h=>{ A.inviate[h.k]=oggi; }); const inv={...A.inviate}; disegna(); location.href=url;
    /* segna gli invii e accende per qualche giorno la lettura delle risposte */
    try{ const d=await (await manda({avviaAscolto:true,inviate:inv})).json(); A.ascolto=d.ascolto||null; if(vista==='scrivi') vScrivi(); }catch(e){ toast('Mail aperta, ma il controllo delle risposte non è partito.'); }
  },
  stopascolto:async()=>{ if(!confirm('Smettere di controllare le risposte?')) return; try{ await manda({ascolto:null}); A.ascolto=null; vScrivi(); }catch(e){ toast('Non ci sono riuscito: riprova quando sei in linea.'); } }
};
document.addEventListener('click',e=>{ const b=e.target.closest('[data-az]'); if(!b) return; const c=b.closest('[data-k]:not(button)'); AZ[b.dataset.az](b,c&&c.dataset.k); });
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='q'){ S.q=t.value; vElenco(); }
  else if(t.id==='corpo'){ S.corpo=t.value; $('#rigenera').hidden=false; }
  else if(t.dataset.peso){ S.W[t.dataset.peso]=+t.value; t.previousElementSibling.lastElementChild.textContent=t.value; memo=null; salvaLocale(); }
  else if(t.dataset.s && t.closest('#v-scrivi')){ S[t.dataset.s]=t.type==='checkbox'?t.checked:t.value; salvaLocale(); vScrivi(); }
});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='ord'){ S.ord=t.value; $('#v-elenco').scrollTop=0; aggiorna(); }
  else if(t.dataset.cambia==='motivo'){ const m=t.value.trim(); cambia(['verdetti',aperto,{v:-1,...(m?{m}:{})}]); toast('Motivo salvato'); }
  else if(t.dataset.s && !t.closest('#v-scrivi')){ const k=t.dataset.s; S[k]=k==='orig'?+t.value:k==='maxmin'?Math.min(600,Math.max(30,+t.value||240)):t.value; aggiorna(); }
});

/* ================= navigazione ================= */
function disegna(){
  memo=null; disegnaNav();
  ({elenco:vElenco,mappa:vMappa,preventivi:vPreventivi,scrivi:vScrivi,altro:vAltro})[vista]();
  vHotel(); contaFiltri();
}
const largo=matchMedia('(min-width:900px)');
function naviga(){
  const p=location.hash.slice(2).split('/');
  if(dlg.open) dlg.close();
  if(p[0]==='h'){ try{ aperto=decodeURIComponent(p.slice(1).join('/')); }catch(e){ aperto=null; } }
  else { vista=VISTE[p[0]]?p[0]:'elenco'; aperto=null; }
  if(vista==='elenco'&&!aperto&&largo.matches&&CATALOGO.length){ const r=visibili()[0]; aperto=r?r.k:null; }
  Object.keys(VISTE).forEach(k=>$('#v-'+k).hidden=k!==vista);
  disegna();
}
addEventListener('hashchange',()=>{ history.replaceState({int:true},''); naviga(); });
largo.addEventListener('change',naviga);

/* ================= avvio ================= */
(async function(){
  const vecchio=leggi('fh_taa_arch',null); if(vecchio) try{ ricevi(vecchio); }catch(e){}
  naviga();
  try{
    const r=await fetch('data.json',{cache:'no-cache'}); if(!r.ok) throw new Error(r.status);
    const d=await r.json(); INFO=d; CATALOGO=d.rows.map(x=>Object.fromEntries(d.fields.map((f,i)=>[f,x[i]]))); memo=null;
  }catch(e){ $('#lista').innerHTML='<div class="vuoto"><h2>Catalogo non caricato</h2><p>Controlla la connessione e riprova.</p><button class="btn" onclick="location.reload()">Riprova</button></div>'; return; }
  naviga(); await sincronizza();
  setInterval(()=>{ if(!document.hidden) sincronizza(); },25000);
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) sincronizza(); });
  addEventListener('online',sincronizza);
})();
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
