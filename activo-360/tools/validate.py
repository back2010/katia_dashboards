"""Prueba rápida sin servidor: abre dist/CICLO.html y la versión Apps Script ensamblada,
recorre todas las vistas y falla si hay errores de JavaScript.
Uso: python3 tools/build.py && python3 tools/validate.py
"""
import os, re, sys
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
G = R + 'dist/appscript/'
# simula HtmlService: <?!= include('X') ?> y variables de plantilla
idx = open(G + 'Index.html', encoding='utf-8').read()
idx = re.sub(r"<\?!= include\('(\w+)'\); \?>", lambda m: open(G + m.group(1) + '.html', encoding='utf-8').read(), idx)
idx = idx.replace('<?!= JSON.stringify(feedOn) ?>', 'false').replace('<?!= JSON.stringify(pollMin) ?>', '5').replace('<?!= JSON.stringify(userName) ?>', '"Prueba"').replace('<?!= JSON.stringify(simOn) ?>', 'false').replace('<?!= JSON.stringify(params) ?>', '""').replace('<?!= JSON.stringify(appUrl) ?>', '""')
assert '<?' not in idx.split('<script>')[0]
sim = R + 'dist/_appscript_sim.html'; open(sim, 'w', encoding='utf-8').write(idx)
VIEWS = ['pend', 'inventario', 'salidas', 'panel', 'reglas', 'viaje', 'alertas', 'clinicas', 'ingeniero', 'seguimiento', 'facturacion',
         'destruccion', 'donacion', 'fiscal', 'config', 'ingenieros', 'correosCfg', 'cuentas', 'plan', 'bazar', 'compras', 'cuenta', 'correos', 'misequipos']
