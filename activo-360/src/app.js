const T0 = '2026-10-13';
const MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const money=n=>'$'+Math.round(n||0).toLocaleString('es-MX');
const kmoney=n=>n>=1e6?'$'+(n/1e6).toFixed(2)+' M':n>=1e4?'$'+Math.round(n/1e3).toLocaleString('es-MX')+' mil':money(n);
const pd=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(Date.UTC(a,b-1,c))};
const iso=d=>d.toISOString().slice(0,10);
const addD=(s,n)=>{const d=pd(s);d.setUTCDate(d.getUTCDate()+n);return iso(d)};
const addY=(s,n)=>{const d=pd(s);d.setUTCFullYear(d.getUTCFullYear()+n);return iso(d)};
const diff=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
const fd=s=>{if(!s)return'—';const d=pd(s);return d.getUTCDate()+' '+MES[d.getUTCMonth()]+' '+d.getUTCFullYear()};
const r50=n=>Math.max(50,Math.round(n/50)*50);
const isWk=s=>{const d=pd(s).getUTCDay();return d===0||d===6};
const bizDiff=(a,b)=>{let n=0,s=a;while(s<b){s=addD(s,1);if(!isWk(s))n++}return n};
const addBiz=(s,n)=>{while(n>0){s=addD(s,1);if(!isWk(s))n--}return s};
const sum=(a,f)=>a.reduce((s,x)=>s+(f?f(x):x),0);

/* ---------- Catálogos ---------- */
const VIDA={'Escritorio':5,'Laptop':3,'Monitor':5,'Diadema':2,'Hub USB-C':3,'Memoria USB':2,'Divisor de pantalla':3};
const defaultCfg=()=>({tab:{opt:{A:{min:50,d:30,dc:20},B:{min:30,d:50,dc:30},C:{min:0,d:70,dc:40}},vb:{Escritorio:1384,Laptop:1384},resid:10,
    pen:{lento:25,estB:20,estC:40,puertos:15,monF:15,noMon:25,perif:10,noDisk:20,cpu:10,gen:10,ram:10}},pmax:{'Escritorio':800,'Laptop':1000},ded:{i3:150,genOld:100,ram4:80,hdd:50,noDisk:150,monF:100,noMon:250,noPerif:50,noCharger:100,anio:50},piso:150,aptos:.4,
  acc:{'Monitor':250,'Diadema':50,'Hub USB-C':60,'Memoria USB':20,'Divisor de pantalla':80},est:{A:1,B:.85,C:.7},lento:.85,puertos:.9,
  meta:.7,sla:{SIS:1,AF:1,ING:1,FAC:1,FIS:2},prio:1,max:2,rondas:2,ver:3,
  plazo:{pago:1,reintento:1,sinVenta:7,ronda:3,subasta:3,donFact:5},subastaMin:.5,
  correos:{AF:'',ING:'',FAC:'',FIS:''},enviar:true,
  banco:{banco:'Por configurar',titular:'Salud Digna, A.C.',clabe:'Por configurar',concepto:'Folio de la venta'},
  kg:{'Escritorio':12,'Laptop':2.2,'Monitor':4.5,'Diadema':.2,'Hub USB-C':.15,'Memoria USB':.02,'Divisor de pantalla':.3},
  donatarias:['Escuela Primaria Federal (SEP) · donataria autorizada','DIF Municipal · donataria autorizada','Casa Hogar comunitaria A.C. · donataria autorizada','Centro Comunitario de Capacitación A.C. · donataria autorizada']});
const C=()=>S.cfg;
/* Tiempos de dic 2026: venta en una semana; sin venta, 2 rondas de 3 días (baja de precio o subasta) y después donación o destrucción. Unos 15 días como máximo. */
function migCfg(){(S?.ast||[]).forEach(a=>{if(a.estado==='Baja · CICLA')a.estado='Baja · CICLO'});const K=S?.cfg;if(!K||(K.ver||1)>=3)return;Object.assign(K.sla,{SIS:1,AF:1,ING:1,FAC:1,FIS:2});Object.assign(K.plazo,{pago:1,reintento:1,sinVenta:7,ronda:3,subasta:3,donFact:5});K.prio=1;K.rondas=2;K.ver=3}
/* Días que puede seguir publicado antes de preguntar a Activo Fijo: la semana de venta y luego 3 días por ronda. */
const limVenta=e=>e.rounds?(C().plazo.ronda??3):C().plazo.sinVenta;
const sinVentaYa=e=>['PUBLICADO','SUBASTA'].includes(e.p)&&e.pub&&diff(e.pub,S.today)>=limVenta(e);
const MAIL_FAC='cfdifacturacion@salud-digna.org';
const AREAS={AF:'Activo Fijo',ING:'Ingresos',FAC:'Facturación',FIS:'Fiscal (Jurídico)',SIS:'Sistemas (ingeniero de clínica)',COM:'Comprador',COL:'Comprador'};
const RT={
  PRECIO:{n:'Definir precio',a:'AF',d:'revisar el diagnóstico y definir el precio'},
  DECISION:{n:'Equipo sin venta',a:'AF',d:'decidir la siguiente ronda (bajar precio o subasta) o, después de 2 rondas, donarlo o destruirlo'},
  DEPOSITO:{n:'Validar transferencia',a:'ING',d:'validar el comprobante de la transferencia'},
  FACTURA:{n:'Emitir CFDI',a:'FAC',d:'emitir el CFDI a público en general y adjuntarlo'},
  AGENDA:{n:'Agendar entrega',a:'SIS',d:'preparar el equipo y agendar la entrega con el comprador'},
  DONFACT:{n:'Factura de la donataria',a:'AF',d:'adjuntar la factura de la donataria y el acta de recepción'},
  VB:{n:'Visto bueno de salida',a:'AF',d:'aprobar la reutilización o la destrucción que propone Sistemas'},
  SALIDA:{n:'Autorizar salida',a:'AF',d:'revisar la factura y autorizar la salida del equipo vendido'},
  REVFIS:{n:'Revisión fiscal de donación',a:'FIS',d:'revisar que la factura de la donataria cumpla los requisitos fiscales'},
};
const ST={
  VIGENTE:['Vigente','p-ok'],ALERTA:['Alerta: cumple vida útil en ≤1 mes','p-warn'],VENCIDO:['Cumplió vida útil','p-bad'],
  CONFIRMADO:['Por diagnosticar','p-info'],PRECIO:['En Activo Fijo (precio)','p-hm'],PUBLICADO:['Disponible en Bazar','p-sd'],SUBASTA:['En subasta','p-warn'],
  PAGO:['Apartado · esperando transferencia','p-warn'],DEPOSITO:['Apartado · Ingresos valida','p-hm'],
  FACTURA:['Vendido · en Facturación','p-info'],SALIDA:['Vendido · Activo Fijo autoriza la salida','p-info'],AGENDA:['Vendido · por agendar entrega','p-info'],ENTREGA:['Vendido · cita de entrega','p-info'],
  ENTREGADO:['Vendido y entregado','p-ok'],DESTRUCCION:['Para destrucción certificada','p-mut'],RECOLECCION:['Recolección programada','p-mut'],DESTRUIDO:['Destruido (certificado)','p-mut'],
  REUSO_VB:['Reutilización · espera visto bueno','p-info'],REUSO:['Reutilización aprobada · por reasignar','p-info'],REUSADO:['Reasignado en la clínica','p-ok'],DEST_VB:['Destrucción · espera visto bueno','p-info'],
  DONACION:['Donación · por entregar','p-info'],DONADO_FACT:['Donado · falta factura de la donataria','p-warn'],DONADO:['Donado','p-ok']
};
const SOLD=['FACTURA','SALIDA','AGENDA','ENTREGA','ENTREGADO'],FROZEN=['PAGO','DEPOSITO'],DESTR=['DESTRUCCION','RECOLECCION','DESTRUIDO'],DON=['DONACION','DONADO_FACT','DONADO'];
const DFLOW=[['Por entregar','DONACION'],['Factura donataria','DONADO_FACT'],['Donado','DONADO']];
const RFLOW=[['Visto bueno','REUSO_VB'],['Reasignar','REUSO'],['Reasignado','REUSADO']],XFLOW=[['Visto bueno','DEST_VB'],['Recolección','DESTRUCCION'],['Certificado','RECOLECCION'],['Destruido','DESTRUIDO']];
const REUS=['REUSO_VB','REUSO','REUSADO'];
const FLOW=[['Diagnóstico','CONFIRMADO'],['Precio AF','PRECIO'],['En Bazar','PUBLICADO'],['Apartado y pago','PAGO'],['Ingresos','DEPOSITO'],['Factura','FACTURA'],['Salida AF','SALIDA'],['Agenda','AGENDA'],['Entrega','ENTREGA'],['Cerrado','ENTREGADO']];
const flowIdx=p=>p==='SUBASTA'?2:FLOW.findIndex(f=>f[1]===p);
const OWNER={REUSO_VB:'AF',REUSO:'SIS',DEST_VB:'AF',DESTRUCCION:'SIS',RECOLECCION:'SIS',CONFIRMADO:'SIS',PRECIO:'AF',PUBLICADO:'COM',SUBASTA:'COM',PAGO:'COM',DEPOSITO:'ING',FACTURA:'FAC',SALIDA:'AF',AGENDA:'SIS',ENTREGA:'SIS',DONACION:'SIS',DONADO_FACT:'AF'};
const BUYERS=['Ana Gómez · Recepción','Luis Peña · Ultrasonido','Carla Ruiz · Optometría','Mario Soto · Almacén','Elena Vidal · Laboratorio','Iris Castro · Nutrición'];
// Horas-hombre por equipo vendido (supuestos editables en la reunión con cada área)
const HH_MANUAL=[['Diagnóstico y listado en Excel','Sistemas',.75],['Tabulador y publicación del equipo','Activo Fijo',.5],['Atención de ticket y verificación de existencia','Activo Fijo',.5],['Formato impreso, firma y escaneo','Colaborador / Activo Fijo',.5],['Envío de link de pago y seguimiento','Activo Fijo',.25],['Llevar la ficha a Ingresos y confirmar','Activo Fijo / Ingresos',.35],['Solicitud y emisión de factura por correo','Activo Fijo / Facturación',.4],['Avisos y entrega','Activo Fijo / Sistemas',.5]];
const HH_A360=[['Diagnóstico en la herramienta','Sistemas',.33],['Definir precio con el tabulador','Activo Fijo',.08],['Validar transferencia desde el correo','Ingresos',.1],['Adjuntar factura desde el correo','Facturación',.2],['Agendar y entregar','Sistemas',.3]];
const HHM=sum(HH_MANUAL,x=>x[2]),HHA=sum(HH_A360,x=>x[2]),HH_CARTA=[.5,.1];
Object.defineProperty(window,'HOLD',{get:()=>S?.cfg?.plazo?.pago??2});Object.defineProperty(window,'META',{get:()=>S?.cfg?.meta??.85});


/* ---------- Integración AppSheet (formato real de la vista de equipos) ---------- */
const AS_COLS=()=>DATA.appsheet.cols;
const AS_REQ=['CENTRO DE TRABAJO','AREA','ESTATUS','MARCA','MODELO','INSTALACION','# DE SERIE'];
const AS_VIVOS=['ACTIVO','RESGUARDO','PLAN DE RENOVACION / ENVIADO A CSI',''];
/* Estatus del inventario de Sistemas (AppSheet): operativo entra al ciclo; mantenimiento o garantía no generan alerta;
   almacenado es prioridad (equipo detenido); destrucción, venta, donación y transferencia quedan como historial. */
const stInv=s=>{s=nkey(s);if(!s||/ACTIV|OPERAT|PLAN DE RENOV/.test(s))return'vivo';if(/MANTEN|GARANT/.test(s))return'pausa';if(/ALMACEN|RESGUARD/.test(s))return'almacen';return'hist'};
const ASP={'ACTIVO':'p-ok','PLAN DE RENOVACION / ENVIADO A CSI':'p-info','RESGUARDO':'p-warn','VENDIDO':'p-sd','DESTRUIDO':'p-mut','TRANSFERIDO':'p-mut','DONADO':'p-sd'};
const aspill=s=>`<span class="pill ${ASP[s]||'p-mut'}" title="Estatus en el inventario">${esc(s==='PLAN DE RENOVACION / ENVIADO A CSI'?'Plan de renovación':s?s.charAt(0)+s.slice(1).toLowerCase():'Sin estatus')}</span>`;
const asObjs=t=>t.rows.map(r=>{const o={};t.cols.forEach((c,i)=>o[c]=r[i]??'');return o});
const ACC={RECEPCION:'Recepción',OPTOMETRIA:'Optometría',DENSITOMETRIA:'Densitometría',MASTOGRAFIA:'Mastografía',TOMOGRAFIA:'Tomografía',MAGNETICA:'magnética',NUTRICION:'Nutrición',ALMACEN:'Almacén',CAPACITACION:'capacitación',AREA:'área'};
const niceArea=a=>String(a||'').trim().split(/\s+/).map((w,i)=>{const n=ACC[w]||w.toLowerCase();return i?n.toLowerCase():n.charAt(0).toUpperCase()+n.slice(1)}).join(' ');
const nkey=s=>String(s||'').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim();
function genOf(cpu){const s=String(cpu||'');let m=s.match(/(\d{1,2})th Gen/i);if(m)return+m[1];m=s.match(/i[3579]-(\d{4,5})/i);if(m)return m[1].length===5?+m[1].slice(0,2):+m[1][0];
  m=s.match(/Ryzen\s*\d\s*(?:PRO\s*)?(\d)\d{3}/i);if(m)return({2:8,3:9,4:10,5:11,7:12})[m[1]]||9;if(/\bA\d{1,2}\b|A\d-|PRO A\d/i.test(s))return 6;return 8}
const tipoAS=d=>{const s=String(d||'CPU').toUpperCase();return /LAP/.test(s)?'Laptop':/MON/.test(s)?'Monitor':'Escritorio'};
/* rows: objetos con encabezados AppSheet originales (o normalizados con normK) */
function mapAS(rows,name){
  const g=(r,k)=>{if(k in r)return r[k];const n=normK(k);return r[n]??''};
  const dir={};DATA.clinics.forEach(c=>dir[nkey(c.n)]=c);
  const usr={};rows.forEach(r=>{const c=nkey(g(r,'CENTRO DE TRABAJO')),u=String(g(r,'USUARIO')).trim();if(u){(usr[c]??={})[u]=(usr[c][u]||0)+1}});
  const topU=c=>{const o=usr[c];return o?Object.entries(o).sort((a,b)=>b[1]-a[1])[0][0]:''};
  const inv=[],prev=[];let bad=0;const seen=new Set();
  const mdy=isMDY(rows.flatMap(r=>[g(r,'INSTALACION'),g(r,'FIN DE GARANTIA'),g(r,'MODIFICADO EL:')]));
  rows.forEach(r=>{const raw={};AS_COLS().forEach(c=>raw[c]=String(g(r,c)??''));
    const st=nkey(raw['ESTATUS']),serie=raw['# DE SERIE'].trim(),clin=raw['CENTRO DE TRABAJO'].replace(/\s+/g,' ').trim();
    let fa=normDate(g(r,'INSTALACION'),mdy);if(!fa||fa<'2000'){const gw=normDate(g(r,'FIN DE GARANTIA'),mdy);fa=gw&&gw>'2003'?addY(gw,-3):null}
    if(!serie||!clin||!fa){bad++;return}
    if(stInv(st)==='hist'||seen.has(serie)){prev.push(raw);return}seen.add(serie);
    const c=dir[nkey(clin)],t=tipoAS(raw['DISPOSITIVO']),cpu=raw['PROCESADOR'];
    const ing=String(raw['USUARIO']).trim()||topU(nkey(clin))||'Ingeniero de Sistemas';
    inv.push({ID_ACTIVO:serie,NUM_SERIE:serie,CLINICA:clin,MUNICIPIO:c?.m||clin.split(' ')[0],ESTADO:c?.e||'',ZONA:c?.z||raw['ZONA'],DIVISION:raw['ZONA']||c?.dv||'',
      SERVICIO:niceArea(raw['AREA']),UBICACION:'Estación '+(raw['UBICACIÓN']||'1'),TIPO_EQUIPO:t,MARCA:raw['MARCA'],MODELO:raw['MODELO'],PROCESADOR:cpu,GENERACION:genOf(cpu),
      RAM_GB:parseInt(raw['RAM(GB)'])||8,ALMACENAMIENTO:raw['DISCO DURO (HDD, SSD)']||'',MONITOR:t==='Escritorio'?'Monitor de la estación':'',SO:raw['SistemaOperativo']||'',
      FECHA_ADQUISICION:fa,COSTO_ADQUISICION:0,VIDA_UTIL_ANIOS:VIDA[t]||5,INGENIERO:ing,CORREO_INGENIERO:'',
      AS_ESTATUS:st,_p0:st==='PLAN DE RENOVACION / ENVIADO A CSI'?'CONFIRMADO':null,_d0:normDate(String(raw['MODIFICADO EL:']).slice(0,10),mdy),as:raw})});
  return{inv,prev,bad,mdy,name:name||'Inventario',total:rows.length}}
let BASE0=null;const base0=()=>BASE0||(BASE0=mapAS(asObjs(DATA.appsheet),'Demo (inventario de ejemplo)'));
function applyAS(items){items.forEach(e=>{if(e._p0==='CONFIRMADO'&&!e.p){e.p='CONFIRMADO';const d=e._d0&&e._d0<=S.today&&diff(e._d0,S.today)<=30?e._d0:S.today;
  e.hist.push({d,t:'Reemplazo confirmado: inventario en "Plan de renovación / enviado a CSI"'+(e.as?.['# DE SERIE NUEVO EQUIPO']?' · equipo nuevo '+e.as['# DE SERIE NUEVO EQUIPO']:''),a:'SIS',k:''})}})}
/* estatus que CICLO devuelve a AppSheet según la etapa del proceso */
function asStatus(e){const p=e.p;if(!p)return e.AS_ESTATUS||'ACTIVO';if(p==='REUSADO')return'ACTIVO';if(SOLD.includes(p))return'VENDIDO';if(p==='DESTRUIDO')return'DESTRUIDO';if(DON.includes(p)&&p!=='DONACION')return'DONADO';
  if(p==='CONFIRMADO')return'PLAN DE RENOVACION / ENVIADO A CSI';return'RESGUARDO'}
function asExportRows(){const now=new Date(),z=n=>String(n).padStart(2,'0'),[y,m,d]=S.today.split('-');const ts=`${d}/${m}/${y} ${z(now.getHours())}:${z(now.getMinutes())}:${z(now.getSeconds())}`;
  return[...S.items.filter(e=>e.as).map(e=>{const o={...e.as};const ns=asStatus(e);if(ns!==o['ESTATUS']){o['ESTATUS']=ns;o['MODIFICADO EL:']=ts}o['ESTATUS ACTIVO 360']=ST[stOf(e)][0];o['PRECIO AUTORIZADO']=e.price?.aut??'';o['FOLIO VENTA']=e.sale?.folio||'';return o}),
    ...S.prev.map(o=>({...o,'ESTATUS ACTIVO 360':'Histórico (antes de CICLO)','PRECIO AUTORIZADO':'','FOLIO VENTA':''}))]}
/* Apps Script: lectura directa de la hoja AppSheet */
const GAS=typeof google!=='undefined'&&google.script&&google.script.run;


/* ---------- Saludo ---------- */
function userName(){let n='';try{n=localStorage.getItem('activo360-nombre')||''}catch(e){}return n||window.A360_USER||''}
function greet(){const d=new Date(),h=d.getHours();const s=h<12?'Buenos días':h<19?'Buenas tardes':'Buenas noches';const n=userName();
  const f=DIAS[d.getDay()].replace(/^./,c=>c.toUpperCase())+', '+d.getDate()+' de '+MESL[d.getMonth()];return{s,n,f,line:n?`${s}, <b>${esc(n)}</b>`:s}}
function paintGreet(){const g=greet(),a=alerts();$('#greet').innerHTML=`<div class="gh">${g.line}</div><div class="gs">${g.f} · CICLO</div>`;
  const nb=a.filter(x=>x.l!=='info').length;$('#bell').innerHTML=`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>${nb?`<span>${nb}</span>`:''}`;$('#bell').setAttribute('aria-label',`Alertas: ${nb}`)}
function welcome(){if(/(^|&|\?)(abrir|como|confirmar|compras|vista|perfil)=/.test(String(window.A360_PARAMS||'')+location.search))return;try{if(sessionStorage.getItem('a360-hola'))return;sessionStorage.setItem('a360-hola','1')}catch(e){}
  const g=greet(),a=alerts(),bad=a.filter(x=>x.l==='bad').length,warn=a.filter(x=>x.l==='warn').length;
  const el=document.createElement('div');el.className='hola';el.innerHTML=`<div class="holac" role="dialog" aria-label="Bienvenida"><img src="${$('.navlogo').src}" alt=""><h2>${g.line}</h2><p>${g.f}</p>
   <div class="holak"><span class="pill p-bad">${bad} urgentes</span><span class="pill p-warn">${warn} por atender</span></div>
   <div class="row" style="justify-content:center;margin-top:14px"><button class="btn p" data-hola="alertas">Ver alertas</button><button class="btn" data-hola="">Entrar</button></div>
   ${userName()?'':'<p class="note" style="margin-top:12px"><a href="#" data-nombre>¿Cómo te llamas?</a> para saludarte por tu nombre.</p>'}</div>`;
  document.body.appendChild(el);const close=v=>{el.classList.add('out');setTimeout(()=>el.remove(),350);if(v)go(v)};
  el.onclick=ev=>{const b=ev.target.closest('[data-hola]');if(b)close(b.dataset.hola);else if(ev.target.closest('[data-nombre]')){ev.preventDefault();askName()}else if(ev.target===el)close()};
  setTimeout(()=>el.isConnected&&!el.matches(':hover')&&close(),6000)}
function askName(){const n=prompt('¿Cómo quieres que te salude?',userName());if(n!=null){try{localStorage.setItem('activo360-nombre',n.trim())}catch(e){}paintGreet();$('.hola')?.remove()}}

/* ---------- Alertas ---------- */
function alerts(){if(!S)return[];const o=[],K=C(),add=(l,cat,t,d,act)=>o.push({l,cat,t,d,act});
  const byC=(f)=>{const g={};S.items.filter(f).forEach(e=>(g[e.CLINICA]??=[]).push(e));return Object.entries(g).sort((a,b)=>b[1].length-a[1].length)};
  byC(e=>!e.p&&baseSt(e)==='VENCIDO').forEach(([c,l])=>add('warn','Vida útil',`${c}: ${l.length} ${l.length>1?'equipos cumplieron':'equipo cumplió'} 5 años sin iniciar proceso`,`Instalados ${[...new Set(l.map(e=>e.as?.['INSTALACION']||fd(e.FECHA_ADQUISICION)))].slice(0,3).join(', ')}${l.length>3?'…':''} · ${l[0].INGENIERO}`,{eng:c}));
  S.items.map(e=>[e,sisTask(e)]).filter(([e,t])=>t&&!t.ok).forEach(([e,t])=>add('bad','Sistemas',`Diagnóstico atrasado · ${e.ID_ACTIVO}`,`${e.CLINICA} · ${t.days} días hábiles (meta ${K.sla.SIS}) · ${e.INGENIERO}`,{eq:e._i}));
  S.reqs.filter(r=>r.state==='Pendiente'&&!slaOk(r)).forEach(r=>{const e=S.items[r.eq];if(!e)return;add('bad',AREAS[RT[r.type].a]||'Solicitud',`${RT[r.type].n} fuera de tiempo${r.esc?' · escalada':''}`,`${r.id} · ${e.ID_ACTIVO} · ${e.CLINICA} · ${reqDays(r)} días hábiles (meta ${slaOf(r)})`,{eq:e._i})});
  S.items.filter(e=>e.p==='PAGO'&&e.pay?.dl&&diff(S.today,e.pay.dl)<=1).forEach(e=>add('warn','Ingresos',`Depósito vence ${e.pay.dl===S.today?'hoy':fd(e.pay.dl)} · ${e.sale?.folio}`,`${e.buyer} · ${money(e.pay.amount)} · si no paga, el equipo regresa al Bazar`,{eq:e._i}));
  S.items.filter(sinVentaYa).forEach(e=>add('warn','Bazar',`${diff(e.pub,S.today)} días en Bazar sin venta · ${e.ID_ACTIVO}`,`${e.CLINICA} · ${money(curPrice(e).v)} · Activo Fijo debe decidir`,{eq:e._i}));
  byC(e=>!e.p&&baseSt(e)==='ALERTA').forEach(([c,l])=>add('warn','Vida útil',`${c}: ${l.length} equipo${l.length>1?'s':''} cumple${l.length>1?'n':''} 5 años en ≤1 mes`,`Primero: ${fd(l.map(due).sort()[0])} · programar reemplazo con ${l[0].INGENIERO}`,{eng:c}));
  S.items.filter(e=>e.p==='DONADO_FACT'&&e.don?.d&&diff(e.don.d,S.today)>K.plazo.donFact).forEach(e=>add('warn','Activo Fijo',`Falta factura de donataria · ${e.ID_ACTIVO}`,`${e.don.org} · entregado ${fd(e.don.d)}`,{eq:e._i}));
  const pl=S.items.filter(e=>e.p==='CONFIRMADO'&&e.AS_ESTATUS==='PLAN DE RENOVACION / ENVIADO A CSI').length;if(pl)add('info','Inventario',`${pl} equipos en plan de renovación`,'Vienen del inventario y esperan diagnóstico del ingeniero',{v:'ingeniero'});
  (S.feedLog||[]).slice(0,3).forEach(f=>add('info','Inventario',f.t,f.d,{v:'inventario'}));
  if(presenta()){const de=demoEq(),dc=S.demoClin||de?.CLINICA;for(let i=o.length-1;i>=0;i--){const a=o[i].act||{};if(!((de&&a.eq===de._i)||(dc&&a.eng===dc)))o.splice(i,1)}}
  if(AREA())return o.filter(a=>a.cat===ROLE_CAT[AREA()]);
  const g=engCur();return g?o.filter(a=>a.act&&(a.act.eq!=null?mine(S.items[a.act.eq]):a.act.eng?g.clinicas.includes(a.act.eng):false)):o}
const sinPrecio=s=>curRole()==='ing'?String(s).replace(/\$\s?[\d,.]+(\s?(mil|M))?/g,'$ •••'):s;
const LV={bad:['p-bad','Urgente'],warn:['p-warn','Por atender'],info:['p-info','Aviso']};
function alertRow(a,i){return `<div class="alr ${a.l}"><span class="pill ${LV[a.l][0]}">${LV[a.l][1]}</span><div class="alt"><b>${esc(sinPrecio(a.t))}</b><div class="note">${esc(a.cat)} · ${esc(sinPrecio(a.d))}</div></div><button class="btn sm" data-alr="${i}">Ver</button></div>`}
function bindAlerts(list){$$('[data-alr]').forEach(b=>b.onclick=()=>{const a=list[+b.dataset.alr].act;if(a.eq!=null)openEq(a.eq);else if(a.eng){S.engClinic=a.eng;go('ingeniero')}else go(a.v)})}
/* ---------- Archivo de AppSheet en Drive (Apps Script) ---------- */
const PROC_K=['p','dx','price','pub','buyer','pay','fac','destD','hist'];
function mergeFeed(src){const byId={};S.items.forEach(e=>byId[e.ID_ACTIVO]=e);const fresh=freshItems(src.inv);let nNew=0,nCh=0;
  fresh.forEach(n=>{const o=byId[n.ID_ACTIVO];if(!o){nNew++;return}if(o.AS_ESTATUS!==n.AS_ESTATUS)nCh++;
    for(const k in o){if(PROC_K.includes(k)||!(k in n))n[k]=o[k]}n._old=o._i;delete byId[n.ID_ACTIVO]});
  const left=Object.values(byId),kept=left.filter(o=>o.p||!o.as);kept.forEach(o=>o._old=o._i);
  const out=[...fresh,...kept],map={};out.forEach((e,i)=>{if(e._old!=null)map[e._old]=i;e._i=i;delete e._old});
  S.reqs=S.reqs.filter(r=>map[r.eq]!=null);S.reqs.forEach(r=>r.eq=map[r.eq]);S.mails.forEach(m=>{if(m.eq!=null)m.eq=map[m.eq]??null});
  S.items=out;S.prev=src.prev;S.src=src.name;S.dxId=null;S.buyId=null;applyAS(S.items);
  return{nNew,nCh,nOut:left.length-kept.length}}
function feedLoad(src,stamp,silent){
  if(!src.inv.length){toast('La hoja de inventario no tiene equipos vigentes');return}
  const first=!S.feedStamp||/^Demo/.test(S.src||'');let msg;
  if(first){const ti={col:S.col,ast:S.ast,cartas:S.cartas,movs:S.movs,cfg:S.cfg},sh=SYNC.ready?exportShared():null;UI_K.forEach(k=>ti[k]=S[k]);init(false,src);Object.assign(S,ti);if(sh)importShared(sh);msg=`${src.inv.length} equipos vigentes · ${src.prev.length} históricos`;if(window.A360_SIM&&simulate())msg+=' · con ventas de ejemplo'}
  else{const r=mergeFeed(src);msg=`+${r.nNew} nuevos · ${r.nCh} cambiaron estatus · ${r.nOut} salieron de vigentes`}
  S.feedStamp=stamp;estadoInit();(S.feedLog??=[]).unshift({t:'Inventario actualizado · '+fd(S.today),d:msg});S.feedLog.length=Math.min(S.feedLog.length,10);
  log('GET','Hoja · '+src.name,'g',{filas:src.total,vigentes:src.inv.length,historicos:src.prev.length},'CICLO lee la hoja de inventario.');
  save();render();toast('Inventario actualizado · '+msg)}
function syncFeed(force){if(!GAS){toast('Disponible al publicar en Apps Script');return}
  const fail=err=>toast('No se pudo leer la hoja de inventario: '+(err&&err.message||err));
  google.script.run.withSuccessHandler(info=>{if(!info||!info.ok){force&&toast(info?.msg||'Configura FILE_ID en Code.gs');return}
    if(!force&&info.updated===S.feedStamp){estadoInit();return}force&&toast('Leyendo '+info.name+'…');
    google.script.run.withSuccessHandler(res=>{try{let rows=res.rows;
        if(!rows){const bin=atob(res.b64);let wb;if(/csv|text/i.test(res.mime)||/\.csv$/i.test(res.name)){const u=Uint8Array.from(bin,c=>c.charCodeAt(0));wb=XLSX.read(new TextDecoder('utf-8').decode(u).replace(/^\uFEFF/,''),{type:'string',raw:true})}
          else wb=XLSX.read(bin,{type:'binary',cellDates:true});rows=XLSX.utils.sheet_to_json(wb.Sheets[res.sheet&&wb.Sheets[res.sheet]?res.sheet:wb.SheetNames[0]],{defval:'',raw:false,dateNF:'dd/mm/yyyy'})}
        feedLoad(('ID_ACTIVO' in (rows[0]||{})?mapLegacy:mapAS)(rows,'Hoja · '+res.name),info.updated)}catch(e){fail(e)}}).withFailureHandler(fail).getFeedData()}).withFailureHandler(fail).getFeedInfo()}
function syncSheet(){syncFeed(true)}

/* ---------- Estado ---------- */
let S;
/* Vida útil: 5 años desde el lanzamiento del procesador (computadoras). Sin procesador reconocible, desde la instalación. */
const LYC={};
function launchYear(cpu){const s=String(cpu||'');if(s in LYC)return LYC[s];let y=null,m=s.match(/Core\s*Ultra\s*\d\s*(\d)\d{2}/i);
  if(m)y=+m[1]>=2?2024:2023;
  else if((m=s.match(/(\d{1,2})th Gen/i)||s.match(/i[3579]-(\d{4,5})/i))){const d=m[1],g=d.length<=2?+d:d.length===5||d[0]==='1'?+d.slice(0,2):+d[0];
    y=({2:2011,3:2012,4:2013,5:2015,6:2015,7:2017,8:2017,9:2018,10:2020,11:2021,12:2022,13:2023,14:2023})[g]||null}
  else if((m=s.match(/Ryzen\s*\d\s*(?:PRO\s*)?(\d)\d{2,3}/i)))y=({1:2017,2:2018,3:2019,4:2020,5:2021,6:2022,7:2023,8:2024})[m[1]]||null;
  else if(/\bA\d{1,2}\b|A\d-|PRO A\d/i.test(s))y=2016;
  return LYC[s]=y}
const lanzamiento=e=>['Escritorio','Laptop'].includes(e.TIPO_EQUIPO||'Escritorio')?launchYear(e.PROCESADOR):null;
const due=e=>{const ly=lanzamiento(e);return ly?`${ly+5}-01-01`:addY(e.FECHA_ADQUISICION,+e.VIDA_UTIL_ANIOS||VIDA[e.TIPO_EQUIPO]||5)};
const pausa=e=>stInv(e.AS_ESTATUS)==='pausa',almacen=e=>stInv(e.AS_ESTATUS)==='almacen';
/* Alerta preventiva: un mes antes de que el equipo cumpla 5 años. */
const ALERTA_DIAS=30;
function baseSt(e){if(pausa(e))return'VIGENTE';const d=diff(S.today,due(e));return d<=0?'VENCIDO':d<=ALERTA_DIAS?'ALERTA':'VIGENTE'}
const soon=e=>!pausa(e)&&diff(S.today,due(e))<=ALERTA_DIAS;
/* Con plan anual guardado, la alerta preventiva llega por fase (30 días antes de que empiece la fase de su clínica). */
const faseDe=e=>S.plan?.F?.find(f=>f.clinicas.includes(e.CLINICA))||null;
const prevAlert=e=>{if(e.p||pausa(e))return false;if(baseSt(e)==='VENCIDO')return true;const f=faseDe(e);return f&&due(e).slice(0,4)<=String(S.plan.y)?diff(S.today,f.ini)<=30:soon(e)};
const stOf=e=>e.p||baseSt(e);
const tipo=e=>e.TIPO_EQUIPO||'Escritorio';
function freshItems(inv){STATIC=new Set([...Object.keys(inv[0]||{}),'_i','TIPO_EQUIPO']);return inv.map((x,i)=>({...x,TIPO_EQUIPO:/escrit/i.test(x.TIPO_EQUIPO||'Escritorio')?'Escritorio':x.TIPO_EQUIPO,_i:i,p:null,dx:null,price:null,pub:null,buyer:null,pay:null,fac:null,destD:null,hist:[]}))}
function init(sample=true,src){src=src||base0();const lv=TRZ.live;TRZ.live=false;try{init0(sample,src)}finally{TRZ.live=lv}}
function init0(sample,src){
  S={cfg:defaultCfg(),meClinic:null,today:sample?T0:new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10),items:freshItems(src.inv),prev:src.prev||[],src:src.name||'Inventario',invAs:'',mod:'venta',reqs:[],notifs:[],log:[],mails:[],mailTab:'',fisDraft:null,seq:1000,view:'pend',hmTab:'ALL',city:null,engClinic:null,dxId:null,dxDraft:null,buyId:null,invQ:'',invClin:'',invSt:'',invPage:0,segArea:'',sample,
     col:[],ast:[],cartas:{},movs:[],emp:'102458',tiQ:'',tiTipo:'',tiEst:'',tiPage:0,mov:null,clinQ:'',cuentas:[],role:'com'};
  applyAS(S.items);
  genTI();
  if(sample){MUTE++;try{seed()}finally{MUTE--}S.simDone=true}
}
function H(e,txt,area,kind){e.hist.push({d:S.today,t:txt,a:area,k:kind||''});
  if(TRZ.live&&GAS){TRZ.q.push(trzRow(e,dmy(S.today),ST[e.p]?.[0]||'',AREAS[area]||area||'',kind==='mail'?'Correo':'',txt,'Demo en vivo'));clearTimeout(TRZ.h);TRZ.h=setTimeout(trzFlush,1500)}}
/* Traza en Google Sheets (pestaña "Traza", ver Code.gs). Solo con Apps Script; las filas viajan como texto. */
const TRZ={live:false,q:[],h:0,url:'',view:null};
const dmy=s=>s?s.split('-').reverse().join('/'):'';
const trzRow=(e,fecha,etapa,resp,donde,evento,origen,folio)=>[fecha,folio||e.sale?.folio||'',e.ID_ACTIVO,eqName(e),e.CLINICA,etapa,resp,donde,evento,origen];
function trzSend(rows,ok,fail){google.script.run.withSuccessHandler(r=>{if(r&&r.url)TRZ.url=r.url;ok&&ok(r)}).withFailureHandler(err=>fail&&fail(err&&err.message||String(err))).appendTraza(rows)}
/* Perfiles: el administrador ve todo; el ingeniero solo las clínicas que le asignan en "Ingenieros y clínicas". */
const tCase=s=>String(s||'').toLowerCase().replace(/(^|\s)\S/g,m=>m.toUpperCase());
const engMail=n=>{const p=String(n).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/^(ing|dr|dra|lic|mtro|mtra)\.?\s+/,'').split(/\s+/).filter(Boolean).map(w=>w.replace(/[^a-z]/g,''));
  return(p.length>=4?p[2]+'.'+p[0]:p.length>=2?p[0]+'.'+p[p.length-1]:p[0]||'ingeniero')+'@demo.ciclo'};
/* Clínicas por ingeniero: el ingeniero puede cambiar, las clínicas no. Por defecto, pocos escenarios:
   1 clínica con más pendientes, 1 clínica con ventas en curso, 2 clínicas de la misma ciudad y una zona de 3-4 clínicas. */
const engsAuto=()=>!S.engs||S.engs.every(g=>/^ACC-\d+$/.test(g.id)&&(!g.correo||/@demo\./i.test(g.correo)));
function engList(){if(!S.engs||(S.engsV!==3&&engsAuto())){const st={};S.items.forEach(e=>{const o=st[e.CLINICA]??={n:0,mun:String(e.MUNICIPIO||'').trim(),zona:e.DIVISION||e.ZONA||'',sub:e.ZONA||'',ing:{}};o.n++;o.ing[e.INGENIERO]=(o.ing[e.INGENIERO]||0)+1});
    /* Cada región (división) se reparte entre ingenieros de 4 a 6 clínicas, agrupando por ciudad. Así quedan cubiertas todas las clínicas. */
    const Z={};Object.keys(st).forEach(c=>(Z[st[c].zona]??=[]).push(c));const out=[],usedN=new Set();
    Object.keys(Z).sort().forEach(z=>{const cl=Z[z].sort((a,b)=>st[a].sub.localeCompare(st[b].sub)||st[a].mun.localeCompare(st[b].mun)||a.localeCompare(b));const k=Math.max(1,Math.round(cl.length/5)),sz=Math.ceil(cl.length/k);
      for(let i=0;i<cl.length;i+=sz){const g=cl.slice(i,i+sz),ing={};g.forEach(c=>Object.entries(st[c].ing).forEach(([n,v])=>ing[n]=(ing[n]||0)+v));
        const n=Object.entries(ing).sort((a,b)=>b[1]-a[1]).map(x=>x[0]).find(x=>x&&!usedN.has(x))||[...new Set(S.items.map(e=>e.INGENIERO))].find(x=>x&&!usedN.has(x))||'';if(n)usedN.add(n);out.push({id:'ACC-'+(out.length+1),nombre:n,correo:n?engMail(n):'',clinicas:g.sort()})}});
    S.engs=out;S.engsV=3}return S.engs}
const engLabel=g=>{const cl=g.clinicas||[];if(cl.length===1)return tCase(cl[0]);if(cl.length===2)return tCase(cl[0])+' y '+tCase(cl[1]);
  const z=S.items.find(e=>e.CLINICA===cl[0]);return `${tCase(z?.DIVISION||z?.ZONA||'Zona')} · ${cl.length} clínicas`};
const engCur=()=>S&&S.role==='ing'?engList().find(g=>g.id===S.asEng)||null:null;
const ING=()=>!!engCur();
const ROLES={admin:'Administrador',af:'Activo Fijo',ingr:'Ingresos',fac:'Facturación',fis:'Fiscal (Jurídico)',dir:'Dirección',com:'Comprador (colaborador)'};
const AREA=()=>S&&S.role&&S.role!=='admin'&&S.role!=='ing'&&ROLES[S.role]?S.role:null;
const mine=e=>{const g=engCur();return!g||g.clinicas.includes(e.CLINICA)};
const ROLE_V={ing:['pend','misequipos','ingeniero','alertas'],af:['pend','inventario','salidas','panel','reuso','donacion','destruccion','seguimiento','clinicas','alertas','reportes'],
  ingr:['pend','seguimiento','alertas'],fac:['pend','facturacion','seguimiento','alertas'],fis:['pend','fiscal','donacion','alertas'],dir:['panel','reportes','plan','viaje'],com:['bazar','compras','cuenta']};
const ROLE_CAT={fac:'Facturación',fis:'Fiscal (Jurídico)',af:'Activo Fijo',ingr:'Ingresos',dir:'—',com:'—'};
function setRole(r,id){S.role=r;S.asEng=r==='ing'?id:null;S.engClinic=null;S.dxId=null;closeDrawer();go(ROLE_V[r]?ROLE_V[r][0]:'pend')}
function paintViewAs(){const el=$('#viewas');if(!el)return;const oculto=C().demo===false&&curRole()==='com';el.hidden=oculto;$('.viewas-l')&&($('.viewas-l').hidden=oculto);const L=engList(),v=ING()?S.asEng:AREA()?'area:'+AREA():'admin';
  el.innerHTML=`<option value="admin">Administrador</option><optgroup label="Sistemas · ingeniero de clínica">${L.map(g=>`<option value="${g.id}">${esc(engLabel(g))}</option>`).join('')}</optgroup>
   <optgroup label="Áreas">${['af','ingr','fac','fis','dir','com'].map(k=>`<option value="area:${k}">${ROLES[k]}</option>`).join('')}</optgroup>`;el.value=v;
  el.onchange=()=>el.value==='admin'?setRole('admin'):el.value.startsWith('area:')?setRole(el.value.slice(5)):setRole('ing',el.value)}
function trzFlush(){if(!GAS||!TRZ.q.length)return;const rows=TRZ.q.splice(0);trzSend(rows,null,m=>{TRZ.q.unshift(...rows);toast('No se pudo escribir la traza: '+m)})}
function log(){}
function notify(to,txt,kind){S.notifs.unshift({d:S.today,to,txt,kind:kind||'info'})}
function newReq(type,e,extra){const r={id:'SOL-'+(++S.seq),type,eq:e._i,created:S.today,last:S.today,state:'Pendiente',rem:0,esc:false,res:null,amount:extra?.amount??null,dl:extra?.dl||null};S.reqs.unshift(r);mailReq(r,e,false);return r}
const engOf=e=>engList().find(g=>g.clinicas.includes(e.CLINICA))||null;
const realMail=x=>!!x&&/@/.test(x)&&!/@demo\./i.test(x);
const areaMail=(a,e)=>{const c=C().correos||{};if(a==='SIS'){const g=engOf(e)?.correo;return (c.sisTodo&&c.SIS)||(realMail(g)?g:'')||c.SIS||g||''}return c[a]||''};
const QUICK={PRECIO:'Autorizar precio sugerido',VB:'Aprobar'};
function reqInfo(r,e){const L=[`Equipo: ${eqName(e)} · activo ${e.ID_ACTIVO} · ${tCase(e.CLINICA)}`];if(e.sale)L.push(`Venta ${e.sale.folio} · comprador ${e.buyer} · factura a público en general`);
  if(r.amount!=null)L.push(`Monto: ${money(r.amount)}, IVA incluido`);if(r.type==='DEPOSITO')L.push(`Comprobante: ${e.pay?.file||'adjunto'}`);
  if(r.type==='VB')L.push(e.sal?.tipo==='REUSO'?`Sistemas propone reutilizarlo en ${e.sal.area}.`:'Sistemas propone destruirlo: no enciende.');if(r.type==='DONFACT'||r.type==='REVFIS')L.push(`Donataria: ${e.don?.org||''}`);return L}
function mailReq(r,e,rec){const t=RT[r.type],who=t.a==='SIS'?tCase(engOf(e)?.nombre||e.INGENIERO):AREAS[t.a];
  mailTo(areaMail(t.a,e)||AREAS[t.a],`[CICLO] ${rec?'Recordatorio: ':''}${t.n} · ${e.sale?.folio||e.ID_ACTIVO}`,[`${who}: tienes que ${t.d}.`,...reqInfo(r,e)],
    [{t:'Abrir en CICLO',a:`abrir=${r.id}`}],e,t.a,reqCard(r,e,rec,who))}
/* Correo tipo "solicitud" (como los avisos de vacaciones): los datos en renglones y, cuando se puede, Aprobar/Rechazar ahí mismo. */
function reqCard(r,e,rec,who){const t=RT[r.type],A=`abrir=${r.id}`,reu=e.sal?.tipo==='REUSO';
  const d=[['Solicitud',t.n],['Equipo',eqName(e)],['Activo',e.ID_ACTIVO],['Clínica',tCase(e.CLINICA)]];
  if(r.type==='PRECIO'&&e.price?.aut!=null)d.push(['Precio sugerido',money(e.price.aut)]);else if(r.amount!=null)d.push(['Monto, IVA incluido',money(r.amount)]);
  if(e.sale)d.push(['Venta',e.sale.folio],['Comprador',nom(e.buyer)]);
  if(r.type==='DEPOSITO'){d.push(['Concepto esperado',e.sale?.folio||''],['Cuenta destino (CLABE)',C().banco.clabe]);if(e.pay?.date)d.push(['Fecha del comprobante',fd(e.pay.date)]);if(e.pay?.file)d.push(['Váucher (adjunto)',e.pay.file])}
  if(r.type==='FACTURA'){const x=solFactura(e);d.splice(0,d.length,['Solicitud','Solicitud de factura'],['Empresa que factura',x.empresa],['Forma de pago',x.forma],['Método de pago',x.metodo],['Uso del CFDI',x.uso],['Razón social',x.razon],['Régimen fiscal',x.regimen],['RFC',x.rfc],['Código postal',x.cp],['Clínica',x.clinica],['Descripción',x.desc],['Clave SAT',String(x.sat)],['# Activo fijo',x.activo],['Precio unitario',money2(x.pu)],['IVA 16 %',money2(x.iva)],['Total',money2(x.total)],['Observaciones',x.obs],['Venta',e.sale?.folio||''])}
  if(r.type==='SALIDA'){if(e.fac)d.push(['Factura (adjunta)',e.fac]);if(e.pay?.cuenta)d.push(['Depósito recibido en',e.pay.cuenta])}
  if(r.type==='VB')d.push(['Propuesta de Sistemas',reu?`Reutilizarlo en ${e.sal.area}`:'Destruirlo: no enciende']);
  if((r.type==='DONFACT'||r.type==='REVFIS')&&e.don?.org)d.push(['Donataria',e.don.org]);
  d.push(['Solicitado el',fd(r.created)]);if(r.dl)d.push(['Fecha límite',fd(r.dl)]);
  const acc={PRECIO:[{t:'Rechazar o cambiar',a:A,k:'no'},{t:`Autorizar ${money(e.price?.aut)}`,a:A+'&r=ap'}],
    VB:[{t:'Tengo una duda',a:A,k:'no'},{t:reu?'Aprobar reutilización':'Aprobar destrucción',a:A+'&r=ap'}],
    DEPOSITO:[{t:'No lo encuentro',a:A+'&r=no',k:'no'},{t:'Sí, lo recibí',a:A+'&r=ap'}],
    SALIDA:[{t:'Revisar en CICLO',a:A,k:'no'},{t:'Autorizar salida',a:A+'&r=ap'}],
    REVFIS:[{t:'Tengo observaciones',a:A,k:'no'},{t:'Sin observaciones',a:A+'&r=ap'}]}[r.type];
  const adj=r.type==='DEPOSITO'?[e.pay?.fileId]:r.type==='SALIDA'?[e.facId,e.pay?.fileId]:r.type==='FACTURA'?[e.solFacId]:[];
  const nota={FACTURA:'El formato de solicitud de factura viene adjunto en Excel. Cuando emitas el CFDI, adjúntalo en CICLO: se envía a Activo Fijo para que autorice la salida.',AGENDA:'Activo Fijo ya autorizó la salida. Elige la fecha y hora de entrega con el comprador.',DECISION:'Para esta necesitas elegir qué sigue con el equipo.',DONFACT:'Para esta necesitas adjuntar los documentos.',REVFIS:'Para esta necesitas revisar la factura de la donataria.'}[r.type];
  return {titulo:rec?'Recordatorio de solicitud':'Nueva solicitud',hola:`Hola, ${who}. ${rec?'Esta solicitud sigue pendiente de tu respuesta':'Tienes una solicitud nueva'}: ${t.d}.`,
    datos:d,estado:'Pendiente',caja:acc?'Responde la solicitud':'Atiende la solicitud',nota:acc?(r.type==='DEPOSITO'?'El váucher viene adjunto. Si lo recibiste, solo eliges la cuenta y listo.':r.type==='SALIDA'?'La factura viene adjunta a este correo.':''):nota,acciones:acc||[{t:r.type==='AGENDA'?'Agendar entrega':r.type==='FACTURA'?'Adjuntar el CFDI':'Atender en CICLO',a:A}],ver:acc?A:'',adjuntos:adj.filter(x=>x&&!/^loc/.test(x)),adjN:adj.filter(Boolean)}}
function curReq(e){return S.reqs.find(r=>r.eq===e._i&&r.state==='Pendiente')}
function closeReq(r,state){if(!r)return;r=S.reqs.find(x=>x.id===r.id)||r;r.state=state||'Aprobada';r.res=fd(S.today);r.resD=S.today}
/* Correos: siempre quedan en la bandeja simulada; con Apps Script y un correo real, también se envían. */
let MUTE=0;
function mailTo(to,subj,lines,btns,e,area,card){if(!to)return;const m={d:S.today,to,subj,lines:lines||[],btns:btns||[],eq:e?e._i:null,area:area||''};if(card)m.card=card;S.mails.unshift(m);if(S.mails.length>150)S.mails.length=150;
  if(GAS&&!MUTE&&C().enviar!==false&&okMail(to)&&!/@demo\./i.test(to)){m.st='Por enviar';MAILQ.push(m);push()}
  else m.st=/@demo\./i.test(to)?'Simulado (correo de ejemplo)':/@/.test(to)?'Simulado':'Simulado (sin correo registrado)'}
/* Los correos reales salen después de guardar el estado en la hoja (el servidor solo envía a correos registrados). */
const MAILQ=[];
function mailFlush(){MAILQ.splice(0).forEach(m=>google.script.run.withSuccessHandler(r=>{m.st=r&&r.ok?'Enviado':'No enviado: '+(r&&r.msg||'');saveLocal();push()}).withFailureHandler(err=>{m.st='No enviado: '+(err&&err.message||err);saveLocal()}).enviarCorreo(m.to,m.subj,m.lines,m.btns,m.card||null))}
const mail=(to,subj,body,e)=>mailTo(to,subj,String(body||'').split('\n'),[],e);
function addFile(e,name,id){if(!e.sale)return;e.sale.files.push({d:S.today,name,...(id?{id}:{})});log('POST','https://www.googleapis.com/upload/drive/v3/files','g',{carpeta:'CICLO / Ventas / '+e.sale.folio,archivo:name},'Guarda el documento en la carpeta de la venta en Drive.')}

/* ---------- Tabulador y diagnóstico ---------- */
const DEFDX={enciende:'si',rend:'ok',monitor:'ok',estetica:'A',puertos:'ok',perif:'si',disco:'borrado',comp:[],obs:''};
/* Tabulador de Activo Fijo (equipo de cómputo): el diagnóstico da el % de vida útil → opción A/B/C →
   precio con descuento = valor en libros × (1 − % descuento) → precio colaborador = ese precio × (1 − % desc. colaborador). */
const money2=n=>'$'+(+n||0).toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2});
const numOf=v=>{const n=+String(v??'').replace(/[^0-9.]/g,'');return isFinite(n)?n:0};
function valorLibros(e){const K=C().tab,t=tipo(e);const vl=numOf(e.VALOR_LIBROS||e.as?.['VALOR EN LIBROS']);if(vl>0)return{v:vl,src:'Valor en libros registrado'};
  const c=numOf(e.COSTO_ADQUISICION);if(c>0){const vida=+e.VIDA_UTIL_ANIOS||VIDA[t]||5,anos=Math.max(0,diff(e.FECHA_ADQUISICION,S.today)/365.25);
    return{v:Math.round(c*Math.max(K.resid/100,1-anos/vida)*100)/100,src:`Estimado: costo ${money(c)} depreciado en ${vida} años (mínimo ${K.resid}%)`}}
  return{v:K.vb[t]||K.vb.Escritorio,src:'Valor de referencia del tabulador (sin valor en libros en el inventario)'}}
function vidaPct(e,dx){const P=C().tab.pen,t=tipo(e),cpu=e.PROCESADOR||'';let v=100;const why=[];const m=(c,n,l)=>{if(c&&n){v-=n;why.push(`${l} −${n}`)}};
  m(dx.rend==='lento',P.lento,'rendimiento lento');m(dx.estetica==='B',P.estB,'estética B');m(dx.estetica==='C',P.estC,'estética C');m(dx.puertos==='falla',P.puertos,'puertos');
  m(t==='Escritorio'&&dx.monitor==='fallas',P.monF,'monitor con fallas');m(t==='Escritorio'&&dx.monitor==='no',P.noMon,'sin monitor');m(dx.perif!=='si',P.perif,t==='Laptop'?'sin cargador':'sin teclado y mouse');
  m(dx.disco==='retirado',P.noDisk,'sin disco');m(!/i5|i7|i9|Ryzen [579]/.test(cpu),P.cpu,'procesador básico');m((+e.GENERACION||8)<8,P.gen,'generación antigua');m((+e.RAM_GB||8)<=4,P.ram,'RAM de 4 GB');
  return{v:Math.max(0,Math.min(100,v)),why}}
function priceCalc(e,dx){
  const t=tipo(e),K=C(),pc=t==='Escritorio'||t==='Laptop';let b,top;
  if(pc){const T=K.tab,vp=vidaPct(e,dx),opt=vp.v>=T.opt.A.min?'A':vp.v>=T.opt.B.min?'B':'C',o=T.opt[opt],vl=valorLibros(e);
    const lista=Math.round(vl.v*(1-o.d/100)*100)/100,sug=Math.round(lista*(1-o.dc/100)*100)/100;
    return{sug,min:sug,max:sug,lista,opt,vida:vp.v,why:vp.why,vl:vl.v,vlSrc:vl.src,d:o.d,dc:o.dc,tab:true}}
  else{top=K.acc[t]||100;b=top;if(dx.perif!=='si')b*=.85}
  let f=K.est[dx.estetica]||1;if(dx.rend==='lento')f*=K.lento;if(dx.puertos==='falla')f*=K.puertos;
  const fl=pc?K.piso:20,rr=n=>Math.max(fl,Math.round(n/50)*50||fl);const sug=Math.min(top,rr(b*f));
  return{sug,min:Math.min(sug,rr(sug*.88)),max:Math.min(top,rr(sug*1.12))};
}
const tabBox=pr=>`<div class="tb-box"><div class="tb-opt"><span class="tb-l">Opción</span><b>${pr.opt}</b><span class="note">${pr.vida}% de vida útil</span></div>
  <div class="tb-st"><span class="note">Valor en libros</span><b>${money2(pr.vl)}</b></div><div class="tb-st"><span class="note">Con descuento (−${pr.d}%)</span><b>${money2(pr.lista)}</b></div>
  <div class="tb-st fin"><span class="note">Precio colaborador (−${pr.dc}%)</span><b class="pr">${money2(pr.sug)}</b></div></div>
  <div class="note">${pr.why.length?'Vida útil: 100 '+esc(pr.why.join(' · ')):'Vida útil 100%: sin fallas en el diagnóstico'} · ${esc(pr.vlSrc)}</div>`;
const destino=dx=>dx.enciende==='no'?((dx.comp&&dx.comp.length)?'RECUP':'DEST'):'VENTA';
const estValue=e=>e.price?.aut??priceCalc(e,e.dx&&e.dx.enciende==='si'?e.dx:DEFDX).sug;
const estExp=e=>e.dx?(e.dx.enciende==='si'?estValue(e):0):estValue(e)*C().aptos; // sin diagnóstico: se pondera por % de equipos aptos para venta
function curPrice(e){if(!e.price)return null;const d=diff(e.pub||S.today,S.today);
  if(e.p==='SUBASTA'){const bids=e.auc.bids||[];const best=bids.length?Math.max(...bids.map(b=>b.amount)):e.auc.min;return{v:best,l:`Subasta · cierra ${fd(e.auc.end)}`,d,auction:true,bids:bids.length}}
  return{v:e.price.aut,l:e.price.adj?'Precio ajustado por Activo Fijo':'Precio autorizado',d,auction:false}}
const slaOf=r=>r.type==='DONFACT'?C().plazo.donFact:C().sla[RT[r.type].a]??2;
const reqDays=r=>bizDiff(r.created,r.resD||S.today);
const slaOk=r=>reqDays(r)<=slaOf(r);
const slaPill=r=>r.sis?(r.ok?`<span class="pill p-ok">En tiempo · meta ${C().sla.SIS} d</span>`:`<span class="pill p-bad">Fuera de tiempo · meta ${C().sla.SIS} d</span>`):r.state==='Pendiente'?(slaOk(r)?`<span class="pill p-ok">En tiempo · meta ${slaOf(r)} d</span>`:`<span class="pill p-bad">Fuera de tiempo · meta ${slaOf(r)} d</span>`):(slaOk(r)?'<span class="pill p-ok">En tiempo</span>':'<span class="pill p-bad">Fuera de tiempo</span>');
function canBuy(e,u){const K=C();u=u||curUser();if(!u)return{ok:false,msg:'Inicia sesión para comprar'};if(!u.conf)return{ok:false,msg:'Confirma tu correo para poder comprar'};
  const n=S.items.filter(x=>x.buyerId===u.id&&x.sale&&diff(x.sale.start,S.today)<365&&(FROZEN.includes(x.p)||SOLD.includes(x.p))).length;
  if(u.prueba)return{ok:true};
  const g=engOf(e);if(g&&g.correo&&String(g.correo).toLowerCase()===String(u.email).toLowerCase())return{ok:false,msg:'No puedes comprar equipo de las clínicas que tú diagnosticas'};
  if(K.max&&n>=K.max)return{ok:false,msg:`Límite de ${K.max} equipos por persona al año`};
  if(e.p==='PUBLICADO'&&diff(e.pub||S.today,S.today)<K.prio&&nkey(u.clinica)!==nkey(e.CLINICA))return{ok:false,msg:`Prioridad para el personal de ${tCase(e.CLINICA)} hasta el ${fd(addD(e.pub,K.prio))}`};
  return{ok:true}}
const kgOf=e=>C().kg[tipo(e)]||1;
function sisTask(e){if(e.p!=='CONFIRMADO')return null;const h=[...e.hist].reverse().find(x=>/Reemplazo confirmado|Devuelto por/.test(x.t));const d0=h?.d||S.today;const days=bizDiff(d0,S.today);return{sis:1,days,ok:days<=C().sla.SIS}}
function sisDone(){const o=[];S.items.forEach(e=>{const H_=e.hist;const c=H_.find(x=>/Reemplazo confirmado|Devuelto por/.test(x.t)),d=H_.find(x=>/Diagnóstico registrado|No funciona|No enciende/.test(x.t));if(c&&d)o.push(bizDiff(c.d,d.d))});return o}

/* ---------- Inventario tecnológico por colaborador ---------- */
let _s=20261013;const rnd=()=>{_s|=0;_s=_s+0x6D2B79F5|0;let t=Math.imul(_s^_s>>>15,1|_s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const pick=a=>a[Math.floor(rnd()*a.length)];
const TI_MOD={Laptop:[['Lenovo','ThinkPad E14 Gen 4','Intel Core i5-1235U',12],['Lenovo','ThinkPad T14 Gen 3','Intel Core i7-1255U',12],['Lenovo','ThinkPad L14 Gen 2','Intel Core i5-1135G7',11]],
  Monitor:[['Lenovo','ThinkVision T24i-30 24"']],Diadema:[['Logitech','H390 USB'],['Jabra','Evolve2 30']],'Hub USB-C':[['Lenovo','USB-C Mini Dock'],['Lenovo','Hub USB-C 7 en 1']],
  'Memoria USB':[['Kingston','DataTraveler 64 GB']],'Divisor de pantalla':[['StarTech','Divisor HDMI 1x2']]};
const STAFF=['Ing. Andrés Lugo','Ing. Mónica Beltrán','Ing. Saúl Camacho'];
const TI_AREAS=['Finanzas','Activo Fijo','Sistemas','Experiencia del Paciente','Call Center','Recursos Humanos','Compras','Calidad','Mercadotecnia','Jurídico','Operaciones','Crédito y Cobranza','Facturación'];
const NOMS=['Sofía','Diego','Valeria','Alejandro','Regina','Fernando','Camila','Rodrigo','Ximena','Eduardo','Natalia','Arturo','Paulina','Manuel','Renata','Javier','Daniela','Héctor','Lorena','Gustavo','Alma','Ernesto','Patricia','Rubén'];
const APS=['Pérez','López','Ramírez','Castro','Morales','Ortiz','Delgado','Vega','Herrera','Mendoza','Ríos','Acosta','Lara','Serrano','Guerrero','Pacheco','Sandoval','Montes','Beltrán','Inzunza','Valdez','Osuna'];
let invSeq=40000;
function newAsset(t,extra){const m=pick(TI_MOD[t]);const a={inv:'TI-'+(++invSeq),tipo:t,marca:m[0],modelo:m[1],cpu:m[2]||'',gen:m[3]||0,serie:(m[0].slice(0,2)+Math.floor(rnd()*9e6+1e6)).toUpperCase(),entrega:null,alta:S.today,estado:'En almacén',emp:null,resp:pick(STAFF),hist:[],...extra};S.ast.push(a);return a}
const tiDue=a=>a.entrega?addY(a.entrega,VIDA[a.tipo]||3):null;
const tiSoon=a=>a.estado==='Asignado'&&a.entrega&&diff(S.today,tiDue(a))<=90;
const colOf=emp=>S.col.find(c=>c.emp===emp);
const assignedTo=emp=>S.ast.filter(a=>a.emp===emp&&['Asignado','Pendiente de devolución'].includes(a.estado));
const curCarta=emp=>(S.cartas[emp]||[]).slice(-1)[0];
function snap(emp){return assignedTo(emp).map(a=>({inv:a.inv,tipo:a.tipo,marca:a.marca,modelo:a.modelo,serie:a.serie,entrega:a.entrega}))}
function newCarta(emp,motivo,opts={}){const L=S.cartas[emp]||(S.cartas[emp]=[]);const prev=L[L.length-1];
  if(prev){if(prev.st==='Pendiente de firma')prev.st='Cancelada (reemplazada antes de firmar)';else if(prev.st==='Firmada')prev.st='Histórica'}
  const v={v:L.length+1,folio:`CR-${emp}-${String(L.length+1).padStart(2,'0')}`,d:S.today,motivo,items:snap(emp),st:opts.st||'Pendiente de firma',signed:opts.signed||null,rem:0,last:S.today};L.push(v);
  if(!opts.silent){log('POST','/users/'+emp+'/documents/files','pub',{file:v.folio+'.pdf',folder:'Cartas responsivas',version:v.v},'Sube la nueva versión al expediente del colaborador.');
    log('POST','/documents','pub',{employeeInternalId:emp,name:v.folio+'.pdf',signatureStatus:'PENDING',signatureCoordinates:[{page:2,x:.12,y:.8,width:.3,height:.06}],sendNotification:true},'Sube la carta responsiva a Documentos de Humand para firma electrónica.');
    notify(colOf(emp)?.name||emp,`Tienes una carta responsiva por firmar (${v.folio}): ${motivo}`,'req')}
  return v}
function addMov(emp,tipoM,a,det,motivo,resp){S.movs.unshift({d:S.today,emp,tipo:tipoM,inv:a?.inv||'',activo:a?`${a.tipo} ${a.marca} ${a.modelo}`:'',det,motivo:motivo||'',resp:resp||'Sistemas'});a&&a.hist.push({d:S.today,t:`${tipoM}: ${det}`})}
function genTI(){
  const keep=S.today;const ubis=['Campus Culiacán','Campus Culiacán','Campus Culiacán','Campus Culiacán','Corporativo CDMX',...DATA.clinics.filter((c,i)=>i%37===0).map(c=>c.n)];
  const used=new Set();
  for(let i=0;i<48;i++){
    let name;do{name=pick(NOMS)+' '+pick(APS)+' '+pick(APS)}while(used.has(name));used.add(name);
    const c=i===0?{emp:'102458',name:'Juan Pérez Osuna',area:'Finanzas',ubi:'Campus Culiacán',st:'Activo'}:{emp:String(102400+i*13),name,area:pick(TI_AREAS),ubi:pick(ubis),st:'Activo'};
    if(i===7||i===19){c.st='Baja laboral';c.bajaD=addD(T0,-(i===7?12:4))}
    S.col.push(c);
    const lapD=i===0?'2024-03-15':addD('2023-07-01',Math.floor(rnd()*1050));
    const had=i!==0&&rnd()<.3;
    if(had){S.today=addD(lapD,-1095);const old=newAsset('Laptop',{entrega:S.today,estado:'Asignado',emp:c.emp});addMov(c.emp,'Alta',old,'Entrega inicial','Nuevo ingreso',old.resp);newCarta(c.emp,'Entrega inicial',{st:'Firmada',signed:addD(S.today,1),silent:true})}
    S.today=lapD;
    const items=[['Laptop',1],['Monitor',.6],['Diadema',.7],['Hub USB-C',.45],['Memoria USB',.35],['Divisor de pantalla',.1]];
    const list=[];
    if(had){const old=S.ast.find(a=>a.emp===c.emp&&a.tipo==='Laptop');old.estado='Devuelto';old.devD=S.today;old.emp=null}
    items.forEach(([t,p])=>{if(i===0?['Laptop','Monitor','Diadema'].includes(t):rnd()<p){const a=newAsset(t,{entrega:S.today,estado:'Asignado',emp:c.emp});list.push(a);addMov(c.emp,had&&t==='Laptop'?'Sustitución':'Alta',a,had&&t==='Laptop'?'Renovación de laptop (3 años)':'Entrega de equipo',had&&t==='Laptop'?'Fin de vida útil':'Asignación',a.resp)}});
    newCarta(c.emp,had?'Sustitución de laptop por renovación':'Entrega de equipo de cómputo',{st:'Firmada',signed:addD(S.today,1),silent:true});
    if(i===0){S.today='2025-06-10';const u=newAsset('Memoria USB',{entrega:S.today,estado:'Asignado',emp:c.emp});addMov(c.emp,'Alta',u,'Entrega de memoria USB','Asignación',u.resp);newCarta(c.emp,'Alta de memoria USB',{st:'Firmada',signed:'2025-06-11',silent:true})}
    if(c.st==='Baja laboral')assignedTo(c.emp).forEach(a=>a.estado='Pendiente de devolución');
  }
  S.today=keep;
  // cartas pendientes de firma (movimientos recientes)
  [3,11,24,31,40].forEach((i,k)=>{const c=S.col[i];if(c.st!=='Activo')return;S.today=addD(keep,-k%3-(k===3?2:0));const a=newAsset(pick(['Diadema','Hub USB-C','Monitor']),{entrega:S.today,estado:'Asignado',emp:c.emp});addMov(c.emp,'Alta',a,'Entrega de accesorio','Asignación',a.resp);const v=newCarta(c.emp,'Alta de '+a.tipo.toLowerCase(),{silent:true});if(k===3){v.rem=2;v.last=addD(keep,-1)}});
  S.today=keep;
  for(let k=0;k<14;k++)newAsset(['Laptop','Laptop','Laptop','Monitor','Diadema','Hub USB-C','Hub USB-C','Memoria USB'][k%8],{alta:addD(keep,-k*3)});
}

/* ---------- Archivos de la venta (comprobante y factura) ----------
   Publicada: se guardan en Drive (carpeta "CICLO · Ventas/<folio>") y viajan adjuntos en el correo del área.
   En este archivo: se quedan en el navegador. */
const ARCH={};
const MIMES={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',xml:'text/xml',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
function readArch(file,cb){const ext=(file.name.split('.').pop()||'').toLowerCase(),mime=MIMES[ext];if(!mime){toast('Sube un PDF, XML, PNG o JPG');return}
  if(file.size>8*1024*1024){toast('El archivo pesa más de 8 MB');return}
  const rd=new FileReader();rd.onload=()=>cb({name:file.name,mime,data:'data:'+mime+';base64,'+String(rd.result).split(',')[1]});rd.readAsDataURL(file)}
function keepArch(id,f){ARCH[id]=f;if(!GAS)try{localStorage.setItem('ciclo-arch-'+id,JSON.stringify(f))}catch(x){}}
function saveArch(e,f,cb){
  if(GAS){toast('Subiendo '+f.name+'…');google.script.run.withSuccessHandler(r=>{if(r&&r.ok){keepArch(r.id,f);cb({id:r.id,name:f.name})}else toast('No se pudo guardar el archivo: '+(r&&r.msg||''))})
    .withFailureHandler(err=>toast('No se pudo guardar el archivo: '+(err&&err.message||err))).guardarArchivo(e.sale?.folio||e.ID_ACTIVO,f.name,f.data);return}
  const id='loc'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);keepArch(id,f);cb({id,name:f.name})}
function getArch(id,cb){if(!id){cb(null);return}if(ARCH[id]){cb(ARCH[id]);return}
  if(!GAS){let f=null;try{f=JSON.parse(localStorage.getItem('ciclo-arch-'+id)||'null')}catch(x){}if(f)ARCH[id]=f;cb(f);return}
  google.script.run.withSuccessHandler(f=>{if(f)ARCH[id]=f;cb(f)}).withFailureHandler(()=>cb(null)).getArchivo(id)}
const blobUrl=d=>{const [h,b]=d.split(',');const bin=atob(b),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return URL.createObjectURL(new Blob([u],{type:h.slice(5).split(';')[0]}))};
/* Visor: <div data-arch="id">; se llena con archVer() después de pintar. */
const archBox=(id,name,h=380)=>`<div class="arch" data-arch="${esc(id||'')}" data-h="${h}"><span class="note">${id?'Cargando '+esc(name||'archivo')+'…':'Sin archivo'}</span></div>`;
function archVer(root){(root||document).querySelectorAll('[data-arch]').forEach(el=>{const id=el.dataset.arch;if(!id||el.dataset.ok)return;el.dataset.ok=1;
  getArch(id,f=>{if(!f){el.innerHTML='<span class="note">No se encontró el archivo en este navegador. En la versión publicada queda en Drive.</span>';return}
    const u=blobUrl(f.data),img=/^image\//.test(f.mime),xls=/spreadsheet/.test(f.mime),xml=!xls&&/xml/.test(f.mime);let tab='';if(xls)try{const wb=XLSX.read(f.data.split(',')[1],{type:'base64'});tab=`<div class="xls">${XLSX.utils.sheet_to_html(wb.Sheets[wb.SheetNames[0]],{header:'',footer:''})}</div>`}catch(x){}
    el.innerHTML=(xls?tab:img?`<img src="${u}" alt="${esc(f.name)}">`:xml?`<pre>${esc(atob(f.data.split(',')[1]).slice(0,4000))}</pre>`:`<iframe src="${u}" title="${esc(f.name)}" style="height:${el.dataset.h}px"></iframe>`)+`<a class="btn sm" href="${u}" download="${esc(f.name)}" target="_blank" rel="noopener">Abrir o descargar ${esc(f.name)}</a>`})})}
/* Ejemplos para el demo: un comprobante SPEI y una factura dibujados con los datos de la venta. */
function ejemploPng(tipo,e){const c=document.createElement('canvas');c.width=900;c.height=tipo==='fac'?1100:1000;const g=c.getContext('2d'),b=C().banco,amt=e.pay?.amount||0;
  g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);const T=(t,x,y,sz,col,w)=>{g.fillStyle=col||'#16231C';g.font=(w||'400')+' '+sz+'px Arial';g.fillText(t,x,y)};
  const row=(k,v,y)=>{T(k,60,y,22,'#5D6E65');T(v,420,y,24,'#16231C','700');g.fillStyle='#E6ECE9';g.fillRect(60,y+16,780,2)};
  if(tipo==='fac'){g.fillStyle='#0B6B45';g.fillRect(0,0,900,110);T('FACTURA · CFDI 4.0',60,70,36,'#fff','700');T('EJEMPLO SIN VALIDEZ FISCAL',560,70,20,'#fff','700');
    const iva=Math.round(amt/1.16*0.16*100)/100,sub=Math.round((amt-iva)*100)/100;
    [['Emisor',b.titular||'Salud Digna, A.C.'],['RFC emisor','AAA010101AAA'],['Receptor','Público en general'],['RFC receptor','XAXX010101000'],['Folio',e.sale?.folio||''],['Fecha',fd(S.today)],['Concepto',eqName(e).slice(0,30)],['Serie del equipo',e.NUM_SERIE||e.ID_ACTIVO],['Subtotal',money2(sub)],['IVA 16 %',money2(iva)],['Total',money2(amt)],['Uso CFDI','S01 · Sin efectos fiscales'],['Método de pago','PUE · Transferencia']].forEach(([k,v],i)=>row(k,String(v),180+i*62))}
  else{g.fillStyle='#2B5FB3';g.fillRect(0,0,900,110);T('Comprobante de transferencia SPEI',60,70,34,'#fff','700');
    T('Banco Demo · EJEMPLO',60,160,22,'#5D6E65');T(money2(amt),60,240,64,'#16231C','700');T('Transferencia enviada',60,290,24,'#1F8A4C','700');
    [['Fecha y hora',fd(S.today)+' · 10:24'],['Ordenante',nom(e.buyer||'Comprador')],['Banco destino',b.banco],['Beneficiario',b.titular],['CLABE destino',b.clabe],['Concepto',e.sale?.folio||''],['Clave de rastreo','DEMO'+String(Date.now()).slice(-10)]].forEach(([k,v],i)=>row(k,String(v),370+i*66));
    T('Ejemplo para la demostración de CICLO. No es un comprobante real.',60,900,20,'#C0392B','700')}
  return {name:tipo==='fac'?'factura_'+(e.sale?.folio||'')+'.png':'comprobante_'+(e.sale?.folio||'')+'.png',mime:'image/png',data:c.toDataURL('image/png')}}

/* ---------- Solicitud de factura (formato de Facturación) ----------
   Al confirmar el depósito, CICLO llena el formato y lo manda adjunto a Facturación. */
const SAT={Escritorio:43201503,Laptop:43211508,Impresora:45101515,Celular:43191501,Monitor:43211902};
function solFactura(e){const K=C(),f=K.fac||{},tot=+(e.pay?.amount||e.price?.aut||0),pu=Math.round(tot/1.16*100)/100,iva=Math.round((tot-pu)*100)/100;
  const desc=`${eqName(e)} NS: ${e.NUM_SERIE||''}`.trim(),cliC=tCase(e.sale?.clinica||e.CLINICA);
  return {empresa:f.empresa||'SALUD DIGNA',forma:'03 - TRANSFERENCIA',metodo:'PUE-PAGO EN UNA SOLA EXHIBICION',uso:'S01-SIN EFECTOS FISCALES',razon:'PUBLICO EN GENERAL',regimen:'616-SIN OBLIGACIONES FISCALES',rfc:'XAXX010101000',
    cp:f.cp||'Por configurar',clinica:cliC,predial:'De requerirse',cant:1,unidad:'PIEZA',codigo:'NA',desc,sat:SAT[e.TIPO_EQUIPO]||43201503,activo:e.ID_ACTIVO,pu,sub:pu,iva,total:tot,
    comprador:nom(e.buyer),obs:`COMPRADOR: ${nom(e.buyer)}, CLINICA/CSI: ${cliC}, NUMERO DE ACTIVO: ${e.ID_ACTIVO}`}}
function solFacturaArch(e){const x=solFactura(e),B=v=>['',...v];
  const aoa=[[],B(['FORMATO SOLICITUD DE FACTURA']),[],B(['QUE EMPRESA REALIZARA LA FACTURA:','','',x.empresa]),[],[],B(['FORMA DE PAGO:','','',x.forma]),B(['METODO DE PAGO:','','',x.metodo]),B(['USO DEL CFDI:','','',x.uso]),[],[],[],[],
    B(['RAZÓN SOCIAL :','',x.razon]),B(['Régimen fiscal:','',x.regimen]),B(['RFC:','',x.rfc]),B(['Código postal:','',x.cp]),B(['CLINICA:','',x.clinica]),[],B(['Clave predial o catastral','',x.predial]),[],
    B(['CANT','UNIDAD DE MEDIDA','CODIGO PRODUCTO','DESCRIPCIÓN','CLAVE SAT',' # ACTIVO FIJO','PRECIO UNITARIO','IMPORTE']),B([x.cant,x.unidad,x.codigo,x.desc,x.sat,x.activo,x.pu,x.pu]),[],[],[],
    B(['','','','','','','Sub-total',x.sub]),B(['','','','','','','IVA 16 %',x.iva]),B(['OBSERVACIONES:','',x.obs,'','','','TOTAL',x.total]),[],[],[],
    B(['COMPRADOR:',x.comprador]),B(['CLINICA/CSI:',x.clinica]),B(['NUMERO DE ACTIVO:',x.activo]),B(['DESCRIPCION',x.desc])];
  const ws=XLSX.utils.aoa_to_sheet(aoa);ws['!cols']=[{wch:3},{wch:30},{wch:18},{wch:34},{wch:44},{wch:12},{wch:16},{wch:16},{wch:14}];
  const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Hoja1');const b64=XLSX.write(wb,{type:'base64',bookType:'xlsx'});
  return {name:`Solicitud_factura_${e.sale?.folio||e.ID_ACTIVO}.xlsx`,mime:MIMES.xlsx,data:'data:'+MIMES.xlsx+';base64,'+b64}}
function pedirFactura(e){let done=false;const go=id=>{if(done)return;done=true;if(id){e.solFacId=id;addFile(e,`Solicitud_factura_${e.sale?.folio||''}.xlsx`,id)}newReq('FACTURA',e,{amount:e.pay.amount});save();render()};
  let f=null;try{f=solFacturaArch(e)}catch(x){}if(!f){go(null);return}
  saveArch(e,f,a=>go(a.id));if(GAS)setTimeout(()=>go(null),20000)}
function fSolFac(e){const x=solFactura(e);fDrawer('Solicitud de factura',`${fEq(e)}<div class="dxr">${[['Empresa que factura',x.empresa],['Forma de pago',x.forma],['Método de pago',x.metodo],['Uso del CFDI',x.uso],['Razón social',x.razon],['Régimen fiscal',x.regimen],['RFC',x.rfc],['Código postal',x.cp],['Clínica',x.clinica],['Descripción',x.desc],['Clave SAT',x.sat],['# Activo fijo',x.activo],['Precio unitario',money2(x.pu)],['IVA 16 %',money2(x.iva)],['Total',money2(x.total)],['Observaciones',x.obs]].map(([k,v])=>`<div><span class="note">${k}</span><b>${esc(String(v))}</b></div>`).join('')}</div>
  <h3>Formato en Excel</h3>${archBox(e.solFacId,'la solicitud')}`);archVer($('#drawer'))}

/* ---------- Flujo de venta ---------- */
function release(e,why){S.reqs.filter(r=>r.eq===e._i&&r.state==='Pendiente').forEach(r=>closeReq(r,'Cancelada'));const em=e.sale?.email;
  H(e,why+' · el equipo regresa al Bazar','COM','rem');mailTo(em,`[CICLO] Se liberó tu apartado de ${eqName(e)}`,[`${why}.`,'El equipo regresó al Bazar.'],[],e);e.p='PUBLICADO';e.buyer=null;e.buyerId=null;e.pay=null;e.sale=null}
function startSale(e,u,amount){e.buyer=u.nombre;e.buyerId=u.id;const dl=addBiz(S.today,C().plazo.pago);e.pay={amount,dl};
  e.sale={folio:'VTA-'+S.today.slice(0,4)+'-'+String(++S.seq).padStart(5,'0'),start:S.today,files:[],fiscal:{tipo:'publico'},emp:u.emp||'',email:u.email,clinica:u.clinica,ciudad:u.ciudad,acepta:S.today};
  e.p='PAGO';H(e,`${u.nombre} apartó el equipo y aceptó el formato SGC-N4-60 · factura a público en general`,'COM');addFile(e,'Formato SGC-N4-60 aceptado.pdf');const b=C().banco;
  const dlx=`${fd(dl)}`;mailTo(u.email,`[CICLO] Apartaste ${eqName(e)} · deposita a más tardar el ${dlx}`,[`Hola, ${nom(u.nombre)}. El equipo quedó apartado a tu nombre.`,`Tienes 1 día hábil, hasta el ${dlx}, para depositar ${money(amount)} (IVA incluido) a ${b.banco}, titular ${b.titular}, CLABE ${b.clabe}, con el concepto ${e.sale.folio}.`,'Si no depositas a tiempo, el equipo se vuelve a publicar en el Bazar.','Cuando deposites, adjunta tu comprobante en CICLO.'],[{t:'Adjuntar mi comprobante',a:'compras=1'}],e,'COM',
    {titulo:'Tu equipo quedó apartado',hola:`Hola, ${nom(u.nombre)}. Tienes 1 día hábil para depositar; si no, el equipo se vuelve a publicar en el Bazar. Después adjunta tu comprobante.`,datos:[['Equipo',eqName(e)],['Monto, IVA incluido',money(amount)],['Banco',b.banco],['Titular',b.titular],['CLABE',b.clabe],['Concepto',e.sale.folio],['Fecha límite',dlx]],estado:'Esperando tu depósito',caja:'Cuando deposites',acciones:[{t:'Adjuntar mi comprobante',a:'compras=1'}]})}
function uploadVoucher(e,file,id){e.pay.file=file;e.pay.fileId=id||null;e.pay.date=S.today;addFile(e,file,id);e.p='DEPOSITO';H(e,`Comprobante de transferencia cargado (${file})`,'COM');newReq('DEPOSITO',e,{amount:e.pay.amount})}
function schedule(e,dia,hora,re){const r=S.reqs.find(x=>x.eq===e._i&&x.type==='AGENDA'&&x.state==='Pendiente');if(r)closeReq(r);e.cita={d:dia,h:hora};e.p='ENTREGA';
  H(e,`${re?'Entrega reprogramada':'Entrega agendada'} para el ${fd(dia)} a las ${hora} en ${e.CLINICA}`,'SIS');
  const g=engOf(e),ing=g?tCase(g.nombre):'el ingeniero de Sistemas';
  mailTo(e.sale?.email,`[CICLO] ${re?'Nueva fecha: ':''}Ya puedes recoger tu equipo · ${fd(dia)} ${hora}`,[`Ya puedes pasar a recoger tu ${eqName(e)} el ${fd(dia)} a las ${hora} con ${ing} en ${tCase(e.CLINICA)}.`,'Lleva tu gafete o una identificación.','¡Gracias por tu compra!'],[{t:'Ver mi compra',a:'compras=1'}],e,'COM',
    {titulo:re?'Cambió tu fecha de entrega':'Ya puedes recoger tu equipo',hola:`Hola, ${nom(e.buyer)}. Ya puedes pasar a recoger tu equipo. Lleva tu gafete o una identificación. ¡Gracias por tu compra!`,datos:[['Equipo',eqName(e)],['Fecha',fd(dia)],['Hora',hora],['Con',ing],['Dónde',tCase(e.CLINICA)],['Venta',e.sale?.folio||'']],estado:'Listo para entregar',acciones:[]})}
function startAuction(e,min,dias){e.p='SUBASTA';e.auc={min:r50(min),end:addD(S.today,dias??C().plazo.subasta),bids:[]};H(e,`Activo Fijo inició subasta desde ${money(e.auc.min)} · cierra el ${fd(e.auc.end)}`,'AF');
  log('PUT','/products/'+e.ID_ACTIVO,'pub',{status:'SUBASTA',min:e.auc.min,cierre:e.auc.end},'Publica la subasta en el Bazar de la ciudad.');notify('Colaboradores de '+e.MUNICIPIO,`Subasta en el Bazar de Activos: ${eqName(e)} desde ${money(e.auc.min)}`)}

/* ---------- Datos iniciales de operación ---------- */
function seed(){
  const V=S.items.filter(e=>!e.p&&diff(S.today,due(e))<=75).sort((a,b)=>due(a)<due(b)?-1:1).slice(5); // los 5 más vencidos quedan sin seguimiento
  const mk=(e,dxo)=>{const dx={...DEFDX,acc:[...ACC_OF(tipo(e))],foto:FOTO_EJ,...(dxo||{})};e.dx=dx;e.price={...priceCalc(e,dx)};e.price.aut=Math.round(e.price.sug);H(e,'Reemplazo confirmado: equipos nuevos recibidos en clínica','SIS');H(e,`Diagnóstico registrado · destino venta · sugerido ${money(e.price.sug)}`,'SIS')};
  const at=(n,fn)=>{const keep=S.today;S.today=addD(keep,-n);fn();S.today=keep};
  const go_=n=>S.today=addD(S.today,n);
  const pastReq=(type,e,cr,dd,amount)=>S.reqs.push({id:'SOL-'+(++S.seq),type,eq:e._i,created:cr,last:cr,state:type.startsWith('FIRMA')?'Firmada':'Aprobada',rem:Math.max(0,dd-1),esc:dd>=4,res:fd(addD(cr,dd)),resD:addD(cr,dd),amount});
  if(!S.cuentas?.length)S.cuentas=demoCuentas();const acc=k=>S.cuentas[1+k%(S.cuentas.length-1)]; // la cuenta 0 queda libre para probar el Bazar
  let k=0;const take=n=>V.slice(k,k+=n);
  take(4).forEach((e,i)=>at(i===0?2:0,()=>{mk(e,i===3?{estetica:'B'}:{});e.p='PRECIO';const r=newReq('PRECIO',e,{amount:e.price.sug});if(i===0){r.rem=1;r.last=addD(S.today,1)}}));
  // publicados; los de más de 15 días ya tienen la pregunta en la bandeja de Activo Fijo
  [1,2,3,5,8,9].forEach(dd=>{const[e]=take(1);if(!e)return;at(dd,()=>{mk(e,dd>7?{estetica:'B'}:{});e.p='PUBLICADO';e.pub=S.today;H(e,'Precio autorizado por Activo Fijo y publicado en el Bazar de CICLO','AF');
    if(dd>=8){go_(7);const r=newReq('DECISION',e,{amount:e.price.aut});if(dd>8){r.rem=1;r.last=addD(S.today,1)}}})});
  // ronda 1: precio ajustado por Activo Fijo hace 1 día
  take(1).forEach(e=>at(8,()=>{mk(e);e.p='PUBLICADO';e.pub=S.today;H(e,'Publicado en Bazar','AF');go_(7);pastReq('DECISION',e,S.today,0,e.price.aut);e.price.aut=r50(e.price.aut*.8);e.price.adj=true;e.pub=S.today;e.rounds=1;H(e,`Sin venta en 7 días · ronda 1: Activo Fijo bajó el precio 20 % (${money(e.price.aut)})`,'AF')}));
  // subasta abierta con una oferta
  take(1).forEach(e=>at(12,()=>{mk(e,{estetica:'C'});e.p='PUBLICADO';e.pub=S.today;go_(7);pastReq('DECISION',e,S.today,0,e.price.aut);e.price.aut=r50(e.price.aut*.8);e.price.adj=true;e.pub=S.today;e.rounds=1;H(e,`Sin venta en 7 días · ronda 1: Activo Fijo bajó el precio 20 % (${money(e.price.aut)})`,'AF');go_(3);pastReq('DECISION',e,S.today,0,e.price.aut);e.rounds=2;startAuction(e,e.price.aut*C().subastaMin);go_(1);e.auc.bids.push({who:acc(3).nombre,uid:acc(3).id,amount:r50(e.auc.min+100),d:S.today})}));
  // en firmas, pago, Ingresos
  take(1).forEach(e=>at(0,()=>{mk(e);e.pub=addD(S.today,-4);startSale(e,acc(0),e.price.aut)}));
  take(1).forEach(e=>at(1,()=>{mk(e);e.pub=addD(S.today,-6);startSale(e,acc(1),e.price.aut)}));
  take(1).forEach(e=>at(3,()=>{mk(e);e.pub=addD(S.today,-8);startSale(e,acc(5),e.price.aut);go_(1);uploadVoucher(e,'comprobante_transferencia.jpg');go_(1);closeReq(curReq(e),'Rechazada');e.p='PAGO';e.pay.rej=1;e.pay.dl=addBiz(S.today,C().plazo.reintento);H(e,'Ingresos no encontró la transferencia · se avisa al comprador y tiene 1 día hábil para corregir','ING')}));
  take(2).forEach((e,i)=>at(i?3:0,()=>{mk(e);e.pub=addD(S.today,-10);startSale(e,acc(2+i),e.price.aut);uploadVoucher(e,'comprobante_spei.pdf');if(i){const r=curReq(e);r.rem=2;r.last=addD(S.today,2)}}));
  // vendidos en proceso: factura, agenda y cita
  const sold=(e,i,stage)=>{mk(e);e.pub=addD(S.today,-12);startSale(e,acc(i),e.price.aut);uploadVoucher(e,'comprobante.pdf');closeReq(curReq(e));e.pay.ok=true;e.p='FACTURA';H(e,'Ingresos confirmó la transferencia · el equipo sale del stock','ING');newReq('FACTURA',e,{amount:e.pay.amount});
    if(stage>0){go_(1);closeReq(curReq(e));e.fac='CFDI_'+e.sale.folio+'.pdf';addFile(e,e.fac);H(e,`Facturación adjuntó el CFDI (${e.fac})`,'FAC');e.p='AGENDA';newReq('AGENDA',e)}
    if(stage>1){go_(1);schedule(e,addBiz(S.today,1),'10:00')}};
  take(1).forEach(e=>at(2,()=>sold(e,4,0)));
  take(1).forEach(e=>at(3,()=>sold(e,5,1)));
  take(1).forEach(e=>at(3,()=>sold(e,2,2)));
  // ventas cerradas
  const COMS=['Muy rápido, recogí el equipo en mi misma clínica.','Buen precio, el proceso fue claro.','Tardó un poco la validación del depósito.','Excelente opción para mis hijos que estudian.','Me hubiera gustado ver fotos del equipo.','Todo bien, volvería a comprar.'];
  take(14).forEach((e,i)=>at(30+i*9,()=>{mk(e,i%4===3?{estetica:'B'}:{});const k=i%6;
    const d1=[0,1,1,2,0,3][k],d2=[1,0,2,1,4,1][k],d3=[1,1,0,2,1,3][k],d4=[1,2,1,3,1,2][k],buyD=[1,3,2,5,1,4][k];
    pastReq('PRECIO',e,S.today,d1,e.price.sug);go_(d1);H(e,`Activo Fijo autorizó ${money(e.price.aut)} · publicado en Bazar`,'AF');e.pub=S.today;
    go_(buyD);const u=acc(k);e.buyer=u.nombre;e.buyerId=u.id;e.pay={amount:e.price.aut,ok:true,date:S.today,file:'comprobante.pdf'};e.sale={folio:'VTA-'+S.today.slice(0,4)+'-'+String(++S.seq).padStart(5,'0'),start:S.today,files:[{d:S.today,name:'Formato SGC-N4-60 aceptado.pdf'},{d:S.today,name:'comprobante.pdf'}],fiscal:{tipo:'publico'},emp:u.emp,email:u.email,clinica:u.clinica,ciudad:u.ciudad,acepta:S.today};
    H(e,`${e.buyer} apartó el equipo y aceptó el formato SGC-N4-60 · factura a público en general`,'COM');
    go_(1);H(e,'Comprobante de transferencia cargado','COM');pastReq('DEPOSITO',e,S.today,d2,e.price.aut);go_(d2);H(e,'Ingresos confirmó el depósito · el equipo sale del stock','ING');
    pastReq('FACTURA',e,S.today,d3,e.price.aut);go_(d3);e.fac='CFDI_'+e.sale.folio+'.pdf';e.sale.files.push({d:S.today,name:e.fac});H(e,`Facturación adjuntó el CFDI (${e.fac})`,'FAC');
    pastReq('AGENDA',e,S.today,d4);go_(d4);e.cita={d:addBiz(S.today,1),h:['10:00','12:30','9:00','16:00','11:00','13:00'][k]};H(e,`Entrega agendada para el ${fd(e.cita.d)} a las ${e.cita.h}`,'SIS');
    S.today=e.cita.d;H(e,`Equipo entregado a ${e.buyer.split(' · ')[0]} · expediente cerrado`,'SIS');e.sale.files.push({d:S.today,name:'Acta de entrega firmada.pdf'});e.p='ENTREGADO';
    e.survey={d:addD(S.today,1),q:[[5,4,5,3,5,4][k],[5,5,4,3,4,5][k],[5,4,5,4,5,5][k]],c:COMS[k]}}));
  // destruidos: no funcionales y funcionales (valor perdido)
  take(8).forEach((e,i)=>at(8+i*17,()=>{const func=i%3===1;if(func){mk(e);e.price=null;e.rounds=2;H(e,'Sin venta después de 2 rondas y sin donataria disponible · Activo Fijo decidió mandarlo a destrucción','AF')}else{e.dx={...DEFDX,enciende:'no',comp:i%2?['RAM']:[]};H(e,'No enciende · destrucción certificada','SIS')}e.p='DESTRUIDO';e.destD=S.today;H(e,`Destruido · certificado CERT-${S.today.replace(/-/g,'')}`,'AF')}));
  take(3).forEach((e,i)=>{e.dx={...DEFDX,enciende:'no',comp:i?['RAM']:[]};e.p='DESTRUCCION';e.destD=S.today;H(e,i?'No enciende · se recupera RAM · remanente a destrucción':'No enciende · sin componentes aprovechables','SIS')});
  take(6).forEach(e=>{e.p='CONFIRMADO';H(e,'Reemplazo confirmado: equipos nuevos recibidos en clínica','SIS')});
  // donaciones
  take(4).forEach((e,i)=>at([1,5,9,70][i],()=>{mk(e,{estetica:'C'});e.p='PUBLICADO';e.pub=addD(S.today,-3);e.rounds=2;pastReq('DECISION',e,S.today,0,e.price.aut);
    e.don={org:C().donatarias[i%4],fecha:addBiz(S.today,2)};e.p='DONACION';H(e,`Sin venta después de 2 rondas · funciona · Activo Fijo decidió donarlo a ${e.don.org} (entrega ${fd(e.don.fecha)})`,'AF');
    if(i>0){S.today=e.don.fecha;e.don.d=S.today;e.p='DONADO_FACT';H(e,`Entregado a ${e.don.org} · sale del stock`,'SIS');const r=newReq('DONFACT',e,{dl:addD(S.today,C().plazo.donFact)});
      if(i>1){go_(4);closeReq(r,'Adjuntada');e.don.factura='Factura_donataria_'+e.ID_ACTIVO+'.pdf';H(e,`Se adjuntó la factura de la donataria (${e.don.factura})`,'AF');e.p='DONADO';const rf=newReq('REVFIS',e);if(i>2){go_(3);closeReq(rf);e.don.fiscal='Revisada sin observaciones';H(e,'Fiscal revisó la factura de la donación: sin observaciones','FIS')}}}}));
  // salidas sin venta de ejemplo: reutilización (en visto bueno, aprobada y cerrada) y destrucción en visto bueno
  const ex=S.items.filter(e=>!e.p&&baseSt(e)==='VENCIDO').slice(-4),conf=e=>H(e,'Reemplazo confirmado: equipos nuevos recibidos en clínica','SIS');
  const dxr=(e,area)=>{e.dx={...DEFDX,acc:[...ACC_OF(tipo(e))],foto:FOTO_EJ,reuso:'si',area};e.sal={tipo:'REUSO',area,d:S.today};H(e,`Diagnóstico registrado · se propone reutilizarlo en ${area}`,'SIS')};
  if(ex[0])at(1,()=>{const e=ex[0];conf(e);dxr(e,'Almacén');e.p='REUSO_VB';newReq('VB',e)});
  if(ex[1])at(4,()=>{const e=ex[1];conf(e);go_(1);dxr(e,'Repuesto para la clínica');pastReq('VB',e,S.today,1);go_(1);H(e,`Activo Fijo aprobó reutilizarlo en ${e.sal.area}`,'AF');e.p='REUSO'});
  if(ex[2])at(12,()=>{const e=ex[2];conf(e);go_(1);dxr(e,'Entrega de resultados');pastReq('VB',e,S.today,1);go_(1);H(e,`Activo Fijo aprobó reutilizarlo en ${e.sal.area}`,'AF');go_(2);
    e.sal.recibe='Laura Ríos · Entrega de resultados';e.sal.fin=S.today;e.sal.de=e.SERVICIO;e.sal.acta=`Acta de reasignación ${e.ID_ACTIVO}.pdf`;e.p='REUSADO';H(e,`Reasignado a ${e.sal.area} · recibe ${e.sal.recibe} · acta firmada`,'SIS')});
  if(ex[3])at(1,()=>{const e=ex[3];conf(e);e.dx={...DEFDX,enciende:'no',comp:['RAM'],acc:[],foto:FOTO_EJ};e.sal={tipo:'DEST',d:S.today};H(e,'No enciende · se recuperan RAM · se propone destrucción','SIS');e.p='DEST_VB';newReq('VB',e)});
  S.log=S.log.slice(0,25);S.mails=S.mails.slice(0,30);
}
/* Ventas simuladas sobre el inventario cargado de la hoja (demo): mismas que seed(), una sola vez. No escribe en la traza. */
function simulate(){if(S.simDone){toast('Las ventas de ejemplo ya están aplicadas');return false}
  const lv=TRZ.live;TRZ.live=false;MUTE++;try{seed()}finally{TRZ.live=lv;MUTE--}S.simDone=true;save();return true}

/* ---------- Cierre diario: recordatorios, plazos, renovaciones ---------- */
function tick(days,real){MUTE++;try{
  for(let i=0;i<days;i++){
    S.today=addD(S.today,1);const wk=isWk(S.today);const K=C();
    S.reqs.filter(r=>r.state==='Pendiente').forEach(r=>{const e=S.items[r.eq];if(!e)return;
      if(!wk&&diff(r.last,S.today)>=1&&!(r.type==='DONFACT'&&r.dl&&diff(S.today,r.dl)>3)){r.rem++;r.last=S.today;const t=RT[r.type],area=t.a==='SIS'?tCase(engOf(e)?.nombre||e.INGENIERO):AREAS[t.a];
        if(r.rem>=3&&!r.esc){r.esc=true;H(e,`Escalado al jefe de ${area} tras 3 recordatorios`,t.a,'rem')}
        else{mailReq(r,e,true);H(e,`Recordatorio ${r.rem} enviado por correo a ${area}`,t.a,'rem')}}});
    S.items.forEach(e=>{
      if(e.p==='PAGO'&&S.today>e.pay.dl)release(e,e.pay.rej?'No se corrigió la transferencia en el plazo':'No se recibió la transferencia en el plazo');
      else if(e.p==='PUBLICADO'&&diff(e.pub,S.today)>=limVenta(e)&&!S.reqs.some(r=>r.eq===e._i&&r.type==='DECISION'&&r.state==='Pendiente')){newReq('DECISION',e,{amount:e.price.aut});H(e,`${limVenta(e)} días sin venta${e.rounds?` en la ronda ${e.rounds}`:''} · se pregunta a Activo Fijo qué sigue`,'AF')}
      else if(e.p==='SUBASTA'&&S.today>=e.auc.end){const bids=e.auc.bids.filter(b=>{const u=accById(b.uid);return!u||canBuy({...e,p:'PUBLICADO',pub:addD(S.today,-30)},u).ok});if(bids.length){const w=bids.reduce((a,b)=>b.amount>a.amount?b:a);H(e,`Subasta cerrada · gana ${w.who} con ${money(w.amount)}`,'COM');
          e.price.aut=w.amount;startSale(e,accById(w.uid)||{id:w.uid||'',nombre:w.who,email:''},w.amount)}
        else{e.p='PUBLICADO';e.pub=addD(S.today,-limVenta(e));H(e,'Subasta cerrada sin ofertas · se vuelve a preguntar a Activo Fijo','AF');newReq('DECISION',e,{amount:e.price.aut})}}
    });
    if(!wk)avisoPreventivo({real:real&&i===days-1});
  }
  if(S.notifs.length>150)S.notifs.length=150;if(S.mails.length>150)S.mails.length=150;
  }finally{MUTE--}
  save();render();toast(`Cierre del día ${fd(S.today)} · recordatorios enviados`);
}
/* Alerta preventiva por correo al ingeniero: equipos que cumplen 5 años en un mes o menos (una vez por equipo, todos en un solo correo). */
function avisoPreventivo(o={}){const by={};S.items.filter(e=>prevAlert(e)&&(!e.aviso||(o.forzar&&!e.avisoReal))).forEach(e=>{const g=engOf(e);if(!g)return;(by[g.id]??={g,l:[]}).l.push(e)});
  const c=C().correos||{},m0=MUTE;if(o.real)MUTE=0;let n=0;
  try{Object.values(by).forEach(({g,l})=>{const to=(c.sisTodo&&c.SIS)||(realMail(g.correo)?g.correo:'')||c.SIS||g.correo||'Sistemas · '+tCase(g.nombre);const cl=[...new Set(l.map(e=>tCase(e.CLINICA)))];
    mailTo(to,`[CICLO] Alerta preventiva: ${l.length} equipo${l.length>1?'s':''} por sustituir`,[`${tCase(g.nombre)||'Ingeniero'}: según el inventario de Sistemas (AppSheet), ${l.length} equipo${l.length>1?'s cumplen':' cumple'} su vida útil en un mes o menos en ${cl.join(', ')}.`,...l.slice(0,15).map(e=>`• ${e.ID_ACTIVO} · ${eqName(e)} · ${tCase(e.CLINICA)}`),...(l.length>15?[`…y ${l.length-15} más en CICLO.`]:[]),'Cuando llegue el reemplazo, confirma en CICLO y haz el diagnóstico.'],[{t:'Ver mis equipos',a:'vista=misequipos'}],l[0],'SIS');
    const st=S.mails[0]&&S.mails[0].st||'';l.forEach(e=>{e.aviso=S.today;if(st==='Por enviar')e.avisoReal=S.today});n+=l.length})}
  finally{MUTE=m0}return{eq:n,ing:Object.keys(by).length}}

/* ---------- Persistencia ligera ---------- */
const KEY='cicla-v1';let SAVE_ERR=0;
function saveLocal(){try{localStorage.setItem(KEY,JSON.stringify(S));SAVE_ERR=0}catch(e){if(!SAVE_ERR++)toast(GAS?'Este navegador no pudo guardar una copia local; tus cambios sí quedan en la hoja.':'No se pudo guardar en este navegador: libera espacio o usa la versión publicada.')}
  try{const f={};for(const k in FOTOS)if(!k.startsWith('_'))f[k]=FOTOS[k];localStorage.setItem(KEY+'-fotos',JSON.stringify(f))}catch(e){}}
function save(){fotosOut();saveLocal();push()}
function load(){try{const s=JSON.parse(localStorage.getItem(KEY)||'null');try{Object.assign(FOTOS,JSON.parse(localStorage.getItem(KEY+'-fotos')||'{}'))}catch(e){}if(s&&s.items&&s.ast&&s.cfg&&s.mails&&s.prev&&s.cuentas){S=s;migCfg();if(!S.cfg.tab)S.cfg.tab=defaultCfg().tab;invSeq=Math.max(40000,...S.ast.map(a=>+a.inv.slice(3)))}else init()}catch(e){init()}}

/* ---------- Estado compartido ---------- */
/* Publicado en Apps Script: el proceso (no el inventario) vive en la pestaña "Estado" de la hoja, así todos ven lo mismo y el Bazar
   se actualiza solo. Abierto como archivo: se comparte entre pestañas del mismo navegador. Las fotos se guardan aparte. */
const SH=['cfg','reqs','notifs','mails','seq','cuentas','engs','engsV','simDone','today','sample','plan','demoEq','demoClin','presenta'];
const UI_K=['role','asEng','view','engClinic','dxId','dxDraft','invQ','invClin','invSt','invAs','invPage','segArea','segQ','mailTab','salTab','regTab','bzCity','ctaModo','ctaDraft','panMore','engEdit','engSel','engQ','meqClin','mod'];
let STATIC=null;const staticKeys=()=>STATIC||(STATIC=new Set([...Object.keys(base0().inv[0]||{}),'_i','TIPO_EQUIPO']));
const FOTOS={};let FOTO_Q=[];
const fhash=s=>{let h=5381;for(let i=0;i<s.length;i+=7)h=(h*33+s.charCodeAt(i))|0;return(h>>>0).toString(36)+s.length.toString(36)};
function fotosOut(){S.items.forEach(e=>[['dx','foto'],['ent','foto'],['don','foto']].forEach(([a,b])=>{const v=e[a]?.[b];if(typeof v==='string'&&v.startsWith('data:')&&v.length>4000){const id=fhash(v);FOTOS[id]=v;e[a][b]='ref:'+id;FOTO_Q.push(id)}}));
  if(GAS)FOTO_Q.splice(0).forEach(id=>google.script.run.withFailureHandler(()=>{}).guardarFoto(id,FOTOS[id]));else FOTO_Q=[]}
function fotoOf(v){if(!v)return'';if(!String(v).startsWith('ref:'))return v;const id=v.slice(4);if(FOTOS[id])return FOTOS[id];
  if(GAS&&!FOTOS['_'+id]){FOTOS['_'+id]=1;google.script.run.withSuccessHandler(d=>{if(d){FOTOS[id]=d;renderSoft()}}).getFoto(id)}return FOTO_EJ}
function exportShared(){const o={v:2},K=staticKeys(),id=i=>S.items[i]?.ID_ACTIVO;SH.forEach(k=>o[k]=S[k]);o.items={};
  S.items.forEach(e=>{const p={};let any=false;for(const k in e){if(K.has(k))continue;const v=e[k];if(v==null||(Array.isArray(v)&&!v.length))continue;p[k]=v;any=true}if(any)o.items[e.ID_ACTIVO]=p});
  o.reqs=S.reqs.map(r=>({...r,eq:id(r.eq)}));o.mails=S.mails.map(m=>({...m,eq:m.eq==null?null:id(m.eq)}));return o}
function importShared(o){const K=staticKeys(),ix={};SH.forEach(k=>{if(k in o)S[k]=o[k]});migCfg();
  S.items.forEach(e=>{ix[e.ID_ACTIVO]=e;for(const k in e)if(!K.has(k))delete e[k];Object.assign(e,{p:null,dx:null,price:null,pub:null,buyer:null,pay:null,fac:null,destD:null,hist:[]})});
  Object.entries(o.items||{}).forEach(([id,p])=>{if(ix[id])Object.assign(ix[id],JSON.parse(JSON.stringify(p)))});
  const back=id=>ix[id]?._i;S.reqs=(o.reqs||[]).map(r=>({...r,eq:back(r.eq)})).filter(r=>r.eq!=null);S.mails=(o.mails||[]).map(m=>({...m,eq:m.eq==null?null:(back(m.eq)??null)}))}
const SYNC={v:0,busy:false,dirty:false,again:false,ready:false,t:0,err:0};
function syncBadge(){const el=$('#sync');if(!el)return;el.hidden=!GAS;if(!GAS)return;const st=SYNC.err?'err':SYNC.busy||SYNC.dirty?'pend':'ok';
  el.className='sync '+st;el.textContent=st==='err'?'Sin conexión con la hoja':st==='pend'?'Guardando…':'Al día';el.title='Estado compartido en la hoja de Google'}
function push(){if(!GAS||!SYNC.ready)return;SYNC.dirty=true;syncBadge();clearTimeout(SYNC.t);SYNC.t=setTimeout(pushNow,500)}
function pushNow(){if(!GAS||!SYNC.ready)return;if(SYNC.busy){SYNC.again=true;return}SYNC.busy=true;SYNC.dirty=false;const json=JSON.stringify(exportShared());
  google.script.run.withSuccessHandler(r=>{SYNC.busy=false;SYNC.err=0;if(r&&r.ok){SYNC.v=r.v;mailFlush()}else if(r&&r.json){adoptServer(r);toast('Alguien más guardó un cambio al mismo tiempo. Se cargó lo más reciente; revisa y repite si hace falta')}
      if(SYNC.again){SYNC.again=false;pushNow()}syncBadge()})
    .withFailureHandler(()=>{SYNC.busy=false;SYNC.dirty=true;SYNC.err++;syncBadge()}).setEstado(SYNC.v,json)}
function adoptServer(r){SYNC.v=r.v;if(!r.json)return;try{importShared(JSON.parse(r.json))}catch(e){return}saveLocal();renderSoft()}
function pull(){if(!GAS||!SYNC.ready||SYNC.busy||SYNC.dirty)return;google.script.run.withSuccessHandler(r=>{SYNC.err=0;if(r&&!r.same&&r.v!==SYNC.v)adoptServer(r);syncBadge()}).withFailureHandler(()=>{SYNC.err++;syncBadge()}).getEstado(SYNC.v)}
/* Antes de apartar o crear una cuenta: trae lo más reciente para no apartar algo que otra persona ya apartó. */
function fresh(fn){if(!GAS||!SYNC.ready){fn();return}google.script.run.withSuccessHandler(r=>{if(r&&!r.same&&r.json)adoptServer(r);fn()}).withFailureHandler(()=>fn()).getEstado(SYNC.v)}
/* Arranque con la hoja: si ya hay estado, se carga; si es la primera vez, se sube el actual. */
function estadoInit(){if(!GAS||SYNC.init)return;SYNC.init=1;google.script.run.withSuccessHandler(r=>{SYNC.ready=true;
    if(r&&r.v>0&&r.json){SYNC.v=r.v;try{importShared(JSON.parse(r.json))}catch(e){}if(!(S.cuentas||[]).some(x=>x.email===PRUEBA.email)){cuentaPrueba();pushNow()}saveLocal();render()}else{SYNC.v=r?r.v:0;pushNow()}
    if(SYNC.q){const q=SYNC.q;SYNC.q='';setTimeout(()=>runAct(q),100)}
    setInterval(pull,5000);syncBadge()}).withFailureHandler(err=>{SYNC.err++;syncBadge();toast('No se pudo leer el estado compartido: '+(err&&err.message||err))}).getEstado(-1)}
/* Re-dibuja sin interrumpir a quien está escribiendo; si tiene abierto un equipo del Bazar que ya se apartó, se lo avisa. */
function renderSoft(){const a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&$('#main').contains(a))return;
  if(VIEWING){const e=S.items.find(x=>x.ID_ACTIVO===VIEWING);if(e&&!enVenta(e)){const b=$('#bzok');if(b){b.disabled=true;b.textContent='Ya lo apartó otra persona'}}}render()}
/* Pestañas del mismo navegador (archivo local) */
addEventListener('storage',ev=>{if(GAS||ev.key!==KEY||!ev.newValue)return;try{const s=JSON.parse(ev.newValue),ui={};UI_K.forEach(k=>ui[k]=S[k]);S=s;Object.assign(S,ui);renderSoft()}catch(e){}});

/* ---------- Quién está viendo un equipo del Bazar ---------- */
let VIEWING=null;const TAB_ID=Math.random().toString(36).slice(2);
function presence(){if(!VIEWING||!$('#bzeye'))return;const show=n=>{const el=$('#bzeye');if(!el)return;el.hidden=false;el.textContent=`👀 ${n} ${n===1?'persona está':'personas están'} viendo este artículo`};
  if(GAS){google.script.run.withSuccessHandler(n=>show(+n||1)).verArticulo(VIEWING,TAB_ID);return}
  let m={};try{m=JSON.parse(localStorage.getItem('cicla-viendo')||'{}')}catch(e){}const now=Date.now();m[TAB_ID]={id:VIEWING,t:now};
  for(const k in m)if(now-m[k].t>12000)delete m[k];try{localStorage.setItem('cicla-viendo',JSON.stringify(m))}catch(e){}show(Object.values(m).filter(x=>x.id===VIEWING).length)}
setInterval(presence,5000);

/* ---------- UI helpers ---------- */
function toast(t){const el=$('#toast');el.textContent=t;el.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>el.hidden=true,2800)}
const pill=st=>`<span class="pill ${ST[st]?.[1]||'p-mut'}">${ST[st]?.[0]||st}</span>`;
function steps(e,mini){const p=stOf(e);const alt=REUS.includes(p)?RFLOW:(DESTR.includes(p)||p==='DEST_VB')?XFLOW:null;
  if(alt){const last=alt.length-1,k0=alt.findIndex(f=>f[1]===p),i=k0===last?alt.length:k0;
    if(mini)return `<span class="mini">${alt.map((f,k)=>`<b class="${k<i?'d':k===i?'c':''}"></b>`).join('')}</span>`;
    return `<div class="steps">${alt.map((f,k)=>`<div class="st ${k<i?'done':k===i?'cur':''}"><i>${k<i?'✓':k+1}</i><span>${f[0]}</span></div>`).join('')}</div>`}
  if(DON.includes(p)){const i=p==='DONADO'?3:DFLOW.findIndex(f=>f[1]===p);
    if(mini)return `<span class="mini">${DFLOW.map((f,k)=>`<b class="${k<i?'d':k===i?'c':''}"></b>`).join('')}</span>`;
    return `<div class="steps">${DFLOW.map((f,k)=>`<div class="st ${k<i?'done':k===i?'cur':''}"><i>${k<i?'✓':k+1}</i><span>${f[0]}</span></div>`).join('')}</div>`}
  let i=flowIdx(p);if(p==='ENTREGADO')i=FLOW.length;
  if(mini)return `<span class="mini" title="${ST[p]?.[0]}">${FLOW.map((f,k)=>`<b class="${k<i?'d':k===i?'c':''}"></b>`).join('')}</span>`;
  return `<div class="steps">${FLOW.map((f,k)=>`<div class="st ${k<i?'done':k===i?'cur':''}"><i>${k<i?'✓':k+1}</i><span>${f[0]}</span></div>`).join('')}</div>`}
const eqName=e=>`${tipo(e)!=='Escritorio'?tipo(e)+' ':''}${e.MARCA} ${e.MODELO}`;
const eqLine=e=>`<b>${esc(e.ID_ACTIVO)}</b> · ${esc(eqName(e))}<div class="note">${esc(e.CLINICA)} · ${esc(e.SERVICIO)} ${esc(e.UBICACION)}</div>`;
const TIP={Asignado:'p-ok','Pendiente de devolución':'p-bad','En almacén':'p-info',Devuelto:'p-mut',Baja:'p-mut','Baja · CICLO':'p-sd','Baja (extravío)':'p-bad'};
const tpill=s=>`<span class="pill ${TIP[s]||'p-mut'}">${s}</span>`;
const CST={'Firmada':'p-ok','Pendiente de firma':'p-warn','Histórica':'p-mut','Cancelada (reemplazada antes de firmar)':'p-mut','Constancia de no adeudo':'p-sd','Devolución parcial':'p-warn'};
const cpill=s=>`<span class="pill ${CST[s]||'p-mut'}">${s}</span>`;
function hbars(rows,opt={}){const mx=Math.max(1,...rows.map(r=>sum(r.v)));return `<div class="bars">${rows.map(r=>`<div class="bar" style="grid-template-columns:${opt.lw||150}px minmax(0,1fr) ${opt.vw||60}px"><span>${esc(r.l)}</span><div class="stack">${r.v.map((v,i)=>`<div style="width:${100*v/mx}%;background:${(opt.c||['var(--sd)'])[i]}" title="${esc(r.l)}: ${opt.fmt?opt.fmt(v):v}"></div>`).join('')}</div><b class="mono" style="text-align:right">${opt.fmt?opt.fmt(sum(r.v)):sum(r.v)}</b></div>`).join('')}</div>`}
function gauge(segs,total,center,sub,needle){const cx=150,cy=140,r=110,sw=26;const P=f=>{const a=Math.PI*(1-Math.min(1,Math.max(0,f)));return[cx+r*Math.cos(a),cy-r*Math.sin(a)]};
  const arc=(f0,f1,col)=>{if(f1-f0<=0.0005)return'';const[x0,y0]=P(f0),[x1,y1]=P(f1);return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="${col}" stroke-width="${sw}"/>`};
  let acc=0;const paths=segs.map(s=>{const f0=acc/total;acc+=s.v;return arc(f0,acc/total,s.c)}).join('');
  const[nx,ny]=P(Math.min(1,needle??acc/total));
  return `<svg viewBox="0 0 300 205" role="img" aria-label="${esc(center)}">${arc(0,1,'var(--surface2)')}${paths}
   <line x1="${cx}" y1="${cy}" x2="${(cx+(nx-cx)*.62).toFixed(1)}" y2="${(cy+(ny-cy)*.62).toFixed(1)}" stroke="var(--fg)" stroke-width="3" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="7" fill="var(--fg)"/>
   <text x="${cx-r}" y="${cy+20}" font-size="10" text-anchor="middle">0%</text><text x="${cx+r}" y="${cy+20}" font-size="10" text-anchor="middle">100%</text>
   <text x="${cx}" y="${cy+38}" font-size="26" font-weight="700" text-anchor="middle" style="fill:var(--fg);font-family:var(--f-num)">${esc(center)}</text>
   <text x="${cx}" y="${cy+57}" font-size="11" text-anchor="middle">${esc(sub)}</text></svg>`}
const legend=items=>`<div class="legend">${items.map(([c,l])=>`<span><i style="background:${c}"></i>${l}</span>`).join('')}</div>`;

/* ---------- Navegación ---------- */
const N_PEND=['pend','Mis pendientes'],N_EQ=['inventario','Equipos'],N_SAL=['salidas','Salidas sin venta'],N_PAN=['panel','Panel'],N_REG=['reglas','Reglas'],N_VENT=['seguimiento','Ventas'];
const NAVS={
 admin:[N_PEND,['plan','Plan anual'],N_EQ,['bazar','Bazar'],N_SAL,N_PAN,['reportes','Reportes'],N_REG,['viaje','Viaje del usuario'],['correos','Correos']],
 ing:[N_PEND,['misequipos','Equipos']],af:[N_PEND,N_EQ,N_SAL,N_PAN,['reportes','Reportes']],ingr:[N_PEND,N_VENT],fac:[N_PEND,N_VENT],fis:[N_PEND,['donacion','Donaciones']],dir:[N_PAN,['reportes','Reportes'],['plan','Plan anual'],['viaje','Viaje del usuario']],
 com:[['bazar','Bazar'],['compras','Mis compras'],['cuenta','Mi cuenta']]};
/* pantallas de trabajo que no están en el menú: a qué entrada pertenecen */
const PARENT={ingeniero:'pend',facturacion:'pend',fiscal:'pend',alertas:'pend',reuso:'salidas',donacion:'salidas',destruccion:'salidas',config:'reglas',ingenieros:'reglas',correosCfg:'reglas',cuentas:'reglas',clinicas:'inventario',seguimiento:'inventario'};
const curRole=()=>ING()?'ing':AREA()||'admin';
const MODV={ti:['ti','carta'],venta:['panel','recorrido','misequipos','ingenieros','clinicas','inventario','ingeniero','seguimiento','compra','facturacion','destruccion','donacion','fiscal','config','hgestion','hbazar','correos']};
const MODTAG={venta:['VENTA DE EQUIPO DE CLÍNICAS','Equipo de cómputo de las clínicas que cumplió su vida útil: venta local, destrucción o donación.'],ti:['INVENTARIO DE SISTEMAS','Equipo asignado a cada colaborador y su carta responsiva consolidada (SGC-N4-347).']};
const HMV=[];
const pendOf=(type)=>S.reqs.filter(r=>r.state==='Pendiente'&&(Array.isArray(type)?type.includes(r.type):r.type===type)).length;
function counts(){return{pend:curRole()==='admin'||curRole()==='dir'?null:tasks().n,alertas:alerts().filter(x=>x.l!=='info').length,
  misequipos:ING()?S.items.filter(e=>mine(e)&&!e.p&&soon(e)).length:null,
  ingeniero:S.items.filter(e=>mine(e)&&((!e.p&&soon(e))||['CONFIRMADO','AGENDA','ENTREGA','DONACION'].includes(e.p))).length,seguimiento:S.items.filter(e=>e.p&&!['ENTREGADO',...DESTR].includes(e.p)).length,
  hnotif:S.notifs.filter(n=>n.d===S.today).length,donacion:S.items.filter(e=>['DONACION','DONADO_FACT'].includes(e.p)).length,
  ti:S.ast.filter(tiSoon).length,
  facturacion:pendOf('FACTURA'),fiscal:pendOf('REVFIS'),correos:S.mails.filter(m=>m.d===S.today).length}}

function renderNav(){const c=counts(),L=NAVS[curRole()],act=L.some(n=>n[0]===S.view)?S.view:PARENT[S.view];
  $('#nav').innerHTML=L.map(n=>n[0]==='h'?`<h6 class="${n[2]||''}">${n[1]}</h6>`:`<button data-v="${n[0]}" class="${HMV.includes(n[0])?'hmb ':''}${act===n[0]?'on':''}">${n[1]}${n[0]==='pend'&&c.pend?`<span class="cnt hot">${c.pend}</span>`:''}</button>`).join('')}
function go(v){S.mod='venta';S.view=v;save();render();window.scrollTo(0,0)}
function setMod(m){S.mod=m;S.view=m==='ti'?'ti':'panel';closeDrawer();save();render();window.scrollTo(0,0)}
function render(){const rl=ING()?'ing':AREA();S.mod='venta';if(rl){if(!ROLE_V[rl].includes(S.view))S.view=ROLE_V[rl][0]}else if(MODV.ti.includes(S.view)||!VIEWS[S.view])S.view='pend';document.body.classList.toggle('rol-ing',!!rl);document.body.classList.toggle('rol-com',curRole()==='com');document.body.classList.toggle('no-adm',curRole()!=='admin');paintViewAs();
  if(!S.mod)S.mod=MODV.ti.includes(S.view)?'ti':'venta';$('#today').textContent=fd(S.today);document.body.classList.toggle('mod-ti',S.mod==='ti');$$('#mods [data-modulo]').forEach(b=>{const on=b.dataset.modulo===S.mod;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on))});renderNav();const f=VIEWS[S.view]||VIEWS.pend;const inNav=NAVS[curRole()].some(n=>n[0]===S.view),bk=!inNav&&PARENT[S.view]&&NAVS[curRole()].find(n=>n[0]===PARENT[S.view]);
  $('#main').innerHTML=(bk?`<button class="back" data-v="${bk[0]}">← ${bk[1]}</button>`:'')+f();after[S.view]?.();paintGreet()}
const after={},VIEWS={};

/* ================= MIS PENDIENTES ================= */
/* Lista de tareas del rol: grupos [{t,items:[{e|title,sub,what,days,late,btn,act}]}] */
function tasksFor(r,all){const G=[],add=(t,items,info)=>{if(items.length)G.push({t,info:!!info,items:items.sort((a,b)=>(b.late-a.late)||(b.days-a.days))})};
  const rq=(type,t,btn,act,what)=>add(t,S.reqs.filter(q=>q.state==='Pendiente'&&q.type===type&&S.items[q.eq]).map(q=>{const e=S.items[q.eq];return{e,what:typeof what==='function'?what(e,q):what,days:reqDays(q),late:!slaOk(q),meta:slaOf(q),btn,act:act==='req'?{req:q.id}:act,extra:q.amount!=null?money2(q.amount):''}}));
  if(r==='ing'){const my=S.items.filter(e=>all||mine(e)),K=C();
    const byC={};my.filter(prevAlert).forEach(e=>(byC[e.CLINICA]??=[]).push(e));
    add('Alerta preventiva · equipos por sustituir',Object.values(byC).flat().sort((a,b)=>due(a)<due(b)?-1:1).slice(0,12).map(e=>({e,what:`${faseDe(e)?'Fase '+faseDe(e).k+' del plan · ':''}${almacen(e)?'Almacenado · ':''}${baseSt(e)==='VENCIDO'?`Su procesador cumplió 5 años (${fd(due(e))}). ¿Ya llegó el equipo nuevo?`:`Su procesador cumple 5 años el ${fd(due(e))}. Cuando llegue el equipo nuevo, confírmalo aquí`}`,days:0,late:false,btn:'Ya llegó el reemplazo',act:{arr:e._i}})),true);
    add('Falta diagnóstico',my.filter(e=>e.p==='CONFIRMADO').map(e=>{const t=sisTask(e);return{e,what:e.dxQ?`Activo Fijo pregunta: ${e.dxQ}`:'Revisa el equipo y llena el diagnóstico',days:t.days,late:!t.ok,meta:K.sla.SIS,btn:'Diagnosticar',act:{dx:e._i}}}));
    add('Entregas por agendar',my.filter(e=>e.p==='AGENDA').map(e=>{const q=curReq(e);return{e,what:`Pagado, facturado y con salida autorizada por Activo Fijo. Agenda la entrega con ${String(e.buyer||'').split(' · ')[0]}`,days:q?reqDays(q):0,late:q?!slaOk(q):false,meta:K.sla.SIS,btn:'Agendar',act:{eng:e.CLINICA}}}));
    add('Entregas agendadas',my.filter(e=>e.p==='ENTREGA').map(e=>({e,what:`Cita el ${fd(e.cita?.d)} a las ${e.cita?.h||''} con ${String(e.buyer||'').split(' · ')[0]}`,days:e.cita?Math.max(0,diff(e.cita.d,S.today)):0,late:!!e.cita&&e.cita.d<S.today,btn:'Registrar entrega',act:{del:e._i}})));
    add('Donaciones por entregar',my.filter(e=>e.p==='DONACION').map(e=>({e,what:`Entregar a ${e.don?.org||'la donataria'} el ${fd(e.don?.d)}`,days:0,late:!!e.don?.d&&e.don.d<S.today,btn:'Entregar',act:{don:e._i}})));
    add('Reasignaciones por hacer',my.filter(e=>e.p==='REUSO').map(e=>({e,what:`Aprobado. Mueve el equipo a ${e.sal?.area||'su nueva área'} y registra quién lo recibe`,days:0,late:false,btn:'Registrar reasignación',act:{reu:e._i}})));
    add('Destrucciones por recoger',my.filter(e=>e.p==='DESTRUCCION').map(e=>({e,what:'Aprobado para destrucción. Pide la recolección al proveedor',days:e.destD?Math.max(0,diff(e.destD,S.today)):0,late:!!e.destD&&diff(e.destD,S.today)>30,meta:30,btn:'Pedir recolección',act:{rec:e._i}})));
    add('Certificados por subir',my.filter(e=>e.p==='RECOLECCION').map(e=>({e,what:'Ya se recolectó. Sube el certificado de destrucción para cerrar',days:0,late:false,btn:'Subir certificado',act:{cert:e._i}})))}
  if(r==='af'){rq('SALIDA','Salidas de equipo vendido por autorizar','Revisar factura','req',e=>`Facturación ya emitió la factura de ${e.sale?.folio||'la venta'}. Revísala y autoriza la salida`);rq('VB','Salidas por aprobar','Revisar','req',e=>e.sal?.tipo==='REUSO'?`Sistemas propone reutilizarlo en ${e.sal.area}`:'Sistemas propone destruirlo: no enciende');rq('PRECIO','Precios por definir','Definir precio','req','Revisa el diagnóstico y define el precio');rq('DECISION','Equipos sin venta','Decidir','req',e=>`Lleva ${e.pub?diff(e.pub,S.today):15} días publicado sin venta. Decide qué sigue`);rq('DONFACT','Donaciones por documentar','Subir documentos','req',e=>`Sube la factura de ${e.don?.org||'la donataria'} y el acta de recepción`);}
  if(r==='ingr')rq('DEPOSITO','Depósitos por validar','Validar depósito','req',e=>`Revisa el váucher de ${String(e.buyer||'').split(' · ')[0]} y confirma el depósito`);
  if(r==='fac')rq('FACTURA','Ventas por facturar','Adjuntar CFDI',{v:'facturacion'},e=>`Emite el CFDI de ${e.sale?.folio||'la venta'} y adjúntalo`);
  if(r==='fis')rq('REVFIS','Donaciones por revisar','Revisar',{v:'fiscal'},e=>`Revisa la factura de ${e.don?.org||'la donataria'}`);
  if(presenta()){const dc=S.demoClin||demoEq()?.CLINICA;G.forEach(g=>g.items=g.items.filter(x=>x.e?enDemo(x.e):(x.act?.eng||x.act?.clin)===dc));for(let i=G.length-1;i>=0;i--)if(!G[i].items.length)G.splice(i,1)}
  G.sort((a,b)=>a.info-b.info);const flat=G.flatMap(g=>g.items),todo=G.filter(g=>!g.info).flatMap(g=>g.items);return{G,flat,n:todo.length,late:todo.filter(x=>x.late).length}}
const tasks=()=>tasksFor(curRole());
function taskCard(x,i){const d=x.days>0?`<span class="pill ${x.late?'p-bad':'p-mut'}">${x.late?'Va tarde · ':''}${x.days} día${x.days===1?'':'s'}${x.meta&&x.late?`, debían ser ${x.meta}`:''}</span>`:(x.late?'<span class="pill p-bad">Va tarde</span>':'');
  return `<div class="tk ${x.late?'late':''}"><div class="tk-m">${x.e?eqLine(x.e):`<b>${esc(x.title)}</b><div class="note">${esc(x.sub||'')}</div>`}</div><div class="tk-w">${esc(x.what)}${x.extra?` · <b>${esc(x.extra)}</b>`:''}<div class="tk-d">${d}</div></div><button class="btn p" data-tk="${i}">${esc(x.btn)}</button></div>`}
/* Demo en vivo: deja un equipo listo para seguirlo en todos los perfiles, del diagnóstico a la entrega. */
function demoEq(){const id=S.demoEq;return id?S.items.find(e=>e.ID_ACTIVO===id)||null:null}
function prepDemo(){const dc=S.demoClin,g=dc?engList().find(x=>x.clinicas.includes(dc)):engList().find(x=>x.clinicas.length&&x.nombre)||engList()[0];if(!g){toast(dc?'La clínica del demo no tiene ingeniero: asígnala en Reglas › Ingenieros':'Primero asigna clínicas a un ingeniero en Reglas');return}
  const pool=S.items.filter(e=>(dc?e.CLINICA===dc:g.clinicas.includes(e.CLINICA))&&/CPU|ESCRITORIO|LAPTOP|PC/i.test(e.TIPO_EQUIPO||'CPU'));
  const e=demoEq()&&(dc?demoEq().CLINICA===dc:g.clinicas.includes(demoEq().CLINICA))?demoEq():(pool.find(e=>!e.p&&baseSt(e)==='VENCIDO')||pool.find(e=>!e.p)||pool[0]);if(!e){toast('No encontré un equipo en las clínicas de '+g.nombre);return}
  ['dx','price','pub','buyer','pay','fac','destD'].forEach(k=>e[k]=null);['buyerId','sale','cita','survey','rounds','don','auc','sal'].forEach(k=>delete e[k]);
  e.hist=[];e.p='CONFIRMADO';H(e,'Reemplazo confirmado: equipos nuevos recibidos en clínica','SIS');
  S.reqs=S.reqs.filter(r=>r.eq!==e._i);S.demoEq=e.ID_ACTIVO;
  const u=cuentaPrueba();if(u){u.ciudad=e.MUNICIPIO;u.clinica=''}
  save();render();toast('Equipo del demo listo: '+e.ID_ACTIVO)}
/* Demo: llena el Bazar de las ciudades con más clínicas con equipos de ejemplo (sin correos). No toca la clínica del demo. */
function bazarEjemplos(){const dc=S.demoClin||demoEq()?.CLINICA,cnt={};S.items.forEach(e=>{const m=String(e.MUNICIPIO||'').trim();if(m)(cnt[m]??=new Set()).add(e.CLINICA)});
  const cities=Object.keys(cnt).sort((a,b)=>cnt[b].size-cnt[a].size||a.localeCompare(b)).slice(0,8);let n=0;MUTE++;
  try{cities.forEach((city,ci)=>{const has=S.items.filter(e=>enVenta(e)&&String(e.MUNICIPIO||'').trim()===city).length;
    const cand=S.items.filter(e=>!e.p&&String(e.MUNICIPIO||'').trim()===city&&e.CLINICA!==dc&&e.ID_ACTIVO!==S.demoEq&&baseSt(e)!=='VIGENTE').sort((a,b)=>due(a)<due(b)?-1:1);
    cand.slice(0,Math.max(0,6-has)).forEach((e,i)=>{const keep=S.today;S.today=addD(keep,-[0,1,2,3,9,11][i%6]);
      const dx={...DEFDX,acc:[...ACC_OF(tipo(e))],foto:FOTO_EJ,estetica:['A','A','B','A','B','C'][i%6]};e.dx=dx;e.price={...priceCalc(e,dx)};e.price.aut=Math.round(e.price.sug);
      H(e,'Reemplazo confirmado: equipos nuevos recibidos en clínica','SIS');H(e,`Diagnóstico registrado · destino venta · sugerido ${money(e.price.sug)}`,'SIS');e.p='PUBLICADO';e.pub=S.today;H(e,'Precio autorizado por Activo Fijo y publicado en el Bazar de CICLO','AF');
      if(i%6===4){S.today=addD(S.today,7);e.price.aut=r50(e.price.aut*.8);e.price.adj=true;e.pub=S.today;e.rounds=1;H(e,`Sin venta en 7 días · ronda 1: Activo Fijo bajó el precio 20 % (${money(e.price.aut)})`,'AF')}
      if(i%6===5&&ci<3){S.today=addD(S.today,9);e.rounds=2;startAuction(e,e.price.aut*.8*C().subastaMin)}
      S.today=keep;n++})})}finally{MUTE--}
  save();render();toast(n?`Listo: ${n} equipos de ejemplo en el Bazar de ${cities.length} ciudades`:'El Bazar de cada ciudad ya tiene equipos de ejemplo')}
const presenta=()=>!!S.presenta&&!!(demoEq()||S.demoClin);
const enDemo=e=>!!e&&(e.ID_ACTIVO===S.demoEq);
function comoPerfil(k){const e=demoEq();S.dxId=null;
  if(k==='ing'){const g=e&&engOf(e)||engList()[0];if(g)setRole('ing',g.id);else setRole('admin');if(e){S.engClinic=e.CLINICA;go('ingeniero')}}
  else if(k==='com'){const u=cuentaPrueba();if(u&&e){u.ciudad=e.MUNICIPIO}if(u)setSes(u.id);setRole('com');go('bazar')}
  else if(ROLES[k])setRole(k);else setRole('admin');try{history.replaceState(null,'',location.pathname)}catch(x){}}
function demoLinks(){const base=(GAS&&window.A360_URL)||location.href.split('?')[0].split('#')[0];
  return [['ing','Ingeniero'],['af','Activo Fijo'],['com','Comprador'],['ingr','Ingresos'],['fac','Facturación'],['admin','Administrador']].map(([k,t])=>`<a class="btn sm" style="text-decoration:none;color:inherit" href="${esc(base+'?como='+k)}" target="_blank" rel="noopener" data-como="${k}">${t} ↗</a>`).join('')}
function demoCard(){const e=demoEq(),g=e&&engOf(e);
  return `<div class="card" style="margin-bottom:14px"><div class="row"><div style="flex:1 1 320px"><h2>Demo en vivo</h2>${e?`<p class="note" style="margin:6px 0 0"><b class="mono">${esc(e.ID_ACTIVO)}</b> · ${esc(eqName(e))} · ${esc(tCase(e.CLINICA))} · etapa: <b>${esc((FLOW.find(f=>f[1]===e.p)||[e.p||'Sin iniciar'])[0])}</b><br>Ingeniero: <b>${esc(g?tCase(g.nombre||'Sin nombre')+' · '+engLabel(g):'Administrador › Todas las clínicas')}</b> · Comprador: <b class="mono">${esc(PRUEBA.email)}</b> (ya está en ${esc(tCase(String(e.MUNICIPIO||'').trim()))})</p>`:'<p class="note" style="margin:6px 0 0">Deja un equipo listo para diagnosticar y síguelo en cada perfil, con una pestaña por área.</p>'}</div>
  <button class="btn p" id="prepDemo">${e?'Reiniciar equipo del demo':'Preparar equipo del demo'}</button></div>
   <div class="row" style="gap:10px;flex-wrap:wrap;margin-top:12px;align-items:flex-end"><div class="fld" style="min-width:260px"><label for="demoClin">Clínica del demo</label><select id="demoClin"><option value="">La del primer ingeniero</option>${[...new Set(S.items.map(x=>x.CLINICA))].sort().map(c=>`<option value="${esc(c)}" ${c===S.demoClin?'selected':''}>${esc(tCase(c))}${engList().some(g=>g.clinicas.includes(c))?'':' · sin ingeniero'}</option>`).join('')}</select></div>
   <label class="note" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="presenta" ${S.presenta?'checked':''}> Modo presentación: avisos y pendientes solo del equipo del demo</label>
   <button class="btn sm" id="bzEj">Cargar equipos de ejemplo en el Bazar</button></div>${e?`<p class="note" style="margin:12px 0 6px">Abre una pestaña por perfil (cada botón abre una nueva, ya en su perfil):</p><div class="row" style="gap:6px;flex-wrap:wrap">${demoLinks()}</div>`:''}</div>`}
VIEWS.pend=()=>{const r=curRole();
  if(r==='admin'){const L=[['ing',true],['af'],['ingr'],['fac'],['fis']].map(([k,all])=>({k,t:tasksFor(k,all)}));
    return `<div><h1>Mis pendientes</h1><p class="sub">Como administrador ves el resumen de todas las áreas. Para trabajar un pendiente, entra como el área que lo resuelve.</p></div>
    ${demoCard()}<div class="grid g3">${L.map(o=>`<div class="card"><div class="row"><h2>${o.k==='ing'?'Sistemas · ingenieros de clínica':ROLES[o.k]}</h2></div><div class="tk-n">${o.t.n}<small>pendiente${o.t.n===1?'':'s'}${o.t.late?` · <b style="color:var(--bad)">${o.t.late} va${o.t.late===1?'':'n'} tarde</b>`:''}</small></div>
      <div class="note">${o.t.G.map(g=>`${esc(g.t)}: ${g.items.length}`).join(' · ')||'Sin pendientes'}</div><div class="row" style="margin-top:10px"><button class="btn sm" data-as="${o.k}">Ver como ${o.k==='ing'?'ingeniero':ROLES[o.k]}</button>${o.k==='ing'?'<button class="btn sm" id="allClin" title="Incluye las clínicas que todavía no tienen ingeniero asignado">Todas las clínicas</button>':''}</div></div>`).join('')}</div>`}
  const T=tasks(),who=r==='ing'?engLabel(engCur()):ROLES[r];let i=0;
  const done=r==='ing'?[]:S.reqs.filter(q=>q.state!=='Pendiente'&&({af:['PRECIO','DECISION','DONFACT'],ingr:['DEPOSITO'],fac:['FACTURA'],fis:['REVFIS']}[r]||[]).includes(q.type)&&S.items[q.eq]).slice(0,10);
  return `<div><h1>Mis pendientes</h1><p class="sub">${esc(who)} · ${T.n?`Tienes ${T.n} pendiente${T.n===1?'':'s'}${T.late?`; ${T.late} va${T.late===1?'':'n'} tarde`:''}.`:'No tienes pendientes.'}</p></div>
  ${T.flat.length?T.G.map(g=>`<section class="tkg"><h2>${esc(g.t)} <span class="cnt">${g.items.length}</span>${g.info?'<span class="note" style="font-weight:400">Aviso, no cuenta como pendiente</span>':''}</h2>${g.items.map(x=>taskCard(x,i++)).join('')}</section>`).join(''):`<div class="card"><p style="margin:0">Todo al día. Puedes revisar el estado de cualquier equipo en <a href="#" data-v="${NAVS[r][1]?.[0]||'inventario'}">Equipos</a>.</p></div>`}
  ${done.length?`<details class="card tk-done"><summary>Ya resolví · últimos ${done.length}</summary>${done.map(q=>`<div class="tk-r" data-eq="${q.eq}"><span>${eqLine(S.items[q.eq])}</span><span class="note">${esc(RT[q.type].n)} · ${esc(q.state)} · ${esc(q.res||'')}</span></div>`).join('')}</details>`:''}`};
after.pend=()=>{const dcs=$('#demoClin');if(dcs)dcs.onchange=()=>{S.demoClin=dcs.value||null;save();render();toast(S.demoClin?'Clínica del demo: '+tCase(S.demoClin)+'. Ahora da clic en Preparar equipo del demo':'Se usará la clínica del primer ingeniero')};
  const pr=$('#presenta');if(pr)pr.onchange=()=>{S.presenta=pr.checked;save();render();toast(S.presenta?'Modo presentación encendido':'Modo presentación apagado')};
  const bz=$('#bzEj');if(bz)bz.onclick=()=>confirmBox('Publica en el Bazar equipos de ejemplo (hasta 6 por ciudad, en las 8 ciudades con más clínicas). No manda correos ni toca la clínica del demo.','Sí, cargar',bazarEjemplos);
  const pd=$('#prepDemo');if(pd)pd.onclick=()=>confirmBox(demoEq()?'Vuelve a poner el equipo del demo al inicio (por diagnosticar) y borra su venta.':'Prepara un equipo por diagnosticar para el demo y deja la cuenta de prueba en su ciudad.','Sí, preparar',prepDemo);$$('[data-as]').forEach(b=>b.onclick=()=>b.dataset.as==='ing'?setRole('ing',engList()[0]?.id):setRole(b.dataset.as));const ac=$('#allClin');if(ac)ac.onclick=()=>{S.role='admin';S.asEng=null;S.engClinic=null;go('ingeniero')};
  const F=curRole()==='admin'?[]:tasks().flat;
  $$('[data-tk]').forEach(b=>b.onclick=()=>{const a=F[+b.dataset.tk].act;if(a.req){openReq(a.req);return}if(a.reu!=null){fReuso(S.items[a.reu]);return}if(a.don!=null){fDonEnt(S.items[a.don]);return}if(a.rec!=null){fRecoleccion(S.items[a.rec]);return}if(a.cert!=null){fCert(S.items[a.cert]);return}if(a.eq!=null){openEq(a.eq);return}if(a.del!=null){openDelivery(a.del);return}if(a.clin){openClinic(a.clin);return}
    if(a.dx!=null){S.engClinic=S.items[a.dx].CLINICA;S.dxId=a.dx;if(S.dxDraft?.id!==a.dx)S.dxDraft=null;go('ingeniero');$('.dxc')?.scrollIntoView({block:'start'});return}
    if(a.eng){S.engClinic=a.eng;S.dxId=null;go('ingeniero');return}if(a.arr!=null){const e=S.items[a.arr];e.p='CONFIRMADO';H(e,'Reemplazo confirmado: llegó el equipo nuevo a la clínica','SIS');S.engClinic=e.CLINICA;S.dxId=e._i;S.dxDraft=null;save();go('ingeniero');$('.dxc')?.scrollIntoView({block:'start'});toast('Listo. Ahora haz el diagnóstico');return}if(a.tab)S.hmTab=a.tab;if(a.sal)S.salTab=a.sal;go(a.v)})};

/* ================= SALIDAS SIN VENTA y REGLAS (pantallas con pestañas) ================= */
function tabView(key,tabs,title,sub){const cur=tabs.some(t=>t[0]===S[key])?S[key]:(S[key]=tabs[0][0]);
  return `<div><h1>${title}</h1><p class="sub">${sub}</p></div><div class="tabs" id="tv-${key}">${tabs.map(t=>`<button data-tab="${t[0]}" class="${t[0]===cur?'on':''}">${t[1]}</button>`).join('')}</div><div class="tv-in">${VIEWS[cur]()}</div>`}
function tabAfter(key){$$(`#tv-${key} [data-tab]`).forEach(b=>b.onclick=()=>{S[key]=b.dataset.tab;save();render()});after[S[key]]?.()}
const SAL_T=[['reuso','Reutilización'],['donacion','Donación'],['destruccion','Destrucción']];
VIEWS.salidas=()=>tabView('salTab',SAL_T,'Salidas sin venta','Equipo que no se vendió o que no enciende. Cada salida se cierra con su documento.');
after.salidas=()=>tabAfter('salTab');
const REG_T=()=>[['config','Tabulador y plazos'],['ingenieros','Clínicas por ingeniero'],['correosCfg','Correos de notificación'],['cuentas','Cuentas de compradores']];
VIEWS.reglas=()=>tabView('regTab',REG_T(),'Reglas','Lo que define cómo se calcula el precio, los plazos de cada área y quién atiende cada clínica.');
after.reglas=()=>tabAfter('regTab');

/* ================= PANEL EJECUTIVO ================= */
function metrics(){
  const it=S.items,Y=S.today.slice(0,4),endY=Y+'-12-31';
  const yearItems=it.filter(e=>due(e)<=endY||SOLD.includes(e.p)||DESTR.includes(e.p)||DON.includes(e.p));
  const potencial=sum(yearItems,estExp);
  const meta=potencial*META;
  const sold=it.filter(e=>SOLD.includes(e.p));const recuperado=sum(sold,e=>e.pay?.amount||0);
  const proceso=sum(it.filter(e=>FROZEN.includes(e.p)),e=>e.pay?.amount||0)+sum(it.filter(e=>['PUBLICADO','SUBASTA'].includes(e.p)),e=>curPrice(e).v)+sum(it.filter(e=>e.p==='PRECIO'),e=>e.price.sug);
  const destr=it.filter(e=>DESTR.includes(e.p));const destFunc=destr.filter(e=>e.dx?.enciende==='si');
  const perdidoDest=sum(destFunc,e=>priceCalc(e,e.dx).sug);
  const sinSeg=it.filter(e=>!e.p&&baseSt(e)==='VENCIDO');const perdidoSinSeg=sum(sinSeg,estValue);
  const estanc=it.filter(sinVentaYa);const perdidoEst=sum(estanc,e=>e.price.aut);
  // red completa: escritorios que cumplen 5 años en el año
  const sd=sold.filter(e=>tipo(e)==='Escritorio');const avgDesk=sd.length>=5?sum(sd,e=>e.pay.amount)/sd.length:sum(it.filter(e=>tipo(e)==='Escritorio'),estValue)/Math.max(1,it.filter(e=>tipo(e)==='Escritorio').length); // precio real de venta promedio cuando ya hay historial
  const proj={};DATA.clinics.forEach(c=>{for(let k=1;k<=2;k++){const y=addY(c.acq,5*k).slice(0,4);proj[y]=(proj[y]||0)+c.pc}});
  const redY=proj[Y]||0,redY1=proj[+Y+1]||0;
  const cartasGen=sum(Object.values(S.cartas),L=>L.length);
  const don=it.filter(e=>DON.includes(e.p)),donados=it.filter(e=>e.p==='DONADO');
  const reus=[...sold,...donados];const kgReus=sum(reus,kgOf),kgDest=sum(destr,kgOf),tasaReus=reus.length/Math.max(1,reus.length+destr.length);
  const res=S.reqs.filter(r=>r.resD),slaPct=res.length?res.filter(slaOk).length/res.length:0,fuera=S.reqs.filter(r=>r.state==='Pendiente'&&!slaOk(r)).length;
  const surv=it.filter(e=>e.survey),sat=surv.length?sum(surv,e=>sum(e.survey.q)/3)/surv.length:0;
  return{don,donados,valDon:sum(donados,estValue),kgReus,kgDest,tasaReus,slaPct,fuera,res,surv,sat,Y,yearItems,potencial,meta,sold,recuperado,proceso,destr,destFunc,perdidoDest,sinSeg,perdidoSinSeg,estanc,perdidoEst,avgDesk,proj,redY,redY1,
    redPot:redY*avgDesk*C().aptos,redPot1:redY1*avgDesk*C().aptos,hhAhorro:sold.length*(HHM-HHA)+cartasGen*(HH_CARTA[0]-HH_CARTA[1]),hhAnual:redY1*C().aptos*(HHM-HHA),cartasGen};
}
const ICONS={"reuse": "<path d=\"M7 19H4.8a1.8 1.8 0 0 1-1.6-2.7L7.2 9\"/><path d=\"M11 19h8.2a1.8 1.8 0 0 0 1.6-2.7l-1.2-2.1\"/><path d=\"m14 16-3 3 3 3\"/><path d=\"M8.3 13.6 7.2 9 2.6 10.1\"/><path d=\"m9.3 5.6 1.1-1.9a1.8 1.8 0 0 1 3.1 0l3.9 6.8\"/><path d=\"m13.4 9.6 4.6 1.2 1.2-4.6\"/>", "coin": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M15 9.5a2.5 2.5 0 0 0-2.5-1.5h-1a2 2 0 0 0 0 4h1a2 2 0 0 1 0 4h-1A2.5 2.5 0 0 1 9 14.5\"/><path d=\"M12 6v2m0 8v2\"/>", "clock": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l3 2\"/>", "leaf": "<path d=\"M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z\"/><path d=\"M2 21c0-3 1.9-5.4 5.2-6.1C9.6 14.4 12 13 13 12\"/>"};
const ico=k=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`;
function heroTile(icon,col,label,val,ctx,frac,what){return `<div class="htile" style="--acc:${col}"><div class="hhead"><span class="hico">${ico(icon)}</span><span class="hlab">${label}</span></div><div class="hval">${val}</div><div class="hctx">${ctx}</div>${frac!=null?`<div class="hbar" role="img" aria-label="${Math.round(Math.min(1,frac)*100)} %"><i style="width:${Math.max(2,Math.min(100,frac*100))}%"></i></div>`:''}<div class="hwhat">${what}</div></div>`}
function miniTile(label,val,st,what){return `<div class="mtile"><div class="row" style="gap:6px"><span class="ml">${label}</span><span class="sp"></span>${st?`<span class="pill p-${st[0]}"><b aria-hidden="true">${st[1]}</b> ${st[2]}</span>`:''}</div><div class="mval">${val}</div><div class="mwhat">${what}</div></div>`}
VIEWS.panel=()=>{
  const M=metrics(),it=S.items,by=k=>it.filter(e=>stOf(e)===k).length;
  const nY=M.yearItems.length,nSold=M.sold.length,nDest=M.destr.length,nProc=M.yearItems.filter(e=>e.p&&!SOLD.includes(e.p)&&!DESTR.includes(e.p)&&e.p!=='DONADO').length;
  const pct=M.meta?M.recuperado/M.meta:0,nReu=it.filter(e=>e.p==='REUSADO').length,nVida=M.sold.length+M.donados.length+nReu;
  // proyección red
  const yrs=[0,1,2,3,4,5].map(k=>String(+M.Y+k));const nice=Math.ceil(Math.max(...yrs.map(y=>M.proj[y]||0))/500)*500||500;const W=560,Hh=190,bw=60,gap=(W-40-bw*6)/5;
  const svg=`<svg viewBox="0 0 ${W} ${Hh+42}" style="width:100%;height:auto" role="img" aria-label="Proyección de sustitución por año">
   ${[0,.5,1].map(t=>`<line x1="30" x2="${W}" y1="${10+Hh*(1-t)}" y2="${10+Hh*(1-t)}" stroke="var(--line)"/><text x="26" y="${14+Hh*(1-t)}" font-size="10" text-anchor="end">${(nice*t).toLocaleString('es-MX')}</text>`).join('')}
   ${yrs.map((y,i)=>{const v=M.proj[y]||0,h=Hh*v/nice,x=40+i*(bw+gap);return `<rect x="${x}" y="${10+Hh-h}" width="${bw}" height="${h}" rx="4" fill="${i===0?'var(--hm)':'var(--sd)'}"/><text x="${x+bw/2}" y="${4+Hh-h}" font-size="11" text-anchor="middle" style="fill:var(--fg);font-weight:600">${v.toLocaleString('es-MX')}</text><text x="${x+bw/2}" y="${Hh+26}" font-size="11" text-anchor="middle">${y}</text><text x="${x+bw/2}" y="${Hh+40}" font-size="9.5" text-anchor="middle">${kmoney(v*M.avgDesk*C().aptos)}</text>`}).join('')}</svg>`;
  // destruido por mes
  const months=[5,4,3,2,1,0].map(k=>{const d=pd(S.today);d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-k);return iso(d).slice(0,7)});
  const dm=months.map(m=>{const l=M.destr.filter(e=>(e.destD||'').startsWith(m));return{l:MES[+m.slice(5)-1]+' '+m.slice(0,4),v:[l.filter(e=>e.dx?.enciende!=='si').length,l.filter(e=>e.dx?.enciende==='si').length]}});
  const lost=[{l:'Destruidos estando funcionales',v:[M.perdidoDest]},{l:'Cumplieron vida útil sin seguimiento',v:[M.perdidoSinSeg]},{l:'En Bazar sin venta en su plazo',v:[M.perdidoEst]}];
  const lostT=M.perdidoDest+M.perdidoSinSeg+M.perdidoEst;
  const pend=['AF','ING','FAC','SIS','FIS'].map(a=>{const rs=S.reqs.filter(r=>r.state==='Pendiente'&&RT[r.type].a===a);return{a,n:rs.length,avg:rs.length?sum(rs,r=>diff(r.created,S.today))/rs.length:0,rem:sum(rs,r=>r.rem),esc:rs.filter(r=>r.esc).length}});
  return `<div class="row"><div><h1>Panel</h1><p class="sub">Recuperación de valor de equipo de cómputo sustituido · ${new Set(S.items.map(e=>e.CLINICA)).size} clínicas en el inventario · ${M.Y}</p></div><span class="sp"></span><button class="btn p" data-rep>Exportar reporte de trazabilidad</button></div>
  <p class="sub" style="margin:-6px 0 0">Lo más importante en 30 segundos: cuántos equipos dejan de destruirse, lo que se recupera, el tiempo que se libera y el impacto ambiental.</p>
  ${roiCard()}
  <div class="hero">
   ${heroTile('reuse','var(--sd)','Equipos con segunda vida',nVida,`de ${nY} que cumplen vida útil en ${M.Y}`,nVida/Math.max(nY,1),`${M.sold.length} vendidos a colaboradores, ${M.donados.length} donados y ${nReu} ${nReu===1?'reutilizado':'reutilizados'} en su clínica, en lugar de destruirse.`)}
   ${heroTile('coin','var(--amber)','Recuperado por venta',money(M.recuperado),`${Math.round(pct*100)} % de la meta ${M.Y} (${money(M.meta)})`,pct,'Lo que pagaron los colaboradores por equipo que antes se destruía sin recuperar nada.')}
   ${heroTile('clock','var(--info)','Horas de trabajo liberadas',Math.round(M.hhAhorro).toLocaleString('es-MX')+' h',`≈ ${Math.round(M.hhAhorro/8)} jornadas de 8 horas`,null,`Tiempo que ya no se va en Excel, correos, impresiones y seguimiento manual (${(HHM-HHA).toFixed(1)} h menos por venta).`)}
   ${heroTile('leaf','var(--ok)','Residuo electrónico evitado',Math.round(M.kgReus).toLocaleString('es-MX')+' kg',`${Math.round(M.tasaReus*100)} % del equipo se reutiliza`,M.tasaReus,'Peso del equipo vendido o donado que no terminó en destrucción.')}
  </div>
  <div class="grid g2">
   <div class="card gauge"><h2 style="align-self:flex-start">Recuperación ${M.Y} vs meta</h2>${gauge([{v:M.recuperado,c:'var(--sd)'},{v:Math.min(M.proceso,Math.max(0,M.meta-M.recuperado)),c:'var(--amber)'}],Math.max(M.meta,1),(pct*100).toFixed(0)+'%',`${money(M.recuperado)} de ${money(M.meta)}`,pct)}
    ${legend([['var(--sd)','Recuperado'],['var(--amber)','En proceso'],['var(--surface2)','Por recuperar']])}</div>
   <div class="card gauge"><h2 style="align-self:flex-start">Equipos dispuestos ${M.Y}</h2>${gauge([{v:nSold,c:'var(--sd)'},{v:M.donados.length,c:'var(--info)'},{v:nDest,c:'var(--bad)'},{v:nProc,c:'var(--hm)'}],Math.max(nY,1),Math.round(100*(nSold+nDest+M.donados.length)/Math.max(nY,1))+'%',`${nSold} vendidos · ${M.donados.length} donados · ${nDest} destruidos de ${nY}`,(nSold+nDest+M.donados.length)/Math.max(nY,1))}
    ${legend([['var(--sd)','Vendidos'],['var(--info)','Donados'],['var(--bad)','Destruidos'],['var(--hm)','En proceso'],['var(--surface2)','Pendientes']])}</div>
  </div>
  <details class="more" id="panmore" ${S.panMore?'open':''}><summary><b>Más indicadores</b><span class="note">tiempos por área, dinero no recuperado, horas por venta, inventario por etapa y proyección</span></summary><div class="more-b">
  ${(()=>{const a=alerts(),u=a.filter(x=>x.l!=="info");return u.length?`<div class="card alist"><div class="row" style="padding:6px 0 4px"><h2>Alertas de hoy</h2><span class="pill p-bad">${a.filter(x=>x.l==="bad").length} urgentes</span><span class="pill p-warn">${a.filter(x=>x.l==="warn").length} por atender</span><span class="sp"></span><button class="btn sm" data-go="alertas">Ver todas</button></div>${a.map((x,i)=>[x,i]).filter(([x])=>x.l!=="info").slice(0,4).map(([x,i])=>alertRow(x,i)).join("")}</div>`:""})()}
  <h2 class="sech">Así va la operación</h2>
  <div class="minis">
   ${miniTile('Tiempos cumplidos',Math.round(M.slaPct*100)+' %',M.slaPct>=.8?['ok','✓','En meta']:['warn','!','Atención'],`Solicitudes resueltas dentro del tiempo acordado. ${M.fuera} van tarde hoy.`)}
   ${miniTile('En proceso de venta',S.items.filter(e=>['PRECIO','PUBLICADO','SUBASTA',...FROZEN].includes(e.p)).length+' equipos',null,`En precio, publicados o apartados en firma y pago · ${money(M.proceso)}.`)}
   ${miniTile('Satisfacción',M.sat.toFixed(1)+' / 5',M.sat>=4?['ok','✓','Buena']:['warn','!','Revisar'],`Encuesta de 3 preguntas al recibir el equipo · ${M.surv.length} respuestas.`)}
   ${miniTile('Sin seguimiento',M.sinSeg.length,M.sinSeg.length?['bad','!','Actuar']:['ok','✓','Al día'],'Cumplieron su vida útil y nadie ha iniciado el proceso.')}
   ${miniTile('Destruidos',nDest,M.destFunc.length?['warn','!',M.destFunc.length+' funcionaban']:null,`Sin valor de venta, con certificado. Los que funcionaban se pudieron vender (${money(M.perdidoDest)}).`)}
   ${miniTile('Valor no recuperado',money(lostT),null,'Equipo funcional destruido, sin seguimiento o detenido en el Bazar.')}
   ${miniTile('Donados',M.donados.length,null,`A donatarias autorizadas · ${M.don.length-M.donados.length} en proceso.`)}
   ${miniTile(`Expectativa ${+M.Y+1}`,kmoney(M.redPot1),null,`${M.redY1.toLocaleString('es-MX')} escritorios cumplen 5 años; se estima vender ${Math.round(C().aptos*100)} % a ${money(M.avgDesk)} en promedio.`)}
  </div>
  <div class="grid g2">
   <div class="card"><h2>Dinero que no se está recuperando</h2><p class="note">Valor de venta estimado que se pierde al destruir equipo funcional, al no dar seguimiento o que se queda detenido en el Bazar sin decisión.</p>
    ${hbars(lost,{lw:210,vw:90,fmt:money,c:['var(--bad)']})}
    <div style="margin-top:14px;border-top:1px solid var(--line);padding-top:12px"><h3>Si se destruyera todo (sin venta)</h3><p class="note" style="margin:4px 0 8px">Comparación sobre el valor potencial de ${M.Y}.</p>
    ${hbars([{l:'Destruir todo',v:[0,0,M.potencial]},{l:'Con CICLO',v:[M.recuperado,M.proceso,Math.max(0,M.potencial-M.recuperado-M.proceso)]}],{lw:110,vw:90,fmt:money,c:['var(--sd)','var(--amber)','var(--bad)']})}
    ${legend([['var(--sd)','Recuperado'],['var(--amber)','En proceso'],['var(--bad)','No recuperado']])}</div></div>
   <div class="card"><h2>Destruido por mes</h2><p class="note">Equipos enviados a destrucción certificada. En rojo, los que funcionaban y pudieron venderse.</p>
    ${hbars(dm,{lw:80,vw:40,c:['var(--muted)','var(--bad)']})}${legend([['var(--muted)','No funcional'],['var(--bad)','Funcional (valor perdido)']])}
    <p class="note" style="margin-top:10px">${M.destr.filter(e=>e.p==='DESTRUIDO').length} con certificado · ${M.destr.filter(e=>e.dx?.comp?.length).length} con recuperación de componentes · valor perdido ${money(M.perdidoDest)}</p></div>
  </div>
  <div class="grid g2">
   <div class="card"><h2>Horas-hombre por equipo vendido</h2><p class="note">Proceso manual actual contra CICLO. Proyección ${+M.Y+1}: <b>${Math.round(M.hhAnual).toLocaleString('es-MX')} h</b> ahorradas en la red.</p>
    ${hbars([{l:'Proceso actual',v:[HHM]},{l:'CICLO',v:[HHA]}],{lw:110,vw:60,fmt:v=>v.toFixed(1)+' h',c:['var(--hm)']})}
    <details style="margin-top:10px"><summary>Supuestos por actividad</summary><div class="tbl" style="margin-top:8px"><table><tr><th>Actividad actual</th><th>Área</th><th class="n">h</th></tr>${HH_MANUAL.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td class="n">${r[2]}</td></tr>`).join('')}<tr><th>Con CICLO</th><th></th><th></th></tr>${HH_A360.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td class="n">${r[2]}</td></tr>`).join('')}<tr><td>Carta responsiva (manual → automática)</td><td>Sistemas</td><td class="n">${HH_CARTA[0]} → ${HH_CARTA[1]}</td></tr></table></div></details></div>
   <div class="card"><h2>Proyección de sustitución · red completa</h2><p class="note">Escritorios que cumplen 5 años por año y lo que se espera recuperar: ${Math.round(C().aptos*100)}% aptos para venta × ${money(M.avgDesk)} precio promedio.</p>${svg}</div>
  </div>
  <div class="grid g2">
   <div class="card"><h2>Tiempos meta por área</h2><p class="note">Porcentaje resuelto dentro del tiempo meta, en días hábiles. Las metas se editan en Tabulador y reglas.</p>
    <div class="tbl" style="margin-top:8px"><table><tr><th>Área</th><th class="n">Meta</th><th class="n">Resueltas</th><th class="n">En tiempo</th><th class="n">Prom. días</th><th class="n">Fuera de tiempo hoy</th></tr>
    ${(()=>{const d=sisDone(),p=S.items.map(sisTask).filter(x=>x&&!x.ok).length,pc=d.length?d.filter(x=>x<=C().sla.SIS).length/d.length:0;return `<tr><td>Sistemas (diagnóstico)</td><td class="n">${C().sla.SIS} d</td><td class="n">${d.length}</td><td class="n"><span class="pill ${pc>=.8?'p-ok':pc>=.6?'p-warn':'p-bad'}">${Math.round(pc*100)}%</span></td><td class="n">${d.length?(sum(d)/d.length).toFixed(1):'—'}</td><td class="n">${p?`<span class="pill p-bad">${p}</span>`:0}</td></tr>`})()}
    ${['AF','ING','FAC','SIS','FIS'].map(a=>{const rs=M.res.filter(r=>RT[r.type].a===a),p=S.reqs.filter(r=>r.state==='Pendiente'&&RT[r.type].a===a&&!slaOk(r)),pc=rs.length?rs.filter(slaOk).length/rs.length:0;return `<tr><td>${a==='SIS'?'Sistemas (agendar entrega)':AREAS[a]}</td><td class="n">${C().sla[a]} d</td><td class="n">${rs.length}</td><td class="n"><span class="pill ${pc>=.8?'p-ok':pc>=.6?'p-warn':'p-bad'}">${Math.round(pc*100)}%</span></td><td class="n">${rs.length?(sum(rs,reqDays)/rs.length).toFixed(1):'—'}</td><td class="n">${p.length?`<span class="pill p-bad">${p.length}</span>`:0}</td></tr>`}).join('')}</table></div></div>
   <div class="card"><h2>Impacto ambiental</h2><p class="note">Residuo electrónico que no se destruye porque el equipo se reutiliza. Pesos promedio por tipo en Tabulador y reglas.</p>
    ${hbars([{l:'Reutilizado (venta + donación)',v:[M.kgReus]},{l:'Enviado a destrucción',v:[M.kgDest]}],{lw:200,vw:70,fmt:v=>Math.round(v)+' kg',c:['var(--ok)']})}
    <p class="note" style="margin-top:10px">Tasa de reutilización ${Math.round(M.tasaReus*100)}%. Si se venden los ${Math.round(C().aptos*100)}% aptos de los ${M.redY1.toLocaleString('es-MX')} escritorios de ${+M.Y+1}, se evitan ~${(M.redY1*C().aptos*C().kg['Escritorio']/1000).toFixed(1)} toneladas de residuo.</p>
    <h3 style="margin-top:14px">Satisfacción del colaborador</h3>
    ${hbars([['Proceso de compra',0],['Tiempo de entrega',1],['Estado del equipo',2]].map(([l,k])=>({l,v:[M.surv.length?sum(M.surv,e=>e.survey.q[k])/M.surv.length:0]})),{lw:150,vw:50,fmt:v=>v.toFixed(1),c:['var(--amber)']})}
    ${M.surv.slice(-2).map(e=>`<p class="note" style="margin:6px 0 0">“${esc(e.survey.c)}” · ${esc((e.buyer||'').split(' · ')[0])}</p>`).join('')}</div>
  </div>
  <div class="grid g2">
   <div class="card"><h2>Inventario por etapa</h2>${hbars(['VENCIDO','ALERTA','CONFIRMADO','PRECIO','PUBLICADO','SUBASTA','PAGO','DEPOSITO','FACTURA','SALIDA','AGENDA','ENTREGA','ENTREGADO','DESTRUCCION','DESTRUIDO'].map(s=>({l:ST[s][0],v:[by(s)]})).concat([{l:'Donación (en proceso y donados)',v:[it.filter(e=>DON.includes(e.p)).length]}]),{lw:190,vw:40,c:['var(--sd)']})}</div>
   <div class="card"><div class="row"><h2>Pendientes por área</h2><span class="sp"></span>${ROLE_V[curRole()]&&!ROLE_V[curRole()].includes('seguimiento')?'':'<button class="btn sm" data-go="seguimiento">Ver seguimiento</button>'}</div>
   <div class="tbl" style="margin-top:10px"><table><tr><th>Área</th><th class="n">Pendientes</th><th class="n">Días prom.</th><th class="n">Recordat.</th><th class="n">Escalados</th></tr>
   ${pend.map(p=>`<tr><td>${AREAS[p.a]}<div class="note">${['SIS','FAC','FIS'].includes(p.a)?'aviso por correo':'aviso por correo'}</div></td><td class="n">${p.n}</td><td class="n">${p.avg.toFixed(1)}</td><td class="n">${p.rem}</td><td class="n">${p.esc?`<span class="pill p-bad">${p.esc}</span>`:'0'}</td></tr>`).join('')}</table></div></div>
  </div></div></details>`;
};

/* ================= ACTIVOS POR CLÍNICA ================= */
VIEWS.clinicas=()=>{
  const g={};S.items.forEach(e=>(g[e.CLINICA]??=[]).push(e));
  const q=S.clinQ.toLowerCase();
  const rows=Object.entries(g).filter(([c])=>!q||c.toLowerCase().includes(q)).map(([c,l])=>{const n=k=>l.filter(e=>stOf(e)===k).length;return{c,mun:l[0].MUNICIPIO,tot:l.length,vig:n('VIGENTE'),al:n('ALERTA'),ven:n('VENCIDO'),bz:n('PUBLICADO'),fr:l.filter(e=>FROZEN.includes(e.p)).length,vd:l.filter(e=>SOLD.includes(e.p)).length,ds:l.filter(e=>DESTR.includes(e.p)).length,
    esp:sum(l.filter(e=>due(e)<=S.today.slice(0,4)+'-12-31'||SOLD.includes(e.p)||DESTR.includes(e.p)||DON.includes(e.p)),estExp)*META,rec:sum(l.filter(e=>SOLD.includes(e.p)),e=>e.pay?.amount||0),ti:S.ast.filter(a=>a.estado==='Asignado'&&colOf(a.emp)?.ubi===c).length}}).sort((a,b)=>(b.ven+b.al)-(a.ven+a.al));
  const T=k=>sum(rows,r=>r[k]);
  return `<div><h1>Activos por clínica</h1><p class="sub">Visibilidad del inventario, la vida útil y el stock del Bazar de cada clínica. El stock se actualiza al apartarse y al concretarse cada venta.</p></div>
  <div class="row"><input type="text" id="cq" placeholder="Buscar clínica…" value="${esc(S.clinQ)}" style="flex:0 1 280px"><span class="note">${rows.length} clínicas con inventario cargado</span></div>
  <div class="tbl"><table><tr><th>Clínica</th><th class="n">Equipos</th><th class="n">Vigentes</th><th class="n">Alerta ≤3m</th><th class="n">Cumplieron</th><th class="n">En Bazar</th><th class="n">Apartados</th><th class="n">Vendidos</th><th class="n">Destruidos</th><th class="n">Esperado ${S.today.slice(0,4)}</th><th class="n">Recuperado</th><th>Avance</th></tr>
  ${rows.map(r=>`<tr data-clin="${esc(r.c)}" style="cursor:pointer"><td><b>${esc(r.c)}</b><div class="note">${esc(r.mun)}${r.ti?` · ${r.ti} activos asignados a personal`:''}</div></td><td class="n">${r.tot}</td><td class="n">${r.vig}</td><td class="n">${r.al?`<span class="pill p-warn">${r.al}</span>`:0}</td><td class="n">${r.ven?`<span class="pill p-bad">${r.ven}</span>`:0}</td><td class="n">${r.bz}</td><td class="n">${r.fr}</td><td class="n">${r.vd}</td><td class="n">${r.ds}</td><td class="n">${money(r.esp)}</td><td class="n">${money(r.rec)}</td><td style="min-width:110px"><div class="stack"><div style="width:${r.esp?Math.min(100,100*r.rec/r.esp):0}%;background:var(--sd)"></div></div></td></tr>`).join('')}
  <tr><th>Total</th><th class="n">${T('tot')}</th><th class="n">${T('vig')}</th><th class="n">${T('al')}</th><th class="n">${T('ven')}</th><th class="n">${T('bz')}</th><th class="n">${T('fr')}</th><th class="n">${T('vd')}</th><th class="n">${T('ds')}</th><th class="n">${money(T('esp'))}</th><th class="n">${money(T('rec'))}</th><th></th></tr></table></div>`;
};
after.clinicas=()=>{$('#cq').oninput=e=>{S.clinQ=e.target.value;const p=e.target.selectionStart;render();const q=$('#cq');q.focus();q.setSelectionRange(p,p)};
  $$('[data-clin]').forEach(r=>r.onclick=()=>openClinic(r.dataset.clin))};
function openClinic(c){const l=S.items.filter(e=>e.CLINICA===c);const grp={};l.forEach(e=>(grp[stOf(e)]??=[]).push(e));
  const ti=S.ast.filter(a=>a.estado==='Asignado'&&colOf(a.emp)?.ubi===c);
  $('#drawer').innerHTML=`<div class="drawer"><div><div class="row"><h2>${esc(c)}</h2><span class="sp"></span><button class="btn sm" data-close>Cerrar</button></div>
  <p class="note">${esc(l[0]?.MUNICIPIO)}, ${esc(l[0]?.ESTADO)} · ${esc(l[0]?.INGENIERO)} · ${l.length} equipos</p>
  ${Object.keys(ST).filter(k=>grp[k]).map(k=>`<div class="card"><div class="row">${pill(k)}<span class="note">${grp[k].length}</span></div><div class="tbl" style="margin-top:8px"><table>${grp[k].map(e=>`<tr data-eq="${e._i}" style="cursor:pointer"><td>${eqLine(e)}</td><td class="mono note">${fd(due(e))}</td><td class="n">${SOLD.includes(e.p)?money(e.pay?.amount):e.p==='PUBLICADO'?money(curPrice(e).v):''}</td></tr>`).join('')}</table></div></div>`).join('')}
  ${ti.length?`<div class="card"><h3>Activos tecnológicos asignados a personal de la clínica</h3><div class="tbl" style="margin-top:8px"><table>${ti.map(a=>`<tr><td>${esc(a.inv)}</td><td>${esc(a.tipo)} ${esc(a.modelo)}</td><td>${esc(colOf(a.emp)?.name)}</td></tr>`).join('')}</table></div></div>`:''}</div></div>`;bindClose()}

/* ================= INVENTARIO (formato AppSheet) ================= */
const COLS=['ID_ACTIVO','NUM_SERIE','CLINICA','MUNICIPIO','ESTADO','ZONA','DIVISION','SERVICIO','UBICACION','TIPO_EQUIPO','MARCA','MODELO','PROCESADOR','GENERACION','RAM_GB','ALMACENAMIENTO','MONITOR','SO','FECHA_ADQUISICION','COSTO_ADQUISICION','VIDA_UTIL_ANIOS','INGENIERO','CORREO_INGENIERO'];
const REQ=['ID_ACTIVO','NUM_SERIE','CLINICA','MUNICIPIO','SERVICIO','MARCA','MODELO','FECHA_ADQUISICION'];
VIEWS.inventario=()=>{
  const q=S.invQ.toLowerCase();let rows=S.items.filter(e=>(!S.invClin||e.CLINICA===S.invClin)&&(!S.invSt||stOf(e)===S.invSt)&&(!S.invAs||asStatus(e)===S.invAs)&&(!q||(e.ID_ACTIVO+e.MODELO+e.CLINICA+e.SERVICIO+e.INGENIERO+(e.as?.['# DE SERIE NUEVO EQUIPO']||'')).toLowerCase().includes(q)));
  const per=50,pages=Math.max(1,Math.ceil(rows.length/per));S.invPage=Math.min(S.invPage,pages-1);const pg=rows.slice(S.invPage*per,S.invPage*per+per);
  const cAS={};S.items.forEach(e=>{const k=asStatus(e);cAS[k]=(cAS[k]||0)+1});const cPrev={};(S.prev||[]).forEach(o=>cPrev[o['ESTATUS']]=(cPrev[o['ESTATUS']]||0)+1);
  const nCl=new Set(S.items.map(e=>e.CLINICA)).size;
  return `<div><h1>Inventario de equipos</h1><p class="sub">Equipos de cómputo de las clínicas, leídos de la hoja de inventario · ${esc(S.src||'Inventario')} · ${nCl} clínicas.</p></div>
  <div class="grid g4">
   <div class="card kpi"><div class="l">Equipos vigentes</div><div class="v">${S.items.length.toLocaleString('es-MX')}</div><div class="s">ACTIVO, RESGUARDO y PLAN DE RENOVACIÓN</div></div>
   <div class="card kpi"><div class="l">Plan de renovación / enviado a CSI</div><div class="v">${S.items.filter(e=>e.AS_ESTATUS==='PLAN DE RENOVACION / ENVIADO A CSI').length}</div><div class="s">Entran directo a diagnóstico del ingeniero</div></div>
   <div class="card kpi"><div class="l">Cumplen 5 años en ≤1 mes</div><div class="v">${S.items.filter(e=>!e.p&&soon(e)).length}</div><div class="s">Regla: INSTALACION + 5 años</div></div>
   <div class="card kpi"><div class="l">Históricos (antes de CICLO)</div><div class="v">${(S.prev||[]).length}</div><div class="s">${Object.entries(cPrev).map(([k,v])=>v+' '+k.toLowerCase()).join(' · ')||'—'}</div></div>
  </div>
  <div class="card row" style="gap:10px;flex-wrap:wrap"><div style="flex:1 1 320px"><b>Fuente: inventario de Sistemas (AppSheet)</b><div class="note">${GAS?`CICLO lee la hoja con el formato de AppSheet al abrir, al volver a la pestaña y cada ${+window.A360_POLL||5} minutos; de ahí salen las alertas preventivas.`:'Al publicarlo, CICLO lee la hoja con el formato de AppSheet y de ahí salen las alertas preventivas.'} Última actualización: ${esc((S.feedLog||[])[0]?.t?.split(' · ').pop()||'—')}. Vida útil: fecha de compra + 5 años, con alerta un mes antes.</div></div>
   <div class="row" style="gap:6px;flex-wrap:wrap">${Object.entries(cAS).map(([k,v])=>`${aspill(k)}<span class="mono note">${v}</span>`).join('')}</div>${GAS?'<button class="btn sm p" id="sync">Actualizar ahora</button>':''}</div>
  <div class="card">
   <div class="row"><input type="text" id="q" placeholder="Buscar serie, modelo, área, ingeniero…" value="${esc(S.invQ)}" style="flex:1 1 200px">
   <select id="fc"><option value="">Todos los centros de trabajo</option>${[...new Set(S.items.map(e=>e.CLINICA))].sort().map(c=>`<option ${c===S.invClin?'selected':''}>${esc(c)}</option>`).join('')}</select>
   <select id="fa"><option value="">Estatus en inventario</option>${Object.keys(cAS).map(k=>`<option ${k===S.invAs?'selected':''}>${esc(k)}</option>`).join('')}</select>
   <select id="fs"><option value="">Etapa CICLO</option>${Object.keys(ST).map(k=>`<option value="${k}" ${k===S.invSt?'selected':''}>${ST[k][0]}</option>`).join('')}</select>
   <span class="note">${rows.length} equipos</span></div>
   <div class="tbl" style="margin-top:10px;max-height:560px"><table><tr><th># de serie</th><th>Centro de trabajo · área</th><th>Equipo</th><th>Instalación</th><th>Sustituir</th><th>Inventario</th><th>CICLO</th></tr>
   ${pg.map(e=>`<tr data-eq="${e._i}" style="cursor:pointer"><td><b class="mono">${esc(e.NUM_SERIE)}</b><div class="note">${esc(e.INGENIERO)}</div></td><td>${esc(e.CLINICA)}<div class="note">${esc(e.as?.['AREA']||e.SERVICIO)} · ubic. ${esc(e.as?.['UBICACIÓN']||e.UBICACION)} · ${esc(e.DIVISION)}</div></td><td>${esc(e.MARCA)} ${esc(e.MODELO)}<div class="note">${esc(e.PROCESADOR)} · ${e.RAM_GB} GB · ${esc(e.ALMACENAMIENTO)}</div></td><td class="mono">${e.as?esc(e.as['INSTALACION']):fd(e.FECHA_ADQUISICION)}</td><td class="mono">${fd(due(e))}</td><td>${aspill(asStatus(e))}</td><td>${pill(stOf(e))}</td></tr>`).join('')}</table></div>
   <div class="row" style="margin-top:8px"><button class="btn sm" id="pp" ${S.invPage?'':'disabled'}>Anterior</button><span class="note">Página ${S.invPage+1} de ${pages}</span><button class="btn sm" id="pn" ${S.invPage<pages-1?'':'disabled'}>Siguiente</button></div>
  </div>`;
};
after.inventario=()=>{
  $('#q').oninput=e=>{S.invQ=e.target.value;S.invPage=0;const p=e.target.selectionStart;render();const q=$('#q');q.focus();q.setSelectionRange(p,p)};
  $('#fc').onchange=e=>{S.invClin=e.target.value;S.invPage=0;render()};
  $('#fa').onchange=e=>{S.invAs=e.target.value;S.invPage=0;render()};
  $('#fs').onchange=e=>{S.invSt=e.target.value;S.invPage=0;render()};
  $('#pp').onclick=()=>{S.invPage--;render()};$('#pn').onclick=()=>{S.invPage++;render()};
  $('#sync')&&($('#sync').onclick=()=>syncSheet());
};
function xlsxOut(rows,name,header){try{const ws=XLSX.utils.json_to_sheet(rows,header?{header}:undefined);const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'INVENTARIO');XLSX.writeFile(wb,name);toast('Descargando '+name)}catch(e){toast('No se pudo generar la descarga en esta vista')}}
// Formato de fecha por archivo: mm/dd solo si algún valor lo prueba (2.º número >12) y ninguno prueba dd/mm (1.º >12). Ambiguo → dd/mm.
function isMDY(){return false} // las fechas del inventario siempre se leen como día/mes/año
function normDate(v,mdy){if(v instanceof Date)return iso(new Date(Date.UTC(v.getFullYear(),v.getMonth(),v.getDate())));if(typeof v==='number'){const d=new Date(Date.UTC(1899,11,30));d.setUTCDate(d.getUTCDate()+Math.floor(v));return iso(d)}const s=String(v||'').trim();let m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)return `${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`;m=s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);if(m&&mdy)m=[m[0],m[2],m[1],m[3]];if(m&&+m[2]<=12&&+m[1]<=31)return `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;return null}
const normK=k=>String(k).trim().toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Z0-9]+/g,'_').replace(/^_|_$/g,'');
function readRows(f,cb,out,asText){const rd=new FileReader();const csv=/\.csv$/i.test(f.name);rd.onload=ev=>{try{const wb=csv?XLSX.read(String(ev.target.result).replace(/^\uFEFF/,''),{type:'string',raw:!!asText}):XLSX.read(new Uint8Array(ev.target.result),{type:'array',cellDates:true});const raw=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],asText?{defval:'',raw:false,dateNF:'dd/mm/yyyy'}:{defval:''});if(!raw.length)throw new Error('El archivo no tiene filas.');cb(raw.map(r=>{const o={};for(const k in r)o[normK(k)]=r[k];return o}),raw)}catch(err){$(out).innerHTML=`<div class="result bad"><b>No se pudo cargar.</b> ${esc(err.message)}</div>`}};csv?rd.readAsText(f,'utf-8'):rd.readAsArrayBuffer(f)}
/* Plantilla anterior de CICLO (ID_ACTIVO, CLINICA, COSTO_ADQUISICION…): archivo cargado o pestaña INVENTARIO del Sheets. */
function mapLegacy(rows,name){
  const miss=REQ.filter(c=>!(c in rows[0]));if(miss.length)throw new Error('Faltan columnas obligatorias: '+miss.join(', '));
  let bad=0;const inv=[],prev=[];const mdy=isMDY(rows.map(r=>r.FECHA_ADQUISICION));rows.forEach(r=>{const fa=normDate(r.FECHA_ADQUISICION,mdy);if(!fa||!r.ID_ACTIVO){bad++;return}
    const o={};COLS.forEach(c=>o[c]=r[c]??'');o.VALOR_LIBROS=r.VALOR_LIBROS??r['VALOR EN LIBROS']??'';o.FECHA_ADQUISICION=fa;o.TIPO_EQUIPO=o.TIPO_EQUIPO||'Escritorio';o.VIDA_UTIL_ANIOS=+r.VIDA_UTIL_ANIOS||VIDA[o.TIPO_EQUIPO]||5;o.GENERACION=+r.GENERACION||genOf(r.PROCESADOR);o.RAM_GB=+r.RAM_GB||8;o.MUNICIPIO=o.MUNICIPIO||o.CLINICA;o.AS_ESTATUS=nkey(r.ESTATUS??r.ESTATUS_EQUIPO??r['ESTATUS INVENTARIO']??'');if(stInv(o.AS_ESTATUS)==='hist'){prev.push(r);return}inv.push(o)});
  return{inv,prev,bad,mdy,name,total:rows.length}}
function readFile(f){readRows(f,(rows,raw)=>{
  let src;
  if('ID_ACTIVO' in rows[0]){ // compatibilidad con la plantilla anterior de CICLO
    src=mapLegacy(rows,f.name);
  }else{
    const miss=AS_REQ.filter(c=>!(normK(c) in rows[0]));if(miss.length)throw new Error('No es un inventario válido. Faltan columnas: '+miss.join(', '));
    src=mapAS(raw,f.name);
  }
  if(!src.inv.length)throw new Error('No hay equipos vigentes (ACTIVO, RESGUARDO o PLAN DE RENOVACION) en el archivo.');
  const ti={col:S.col,ast:S.ast,cartas:S.cartas,movs:S.movs,cfg:S.cfg};init(false,src);Object.assign(S,ti);S.view='inventario';save();render();
  $('#upres').innerHTML=`<div class="result"><b>${src.inv.length} equipos vigentes cargados</b> desde ${esc(f.name)} · ${src.prev.length} históricos${src.bad?` · ${src.bad} filas omitidas (sin serie, centro de trabajo o fecha válida)`:''}${src.mdy?' · fechas leídas como mm/dd/aaaa (formato EE. UU.)':''}.<div class="note">Cumplieron vida útil: ${S.items.filter(e=>baseSt(e)==='VENCIDO').length} · En alerta: ${S.items.filter(e=>baseSt(e)==='ALERTA').length} · En plan de renovación: ${S.items.filter(e=>e.p==='CONFIRMADO').length}</div></div>`;
  log('POST','/inventario/import','int',{archivo:f.name,filas:src.total,vigentes:src.inv.length,historicos:src.prev.length,omitidas:src.bad},'Carga del inventario a CICLO.')},'#upres',true)}

/* ================= ALERTAS ================= */
VIEWS.alertas=()=>{const a=alerts(),f=S.alF||'';const l=a.map((x,i)=>[x,i]).filter(([x])=>!f||x.l===f);
  return `<div><h1>Alertas</h1><p class="sub">Lo que necesita atención hoy (${fd(S.today)}), de la más urgente a la informativa. Se recalculan con cada cierre del día y cada actualización del inventario.</p></div>
  <div class="row">${[['','Todas',a.length],['bad','Urgentes',a.filter(x=>x.l==='bad').length],['warn','Por atender',a.filter(x=>x.l==='warn').length],['info','Avisos',a.filter(x=>x.l==='info').length]].map(([k,t,n])=>`<button class="btn sm ${f===k?'p':''}" data-alf="${k}">${t} · ${n}</button>`).join('')}</div>
  <div class="card alist">${l.map(([x,i])=>alertRow(x,i)).join('')||'<p class="note">Sin alertas en esta categoría.</p>'}</div>`};
after.alertas=()=>{$$('[data-alf]').forEach(b=>b.onclick=()=>{S.alF=b.dataset.alf;render()});bindAlerts(alerts())};

/* Calculadora de retorno: supuestos editables (se guardan en Reglas) y recuperación de la inversión en meses. */
function roiCfg(){const K=C(),R=K.roi||(K.roi={});const sold=S.items.filter(e=>SOLD.includes(e.p)&&e.pay?.amount);
  return{inv:R.inv??299000,eq:R.eq??200,venta:R.venta??50,precio:R.precio??800,
    stock:R.stock??374,hrs:R.hrs??2.75,costoHora:R.costoHora??39.38,destr:R.destr??0,alm:R.alm??0,mesesAlm:R.mesesAlm??6}}
function roiCard(){const r=roiCfg(),v=r.venta/100,a=r.eq*v*r.precio,b=r.eq*v*r.hrs*r.costoHora,c=0,d=r.eq*r.alm*r.mesesAlm,tot=a+b+c+d,ini=r.stock*v*r.precio,y1=tot+ini,meses=y1<=0?null:y1>=r.inv?r.inv/(y1/12):tot>0?12+(r.inv-y1)/(tot/12):null;
  const sold=S.items.filter(e=>SOLD.includes(e.p)&&e.pay?.amount),rec=sum(sold,e=>e.pay.amount);
  const f=(k,l,suf,step)=>`<div class="fld"><label for="roi-${k}">${l}</label><input type="number" id="roi-${k}" data-roi="${k}" min="0" step="${step||1}" value="${r[k]}"><span class="note">${suf}</span></div>`;
  const row=(l,x,n)=>`<div class="roi-r"><span>${l}</span><b>${money(x)}</b>${n?`<span class="note">${n}</span>`:''}</div>`;
  return `<details class="card roi" ${S.roiOpen===false?'':'open'} id="roibox"><summary><b>¿En cuánto tiempo se paga CICLO?</b> <span class="pill ${meses&&meses<=18?'p-ok':meses?'p-warn':'p-mut'}">${meses?'≈ '+Math.ceil(meses)+' meses':'captura los supuestos'}</span></summary>
   <p class="note">Supuestos editables, para responder en vivo. El valor factura no cuenta como retorno: lo que se recupera es el precio de venta, las horas que se liberan y lo que se deja de gastar.</p>
   <div class="form" style="margin-top:8px">${f('inv','Inversión','$ desarrollo',1000)}${f('stock','Equipos ya guardados en bodega','se venden en el primer año')}${f('eq','Equipos que salen al año','unos 200 al año')}${f('venta','Se venden','% del total')}${f('precio','Precio promedio de venta','$ con IVA, del tabulador (escritorio $800, laptop hasta $1,000)',50)}
    ${f('hrs','Horas que se ahorran por equipo vendido','3.75 h a mano contra 1 h con CICLO',.25)}${f('costoHora','Costo por hora del personal','salario mínimo 2026: $315.04 al día ÷ 8 h',1)}${f('alm','Costo de almacenaje','$ por equipo al mes',10)}${f('mesesAlm','Meses de bodega que se evitan','meses')}</div>
   <div class="roi-g">${row('Venta a colaboradores',a,`${Math.round(r.eq*v)} equipos × ${money(r.precio)}`)}${row('Horas liberadas',b,r.costoHora?`${Math.round(r.eq*v*r.hrs)} h`:'captura el costo por hora')}${row('Almacenaje evitado',d,r.alm?'':'captura el costo')}
    ${row('Equipos de bodega (una vez)',ini,`${Math.round(r.stock*v)} equipos × ${money(r.precio)}`)}<div class="roi-r tot"><span>Primer año</span><b>${money(y1)}</b></div><div class="roi-r tot"><span>Cada año después</span><b>${money(tot)}</b></div><div class="roi-r tot"><span>Se recupera la inversión en</span><b>${meses?Math.ceil(meses)+' meses':'—'}</b></div></div>
   ${sold.length?`<p class="note" style="margin-top:8px">Ventas del demo: ${sold.length} equipos · se recuperaron ${money(rec)}.</p>`:''}</details>`}
after.panel=()=>{const rb=$('#roibox');rb&&(rb.ontoggle=()=>{S.roiOpen=rb.open});$$('[data-roi]').forEach(i=>i.onchange=()=>{const v=+i.value;if(!(v>=0)){toast('Valor no válido');render();return}(C().roi??={})[i.dataset.roi]=v;S.roiOpen=true;save();render()});bindAlerts(alerts());const m=$('#panmore');m&&(m.ontoggle=()=>{S.panMore=m.open;save()})};

/* ================= REPORTES (formato de Activo Fijo) ================= */
/* Totales reales de los reportes de Activo Fijo (ventas de activo y bitácora de bajas), sin nombres, series ni números de activo.
   Solo equipo de cómputo que se puede vender: CPU (incluye mini PC), laptop y monitor. */
const HIST={anios:{
  2024:{v:{CPU:[53,26738],Laptop:[59,62808],Monitor:[0,0]},d:null,act:[1335,441464]},
  2025:{v:{CPU:[127,63522],Laptop:[7,23767],Monitor:[0,0]},d:{CPU:267,Laptop:1,Monitor:181},act:[889,443656]},
  2026:{v:{CPU:[147,73500],Laptop:[9,31024],Monitor:[6,3488]},d:{CPU:154,Laptop:3,Monitor:160},act:[884,559565]}},
  pend:{n:72,comp:20,desde:'febrero',hasta:'marzo de 2025',meses:21}};
const HT=['CPU','Laptop','Monitor'];
function histCfg(){const R=C().hist||{};return{anio:R.anio??2026,sirve:R.sirve??50,venta:R.venta??70,CPU:R.CPU??775,Laptop:R.Laptop??3447,Monitor:R.Monitor??580}}
function histCalc(){const h=histCfg(),Y=HIST.anios[h.anio]||HIST.anios[2026],d=Y.d||{CPU:0,Laptop:0,Monitor:0},f=h.sirve/100*h.venta/100;
  const rows=HT.map(t=>({t,des:d[t],sirve:Math.round(d[t]*h.sirve/100),venta:Math.round(d[t]*f),p:h[t],rec:d[t]*f*h[t]}));
  const vend=sum(HT,t=>Y.v[t][0]),vendM=sum(HT,t=>Y.v[t][1]),des=sum(HT,t=>d[t]);
  return{h,Y,rows,vend,vendM,des,rec:sum(rows,r=>r.rec),nVenta:sum(rows,r=>r.venta)}}
/* filas de ejemplo que genera CICLO con su propio proceso (datos del demo) */
const numAF=e=>'EQCOMP'+String(e._i+1).padStart(7,'0');
const ventaD=e=>e.pay?.date||e.sale?.start||'';
const salidaD=e=>SOLD.includes(e.p)?ventaD(e):DON.includes(e.p)?(e.don?.d||e.don?.fecha||''):e.destD||'';
const edadSal=e=>{const a=e.FECHA_ADQUISICION,b=salidaD(e);return a&&b?diff(a,b)/365.25:null};
const certOf=e=>e.sal?.folio||(e.hist||[]).map(h=>(h.t.match(/certificado (CERT-\d+)/)||[])[1]).find(Boolean)||'';
function repVentas(){return S.items.filter(e=>SOLD.includes(e.p)&&e.pay?.amount).sort((a,b)=>ventaD(a)<ventaD(b)?-1:1).map((e,i)=>{const d=ventaD(e),m=e.pay.amount,base=Math.round(m/1.16*100)/100;
  return{'A':i+1,'Año':+d.slice(0,4),'Mes':+d.slice(5,7),'Vendedor':'Activo Fijo (CICLO)','Fecha venta':dmy(d),'Nombre Comprador':nom(e.buyer),'Clínica/CSI':e.CLINICA,'Activos vendidos':tipo(e)==='Escritorio'?'CPU':tipo(e).toUpperCase(),'Unidades':1,
   'Motivo desuso de activo':'Cumplió su vida útil (5 años)','Marca':e.MARCA||'','Modelo':e.MODELO||'','Serie':e.NUM_SERIE||e.ID_ACTIVO,'Costo Unitario':base,'IVA':Math.round((m-base)*100)/100,'Monto Total':m,
   'Estatus':e.p==='ENTREGADO'?'PAGADO Y ENTREGADO':'PAGADO','Num. Activo':numAF(e),'Comentarios':e.sale?.folio?'Venta en el Bazar de CICLO':'','N. Referencia pago':e.sale?.folio||'','No. De cuenta':e.pay?.cuenta||'',
   'N° Fact':e.fac||'Pendiente','Forma de pago':'Transferencia','Registro':'CICLO','NO. DIARIO':'',_d:d}})}
function repBajas(){return S.items.filter(e=>SOLD.includes(e.p)||DESTR.includes(e.p)||DON.includes(e.p)).map(e=>{const dest=DESTR.includes(e.p),don=DON.includes(e.p),c=certOf(e);
  return{'NÚMERO DE ACTIVO':numAF(e),'GRUPO':'EQCOMP','FECHA DE BAJA':dmy(salidaD(e)),'MOTIVO':dest?'DESTRUCCION':don?'DONACION':'VENTA','DIARIO/ASIENTO DE BAJA':'','ALMACÉN DE LA BAJA':e.CLINICA,'SOLICITADO POR':nom(e.INGENIERO),
   'OBSERVACIONES ADICIONALES':dest?(e.dx?.enciende==='si'?'Funcionaba · sin venta en 2 rondas':'No enciende')+(c?` · certificado ${c}`:' · falta certificado de destrucción'):don?`Donado a ${e.don?.org||''}`:`Venta ${e.sale?.folio||''} · ${e.fac||'factura pendiente'}`,
   'REGISTRÓ':'CICLO','ESTATUS':dest&&e.p!=='DESTRUIDO'?'PENDIENTE':'CERRADA','_d':salidaD(e)}}).sort((a,b)=>a._d<b._d?-1:1)}
const bajasPend=()=>S.items.filter(e=>DESTR.includes(e.p)&&e.p!=='DESTRUIDO');
function repInd(){const v=S.items.filter(e=>SOLD.includes(e.p)),d=S.items.filter(e=>DESTR.includes(e.p)),dn=S.items.filter(e=>DON.includes(e.p)),sal=[...v,...d,...dn],ed=sal.map(edadSal).filter(x=>x!=null),bp=bajasPend();
  return{v,d,dn,rec:sum(v,e=>e.pay?.amount||0),pctV:v.length/Math.max(1,v.length+d.length+dn.length),edad:ed.length?sum(ed)/ed.length:0,func:d.filter(e=>e.dx?.enciende==='si').length,bp,bpDias:bp.length?sum(bp,e=>diff(e.destD,S.today))/bp.length:0}}
function exportVentas(){try{const R=repVentas(),wb=XLSX.utils.book_new();
  const add=(n,rows,w)=>{const ws=Array.isArray(rows[0])?XLSX.utils.aoa_to_sheet(rows):XLSX.utils.json_to_sheet(rows.length?rows:[{Sin_datos:''}]);if(w)ws['!cols']=w.map(x=>({wch:x}));XLSX.utils.book_append_sheet(wb,ws,n)};
  const piv=(k,lab)=>{const o={};R.forEach(r=>{const x=o[r[k]]??=[0,0];x[0]+=r['Unidades'];x[1]+=r['Monto Total']});return[[lab,'Unidades','Monto Total'],...Object.entries(o).sort((a,b)=>b[1][1]-a[1][1]).map(([a,[u,m]])=>[a,u,m]),['Total',sum(R,r=>r['Unidades']),sum(R,r=>r['Monto Total'])]]};
  add('Activos Vendidos',R.map(r=>{const o={...r};delete o._d;return o}),[4,6,5,18,12,24,26,14,9,26,10,22,16,12,10,12,18,15,22,16,14,22,13,9,10]);
  const m=R.map(r=>({...r,_m:r['Año']+'-'+String(r['Mes']).padStart(2,'0')}));
  add('Ingreso por año',piv('Año','Año'),[10,10,14]);
  add('Ingreso por mes',(()=>{const o={};m.forEach(r=>{const x=o[r._m]??=[0,0];x[0]++;x[1]+=r['Monto Total']});return[['Mes','Unidades','Monto Total'],...Object.keys(o).sort().map(k=>[MES[+k.slice(5)-1]+' '+k.slice(0,4),...o[k]])]})(),[12,10,14]);
  add('Ingreso por tipo de Art',piv('Activos vendidos','Activo'),[14,10,14]);
  add('Ingreso por Comprador',piv('Nombre Comprador','Comprador'),[28,10,14]);
  add('Ingreso por clínica',piv('Clínica/CSI','Clínica'),[30,10,14]);
  const name=`CICLO_reporte_ventas_${S.today}.xlsx`;XLSX.writeFile(wb,name);toast('Descargando '+name)}catch(err){toast('No se pudo generar el reporte en esta vista')}}
function exportBajas(){try{const B=repBajas(),wb=XLSX.utils.book_new(),I=repInd(),H2=histCalc();
  const add=(n,rows,w)=>{const ws=Array.isArray(rows[0])?XLSX.utils.aoa_to_sheet(rows):XLSX.utils.json_to_sheet(rows.length?rows:[{Sin_datos:''}]);if(w)ws['!cols']=w.map(x=>({wch:x}));XLSX.utils.book_append_sheet(wb,ws,n)};
  const cl=r=>{const o={...r};delete o._d;delete o['ESTATUS'];return o};
  add('BAJAS AF',B.map(cl),[18,9,12,13,22,26,22,48,10]);
  add('BAJAS PENDIENTES',bajasPend().map(e=>({'NÚMERO DE ACTIVO':numAF(e),'FECHA DE BAJA':dmy(e.destD),'MOTIVO':'DESTRUCCION','ALMACÉN DE LA BAJA':e.CLINICA,'SOLICITADO POR':nom(e.INGENIERO),'DÍAS ESPERANDO':diff(e.destD,S.today),'FALTA':'Recolección y certificado de destrucción'})),[18,12,13,26,22,14,36]);
  add('Indicadores',[['Indicador','Valor'],['Equipos vendidos',I.v.length],['Recuperado por venta',I.rec],['Equipos donados',I.dn.length],['Equipos destruidos',I.d.length],['Destruidos que encendían',I.func],['% vendido de lo que salió',Math.round(I.pctV*100)+' %'],
   ['Edad promedio al salir (años)',+I.edad.toFixed(1)],['Bajas pendientes de certificado',I.bp.length],['Días promedio esperando',Math.round(I.bpDias)],[],
   [`Reportes de Activo Fijo ${H2.h.anio} (totales reales, sin nombres)`,''],['Equipos de cómputo vendidos',H2.vend],['Monto de esas ventas',H2.vendM],['Equipos de cómputo destruidos',H2.des],
   [`Supuesto: todavía servía`,H2.h.sirve+' %'],[`Supuesto: se vende`,H2.h.venta+' %'],['Equipos que se habrían vendido con CICLO',H2.nVenta],['Se pudo recuperar con CICLO',Math.round(H2.rec)]],[46,16]);
  const name=`CICLO_bitacora_bajas_${S.today}.xlsx`;XLSX.writeFile(wb,name);toast('Descargando '+name)}catch(err){toast('No se pudo generar el reporte en esta vista')}}
VIEWS.reportes=()=>{const I=repInd(),H2=histCalc(),h=H2.h,R=repVentas(),yrs=Object.keys(HIST.anios);
  const months=[5,4,3,2,1,0].map(k=>{const d=pd(S.today);d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-k);return iso(d).slice(0,7)});
  const porMes=months.map(m=>({l:MES[+m.slice(5)-1]+' '+m.slice(0,4),v:[sum(I.v.filter(e=>ventaD(e).startsWith(m)),e=>e.pay.amount)]}));
  const tipos=[...new Set(I.v.map(tipo))].map(t=>({l:t,v:[I.v.filter(e=>tipo(e)===t).length]}));
  const f=(k,l,suf,step)=>`<div class="fld"><label for="h-${k}">${l}</label><input type="number" id="h-${k}" data-hist="${k}" min="0" step="${step||1}" value="${h[k]}"><span class="note">${suf}</span></div>`;
  const pv=H2.vend/Math.max(1,H2.vend+H2.des);
  return `<div class="row"><div><h1>Reportes</h1><p class="sub">El reporte de ventas y la bitácora de bajas con las mismas columnas que usa Activo Fijo, más los indicadores que hoy se arman a mano.</p>
   <div class="row" style="gap:8px;margin-top:8px"><button class="btn p" data-repv>Descargar reporte de ventas</button><button class="btn" data-repb>Descargar bitácora de bajas</button></div></div></div>
  <div class="card"><div class="row"><h2>Lo que dicen los reportes de Activo Fijo</h2><span class="sp"></span>${yrs.map(y=>`<button class="btn sm ${+y===h.anio?'p':''}" data-hy="${y}">${y}</button>`).join('')}</div>
   <p class="note">Totales reales de equipo de cómputo (CPU, laptop y monitor) tomados del reporte de ventas de activo y de la bitácora de bajas. Sin nombres, series ni números de activo.</p>
   ${H2.Y.d?`<div class="minis" style="margin-top:10px">
    ${miniTile('Vendidos',H2.vend+' equipos',null,`${money(H2.vendM)} recuperados en ${h.anio}.`)}
    ${miniTile('Destruidos',H2.des+' equipos',['bad','!','Sin recuperar'],`${HT.map(t=>`${H2.Y.d[t]} ${t==='CPU'?'CPU':t.toLowerCase()+(H2.Y.d[t]===1?'':t==='Monitor'?'es':'s')}`).join(' · ')}.`)}
    ${miniTile('Se vendió',Math.round(pv*100)+' %',pv>=.5?['ok','✓','Más de la mitad']:['warn','!','Menos de la mitad'],'De cada 100 equipos que salieron, cuántos se vendieron en lugar de destruirse.')}
    ${miniTile('Bajas pendientes',HIST.pend.n+' equipos',['warn','!','≈ '+HIST.pend.meses+' meses'],`Bajas de destrucción registradas entre ${HIST.pend.desde} y ${HIST.pend.hasta} que siguen pendientes (${HIST.pend.comp} son CPU o monitor; el resto, otros activos).`)}
   </div>`:`<p class="note" style="margin-top:10px">En ${h.anio} se vendieron ${H2.vend} equipos de cómputo (${money(H2.vendM)}). La bitácora de bajas de equipo de cómputo empieza en 2025.</p>`}</div>
  ${H2.Y.d?`<details class="card roi" open id="histbox"><summary><b>¿Cuánto se pudo recuperar con CICLO en ${h.anio}?</b> <span class="pill p-ok">≈ ${money(Math.round(H2.rec/100)*100)}</span></summary>
   <p class="note">Según los reportes, en ${h.anio} se destruyeron ${H2.des} equipos de cómputo. Si el ${h.sirve} % todavía servía y de esos se vendía el ${h.venta} % a precio de colaborador, se habrían vendido ${H2.nVenta} equipos más. Ningún reporte registra si el equipo encendía al darse de baja: CICLO lo captura en el diagnóstico, así que este porcentaje deja de ser supuesto.</p>
   <div class="form" style="margin-top:8px">${f('sirve','Todavía servía','% de lo destruido (supuesto)')}${f('venta','Se vende','% de lo que servía')}${f('CPU','Precio CPU','$ precio de colaborador',5)}${f('Monitor','Precio monitor','$ promedio vendido en los reportes',5)}${f('Laptop','Precio laptop','$ promedio vendido en los reportes',5)}</div>
   <div class="tbl" style="margin-top:10px"><table><tr><th>Equipo</th><th class="n">Destruidos</th><th class="n">Servían</th><th class="n">Se venderían</th><th class="n">Precio</th><th class="n">Se pudo recuperar</th></tr>
    ${H2.rows.map(r=>`<tr><td>${r.t}</td><td class="n">${r.des}</td><td class="n">${r.sirve}</td><td class="n">${r.venta}</td><td class="n">${money(r.p)}</td><td class="n"><b>${money(r.rec)}</b></td></tr>`).join('')}
    <tr><td><b>Total</b></td><td class="n"><b>${H2.des}</b></td><td class="n"><b>${sum(H2.rows,r=>r.sirve)}</b></td><td class="n"><b>${H2.nVenta}</b></td><td></td><td class="n"><b>${money(H2.rec)}</b></td></tr></table></div>
   <p class="note" style="margin-top:8px">Se suma a los ${money(H2.vendM)} que ya se recuperaron por venta ese año. Precio de colaborador: ${money(h.CPU)} por CPU.</p></details>`:''}
  <h2 class="sech">El reporte que entrega CICLO <span class="note">datos de ejemplo del demo</span></h2>
  <div class="minis">
   ${miniTile('Vendidos',I.v.length+' equipos',null,`${money(I.rec)} recuperados, con factura y folio de venta.`)}
   ${miniTile('Se vendió',Math.round(I.pctV*100)+' %',I.pctV>=.5?['ok','✓','En meta']:['warn','!','Atención'],`${I.v.length} vendidos, ${I.dn.length} donados y ${I.d.length} destruidos (${I.func} encendían).`)}
   ${miniTile('Edad al salir',I.edad.toFixed(1)+' años',null,'Promedio desde la fecha de compra hasta su venta, donación o destrucción.')}
   ${miniTile('Bajas pendientes',I.bp.length+' equipos',I.bp.length?['warn','!',I.bpDias<1?'Desde hoy':Math.round(I.bpDias)+' días']:['ok','✓','Al día'],'Destrucciones aprobadas que esperan recolección o certificado.')}
  </div>
  <div class="grid g2">
   <div class="card"><h2>Recuperado por mes</h2>${hbars(porMes,{fmt:money,lw:90,vw:80})}</div>
   <div class="card"><h2>Vendidos por tipo</h2>${hbars(tipos,{lw:90})}</div>
  </div>
  <div class="card"><div class="row"><h2>Reporte de ventas</h2><span class="note">mismas columnas que el reporte de Activo Fijo · ${R.length} ventas</span><span class="sp"></span><button class="btn sm" data-repv>Descargar</button></div>
   <div class="tbl" style="margin-top:8px"><table><tr><th>Fecha</th><th>Comprador</th><th>Clínica</th><th>Activo</th><th>Serie</th><th class="n">Monto</th><th>N° Fact</th><th>Estatus</th></tr>
   ${R.slice(-8).reverse().map(r=>`<tr><td>${fd(r._d)}</td><td>${esc(r['Nombre Comprador'])}</td><td>${esc(r['Clínica/CSI'])}</td><td>${r['Activos vendidos']}</td><td class="mono note">${esc(r['Serie'])}</td><td class="n">${money(r['Monto Total'])}</td><td class="mono note">${esc(r['N° Fact'])}</td><td>${r['Estatus']}</td></tr>`).join('')}</table></div>
   <p class="note" style="margin-top:6px">El archivo trae también las hojas Ingreso por año, por mes, por tipo, por comprador y por clínica. El número de diario lo sigue capturando Contabilidad.</p></div>`};
after.reportes=()=>{$$('[data-repv]').forEach(b=>b.onclick=exportVentas);$$('[data-repb]').forEach(b=>b.onclick=exportBajas);
  $$('[data-hy]').forEach(b=>b.onclick=()=>{(C().hist??={}).anio=+b.dataset.hy;save();render()});
  $$('[data-hist]').forEach(i=>i.onchange=()=>{const v=+i.value;if(!(v>=0)||(['sirve','venta'].includes(i.dataset.hist)&&v>100)){toast('Valor no válido');render();return}(C().hist??={})[i.dataset.hist]=v;save();render()})};

/* ================= INGENIERO ================= */
VIEWS.ingeniero=()=>{
  const clins=[...new Set(S.items.filter(mine).map(e=>e.CLINICA))].sort();
  const score=c=>S.items.filter(e=>e.CLINICA===c&&((!e.p&&soon(e))||['CONFIRMADO','AGENDA','ENTREGA','DONACION'].includes(e.p))).length;
  if(!S.engClinic||!clins.includes(S.engClinic))S.engClinic=clins.slice().sort((a,b)=>score(b)-score(a))[0];
  const its=S.items.filter(e=>e.CLINICA===S.engClinic);const eng=its[0]?.INGENIERO||'Ingeniero';
  const toConf=its.filter(e=>!e.p&&soon(e)),toDx=its.filter(e=>e.p==='CONFIRMADO'),toAg=its.filter(e=>e.p==='AGENDA'),toDel=its.filter(e=>e.p==='ENTREGA'),toDon=its.filter(e=>e.p==='DONACION');
  const dx=S.dxId!=null?S.items[S.dxId]:null;const tm=addBiz(S.today,1);
  const hrs=['9:00','10:00','11:00','12:00','13:00','16:00','17:00'];
  return `<div class="row"><div><h1>Ingeniero de Sistemas</h1><p class="sub">${esc(eng)} · alertas, diagnóstico, agenda y entrega en clínica. Los pendientes nuevos llegan por correo con el enlace a esta pantalla.</p></div><span class="sp"></span>
   <select id="ec">${clins.slice().sort((a,b)=>score(b)-score(a)||a.localeCompare(b)).map(c=>`<option value="${esc(c)}" ${c===S.engClinic?'selected':''}>${esc(c)} (${score(c)})</option>`).join('')}</select></div>
  ${toConf.length?`<div class="banner"><div style="flex:1 1 300px"><b>Alerta preventiva.</b> ${toConf.filter(e=>baseSt(e)==='VENCIDO').length} equipos ya cumplieron su vida útil y ${toConf.filter(e=>baseSt(e)==='ALERTA').length} la cumplen en el próximo mes en ${esc(S.engClinic)}. Cuando lleguen los equipos nuevos, confirma para iniciar el diagnóstico.</div><button class="btn p" id="confAll">Confirmar llegada de equipos nuevos (${toConf.length})</button></div>`:''}
  ${dx?dxForm(dx):''}
  <div class="grid g2">
   <div class="card"><h2>Por diagnosticar <span class="cnt">${toDx.length}</span></h2>
    <div class="tbl" style="margin-top:10px"><table>${toDx.map(e=>`<tr><td>${eqLine(e)}</td><td style="text-align:right"><button class="btn sm p" data-dx="${e._i}">Diagnosticar</button></td></tr>`).join('')||'<tr><td class="note">Sin equipos pendientes de diagnóstico.</td></tr>'}</table></div></div>
   <div class="card"><h2>Por agendar entrega <span class="cnt">${toAg.length}</span></h2><p class="note">Ya están pagados y facturados. Prepara el equipo y propone fecha y hora; el comprador recibe la cita por correo.</p>
    <div class="tbl" style="margin-top:10px"><table>${toAg.map(e=>`<tr><td>${eqLine(e)}<div class="note">Comprador: <b>${esc(e.buyer)}</b> · ${esc(e.sale?.folio||'')}</div></td><td><div class="row" style="gap:4px;justify-content:flex-end"><input type="date" id="cd-${e._i}" value="${tm}" min="${S.today}"><select id="ch-${e._i}">${hrs.map(h=>`<option>${h}</option>`).join('')}</select><button class="btn sm p" data-ag="${e._i}">Agendar</button></div></td></tr>`).join('')||'<tr><td class="note">Sin entregas por agendar.</td></tr>'}</table></div></div>
  </div>
  <div class="grid g2">
   <div class="card"><h2>Entregas agendadas <span class="cnt">${toDel.length}</span></h2><p class="note">El comprador recibe su cita por correo. Solo Sistemas puede cambiar la cita.</p>
    <div class="tbl" style="margin-top:10px"><table>${toDel.map(e=>`<tr><td>${eqLine(e)}<div class="note">Comprador: <b>${esc(e.buyer)}</b> · cita <b>${fd(e.cita.d)} ${esc(e.cita.h)}</b>${S.today>e.cita.d?` · <span class="pill p-warn">${diff(e.cita.d,S.today)} d sin recoger</span>`:''}</div></td><td><div class="row" style="gap:4px;justify-content:flex-end"><button class="btn sm" data-rp="${e._i}">Reprogramar</button><button class="btn sm h" data-del="${e._i}">Registrar entrega</button></div></td></tr>`).join('')||'<tr><td class="note">Sin entregas agendadas.</td></tr>'}</table></div></div>
   <div class="card"><h2>Donaciones por entregar <span class="cnt">${toDon.length}</span></h2><p class="note">Activo Fijo eligió la donataria y la fecha. Al entregar, el equipo sale del stock.</p>
    <div class="tbl" style="margin-top:10px"><table>${toDon.map(e=>`<tr><td>${eqLine(e)}<div class="note">${esc(e.don.org)} · ${fd(e.don.fecha)}</div></td><td style="text-align:right"><button class="btn sm h" data-dent="${e._i}">Registrar entrega</button></td></tr>`).join('')||'<tr><td class="note">Sin donaciones por entregar.</td></tr>'}</table></div></div>
  </div>
  <div class="card"><h2>Equipos de la clínica</h2><div class="tbl" style="margin-top:10px;max-height:420px"><table><tr><th>Equipo</th><th>Sustituir</th><th>Estatus</th></tr>${its.map(e=>`<tr data-eq="${e._i}" style="cursor:pointer"><td>${eqLine(e)}</td><td class="mono">${fd(due(e))}</td><td>${pill(stOf(e))}</td></tr>`).join('')}</table></div></div>`;
};

after.ingeniero=()=>{
  $('#ec').onchange=e=>{S.engClinic=e.target.value;S.dxId=null;render()};
  $('#confAll')&&($('#confAll').onclick=()=>{const l=S.items.filter(e=>e.CLINICA===S.engClinic&&!e.p&&soon(e));l.forEach(e=>{e.p='CONFIRMADO';H(e,'Reemplazo confirmado: equipos nuevos recibidos en clínica','SIS')});save();render();toast(`${l.length} equipos listos para diagnóstico`)});
  $$('[data-dx]').forEach(b=>b.onclick=()=>{S.dxId=+b.dataset.dx;if(S.dxDraft?.id!==S.dxId)S.dxDraft=null;render();$('.dxc')?.scrollIntoView({block:'start'})});
  $$('[data-del]').forEach(b=>b.onclick=()=>openDelivery(+b.dataset.del));
  $$('[data-ag]').forEach(b=>b.onclick=()=>{const e=S.items[+b.dataset.ag],d=$('#cd-'+e._i).value;if(!d||d<S.today){toast('Elige una fecha a partir de hoy');return}schedule(e,d,$('#ch-'+e._i).value);save();render();toast('Cita enviada al comprador por correo')});
  $$('[data-rp]').forEach(b=>b.onclick=()=>openResched(+b.dataset.rp));
  $$('[data-dent]').forEach(b=>b.onclick=()=>fDonEnt(S.items[+b.dataset.dent]));
  bindDx();
};
function openResched(i){const e=S.items[i];const hrs=['9:00','10:00','11:00','12:00','13:00','16:00','17:00'];
 $('#drawer').innerHTML=`<div class="drawer"><div><div class="row"><h2>Reprogramar entrega</h2><span class="sp"></span><button class="btn sm" data-close>Cerrar</button></div>${eqLine(e)}
 <div class="card"><div class="note">Cita actual</div><b>${fd(e.cita.d)} · ${esc(e.cita.h)}</b><div class="note">Comprador: ${esc(e.buyer)}</div></div>
 <div class="form"><div class="fld"><label for="rpd">Nueva fecha</label><input type="date" id="rpd" value="${addBiz(S.today,1)}" min="${S.today}"></div><div class="fld"><label for="rph">Hora</label><select id="rph">${hrs.map(h=>`<option>${h}</option>`).join('')}</select></div></div>
 <button class="btn p" id="rpok">Guardar y avisar al comprador</button></div></div>`;bindClose();
 $('#rpok').onclick=()=>{const d=$('#rpd').value;if(!d||d<S.today){toast('Elige una fecha a partir de hoy');return}schedule(e,d,$('#rph').value,true);closeDrawer();save();render();toast('Nueva cita enviada por correo')}}
function openDelivery(i,st){const e=S.items[i];st=st||{acc:[...(e.dx?.acc||ACC_OF(tipo(e)))],foto:'',c1:false,c2:false};const all=e.dx?.acc||ACC_OF(tipo(e));
 fDrawer('Entrega en clínica',`${fEq(e)}<div class="dxr"><div><span class="note">Recibe</span><b>${esc(nom(e.buyer))}</b></div><div><span class="note">Folio y factura</span><b>${esc(e.sale?.folio||'')} · ${esc(e.fac||'')}</b></div><div><span class="note">Pagó, IVA incluido</span><b>${money(e.pay?.amount||0)}</b></div><div><span class="note">Cita</span><b>${fd(e.cita?.d)} ${esc(e.cita?.h||'')}</b></div></div>
 <label class="chk"><input type="checkbox" id="c1" ${st.c1?'checked':''}> <span>${ob('Verifiqué su gafete o identificación')}</span></label>
 <div class="fld"><span class="lb">Accesorios que se entregan</span><div class="seg">${all.map(a=>`<label><input type="checkbox" name="dacc" value="${a}" ${st.acc.includes(a)?'checked':''}>${a}</label>`).join('')||'<span class="note">Sin accesorios en el diagnóstico.</span>'}</div><span class="note">Vienen del diagnóstico. Desmarca lo que falte.</span></div>
 <label class="chk"><input type="checkbox" id="c2" ${st.c2?'checked':''}> <span>${ob('Revisó el equipo y lo recibe de conformidad: usado y sin garantía')}</span></label>
 ${fotoFld('f-foto',st.foto)}
 <div class="row fm-nav"><span class="sp"></span><button class="btn p" id="okDel">Marcar como entregado</button></div>`);
 $('#c1').onchange=ev=>st.c1=ev.target.checked;$('#c2').onchange=ev=>st.c2=ev.target.checked;$$('input[name=dacc]').forEach(x=>x.onchange=()=>st.acc=$$('input[name=dacc]:checked').map(y=>y.value));
 $('#f-foto').onchange=ev=>ev.target.files[0]&&readFoto(ev.target.files[0],u=>{st.foto=u;openDelivery(i,st)});$$('.fm [data-fotoej]').forEach(a=>a.onclick=ev=>{ev.preventDefault();st.foto=FOTO_EJ;openDelivery(i,st)});
 $('#okDel').onclick=()=>{if(!st.c1){toast('Falta verificar el gafete o identificación');return}if(!st.c2){toast('Falta la conformidad de quien recibe');return}if(!st.foto){toast('Falta la foto de la entrega');return}
  e.ent={acc:st.acc,foto:st.foto,d:S.today};e.p='ENTREGADO';H(e,`Equipo entregado a ${nom(e.buyer)}${st.acc.length?' con '+st.acc.join(', ').toLowerCase():''} · expediente cerrado`,'SIS');addFile(e,'Acta de entrega firmada.pdf');closeDrawer();save();render();toast('Entrega registrada. Venta cerrada')}}

function closeDrawer(){$('#drawer').innerHTML='';VIEWING=null}
function bindClose(){$$('[data-close]').forEach(b=>b.onclick=closeDrawer);const d=document.querySelector('.drawer');d&&(d.onclick=ev=>{if(ev.target===d)closeDrawer()})}

/* ================= FORMULARIOS ================= */
/* Diagnóstico por pasos, formularios de Activo Fijo e Ingresos, y cierres con documento de las salidas sin venta. */
const FOTO_EJ='data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http:/'+'/www.w3.org/2000/svg" width="320" height="220"><rect width="320" height="220" fill="#dfe8e3"/><rect x="60" y="36" width="200" height="124" rx="8" fill="#2f3b36"/><rect x="72" y="48" width="176" height="100" fill="#9fc7b3"/><rect x="132" y="160" width="56" height="14" fill="#2f3b36"/><rect x="100" y="174" width="120" height="8" rx="4" fill="#2f3b36"/><text x="160" y="206" font-size="12" text-anchor="middle" fill="#56675e" font-family="sans-serif">Foto de ejemplo</text></svg>');
const ACC_OF=t=>t==='Escritorio'?['Teclado','Mouse','Cable de corriente','Cable de video']:t==='Laptop'?['Cargador']:['Cables'];
const CUENTAS=['Cuenta concentradora 1','Cuenta concentradora 2','Cuenta concentradora 3','Cuenta concentradora 4'];
const MOT_DEP=['El monto no coincide','La referencia está equivocada','No aparece en la cuenta'];
const ob=l=>`${l} <span class="ob">Obligatorio</span>`;
const nom=s=>String(s||'').split(' · ')[0];
function readFoto(file,cb){const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,360/im.width),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);cb(c.toDataURL('image/jpeg',.6))};im.onerror=()=>cb(FOTO_EJ);im.src=rd.result};rd.readAsDataURL(file)}
function fDrawer(title,body){$('#drawer').innerHTML=`<div class="drawer"><div class="fm"><div class="row"><h2>${title}</h2><span class="sp"></span><button class="btn sm" data-close>Cerrar</button></div>${body}</div></div>`;bindClose()}
const fEq=e=>`<div class="fm-eq">${eqLine(e)}<div class="note">${esc(e.PROCESADOR||'')} · ${e.RAM_GB} GB · ${esc(e.ALMACENAMIENTO||'')} · instalado ${fd(e.FECHA_ADQUISICION)}</div></div>`;
function confirmBox(msg,okTxt,fn){const el=document.createElement('div');el.className='cfm';el.innerHTML=`<div role="alertdialog" aria-label="Confirmar"><p>${msg}</p><div class="row" style="justify-content:flex-end"><button class="btn" data-n>Regresar</button><button class="btn p" data-y>${okTxt}</button></div></div>`;
  document.body.appendChild(el);el.querySelector('[data-n]').onclick=()=>el.remove();el.querySelector('[data-y]').onclick=()=>{el.remove();fn()}}
function fotoFld(id,url){return `<div class="fld"><label for="${id}">${ob('Foto')}</label><input type="file" id="${id}" accept="image/png,image/jpeg" capture="environment"><span class="note">${url?'Foto lista.':'Tómala con el celular o elige un archivo.'} <a href="#" data-fotoej="${id}">Usar foto de ejemplo</a></span>${url?`<img class="dxf" src="${url}" alt="Foto">`:''}</div>`}
function dxResumen(e){const d=e.dx||{},t=tipo(e),L=[];const a=(k,v)=>L.push(`<div><span class="note">${k}</span><b>${esc(v)}</b></div>`);
  a('Enciende',d.enciende==='no'?'No':'Sí');
  if(d.enciende!=='no'){a('Rendimiento',d.rend==='lento'?'Lento':'Óptimo');a('Estética',({A:'A · como nuevo',B:'B · con detalles',C:'C · con golpes'})[d.estetica]||'A · como nuevo');a('Puertos',d.puertos==='falla'?'Alguno falla':'Todos funcionan');
    if(t==='Escritorio')a('Monitor',({ok:'Funciona',fallas:'Con fallas',no:'No incluido'})[d.monitor]||'Funciona');a('Se entrega con',d.acc?(d.acc.join(', ')||'Sin accesorios'):(d.perif==='no'?'Sin accesorios':'Accesorios completos'));
    a('Disco',(({borrado:'Borrado seguro hecho',pend:'Borrado pendiente',retirado:'Retirado y destruido'})[d.disco]||'Borrado seguro hecho'))}
  else a('Piezas que se recuperan',(d.comp||[]).join(', ')||'Ninguna');
  if(d.fallas||d.obs)a('Fallas que debe saber el comprador',d.fallas||d.obs);
  return `<div class="dxr">${L.join('')}</div>${d.foto?`<img class="dxf" src="${fotoOf(d.foto)}" alt="Foto del equipo">`:''}`}

/* ---------- 1. Diagnóstico en pasos (ingeniero) ---------- */
const dxSteps=d=>d.reuso==='si'?['Destino','Evidencia']:['Destino','Estado','Evidencia'];
function dxMissing(e,d){const t=tipo(e),cur=dxSteps(d)[d.step-1],needDisk=t==='Escritorio'||t==='Laptop'||t==='Memoria USB';
  if(cur==='Destino'&&d.reuso==='si'&&!d.area)return'Elige el área donde se va a usar';
  if(cur==='Estado'&&d.enciende==='si'&&needDisk&&d.disco==='pend')return'Falta el borrado seguro del disco. Sin eso no se puede enviar a venta';
  
  if(cur==='Evidencia'&&!d.foto)return'Falta la foto del equipo';
  if(cur==='Evidencia'&&e.dxQ&&!String(d.resp||'').trim())return'Falta tu respuesta a la pregunta de Activo Fijo';return''}
function dxForm(e){const t=tipo(e),pc=t==='Escritorio'||t==='Laptop';
  const d=S.dxDraft||(S.dxDraft={...DEFDX,comp:[],reuso:'no',area:'',acc:[...ACC_OF(t)],fallas:'',foto:'',resp:'',...(e.dx||{}),step:1,id:e._i});if(!d.acc)d.acc=[...ACC_OF(t)];if(!d.comp)d.comp=[];
  const L=dxSteps(d);if(d.step>L.length)d.step=L.length;const cur=L[d.step-1],needDisk=pc||t==='Memoria USB';
  const seg=(k,opts)=>`<div class="seg">${opts.map(([v,l])=>`<label><input type="radio" name="${k}" value="${v}" ${d[k]===v?'checked':''}>${l}</label>`).join('')}</div>`;
  const chk=(k,list)=>`<div class="seg">${list.map(c=>`<label><input type="checkbox" name="${k}" value="${c}" ${d[k].includes(c)?'checked':''}>${c}</label>`).join('')}</div>`;
  const areas=[...new Set(S.items.filter(x=>x.CLINICA===e.CLINICA&&x.SERVICIO!==e.SERVICIO).map(x=>x.SERVICIO))].sort();
  let body='';
  if(cur==='Destino')body=`<div class="fld"><span class="lb">${ob(pc?'¿Enciende y arranca?':'¿Funciona?')}</span>${seg('enciende',[['si','Sí'],['no','No']])}</div>
    ${d.enciende==='si'?`<div class="fld"><span class="lb">${ob('¿La clínica lo necesita en otra área o como repuesto?')}</span>${seg('reuso',[['no','No, ya no se necesita'],['si','Sí, se queda en la clínica']])}<span class="note">Si se queda, no se ofrece en venta.</span></div>
    ${d.reuso==='si'?`<div class="fld"><label for="area">${ob('¿En qué área se va a usar?')}</label><select id="area"><option value="">Elige un área</option>${[...areas,'Repuesto para la clínica'].map(a=>`<option ${d.area===a?'selected':''}>${esc(a)}</option>`).join('')}</select></div>`:''}`:''}`;
  if(cur==='Estado')body=d.enciende==='si'?`
    ${pc?`<div class="fld"><span class="lb">${ob('Rendimiento en la prueba')}</span>${seg('rend',[['ok','Óptimo'],['lento','Lento']])}</div>`:''}
    <div class="fld"><span class="lb">${ob('Estética')}</span>${seg('estetica',[['A','A · como nuevo'],['B','B · con detalles'],['C','C · con golpes']])}</div>
    ${pc||t==='Hub USB-C'?`<div class="fld"><span class="lb">${ob('Puertos USB, red y video')}</span>${seg('puertos',[['ok','Todos funcionan'],['falla','Alguno falla']])}</div>`:''}
    ${t==='Escritorio'?`<div class="fld"><span class="lb">${ob('Monitor')}</span>${seg('monitor',[['ok','Funciona'],['fallas','Con fallas'],['no','No incluido']])}</div>`:''}
    <div class="fld"><span class="lb">Qué se entrega con el equipo</span>${chk('acc',ACC_OF(t))}<span class="note">Desmarca lo que falte.</span></div>
    ${needDisk?`<div class="fld"><span class="lb">${ob('Disco (seguridad de la información)')}</span>${seg('disco',[['borrado','Borrado seguro hecho'],['pend','Pendiente'],['retirado','Retirado y destruido']])}</div>`:''}
    <div class="fld"><label for="fallas">Fallas que debe saber el comprador <span class="note">Opcional</span></label><input type="text" id="fallas" value="${esc(d.fallas||'')}" placeholder="Ejemplo: el ventilador hace ruido"></div>`
   :`<div class="fld"><span class="lb">Piezas que se pueden recuperar <span class="note">Opcional</span></span>${chk('comp',pc?['RAM','Disco','Fuente','Monitor']:['Cables','Piezas'])}</div>
    <div class="fld"><label for="fallas">Qué falla <span class="note">Opcional</span></label><input type="text" id="fallas" value="${esc(d.fallas||'')}" placeholder="Ejemplo: no da video"></div>`;
  const dest=d.reuso==='si'&&d.enciende==='si'?`Se propone <b>reutilizarlo en ${esc(d.area||'la clínica')}</b>. Activo Fijo da el visto bueno.`:d.enciende==='no'?`Se propone <b>destrucción</b>${d.comp.length?' y recuperar '+esc(d.comp.join(', ')):''}. Activo Fijo da el visto bueno.`:`Se envía a <b>venta en ${esc(tCase(e.MUNICIPIO))}</b>. Activo Fijo define el precio.`;
  if(cur==='Evidencia')body=`${fotoFld('foto',d.foto)}
    ${e.dxQ?`<div class="fld"><label for="resp">${ob('Tu respuesta a Activo Fijo')}</label><input type="text" id="resp" value="${esc(d.resp||'')}"></div>`:''}
    <div class="fld" style="grid-column:1/-1"><span class="lb">Resumen</span><div class="result">${dest}</div></div>`;
  return `<div class="card dxc"><div class="row"><h2>Diagnóstico</h2><span class="pill p-mut">${esc(t)}</span><span class="sp"></span><button class="btn sm" id="dxx">Guardar y cerrar</button></div>
  ${fEq(e)}${e.dxQ?`<div class="result bad"><b>Activo Fijo regresó este equipo con una pregunta:</b> ${esc(e.dxQ)}</div>`:''}
  <div class="stp" aria-label="Paso ${d.step} de ${L.length}">${L.map((s,i)=>`<span class="${i+1<d.step?'done':i+1===d.step?'cur':''}"><i>${i+1<d.step?'✓':i+1}</i>${s}</span>`).join('')}</div>
  <form id="dxf" class="form fm-g" onsubmit="return false">${body}</form>
  <div class="row fm-nav">${d.step>1?'<button class="btn" id="dxprev">Atrás</button>':''}<span class="sp"></span>${d.step<L.length?'<button class="btn p" id="dxnext">Siguiente</button>':'<button class="btn p" id="dxsend">Enviar a Activo Fijo</button>'}</div></div>`}
function sendDx(e,d){const t=tipo(e),ess=t==='Laptop'?['Cargador']:t==='Escritorio'?['Teclado','Mouse']:[];const dx={...d};delete dx.step;delete dx.id;delete dx.resp;
  dx.perif=ess.every(a=>(d.acc||[]).includes(a))?'si':'no';dx.obs=d.fallas||'';e.dx=dx;
  if(e.dxQ){H(e,`Respuesta del ingeniero a Activo Fijo: ${String(d.resp||'').trim()}`,'SIS');e.dxQ=null}
  if(d.enciende==='si'&&d.reuso==='si'){e.p='REUSO_VB';e.sal={tipo:'REUSO',area:d.area,d:S.today};H(e,`Diagnóstico registrado · se propone reutilizarlo en ${d.area}`,'SIS');newReq('VB',e);toast('Enviado. Activo Fijo dará el visto bueno')}
  else if(d.enciende==='no'){e.p='DEST_VB';e.sal={tipo:'DEST',d:S.today};H(e,(d.comp.length?`No enciende · se recuperan ${d.comp.join(', ')} · `:'No enciende · ')+'se propone destrucción','SIS');newReq('VB',e);toast('Enviado. Activo Fijo dará el visto bueno')}
  else{e.price=priceCalc(e,dx);e.price.aut=Math.round(e.price.sug);e.p='PRECIO';H(e,'Diagnóstico registrado · se envía a Activo Fijo para definir precio','SIS');newReq('PRECIO',e,{amount:e.price.aut});toast('Enviado. Activo Fijo definirá el precio')}
  S.dxId=null;S.dxDraft=null;save();render()}
function bindDx(){if(!$('#dxf'))return;const e=S.items[S.dxId],d=S.dxDraft;
  $('#dxx').onclick=()=>{S.dxId=null;save();render();toast('Diagnóstico guardado como borrador')};
  $('#dxf').onchange=ev=>{const x=ev.target;if(x.name==='comp')d.comp=$$('input[name=comp]:checked').map(i=>i.value);else if(x.name==='acc')d.acc=$$('input[name=acc]:checked').map(i=>i.value);
    else if(x.id==='foto'){if(x.files[0])readFoto(x.files[0],u=>{d.foto=u;save();render()});return}else if(x.id==='fallas'){d.fallas=x.value;save();return}else if(x.id==='resp'){d.resp=x.value;save();return}
    else if(x.id==='area')d.area=x.value;else if(x.name)d[x.name]=x.value;save();render()};
  $$('[data-fotoej]').forEach(a=>a.onclick=ev=>{ev.preventDefault();d.foto=FOTO_EJ;save();render()});
  $('#dxprev')&&($('#dxprev').onclick=()=>{d.step--;save();render()});
  $('#dxnext')&&($('#dxnext').onclick=()=>{const m=dxMissing(e,d);if(m){toast(m);return}d.step++;save();render()});
  $('#dxsend')&&($('#dxsend').onclick=()=>{const m=dxMissing(e,d);if(m){toast(m);return}sendDx(e,d)})}

/* ---------- Formularios de las áreas: un pendiente, una decisión ---------- */
function openReq(id){const r=S.reqs.find(x=>x.id===id);if(!r||r.state!=='Pendiente')return;const e=S.items[r.eq];({PRECIO:fPrecio,DECISION:fDecision,VB:fVB,DEPOSITO:fDeposito,DONFACT:fDonFact,SALIDA:fSalida})[r.type]?.(r,e)}
const segF=(name,cur,opts)=>`<div class="seg">${opts.map(([v,l,dis])=>`<label class="${dis?'dis':''}"><input type="radio" name="${name}" value="${v}" ${cur===v?'checked':''} ${dis?'disabled':''}>${l}</label>`).join('')}</div>`;
const donFld=st=>`<div class="fld"><label for="f-org">${ob('Donataria autorizada')}</label><select id="f-org">${C().donatarias.map(o=>`<option ${st.org===o?'selected':''}>${esc(o)}</option>`).join('')}</select></div>
  <div class="fld"><label for="f-fecha">${ob('Fecha de entrega')}</label><input type="date" id="f-fecha" value="${st.fecha}" min="${S.today}"></div>`;
const motFld=(st,l)=>`<div class="fld"><label for="f-mot">${ob(l||'Motivo')}</label><input type="text" id="f-mot" value="${esc(st.mot||'')}"></div>`;
function bindF(st,again){$$('.fm [data-k]').forEach(x=>{const k=x.dataset.k;x.onchange=()=>{st[k]=x.type==='number'?(x.value===''?null:+x.value):x.value;if(x.dataset.re!=null)again()}});
  $$('.fm input[type=radio]').forEach(x=>x.onchange=()=>{st[x.name]=x.value;again()});
  [['#f-org','org'],['#f-fecha','fecha'],['#f-mot','mot'],['#f-q','q']].forEach(([s,k])=>{const x=$(s);if(x)x.oninput=()=>st[k]=x.value})}
/* 3. Definir precio */
function fPrecio(r,e,st){st=st||{val:valorLibros(e).v,precio:null,dec:'ok',mot:'',q:'',sal:'don',org:C().donatarias[0],fecha:addBiz(S.today,2)};
  const keep=e.VALOR_LIBROS;e.VALOR_LIBROS=st.val||0;const pr=priceCalc(e,e.dx||DEFDX);e.VALOR_LIBROS=keep;const prop=Math.round(pr.sug),precio=st.precio??prop,dif=precio!==prop;
  fDrawer('Definir precio',`${fEq(e)}<h3>Diagnóstico del ingeniero</h3>${dxResumen(e)}
   <div class="fld"><label for="f-val">${ob('Valor del equipo según Activo Fijo')}</label><input type="number" id="f-val" data-k="val" data-re min="0" step="0.01" value="${st.val??''}"><span class="note">El valor que Activo Fijo toma de sus libros. El tabulador parte de aquí.</span></div>
   ${pr.tab?tabBox(pr):''}
   <div class="fld"><label for="f-pre">${ob('Precio al colaborador, IVA incluido')}</label><input type="number" id="f-pre" data-k="precio" data-re min="1" step="1" value="${precio}"><span class="note">Propuesta del tabulador: ${money(prop)}. El desglose del IVA lo hace Facturación en la factura.</span></div>
   ${dif&&st.dec==='ok'?motFld(st,'Motivo del cambio de precio'):''}
   <div class="fld"><span class="lb">${ob('Decisión')}</span>${segF('dec',st.dec,[['ok','Autorizar y publicar'],['auc','Publicar en subasta'],['back','Regresar al ingeniero con una pregunta']])}</div>
   ${st.dec==='auc'?`<div class="fld"><label for="f-min">${ob('Precio de salida de la subasta')}</label><input type="number" id="f-min" data-k="min" min="50" step="50" value="${st.min??r50(precio*C().subastaMin)}"><span class="note">Se publica en subasta desde hoy y dura la semana de venta (${C().plazo.sinVenta} días). Si nadie oferta, siguen las ${C().rondas??2} rondas.</span></div>`:''}
   ${st.dec==='back'?`<div class="fld"><label for="f-q">${ob('¿Qué necesitas saber?')}</label><input type="text" id="f-q" value="${esc(st.q)}" placeholder="Ejemplo: ¿el monitor tiene rayones en la pantalla?"></div>`:''}
   ${st.dec==='no'?`<div class="fld"><span class="lb">${ob('¿Qué salida tendrá?')}</span>${segF('sal',st.sal,[['don','Donar'],['dest','Destruir']])}</div>${st.sal==='don'?donFld(st):''}${motFld(st,'Motivo para no venderlo')}`:''}
   <div class="row fm-nav"><span class="sp"></span><button class="btn p" id="f-ok">${st.dec==='ok'?'Autorizar precio':st.dec==='auc'?'Publicar en subasta':st.dec==='back'?'Regresar al ingeniero':'Confirmar salida'}</button></div>`);
  bindF(st,()=>fPrecio(r,e,st));
  $('#f-ok').onclick=()=>{const mot=String(st.mot||'').trim();
    if(st.dec==='ok'||st.dec==='auc'){if(!(st.val>0)){toast('Falta el valor del equipo');return}if(!(precio>0)){toast('Falta el precio');return}if(st.dec==='ok'&&dif&&!mot){toast('Falta el motivo del cambio de precio');return}
      const mn=st.min??r50(precio*C().subastaMin);if(st.dec==='auc'&&!(mn>=50)){toast('El precio de salida mínimo es $50');return}
      e.VALOR_LIBROS=st.val;e.price=priceCalc(e,e.dx||DEFDX);e.price.aut=Math.round(precio);r.amount=e.price.aut;if(dif&&st.dec==='ok'){e.price.mot=mot;H(e,`Activo Fijo ajustó el precio a ${money(e.price.aut)} (el tabulador proponía ${money(prop)}) · motivo: ${mot}`,'AF')}
      closeDrawer();resolve(r.id,'ap');if(st.dec==='auc'){startAuction(e,mn,C().plazo.sinVenta);save();render()}return}
    if(st.dec==='back'){const q=String(st.q||'').trim();if(!q){toast('Escribe la pregunta para el ingeniero');return}backToEng(r,e,q);return}
    if(!mot){toast('Falta el motivo');return}if(st.sal==='don'&&(!st.fecha||st.fecha<S.today)){toast('Elige una fecha de entrega a partir de hoy');return}
    confirmBox(st.sal==='don'?`Vas a donar <b>${esc(e.ID_ACTIVO)}</b> a ${esc(st.org)}. No se ofrecerá en venta.`:`Vas a mandar a destrucción <b>${esc(e.ID_ACTIVO)}</b>, un equipo que sí enciende. No se ofrecerá en venta.`,st.sal==='don'?'Sí, donar':'Sí, destruir',()=>{
      closeReq(r,'No vender');e.price=null;if(st.sal==='don'){H(e,`Activo Fijo decidió no venderlo · motivo: ${mot}`,'AF');startDon(e,st.org,st.fecha)}
      else{e.p='DESTRUCCION';e.destD=S.today;H(e,`Activo Fijo decidió no venderlo y aprobó su destrucción · motivo: ${mot}`,'AF')}
      closeDrawer();save();render();toast(st.sal==='don'?'Donación registrada. El ingeniero recibió el aviso':'Destrucción aprobada. El ingeniero pedirá la recolección')})}}
function backToEng(r,e,q){closeReq(r,'Devuelta');e.p='CONFIRMADO';e.dxQ=q;e.price=null;H(e,`Devuelto por Activo Fijo con una pregunta: ${q}`,'AF');
  mail(areaMail('SIS',e)||'Sistemas · '+tCase(e.INGENIERO),`[CICLO] Activo Fijo tiene una pregunta · ${e.ID_ACTIVO}`,`Activo Fijo regresó el equipo ${eqName(e)} (${e.ID_ACTIVO}) con esta pregunta: ${q}`,e);closeDrawer();save();render();toast('Regresó al ingeniero con tu pregunta')}
/* 4. Equipo sin venta */
function fDecision(r,e,st){st=st||{op:'',modo:'pct',pct:20,monto:null,min:r50(e.price.aut*C().subastaMin),mot:'',org:C().donatarias[0],fecha:addBiz(S.today,2)};
  const rondas=e.rounds||0,max=C().rondas??2,tope=rondas>=max,dias=e.pub?diff(e.pub,S.today):limVenta(e),sirve=e.dx?.enciende!=='no',hayDon=C().donatarias.length>0;
  if(!st.op&&tope)st.op=sirve&&hayDon?'don':'dest';
  fDrawer('Equipo sin venta',`${fEq(e)}<div class="result ${tope?'bad':''}">Lleva <b>${dias} días</b> publicado en ${money(e.price.aut)} sin comprador. ${tope?(sirve&&hayDon?`Ya tuvo sus ${max} rondas y funciona: se dona a una donataria autorizada.`:`Ya tuvo sus ${max} rondas y no hay donataria disponible: va a destrucción, que no tiene costo.`):`Ronda ${rondas+1} de ${max}: dura ${C().plazo.ronda??3} días. Donar o destruir se habilita al terminar las ${max} rondas.`}</div>
   <div class="fld"><span class="lb">${ob('¿Qué sigue?')}</span><div class="opts">${[['precio','Bajar precio',tope],['auc','Subasta',tope],['don','Donar',!tope||!sirve||!hayDon],['dest','Destruir',!tope||(sirve&&hayDon)]].map(([k,l,dis])=>`<button type="button" class="opt ${st.op===k?'on':''}" data-op="${k}" ${dis?'disabled':''}>${l}</button>`).join('')}</div></div>
   ${st.op==='precio'?`<div class="fld"><span class="lb">${ob('Cómo bajarlo')}</span>${segF('modo',st.modo,[['pct','Por porcentaje'],['amt','Nuevo precio']])}</div>
     ${st.modo==='pct'?`<div class="fld"><label for="f-pct">${ob('Porcentaje de descuento')}</label><input type="number" id="f-pct" data-k="pct" min="1" max="90" step="5" value="${st.pct??''}"></div>`:`<div class="fld"><label for="f-monto">${ob('Nuevo precio, IVA incluido')}</label><input type="number" id="f-monto" data-k="monto" min="50" step="50" value="${st.monto??''}"></div>`}`:''}
   ${st.op==='auc'?`<div class="fld"><label for="f-min">${ob('Precio de salida de la subasta')}</label><input type="number" id="f-min" data-k="min" min="50" step="50" value="${st.min??''}"><span class="note">Dura ${C().plazo.subasta} días entre colaboradores de ${esc(tCase(e.MUNICIPIO))}.</span></div>`:''}
   ${st.op==='don'?donFld(st):''}
   ${st.op?motFld(st):''}
   <div class="row fm-nav"><span class="sp"></span><button class="btn p" id="f-ok" ${st.op?'':'disabled'}>Confirmar</button></div>`);
  bindF(st,()=>fDecision(r,e,st));$$('.fm [data-op]').forEach(b=>b.onclick=()=>{st.op=b.dataset.op;fDecision(r,e,st)});
  $('#f-ok').onclick=()=>{const mot=String(st.mot||'').trim();let act,val,txt;
    if(st.op==='precio'){if(st.modo==='pct'){if(!(st.pct>0&&st.pct<100)){toast('Escribe un porcentaje entre 1 y 99');return}act='pct';val=st.pct}else{if(!(st.monto>=50)){toast('Escribe el nuevo precio (mínimo $50)');return}act='amt';val=st.monto}}
    if(st.op==='auc'){if(!(st.min>=50)){toast('El precio de salida mínimo es $50');return}act='auc';val=st.min}
    if(st.op==='don'){if(!st.fecha||st.fecha<S.today){toast('Elige una fecha de entrega a partir de hoy');return}act='don';val={org:st.org,fecha:st.fecha};txt=`Vas a donar <b>${esc(e.ID_ACTIVO)}</b> a ${esc(st.org)}. Sale del Bazar.`}
    if(st.op==='dest'){act='dest';txt=`Vas a mandar a destrucción <b>${esc(e.ID_ACTIVO)}</b>. Sale del Bazar.`}
    if(!mot){toast('Falta el motivo');return}
    const go_=()=>{if(act==='pct'||act==='amt'||act==='auc')e.rounds=rondas+1;closeDrawer();resolve(r.id,act,val);H(e,`Motivo de Activo Fijo: ${mot}`,'AF');save();render()};
    txt?confirmBox(txt,act==='don'?'Sí, donar':'Sí, destruir',go_):go_()}}
/* 5. Visto bueno de una salida propuesta por Sistemas */
function fVB(r,e,st){st=st||{dec:'ok',q:''};const reu=e.sal?.tipo==='REUSO';
  fDrawer('Visto bueno de la salida',`${fEq(e)}<div class="result">${reu?`Sistemas propone <b>reutilizarlo en ${esc(e.sal.area)}</b>, dentro de ${esc(tCase(e.CLINICA))}. No se vende.`:`Sistemas propone <b>destruirlo</b>: no enciende${e.dx?.comp?.length?' y se recuperan '+esc(e.dx.comp.join(', ')):''}.`}</div>
   <h3>Diagnóstico del ingeniero</h3>${dxResumen(e)}
   <div class="fld"><span class="lb">${ob('Decisión')}</span>${segF('dec',st.dec,[['ok',reu?'Aprobar la reutilización':'Aprobar la destrucción'],['back','Regresar al ingeniero con una pregunta']])}</div>
   ${st.dec==='back'?`<div class="fld"><label for="f-q">${ob('¿Qué necesitas saber?')}</label><input type="text" id="f-q" value="${esc(st.q)}"></div>`:''}
   <div class="row fm-nav"><span class="sp"></span><button class="btn p" id="f-ok">${st.dec==='ok'?'Aprobar':'Regresar al ingeniero'}</button></div>`);
  bindF(st,()=>fVB(r,e,st));
  $('#f-ok').onclick=()=>{if(st.dec==='back'){const q=String(st.q||'').trim();if(!q){toast('Escribe la pregunta para el ingeniero');return}backToEng(r,e,q);return}
    const ok=()=>{vbOk(r,e);closeDrawer();save();render();toast(reu?'Reutilización aprobada':'Destrucción aprobada')};
    reu?ok():confirmBox(`Vas a aprobar la destrucción de <b>${esc(e.ID_ACTIVO)}</b>.`,'Sí, aprobar',ok)}}
function vbOk(r,e){const reu=e.sal?.tipo==='REUSO';closeReq(r,'Aprobada');if(reu){e.p='REUSO';H(e,`Activo Fijo aprobó reutilizarlo en ${e.sal.area}`,'AF')}else{e.p='DESTRUCCION';e.destD=S.today;H(e,'Activo Fijo aprobó la destrucción','AF')}
  mailTo(areaMail('SIS',e)||'Sistemas · '+tCase(e.INGENIERO),`[CICLO] Salida aprobada · ${e.ID_ACTIVO}`,[reu?`Activo Fijo aprobó reutilizar ${eqName(e)} en ${e.sal.area}. Registra la reasignación con el acta firmada.`:`Activo Fijo aprobó la destrucción de ${eqName(e)}. Pide la recolección al proveedor de tu ciudad.`],[{t:'Ver mis pendientes',a:'vista=pend'}],e,'SIS')}
/* 8. Validar depósito (Ingresos) */
function fDeposito(r,e,st){st=st||{res:'ok',cuenta:'',motd:''};
  fDrawer('Validar depósito',`<div class="dxr"><div><span class="note">Folio de venta</span><b>${esc(e.sale?.folio||'')}</b></div><div><span class="note">Comprador</span><b>${esc(nom(e.buyer))}</b></div><div><span class="note">Monto esperado, IVA incluido</span><b>${money(e.pay?.amount)}</b></div>
    <div><span class="note">Concepto esperado</span><b>${esc(e.sale?.folio||'')}</b></div><div><span class="note">Cuenta destino (CLABE)</span><b>${esc(C().banco.clabe)}</b></div><div><span class="note">Fecha del comprobante</span><b>${fd(e.pay?.date)}</b></div></div>
   <h3>Váucher que subió el comprador</h3>${archBox(e.pay?.fileId,e.pay?.file)}<p class="note">Revisa que el monto, el concepto y la cuenta coincidan con lo de arriba.</p>
   <div class="fld"><span class="lb">${ob('Resultado')}</span>${segF('res',st.res,[['ok','Depósito recibido'],['no','No se encuentra']])}</div>
   ${st.res==='ok'?`<div class="fld"><label for="f-cta">${ob('Cuenta donde se recibió')}</label><select id="f-cta" data-k="cuenta"><option value="">Elige la cuenta</option>${CUENTAS.map(c=>`<option ${st.cuenta===c?'selected':''}>${c}</option>`).join('')}</select></div>`
     :`<div class="fld"><label for="f-md">${ob('Motivo')}</label><select id="f-md" data-k="motd"><option value="">Elige el motivo</option>${MOT_DEP.map(c=>`<option ${st.motd===c?'selected':''}>${c}</option>`).join('')}</select><span class="note">El comprador recibe el aviso y tiene ${C().plazo.reintento} día${C().plazo.reintento===1?'':'s'} hábil${C().plazo.reintento===1?'':'es'} para corregir.</span></div>`}
   <div class="row fm-nav"><span class="sp"></span><button class="btn p" id="f-ok">${st.res==='ok'?'Confirmar depósito':'Avisar al comprador'}</button></div>`);
  bindF(st,()=>fDeposito(r,e,st));archVer($('#drawer'));
  $('#f-ok').onclick=()=>{if(st.res==='ok'){if(!st.cuenta){toast('Elige la cuenta donde se recibió');return}e.pay.cuenta=st.cuenta;closeDrawer();resolve(r.id,'ap');H(e,`Depósito recibido en ${st.cuenta}`,'ING')}
    else{if(!st.motd){toast('Elige el motivo');return}e.pay.motRej=st.motd;closeDrawer();resolve(r.id,'rej');H(e,`Motivo de Ingresos: ${st.motd}`,'ING')}save();render()}}
/* 11. Cierre de donación: factura de la donataria y acta de recepción */
function fDonFact(r,e){const st={fac:'',acta:''};
  fDrawer('Documentos de la donación',`${fEq(e)}<div class="result">Donado a <b>${esc(e.don?.org||'')}</b>, entregado el ${fd(e.don?.d)}${e.don?.recibe?' a '+esc(e.don.recibe):''}. Sin estos dos documentos la donación no se puede cerrar.</div>
   <div class="fld"><label for="f-fac">${ob('Factura de la donataria (PDF o XML)')}</label><input type="file" id="f-fac" accept=".pdf,.xml"></div>
   <div class="fld"><label for="f-acta">${ob('Acta de recepción firmada')}</label><input type="file" id="f-acta" accept=".pdf,image/png,image/jpeg"></div>
   <div class="row fm-nav"><a href="#" class="note" id="f-ej">Usar documentos de ejemplo</a><span class="sp"></span><button class="btn p" id="f-ok">Cerrar donación</button></div>`);
  $('#f-fac').onchange=ev=>st.fac=ev.target.files[0]?.name||'';$('#f-acta').onchange=ev=>st.acta=ev.target.files[0]?.name||'';
  $('#f-ej').onclick=ev=>{ev.preventDefault();st.fac=`Factura_donataria_${e.ID_ACTIVO}.pdf`;st.acta=`Acta_recepcion_${e.ID_ACTIVO}.pdf`;toast('Documentos de ejemplo listos')};
  $('#f-ok').onclick=()=>{if(!st.fac){toast('Falta la factura de la donataria');return}if(!st.acta){toast('Falta el acta de recepción');return}e.don.acta=st.acta;H(e,`Acta de recepción adjunta (${st.acta})`,'AF');attachDonFact(e,st.fac);closeDrawer();save();render();toast('Donación cerrada. Fiscal recibió el aviso para revisar')}}

/* ---------- Ejecución de las salidas (ingeniero) ---------- */
/* 10. Reutilización */
function fReuso(e){fDrawer('Registrar reasignación',`${fEq(e)}<div class="dxr"><div><span class="note">Área destino</span><b>${esc(e.sal?.area||'')}</b></div><div><span class="note">Fecha</span><b>${fd(S.today)}</b></div></div>
   <div class="fld"><label for="f-rec">${ob('Responsable que recibe')}</label><input type="text" id="f-rec" placeholder="Nombre y puesto"></div>
   <label class="chk"><input type="checkbox" id="f-c1"> <span>${ob('Quien recibe firmó el acta de reasignación')}</span></label>
   <p class="note">La herramienta genera el acta con estos datos y la guarda en el expediente.</p>
   <div class="row fm-nav"><span class="sp"></span><button class="btn p" id="f-ok">Cerrar reasignación</button></div>`);
  $('#f-ok').onclick=()=>{const n=$('#f-rec').value.trim();if(!n){toast('Falta el nombre de quien recibe');return}if(!$('#f-c1').checked){toast('Falta confirmar que firmó el acta');return}
    e.sal.recibe=n;e.sal.fin=S.today;e.sal.acta=`Acta de reasignación ${e.ID_ACTIVO}.pdf`;e.sal.de=e.SERVICIO;e.p='REUSADO';H(e,`Reasignado a ${e.sal.area} · recibe ${n} · acta firmada`,'SIS');
    log('PATCH','/inventario/'+e.ID_ACTIVO,'int',{area:e.sal.area,estatus:'ACTIVO'},'Actualiza el área del equipo en el inventario.');closeDrawer();save();render();toast('Reasignación cerrada con su acta')}}
/* 11. Entrega de la donación */
function fDonEnt(e,st){st=st||{foto:'',rec:''};
  fDrawer('Entregar donación',`${fEq(e)}<div class="result">Se entrega a <b>${esc(e.don?.org||'')}</b> el ${fd(e.don?.fecha)}.</div>
   <div class="fld"><label for="f-rec">${ob('Nombre de quien recibe')}</label><input type="text" id="f-rec" value="${esc(st.rec)}"></div>${fotoFld('f-foto',st.foto)}
   <div class="row fm-nav"><span class="sp"></span><button class="btn p" id="f-ok">Registrar entrega</button></div>`);
  $('#f-rec').oninput=ev=>st.rec=ev.target.value;$('#f-foto').onchange=ev=>ev.target.files[0]&&readFoto(ev.target.files[0],u=>{st.foto=u;fDonEnt(e,st)});
  $$('.fm [data-fotoej]').forEach(a=>a.onclick=ev=>{ev.preventDefault();st.foto=FOTO_EJ;fDonEnt(e,st)});
  $('#f-ok').onclick=()=>{if(!st.rec.trim()){toast('Falta el nombre de quien recibe');return}if(!st.foto){toast('Falta la foto de la entrega');return}e.don.recibe=st.rec.trim();e.don.foto=st.foto;deliverDon(e);closeDrawer();save();render();toast(`Donación entregada. Activo Fijo tiene ${C().plazo.donFact} días para subir la factura y el acta`)}}
/* 12. Destrucción: recolección y certificado */
function fRecoleccion(e){fDrawer('Pedir recolección',`${fEq(e)}<div class="result">Destrucción aprobada por Activo Fijo${e.destD?' el '+fd(e.destD):''}.</div>
   <div class="fld"><label for="f-prov">${ob('Proveedor autorizado')}</label><input type="text" id="f-prov" value="Proveedor autorizado de ${esc(tCase(e.MUNICIPIO))}"></div>
   <div class="fld"><label for="f-fecha">${ob('Fecha de recolección')}</label><input type="date" id="f-fecha" value="${addBiz(S.today,2)}" min="${S.today}"></div>
   <div class="row fm-nav"><span class="sp"></span><button class="btn p" id="f-ok">Programar recolección</button></div>`);
  $('#f-ok').onclick=()=>{const p=$('#f-prov').value.trim(),f=$('#f-fecha').value;if(!p){toast('Falta el proveedor');return}if(!f||f<S.today){toast('Elige una fecha a partir de hoy');return}
    e.sal={...(e.sal||{}),tipo:'DEST',prov:p,rec:f};e.p='RECOLECCION';H(e,`Recolección programada con ${p} para el ${fd(f)}`,'SIS');closeDrawer();save();render();toast('Recolección programada')}}
function fCert(e){const st={file:''};fDrawer('Subir certificado de destrucción',`${fEq(e)}<div class="result">Recolectado por ${esc(e.sal?.prov||'el proveedor autorizado')}. El equipo se cierra cuando subas el certificado.</div>
   <div class="fld"><label for="f-cert">${ob('Certificado de destrucción con manejo ambiental (PDF)')}</label><input type="file" id="f-cert" accept=".pdf,image/png,image/jpeg"></div>
   <div class="fld"><label for="f-fol">Folio del certificado <span class="note">Opcional</span></label><input type="text" id="f-fol"></div>
   <div class="row fm-nav"><a href="#" class="note" id="f-ej">Usar certificado de ejemplo</a><span class="sp"></span><button class="btn p" id="f-ok">Cerrar destrucción</button></div>`);
  $('#f-cert').onchange=ev=>st.file=ev.target.files[0]?.name||'';$('#f-ej').onclick=ev=>{ev.preventDefault();st.file=`Certificado_destruccion_${e.ID_ACTIVO}.pdf`;toast('Certificado de ejemplo listo')};
  $('#f-ok').onclick=()=>{if(!st.file){toast('Falta el certificado de destrucción');return}closeCert(e,st.file,$('#f-fol').value.trim());closeDrawer();save();render();toast('Destrucción cerrada con su certificado')}}
function closeCert(e,file,folio){e.sal={...(e.sal||{}),tipo:'DEST',cert:file,folio:folio||''};e.p='DESTRUIDO';e.destD=S.today;H(e,`Destruido · certificado ${folio?folio+' ':''}integrado al expediente (${file})`,'SIS')}

/* ---------- Salidas sin venta: reutilización ---------- */
VIEWS.reuso=()=>{const vb=S.items.filter(e=>e.p==='REUSO_VB'),ap=S.items.filter(e=>e.p==='REUSO'),ok=S.items.filter(e=>e.p==='REUSADO');
  const t=(l,f)=>`<div class="tbl" style="margin-top:8px"><table>${l.map(f).join('')||'<tr><td class="note">Nada por ahora.</td></tr>'}</table></div>`;
  return `<div><h1>Reutilización</h1><p class="sub">Equipo sustituido que la clínica todavía necesita en otra área. No se ofrece en venta y se cierra con el acta de reasignación.</p></div>
  <div class="grid g3"><div class="card kpi"><div class="l">Esperan visto bueno</div><div class="v">${vb.length}</div><div class="s">Activo Fijo</div></div><div class="card kpi"><div class="l">Por reasignar</div><div class="v">${ap.length}</div><div class="s">Ingeniero de clínica</div></div><div class="card kpi"><div class="l">Reasignados</div><div class="v" style="color:var(--ok)">${ok.length}</div><div class="s">con acta firmada</div></div></div>
  <div class="grid g2"><div class="card"><h2>Esperan visto bueno</h2>${t(vb,e=>`<tr data-eq="${e._i}" style="cursor:pointer"><td>${eqLine(e)}</td><td>${esc(e.sal?.area||'')}</td></tr>`)}</div>
  <div class="card"><h2>Por reasignar</h2>${t(ap,e=>`<tr data-eq="${e._i}" style="cursor:pointer"><td>${eqLine(e)}</td><td>${esc(e.sal?.area||'')}</td></tr>`)}</div></div>
  <div class="card"><h2>Reasignados</h2>${t(ok,e=>`<tr data-eq="${e._i}" style="cursor:pointer"><td>${eqLine(e)}</td><td>${esc(e.sal?.de||'')} → <b>${esc(e.sal?.area||'')}</b></td><td>${esc(e.sal?.recibe||'')}<div class="note">${fd(e.sal?.fin)}</div></td><td class="mono note">${esc(e.sal?.acta||'')}</td></tr>`)}</div>`};

/* ================= SEGUIMIENTO ================= */
const ownerOf=e=>OWNER[e.p];
VIEWS.seguimiento=()=>{
  const act=S.items.filter(e=>e.p&&!DESTR.includes(e.p)).filter(e=>!S.segArea||ownerOf(e)===S.segArea||(S.segArea==='DONE'&&['ENTREGADO','DONADO'].includes(e.p)));
  act.sort((a,b)=>(DON.includes(a.p)?20:flowIdx(a.p))-(DON.includes(b.p)?20:flowIdx(b.p)));
  return `<div><h1>Ventas</h1><p class="sub">Dónde está cada venta, quién la tiene y cuántos días lleva. Mientras nadie responda, CICLO manda un recordatorio diario por correo; al tercero se escala al jefe del área.</p></div>
  <div class="card"><div class="flow"><span>Ingeniero diagnostica</span><em>→</em><span>Activo Fijo define el precio</span><em>→</em><span>Bazar de CICLO</span><em>→</em><span>Comprador aparta y transfiere (${C().plazo.pago} d)</span><em>→</em><span>Ingresos valida</span><em>→</em><span>Facturación adjunta la factura</span><em>→</em><span>Sistemas agenda y entrega</span></div><p class="note" style="margin-top:8px">Cada paso avisa por correo a quien sigue, con un botón que abre su pendiente. Si no se vende en ${C().plazo.sinVenta} días, Activo Fijo hace hasta ${C().rondas??2} rondas de ${C().plazo.ronda??3} días (bajar precio o subasta). Si sigue sin venderse y funciona, se dona a una donataria autorizada; si no funciona o no hay institución donataria, se destruye sin costo.</p></div>
  <div class="row"><span class="note">Filtrar por responsable:</span>${[['','Todos'],['SIS','Sistemas'],['AF','Activo Fijo'],['COM','Comprador'],['ING','Ingresos'],['FAC','Facturación'],['DONE','Concluidos']].map(([k,l])=>`<button class="btn sm ${S.segArea===k?'p':''}" data-sa="${k}">${l}</button>`).join('')}</div>
  <div class="tbl"><table><tr><th>Equipo</th><th>Etapa actual</th><th>Responsable</th><th class="n">Días en etapa</th><th class="n">Recordat.</th><th>Tiempo meta</th><th>Avance</th></tr>
  ${act.map(e=>{const r=curReq(e);const last=e.hist[e.hist.length-1];const days=r?diff(r.created,S.today):last?diff(last.d,S.today):0;const ow=ownerOf(e);return `<tr data-eq="${e._i}" style="cursor:pointer"><td>${eqLine(e)}${e.sale?`<div class="mono note">${e.sale.folio}</div>`:''}</td><td>${pill(e.p)}${r?`<div class="mono note">${r.id}</div>`:''}</td><td>${['ENTREGADO','DONADO'].includes(e.p)?'—':ow==='COL'&&e.buyer?esc(e.buyer.split(' · ')[0])+'<div class="note">colaborador</div>':ow==='JEFE'?esc(e.sale.jefe)+'<div class="note">jefe inmediato</div>':AREAS[ow]||'—'}${r?.esc?' <span class="pill p-bad">Escalado</span>':''}</td><td class="n">${e.p==='ENTREGADO'?'—':days}</td><td class="n">${r?r.rem:'—'}</td><td>${r?slaPill(r):sisTask(e)?slaPill(sisTask(e)):e.p==='PAGO'?`<span class="pill p-warn">vence ${fd(e.pay.dl)}</span>`:''}</td><td>${steps(e,true)}</td></tr>`}).join('')||'<tr><td class="note">Sin solicitudes en este filtro.</td></tr>'}</table></div>`;
};
after.seguimiento=()=>$$('[data-sa]').forEach(b=>b.onclick=()=>{S.segArea=b.dataset.sa;render()});
/* ---------- Perfil de ingeniero: Mis equipos ---------- */
VIEWS.misequipos=()=>{const g=engCur()||engList()[0],cl=g.clinicas,its=S.items.filter(e=>cl.includes(e.CLINICA));
  const n=(l,f)=>l.filter(f).length,al=e=>!e.p&&baseSt(e)==='ALERTA',ve=e=>!e.p&&baseSt(e)==='VENCIDO',dx=e=>e.p==='CONFIRMADO',en=e=>['AGENDA','ENTREGA','DONACION'].includes(e.p);
  const fc=S.meqClin&&cl.includes(S.meqClin)?S.meqClin:'';const rows=its.filter(e=>!fc||e.CLINICA===fc).sort((a,b)=>due(a)<due(b)?-1:1);
  return `<div><h1>Mis equipos</h1><p class="sub">Vista de Sistemas para <b>${esc(engLabel(g))}</b>: solo los equipos y alertas de ${cl.length===1?'esta clínica':`estas ${cl.length} clínicas`}.${g.nombre?` Ingeniero a cargo hoy: ${esc(tCase(g.nombre))}.`:''} Si cambia el ingeniero, se reasigna en “Clínicas por ingeniero”.</p></div>
  <div class="grid g4">
   <div class="card kpi"><div class="l">Equipos en mis clínicas</div><div class="v">${its.length}</div><div class="s">${cl.length} clínica${cl.length>1?'s':''}</div></div>
   <div class="card kpi"><div class="l">Cumplen 5 años en ≤1 mes</div><div class="v" style="color:var(--warn)">${n(its,al)}</div><div class="s">Programar reemplazo</div></div>
   <div class="card kpi"><div class="l">Ya cumplieron 5 años</div><div class="v" style="color:var(--bad)">${n(its,ve)}</div><div class="s">Sin proceso iniciado</div></div>
   <div class="card kpi"><div class="l">Por diagnosticar · entregas</div><div class="v">${n(its,dx)} · ${n(its,en)}</div><div class="s">Tareas pendientes</div></div></div>
  <div class="eg-cl">${cl.map(c=>{const l=its.filter(e=>e.CLINICA===c);return `<div class="card eg-c"><b>${esc(c)}</b><div class="note">${l.length} equipos</div>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin:8px 0">${n(l,ve)?`<span class="pill p-bad">${n(l,ve)} cumplieron 5 años</span>`:''}${n(l,al)?`<span class="pill p-warn">${n(l,al)} por cumplir</span>`:''}${n(l,dx)?`<span class="pill p-info">${n(l,dx)} por diagnosticar</span>`:''}${n(l,en)?`<span class="pill p-info">${n(l,en)} por entregar</span>`:''}${!n(l,ve)&&!n(l,al)&&!n(l,dx)&&!n(l,en)?'<span class="pill p-ok">Sin pendientes</span>':''}</div>
    <div class="row" style="gap:6px"><button class="btn sm p" data-egt="${esc(c)}">Ver tareas</button><button class="btn sm" data-egf="${esc(c)}">Ver equipos</button></div></div>`}).join('')}</div>
  <div class="card"><div class="row" style="flex-wrap:wrap;gap:8px"><h2 style="margin:0">Equipos${fc?' · '+esc(fc):''}</h2><span class="sp"></span>${fc?'<button class="btn sm" data-egf="">Todas mis clínicas</button>':''}</div>
   <div class="tbl" style="margin-top:10px"><table><tr><th>Equipo</th><th>Clínica</th><th>Instalado</th><th>Cumple 5 años</th><th>Estado</th></tr>
   ${rows.map(e=>`<tr data-eq="${e._i}" style="cursor:pointer"><td><b class="mono">${esc(e.ID_ACTIVO)}</b><div class="note">${esc(eqName(e))}</div></td><td>${esc(e.CLINICA)}<div class="note">${esc(e.SERVICIO)}</div></td><td class="mono">${fd(e.FECHA_ADQUISICION)}</td><td class="mono">${fd(due(e))}</td><td>${pill(stOf(e))}${e.p&&!DESTR.includes(e.p)?'<div>'+steps(e,true)+'</div>':''}</td></tr>`).join('')}</table></div></div>`};
after.misequipos=()=>{$$('[data-egt]').forEach(b=>b.onclick=()=>{S.engClinic=b.dataset.egt;S.dxId=null;go('ingeniero')});$$('[data-egf]').forEach(b=>b.onclick=()=>{S.meqClin=b.dataset.egf;render()})};
/* ---------- Administrador: Ingenieros y clínicas ---------- */
VIEWS.ingenieros=()=>{const L=engList(),all=[...new Set(S.items.map(e=>e.CLINICA))].sort(),cnt={};S.items.forEach(e=>cnt[e.CLINICA]=(cnt[e.CLINICA]||0)+1);
  const asg={};L.forEach(g=>g.clinicas.forEach(c=>(asg[c]??=[]).push(g)));const sin=all.filter(c=>!asg[c]);
  const ed=S.engEdit==='new'?{id:'',nombre:'',correo:'',clinicas:[]}:S.engEdit?L.find(g=>g.id===S.engEdit):null;const sel=new Set(S.engSel||ed?.clinicas||[]);const q=(S.engQ||'').toLowerCase();
  const alr=g=>S.items.filter(e=>g.clinicas.includes(e.CLINICA)&&!e.p&&soon(e)).length;
  return `<div><h1>Clínicas por ingeniero</h1><p class="sub">Cada acceso es un grupo de clínicas que ve un ingeniero de Sistemas: solo sus equipos y alertas. Las clínicas se quedan; el ingeniero a cargo puede cambiar sin rehacer nada. ${GAS?'Se guarda en la pestaña <b>Ingenieros</b> del mismo Sheets; quien entra con el correo registrado ve ese acceso.':'Al publicarlo en Apps Script se guarda en la pestaña <b>Ingenieros</b> del Sheets y quien entra con el correo registrado ve ese acceso.'}</p></div>
  <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn p" data-ege="new">+ Asignar clínicas a un ingeniero</button><span class="note">${L.length} accesos · ${all.length-sin.length} de ${all.length} clínicas con acceso</span></div>
  ${sin.length?`<div class="banner"><div><b>Clínicas sin acceso de Sistemas (${sin.length}):</b> ${sin.slice(0,12).map(c=>esc(tCase(c))).join(', ')}${sin.length>12?'…':''}. En el demo solo se configuran unos escenarios; en operación cada clínica tendría uno.</div></div>`:''}
  ${ed?`<div class="card eg-ed"><h2>${ed.id?'Editar acceso':'Nuevo acceso'}</h2>
   <div class="grid g2"><label>Ingeniero a cargo (puede cambiar)<input id="egn" value="${esc(ed.nombre)}" placeholder="Nombre completo"></label><label>Correo con el que entra<input id="egm" type="email" value="${esc(ed.correo)}" placeholder="nombre.apellido@…"></label></div>
   <div class="row" style="margin:12px 0 6px;gap:8px;flex-wrap:wrap"><b>Clínicas del acceso</b><span class="note">${sel.size} seleccionada${sel.size===1?'':'s'}</span><span class="sp"></span><input id="egq" placeholder="Buscar clínica" value="${esc(S.engQ||'')}" style="max-width:220px"></div>
   <div class="eg-pick">${all.filter(c=>!q||c.toLowerCase().includes(q)).map(c=>{const o=(asg[c]||[]).filter(g=>g.id!==ed.id);return `<label class="${sel.has(c)?'on':''}"><input type="checkbox" data-egc="${esc(c)}" ${sel.has(c)?'checked':''}><span><b>${esc(c)}</b><span class="note">${cnt[c]} equipos${o.length?' · también en '+o.map(g=>esc(engLabel(g))).join(', '):''}</span></span></label>`}).join('')}</div>
   <div class="row" style="gap:8px;margin-top:12px"><button class="btn p" data-egs>Guardar</button><button class="btn" data-egx>Cancelar</button></div></div>`:''}
  <div class="tbl"><table><tr><th>Acceso (clínicas)</th><th>Ingeniero a cargo</th><th class="n">Equipos</th><th class="n">Alertas</th><th></th></tr>
  ${L.map(g=>`<tr><td><b>${esc(engLabel(g))}</b><div class="eg-chips" style="margin-top:4px">${g.clinicas.map(c=>`<span>${esc(c)}</span>`).join('')}</div></td><td>${g.nombre?esc(tCase(g.nombre)):'<span class="note">Sin asignar</span>'}<div class="note mono">${esc(g.correo||'')}</div></td><td class="n">${sum(g.clinicas,c=>cnt[c]||0)}</td><td class="n">${alr(g)}</td>
   <td><div class="row" style="gap:6px;justify-content:flex-end"><button class="btn sm p" data-egv="${g.id}">Ver como</button><button class="btn sm" data-ege="${g.id}">Editar</button><button class="btn sm" data-egd="${g.id}">Quitar</button></div></td></tr>`).join('')}</table></div>`};
after.ingenieros=()=>{const keep=()=>{S.engN=$('#egn')?.value;S.engM=$('#egm')?.value};
  $$('[data-ege]').forEach(b=>b.onclick=()=>{S.engEdit=b.dataset.ege;S.engSel=null;S.engQ='';render();$('.eg-ed')?.scrollIntoView({behavior:'smooth',block:'start'})});
  $('[data-egx]')&&($('[data-egx]').onclick=()=>{S.engEdit=null;S.engSel=null;render()});
  $$('[data-egc]').forEach(b=>b.onchange=()=>{const ed=S.engEdit==='new'?[]:engList().find(g=>g.id===S.engEdit)?.clinicas||[];const s=new Set(S.engSel||ed);b.checked?s.add(b.dataset.egc):s.delete(b.dataset.egc);S.engSel=[...s];const n=$('#egn').value,m=$('#egm').value;render();$('#egn').value=n;$('#egm').value=m});
  $('#egq')&&($('#egq').oninput=ev=>{const n=$('#egn').value,m=$('#egm').value,p=ev.target.selectionStart;S.engQ=ev.target.value;render();$('#egn').value=n;$('#egm').value=m;const q=$('#egq');q.focus();q.setSelectionRange(p,p)});
  $('[data-egs]')&&($('[data-egs]').onclick=()=>{const L=engList(),nom=$('#egn').value.trim(),mail=$('#egm').value.trim(),cur=S.engEdit==='new'?null:L.find(g=>g.id===S.engEdit),cl=[...new Set(S.engSel||cur?.clinicas||[])].sort();
    if(!cl.length)return toast('Elige al menos una clínica');
    if(cur){cur.nombre=nom;cur.correo=mail;cur.clinicas=cl}else L.push({id:'ACC-'+(Math.max(0,...L.map(g=>+String(g.id).replace(/\D/g,'')||0))+1),nombre:nom,correo:mail||(nom?engMail(nom):''),clinicas:cl});
    S.engEdit=null;S.engSel=null;save();engSave();render();toast('Acceso guardado')});
  $$('[data-egd]').forEach(b=>b.onclick=()=>{const L=engList(),i=L.findIndex(g=>g.id===b.dataset.egd);if(i<0||!confirm(`¿Quitar el acceso de ${engLabel(L[i])}? Esas clínicas quedarán sin acceso de Sistemas.`))return;L.splice(i,1);save();engSave();render()});
  $$('[data-egv]').forEach(b=>b.onclick=()=>setRole('ing',b.dataset.egv))};
function engSave(){if(!GAS)return;google.script.run.withFailureHandler(err=>toast('No se pudo guardar en la hoja: '+(err&&err.message||err))).saveIngenieros(engList().map(g=>[g.id,g.nombre,g.correo,g.clinicas.join(' | ')]))}
function frozenNote(e){
  if(e.p==='PAGO')return `Apartado para ${esc(e.buyer)}. Debe transferir y subir el váucher a más tardar el ${fd(e.pay.dl)}${e.pay.rej?' (Ingresos no encontró el primer depósito)':''}.`;
  if(e.p==='DEPOSITO')return `Apartado para ${esc(e.buyer)} mientras Ingresos valida el váucher.`;return ''}
function docsOf(e){const d=[],a=(n,ok,x)=>d.push({n,ok:!!ok,x:typeof x==='string'?x:''}),p=e.p;if(!p)return d;
  a('Diagnóstico con foto',e.dx);if(e.dx&&e.dx.enciende!=='no'&&['Escritorio','Laptop'].includes(tipo(e)))a('Borrado seguro del disco',['borrado','retirado'].includes(e.dx.disco),e.dx.disco==='retirado'?'Disco retirado y destruido':'Hecho en el diagnóstico');
  if(REUS.includes(p)){a('Visto bueno de Activo Fijo',p!=='REUSO_VB');a('Acta de reasignación',p==='REUSADO',e.sal?.acta)}
  else if(DESTR.includes(p)||p==='DEST_VB'){if(e.sal?.tipo==='DEST')a('Visto bueno de Activo Fijo',p!=='DEST_VB');a('Certificado de destrucción con manejo ambiental',p==='DESTRUIDO',e.sal?.cert)}
  else if(DON.includes(p)){a('Acta de recepción de la donataria',e.don?.acta||p==='DONADO',e.don?.acta);a('Factura de la donataria',e.don?.factura,e.don?.factura);a('Revisión de Fiscal',e.don?.fiscal,e.don?.fiscal)}
  else if(e.sale){a('Formato SGC-N4-60 aceptado',e.sale.acepta,e.sale.folio);a('Comprobante de transferencia',e.pay?.file&&p!=='PAGO',e.pay?.file);a('Factura a público en general',e.fac,e.fac);a('Acta de entrega con foto',p==='ENTREGADO')}
  return d}
function openEq(i){const e=S.items[i],r=curReq(e),cp=curPrice(e),verP=curRole()!=='ing',docs=docsOf(e),falt=docs.filter(d=>!d.ok).length,fin=['ENTREGADO','DESTRUIDO','DONADO','REUSADO'].includes(e.p);
 const kv=(l,v)=>v?`<div><span class="note">${l}</span><b>${v}</b></div>`:'';
 const datos=[verP&&e.price?kv('Precio, IVA incluido',money(e.price.aut)):'',verP&&cp&&['PUBLICADO','SUBASTA'].includes(e.p)?kv(cp.auction?'Mejor oferta':'Precio hoy',money(cp.v)):'',e.buyer?kv('Comprador',esc(nom(e.buyer))):'',e.sale?kv('Folio de venta',esc(e.sale.folio)):'',e.p==='ENTREGA'?kv('Cita de entrega',`${fd(e.cita.d)} ${esc(e.cita.h)}`):'',e.sal?.area?kv('Se reutiliza en',esc(e.sal.area)):'',e.sal?.recibe?kv('Lo recibe',esc(e.sal.recibe)):'',e.don?.org?kv('Donataria',esc(e.don.org)):''].join('');
 $('#drawer').innerHTML=`<div class="drawer"><div class="fm"><div class="row"><h2>${esc(e.ID_ACTIVO)}</h2>${pill(stOf(e))}<span class="sp"></span><button class="btn sm" data-exp="${e._i}">Imprimir</button><button class="btn sm" data-close>Cerrar</button></div>
 ${fEq(e)}
 <details class="xd"><summary>Datos del inventario</summary><div class="note">${esc(e.CLINICA)} (${esc(e.MUNICIPIO)}, ${esc(e.ESTADO)}) · ${esc(e.SERVICIO)} ${esc(e.UBICACION)} · serie ${esc(e.NUM_SERIE)}<br>Fin de vida útil ${fd(due(e))} · responsable ${esc(e.INGENIERO)}${e.as?`<br>Inventario: ${aspill(e.as['ESTATUS'])} → ${aspill(asStatus(e))} · área ${esc(e.as['AREA'])} · zona ${esc(e.as['ZONA'])}${e.as['# DE SERIE NUEVO EQUIPO']?' · equipo nuevo '+esc(e.as['# DE SERIE NUEVO EQUIPO']):''}${e.as['# DE TICKET']?' · ticket '+esc(e.as['# DE TICKET']):''}`:''}</div></details>
 <div class="card xb"><h3><i>1</i>Avance</h3>${e.p?steps(e):'<p class="note">Sigue en uso. Entra al proceso cuando llegue su reemplazo.</p>'}
  ${r?`<p class="xq">${fin?'':'Falta: '}<b>${RT[r.type].n}</b>. Lo tiene <b>${AREAS[RT[r.type].a]}</b> desde el ${fd(r.created)}${r.rem?` · ${r.rem} recordatorio(s)`:''}${r.esc?' · escalada':''}.</p>`:e.p&&!fin&&OWNER[e.p]?`<p class="xq">Lo tiene <b>${AREAS[OWNER[e.p]]||OWNER[e.p]}</b>.</p>`:fin?'<p class="xq">Proceso terminado.</p>':''}
  ${FROZEN.includes(e.p)?`<p class="note">${frozenNote(e)}</p>`:''}${e.dxQ&&e.p==='CONFIRMADO'?`<p class="note">Pregunta de Activo Fijo: ${esc(e.dxQ)}</p>`:''}
  ${datos?`<div class="dxr">${datos}</div>`:''}</div>
 ${docs.length?`<div class="card xb"><h3><i>2</i>Documentos<span class="sp"></span>${falt?`<span class="pill ${fin?'p-bad':'p-warn'}">${falt===1?'Falta 1':'Faltan '+falt}</span>`:'<span class="pill p-ok">Completo</span>'}</h3><ul class="docs">${docs.map(d=>`<li class="${d.ok?'ok':''}"><i aria-hidden="true">${d.ok?'✓':''}</i><span>${d.n}${d.ok&&d.x?`<small>${esc(d.x)}</small>`:''}</span><em>${d.ok?'Listo':'Falta'}</em></li>`).join('')}</ul></div>`:''}
 <div class="card xb"><h3><i>${docs.length?3:2}</i>Bitácora</h3><ul class="tl" style="margin-top:10px">${e.hist.slice().reverse().map(h=>`<li class="${h.k}"><span class="mono note">${fd(h.d)}</span><span class="dot"></span><span>${esc(sinPrecio(h.t))}<div class="note">${AREAS[h.a]||''}</div></span></li>`).join('')||'<li><span></span><span></span><span class="note">Sin movimientos.</span></li>'}</ul></div></div></div>`;bindClose();$('[data-exp]').onclick=()=>openExp(e._i);}
/* ================= BAZAR, CUENTAS Y COMPRAS ================= */
/* El colaborador crea su cuenta, confirma su correo, ve solo los equipos de su ciudad, aparta y paga por transferencia dentro de CICLO. */
const LS_SES='cicla-sesion';
const accById=id=>(S.cuentas||[]).find(u=>u.id===id)||null;
function curUser(){let id='';try{id=localStorage.getItem(LS_SES)||''}catch(e){}return accById(id)}
function setSes(id){try{id?localStorage.setItem(LS_SES,id):localStorage.removeItem(LS_SES)}catch(e){}}
async function hashPw(email,pw){const s='cicla|'+String(email).toLowerCase()+'|'+pw;
  try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
  catch(e){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return 'f'+(h>>>0).toString(16)}}
const ciudades=()=>[...new Set(S.items.map(e=>String(e.MUNICIPIO||'').trim()).filter(Boolean))].sort();
const clinicasDe=c=>[...new Set(S.items.filter(e=>nkey(e.MUNICIPIO)===nkey(c)).map(e=>e.CLINICA))].sort();
const enVenta=e=>['PUBLICADO','SUBASTA'].includes(e.p);
const okMail=v=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(v||''));
const PRUEBA={email:'prueba@ciclo.mx',pw:'ciclo2026'};
/* Cuenta de prueba para que cualquiera vea el Bazar y haga una compra de ejemplo: sin límite de compras ni días de prioridad. */
function cuentaPrueba(){S.cuentas??=[];let u=S.cuentas.find(x=>x.email===PRUEBA.email);if(!u){u={id:'U-prueba',nombre:'Cuenta de prueba',email:PRUEBA.email,emp:'',ciudad:'',clinica:'',hash:'',pw0:PRUEBA.pw,conf:true,tok:'',alta:S.today,prueba:true,demo:true};S.cuentas.unshift(u)}
  if(!u.ciudad||!S.items.some(e=>nkey(e.MUNICIPIO)===nkey(u.ciudad))){const by={};S.items.filter(enVenta).forEach(e=>by[e.MUNICIPIO]=(by[e.MUNICIPIO]||0)+1);const c=Object.entries(by).sort((a,b)=>b[1]-a[1])[0]?.[0]||ciudades()[0];u.ciudad=c;u.clinica=clinicasDe(c)[0]||''}return u}
function demoCuentas(){return ['Karla Méndez · Recepción',...BUYERS].map((b,k)=>{const n=b.split(' · ')[0],e=S.items[(k*97+11)%S.items.length];
  return{id:'U-demo'+k,nombre:n,email:n.toLowerCase().normalize('NFD').replace(/[^a-z ]/g,'').trim().replace(/\s+/g,'.')+'@demo.ciclo',emp:k%2?String(104500+k):'',ciudad:e.MUNICIPIO,clinica:e.CLINICA,hash:'',conf:true,tok:'',alta:addD(S.today,-60),demo:true}})}
/* La cuenta de ejemplo vive en la ciudad con más equipos en el Bazar. */
function cuentaEjemplo(){const u=(S.cuentas||[]).find(x=>x.id==='U-demo0');if(!u)return null;const by={};S.items.filter(enVenta).forEach(e=>by[e.MUNICIPIO]=(by[e.MUNICIPIO]||0)+1);
  const c=Object.entries(by).sort((a,b)=>b[1]-a[1])[0]?.[0];if(c&&!S.items.some(e=>e.buyerId===u.id)){u.ciudad=c;u.clinica=clinicasDe(c)[0]}return u}
function mailConfirm(u){mailTo(u.email,'[CICLO] Confirma tu correo',[`Hola, ${nom(u.nombre)}. Gracias por crear tu cuenta en el Bazar de CICLO.`,'Confirma tu correo para poder apartar y comprar equipos.'],[{t:'Confirmar mi correo',a:'confirmar='+u.tok}],null,'COM')}
function confirmarCuenta(tok){const u=(S.cuentas||[]).find(x=>x.tok&&x.tok===tok);if(!u){toast('El enlace de confirmación ya no es válido');return}
  if(!u.conf){u.conf=true;u.confD=S.today;save()}setSes(u.id);if(curRole()!=='admin')S.role='com';S.view='bazar';render();toast('Correo confirmado. Ya puedes comprar')}

/* ---------- Bazar ---------- */
const specOf=e=>`${e.PROCESADOR?esc(e.PROCESADOR)+' · '+e.RAM_GB+' GB · '+(e.dx?.disco==='retirado'?'sin disco':esc(e.ALMACENAMIENTO))+'<br>':''}${tipo(e)==='Escritorio'?(e.dx?.monitor==='no'?'Sin monitor':'Con monitor')+' · ':''}estética ${e.dx?.estetica||'A'}${e.dx?.acc?.length?' · incluye '+esc(e.dx.acc.join(', ').toLowerCase()):''}`;
function bzCard(e,u){const cp=curPrice(e),cb=canBuy(e,u),f=fotoOf(e.dx?.foto);
  return `<div class="prod" data-bz="${e._i}" role="button" tabindex="0">${f?`<img class="bz-img" src="${f}" alt="">`:''}
   <div class="bz-cl">📍 ${esc(tCase(e.CLINICA))}</div><div class="row"><span class="pill ${cp.auction?'p-bad':e.price.adj?'p-warn':'p-sd'}">${cp.auction?'Subasta · cierra '+fd(e.auc.end):e.price.adj?'Bajó de precio':'Disponible'}</span>${!cb.ok&&/Prioridad/.test(cb.msg)?`<span class="pill p-mut">Para ti desde el ${fd(addD(e.pub,C().prio))}</span>`:''}</div>
   <b>${esc(eqName(e))}</b><div class="spec">${specOf(e)}</div>
   <div>${!cp.auction&&e.price?.lista>cp.v?`<span class="list-pr">${money2(e.price.lista)}</span> `:''}<span class="price">${cp.auction?(cp.bids?'mejor oferta '+money(cp.v):'desde '+money(e.auc.min)):money2(cp.v)}</span> <span class="iva">IVA incluido</span></div>
   <div class="spec">Se recoge en <b>${esc(tCase(e.CLINICA))}</b></div><span class="btn ${cb.ok?'h':''}">${cb.ok?(cp.auction?'Ver y ofertar':'Ver y comprar'):'Ver detalle'}</span></div>`}
VIEWS.bazar=()=>{const u=curUser(),adm=curRole()==='admin';if(!u&&!adm)return cuentaForm();const cs=ciudades();
  const city=u&&!adm?u.ciudad:(S.bzCity&&cs.includes(S.bzCity)?S.bzCity:(S.bzCity=cs.slice().sort((a,b)=>S.items.filter(e=>enVenta(e)&&e.MUNICIPIO===b).length-S.items.filter(e=>enVenta(e)&&e.MUNICIPIO===a).length)[0]||''));
  const L=S.items.filter(e=>enVenta(e)&&nkey(e.MUNICIPIO)===nkey(city)).sort((a,b)=>(a.p==='SUBASTA')-(b.p==='SUBASTA')||curPrice(a).v-curPrice(b).v);
  const ap=S.items.filter(e=>FROZEN.includes(e.p)&&nkey(e.MUNICIPIO)===nkey(city)).length;
  return `<div class="row"><div><h1>Bazar de equipo de cómputo</h1><p class="sub">Equipo usado de las clínicas de <b>${esc(tCase(city))}</b>, revisado por Sistemas y con la información borrada. Factura a público en general, IVA incluido. Se recoge en la clínica; no hay envíos.</p></div><span class="sp"></span>
   ${adm?`<label class="note" for="bzc">Ciudad</label><select id="bzc">${cs.map(c=>`<option ${c===city?'selected':''}>${esc(c)}</option>`).join('')}</select>`:`<span class="note">${esc(u.nombre)}</span>`}</div>
   ${adm?'<p class="note">Vista de administrador: eliges la ciudad. Cada comprador solo ve la ciudad de su cuenta.</p>':''}
   ${u&&!u.conf&&!adm?`<div class="banner"><div style="flex:1 1 300px"><b>Confirma tu correo para poder comprar.</b> Te enviamos un enlace a ${esc(u.email)}.</div><button class="btn sm" id="bzrc">Reenviar correo</button>${!GAS?'<button class="btn sm" data-v="cuenta">Ver el correo (simulado)</button>':''}</div>`:''}
   <p class="note">${L.length} equipo${L.length===1?'':'s'} disponible${L.length===1?'':'s'} en ${new Set(L.map(e=>e.CLINICA)).size} clínica${new Set(L.map(e=>e.CLINICA)).size===1?'':'s'} de ${esc(tCase(city))}${ap?` · ${ap} apartado${ap===1?'':'s'} en proceso de compra (no se muestran)`:''}. <b>Stock en tiempo real:</b> si alguien aparta un equipo, desaparece al instante para los demás.</p>
   <div class="prods">${L.map(e=>bzCard(e,u)).join('')||'<div class="card"><p class="note" style="margin:0">Por ahora no hay equipos disponibles en tu ciudad.</p></div>'}</div>
   <p class="note">Reglas: máximo ${C().max} equipos por persona al año · ${C().prio} días de prioridad para el personal de la clínica donde está el equipo · algunos equipos salen en subasta y reciben ofertas hasta su cierre · si no se vende en ${C().plazo.sinVenta} días tiene hasta ${C().rondas??2} rondas de ${C().plazo.ronda??3} días con precio más bajo o en subasta.</p>`};
after.bazar=()=>{bindCuenta();$('#bzc')&&($('#bzc').onchange=ev=>{S.bzCity=ev.target.value;render()});$('#bzrc')&&($('#bzrc').onclick=()=>{mailConfirm(curUser());save();toast('Te reenviamos el correo de confirmación')});
  $$('[data-bz]').forEach(c=>{c.onclick=()=>openProd(+c.dataset.bz);c.onkeydown=ev=>{if(ev.key==='Enter')openProd(+c.dataset.bz)}})};
function openProd(i,st){const e=S.items[i],u=curUser();if(!e)return;st=st||{acepta:false};
  if(!enVenta(e)){closeDrawer();render();toast('Este equipo ya no está disponible');return}
  const cp=curPrice(e),cb=canBuy(e,u),auc=e.p==='SUBASTA',minBid=auc?r50(Math.max(e.auc.min,cp.v+(e.auc.bids.length?50:0))):0,f=fotoOf(e.dx?.foto);
  fDrawer(esc(eqName(e)),`<p class="bz-eye" id="bzeye" hidden></p>
   <div class="dxr"><div><span class="note">Precio, IVA incluido</span><b>${auc?(cp.bids?'Mejor oferta '+money(cp.v):'Desde '+money(e.auc.min)):money2(cp.v)}</b></div><div><span class="note">Se recoge en</span><b>${esc(tCase(e.CLINICA))}</b></div><div><span class="note">Factura</span><b>Público en general</b></div><div><span class="note">Código</span><b class="mono">${esc(e.ID_ACTIVO)}</b></div></div>
   <h3>Cómo está</h3>${dxResumen(e)}
   ${!cb.ok?`<div class="banner"><div>${esc(cb.msg)}.</div>${!u?'<button class="btn sm h" data-v="bazar" data-close>Entrar o crear cuenta</button>':''}</div>`:`
   ${auc?`<div class="fld"><label for="bid">${ob('Tu oferta')}</label><input type="number" id="bid" min="${minBid}" step="50" value="${minBid}"><span class="note">Mínimo ${money(minBid)}. Cierra el ${fd(e.auc.end)}; si ganas, se aparta a tu nombre.</span></div>`
     :`<details><summary>Ver el formato SGC-N4-60 prellenado</summary>${formatoDoc(e,cp.v,u)}</details>
   <div class="result">Al apartarlo tienes <b>${C().plazo.pago} día${C().plazo.pago>1?'s':''} hábil${C().plazo.pago>1?'es':''}</b> para transferir y subir tu comprobante. Mientras, nadie más lo puede comprar.</div>`}
   <label class="chk"><input type="checkbox" id="bzac" ${st.acepta?'checked':''}> <span>${ob(auc?'Acepto las condiciones de la subasta':'Acepto el formato SGC-N4-60')}: equipo usado, sin garantía, con la información borrada, factura a público en general y lo recojo en la clínica.</span></label>
   <div class="row fm-nav"><span class="sp"></span><button class="btn h" id="bzok">${auc?'Enviar oferta':'Apartar y comprar'}</button></div>`}`);
  VIEWING=e.ID_ACTIVO;presence();
  $('#bzac')&&($('#bzac').onchange=ev=>st.acepta=ev.target.checked);
  $('#bzok')&&($('#bzok').onclick=()=>{if(!st.acepta){toast('Falta aceptar las condiciones');return}const v=auc?+$('#bid').value:0;if(auc&&!(v>=minBid)){toast(`La oferta mínima es ${money(minBid)}`);return}
    const id=e.ID_ACTIVO;fresh(()=>{const e2=S.items.find(x=>x.ID_ACTIVO===id),u2=curUser();if(!e2||!enVenta(e2)){closeDrawer();render();toast('Alguien más lo apartó primero. Elige otro equipo');return}
      const c2=canBuy(e2,u2);if(!c2.ok){toast(c2.msg);return}
      if(auc){e2.auc.bids.push({who:u2.nombre,uid:u2.id,amount:v,d:S.today});H(e2,`Oferta de ${u2.nombre} por ${money(v)}`,'COM');save();closeDrawer();render();toast('Oferta registrada');return}
      startSale(e2,u2,curPrice(e2).v);save();closeDrawer();S.view='compras';render();toast('¡Listo! El equipo quedó apartado a tu nombre')})})}
function formatoDoc(e,amount,u){const s=e.sale||{};u=u||accById(e.buyerId)||{};const kv=rows=>`<table>${rows.map(([k,v])=>`<tr><th style="width:42%">${k}</th><td>${v}</td></tr>`).join('')}</table>`;
  return `<div class="carta"><div class="row"><b>FORMATO SGC-N4-60 · Solicitud de compra de activo usado</b><span class="sp"></span><span class="note mono">${esc(s.folio||'folio al apartar')}</span></div>
   <h3 style="margin-top:12px;text-align:left">Comprador</h3>${kv([['Nombre',esc(e.buyer||u.nombre||'')],['Correo',esc(s.email||u.email||'')],['No. de empleado',esc(s.emp||u.emp||'—')],['Centro de trabajo',esc(tCase(s.clinica||u.clinica||''))]])}
   <h3 style="margin-top:12px;text-align:left">Equipo</h3>${kv([['Marca',esc(e.MARCA)],['Modelo',esc(e.MODELO)],['No. de serie',esc(e.NUM_SERIE)],['Código de activo',esc(e.ID_ACTIVO)],['Clínica de entrega',esc(tCase(e.CLINICA))],['Precio, IVA incluido',money(amount??e.pay?.amount??e.price?.aut)],['Factura','Público en general']])}
   <div class="firma"><div><div class="sig">${s.acepta?'Aceptado '+fd(s.acepta):''}</div>Aceptación electrónica del comprador</div></div></div>`}

/* ---------- Mis compras ---------- */
/* Dónde va la compra y quién la tiene, para que el comprador vea si está detenida. */
function enCurso(x){const W={PAGO:['Tú','transferir y subir tu comprobante',C().plazo.pago],DEPOSITO:['Ingresos','validar tu transferencia',C().sla.ING],FACTURA:['Facturación','emitir el CFDI',C().sla.FAC],SALIDA:['Activo Fijo','autorizar la salida del equipo',C().sla.AF||2],AGENDA:['Sistemas','agendar tu entrega',C().sla.SIS],ENTREGA:['Tú','recoger tu equipo en la clínica',0]}[x.p];if(!W)return'';
  const r=curReq(x),d0=r?.created||[...x.hist].reverse()[0]?.d||S.today,dd=bizDiff(d0,S.today),tarde=W[2]&&dd>W[2];
  return `<div class="enc ${tarde?'late':''}"><span>Ahora lo tiene: <b>${W[0]}</b> · ${W[1]}</span><span class="pill ${tarde?'p-bad':'p-ok'}">${dd} día${dd===1?'':'s'} hábil${dd===1?'':'es'}${W[2]?` · meta ${W[2]}`:''}${tarde?' · va tarde':''}</span></div>`}
const surveyForm=x=>`<form class="card" data-sv="${x._i}" style="margin-top:8px;background:var(--surface2)"><b>¿Cómo fue tu experiencia?</b><div class="form" style="margin-top:8px">${['Proceso de compra','Tiempo de entrega','Estado del equipo'].map((l,k)=>`<div class="fld"><span class="lb">${l}</span><div class="seg">${[1,2,3,4,5].map(n=>`<label><input type="radio" name="q${k}" value="${n}" ${n===5?'checked':''}>${n}</label>`).join('')}</div></div>`).join('')}<div class="fld"><label for="svc${x._i}">Comentario</label><input type="text" id="svc${x._i}" name="c" placeholder="Opcional"></div></div><button class="btn p" style="margin-top:8px">Enviar encuesta</button></form>`;
VIEWS.compras=()=>{const u=curUser();if(!u)return cuentaForm();const b=C().banco;
  const mine=S.items.filter(x=>x.buyerId===u.id||(x.p==='SUBASTA'&&x.auc.bids.some(y=>y.uid===u.id)));
  return `<div><h1>Mis compras</h1><p class="sub">${esc(u.nombre)} · ${esc(u.email)}</p></div>
  ${mine.map(x=>`<div class="card"><div class="row">${eqLine(x)}<span class="sp"></span>${x.sale?`<span class="mono note">${x.sale.folio}</span>`:''}${pill(x.p)}</div>${x.p==='SUBASTA'?'':steps(x)}
   ${x.p==='SUBASTA'?`<p class="note">Tu oferta: <b>${money(Math.max(...x.auc.bids.filter(y=>y.uid===u.id).map(y=>y.amount)))}</b> · mejor oferta ${money(curPrice(x).v)} · cierra el ${fd(x.auc.end)}.</p>`:''}
   ${x.p==='PAGO'?`<div class="banner" style="margin-top:8px"><div style="flex:1 1 260px">${x.pay.rej?'<b style="color:var(--bad)">Ingresos no encontró tu transferencia.</b> Revisa el comprobante y vuelve a subirlo.<br>':''}<b>Transfiere ${money(x.pay.amount)}</b> · ${esc(b.banco)} · titular ${esc(b.titular)} · CLABE <span class="mono">${esc(b.clabe)}</span> · concepto <span class="mono">${esc(x.sale.folio)}</span><br><span class="note">Sube tu comprobante a más tardar el ${fd(x.pay.dl)}; si no, el equipo regresa al Bazar.</span></div><label class="btn sm h">Subir comprobante<input type="file" data-up="${x._i}" hidden accept="image/png,image/jpeg,.pdf"></label></div>
     <div class="row" style="margin-top:8px;gap:8px"><button class="btn sm" data-upej="${x._i}">Usar comprobante de ejemplo</button><button class="btn sm" data-cancel="${x._i}">Cancelar mi compra</button></div>`:''}
   ${enCurso(x)}
   ${x.p==='DEPOSITO'?'<p class="note">Ingresos está validando tu transferencia.</p>':''}${['FACTURA','SALIDA'].includes(x.p)?'<p class="note">Pago recibido. Te avisaremos por correo la fecha de entrega con el ingeniero de tu clínica.</p>':''}${x.p==='AGENDA'?`<p class="note">Tu factura está lista (${esc(x.fac||'')}). Sistemas te avisará la fecha de entrega.</p>`:''}
   ${x.p==='ENTREGA'?`<p class="note"><b>Tu equipo está listo.</b> Cita: ${fd(x.cita.d)} a las ${esc(x.cita.h)} en ${esc(tCase(x.CLINICA))}. Lleva tu gafete o una identificación.</p>`:''}
   ${x.p==='ENTREGADO'&&!x.survey?surveyForm(x):''}${x.survey?`<p class="note">Tu calificación: ${(sum(x.survey.q)/3).toFixed(1)} / 5. ¡Gracias!</p>`:''}</div>`).join('')||`<div class="card"><p style="margin:0">Aún no tienes compras. <a href="#" data-v="bazar">Ver el Bazar</a></p></div>`}`};
after.compras=()=>{bindCuenta();const up=(x,f)=>saveArch(x,f,r=>{uploadVoucher(x,r.name,r.id);save();render();toast('Comprobante enviado. Ingresos lo validará')});
  $$('[data-cancel]').forEach(b=>b.onclick=()=>{const x=S.items[+b.dataset.cancel];confirmBox(`Vas a cancelar tu compra de <b>${esc(eqName(x))}</b>. El equipo queda disponible para otra persona.`,'Cancelar mi compra',()=>{release(x,'El comprador canceló su compra');save();render();toast('Compra cancelada')})});
  $$('[data-up]').forEach(inp=>inp.onchange=()=>{if(inp.files[0])readArch(inp.files[0],f=>up(S.items[+inp.dataset.up],f))});
  $$('[data-upej]').forEach(b=>b.onclick=()=>{const x=S.items[+b.dataset.upej];up(x,ejemploPng('vou',x))});
  $$('[data-sv]').forEach(f=>f.onsubmit=ev=>{ev.preventDefault();const x=S.items[+f.dataset.sv];x.survey={d:S.today,q:[0,1,2].map(k=>+f['q'+k].value),c:f.c.value.trim()};save();render();toast('Gracias por tu respuesta')})};

/* ---------- Cuenta ---------- */
function cuentaForm(){const m=S.ctaModo||'entrar',cs=ciudades(),f=S.ctaDraft||(S.ctaDraft={});
  return `<div class="card bz-auth"><img src="${$('.navlogo')?.src||''}" alt="CICLO" class="bz-logo"><h1>Bazar de equipo de cómputo</h1><p class="sub">Para ver los equipos de tu ciudad y comprar, entra con tu cuenta.</p>
   <div class="tabs"><button type="button" data-cm="entrar" class="${m==='entrar'?'on':''}">Entrar</button><button type="button" data-cm="crear" class="${m==='crear'?'on':''}">Crear cuenta</button></div>
   ${m==='entrar'?`<form id="ctaf" class="form fm-g" style="margin-top:12px"><div class="fld"><label for="ce">Correo</label><input type="email" id="ce" autocomplete="username" value="${esc(f.email||'')}"></div><div class="fld"><label for="cp">Contraseña</label><input type="password" id="cp" autocomplete="current-password"></div>
     <div class="row fm-nav" style="grid-column:1/-1"><button type="button" class="btn" id="ctej">Entrar con la cuenta de prueba</button><span class="sp"></span><button class="btn h" type="submit">Entrar</button></div>
     <p class="note" style="grid-column:1/-1;margin:0">Cuenta de prueba para el demo: <b class="mono">${PRUEBA.email}</b> · contraseña <b class="mono">${PRUEBA.pw}</b></p></form>`
   :`<form id="ctaf" class="form fm-g" style="margin-top:12px">
     <div class="fld"><label for="cn">${ob('Nombre completo')}</label><input type="text" id="cn" autocomplete="name" value="${esc(f.nombre||'')}"></div>
     <div class="fld"><label for="ce">${ob('Correo')}</label><input type="email" id="ce" autocomplete="email" value="${esc(f.email||'')}"><span class="note">Te enviaremos un enlace para confirmarlo.</span></div>
     <div class="fld"><label for="cp">${ob('Contraseña')}</label><input type="password" id="cp" autocomplete="new-password"><span class="note">Mínimo 8 caracteres.</span></div>
     <div class="fld"><label for="cc">${ob('Ciudad')}</label><select id="cc"><option value="">Elige tu ciudad</option>${cs.map(c=>`<option ${f.ciudad===c?'selected':''}>${esc(c)}</option>`).join('')}</select></div>
     <div class="fld"><label for="ck">${ob('Centro de trabajo')}</label><select id="ck"><option value="">${f.ciudad?'Elige tu clínica':'Primero elige la ciudad'}</option>${f.ciudad?[...clinicasDe(f.ciudad),'Oficinas corporativas'].map(c=>`<option ${f.clinica===c?'selected':''}>${esc(c)}</option>`).join(''):''}</select></div>
     <div class="fld"><label for="cx">Número de empleado <span class="note">Opcional</span></label><input type="text" id="cx" inputmode="numeric" value="${esc(f.emp||'')}"></div>
     <div class="row fm-nav" style="grid-column:1/-1"><span class="sp"></span><button class="btn h" type="submit">Crear cuenta</button></div></form>`}</div>`}
function bindCuenta(){if(!$('#ctaf'))return;const f=S.ctaDraft||(S.ctaDraft={});const keep=()=>[['cn','nombre'],['ce','email'],['cx','emp']].forEach(([i,k])=>{const x=$('#'+i);if(x)f[k]=x.value});
  const entra=u=>{setSes(u.id);S.ctaDraft=null;if(curRole()!=='admin')S.role='com';S.view='bazar';save();render();toast('¡Hola, '+nom(u.nombre)+'!')};
  $$('[data-cm]').forEach(b=>b.onclick=()=>{keep();S.ctaModo=b.dataset.cm;render()});
  $('#cc')&&($('#cc').onchange=ev=>{keep();f.ciudad=ev.target.value;f.clinica='';render()});$('#ck')&&($('#ck').onchange=ev=>f.clinica=ev.target.value);
  $('#ctej')&&($('#ctej').onclick=()=>fresh(()=>entra(cuentaPrueba())));
  $('#ctaf').onsubmit=async ev=>{ev.preventDefault();keep();const email=String(f.email||'').trim().toLowerCase(),pw=$('#cp').value;
    if(!okMail(email)){toast('Escribe un correo válido');return}
    if((S.ctaModo||'entrar')==='entrar'){if(email===PRUEBA.email)cuentaPrueba();const u=(S.cuentas||[]).find(x=>x.email===email);if(!u||!(u.pw0?pw===u.pw0:(u.hash&&u.hash===await hashPw(email,pw)))){toast('Correo o contraseña incorrectos');return}entra(u);return}
    const dom=String(C().dominio||'').trim().replace(/^@/,'').toLowerCase();if(dom&&!email.endsWith('@'+dom)){toast(`Usa tu correo institucional (@${dom})`);return}
    const nombre=String(f.nombre||'').trim();if(nombre.length<3){toast('Escribe tu nombre completo');return}if(pw.length<8){toast('La contraseña debe tener al menos 8 caracteres');return}
    if(!f.ciudad){toast('Elige tu ciudad');return}if(!f.clinica){toast('Elige tu centro de trabajo');return}if(f.emp&&!/^\d{3,10}$/.test(String(f.emp).trim())){toast('El número de empleado solo lleva números');return}
    const hash=await hashPw(email,pw);fresh(()=>{if((S.cuentas||[]).some(x=>x.email===email)){S.ctaModo='entrar';render();toast('Ya existe una cuenta con ese correo. Entra con tu contraseña');return}
      const u={id:'U-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),nombre,email,emp:String(f.emp||'').trim(),ciudad:f.ciudad,clinica:f.clinica,hash,conf:false,tok:Math.random().toString(36).slice(2)+Date.now().toString(36),alta:S.today};
      (S.cuentas??=[]).push(u);mailConfirm(u);entra(u);toast('Cuenta creada. Revisa tu correo para confirmarla')})}}
const misCorreos=u=>{const l=S.mails.map((m,i)=>[m,i]).filter(([m])=>m.to===u.email).slice(0,20);return l.length?`<div class="card"><h2>Correos que te enviamos</h2><p class="note">${GAS?'También llegan a tu bandeja de correo.':'En este archivo los correos son simulados: ábrelos para usar sus botones.'}</p><div class="log" style="margin-top:8px">${l.map(([m,i])=>`<div class="logi row" data-mail="${i}" style="cursor:pointer"><b style="flex:1 1 240px;min-width:0">${esc(m.subj)}</b><span class="mono note">${fd(m.d)}</span></div>`).join('')}</div></div>`:''};
VIEWS.cuenta=()=>{const u=curUser();if(!u)return cuentaForm();
  return `<div><h1>Mi cuenta</h1></div><div class="card"><div class="dxr"><div><span class="note">Nombre</span><b>${esc(u.nombre)}</b></div><div><span class="note">Correo</span><b>${esc(u.email)}</b></div><div><span class="note">Ciudad</span><b>${esc(tCase(u.ciudad))}</b></div><div><span class="note">Centro de trabajo</span><b>${esc(tCase(u.clinica))}</b></div><div><span class="note">No. de empleado</span><b>${esc(u.emp||'—')}</b></div><div><span class="note">Correo confirmado</span><b>${u.conf?'Sí':'Pendiente'}</b></div></div>
   <div class="form" style="margin-top:12px"><div class="fld"><label for="cuc">Ciudad</label><select id="cuc">${ciudades().map(c=>`<option ${nkey(c)===nkey(u.ciudad)?'selected':''}>${esc(c)}</option>`).join('')}</select></div><div class="fld"><label for="cuk">Centro de trabajo</label><select id="cuk">${[...clinicasDe(u.ciudad),'Oficinas corporativas'].map(c=>`<option ${c===u.clinica?'selected':''}>${esc(c)}</option>`).join('')}</select></div></div>
   <div class="row" style="margin-top:12px;gap:8px">${!u.conf?'<button class="btn" id="ctrc">Reenviar correo de confirmación</button>':''}<span class="sp"></span><button class="btn" id="ctout">Cerrar sesión</button></div></div>${misCorreos(u)}`};
after.cuenta=()=>{bindCuenta();$('#cuc')&&($('#cuc').onchange=ev=>{const u=curUser();u.ciudad=ev.target.value;u.clinica=clinicasDe(u.ciudad)[0]||'Oficinas corporativas';save();render();toast('Ciudad actualizada: ahora ves el Bazar de '+tCase(u.ciudad))});$('#cuk')&&($('#cuk').onchange=ev=>{curUser().clinica=ev.target.value;save();toast('Centro de trabajo actualizado')});$('#ctrc')&&($('#ctrc').onclick=()=>{mailConfirm(curUser());save();render();toast('Te reenviamos el correo de confirmación')});
  $('#ctout')&&($('#ctout').onclick=()=>{setSes(null);S.ctaModo='entrar';render();toast('Sesión cerrada')})};

/* ---------- Administrador: cuentas de compradores ---------- */
VIEWS.cuentas=()=>{const L=S.cuentas||[];return `<div><h1>Cuentas de compradores</h1><p class="sub">Personas que crearon su cuenta en el Bazar. Solo compran quienes confirmaron su correo; máximo ${C().max} equipos por año.</p></div>
  <div class="tbl"><table><tr><th>Nombre</th><th>Correo</th><th>Ciudad · centro de trabajo</th><th>No. empleado</th><th>Correo confirmado</th><th class="n">Compras</th><th></th></tr>${L.map(u=>`<tr><td><b>${esc(u.nombre)}</b><div class="note">Alta ${fd(u.alta)}${u.demo?' · ejemplo':''}</div></td><td class="mono">${esc(u.email)}</td><td>${esc(tCase(u.ciudad))}<div class="note">${esc(tCase(u.clinica))}</div></td><td class="mono">${esc(u.emp||'—')}</td><td>${u.conf?'<span class="pill p-ok">Sí</span>':'<span class="pill p-warn">Pendiente</span>'}</td><td class="n">${S.items.filter(e=>e.buyerId===u.id).length}</td><td>${u.conf?'':`<button class="btn sm" data-cok="${esc(u.id)}">Confirmar</button>`}</td></tr>`).join('')||'<tr><td colspan="7" class="note">Aún no hay cuentas.</td></tr>'}</table></div>`};
after.cuentas=()=>$$('[data-cok]').forEach(b=>b.onclick=()=>{const u=accById(b.dataset.cok);if(u){u.conf=true;u.confD=S.today;save();render();toast('Cuenta confirmada')}});

/* ================= FACTURACIÓN ================= */
VIEWS.facturacion=()=>{
  const pend=S.reqs.filter(r=>r.type==='FACTURA'&&r.state==='Pendiente'),done=S.items.filter(e=>e.fac&&e.sale).sort((a,b)=>(b.sale.files.find(f=>f.name===b.fac)?.d||'')>(a.sale.files.find(f=>f.name===a.fac)?.d||'')?1:-1).slice(0,25);
  return `<div><h1>Facturación</h1><p class="sub">Cada venta confirmada por Ingresos llega por correo con los datos del equipo y a quién se factura. Aquí se adjunta el CFDI; al hacerlo, se envía a Activo Fijo para que autorice la salida del equipo y queda guardado en el expediente de la venta.</p></div>
  <div class="card"><h2>Por facturar <span class="cnt">${pend.length}</span></h2><div class="tbl" style="margin-top:10px"><table><tr><th>Venta</th><th>Equipo</th><th>Facturar a</th><th class="n">Monto</th><th class="n">Días</th><th>CFDI</th></tr>
   ${pend.map(r=>{const e=S.items[r.eq],f=e.sale.fiscal||{};return `<tr><td class="mono">${e.sale.folio}<div class="note">${r.id}</div></td><td>${eqLine(e)}<div class="note">Serie ${esc(e.NUM_SERIE)}</div></td><td>${f.tipo==='factura'?(f.csf?`<b>${esc(e.buyer.split(' · ')[0])}</b><div class="note">Constancia adjunta: ${esc(f.csf)}</div>`:`<b>${esc(f.nombre)}</b><div class="note mono">${esc(f.rfc)} · CP ${esc(f.cp)}</div><div class="note">${esc(f.regimen)} · ${esc(f.uso)}</div>`):'<b>Público en general</b><div class="note">'+esc(e.buyer)+'</div>'}</td><td class="n">${money(e.pay.amount)}</td><td class="n">${reqDays(r)}<div style="margin-top:4px">${slaPill(r)}</div></td><td><label class="btn sm p">Adjuntar CFDI<input type="file" data-cfdi="${r.id}" hidden accept=".pdf,.xml,.png,.jpg,.jpeg"></label><button class="btn sm" data-cfdiej="${r.id}" style="margin-top:4px">Usar factura de ejemplo</button><button class="btn sm" data-solfac="${r.eq}" style="margin-top:4px">Ver solicitud</button></td></tr>`}).join('')||'<tr><td colspan="6" class="note">Nada por facturar.</td></tr>'}</table></div></div>
  <div class="card"><h2>Facturadas recientemente</h2><div class="tbl" style="margin-top:10px"><table><tr><th>Venta</th><th>Equipo</th><th>Comprador</th><th>CFDI</th><th>Estatus</th></tr>${done.map(e=>`<tr data-eq="${e._i}" style="cursor:pointer"><td class="mono">${e.sale.folio}</td><td>${eqLine(e)}</td><td>${esc(e.buyer)}</td><td class="mono note">${esc(e.fac)}</td><td>${pill(e.p)}</td></tr>`).join('')}</table></div></div>`};
after.facturacion=()=>{const go=(id,f)=>{const r=S.reqs.find(x=>x.id===id);if(!r)return;saveArch(S.items[r.eq],f,a=>{attachCFDI(id,a.name,a.id);save();render();toast('Factura enviada a Activo Fijo para autorizar la salida')})};
  $$('[data-cfdi]').forEach(inp=>inp.onchange=()=>{if(inp.files[0])readArch(inp.files[0],f=>go(inp.dataset.cfdi,f))});
  $$('[data-solfac]').forEach(b=>b.onclick=()=>fSolFac(S.items[+b.dataset.solfac]));
  $$('[data-cfdiej]').forEach(b=>b.onclick=()=>{const r=S.reqs.find(x=>x.id===b.dataset.cfdiej);if(r)go(r.id,ejemploPng('fac',S.items[r.eq]))})};
function attachCFDI(id,file,fid){const r=S.reqs.find(x=>x.id===id);const e=S.items[r.eq];closeReq(r);e.fac=file;e.facId=fid||null;addFile(e,file,fid);H(e,`Facturación adjuntó el CFDI (${file}) y lo envió a Activo Fijo`,'FAC');
  e.p='SALIDA';newReq('SALIDA',e)}
/* Activo Fijo revisa la factura y autoriza la salida; entonces se avisa al ingeniero para que agende la entrega. */
function salidaOk(r,e){closeReq(r,'Aprobada');H(e,'Activo Fijo revisó la factura y autorizó la salida del equipo','AF');e.p='AGENDA';newReq('AGENDA',e)}
function fSalida(r,e){fDrawer('Autorizar salida del equipo',`${fEq(e)}<div class="dxr"><div><span class="note">Venta</span><b>${esc(e.sale?.folio||'')}</b></div><div><span class="note">Comprador</span><b>${esc(nom(e.buyer))}</b></div><div><span class="note">Monto, IVA incluido</span><b>${money(e.pay?.amount)}</b></div><div><span class="note">Depósito en</span><b>${esc(e.pay?.cuenta||'')}</b></div></div>
   <h3>Factura</h3>${archBox(e.facId,e.fac)}<details style="margin-top:8px"><summary>Ver el váucher del depósito</summary>${archBox(e.pay?.fileId,e.pay?.file,300)}</details>
   <div class="row fm-nav"><span class="sp"></span><button class="btn p" id="f-ok">Autorizar salida</button></div>`);
  archVer($('#drawer'));$('#drawer details')?.addEventListener('toggle',()=>archVer($('#drawer')));
  $('#f-ok').onclick=()=>{salidaOk(r,e);closeDrawer();save();render();toast('Salida autorizada. Se avisó al ingeniero para agendar la entrega')}}

/* ================= DESTRUCCIÓN ================= */
VIEWS.destruccion=()=>{
  const l=S.items.filter(e=>DESTR.includes(e.p)||e.p==='DEST_VB');const g={};l.forEach(e=>(g[e.MUNICIPIO]??=[]).push(e));
  return `<div><h1>Destrucción certificada</h1><p class="sub">Sistemas propone, Activo Fijo aprueba y el ingeniero pide la recolección al proveedor autorizado de su ciudad. El equipo se cierra hasta que se sube el certificado de destrucción con manejo ambiental.</p></div>
  ${Object.keys(g).length?Object.entries(g).map(([c,es])=>{const pend=es.filter(e=>e.p==='DESTRUCCION'),rec=es.filter(e=>e.p==='RECOLECCION'),id=c.replace(/\W/g,'');return `<div class="card"><div class="row"><h2>${esc(c)}</h2><span class="note">${es.length} equipos</span><span class="sp"></span>
   ${pend.length?`<button class="btn" data-rec="${esc(c)}">Solicitar recolección (${pend.length})</button>`:''}${rec.length?`<label class="btn sm">Certificado (PDF)<input type="file" id="certf-${id}" hidden accept=".pdf,image/png,image/jpeg"></label><input type="text" id="cert-${id}" placeholder="Folio (opcional)" style="width:130px"> <button class="btn p" data-cert="${esc(c)}">Cerrar con certificado (${rec.length})</button>`:''}</div>
   <div class="tbl" style="margin-top:10px"><table>${es.map(e=>`<tr><td>${eqLine(e)}</td><td>${esc(e.hist[e.hist.length-1]?.t||'')}</td><td>${e.dx?.enciende==='si'?'<span class="pill p-bad">Funcional</span>':''}</td><td>${pill(e.p)}</td></tr>`).join('')}</table></div></div>`}).join(''):'<div class="card note">No hay equipos enviados a destrucción.</div>'}`;
};
after.destruccion=()=>{
  $$('[data-rec]').forEach(b=>b.onclick=()=>{S.items.filter(e=>e.MUNICIPIO===b.dataset.rec&&e.p==='DESTRUCCION').forEach(e=>{e.p='RECOLECCION';H(e,`Recolección programada con proveedor autorizado local (${fd(addD(S.today,2))})`,'SIS')});save();render();toast('Recolección solicitada')});
  $$('[data-cert]').forEach(b=>b.onclick=()=>{const c=b.dataset.cert,id=c.replace(/\W/g,''),file=$('#certf-'+id).files[0]?.name;if(!file){toast('Falta adjuntar el certificado de destrucción');return}const f=$('#cert-'+id).value.trim();S.items.filter(e=>e.MUNICIPIO===c&&e.p==='RECOLECCION').forEach(e=>closeCert(e,file,f));save();render();toast('Destrucción cerrada con su certificado')});
};

/* ================= DONACIÓN ================= */
function startDon(e,org,fecha){const r=S.reqs.find(x=>x.eq===e._i&&x.type==='DECISION'&&x.state==='Pendiente');if(r){closeReq(r,'Donar');r.res=fd(S.today)}
  if(e.p==='PUBLICADO'||e.p==='SUBASTA')log('DELETE','/products/'+e.ID_ACTIVO,'pub',null,'Retira el equipo del Bazar.');
  e.don={org,fecha};e.p='DONACION';H(e,`Activo Fijo decidió donarlo a ${org} · entrega el ${fd(fecha)}`,'AF');
  mailTo(areaMail('SIS',e)||'Sistemas · '+tCase(e.INGENIERO),`[CICLO] Donación por entregar · ${e.ID_ACTIVO}`,[`Activo Fijo decidió donar ${eqName(e)} (activo ${e.ID_ACTIVO}) a ${org}.`,`Entrégalo el ${fd(fecha)} y registra la entrega en CICLO con el nombre de quien recibe y una foto.`],[{t:'Ver mis pendientes',a:'vista=pend'}],e,'SIS')}
function deliverDon(e){e.don.d=S.today;e.p='DONADO_FACT';H(e,`Entregado a ${e.don.org} · sale del stock`,'SIS');log('PATCH','/inventario/'+e.ID_ACTIVO,'int',{estatus:'DONADO',baja:true},'Baja del activo en el inventario.');newReq('DONFACT',e,{dl:addD(S.today,C().plazo.donFact)})}
function attachDonFact(e,file){closeReq(S.reqs.find(x=>x.eq===e._i&&x.type==='DONFACT'&&x.state==='Pendiente'),'Adjuntada');e.don.factura=file;e.p='DONADO';H(e,`Se adjuntó la factura de la donataria (${file})`,'AF');
  log('POST','https://www.googleapis.com/upload/drive/v3/files','g',{carpeta:'CICLO / Donaciones / '+e.ID_ACTIVO,archivo:file},'Guarda la factura de la donataria en Drive.');newReq('REVFIS',e)}
VIEWS.donacion=()=>{
  const cand=S.items.filter(e=>sinVentaYa(e)&&(e.rounds||0)>=(C().rondas??2));
  const ent=S.items.filter(e=>e.p==='DONACION'),fac=S.items.filter(e=>e.p==='DONADO_FACT'),done=S.items.filter(e=>e.p==='DONADO');
  const opts=C().donatarias.map(d=>`<option>${esc(d)}</option>`).join('');const d2=addBiz(S.today,2);
  return `<div><h1>Donación</h1><p class="sub">Activo Fijo elige la donataria y la fecha; Sistemas entrega y el equipo sale del stock. Después hay ${C().plazo.donFact} días naturales para subir la factura de la donataria y el acta de recepción. Fiscal recibe el aviso para revisarlas.</p></div>
  <div class="grid g4"><div class="card kpi"><div class="l">Candidatos</div><div class="v">${cand.length}</div><div class="s">funcionales sin venta</div></div><div class="card kpi"><div class="l">Por entregar</div><div class="v">${ent.length}</div></div><div class="card kpi"><div class="l">Falta factura</div><div class="v" style="color:var(--warn)">${fac.length}</div></div><div class="card kpi"><div class="l">Donados</div><div class="v" style="color:var(--ok)">${done.length}</div><div class="s">${money(sum(done,estValue))} valor estimado · ${Math.round(sum(done,kgOf))} kg reutilizados</div></div></div>
  <div class="card"><h2>Candidatos a donación</h2><p class="note">Equipos que funcionan y no se vendieron en la semana de venta ni en sus ${C().rondas??2} rondas. Se donan solo a donatarias autorizadas; si no hay una disponible, van a destrucción sin costo. La decisión la toma Activo Fijo en su pendiente “Equipos sin venta”.</p><div class="tbl" style="margin-top:8px"><table>${cand.map(e=>`<tr><td>${eqLine(e)}</td><td>${pill(e.p)}</td><td class="n">${money(estValue(e))}</td><td class="note">${diff(e.pub||S.today,S.today)} días sin venta</td></tr>`).join('')||'<tr><td class="note">Sin candidatos por ahora.</td></tr>'}</table></div></div>
  <div class="grid g2"><div class="card"><h2>Por entregar (Sistemas)</h2><div class="tbl" style="margin-top:8px"><table>${ent.map(e=>`<tr><td>${eqLine(e)}</td><td>${esc(e.don.org)}<div class="note">${fd(e.don.fecha)}</div></td></tr>`).join('')||'<tr><td class="note">Nada por entregar.</td></tr>'}</table></div></div>
  <div class="card"><h2>Faltan factura y acta de recepción</h2><div class="tbl" style="margin-top:8px"><table>${fac.map(e=>{const r=S.reqs.find(x=>x.eq===e._i&&x.type==='DONFACT'&&x.state==='Pendiente');const left=r?.dl?diff(S.today,r.dl):0;return `<tr><td>${eqLine(e)}<div class="note">${esc(e.don.org)} · entregado ${fd(e.don.d)}</div></td><td>${left>=0?`<span class="pill ${left<=3?'p-warn':'p-info'}">${left} d restantes</span>`:`<span class="pill p-bad">${-left} d vencida</span>`}</td><td>${r?`<button class="btn sm p" data-open="${r.id}">Subir documentos</button>`:''}</td></tr>`}).join('')||'<tr><td class="note">Sin documentos pendientes.</td></tr>'}</table></div></div></div>
  <div class="card"><h2>Donados</h2><div class="tbl" style="margin-top:8px"><table><tr><th>Equipo</th><th>Donataria</th><th>Entregado</th><th>Factura</th><th>Revisión fiscal</th></tr>${done.map(e=>`<tr data-eq="${e._i}" style="cursor:pointer"><td>${eqLine(e)}</td><td>${esc(e.don.org)}</td><td>${fd(e.don.d)}</td><td class="mono note">${esc(e.don.factura||'')}</td><td>${e.don.fiscal?`<span class="pill ${/sin obs/i.test(e.don.fiscal)?'p-ok':'p-warn'}">${esc(e.don.fiscal)}</span>`:'<span class="pill p-info">En revisión</span>'}</td></tr>`).join('')||'<tr><td class="note">Aún no hay donaciones.</td></tr>'}</table></div></div>`};
after.donacion=()=>{
  $$('[data-open]').forEach(b=>b.onclick=()=>openReq(b.dataset.open));
  $$('[data-prop]').forEach(b=>b.onclick=()=>{const e=S.items[+b.dataset.prop],f=$('#dfe-'+e._i).value;if(!f||f<S.today){toast('Elige una fecha a partir de hoy');return}startDon(e,$('#dorg-'+e._i).value,f);save();render();toast('Donación registrada · Sistemas recibió el correo para entregar')});
  $$('[data-dfac]').forEach(inp=>inp.onchange=()=>{if(!inp.files[0])return;attachDonFact(S.items[+inp.dataset.dfac],inp.files[0].name);save();render();toast('Factura adjunta · Fiscal recibió el correo para revisión')});
};
/* ================= FISCAL ================= */
VIEWS.fiscal=()=>{const pend=S.reqs.filter(r=>r.type==='REVFIS'&&r.state==='Pendiente'),done=S.items.filter(e=>e.don?.fiscal);
  return `<div><h1>Fiscal</h1><p class="sub">Fiscal (Jurídico) recibe un correo cada vez que se adjunta la factura de una donataria. La revisión no detiene la donación; si hay observaciones, quedan en el expediente para que Activo Fijo las atienda.</p></div>
  <div class="card"><h2>Por revisar <span class="cnt">${pend.length}</span></h2><div class="tbl" style="margin-top:10px"><table><tr><th>Equipo</th><th>Donataria</th><th>Factura</th><th class="n">Días</th><th>Resultado</th></tr>
   ${pend.map(r=>{const e=S.items[r.eq];return `<tr><td>${eqLine(e)}<div class="note">Valor estimado ${money(estValue(e))}</div></td><td>${esc(e.don.org)}<div class="note">entregado ${fd(e.don.d)}</div></td><td class="mono note">${esc(e.don.factura)}</td><td class="n">${reqDays(r)}<div style="margin-top:4px">${slaPill(r)}</div></td><td><div class="row" style="gap:4px"><button class="btn sm p" data-fok="${r.id}">Sin observaciones</button><input type="text" id="fo-${r.id}" placeholder="Observación" style="width:160px"><button class="btn sm o" data-fobs="${r.id}">Con observaciones</button></div></td></tr>`}).join('')||'<tr><td colspan="5" class="note">Nada por revisar.</td></tr>'}</table></div></div>
  <div class="card"><h2>Revisadas</h2><div class="tbl" style="margin-top:10px"><table>${done.map(e=>`<tr data-eq="${e._i}" style="cursor:pointer"><td>${eqLine(e)}</td><td>${esc(e.don.org)}</td><td>${esc(e.don.fiscal)}</td></tr>`).join('')||'<tr><td class="note">Sin revisiones.</td></tr>'}</table></div></div>`};
after.fiscal=()=>{const res=(id,txt)=>{const r=S.reqs.find(x=>x.id===id),e=S.items[r.eq];closeReq(r,'Revisada');e.don.fiscal=txt;H(e,`Fiscal revisó la factura de la donación: ${txt}`,'FIS');if(!/sin obs/i.test(txt))notify('Activo Fijo',`Fiscal dejó observaciones en la donación de ${e.ID_ACTIVO}: ${txt}`,'req');save();render();toast('Revisión registrada')};
  $$('[data-fok]').forEach(b=>b.onclick=()=>res(b.dataset.fok,'Sin observaciones'));
  $$('[data-fobs]').forEach(b=>b.onclick=()=>{const t=$('#fo-'+b.dataset.fobs).value.trim();if(!t){toast('Escribe la observación');return}res(b.dataset.fobs,'Con observaciones: '+t)})};
/* ================= CORREOS ================= */
function mailCard(c){return `<div class="mc"><div class="mc-logo"><img src="${$('.navlogo')?.src||''}" alt="CICLO"></div><div class="mc-b"><h3>${esc(c.titulo)}</h3>${c.hola?`<p>${esc(c.hola)}</p>`:''}
  ${(c.datos||[]).map(d=>`<div class="mc-r"><span>${esc(d[0])}</span><b>${esc(d[1])}</b></div>`).join('')}${c.estado?`<div class="mc-r"><span>Estado</span><b><span class="mc-pill">${esc(c.estado)}</span></b></div>`:''}
  ${(c.adjN||[]).length?`<div class="mc-adj">${c.adjN.map(id=>`<button class="btn sm" data-arch-open="${esc(id)}">📎 Ver adjunto</button>`).join('')}</div>`:''}
  ${(c.acciones||[]).length?`<div class="mc-box"><b>${esc(c.caja||'Responde la solicitud')}</b>${c.nota?`<span class="note">${esc(c.nota)}</span>`:''}<div class="row" style="gap:8px;justify-content:center">${c.acciones.map(x=>`<button class="btn ${x.k==='no'?'':'p'}" data-ma="${esc(x.a)}">${esc(x.t)}</button>`).join('')}</div></div>`:''}
  ${c.ver?`<p class="mc-ver">También puedes entrar a CICLO y ver la solicitud en detalle. <a href="#" data-ma="${esc(c.ver)}">Ir a CICLO →</a></p>`:''}</div></div>`}
function mailHtml(m){if(m.card)return `<div class="mail"><div class="mail-h"><b>${esc(m.subj)}</b><div class="note">Para: ${esc(m.to)} · ${fd(m.d)} · ${esc(m.st||'Simulado')}</div></div>${mailCard(m.card)}</div>`;return `<div class="mail"><div class="mail-h"><b>${esc(m.subj)}</b><div class="note">Para: ${esc(m.to)} · ${fd(m.d)} · ${esc(m.st||'Simulado')}</div></div>
  <div class="mail-b"><img src="${$('.navlogo')?.src||''}" alt="CICLO" style="height:46px;width:auto;align-self:flex-start">${(m.lines||[]).map(l=>`<p>${esc(l)}</p>`).join('')}<div class="row" style="gap:8px">${(m.btns||[]).map((b,k)=>`<button class="btn ${k?'':'p'}" data-ma="${esc(b.a)}">${esc(b.t)}</button>`).join('')}</div></div></div>`}
function openMail(i){const m=S.mails[i];if(!m)return;fDrawer('Correo',mailHtml(m)+'<p class="note">Así llega el correo. Los botones hacen lo mismo que en el correo real: abren CICLO en el pendiente.</p>');$$('[data-ma]').forEach(b=>b.onclick=ev=>{ev.preventDefault();closeDrawer();runAct(b.dataset.ma)});$$('[data-arch-open]').forEach(b=>b.onclick=()=>{b.outerHTML=archBox(b.dataset.archOpen,'adjunto',300);archVer($('#drawer'))})}
/* Enlaces de los correos: ?confirmar=…, ?abrir=SOL-…(&ok=1), ?compras=1, ?vista=… */
function runAct(q){const p=new URLSearchParams(q);
  if(p.get('confirmar')){confirmarCuenta(p.get('confirmar'));return}
  if(p.get('perfil')==='admin'){S.role='admin';S.view='pend';render();return}
  if(p.get('como')){comoPerfil(p.get('como'));return}
  if(p.get('compras')){S.role='com';S.view='compras';render();return}
  if(p.get('vista')){const v=p.get('vista');if(['misequipos','pend'].includes(v)&&!ING()){const g=engList()[0];if(g){S.role='ing';S.asEng=g.id}}S.view=v;render();return}
  const id=p.get('abrir');if(!id)return;const r=S.reqs.find(x=>x.id===id),rq=p.get('r');if(!r){rq?doneBox('Esta solicitud ya no existe','Puede que ya la hayan atendido.',false):toast('Ese pendiente ya no existe');return}if(r.state!=='Pendiente'){const m=`Ya estaba ${r.state.toLowerCase()}${r.res?' desde el '+r.res:''}. No hay nada más que hacer.`;rq?doneBox('Esta solicitud ya se respondió',m,false):toast(`Ese pendiente ya se resolvió (${r.state.toLowerCase()})`);return}
  const e=S.items[r.eq],a=RT[r.type].a;
  if(a==='SIS'){const g=engOf(e);if(g){S.role='ing';S.asEng=g.id}else{S.role='admin';S.asEng=null}S.engClinic=e.CLINICA;S.view='ingeniero';render();return}
  S.role={AF:'af',ING:'ingr',FAC:'fac',FIS:'fis'}[a]||'admin';S.asEng=null;S.view={FAC:'facturacion',FIS:'fiscal'}[a]||'pend';render();
  if(rq){mailAct(r,e,rq);return}
  if(p.get('ok')&&QUICK[r.type]){confirmBox(`${esc(QUICK[r.type])}: <b>${esc(RT[r.type].n)}</b> de ${esc(eqName(e))}${r.type==='PRECIO'?` en ${money(e.price?.aut)}`:''}.`,'Sí, autorizar',()=>quickOk(r));return}
  if(['PRECIO','DECISION','VB','DEPOSITO','DONFACT'].includes(r.type))openReq(r.id)}
/* Respuesta desde el botón del correo: aprueba directo y muestra "Listo"; lo demás abre la solicitud. */
function mailAct(r,e,q){
  if(r.type==='DEPOSITO'&&q==='no'){fDeposito(r,e,{res:'no',cuenta:'',motd:''});return}
  if(q!=='ap'||!['PRECIO','VB','DEPOSITO','SALIDA','REVFIS'].includes(r.type)){if(r.type!=='REVFIS')openReq(r.id);return}
  if(r.type==='REVFIS'){closeReq(r,'Revisada');e.don.fiscal='Sin observaciones';H(e,'Fiscal (Jurídico) revisó la factura de la donación desde el correo: sin observaciones','FIS');save();render();doneBox('La revisión quedó registrada',`Revisaste sin observaciones la factura de la donación de ${eqName(e)} a ${e.don.org}.`);return}
  if(r.type==='SALIDA'){salidaOk(r,e);save();render();doneBox('Listo, salida autorizada',`El ingeniero de ${tCase(e.CLINICA)} ya recibió el aviso para agendar la entrega con ${nom(e.buyer)}.`);return}
  if(r.type==='DEPOSITO'){pickBox(`¿En qué cuenta se recibió la transferencia de <b>${money(e.pay?.amount)}</b> (${esc(e.sale?.folio||'')})?`,CUENTAS,c=>{e.pay.cuenta=c;H(e,`Ingresos confirmó el depósito desde el correo · recibido en ${c}`,'ING');resolve(r.id,'ap');
    doneBox('Listo, depósito confirmado',`Quedó registrado en ${c}. Facturación ya tiene la solicitud de la factura.`)});return}
  const reu=e.sal?.tipo==='REUSO',pr=money(e.price?.aut);
  if(r.type==='VB')H(e,'Activo Fijo dio el visto bueno desde el correo','AF');
  quickOk(r);
  doneBox(r.type==='PRECIO'?'Listo, precio autorizado':reu?'Listo, reutilización aprobada':'Listo, destrucción aprobada',
    r.type==='PRECIO'?`${eqName(e)} ya está publicado en el Bazar en ${pr}.`:reu?`Sistemas ya recibió el aviso para reasignarlo en ${e.sal.area}.`:'Sistemas ya recibió el aviso para pedir la recolección.')}
function doneBox(t,msg,ok=true){document.querySelectorAll('.cfm.done,.hola').forEach(x=>x.remove());const el=document.createElement('div');el.className='cfm done';
  el.innerHTML=`<div role="alertdialog" aria-label="${esc(t)}" style="text-align:center"><div class="done-i ${ok?'':'n'}">${ok?'✓':'i'}</div><h2 style="margin:6px 0 8px">${esc(t)}</h2><p>${esc(msg)}</p><p style="margin:14px 0 8px"><b>¿Quieres ver el detalle de esta solicitud?</b></p><button class="btn p" data-y>Entrar a CICLO</button></div>`;
  document.body.appendChild(el);el.querySelector('[data-y]').onclick=()=>el.remove()}
function pickBox(msg,opts,fn){const el=document.createElement('div');el.className='cfm';
  el.innerHTML=`<div role="alertdialog" aria-label="Elegir"><p>${msg}</p><div style="display:grid;gap:8px">${opts.map((o,i)=>`<button class="btn" data-i="${i}">${esc(o)}</button>`).join('')}</div><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn" data-n>Regresar</button></div></div>`;
  document.body.appendChild(el);el.querySelector('[data-n]').onclick=()=>el.remove();el.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{el.remove();fn(opts[+b.dataset.i])})}
function quickOk(r,silent){const e=S.items[r.eq];if(r.type==='PRECIO'){if(!silent)H(e,'Activo Fijo autorizó el precio sugerido desde el correo','AF');resolve(r.id,'ap');return}if(r.type==='VB'){vbOk(r,e);save();render()}}
VIEWS.correos=()=>{const tabs=[['','Todos'],['COM','Compradores'],['SIS','Sistemas'],['AF','Activo Fijo'],['ING','Ingresos'],['FAC','Facturación'],['FIS','Fiscal']];
  const l=S.mails.map((m,i)=>[m,i]).filter(([m])=>!S.mailTab||m.area===S.mailTab).slice(0,120);
  return `<div><h1>Correos</h1><p class="sub">Cada aviso que manda CICLO, con sus botones. ${GAS?'En la versión publicada salen de verdad a los correos registrados en Reglas › Correos de notificación; los que no tienen correo quedan solo aquí.':'En este archivo los correos son simulados: puedes abrirlos y usar sus botones.'}</p></div>
  <div class="row">${tabs.map(([k,t])=>`<button class="btn sm ${(S.mailTab||'')===k?'p':''}" data-mt="${k}">${t}</button>`).join('')}</div>
  <div class="log">${l.map(([m,i])=>`<div class="logi row" data-mail="${i}" style="cursor:pointer"><span class="pill ${/^Enviado/.test(m.st||'')?'p-ok':/^No enviado/.test(m.st||'')?'p-bad':/Recordatorio/.test(m.subj)?'p-warn':'p-info'}">${esc(m.st||'Simulado')}</span><span style="flex:1 1 260px;min-width:0"><b>${esc(m.subj)}</b><div class="note">Para: ${esc(m.to)}</div></span><span class="mono note">${fd(m.d)}</span></div>`).join('')||'<p class="note">Aún no hay correos.</p>'}</div>`};
after.correos=()=>$$('[data-mt]').forEach(b=>b.onclick=()=>{S.mailTab=b.dataset.mt;render()});
VIEWS.correosCfg=()=>{const K=C(),c=K.correos||(K.correos={}),L=engList();
  return `<div><h1>Correos de notificación</h1><p class="sub">A dónde manda CICLO cada aviso. Si un área no tiene correo, el aviso queda solo en la bandeja de Correos.</p></div>
  <div class="card"><h2>Áreas</h2><div class="form" style="margin-top:10px">${[['AF','Activo Fijo','precios, vistos buenos, autorizar la salida con la factura, equipo sin venta y donaciones'],['ING','Ingresos','validar transferencias, con el comprobante adjunto'],['FAC','Facturación','emitir CFDI a público en general'],['FIS','Fiscal (Jurídico)','revisar facturas de donación'],['SIS','Sistemas (respaldo)','avisos de ingenieros que no tienen correo registrado']].map(([k,l,d])=>`<div class="fld"><label for="mc-${k}">${l}</label><input type="email" id="mc-${k}" data-mc="${k}" value="${esc(c[k]||'')}" placeholder="correo del área"><span class="note">Recibe: ${d}.</span></div>`).join('')}</div>
   <div class="fld" style="margin-top:12px;max-width:420px"><label for="mcdom">Dominio institucional para crear cuentas <span class="note">Opcional</span></label><input type="text" id="mcdom" value="${esc(K.dominio||'')}" placeholder="Ejemplo: salud-digna.org"><span class="note">Si lo llenas, solo se pueden crear cuentas con correos de ese dominio.</span></div>
   <label class="chk" style="margin-top:12px"><input type="checkbox" id="vademo" ${K.demo!==false?'checked':''}> <span>Modo demostración: mostrar "Estás viendo como" a todos. Si lo apagas, los compradores no lo ven; el administrador entra con <span class="mono">?perfil=admin</span>.</span></label>
   <label class="chk" style="margin-top:12px"><input type="checkbox" id="sistodo" ${c.sisTodo?'checked':''}> <span>Para el demo: mandar <b>todos</b> los avisos de ingenieros al correo de Sistemas (respaldo), aunque el ingeniero tenga correo.</span></label>
   <label class="chk" style="margin-top:12px"><input type="checkbox" id="mcon" ${K.enviar!==false?'checked':''}> <span>Enviar correos reales ${GAS?'':'(solo en la versión publicada; en este archivo son simulados)'}</span></label></div>
  <div class="card"><h2>Datos para la solicitud de factura</h2><p class="note">Van en el formato que CICLO llena y manda a Facturación. Lo demás es fijo: público en general, RFC XAXX010101000, régimen 616, uso S01, forma de pago 03 transferencia y método PUE.</p><div class="form" style="margin-top:10px">${[['empresa','Empresa que realiza la factura','SALUD DIGNA'],['cp','Código postal (lugar de expedición)','']].map(([k,l,d])=>`<div class="fld"><label for="fc-${k}">${l}</label><input type="text" id="fc-${k}" data-fc="${k}" value="${esc((K.fac||{})[k]||d)}"></div>`).join('')}</div></div>
  <div class="card"><h2>Cuenta para los depósitos</h2><p class="note">Sale en el correo del comprador al apartar y en lo que revisa Ingresos. El concepto siempre es el folio de la venta.</p><div class="form" style="margin-top:10px">${[['banco','Banco'],['titular','Titular'],['clabe','CLABE']].map(([k,l])=>`<div class="fld"><label for="bk-${k}">${l}</label><input type="text" id="bk-${k}" data-bk="${k}" value="${esc((K.banco||{})[k]||'')}"></div>`).join('')}</div></div>
  <div class="card"><h2>Ingenieros de Sistemas</h2><p class="note">Reciben la alerta preventiva, los diagnósticos devueltos, las salidas aprobadas y las entregas por agendar. El correo se cambia en <a href="#" data-tab2="ingenieros">Clínicas por ingeniero</a>.</p>
   <div class="tbl" style="margin-top:8px"><table><tr><th>Ingeniero</th><th>Correo</th><th class="n">Clínicas</th></tr>${L.map(g=>`<tr><td>${esc(tCase(g.nombre)||'Sin asignar')}</td><td class="mono">${esc(g.correo||'—')}</td><td class="n">${g.clinicas.length}</td></tr>`).join('')}</table></div></div>
  <div class="card"><h2>Compradores</h2><p class="note">Cada comprador recibe sus avisos en el correo con el que creó su cuenta. De su compra le llegan solo tres: 1) apartaste, deposita en 1 día y adjunta tu comprobante; 2) recibimos tu pago; 3) pasa a recoger tu equipo en tal fecha y hora. Si no deposita a tiempo, también se le avisa que el equipo regresó al Bazar.</p></div>`};
after.correosCfg=()=>{$$('[data-mc]').forEach(i=>i.onchange=()=>{const v=i.value.trim();if(v&&!okMail(v)){toast('Correo no válido');return}C().correos[i.dataset.mc]=v;save();toast('Correo guardado')});
  $('#mcdom').onchange=ev=>{C().dominio=ev.target.value.trim().replace(/^@/,'').toLowerCase();save();toast(C().dominio?'Solo correos @'+C().dominio:'Cualquier correo puede crear cuenta')};
  $('#vademo').onchange=ev=>{C().demo=ev.target.checked;save();render()};
  $$('[data-fc]').forEach(i=>i.onchange=()=>{(C().fac??={})[i.dataset.fc]=i.value.trim();save();toast('Dato de la factura guardado')});
  $$('[data-bk]').forEach(i=>i.onchange=()=>{C().banco[i.dataset.bk]=i.value.trim();save();toast('Dato de la cuenta guardado')});
  $('#sistodo').onchange=ev=>{C().correos.sisTodo=ev.target.checked;save();toast(ev.target.checked?'Los avisos de ingenieros irán al correo de Sistemas':'Cada ingeniero recibe sus avisos')};
  $('#mcon').onchange=ev=>{C().enviar=ev.target.checked;save();toast(ev.target.checked?'Se enviarán correos reales':'Los correos solo quedarán en la bandeja')};
  $$('[data-tab2]').forEach(a=>a.onclick=ev=>{ev.preventDefault();S.regTab=a.dataset.tab2;render()})};

/* ================= PLAN ANUAL DE RENOVACIÓN ================= */
/* Equipos cuyo procesador cumple 5 años en el año del plan, repartidos en 3 a 6 fases equilibradas por número de equipos.
   Primero las clínicas con equipo almacenado; cada clínica queda completa en una sola fase. */
const MESL2=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
function planEquipos(y){return S.items.filter(e=>!e.p&&!pausa(e)&&['Escritorio','Laptop'].includes(tipo(e))&&due(e).slice(0,4)<=String(y))}
function armarPlan(y,n,costo){const L=planEquipos(y),by={};L.forEach(e=>(by[e.CLINICA]??=[]).push(e));
  const cl=Object.entries(by).sort((a,b)=>(b[1].some(almacen)-a[1].some(almacen))||b[1].length-a[1].length);
  const F=Array.from({length:n},(_,k)=>({k:k+1,ini:`${y}-${String(1+Math.floor(12*k/n)).padStart(2,'0')}-01`,clinicas:[],n:0,ing:[]}));
  cl.forEach(([c,l])=>{const f=F.slice().sort((a,b)=>a.n-b.n||a.k-b.k)[0];f.clinicas.push(c);f.n+=l.length;const g=engOf(l[0])?.nombre||l[0].INGENIERO;if(g&&!f.ing.includes(g))f.ing.push(g)});
  return{y,n,costo:+costo||0,F,total:L.length,alm:L.filter(almacen).length,creado:S.today}}
VIEWS.plan=()=>{const y0=+S.today.slice(0,4),y=S.planY||(S.planY=y0+(+S.today.slice(5,7)>=10?1:0)),n=S.planN||(S.planN=S.plan?.n||4),costo=S.planC??(S.planC=S.plan?.costo||0);
  const P=armarPlan(y,n,costo),G=S.plan&&S.plan.y===y,L=planEquipos(y),byY={};L.forEach(e=>{const k=lanzamiento(e)||'Sin dato';byY[k]=(byY[k]||0)+1});
  const ing=new Set(L.map(e=>engOf(e)?.nombre||e.INGENIERO)).size,fm=d=>MESL2[+d.slice(5,7)-1];
  return `<div><h1>Plan anual de renovación</h1><p class="sub">Equipos cuyo procesador cumple 5 años desde su lanzamiento, según el inventario de Sistemas (AppSheet). CICLO los reparte en fases según los ingenieros y el gasto; hoy esto se hace a mano. Los equipos en mantenimiento o en espera de garantía no entran.</p></div>
  <div class="card"><div class="form">
   <div class="fld"><label for="py">Año del plan</label><select id="py">${[y0,y0+1].map(k=>`<option ${k===y?'selected':''}>${k}</option>`).join('')}</select></div>
   <div class="fld"><span class="lb">Número de fases</span><div class="seg">${[3,4,5,6].map(k=>`<label><input type="radio" name="pn" value="${k}" ${k===n?'checked':''}>${k}</label>`).join('')}</div></div>
   <div class="fld"><label for="pc">Costo de reposición por equipo <span class="note">Opcional</span></label><input type="number" id="pc" min="0" step="500" value="${costo||''}" placeholder="$ por equipo nuevo"></div></div></div>
  <div class="grid g4">
   <div class="card kpi"><div class="l">Equipos a renovar en ${y}</div><div class="v">${P.total}</div><div class="s">procesador con 5 años o más</div></div>
   <div class="card kpi"><div class="l">Almacenados</div><div class="v" style="color:var(--warn)">${P.alm}</div><div class="s">van en las primeras fases</div></div>
   <div class="card kpi"><div class="l">Clínicas · ingenieros</div><div class="v">${Object.keys(L.reduce((a,e)=>(a[e.CLINICA]=1,a),{})).length} · ${ing}</div><div class="s">que participan</div></div>
   <div class="card kpi"><div class="l">Inversión estimada</div><div class="v">${costo?kmoney(costo*P.total):'—'}</div><div class="s">${costo?money(costo)+' por equipo':'captura el costo por equipo'}</div></div></div>
  <div class="grid g3">${P.F.map(f=>`<div class="card"><div class="row"><h2>Fase ${f.k}</h2><span class="sp"></span><span class="pill p-sd">desde ${fm(f.ini)}</span></div>
   <div class="tk-n">${f.n}<small>equipo${f.n===1?'':'s'} · ${f.clinicas.length} clínica${f.clinicas.length===1?'':'s'}</small></div>
   <div class="note">${f.clinicas.slice(0,6).map(c=>esc(tCase(c))).join(' · ')}${f.clinicas.length>6?` y ${f.clinicas.length-6} más`:''}</div>
   <div class="note" style="margin-top:6px">${f.ing.length} ingeniero${f.ing.length===1?'':'s'} · ${f.ing.length?Math.ceil(f.n/f.ing.length):0} equipos por ingeniero${costo?` · ${kmoney(costo*f.n)}`:''}</div></div>`).join('')}</div>
  <div class="card"><h2>Equipos por año de lanzamiento del procesador</h2>${hbars(Object.entries(byY).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))).map(([k,v])=>({l:'Lanzado en '+k,v:[v]})),{lw:150})}</div>
  <div class="row"><span class="note">${G?`Plan guardado el ${fd(S.plan.creado)}: las alertas a los ingenieros salen 30 días antes de su fase.`:'Al guardar, a cada ingeniero le llega por correo su fase y la alerta preventiva sale 30 días antes de que empiece.'}</span><span class="sp"></span><button class="btn p" id="pok">${G?'Actualizar plan':'Guardar plan y avisar a los ingenieros'}</button></div>`};
after.plan=()=>{$('#py').onchange=ev=>{S.planY=+ev.target.value;render()};$$('input[name=pn]').forEach(i=>i.onchange=()=>{S.planN=+i.value;render()});
  $('#pc').onchange=ev=>{S.planC=Math.max(0,+ev.target.value||0);render()};
  $('#pok').onclick=()=>{const P=armarPlan(S.planY,S.planN,S.planC);S.plan=P;const by={};
    P.F.forEach(f=>f.clinicas.forEach(c=>{const e=S.items.find(x=>x.CLINICA===c),g=e&&engOf(e);if(!g)return;(by[g.id]??={g,F:[]}).F.push([f,c])}));
    Object.values(by).forEach(({g,F})=>mailTo(g.correo||'Sistemas · '+tCase(g.nombre),`[CICLO] Plan de renovación ${P.y}: tus fases`,[`${tCase(g.nombre)||'Ingeniero'}: este es el calendario de renovación de tus clínicas en ${P.y}.`,...F.map(([f,c])=>`Fase ${f.k} (desde ${MESL2[+f.ini.slice(5,7)-1]}): ${tCase(c)}`),'Te avisaremos 30 días antes de cada fase.'],[{t:'Ver mis equipos',a:'vista=misequipos'}],null,'SIS'));
    save();render();toast('Plan guardado. Cada ingeniero recibió sus fases por correo')}};

/* ================= VIAJE DEL USUARIO ================= */
const VIAJE=[
  {t:'Plan anual',q:'Sistemas',d:'A fin de año CICLO calcula qué equipos cumplen 5 años desde el lanzamiento de su procesador y los reparte en 3 a 6 fases según ingenieros y gasto.',p:'Fin de año',doc:'Plan por fases',m:'Cada ingeniero, con sus fases',w:'cicla'},
  {t:'Alerta preventiva',q:'Inventario de Sistemas (AppSheet) e ingeniero',d:'CICLO lee el inventario de Sistemas y avisa por correo al ingeniero 30 días antes de que empiece la fase de su clínica.',p:'30 días antes de la fase',doc:'',m:'Ingeniero',w:'mail'},
  {t:'Diagnóstico',q:'Ingeniero de Sistemas',d:'Cuando llega el reemplazo, confirma y diagnostica en 3 pasos. Primero pregunta si la clínica lo puede reutilizar.',p:'Día 1 · mismo día',doc:'Diagnóstico con foto y borrado seguro',m:'Activo Fijo',w:'cicla'},
  {t:'Precio',q:'Activo Fijo',d:'Captura el valor del equipo; el tabulador propone el precio y Activo Fijo lo autoriza, en CICLO o con el botón del correo.',p:'Día 1',doc:'Precio autorizado',m:'',w:'cicla'},
  {t:'Bazar',q:'Colaboradores de la ciudad',d:'El equipo aparece en el Bazar de CICLO solo para quienes tienen cuenta en esa ciudad, con 1 día de prioridad para su clínica.',p:'Días 1 a 3',doc:'',m:'',w:'cicla'},
  {t:'Apartado',q:'Comprador',d:'Con su cuenta confirmada aparta el equipo y acepta el formato SGC-N4-60. En ese momento deja de verse en el Bazar.',p:'Días 1 a 3 · al instante',doc:'Formato SGC-N4-60 aceptado',m:'Comprador: datos para transferir',w:'cicla'},
  {t:'Transferencia',q:'Comprador',d:'Transfiere y sube su comprobante en Mis compras.',p:'1 día hábil (días 3 a 4)',doc:'Comprobante',m:'Ingresos',w:'cicla'},
  {t:'Validación',q:'Ingresos',d:'Confirma en qué cuenta llegó la transferencia o avisa si no la encuentra.',p:'Día 4 · mismo día',doc:'Pago confirmado',m:'Facturación y comprador',w:'cicla'},
  {t:'Factura',q:'Facturación',d:'Emite el CFDI a público en general y lo adjunta.',p:'Día 5',doc:'Factura',m:'Ingeniero y comprador',w:'cicla'},
  {t:'Entrega',q:'Ingeniero de Sistemas',d:'Agenda la cita, entrega con identificación y foto, y el expediente queda cerrado.',p:'Día 5',doc:'Acta de entrega con foto',m:'Comprador: cita y encuesta',w:'cicla'}];
const VIAJE_SAL=[['Reutilizar','Sistemas lo propone en el diagnóstico y Activo Fijo da el visto bueno','Acta de reasignación'],['Bajar precio o subasta','Si no se vende en 7 días, Activo Fijo decide; hasta 2 rondas de 3 días','Nuevo precio'],['Donar','Funciona y no se vendió tras 2 rondas; Activo Fijo elige una donataria autorizada, Sistemas entrega y Fiscal revisa','Factura de la donataria y acta de recepción'],['Destruir','No enciende, o funciona pero no hay institución donataria disponible; Activo Fijo aprueba. No tiene costo','Certificado de destrucción con manejo ambiental']];
VIEWS.viaje=()=>`<div><h1>Viaje del usuario</h1><p class="sub">El camino de un equipo desde la alerta hasta su salida: <b>máximo una semana</b> del diagnóstico a la entrega si se vende. Si no se vende, 2 rondas de 3 días y después donación o destrucción: <b>unos 15 días desde que se publica en el Bazar</b>. Cada paso tiene un responsable, un plazo, un documento y un aviso por correo a quien sigue. Todo pasa dentro de CICLO; desde Humand solo se entra con el ícono de la herramienta.</p></div>
  <div class="vj">${VIAJE.map((x,k)=>`<div class="vj-s ${x.w}"><div class="vj-n">${k+1}</div><b>${x.t}</b><div class="vj-q">${esc(x.q)}</div><p>${esc(x.d)}</p><div class="vj-m"><span>⏱ ${esc(x.p)}</span>${x.doc?`<span>📄 ${esc(x.doc)}</span>`:''}${x.m?`<span>✉ Avisa a: ${esc(x.m)}</span>`:''}</div></div>`).join('')}</div>
  <div class="card"><h2>Si no se vende o no funciona</h2><p class="note">El orden es reutilizar, vender, donar y destruir. Ninguna salida se cierra sin su documento.</p><div class="vj vj2">${VIAJE_SAL.map(([t,d,doc])=>`<div class="vj-s sal"><b>${t}</b><p>${esc(d)}</p><div class="vj-m"><span>📄 ${esc(doc)}</span></div></div>`).join('')}</div></div>
  <div class="card"><h2>Seguir un equipo real</h2><p class="note">Abre el expediente de un equipo para ver su avance, sus documentos y su bitácora.</p><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">${['PUBLICADO','PAGO','DEPOSITO','FACTURA','ENTREGA','ENTREGADO','REUSADO','DONADO','DESTRUIDO'].map(p=>S.items.find(e=>e.p===p)).filter(Boolean).map(e=>`<span class="btn sm" data-eq="${e._i}">${pill(e.p)} ${esc(e.ID_ACTIVO)}</span>`).join('')}</div></div>`;

/* ================= TABULADOR Y REGLAS ================= */
VIEWS.config=()=>{const K=C();const n=(id,v,step,suf)=>`<input type="number" id="${id}" data-cfg="${id}" value="${v}" step="${step||1}" style="width:110px">${suf?` <span class="note">${suf}</span>`:''}`;
  const sample=S.items.find(e=>e.p==='CONFIRMADO'&&['Escritorio','Laptop'].includes(tipo(e)))||S.items.find(e=>['Escritorio','Laptop'].includes(tipo(e)))||S.items[0];const pr=priceCalc(sample,DEFDX);
  const row=(l,inp)=>`<div class="fld"><label>${l}</label><div>${inp}</div></div>`;const T=K.tab,ex=T.vb.Escritorio,pn=(id,v)=>`<input type="number" data-cfg="tab.${id}" value="${v}" step="1" min="0" max="100" style="width:64px"> %`;
  return `<div class="row"><div><h1>Tabulador y reglas</h1><p class="sub">Activo Fijo ajusta aquí precios, descuentos, tiempos meta y reglas de venta sin depender de Sistemas. Los cambios aplican a los diagnósticos nuevos.</p></div><span class="sp"></span><button class="btn" id="cfgreset">Restablecer valores</button></div>
  <div class="card"><h2>Tabulador de precios · equipo de cómputo</h2><p class="note">El diagnóstico del ingeniero da el % de vida útil del equipo; con eso se elige la opción. El precio con descuento sale del valor en libros y el colaborador recibe un descuento adicional sobre ese precio. El Bazar muestra los dos.</p>
   <div class="tbl" style="margin-top:10px"><table class="tb-tab"><tr><th>Opción</th><th>% de vida útil</th><th>% de descuento</th><th>% desc. colaborador</th><th class="n">Precio con dcto.</th><th class="n">Precio con dcto. colaborador</th></tr>
   ${['A','B','C'].map((k,i)=>{const o=T.opt[k],hi=i?T.opt[['A','B'][i-1]].min-1:null,l=Math.round(ex*(1-o.d/100)*100)/100;return `<tr><td><b>${k}</b></td><td>${k==='C'?`≤ ${hi}`:`${k==='A'?'≥':''} <input type="number" data-cfg="tab.opt.${k}.min" value="${o.min}" step="1" min="1" max="100" style="width:58px">${k==='B'?` – ${hi}`:''}`}</td><td>${pn('opt.'+k+'.d',o.d)}</td><td>${pn('opt.'+k+'.dc',o.dc)}</td><td class="n mono">${money2(l)}</td><td class="n mono"><b>${money2(Math.round(l*(1-o.dc/100)*100)/100)}</b></td></tr>`}).join('')}
   <tr class="tb-ex"><td colspan="4" class="n"><b>VALOR DEL ACTIVO</b> <span class="note">(ejemplo y valor de referencia sin valor en libros)</span></td><td colspan="2"><input type="number" data-cfg="tab.vb.Escritorio" value="${ex}" step="0.01" min="0" style="width:120px"></td></tr></table></div>
   <div class="result" style="margin-top:12px"><div class="note">Vista previa con ${esc(sample.ID_ACTIVO)} · ${esc(eqName(sample))} · ${esc(sample.PROCESADOR||'')} · sin fallas en el diagnóstico</div>${pr.tab?tabBox(pr):`<div class="pr">${money(pr.sug)}</div>`}</div></div>
  <div class="grid g2">
   <div class="card"><h2>Cómo se calcula el % de vida útil</h2><p class="note">El diagnóstico parte de 100% y resta por cada condición. Con ≥${T.opt.A.min}% es opción A; de ${T.opt.B.min}% a ${T.opt.A.min-1}%, B; de ${T.opt.B.min-1}% o menos, C.</p><div class="form" style="margin-top:10px">
    ${[['lento','Rendimiento lento'],['estB','Estética B (detalles)'],['estC','Estética C (golpes)'],['puertos','Algún puerto falla'],['monF','Monitor con fallas'],['noMon','Sin monitor'],['perif','Sin teclado y mouse / sin cargador'],['noDisk','Sin disco'],['cpu','Procesador Core i3 o inferior'],['gen','Generación anterior a la 8.ª'],['ram','RAM de 4 GB']].map(([k,l])=>row(l,`<input type="number" data-cfg="tab.pen.${k}" value="${T.pen[k]}" step="1" min="0" max="100" style="width:64px"> <span class="note">− puntos</span>`)).join('')}
    ${row('Valor en libros mínimo (si se estima con el costo)',n('tab.resid',T.resid,1,'% del costo'))}${row('Valor de referencia · laptop',n('tab.vb.Laptop',T.vb.Laptop,1,'$'))}
    ${row('Equipos aptos para venta (proyección)',n('aptos',K.aptos,.05,'0 a 1'))}</div></div>
   <div class="card"><h2>Accesorios (precio máximo) y factores</h2><div class="form" style="margin-top:10px">
    ${Object.keys(K.acc).map(t=>row(t,n('acc.'+t,K.acc[t],10))).join('')}
    ${row('Estética A',n('est.A',K.est.A,.01))}${row('Estética B',n('est.B',K.est.B,.01))}${row('Estética C',n('est.C',K.est.C,.01))}${row('Rendimiento lento',n('lento',K.lento,.01))}${row('Algún puerto falla',n('puertos',K.puertos,.01))}</div></div>
  </div>
  <div class="grid g2">
   <div class="card"><h2>Plazos de la venta</h2><p class="note">Hábiles: transferencia y corrección. Naturales: semana de venta, rondas, subasta y factura de donación.</p><div class="form" style="margin-top:10px">
    ${row('Transferir y subir comprobante',n('plazo.pago',K.plazo.pago,1,'días hábiles'))}${row('Corregir transferencia no encontrada',n('plazo.reintento',K.plazo.reintento,1,'días hábiles'))}
    ${row('Semana de venta: preguntar a Activo Fijo si no se vende',n('plazo.sinVenta',K.plazo.sinVenta,1,'días naturales'))}${row('Duración de cada ronda con precio más bajo',n('plazo.ronda',K.plazo.ronda??3,1,'días naturales'))}${row('Duración de la subasta',n('plazo.subasta',K.plazo.subasta,1,'días naturales'))}${row('Mínimo sugerido de subasta',n('subastaMin',K.subastaMin,.05,'× precio autorizado'))}
    ${row('Adjuntar factura de donataria',n('plazo.donFact',K.plazo.donFact,1,'días naturales'))}${row('Meta de recuperación',n('meta',K.meta,.05,'0 a 1'))}</div>
    <h2 style="margin-top:16px">Cuenta para transferencia</h2><p class="note">Datos que recibe el comprador por correo y en Mis compras al apartar. Ingresos indica cuál de sus cuentas usar.</p><div class="form" style="margin-top:10px">
    ${[['banco','Banco'],['titular','Titular'],['clabe','CLABE'],['concepto','Concepto']].map(([k,l])=>row(l,`<input type="text" data-cfgt="banco.${k}" value="${esc(K.banco[k])}" style="width:220px">`)).join('')}</div></div>
   <div class="card"><h2>Reglas de venta</h2><div class="form" style="margin-top:10px">
    ${row('Máximo de equipos por persona al año',n('max',K.max,1,'0 = sin límite'))}${row('Días de prioridad para la clínica',n('prio',K.prio,1,'días'))}${row('Rondas de baja de precio o subasta',n('rondas',K.rondas??2,1,'antes de donar o destruir'))}</div>
    <h2 style="margin-top:16px">Tiempos meta por área</h2><div class="form" style="margin-top:10px">${Object.keys(K.sla).map(a=>row(AREAS[a],n('sla.'+a,K.sla[a],1,'días'))).join('')}</div></div>
  </div>
  <div class="grid g2">
   <div class="card"><h2>Peso promedio por tipo (impacto ambiental)</h2><div class="form" style="margin-top:10px">${Object.keys(K.kg).map(t=>row(t,n('kg.'+t,K.kg[t],.1,'kg'))).join('')}</div></div>
   <div class="card"><h2>Donatarias autorizadas</h2><p class="note">Una por línea.</p><textarea id="dons" rows="6" style="width:100%;margin-top:8px">${esc(K.donatarias.join('\n'))}</textarea></div>
  </div>`};
after.config=()=>{
  $$('[data-cfg]').forEach(i=>i.onchange=()=>{const path=i.dataset.cfg.split('.');let o=S.cfg;for(let k=0;k<path.length-1;k++)o=o[path[k]];const key=path[path.length-1];if(i.type!=='checkbox'&&(i.value.trim()===''||isNaN(+i.value)||+i.value<0)){toast('Valor no válido; se conserva el anterior');render();return}
    o[key]=i.type==='checkbox'?i.checked:+i.value;
    log('PATCH','/config/tabulador','int',{campo:i.dataset.cfg,valor:o[key],usuario:'Activo Fijo'},'Cambio de tabulador o reglas (queda en bitácora).');save();render();toast('Configuración guardada')});
  $$('[data-cfgt]').forEach(i=>i.onchange=()=>{const[a,b]=i.dataset.cfgt.split('.');const v=i.value.trim();if(!v){toast('El campo no puede quedar vacío');render();return}S.cfg[a][b]=v;log('PATCH','/config/banco','int',{campo:i.dataset.cfgt,valor:v,usuario:'Ingresos / Activo Fijo'},'Cambio de la cuenta para depósito.');save();toast('Cuenta guardada')});
  $('#dons').onchange=e=>{S.cfg.donatarias=e.target.value.split('\n').map(s=>s.trim()).filter(Boolean);save();toast('Donatarias guardadas')};
  $('#cfgreset').onclick=()=>{S.cfg=defaultCfg();save();render();toast('Valores restablecidos')};
};

/* ================= EXPEDIENTE ================= */
function openExp(i){const e=S.items[i];const reqs=S.reqs.filter(r=>r.eq===i).sort((a,b)=>a.created<b.created?-1:1);const dx=e.dx;
  const kv=rows=>`<table>${rows.filter(r=>r[1]!==''&&r[1]!=null).map(([k,v])=>`<tr><th style="width:38%">${k}</th><td>${v}</td></tr>`).join('')}</table>`;
  const DXL={enciende:'Enciende / funciona',rend:'Rendimiento',monitor:'Monitor',estetica:'Estética',puertos:'Puertos',perif:'Accesorios',disco:'Almacenamiento'};
  const DXV={si:'Sí',no:'No',ok:'Óptimo / funciona',lento:'Lento',fallas:'Con fallas',falla:'Alguno falla',borrado:'Borrado seguro',pend:'Pendiente',retirado:'Retirado y destruido',A:'A',B:'B',C:'C'};
  const doc=`<div class="carta" id="expdoc"><div class="row"><img src="${($('.navlogo')?.src||'')}" alt="" style="height:54px"><span class="sp"></span><div style="text-align:right"><b>EXPEDIENTE DEL ACTIVO</b><div class="note">${esc(e.ID_ACTIVO)} · emitido ${fd(S.today)}</div></div></div>
   <h3 style="margin-top:14px;text-align:left">1. Datos del activo</h3>${kv([['Activo',esc(e.ID_ACTIVO)],['Serie',esc(e.NUM_SERIE)],['Tipo',esc(tipo(e))],['Equipo',esc(e.MARCA+' '+e.MODELO)],['Especificaciones',e.PROCESADOR?esc(`${e.PROCESADOR} · ${e.RAM_GB} GB · ${e.ALMACENAMIENTO}`):''],['Clínica',esc(`${e.CLINICA} · ${e.MUNICIPIO}, ${e.ESTADO}`)],['Área',esc(`${e.SERVICIO} ${e.UBICACION}`)],['Adquisición',fd(e.FECHA_ADQUISICION)],['Fin de vida útil',fd(due(e))],['Costo de adquisición',e.COSTO_ADQUISICION?money(e.COSTO_ADQUISICION):''],['Estatus actual',ST[stOf(e)][0]]])}
   <h3 style="margin-top:14px;text-align:left">2. Diagnóstico de Sistemas</h3>${dx?kv([...Object.keys(DXL).filter(k=>dx[k]).map(k=>[DXL[k],DXV[dx[k]]||dx[k]]),['Componentes recuperados',(dx.comp||[]).join(', ')],['Evidencia',esc(dx.fotos||'')],['Observaciones',esc(dx.obs||'')],['Destino',destino(dx)==='VENTA'?'Venta local':destino(dx)==='RECUP'?'Recuperación + destrucción':'Destrucción'],['Responsable',esc(e.INGENIERO)]]):'<p class="note">Sin diagnóstico.</p>'}
   ${e.price?`<h3 style="margin-top:14px;text-align:left">3. Precio</h3>${kv([['Sugerido por tabulador',money(e.price.sug)+` (rango ${money(e.price.min)}–${money(e.price.max)})`],['Autorizado por Activo Fijo',money(e.price.aut)],['Publicado en Bazar',fd(e.pub)]])}`:''}
   ${e.buyer&&e.sale?`<h3 style="margin-top:14px;text-align:left">4. Venta</h3>${kv([['Folio',`<span class="mono">${esc(e.sale.folio)}</span>`],['Comprador',esc(e.buyer)+(e.sale.emp?' · empleado '+esc(e.sale.emp):'')],['Factura','Público en general'],['Formato SGC-N4-60',e.sale.acepta?'Aceptado el '+fd(e.sale.acepta):'Pendiente'],['Monto',money(e.pay?.amount)],['Váucher',esc(e.pay?.file||'Pendiente')],['Depósito confirmado por Ingresos',e.pay?.ok?'Sí':'Pendiente'],['Factura (CFDI)',esc(e.fac||'Pendiente')],['Cita de entrega',e.cita?fd(e.cita.d)+' '+esc(e.cita.h):''],['Carpeta en Drive',(e.sale.files||[]).map(f=>esc(f.name)).join('<br>')],['Encuesta',e.survey?`${(sum(e.survey.q)/3).toFixed(1)} / 5 · “${esc(e.survey.c)}”`:'']])}`:''}
   ${e.don?`<h3 style="margin-top:14px;text-align:left">4. Donación</h3>${kv([['Donataria',esc(e.don.org)],['Fecha programada',fd(e.don.fecha)],['Entregado',fd(e.don.d)],['Factura de la donataria',esc(e.don.factura||'Pendiente')],['Revisión fiscal',esc(e.don.fiscal||(e.don.factura?'En revisión':''))]])}`:''}
   ${DESTR.includes(e.p)?`<h3 style="margin-top:14px;text-align:left">4. Destrucción</h3>${kv([['Funcional al destruir',e.dx?.enciende==='si'?'Sí':'No'],['Fecha',fd(e.destD)],['Certificado',esc((e.hist.find(h=>/certificado/i.test(h.t))?.t||'Pendiente'))]])}`:''}
   <h3 style="margin-top:14px;text-align:left">5. Aprobaciones y avisos</h3><table><tr><th>Folio</th><th>Tipo</th><th>Área</th><th>Canal</th><th>Creada</th><th>Resuelta</th><th>Días</th><th>Resultado</th></tr>${reqs.map(r=>`<tr><td class="mono">${r.id}</td><td>${RT[r.type].n}</td><td>${AREAS[RT[r.type].a]}</td><td>CICLO · aviso por correo</td><td>${fd(r.created)}</td><td>${fd(r.resD)}</td><td>${reqDays(r)}</td><td>${r.state}${r.resD?(slaOk(r)?' · en tiempo':' · fuera de tiempo'):''}</td></tr>`).join('')||'<tr><td colspan="8">Sin solicitudes.</td></tr>'}</table>
   <h3 style="margin-top:14px;text-align:left">6. Bitácora completa</h3><table>${e.hist.map(h=>`<tr><td style="width:110px">${fd(h.d)}</td><td>${esc(h.t)}</td><td>${AREAS[h.a]||''}</td></tr>`).join('')}</table>
   <div class="firma"><div><div class="sig"></div>Sistemas</div><div><div class="sig"></div>Activo Fijo</div></div></div>`;
  $('#drawer').innerHTML=`<div class="drawer"><div style="width:min(860px,100%)"><div class="row"><h2>Expediente ${esc(e.ID_ACTIVO)}</h2><span class="sp"></span><button class="btn sm p" id="expp">Imprimir o guardar PDF</button><button class="btn sm" id="exph">Descargar .html</button><button class="btn sm" data-close>Cerrar</button></div>${doc}</div></div>`;bindClose();
  $('#expp').onclick=()=>{document.body.classList.add('printing');window.print();setTimeout(()=>document.body.classList.remove('printing'),500)};
  $('#exph').onclick=()=>{try{const css=[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n');const blob=new Blob([`<!doctype html><html lang="es"><meta charset="utf-8"><title>Expediente ${e.ID_ACTIVO}</title><style>${css}body{padding:20px}</style>${document.getElementById('expdoc').outerHTML}</html>`],{type:'text/html'});const u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download=`Expediente_${e.ID_ACTIVO}.html`;document.body.appendChild(l);l.click();l.remove();toast('Descargando expediente')}catch(err){toast('No se pudo descargar en esta vista')}};
}

/* ================= INVENTARIO TECNOLÓGICO ================= */
const TI_COLS=['NUM_EMPLEADO','NOMBRE_COLABORADOR','AREA','UBICACION','TIPO_ACTIVO','MARCA','MODELO','NUM_SERIE','NUM_INVENTARIO','FECHA_ENTREGA','ESTADO','RESPONSABLE_ENTREGA'];
VIEWS.ti=()=>{
  const A=S.ast,asg=A.filter(a=>a.estado==='Asignado'),ren=A.filter(tiSoon),pdev=A.filter(a=>a.estado==='Pendiente de devolución'),alm=A.filter(a=>a.estado==='En almacén');
  const pendF=Object.values(S.cartas).filter(L=>L[L.length-1].st==='Pendiente de firma').length;
  const tipos=Object.keys(TI_MOD);const ubiK=a=>{const u=colOf(a.emp)?.ubi||'';return u.startsWith('Campus')?'Campus':u.startsWith('Corporativo')?'Corporativo':'Clínicas'};
  const mm={};asg.forEach(a=>{const k=a.marca+' '+a.modelo;mm[k]=(mm[k]||0)+1});
  const q=S.tiQ.toLowerCase();const rows=A.filter(a=>(!S.tiTipo||a.tipo===S.tiTipo)&&(!S.tiEst||a.estado===S.tiEst||(S.tiEst==='Por renovar'&&tiSoon(a)))&&(!q||(a.inv+a.serie+a.modelo+(colOf(a.emp)?.name||'')+(a.emp||'')).toLowerCase().includes(q)));
  const per=40,pages=Math.max(1,Math.ceil(rows.length/per));S.tiPage=Math.min(S.tiPage,pages-1);
  return `<div class="row"><div><h1>Activos por colaborador</h1><p class="sub">Laptops, monitores, diademas, hubs, memorias y accesorios asignados a personal de Campus, Corporativo y clínicas.</p></div><span class="sp"></span><button class="btn p" data-go="carta">Registrar movimiento</button></div>
  <div class="grid g4">
   <div class="card kpi"><div class="l">Activos registrados</div><div class="v">${A.length}</div><div class="s">${S.col.length} colaboradores</div></div>
   <div class="card kpi"><div class="l">Asignados</div><div class="v">${asg.length}</div><div class="s">${(asg.length/Math.max(1,S.col.filter(c=>c.st==='Activo').length)).toFixed(1)} por colaborador</div></div>
   <div class="card kpi"><div class="l">Por renovar ≤3 meses</div><div class="v" style="color:var(--warn)">${ren.length}</div><div class="s">colaborador y Sistemas notificados</div></div>
   <div class="card kpi"><div class="l">Pendientes de devolución</div><div class="v" style="color:var(--bad)">${pdev.length}</div><div class="s">${S.col.filter(c=>c.st==='Baja laboral').length} colaboradores con baja laboral</div></div>
   <div class="card kpi"><div class="l">Cartas pendientes de firma</div><div class="v" style="color:var(--hm)">${pendF}</div><div class="s">recordatorio diario en Humand</div></div>
   <div class="card kpi"><div class="l">En almacén</div><div class="v">${alm.length}</div><div class="s">disponibles para alta o sustitución</div></div>
  </div>
  <div class="grid g2">
   <div class="card"><h2>Asignados por tipo</h2>${hbars(tipos.map(t=>({l:t,v:[asg.filter(a=>a.tipo===t).length,ren.filter(a=>a.tipo===t).length]})).map(r=>({l:r.l,v:[r.v[0]-r.v[1],r.v[1]]})),{lw:150,vw:40,c:['var(--sd)','var(--amber)']})}${legend([['var(--sd)','Vigente'],['var(--amber)','Por renovar']])}</div>
   <div class="card"><h2>Por ubicación</h2>${hbars(['Campus','Corporativo','Clínicas'].map(u=>({l:u,v:[asg.filter(a=>ubiK(a)===u).length]})),{lw:110,vw:40,c:['var(--info)']})}
    <h3 style="margin-top:14px">Marca y modelo</h3><div class="tbl" style="margin-top:6px"><table>${Object.entries(mm).sort((a,b)=>b[1]-a[1]).slice(0,7).map(([k,v])=>`<tr><td>${esc(k)}</td><td class="n">${v}</td></tr>`).join('')}</table></div></div>
  </div>
  ${ren.length||pdev.length?`<div class="grid g2">
   <div class="card"><h2>Próximos a renovación</h2><div class="tbl" style="margin-top:8px;max-height:280px"><table>${ren.map(a=>`<tr><td><b>${esc(a.tipo)}</b> ${esc(a.modelo)}<div class="note mono">${a.inv}</div></td><td>${esc(colOf(a.emp)?.name)}<div class="note">${a.emp}</div></td><td class="mono note">${fd(tiDue(a))}</td><td><button class="btn sm" data-sus="${a.inv}">Programar sustitución</button></td></tr>`).join('')||'<tr><td class="note">Sin renovaciones próximas.</td></tr>'}</table></div></div>
   <div class="card"><h2>Pendientes de devolución</h2><div class="tbl" style="margin-top:8px;max-height:280px"><table>${pdev.map(a=>{const c=colOf(a.emp);return `<tr><td><b>${esc(a.tipo)}</b> ${esc(a.modelo)}<div class="note mono">${a.inv}</div></td><td>${esc(c?.name)}<div class="note">Baja laboral ${fd(c?.bajaD)}</div></td><td><button class="btn sm r" data-ret="${a.inv}">Registrar devolución</button></td></tr>`}).join('')||'<tr><td class="note">Sin pendientes.</td></tr>'}</table></div></div>
  </div>`:''}
  <div class="card"><div class="row"><h2>Inventario tecnológico</h2><span class="sp"></span><input type="text" id="tq" placeholder="Empleado, nombre, serie, inventario…" value="${esc(S.tiQ)}" style="flex:1 1 200px">
   <select id="tt"><option value="">Todos los tipos</option>${tipos.map(t=>`<option ${t===S.tiTipo?'selected':''}>${t}</option>`).join('')}</select>
   <select id="te"><option value="">Todos los estados</option>${['Asignado','Por renovar','Pendiente de devolución','En almacén','Devuelto','Baja','Baja · CICLO','Baja (extravío)'].map(t=>`<option ${t===S.tiEst?'selected':''}>${t}</option>`).join('')}</select></div>
   <div class="tbl" style="margin-top:10px;max-height:520px"><table><tr><th>Inventario / serie</th><th>Activo</th><th>Colaborador</th><th>Entrega</th><th>Renovación</th><th>Estado</th></tr>
   ${rows.slice(S.tiPage*per,S.tiPage*per+per).map(a=>{const c=colOf(a.emp);return `<tr ${a.emp?`data-emp="${a.emp}" style="cursor:pointer"`:''}><td><b class="mono">${a.inv}</b><div class="note mono">${a.serie}</div></td><td>${esc(a.tipo)}<div class="note">${esc(a.marca)} ${esc(a.modelo)}</div></td><td>${c?esc(c.name)+`<div class="note">${a.emp} · ${esc(c.ubi)}</div>`:'—'}</td><td class="mono">${fd(a.entrega)}</td><td class="mono">${a.entrega&&['Asignado','Pendiente de devolución'].includes(a.estado)?fd(tiDue(a)):'—'}</td><td>${tpill(a.estado)}${tiSoon(a)?' <span class="pill p-warn">Por renovar</span>':''}</td></tr>`}).join('')}</table></div>
   <div class="row" style="margin-top:8px"><button class="btn sm" id="tp" ${S.tiPage?'':'disabled'}>Anterior</button><span class="note">Página ${S.tiPage+1} de ${pages} · ${rows.length} activos</span><button class="btn sm" id="tn" ${S.tiPage<pages-1?'':'disabled'}>Siguiente</button></div></div>
  <div class="grid g2">
   <div class="card"><h2>Historial de movimientos</h2><div class="tbl" style="margin-top:8px;max-height:340px"><table><tr><th>Fecha</th><th>Movimiento</th><th>Colaborador</th><th>Activo</th></tr>${S.movs.slice(0,40).map(m=>`<tr><td class="mono note">${fd(m.d)}</td><td><span class="pill ${m.tipo==='Alta'?'p-sd':m.tipo==='Baja'?'p-bad':m.tipo==='Sustitución'?'p-warn':'p-info'}">${m.tipo}</span><div class="note">${esc(m.motivo)}</div></td><td>${esc(colOf(m.emp)?.name||m.emp)}</td><td>${esc(m.activo)}<div class="note mono">${m.inv} · ${esc(m.resp)}</div></td></tr>`).join('')}</table></div></div>
   <div class="card"><h2>Cargar asignaciones</h2><p class="note">Migración desde el Excel de Drive. Una fila por activo.</p><div class="row" style="gap:6px;margin:8px 0">${TI_COLS.map(c=>`<span class="pill p-mut">${c}</span>`).join('')}</div>
    <input type="file" id="tifile" accept=".xlsx,.xls,.csv"><div id="tires" style="margin-top:8px"></div><div class="row" style="margin-top:8px"><button class="btn sm" id="tiexp">Exportar inventario tecnológico</button></div></div>
  </div>`;
};
after.ti=()=>{
  $('#tq').oninput=e=>{S.tiQ=e.target.value;S.tiPage=0;const p=e.target.selectionStart;render();const q=$('#tq');q.focus();q.setSelectionRange(p,p)};
  $('#tt').onchange=e=>{S.tiTipo=e.target.value;S.tiPage=0;render()};$('#te').onchange=e=>{S.tiEst=e.target.value;S.tiPage=0;render()};
  $('#tp').onclick=()=>{S.tiPage--;render()};$('#tn').onclick=()=>{S.tiPage++;render()};
  $$('[data-emp]').forEach(r=>r.onclick=()=>{S.emp=r.dataset.emp;go('carta')});
  $$('[data-sus]').forEach(b=>b.onclick=()=>{const a=S.ast.find(x=>x.inv===b.dataset.sus);S.emp=a.emp;S.mov={tipo:'Sustitución',inv:a.inv,dest:'a360',motivo:'Fin de vida útil'};go('carta')});
  $$('[data-ret]').forEach(b=>b.onclick=()=>{const a=S.ast.find(x=>x.inv===b.dataset.ret);S.emp=a.emp;S.mov={tipo:'Baja',inv:a.inv,dest:'almacen',motivo:'Devolución por baja laboral'};go('carta')});
  $('#tiexp').onclick=()=>xlsxOut(S.ast.map(a=>{const c=colOf(a.emp);return{NUM_EMPLEADO:a.emp||'',NOMBRE_COLABORADOR:c?.name||'',AREA:c?.area||'',UBICACION:c?.ubi||'',TIPO_ACTIVO:a.tipo,MARCA:a.marca,MODELO:a.modelo,NUM_SERIE:a.serie,NUM_INVENTARIO:a.inv,FECHA_ENTREGA:a.entrega||'',ESTADO:a.estado,RESPONSABLE_ENTREGA:a.resp}}),'inventario_tecnologico_Activo360.xlsx');
  $('#tifile').onchange=e=>{const f=e.target.files[0];f&&readRows(f,rows=>{
    if(!('NUM_EMPLEADO' in rows[0])||!('TIPO_ACTIVO' in rows[0]))throw new Error('Faltan columnas NUM_EMPLEADO o TIPO_ACTIVO.');
    S.col=[];S.ast=[];S.cartas={};S.movs=[];let n=0;const mdy=isMDY(rows.map(r=>r.FECHA_ENTREGA));
    rows.forEach(r=>{const emp=String(r.NUM_EMPLEADO||'').trim();if(emp&&!colOf(emp))S.col.push({emp,name:r.NOMBRE_COLABORADOR||emp,area:r.AREA||'',ubi:r.UBICACION||'',st:'Activo'});
      const t=Object.keys(VIDA).find(k=>k.toLowerCase()===String(r.TIPO_ACTIVO).trim().toLowerCase())||String(r.TIPO_ACTIVO||'Accesorio');
      S.ast.push({inv:r.NUM_INVENTARIO||'TI-'+(++invSeq),tipo:t,marca:r.MARCA||'',modelo:r.MODELO||'',serie:r.NUM_SERIE||'',entrega:normDate(r.FECHA_ENTREGA,mdy),alta:S.today,estado:emp?(r.ESTADO&&/devol/i.test(r.ESTADO)?'Devuelto':'Asignado'):'En almacén',emp:emp||null,resp:r.RESPONSABLE_ENTREGA||'Sistemas',hist:[]});n++});
    S.col.forEach(c=>newCarta(c.emp,'Carga inicial desde Excel',{st:'Firmada',signed:S.today,silent:true}));S.emp=S.col[0]?.emp;save();render();
    $('#tires').innerHTML=`<div class="result"><b>${n} activos</b> de ${S.col.length} colaboradores cargados.</div>`},'#tires')};
};

/* ---- Colaborador y carta responsiva ---- */
const DIAS=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],MESL=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const fdl=s=>{const d=pd(s);return `${DIAS[d.getUTCDay()]}, ${d.getUTCDate()} de ${MESL[d.getUTCMonth()]} de ${d.getUTCFullYear()}`};
const COSTO={'Laptop':23862,'Monitor':3450,'Diadema':890,'Hub USB-C':1250,'Memoria USB':180,'Divisor de pantalla':640};
const PUESTO_N=['Analista','Coordinador(a)','Auxiliar','Especialista','Jefe(a)'];
const puestoOf=c=>c.puesto||`${PUESTO_N[(+c.emp)%PUESTO_N.length]} de ${c.area}`;
const mailOf=c=>{const n=c.name.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().split(' ');return `${n[0]}.${n[1]||''}@salud-digna.org`};
const estadoCarta=m=>/sustitu|renova/i.test(m)?'Sustitución':/reasign/i.test(m)?'Reasignado':/inicial|ingreso|entrega de equipo/i.test(m)?'Nuevo':'Actualización de resguardo';
function cartaDoc(c,v){const lap=v.items.find(a=>a.tipo==='Laptop');const full=lap&&S.ast.find(a=>a.inv===lap.inv);const nad=!v.items.length&&c.st!=='Activo';
  const ing=(S.movs.find(m=>m.emp===c.emp&&m.d<=v.d)||{}).resp||STAFF[0];
  const head=pg=>`<table class="sgc"><tr><td rowspan="2" style="width:31%"><div class="lg">SaludDigna<small>La salud es para todos</small></div></td><td rowspan="2" class="ttl">Salud Digna A.C.<br>Documento del Sistema de Gestión de la Calidad</td><td style="width:19%;text-align:center;white-space:nowrap"><b>Clave:</b><br>SGC-N4-347</td><td style="width:9%;text-align:center;white-space:nowrap"><b>Rev.:</b><br>3</td></tr><tr><td colspan="2"><b>Referencias:</b> <span class="mono">${v.folio}</span></td></tr><tr><td colspan="4" class="fm">${nad?'CONSTANCIA DE NO ADEUDO DE EQUIPO DE CÓMPUTO':'FORMATO DE CARTA RESPONSIVA DE EQUIPO DE CÓMPUTO'}</td></tr></table>`;
  const rows=v.items.map(a=>`<tr><td>${esc(a.tipo==='Laptop'?a.marca.toUpperCase():a.tipo+' '+a.marca)}</td><td>${esc(a.modelo)}</td><td class="mono">${esc(a.serie)}</td><td class="mono">${a.tipo==='Laptop'?'CRG-'+esc(a.serie.slice(-6)):'N/A'}</td><td>${money(COSTO[a.tipo]||0)}.00</td></tr>`).join('');
  return `<div class="carta">${head()}
  <p style="text-align:right;margin:10px 0">${fdl(v.d)}</p>
  <p style="margin:0">Ticket: <span class="mono">${esc(v.ticket||'TCK-'+v.folio.replace(/\D/g,'').slice(-6))}</span><br>${nad?'Constancia de no adeudo':'Carta responsiva de equipo de cómputo'}<br>Salud Digna A.C · versión ${v.v}</p>
  ${nad?`<p class="cl">Por medio de la presente se hace constar que <b>${esc(c.name)}</b> entregó a Salud Digna A.C. la totalidad del equipo de cómputo que tenía bajo su resguardo, por lo que no tiene adeudo de activos tecnológicos a la fecha.</p>`:
  `<p style="margin-top:12px">Estado del Equipo: <b>${estadoCarta(v.motivo)}</b><br>Por medio de la presente hago constar que recibí de Salud Digna A.C. el siguiente equipo para uso exclusivo del desempeño de mis actividades laborales asignadas y consta de las siguientes características</p>`}
  <div class="cdat"><b>Correo:</b><span>${esc(mailOf(c))}</span><b>ID:</b><span>${esc(c.emp)}</span><b>Nombre:</b><span>${esc(c.name.toUpperCase())}</span><b>Sucursal:</b><span>${esc(c.ubi)}</span><b>Puesto:</b><span>${esc(puestoOf(c).toUpperCase())}</span><b>Departamento:</b><span>${esc(c.area.toUpperCase())}</span></div>
  ${nad?'':`${lap?`<h4>Hardware</h4><div class="cdat"><b>Procesador:</b><span>${esc(full?.cpu||'—')}</span><b>Memoria RAM:</b><span>16 GB</span><b>Disco Duro:</b><span>256 GB SSD</span></div>
  <h4>Software</h4><div class="cdat"><b>Licencias:</b><span>Windows 11, ANTIVIRUS TRELLIX, SONIC WALL VPN</span><b>Licencias adicionales:</b><span>0</span></div>`:''}
  <table class="ctab"><tr><th>MARCA</th><th>MODELO</th><th>NÚMERO DE SERIE</th><th>NÚMERO DE CARGADOR</th><th>COSTO</th></tr>${rows}</table>
  <p style="margin-top:12px"><b>Comentarios:</b> ${esc(v.motivo)}. Esta versión sustituye a las anteriores y refleja la totalidad del equipo bajo resguardo.</p>
  <p class="cl">Así mismo, declaro conocer las políticas internas de Salud Digna A.C relacionada con el uso de este equipo y estar de acuerdo con las mismas, por lo que mediante la suscripción de esta carta me obligo a resguardar, proteger, conservar y ser sujeto a las sanciones internas y/o externas que pudieran surgir por el incumplimiento de lo aquí pactado.</p>
  <p class="cl">El suscrito, se obliga a informar de manera inmediata cualquier perdida, robo, extravío y/o cualquier vulneración que pudiera sufrir física o virtualmente el equipo. Lo anterior a fin de que Salud Digna A.C. pueda tomar medidas de seguridad pertinentes.</p>
  <p class="cl">Los daños ocasionados por el mal manejo y/o imprudencia, serán mi responsabilidad y en caso de ser necesario pagando el costo por reposición vía nomina o sustituirse por un modelo similar.</p>
  <p class="cl">Me comprometo a que no sea revisado por personal ajeno al área de soporte de infraestructura de Salud Digna.</p>`}
  <div class="firma"><div><div class="sig">${v.signed?esc(c.name):''}</div>Recibe<br>Colaborador<br><span class="note">${v.signed?'Firmado electrónicamente en Humand · '+fd(v.signed):nad?'':'Pendiente de firma en Humand'}</span></div><div><div class="sig">${esc(ing)}</div>Entrega<br>Ingeniero de Infraestructura</div></div></div>`}
VIEWS.carta=()=>{
  const c=colOf(S.emp)||S.col[0];if(!c)return '<div class="card">Sin colaboradores cargados.</div>';S.emp=c.emp;
  const L=S.cartas[c.emp]||[],v=L[L.length-1],mine=assignedTo(c.emp),hist=S.ast.filter(a=>a.hist.some(h=>true)&&S.movs.some(m=>m.emp===c.emp&&m.inv===a.inv)&&!mine.includes(a));
  const movs=S.movs.filter(m=>m.emp===c.emp);
  return `<div class="row"><div><h1>Carta responsiva</h1><p class="sub">Una sola carta vigente por colaborador. Cada alta, baja, sustitución o reasignación genera una nueva versión para firma; las anteriores se conservan.</p></div></div>
  <div class="card row"><label for="es" class="note">Buscar por número de empleado o nombre</label><input type="text" id="es" list="eml" placeholder="102458" style="flex:1 1 220px"><datalist id="eml">${S.col.map(x=>`<option value="${x.emp}">${esc(x.name)}</option>`).join('')}</datalist><button class="btn" id="esb">Buscar</button></div>
  <div class="card"><div class="prof"><div class="avatar">${esc(c.name.split(' ').slice(0,2).map(s=>s[0]).join(''))}</div><div style="flex:1 1 220px;min-width:0"><h2>${esc(c.name)}</h2><div class="note">Empleado ${c.emp} · ${esc(c.area)} · ${esc(c.ubi)}${c.st!=='Activo'?` · <span class="pill p-bad">${c.st} ${fd(c.bajaD)}</span>`:''}</div></div>
   <div class="grid" style="grid-template-columns:repeat(3,minmax(90px,1fr));flex:1 1 300px"><div class="kpi"><div class="v">${mine.length}</div><div class="l">Asignados</div></div><div class="kpi"><div class="v" style="color:var(--warn)">${mine.filter(tiSoon).length}</div><div class="l">Por renovar</div></div><div class="kpi"><div class="v" style="font-size:16px;padding-top:6px">${v?cpill(v.st):'—'}</div><div class="l">Carta v${v?.v||0}</div></div></div></div></div>
  ${S.mov?movForm(c):`<div class="row"><button class="btn p" data-mv="Alta">Alta de activo</button><button class="btn" data-mv="Baja">Baja / devolución</button><button class="btn" data-mv="Sustitución">Sustitución</button><button class="btn" data-mv="Reasignación">Reasignación</button></div>`}
  <div class="grid g2">
   <div class="card"><h2>Activos bajo resguardo</h2><div class="tbl" style="margin-top:8px"><table><tr><th>Activo</th><th>Entrega</th><th>Renovación</th><th>Estado</th></tr>${mine.map(a=>`<tr><td><b>${esc(a.tipo)}</b> ${esc(a.marca)} ${esc(a.modelo)}<div class="note mono">${a.inv} · ${a.serie}</div></td><td class="mono">${fd(a.entrega)}</td><td class="mono">${fd(tiDue(a))}</td><td>${tpill(a.estado)}${tiSoon(a)?' <span class="pill p-warn">Por renovar</span>':''}</td></tr>`).join('')||'<tr><td class="note">Sin activos asignados.</td></tr>'}</table></div>
    ${hist.length?`<h3 style="margin-top:12px">Activos anteriores</h3><div class="tbl" style="margin-top:6px"><table>${hist.map(a=>`<tr><td>${esc(a.tipo)} ${esc(a.modelo)}<div class="note mono">${a.inv}</div></td><td>${tpill(a.estado)}</td></tr>`).join('')}</table></div>`:''}</div>
   <div class="card"><div class="row"><h2>Carta vigente</h2><span class="sp"></span>${v?cpill(v.st):''}</div><div style="margin-top:10px">${v?cartaDoc(c,v):'<p class="note">Sin carta.</p>'}</div></div>
  </div>
  <div class="grid g2">
   <div class="card"><h2>Versiones</h2>${L.slice().reverse().map(x=>`<div class="ver"><b class="mono">${x.folio}</b>${cpill(x.st)}<span class="note">${fd(x.d)} · ${x.items.length} activos · ${esc(x.motivo)}${x.signed?' · firmada '+fd(x.signed):''}${x.st==='Pendiente de firma'&&x.rem?' · '+x.rem+' recordatorio(s)':''}</span><span class="sp"></span><button class="btn sm" data-cv="${x.v}">Ver</button></div>`).join('')}<p class="note" style="margin-top:8px">Las cartas firmadas no se modifican; se resguardan en el expediente del colaborador en Humand y en el repositorio institucional.</p></div>
   <div class="card"><h2>Historial de movimientos</h2><ul class="tl" style="margin-top:10px">${movs.map(m=>`<li><span class="mono note">${fd(m.d)}</span><span class="dot"></span><span><b>${m.tipo}</b> · ${esc(m.activo)} <span class="mono note">${m.inv}</span><div class="note">${esc(m.det)} · ${esc(m.motivo)} · ${esc(m.resp)}</div></span></li>`).join('')}</ul></div>
  </div>`;
};
function movForm(c){const m=S.mov;const mine=assignedTo(c.emp);const alm=S.ast.filter(a=>a.estado==='En almacén');
  const seg=(k,opts)=>`<div class="seg">${opts.map(([v,l])=>`<label><input type="radio" name="${k}" value="${v}" ${m[k]===v?'checked':''}>${l}</label>`).join('')}</div>`;
  const out=m.tipo!=='Alta',inn=m.tipo==='Alta'||m.tipo==='Sustitución';const old=S.ast.find(a=>a.inv===m.inv);
  const almF=alm.filter(a=>m.tipo!=='Sustitución'||!old||a.tipo===old.tipo);
  return `<div class="card" style="border-color:var(--sd)"><div class="row"><h2>Registrar movimiento</h2><span class="sp"></span><button class="btn sm" id="mvx">Cancelar</button></div>
  <form id="mvf" class="form" style="margin-top:10px">
   <div class="fld"><span class="lb">Tipo de movimiento</span>${seg('tipo',[['Alta','Alta'],['Baja','Baja / devolución'],['Sustitución','Sustitución'],['Reasignación','Reasignación']])}</div>
   ${out?`<div class="fld"><label for="mvinv">${m.tipo==='Reasignación'?'Activo a reasignar':'Activo que se devuelve'}</label><select id="mvinv" name="inv"><option value="">Selecciona…</option>${mine.map(a=>`<option value="${a.inv}" ${a.inv===m.inv?'selected':''}>${a.tipo} · ${a.modelo} · ${a.inv}</option>`).join('')}</select></div>`:''}
   ${m.tipo==='Baja'||m.tipo==='Sustitución'?`<div class="fld"><span class="lb">Destino del equipo devuelto</span>${seg('dest',[['almacen','Almacén (reutilizar)'],['a360','CICLO (venta o destrucción)'],['danio','Baja por daño'],['extravio','Robo / extravío']])}</div>`:''}
   ${m.tipo==='Reasignación'?`<div class="fld"><label for="mvto">Nuevo responsable</label><select id="mvto" name="to"><option value="">Selecciona…</option>${S.col.filter(x=>x.emp!==c.emp&&x.st==='Activo').map(x=>`<option value="${x.emp}" ${x.emp===m.to?'selected':''}>${x.emp} · ${esc(x.name)}</option>`).join('')}</select></div>`:''}
   ${inn?`<div class="fld"><label for="mvnew">Activo que se entrega</label><select id="mvnew" name="nw"><option value="">Selecciona…</option>${almF.map(a=>`<option value="${a.inv}" ${a.inv===m.nw?'selected':''}>${a.tipo} · ${a.marca} ${a.modelo} · ${a.inv}</option>`).join('')}<option value="NEW" ${m.nw==='NEW'?'selected':''}>+ Registrar equipo nuevo (compra)</option></select></div>
    ${m.nw==='NEW'?`<div class="fld"><label for="mvt">Tipo de activo nuevo</label><select id="mvt" name="nt">${Object.keys(TI_MOD).map(t=>`<option ${t===(m.nt||old?.tipo)?'selected':''}>${t}</option>`).join('')}</select></div>`:''}`:''}
   <div class="fld"><label for="mvm">Motivo</label><input type="text" id="mvm" name="motivo" value="${esc(m.motivo||'')}" placeholder="Ej. renovación, nuevo ingreso, daño"></div>
   <div class="fld"><label for="mvr">Responsable de Sistemas</label><select id="mvr" name="resp">${STAFF.map(s=>`<option ${s===m.resp?'selected':''}>${s}</option>`).join('')}</select></div>
  </form>
  <div class="row" style="margin-top:12px"><span class="note" style="flex:1 1 260px">Al guardar se genera la versión ${(S.cartas[c.emp]||[]).length+1} de la carta${m.tipo==='Reasignación'?' de ambos colaboradores':''} y se envía a firma en Humand.</span><button class="btn p" id="mvok">Guardar y generar carta</button></div></div>`}
after.carta=()=>{
  const find=()=>{const v=$('#es').value.trim().toLowerCase();const c=S.col.find(x=>x.emp===v)||S.col.find(x=>x.name.toLowerCase().includes(v));if(c){S.emp=c.emp;S.mov=null;render()}else toast('No se encontró el colaborador')};
  $('#esb').onclick=find;$('#es').onkeydown=e=>{if(e.key==='Enter')find()};
  $$('[data-mv]').forEach(b=>b.onclick=()=>{S.mov={tipo:b.dataset.mv,dest:'almacen',resp:STAFF[0]};render()});
  $$('[data-cv]').forEach(b=>b.onclick=()=>{const c=colOf(S.emp),v=S.cartas[S.emp].find(x=>x.v==b.dataset.cv);$('#drawer').innerHTML=`<div class="drawer"><div><div class="row"><h2>${v.folio}</h2>${cpill(v.st)}<span class="sp"></span><button class="btn sm" data-close>Cerrar</button></div>${cartaDoc(c,v)}</div></div>`;bindClose()});
  if(!$('#mvf'))return;
  $('#mvx').onclick=()=>{S.mov=null;render()};
  $('#mvf').onchange=ev=>{const t=ev.target;if(t.name){S.mov[t.name]=t.value;if(t.name==='tipo'){S.mov.inv='';S.mov.nw=''}}render()};
  $('#mvf').oninput=ev=>{if(ev.target.name==='motivo')S.mov.motivo=ev.target.value};
  $('#mvok').onclick=()=>{const m=S.mov,c=colOf(S.emp);m.resp=$('#mvr').value;m.motivo=$('#mvm').value.trim()||m.tipo;
    const out=m.tipo!=='Alta',inn=m.tipo==='Alta'||m.tipo==='Sustitución';
    if(out&&!m.inv)return toast('Selecciona el activo');if(inn&&!m.nw)return toast('Selecciona el activo que se entrega');if(m.tipo==='Reasignación'&&!m.to)return toast('Selecciona el nuevo responsable');
    const old=S.ast.find(a=>a.inv===m.inv);
    if(m.tipo==='Baja'||m.tipo==='Sustitución'){const d=m.dest||'almacen';old.devD=S.today;
      if(d==='almacen'){old.estado='En almacén';old.emp=null}else if(d==='a360'){old.estado='Baja · CICLO';old.emp=null;toA360(old,c)}else{old.estado=d==='danio'?'Baja':'Baja (extravío)';old.emp=null}
      addMov(c.emp,m.tipo==='Sustitución'?'Sustitución':'Baja',old,m.tipo==='Sustitución'?'Devolución del equipo anterior':'Devolución / baja · destino '+({almacen:'almacén',a360:'CICLO',danio:'baja por daño',extravio:'robo o extravío'}[d]),m.motivo,m.resp)}
    if(inn){let a=m.nw==='NEW'?newAsset(m.nt||old?.tipo||'Laptop',{}):S.ast.find(x=>x.inv===m.nw);a.estado='Asignado';a.emp=c.emp;a.entrega=S.today;a.resp=m.resp;addMov(c.emp,m.tipo,a,m.tipo==='Sustitución'?'Entrega del equipo nuevo':'Entrega de equipo',m.motivo,m.resp)}
    if(m.tipo==='Reasignación'){old.emp=m.to;old.entrega=S.today;addMov(c.emp,'Reasignación',old,'Devuelve para reasignar a '+m.to,m.motivo,m.resp);addMov(m.to,'Reasignación',old,'Recibe de '+c.emp,m.motivo,m.resp);newCarta(m.to,'Reasignación de '+old.tipo.toLowerCase())}
    if(c.st!=='Activo'&&!assignedTo(c.emp).length)toast('Colaborador sin activos pendientes de devolución');
    if(c.st!=='Activo'){const L=S.cartas[c.emp]||(S.cartas[c.emp]=[]);const pv=L[L.length-1];if(pv&&pv.st==='Firmada')pv.st='Histórica';if(pv&&pv.st==='Pendiente de firma')pv.st='Cancelada (reemplazada antes de firmar)';
      const left=assignedTo(c.emp).length;L.push({v:L.length+1,folio:`CD-${c.emp}-${String(L.length+1).padStart(2,'0')}`,d:S.today,motivo:'Devolución por baja laboral',items:snap(c.emp),st:left?'Devolución parcial':'Constancia de no adeudo',signed:S.today,rem:0,last:S.today});
      log('POST','/users/{employeeInternalId}/documents/files','pub',{employeeInternalId:c.emp,name:`CD-${c.emp}.pdf`,signatureStatus:'SIGNATURE_NOT_NEEDED'},'Constancia de devolución (no se envía a firma: el colaborador ya no está activo).');
      S.mov=null;save();render();toast(left?`Devolución registrada · faltan ${left} activo(s)`:'Constancia de no adeudo generada');return}
    const v=newCarta(c.emp,`${m.tipo}${old?' de '+old.tipo.toLowerCase():''}${inn&&m.tipo==='Alta'?' de '+S.ast.find(a=>a.emp===c.emp&&a.entrega===S.today)?.tipo.toLowerCase():''}`);
    S.mov=null;save();render();toast(`Carta ${v.folio} generada y enviada a firma en Humand`)};
};
function toA360(a,c){const ubi=c.ubi||'Campus Culiacán';const cl=DATA.clinics.find(x=>x.n===ubi);
  const e={ID_ACTIVO:a.inv,NUM_SERIE:a.serie,CLINICA:cl?ubi:ubi,MUNICIPIO:cl?cl.m:ubi.includes('Culiac')?'CULIACAN':'CIUDAD DE MEXICO',ESTADO:cl?cl.e:ubi.includes('Culiac')?'SINALOA':'CDMX',ZONA:cl?.z||'CAMPUS',DIVISION:cl?.dv||'CAMPUS',SERVICIO:'Asignado a personal',UBICACION:'',TIPO_EQUIPO:a.tipo,MARCA:a.marca,MODELO:a.modelo,PROCESADOR:a.cpu||'',GENERACION:a.gen||0,RAM_GB:a.tipo==='Laptop'?16:0,ALMACENAMIENTO:a.tipo==='Laptop'?'SSD 256GB':'',MONITOR:'',SO:a.tipo==='Laptop'?'Windows 11 Pro':'',FECHA_ADQUISICION:a.entrega||S.today,COSTO_ADQUISICION:0,VIDA_UTIL_ANIOS:VIDA[a.tipo]||3,INGENIERO:a.resp,CORREO_INGENIERO:''};
  const it=freshItems([e])[0];it._i=S.items.length;it.p='CONFIRMADO';H(it,`Devuelto por ${c.name} (${c.emp}) · enviado a diagnóstico de CICLO`,'SIS');S.items.push(it);
  log('POST','/inventario','int',{id:a.inv,tipo:a.tipo,origen:'Inventario tecnológico'},'El equipo devuelto entra a CICLO para venta o destrucción.')}

/* ================= RESOLUCIONES DE LAS ÁREAS ================= */
function clinicStock(c){const l=S.items.filter(e=>e.CLINICA===c);return{disp:l.filter(e=>['PUBLICADO','SUBASTA'].includes(e.p)).length,cong:l.filter(e=>FROZEN.includes(e.p)).length,vend:l.filter(e=>SOLD.includes(e.p)).length}}
function resolve(id,act,val){const r=S.reqs.find(x=>x.id===id);const e=S.items[r.eq];const area=RT[r.type].a;
  r.state={rej:'Rechazada',mod:'Modificada',pct:'Bajar precio',amt:'Bajar precio',auc:'Subasta',dest:'Destruir',don:'Donar'}[act]||'Aprobada';r.res=fd(S.today);r.resD=S.today;
  log('PATCH','/activo360/aprobaciones/'+id,'int',{type:RT[r.type].n,decision:r.state.toUpperCase(),amount:typeof val==='number'?val:r.amount,resolvedBy:AREAS[area],resolvedAt:S.today},'El área resolvió dentro de CICLO y el flujo avanza al siguiente paso.');
  if(r.type==='PRECIO'){
    if(act==='rej'){e.p='DESTRUCCION';e.destD=S.today;H(e,'Activo Fijo rechazó la venta · enviado a destrucción certificada','AF')}
    else{if(act==='mod'){e.price.aut=r50(val);r.amount=e.price.aut;H(e,`Activo Fijo modificó el precio a ${money(e.price.aut)}`,'AF')}else H(e,`Activo Fijo autorizó ${money(e.price.aut)}`,'AF');
      e.p='PUBLICADO';e.pub=S.today;H(e,`Publicado en Bazar de Activos · solo colaboradores de ${e.MUNICIPIO}`,'AF');
      log('POST','/products','pub',{sku:e.ID_ACTIVO,name:eqName(e),price:e.price.aut,stock:1,audience:{segmentation:'Ciudad',items:[e.MUNICIPIO]},pickup:e.CLINICA,buyUrl:'https://activo360.salud-digna.interno/comprar/'+e.ID_ACTIVO},'Alta del equipo en el Bazar, visible solo para su ciudad.');
      log('POST','/posts','pub',{body:`Nuevo en el Bazar de Activos: ${eqName(e)} en ${e.CLINICA}`,audience:{segmentation:'Ciudad',items:[e.MUNICIPIO]},pinnedUntil:addD(S.today,7)},'Publicación en el muro de la ciudad, fijada 7 días.');
      notify('Colaboradores de '+e.MUNICIPIO,`Nuevo en el Bazar de Activos: ${eqName(e)} · ${money(e.price.aut)}`)}}
  if(r.type==='DECISION'){
    if(act==='pct'||act==='amt'){const nv=act==='pct'?r50(e.price.aut*(1-val/100)):r50(val);e.price.aut=nv;e.price.adj=true;e.pub=S.today;r.amount=nv;H(e,`Sin venta · Activo Fijo bajó el precio a ${money(nv)}${act==='pct'?` (−${val} %)`:''}`,'AF');
      log('PUT','/products/'+e.ID_ACTIVO,'pub',{price:nv},'Actualiza el precio en el Bazar.');notify('Colaboradores de '+e.MUNICIPIO,`Bajó de precio en el Bazar: ${eqName(e)} · ${money(nv)}`)}
    if(act==='auc')startAuction(e,val);
    if(act==='dest'){e.p='DESTRUCCION';e.destD=S.today;e.price=null;H(e,'Sin venta · Activo Fijo decidió destruirlo','AF');log('DELETE','/products/'+e.ID_ACTIVO,'pub',null,'Retira el equipo del Bazar.')}
    if(act==='don'){r.state='Pendiente';startDon(e,val.org,val.fecha)}}
  if(r.type==='DEPOSITO'){if(act==='rej'){e.p='PAGO';e.pay.rej=(e.pay.rej||0)+1;e.pay.dl=addBiz(S.today,C().plazo.reintento);H(e,`Ingresos no encontró la transferencia · el comprador tiene hasta el ${fd(e.pay.dl)} para corregir`,'ING');
      mailTo(e.sale?.email,`[CICLO] No encontramos tu transferencia · ${e.sale.folio}`,[`Ingresos no encontró tu transferencia de ${money(e.pay.amount)}.${e.pay.motRej?' Motivo: '+e.pay.motRej+'.':''}`,`Revisa tu comprobante y vuelve a subirlo a más tardar el ${fd(e.pay.dl)}.`],[{t:'Subir comprobante',a:'compras=1'}],e,'COM')}
    else{e.pay.ok=true;e.p='FACTURA';H(e,'Ingresos confirmó la transferencia · el equipo sale del stock','ING');
      mailTo(e.sale?.email,`[CICLO] Recibimos tu pago · ${e.sale.folio}`,[`¡Hemos recibido tu pago de ${money(e.pay.amount)} con éxito!`,'Espera el correo con la fecha de entrega con el ingeniero de tu clínica.'],[{t:'Ver mi compra',a:'compras=1'}],e,'COM',{titulo:'¡Recibimos tu pago!',hola:`Hola, ${nom(e.buyer)}. Hemos recibido tu pago con éxito. Espera el correo con la fecha de entrega con el ingeniero de tu clínica.`,datos:[['Equipo',eqName(e)],['Venta',e.sale.folio],['Monto, IVA incluido',money(e.pay.amount)],['Clínica',tCase(e.CLINICA)]],estado:'Pago recibido',acciones:[]});pedirFactura(e)}}
  save();render();toast(`${r.id} ${r.state.toLowerCase()} · ${ST[e.p][0]}`)}

function sign(emp){const L=S.cartas[emp],v=L[L.length-1];v.st='Firmada';v.signed=S.today;save();render();toast(`Carta ${v.folio} firmada y resguardada`)}

/* ================= REPORTE DE TRAZABILIDAD ================= */
function exportReport(){try{
  const M=metrics(),wb=XLSX.utils.book_new(),Y=M.Y;
  const add=(name,rows,widths)=>{const ws=Array.isArray(rows[0])?XLSX.utils.aoa_to_sheet(rows):XLSX.utils.json_to_sheet(rows.length?rows:[{Sin_datos:''}]);if(widths)ws['!cols']=widths.map(w=>({wch:w}));XLSX.utils.book_append_sheet(wb,ws,name)};
  const lostT=M.perdidoDest+M.perdidoSinSeg+M.perdidoEst;const pendR=S.reqs.filter(r=>r.state==='Pendiente'),resR=S.reqs.filter(r=>r.resD);
  const tiA=S.ast;const pendF=Object.values(S.cartas).filter(L=>L[L.length-1].st==='Pendiente de firma').length;
  const ciclo=M.sold.filter(e=>e.p==='ENTREGADO').map(e=>diff(e.hist[0].d,e.hist[e.hist.length-1].d));
  add('Resumen',[['CICLO · Reporte de trazabilidad'],['Corte',fd(S.today)],['Generado por','CICLO'],[],
   ['VENTA LOCAL DE EQUIPO SUSTITUIDO','Valor'],
   ['Clínicas en directorio',DATA.clinics.length],['Equipos en inventario de clínicas',S.items.length],
   [`Equipos a disponer ${Y} (cumplen vida útil)`,M.yearItems.length],[`Valor potencial ${Y}`,Math.round(M.potencial)],[`Meta de recuperación ${Y} (${META*100}%)`,Math.round(M.meta)],
   [`Recuperado ${Y}`,Math.round(M.recuperado)],['Avance vs meta',+(M.meta?M.recuperado/M.meta:0).toFixed(3)],['En proceso de venta',Math.round(M.proceso)],
   ['Equipos vendidos',M.sold.length],['Equipos destruidos',M.destr.length],['Destruidos estando funcionales',M.destFunc.length],
   ['Dinero no recuperado · destrucción de funcionales',Math.round(M.perdidoDest)],['Dinero no recuperado · sin seguimiento',Math.round(M.perdidoSinSeg)],[`Valor detenido · Bazar sin venta en su plazo`,Math.round(M.perdidoEst)],['Dinero no recuperado · total',Math.round(lostT)],
   ['Equipos sin seguimiento',M.sinSeg.length],['Equipos donados',M.donados.length],['Valor donado estimado',Math.round(M.valDon)],['Cumplimiento de tiempos meta',+M.slaPct.toFixed(3)],['Solicitudes fuera de tiempo hoy',M.fuera],['Residuo electrónico reutilizado (kg)',Math.round(M.kgReus)],['Residuo enviado a destrucción (kg)',Math.round(M.kgDest)],['Tasa de reutilización',+M.tasaReus.toFixed(3)],['Satisfacción promedio (1-5)',+M.sat.toFixed(2)],['Encuestas respondidas',M.surv.length],['Ciclo promedio diagnóstico→entrega (días)',ciclo.length?+(sum(ciclo)/ciclo.length).toFixed(1):''],
   ['Solicitudes pendientes (Humand y correo)',pendR.length],['Correos enviados',S.mails.length],['Solicitudes escaladas',pendR.filter(r=>r.esc).length],
   ['Horas-hombre ahorradas (acumulado)',Math.round(M.hhAhorro)],['Horas por venta · proceso actual',+HHM.toFixed(2)],['Horas por venta · CICLO',+HHA.toFixed(2)],
   [`Proyección red ${+Y+1} · escritorios`,M.redY1],[`Proyección red ${+Y+1} · recuperación esperada`,Math.round(M.redPot1)],[`Proyección red ${+Y+1} · horas-hombre ahorradas`,Math.round(M.hhAnual)],[],
   ['INVENTARIO TECNOLÓGICO','Valor'],['Activos registrados',tiA.length],['Asignados',tiA.filter(a=>a.estado==='Asignado').length],['Por renovar ≤3 meses',tiA.filter(tiSoon).length],
   ['Pendientes de devolución',tiA.filter(a=>a.estado==='Pendiente de devolución').length],['En almacén',tiA.filter(a=>a.estado==='En almacén').length],['Cartas pendientes de firma',pendF],['Versiones de carta generadas',M.cartasGen]],[52,18]);
  const yrs=[0,1,2,3,4,5].map(k=>String(+Y+k));
  add('Proyección',yrs.map(y=>({Año:+y,Escritorios_que_cumplen_5_años:M.proj[y]||0,Clínicas:DATA.clinics.filter(c=>[5,10].some(k=>addY(c.acq,k).startsWith(y))).length,Aptos_para_venta:Math.round((M.proj[y]||0)*C().aptos),Precio_promedio:Math.round(M.avgDesk),Recuperación_esperada:Math.round((M.proj[y]||0)*M.avgDesk*C().aptos),Horas_hombre_ahorradas:Math.round((M.proj[y]||0)*C().aptos*(HHM-HHA))})),[8,30,10,16,22,22]);
  add('Trazabilidad equipos',S.items.map(e=>{const r=curReq(e),last=e.hist[e.hist.length-1];return{ID_ACTIVO:e.ID_ACTIVO,SERIE:e.NUM_SERIE,TIPO:tipo(e),EQUIPO:`${e.MARCA} ${e.MODELO}`,CLINICA:e.CLINICA,CIUDAD:e.MUNICIPIO,DIVISION:e.DIVISION,SERVICIO:e.SERVICIO,ADQUISICION:e.FECHA_ADQUISICION,FIN_VIDA_UTIL:due(e),ESTATUS:ST[stOf(e)][0],FOLIO_VENTA:e.sale?.folio||'',RESPONSABLE_ACTUAL:e.p&&ownerOf(e)?(ownerOf(e)==='JEFE'?e.sale.jefe:ownerOf(e)==='COL'&&e.buyer?e.buyer:AREAS[ownerOf(e)]):'',SOLICITUD:r?.id||'',DIAS_EN_ETAPA:r?diff(r.created,S.today):last?diff(last.d,S.today):'',RECORDATORIOS:r?.rem??'',DESTINO:e.dx?(destino(e.dx)==='VENTA'?'Venta local':destino(e.dx)==='RECUP'?'Recuperación + destrucción':'Destrucción'):'',VALOR_ESTIMADO:estValue(e),PRECIO_SUGERIDO:e.price?.sug??'',PRECIO_AUTORIZADO:e.price?.aut??'',PRECIO_VENTA:SOLD.includes(e.p)?e.pay?.amount:'',COMPRADOR:e.buyer||'',FACTURA_A:e.sale?'Público en general':'',VAUCHER:e.pay?.file||'',FACTURA:e.fac||'',CITA_ENTREGA:e.cita?e.cita.d+' '+e.cita.h:'',ULTIMO_MOVIMIENTO:last?.d||'',DETALLE:last?.t||''}}));
  add('Bitácora de eventos',S.items.flatMap(e=>e.hist.map(h=>({FECHA:h.d,ID_ACTIVO:e.ID_ACTIVO,CLINICA:e.CLINICA,AREA:AREAS[h.a]||h.a,TIPO:h.k==='rem'?'Recordatorio/escalamiento':h.k==='mail'?'Aviso por correo':'Registro',EVENTO:h.t}))).sort((a,b)=>a.FECHA<b.FECHA?1:-1));
  add('Solicitudes',S.reqs.map(r=>({FOLIO:r.id,TIPO:RT[r.type].n,AREA:AREAS[RT[r.type].a],CANAL:'CICLO · correo',ID_ACTIVO:S.items[r.eq].ID_ACTIVO,CLINICA:S.items[r.eq].CLINICA,MONTO:r.amount??'',CREADA:r.created,ESTADO:r.state,RESUELTA:r.resD||'',DIAS:diff(r.created,r.resD||S.today),RECORDATORIOS:r.rem,ESCALADA:r.esc?'Sí':'No'})));
  add('Tiempos por área',['AF','ING','FAC','SIS','FIS'].map(a=>{const rs=S.reqs.filter(r=>RT[r.type].a===a),done=rs.filter(r=>r.resD),p=rs.filter(r=>r.state==='Pendiente');return{AREA:AREAS[a],RESUELTAS:done.length,DIAS_PROMEDIO_RESOLUCION:done.length?+(sum(done,r=>diff(r.created,r.resD))/done.length).toFixed(1):'',PENDIENTES:p.length,DIAS_PROMEDIO_PENDIENTES:p.length?+(sum(p,r=>diff(r.created,S.today))/p.length).toFixed(1):'',RECORDATORIOS:sum(rs,r=>r.rem),ESCALADAS:rs.filter(r=>r.esc).length}}));
  const g={};S.items.forEach(e=>(g[e.CLINICA]??=[]).push(e));
  add('Por clínica',Object.entries(g).map(([c,l])=>{const n=k=>l.filter(e=>stOf(e)===k).length;return{CLINICA:c,CIUDAD:l[0].MUNICIPIO,DIVISION:l[0].DIVISION,EQUIPOS:l.length,VIGENTES:n('VIGENTE'),ALERTA_1M:n('ALERTA'),CUMPLIERON:n('VENCIDO'),EN_BAZAR:n('PUBLICADO'),CONGELADOS:l.filter(e=>FROZEN.includes(e.p)).length,VENDIDOS:l.filter(e=>SOLD.includes(e.p)).length,DESTRUIDOS:l.filter(e=>DESTR.includes(e.p)).length,ESPERADO:Math.round(sum(l.filter(e=>due(e)<=Y+'-12-31'||SOLD.includes(e.p)||DESTR.includes(e.p)||DON.includes(e.p)),estExp)*META),RECUPERADO:sum(l.filter(e=>SOLD.includes(e.p)),e=>e.pay?.amount||0)}}));
  add('Destrucción',M.destr.map(e=>({ID_ACTIVO:e.ID_ACTIVO,CLINICA:e.CLINICA,CIUDAD:e.MUNICIPIO,TIPO:tipo(e),FECHA:e.destD||'',ESTATUS:ST[e.p][0],FUNCIONAL:e.dx?.enciende==='si'?'Sí':'No',COMPONENTES_RECUPERADOS:(e.dx?.comp||[]).join(', '),VALOR_PERDIDO:e.dx?.enciende==='si'?priceCalc(e,e.dx).sug:0,CERTIFICADO:(e.hist.find(h=>/certificado/i.test(h.t))?.t||'').replace(/.*certificado /,'').split(' ')[0]})));
  add('Inventario tecnológico',S.ast.map(a=>{const c=colOf(a.emp);return{NUM_INVENTARIO:a.inv,TIPO:a.tipo,MARCA:a.marca,MODELO:a.modelo,SERIE:a.serie,NUM_EMPLEADO:a.emp||'',COLABORADOR:c?.name||'',AREA:c?.area||'',UBICACION:c?.ubi||'',ENTREGA:a.entrega||'',RENOVACION:a.entrega&&a.emp?tiDue(a):'',ESTADO:a.estado,POR_RENOVAR:tiSoon(a)?'Sí':'',RESPONSABLE_ENTREGA:a.resp}}));
  add('Cartas responsivas',Object.entries(S.cartas).flatMap(([emp,L])=>L.map(v=>({FOLIO:v.folio,NUM_EMPLEADO:emp,COLABORADOR:colOf(emp)?.name||'',VERSION:v.v,EMITIDA:v.d,MOTIVO:v.motivo,ACTIVOS:v.items.length,DETALLE:v.items.map(i=>i.tipo+' '+i.inv).join('; '),ESTADO:v.st,FIRMADA:v.signed||'',RECORDATORIOS:v.rem}))));
  add('Movimientos',S.movs.map(m=>({FECHA:m.d,MOVIMIENTO:m.tipo,NUM_EMPLEADO:m.emp,COLABORADOR:colOf(m.emp)?.name||'',NUM_INVENTARIO:m.inv,ACTIVO:m.activo,DETALLE:m.det,MOTIVO:m.motivo,RESPONSABLE:m.resp})));
  add('Tiempos meta',S.reqs.map(r=>({FOLIO:r.id,TIPO:RT[r.type].n,AREA:AREAS[RT[r.type].a],META_DIAS:slaOf(r),CREADA:r.created,RESUELTA:r.resD||'',DIAS:reqDays(r),CUMPLE:slaOk(r)?'Sí':'No',ESTADO:r.state})));
  add('Encuestas',S.items.filter(e=>e.survey).map(e=>({ID_ACTIVO:e.ID_ACTIVO,CLINICA:e.CLINICA,COLABORADOR:e.buyer,FECHA:e.survey.d,PROCESO_COMPRA:e.survey.q[0],TIEMPO_ENTREGA:e.survey.q[1],ESTADO_EQUIPO:e.survey.q[2],PROMEDIO:+(sum(e.survey.q)/3).toFixed(2),COMENTARIO:e.survey.c})));
  add('Donación',S.items.filter(e=>e.don).map(e=>({ID_ACTIVO:e.ID_ACTIVO,CLINICA:e.CLINICA,TIPO:tipo(e),DONATARIA:e.don.org,ESTATUS:ST[e.p]?.[0]||'',FECHA_PROGRAMADA:e.don.fecha||'',FECHA_ENTREGA:e.don.d||'',FACTURA_DONATARIA:e.don.factura||'',REVISION_FISCAL:e.don.fiscal||'',VALOR_ESTIMADO:estValue(e),KG:kgOf(e)})));
  add('Configuración',[['Parámetro','Valor'],...Object.entries(S.cfg).flatMap(([k,v])=>typeof v==='object'&&!Array.isArray(v)?Object.entries(v).map(([k2,v2])=>[k+'.'+k2,v2]):[[k,Array.isArray(v)?v.join(' | '):v]])],[40,60]);
  add('Correos',S.mails.map(m=>({FECHA:m.d,PARA:m.to,ASUNTO:m.subj,ID_ACTIVO:m.eq!=null?S.items[m.eq].ID_ACTIVO:'',MENSAJE:m.body})));
  add('Integración',S.log.map(l=>({FECHA:l.d,METODO:l.m,ENDPOINT:l.ep,DESCRIPCION:l.desc,DATOS:l.body?JSON.stringify(l.body):''})));
  try{const ws=XLSX.utils.json_to_sheet(asExportRows(),{header:[...AS_COLS(),'ESTATUS ACTIVO 360','PRECIO AUTORIZADO','FOLIO VENTA']});XLSX.utils.book_append_sheet(wb,ws,'Inventario (estatus)')}catch(_){}
  const name=`CICLO_trazabilidad_${S.today}.xlsx`;XLSX.writeFile(wb,name);toast('Descargando '+name)}catch(err){toast('No se pudo generar el reporte en esta vista')}}

/* ---------- Eventos globales ---------- */
document.addEventListener('click',ev=>{if(ev.target.closest('[data-rep]')){admT(false);exportReport();return}const ml=ev.target.closest('[data-mail]');if(ml){openMail(+ml.dataset.mail);return}const t=ev.target.closest('[data-v],[data-go],[data-eq]');if(!t)return;
  if(t.dataset.v)go(t.dataset.v);else if(t.dataset.go)go(t.dataset.go);else if(t.dataset.eq!=null&&!ev.target.closest('button,input,select'))openEq(+t.dataset.eq)});
const admT=v=>{$('#admm').hidden=!v;$('#admb').setAttribute('aria-expanded',String(v))};$('#admb').onclick=ev=>{ev.stopPropagation();admT($('#admm').hidden)};document.addEventListener('click',ev=>{if(!ev.target.closest('.adm'))admT(false)});
$$('#mods [data-modulo]').forEach(b=>b.onclick=()=>setMod(b.dataset.modulo));
const THK='activo360-tema';const sysDark=()=>window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches;
function curTheme(){return document.documentElement.dataset.theme||(sysDark()?'dark':'light')}
function paintThm(){const d=curTheme()==='dark';$('#thm').innerHTML=d?'<span aria-hidden="true">☀</span><span class="thm-t"> Modo claro</span>':'<span aria-hidden="true">☾</span><span class="thm-t"> Modo oscuro</span>';$('#thm').title=d?'Modo claro':'Modo oscuro'}
try{const t=localStorage.getItem(THK);if(t)document.documentElement.dataset.theme=t}catch(e){}
$('#thm').onclick=()=>{const n=curTheme()==='dark'?'light':'dark';document.documentElement.dataset.theme=n;try{localStorage.setItem(THK,n)}catch(e){}paintThm()};paintThm();
$('#d1').onclick=()=>{admT(false);tick(1,true)};$('#alprev').onclick=()=>{admT(false);const r=avisoPreventivo({real:true,forzar:true});save();render();toast(r.eq?`Alerta preventiva enviada a ${r.ing} ingeniero${r.ing>1?'s':''} (${r.eq} equipo${r.eq>1?'s':''})`:'No hay equipos por cumplir su vida útil sin alerta enviada')};$('#d30').onclick=()=>{admT(false);tick(30)};
$('#reset').onclick=()=>{admT(false);init(true);save();render();toast('Datos restablecidos')};
$('#sim').onclick=()=>{admT(false);if(simulate()){render();toast('Ventas de ejemplo agregadas sobre el inventario')}};
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDrawer()});
/* Logo: el PNG trae contorno blanco (tipo calcomanía). Se vuelve transparente el blanco que toca el fondo; el de dentro del dibujo se queda. */
function cleanLogo(){const img=$('.navlogo');if(!img||img.dataset.ok)return;const run=()=>{try{const w=img.naturalWidth,h=img.naturalHeight;if(!w||!h)return;
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(img,0,0);const d=x.getImageData(0,0,w,h),p=d.data,N=w*h;
  const light=i=>{const r=p[i*4],g=p[i*4+1],b=p[i*4+2],mn=Math.min(r,g,b);return mn>=200&&Math.max(r,g,b)-mn<=40};
  const seen=new Uint8Array(N),q=new Int32Array(N);let qh=0,qt=0;for(let i=0;i<N;i++)if(p[i*4+3]<40){seen[i]=1;q[qt++]=i}
  while(qh<qt){const i=q[qh++],xx=i%w;for(const j of[xx?i-1:-1,xx<w-1?i+1:-1,i-w,i+w]){if(j<0||j>=N||seen[j])continue;if(light(j)){seen[j]=2;p[j*4+3]=0;q[qt++]=j}else seen[j]=3}}
  for(let i=0;i<N;i++)if(seen[i]===3){const mn=Math.min(p[i*4],p[i*4+1],p[i*4+2]);if(mn>150)p[i*4+3]=Math.round(p[i*4+3]*Math.max(0,(255-mn)/105))}
  x.putImageData(d,0,0);img.dataset.ok='1';img.src=c.toDataURL('image/png')}catch(e){}};img.complete&&img.naturalWidth?run():img.addEventListener('load',run,{once:true})}
cleanLogo();
load();if(!S.cuentas)S.cuentas=[];cuentaPrueba();if(window.A360_SIM&&S.feedStamp&&!S.simDone&&!/^Demo/.test(S.src||''))simulate();render();if(curRole()!=='com')welcome();TRZ.live=true;
/* Enlaces que llegan desde los correos (?abrir=…, ?confirmar=…). Con la hoja, se aplican cuando ya cargó el estado compartido. */
/* Respaldo de las pestañas del demo: si la URL pierde ?como= (implementación vieja, cuenta distinta), la pestaña nueva lo toma de aquí. */
document.addEventListener('click',ev=>{const a=ev.target.closest&&ev.target.closest('[data-como]');if(a)try{localStorage.setItem('ciclo-como',JSON.stringify({k:a.dataset.como,t:Date.now()}))}catch(x){}},true);
let QRY=String(window.A360_PARAMS||location.search.slice(1)||'');
try{const c=JSON.parse(localStorage.getItem('ciclo-como')||'null');if(c&&Date.now()-c.t<15000){localStorage.removeItem('ciclo-como');if(!QRY)QRY='como='+c.k}}catch(x){}if(/(^|&)(abrir|confirmar|compras|vista|perfil|como)=/.test(QRY)){if(GAS)SYNC.q=QRY;else setTimeout(()=>runAct(QRY),150)}
if(GAS&&!window.A360_FEED)estadoInit();syncBadge();
if(GAS)google.script.run.withSuccessHandler(r=>{if(!r)return;if(r.rows&&r.rows.length){S.engs=r.rows.map(x=>({id:String(x[0]),nombre:String(x[1]),correo:String(x[2]),clinicas:String(x[3]).split('|').map(s=>s.trim()).filter(Boolean)}));S.engsV=3}
  const m=String(r.email||'').toLowerCase(),g=m&&engList().find(x=>String(x.correo).toLowerCase()===m);if(g){S.role='ing';S.asEng=g.id}save();render()}).getIngenieros();
if(GAS&&window.A360_FEED){syncFeed(false);setInterval(()=>syncFeed(false),Math.max(1,+window.A360_POLL||5)*60000);addEventListener('focus',()=>syncFeed(false))}