ROLES = ['af', 'ingr', 'fac', 'fis', 'dir', 'com']
JS = """async ([V,R])=>{document.querySelector('.hola')?.remove();const w=ms=>new Promise(r=>setTimeout(r,ms));
  setRole('admin');for(const v of V)go(v);
  const pend={};for(const r of R){setRole(r);for(const n of NAVS[r])go(n[0]);pend[r]=['dir','com'].includes(r)?'-':tasks().n}
  setRole('ing',engList()[0].id);for(const n of NAVS.ing)go(n[0]);pend.ing=tasks().n;setRole('admin');
  // formularios: abre cada tipo de pendiente y recorre un diagnóstico completo
  const tipos={};for(const q of S.reqs.filter(q=>q.state==='Pendiente'))if(!tipos[q.type]&&['PRECIO','DECISION','VB','DEPOSITO','DONFACT'].includes(q.type)){tipos[q.type]=1;openReq(q.id);closeDrawer()}
  const e=S.items.find(x=>x.p==='CONFIRMADO');S.engClinic=e.CLINICA;S.dxId=e._i;S.dxDraft=null;go('ingeniero');const d=S.dxDraft;d.step=2;render();d.step=3;d.foto=FOTO_EJ;render();sendDx(e,d);
  const rq=S.reqs.find(q=>q.eq===e._i&&q.state==='Pendiente');openReq(rq.id);document.querySelector('#f-ok').click();
  const r2=S.items.find(x=>x.p==='REUSO');fReuso(r2);closeDrawer();const en=S.items.find(x=>x.p==='ENTREGA');if(en){openDelivery(en._i);closeDrawer()}
  const dd=S.items.find(x=>x.p==='DESTRUCCION');if(dd){fRecoleccion(dd);closeDrawer()}const dc=S.items.find(x=>x.p==='RECOLECCION');if(dc){fCert(dc);closeDrawer()}
  const dn=S.items.find(x=>x.p==='DONACION');if(dn){fDonEnt(dn);closeDrawer()}
  for(const st of ['PUBLICADO','PAGO','ENTREGADO','REUSADO','DONADO','DESTRUIDO','DEST_VB','CONFIRMADO']){const x=S.items.find(y=>y.p===st);if(x){openEq(x._i);closeDrawer()}}
  // compra completa: cuenta, confirmación por correo, apartado, comprobante, Ingresos, factura, cita
  setRole('com');setSes(null);S.ctaModo='crear';go('bazar');const city=ciudades().find(c=>S.items.some(x=>x.p==='PUBLICADO'&&x.MUNICIPIO===c));
  S.ctaDraft={nombre:'Persona de Prueba',email:'prueba@demo.ciclo',ciudad:city,clinica:clinicasDe(city)[0]};render();
  document.querySelector('#cp').value='secreta123';document.querySelector('#ctaf').requestSubmit();await w(300);
  const u=curUser();runAct(S.mails.find(m=>m.to===u.email).btns[0].a);go('bazar');
  const x=S.items.find(y=>y.p==='PUBLICADO'&&y.MUNICIPIO===u.ciudad&&canBuy(y,u).ok);const f={cuenta:!!u,confirmada:u.conf,compra:'sin equipo'};
  if(x){openProd(x._i);document.querySelector('#bzac').click();document.querySelector('#bzok').click();await w(100);f.apartado=x.p;go('bazar');f.ocultoDelBazar=!document.querySelector('[data-bz="'+x._i+'"]');
    go('compras');document.querySelector('[data-upej="'+x._i+'"]').click();const q=S.reqs.find(r=>r.eq===x._i&&r.state==='Pendiente');runAct('abrir='+q.id);
    fDeposito(q,x,{res:'ok',cuenta:CUENTAS[0],motd:''});document.querySelector('#f-ok').click();attachCFDI(S.reqs.find(r=>r.eq===x._i&&r.type==='FACTURA'&&r.state==='Pendiente').id,'CFDI.pdf');
    schedule(x,addBiz(S.today,1),'10:00');openDelivery(x._i,{acc:[],foto:FOTO_EJ,c1:true,c2:true});document.querySelector('#okDel').click();f.compra=x.p;f.correosComprador=S.mails.filter(m=>m.to===u.email).length}
  const rp=S.reqs.find(q=>q.type==='PRECIO'&&q.state==='Pendiente');if(rp){runAct('abrir='+rp.id+'&ok=1');document.querySelector('.cfm [data-y]').click();f.precioDesdeCorreo=S.items[rp.eq].p}
  tick(2);setRole('admin');go('correos');f.correos=S.mails.length;document.querySelector('[data-mail]').click();f.correoAbreConClic=!!document.querySelector('.mail');closeDrawer();
  return {equipos:S.items.length,cuentas:S.cuentas.length,formularios:Object.keys(tipos).join(','),trasDiagnostico:e.p,flujo:f,pendientes:pend,partes:window.A360_OK||'-'}}"""
bad = 0
with sync_playwright() as p:
    b = p.chromium.launch()
    for f in [R + 'dist/CICLO.html', sim]:
        ctx = b.new_context(viewport={'width': 1440, 'height': 900}); pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('file://' + f); pg.wait_for_timeout(1200)
        info = pg.evaluate(JS, [VIEWS, ROLES])
        if f.endswith('CICLO.html'):
            # dos pestañas del mismo navegador: lo que se aparta en una desaparece del Bazar de la otra
            p2 = ctx.new_page(); p2.on('pageerror', lambda e: errs.append(str(e))); p2.goto('file://' + f); p2.wait_for_timeout(800)
            iid = pg.evaluate("()=>{const x=S.items.find(y=>y.p==='PUBLICADO');const u=S.cuentas.find(c=>c.conf);startSale(x,u,curPrice(x).v);save();return x.ID_ACTIVO}")
            p2.wait_for_timeout(500)
            info['pestanas'] = p2.evaluate("id=>S.items.find(y=>y.ID_ACTIVO===id).p", iid)
        print(os.path.basename(f), info, 'ERRORES:' if errs else 'sin errores', errs[:3])
        bad += len(errs)
        ctx.close()
    b.close()
os.remove(sim)
sys.exit(1 if bad else 0)
