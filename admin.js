// Panel de administración · Yesenia Rewards (solo computadora)
// La seguridad real está en Supabase: el rol y cada operación se validan en el servidor.
let P=null,C=null,tab='resumen',sub=null,draft=null,lastInv=null;
const cache={inv:[],cli:[],red:[],prz:[],act:[]};
const filt={inv:'',st:'todas',cli:'',red:'pendiente'};
const TABS=[['resumen','Resumen'],['facturas','Facturas'],['canjes','Canjes'],['clientas','Clientas'],['premios','Premios'],['ajustes','Reglas'],['actividad','Actividad']];
const PAY={efectivo:'Efectivo',tarjeta:'Tarjeta',transferencia:'Transferencia',otro:'Otro'};

// ---------- utilidades ----------
const money=n=>'$'+(+n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const when=d=>d?new Date(d).toLocaleString('es-EC',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'—';
const day=d=>d?new Date(d).toLocaleDateString('es-EC',{day:'2-digit',month:'short',year:'numeric'}):'—';
const pad=v=>String(v.n).padStart(4,'0');
const st=v=>v.status==='anulada'?['anulada','Anulada']:v.used_by?['usada','Usada']:['pendiente','Pendiente'];
const tag=(k,t)=>`<span class="tag ${k}">${t}</span>`;
const abtn=(a,id,t,cls='')=>`<button class="btn sm ${cls}" data-a="${a}" data-id="${esc(id)}">${t}</button>`;
const stamp=()=>new Date().toISOString().slice(0,10);
const findInv=id=>cache.inv.find(v=>v.id===id)||(lastInv&&lastInv.id===id?lastInv:null);
const mini=(head,rows)=>rows.length?`<table class="mini"><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`:'<p class="soft">Sin registros.</p>';

function csv(name,head,rows){
const q=v=>{let s=typeof v==='string'?v:String(v??'');if(typeof v==='string'&&/^[=+\-@\t\r]/.test(s))s="'"+s;return /[";\n\r]/.test(s)?`"${s.replace(/"/g,'""')}"`:s};
const text='sep=;\r\n'+[head,...rows].map(r=>r.map(q).join(';')).join('\r\n');
const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/csv;charset=utf-8'}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}

// ---------- factura: borrador y cálculo ----------
const rowSub=it=>Math.round((+it.qty||0)*(+it.price||0)*100)/100;
function readDraft(){
if(!draft||!$('invform'))return;
draft.customer=$('cu').value;
draft.items=[...document.querySelectorAll('#invform tbody tr')].map(tr=>({name:tr.querySelector('.in-n').value,qty:tr.querySelector('.in-q').value,price:tr.querySelector('.in-p').value}));
draft.dt=$('dt').value;draft.disc=$('dv').value;draft.pay=$('pm').value;draft.note=$('nt').value}
function calc(){
const s=Math.round(draft.items.reduce((a,it)=>a+rowSub(it),0)*100)/100;
let d=draft.dt==='pct'?s*Math.min(100,Math.max(0,+draft.disc||0))/100:Math.max(0,+draft.disc||0);
d=Math.round(d*100)/100;return{sub:s,disc:d,tot:Math.round((s-d)*100)/100}}
function updTotals(){
readDraft();const c=calc();
draft.items.forEach((it,i)=>{const e=$('sb'+i);if(e)e.textContent=money(rowSub(it))});
$('t-sub').textContent=money(c.sub);$('t-disc').textContent='− '+money(c.disc);$('t-tot').textContent=money(c.tot)}

function formInvoice(){
draft=draft||{customer:'',items:[{name:'',qty:1,price:''}],dt:'usd',disc:'',pay:'efectivo',note:''};
const d=draft;
return `<div class="head"><h1>Nueva factura</h1><div class="tools">${abtn('back','','← Volver a facturas')}</div></div>
<div class="formgrid" id="invform">
<div class="box2"><label>Clienta (opcional)<input id="cu" value="${esc(d.customer)}" maxlength="80" placeholder="Nombre de la clienta"></label>
<h3 style="margin:6px 0 8px">Servicios</h3>
<table class="items"><thead><tr><th>Servicio</th><th style="width:80px">Cant.</th><th style="width:110px">Precio</th><th class="num" style="width:90px">Subtotal</th><th style="width:44px"></th></tr></thead><tbody>
${d.items.map((it,i)=>`<tr><td><input class="in-n" value="${esc(it.name)}" placeholder="Ej. Colocación de extensiones" maxlength="80"></td><td><input class="in-q" type="number" min="1" max="99" step="1" value="${esc(it.qty)}"></td><td><input class="in-p" type="number" min="0" step="0.01" value="${esc(it.price)}" placeholder="0.00"></td><td class="num" id="sb${i}">${money(rowSub(it))}</td><td>${d.items.length>1?`<button class="btn sm" data-a="rmitem" data-id="${i}" aria-label="Quitar servicio">✕</button>`:''}</td></tr>`).join('')}
</tbody></table><br><button class="btn" data-a="additem">+ Agregar servicio</button></div>
<div class="box2"><h3>Resumen</h3>
<div class="sumrow"><span>Subtotal</span><b id="t-sub"></b></div>
<label>Descuento<div class="two"><select id="dt"><option value="usd" ${d.dt==='usd'?'selected':''}>USD ($)</option><option value="pct" ${d.dt==='pct'?'selected':''}>Porcentaje (%)</option></select><input id="dv" type="number" min="0" step="0.01" value="${esc(d.disc)}" placeholder="0"></div></label>
<div class="sumrow"><span>Descuento</span><b id="t-disc"></b></div>
<div class="sumrow total"><span>Total</span><b id="t-tot"></b></div><br>
<label>Método de pago<select id="pm">${Object.entries(PAY).map(([k,t])=>`<option value="${k}" ${d.pay===k?'selected':''}>${t}</option>`).join('')}</select></label>
<label>Nota (opcional)<input id="nt" maxlength="200" value="${esc(d.note)}"></label>
${E}<button class="pill" data-a="invoice" data-id="">Generar factura con QR</button></div></div>`}

// ---------- detalle e impresión ----------
function qrSvg(v){try{const g=qrcode(0,'M');g.addData(`DEVOLIA:${v.id}:${v.amt}`);g.make();return g.createSvgTag(4,0)}catch(e){return ''}}
function itemRows(v){return (v.items||[]).map(i=>`<tr><td>${esc(i.name)}</td><td class="num">${esc(i.qty)}</td><td class="num">${money(i.price)}</td><td class="num">${money(i.qty*i.price)}</td></tr>`).join('')}
function showInv(v){
if(!v)return;lastInv=v;
const live=v.status!=='anulada'&&!v.used_by,s=st(v);
modal(`<h2>Factura N° ${pad(v)}</h2>
<div class="dl"><div><p class="soft">Código ${esc(v.id)} · ${when(v.created_at)}</p><p style="margin:8px 0">${tag(s[0],s[1])}</p>
${v.customer?`<p><b>Clienta:</b> ${esc(v.customer)}</p>`:''}
${v.used_by?`<p class="soft">Escaneada${v.used?' por <b>'+esc(v.used.name)+'</b>':''}${v.used_at?' el '+when(v.used_at):''}${v.pts_awarded!=null?' · '+v.pts_awarded+' puntos':''}</p>`:''}
${v.status==='anulada'?`<p class="soft">Anulada el ${when(v.voided_at)} · ${esc(v.void_reason||'')}</p>`:''}</div>
${live?`<div class="qr">${qrSvg(v)}</div>`:''}</div>
<table class="mini"><thead><tr><th>Servicio</th><th class="num">Cant.</th><th class="num">Precio</th><th class="num">Subtotal</th></tr></thead><tbody>${itemRows(v)}</tbody></table>
<div class="sumrow"><span>Subtotal</span><b>${money(v.subtotal)}</b></div>
${+v.discount?`<div class="sumrow"><span>Descuento</span><b>− ${money(v.discount)}</b></div>`:''}
<div class="sumrow total"><span>Total</span><b>${money(v.amt)}</b></div>
<p class="soft">Pago: ${PAY[v.pay_method]||'—'}${v.note?' · '+esc(v.note):''}</p>
<div class="acts2">${abtn('print',v.id,'Imprimir / guardar PDF')}${v.status!=='anulada'?abtn('void',v.id,'Anular factura','danger'):''}</div>`)}

function printInv(v){
const live=v.status!=='anulada'&&!v.used_by;
const w=window.open('','_blank','width=820,height=960');
if(!w)return say('Permite las ventanas emergentes','Tu navegador bloqueó la ventana de impresión. Permítela e inténtalo de nuevo.');
w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Factura ${pad(v)}</title><style>
body{font:15px/1.45 Georgia,serif;color:#2d110a;margin:0;padding:40px;position:relative}
h1{font-weight:400;font-size:30px;margin:0}.top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #501f11;padding-bottom:16px;margin-bottom:20px}
.top small{display:block;letter-spacing:.14em;color:#8c5a3c;font:600 11px Arial,sans-serif;margin-top:4px}.meta{text-align:right;font:14px Arial,sans-serif}
table{width:100%;border-collapse:collapse;font:14px Arial,sans-serif;margin:14px 0}th{text-align:left;border-bottom:1px solid #2d110a;padding:8px 6px}td{padding:8px 6px;border-bottom:1px solid #e6d8ca}.n{text-align:right}
.tot{margin-left:auto;width:260px;font:14px Arial,sans-serif}.tot div{display:flex;justify-content:space-between;padding:4px 0}.tot .t{border-top:2px solid #501f11;margin-top:6px;padding-top:8px;font-size:18px;font-weight:700}
.qr{text-align:center;margin-top:30px;font:13px Arial,sans-serif;color:#8c5a3c}.qr svg{width:170px;height:auto}
.void{position:absolute;top:300px;left:0;right:0;text-align:center;font:700 90px Arial,sans-serif;color:#b3261e22;transform:rotate(-18deg)}
.foot{margin-top:36px;text-align:center;font:12px Arial,sans-serif;color:#8c5a3c}
</style></head><body>
<div class="top"><div><h1>Yesenia Vargas</h1><small>EXTENSIONES · YESENIA REWARDS</small></div><div class="meta"><b>Factura N° ${pad(v)}</b><br>${when(v.created_at)}<br>Código ${esc(v.id)}</div></div>
${v.customer?`<p><b>Clienta:</b> ${esc(v.customer)}</p>`:''}
<table><thead><tr><th>Servicio</th><th class="n">Cant.</th><th class="n">Precio</th><th class="n">Subtotal</th></tr></thead><tbody>${(v.items||[]).map(i=>`<tr><td>${esc(i.name)}</td><td class="n">${esc(i.qty)}</td><td class="n">${money(i.price)}</td><td class="n">${money(i.qty*i.price)}</td></tr>`).join('')}</tbody></table>
<div class="tot"><div><span>Subtotal</span><span>${money(v.subtotal)}</span></div>${+v.discount?`<div><span>Descuento</span><span>− ${money(v.discount)}</span></div>`:''}<div class="t"><span>Total</span><span>${money(v.amt)}</span></div><div><span>Pago</span><span>${PAY[v.pay_method]||''}</span></div></div>
${v.note?`<p style="font:13px Arial,sans-serif">Nota: ${esc(v.note)}</p>`:''}
${live?`<div class="qr">${qrSvg(v)}<br>Escanea este código en Yesenia Rewards para sumar tus puntos.</div>`:''}
${v.status==='anulada'?'<div class="void">ANULADA</div>':''}
<div class="foot">Gracias por tu visita</div></body></html>`);
w.document.close();setTimeout(()=>w.print(),350)}

// ---------- tablas filtrables ----------
const invRows=()=>{const q=filt.inv.trim().toLowerCase();return cache.inv.filter(v=>(filt.st==='todas'||st(v)[0]===filt.st)&&(!q||[v.id,pad(v),v.customer,v.svc].join(' ').toLowerCase().includes(q)))};
function invTable(){const r=invRows();return r.length?`<table><thead><tr><th>N°</th><th>Fecha</th><th>Clienta</th><th>Servicios</th><th class="num">Total</th><th>Pago</th><th>Estado</th><th></th></tr></thead><tbody>${r.map(v=>`<tr><td><b>${pad(v)}</b><div class="soft">${esc(v.id)}</div></td><td>${when(v.created_at)}</td><td>${esc(v.customer||'—')}</td><td class="clip">${esc(v.svc)}</td><td class="num"><b>${money(v.amt)}</b></td><td>${PAY[v.pay_method]||''}</td><td>${tag(...st(v))}${v.used?`<div class="soft">${esc(v.used.name)}</div>`:''}</td><td><div class="acts">${abtn('showinv',v.id,'Ver')}${v.status!=='anulada'?abtn('void',v.id,'Anular','danger'):''}</div></td></tr>`).join('')}</tbody></table>`:'<p class="empty">No hay facturas con ese filtro.</p>'}

const redRows=()=>cache.red.filter(x=>filt.red==='todos'||x.state==='pendiente');
function redTable(){const r=redRows();return r.length?`<table><thead><tr><th>Código</th><th>Fecha</th><th>Clienta</th><th>Premio</th><th>Costo</th><th>Estado</th><th></th></tr></thead><tbody>${r.map(x=>`<tr><td><b>${esc(x.id)}</b></td><td>${when(x.created_at)}</td><td>${esc(x.profiles?.name||'')}<div class="soft">${esc(x.profiles?.email||'')}</div></td><td>${esc(x.name)}</td><td>${x.cost?x.cost+' pts':x.stamps+' sellos'}</td><td>${tag(x.state,x.state[0].toUpperCase()+x.state.slice(1))}</td><td><div class="acts">${x.state==='pendiente'?abtn('ok',x.id,'Validar')+abtn('no',x.id,'Anular','danger'):''}</div></td></tr>`).join('')}</tbody></table>`:'<p class="empty">No hay canjes por validar.</p>'}

const cliRows=()=>{const q=filt.cli.trim().toLowerCase();return cache.cli.filter(u=>!q||(u.name+' '+(u.email||'')).toLowerCase().includes(q))};
function cliTable(){const r=cliRows();return r.length?`<table><thead><tr><th>Nombre</th><th>Correo</th><th>Nivel</th><th class="num">Puntos</th><th class="num">Acumulados</th><th class="num">Sellos</th><th>Alta</th><th></th></tr></thead><tbody>${r.map(u=>`<tr><td><b>${esc(u.name||'Sin nombre')}</b></td><td>${esc(u.email||'')}</td><td>${level(u,C)[0]}</td><td class="num">${u.pts}</td><td class="num">${u.total}</td><td class="num">${u.stamps}</td><td>${day(u.created_at)}</td><td><div class="acts">${abtn('ficha',u.id,'Ficha')}${abtn('adjust',u.id,'Ajustar')}</div></td></tr>`).join('')}</tbody></table>`:'<p class="empty">No hay clientas con ese filtro.</p>'}

// ---------- reglas: formulario, vista previa y guardado ----------
let exAmt='120';
const rf=(id,l,v,type,unit,help,extra='')=>`<label>${l}<span class="inp"><input id="${id}" type="${type}" value="${esc(v)}" ${extra}>${unit?`<span class="unit">${unit}</span>`:''}</span>${help?`<span class="help">${help}</span>`:''}</label>`;
function readRules(){
const n=k=>Math.max(1,Math.round(+$(k).value)||C[k]);
return{rate:n('rate'),goal:Math.min(n('goal'),12),gold:n('gold'),diamond:n('diamond'),stamp_prize:$('stamp_prize').value.trim()||C.stamp_prize}}
function updRules(){
if(!$('rules'))return;
const r=readRules(),amt=Math.max(0,+$('ex').value||0),base=Math.round(amt*r.rate),fmt=n=>n.toLocaleString('en-US'),mult=t=>level({total:t},r)[1];
exAmt=$('ex').value;
const reach=t=>{if(base<=0)return '';let tot=0,n=0;while(tot<t&&n<999){tot+=Math.round(base*mult(tot));n++}return n>=999?'Más de 999 facturas':`≈ ${n} factura${n>1?'s':''} de ${money(amt).replace('.00','')}`};
$('pv').innerHTML=`<p class="pt">Esta factura suma (aprox.)</p>${[['silk','Silk',0],['gold','Gold',r.gold],['diamond','Diamond',r.diamond]].map(([c,nm,t])=>`<div class="prow"><span><i class="dot ${c}"></i>Melena ${nm}</span><b>${fmt(Math.round(base*mult(t)))} pts</b></div>`).join('')}<p class="pt" style="margin-top:18px">Sellos</p><p>Con ${r.goal} sellos la clienta gana: <b>${esc(r.stamp_prize)}</b></p>`;
$('rg').textContent=reach(r.gold);$('rd').textContent=reach(r.diamond);
$('sr').innerHTML=Array.from({length:r.goal},(_,i)=>i===r.goal-1?`<span class="prize" title="Premio">${ico('premios',18)}</span>`:`<span>${i+1}</span>`).join('');
const dirty=['rate','goal','gold','diamond','stamp_prize'].some(k=>k==='stamp_prize'?r[k]!==C[k]:r[k]!==+C[k]),bad=r.diamond<=r.gold;
$('lvwarn').textContent=bad?'Diamond debe pedir más puntos que Gold.':'';
$('sbar').classList.toggle('dirty',dirty);
$('dirty').textContent=dirty?'Tienes cambios sin guardar':'Todo guardado';
$('savebtn').disabled=!dirty||bad}
function toast(t){const e=document.createElement('div');e.className='toast';e.setAttribute('role','status');e.textContent=t;document.body.append(e);setTimeout(()=>e.remove(),2600)}

// ---------- vistas ----------
const views={
async resumen(){
const [s,inv,reds]=await Promise.all([rpc('admin_stats'),
ok(sb.from('invoices').select('*,used:profiles!invoices_used_by_fkey(name)').order('created_at',{ascending:false}).limit(6)),
ok(sb.from('redemptions').select('*,profiles(name)').eq('state','pendiente').order('created_at').limit(6))]);
cache.inv=inv;
const mx=Math.max(1,...s.months.map(m=>+m.sales));
const bars=s.months.map(m=>{const [y,mo]=m.m.split('-'),l=new Date(+y,+mo-1,1).toLocaleDateString('es-EC',{month:'short'});return `<div><b>${+m.sales?money(m.sales).replace('.00',''):''}</b><i style="height:${Math.max(1.5,+m.sales/mx*72)}%"></i><em>${l}</em></div>`}).join('');
return `<div class="head"><h1>Resumen</h1><div class="tools"><button class="btn primary" data-a="newinv">+ Nueva factura</button></div></div>
<div class="kpis">
<div class="kpi"><span>Ventas del mes</span><b>${money(s.sales_month)}</b><small>${s.invoices_month} facturas</small></div>
<div class="kpi"><span>Puntos entregados este mes</span><b>${(+s.points_month).toLocaleString('en-US')}</b><small>por facturas escaneadas</small></div>
<div class="kpi"><span>Facturas sin escanear</span><b>${s.pending_invoices}</b><small>esperando a la clienta</small></div>
<div class="kpi"><span>Canjes por validar</span><b>${s.pending_redemptions}</b><small>premios por entregar</small></div>
<div class="kpi"><span>Clientas</span><b>${s.clients}</b><small>+${s.new_clients_month} este mes</small></div></div>
<div class="box2"><h3>Ventas de los últimos 6 meses</h3><div class="bars">${bars}</div></div>
<div class="cols"><div class="box2"><h3>Últimas facturas</h3>${mini(['N°','Clienta','Total','Estado',''],inv.map(v=>['<b>'+pad(v)+'</b>',esc(v.customer||'—'),money(v.amt),tag(...st(v)),abtn('showinv',v.id,'Ver')]))}</div>
<div class="box2"><h3>Canjes por validar</h3>${mini(['Código','Clienta','Premio',''],reds.map(x=>['<b>'+esc(x.id)+'</b>',esc(x.profiles?.name||''),esc(x.name),`<div class="acts">${abtn('ok',x.id,'Validar')}${abtn('no',x.id,'Anular','danger')}</div>`]))}</div></div>`},

async facturas(){
if(sub==='nueva')return formInvoice();
cache.inv=await ok(sb.from('invoices').select('*,used:profiles!invoices_used_by_fkey(name)').order('created_at',{ascending:false}).limit(300));
return `<div class="head"><h1>Facturas</h1><div class="tools"><input data-f="inv" placeholder="Buscar por N°, código, clienta o servicio" value="${esc(filt.inv)}" style="width:310px"><select data-f="st">${[['todas','Todas'],['pendiente','Pendientes'],['usada','Usadas'],['anulada','Anuladas']].map(([k,t])=>`<option value="${k}" ${filt.st===k?'selected':''}>${t}</option>`).join('')}</select><button class="btn" data-a="csvinv">Exportar a Excel</button><button class="btn primary" data-a="newinv">+ Nueva factura</button></div></div><div class="panel" id="tbl">${invTable()}</div>`},

async canjes(){
cache.red=await ok(sb.from('redemptions').select('*,profiles(name,email)').order('created_at',{ascending:false}).limit(300));
return `<div class="head"><h1>Canjes</h1><div class="tools"><select data-f="red"><option value="pendiente" ${filt.red==='pendiente'?'selected':''}>Por validar</option><option value="todos" ${filt.red==='todos'?'selected':''}>Todos</option></select></div></div><div class="panel" id="tbl">${redTable()}</div>`},

async clientas(){
cache.cli=await ok(sb.from('profiles').select('*').eq('role','client').order('created_at',{ascending:false}).limit(1000));
return `<div class="head"><h1>Clientas</h1><div class="tools"><input data-f="cli" placeholder="Buscar por nombre o correo" value="${esc(filt.cli)}" style="width:280px"><button class="btn" data-a="csvcli">Exportar a Excel</button></div></div><div class="panel" id="tbl">${cliTable()}</div>`},

async premios(){
cache.prz=await ok(sb.from('prizes').select('*').order('cost'));
return `<div class="head"><h1>Premios</h1><div class="tools"><button class="btn primary" data-a="edit" data-id="">+ Agregar premio</button></div></div><div class="panel">${cache.prz.length?`<table><thead><tr><th>Premio</th><th class="num">Puntos</th><th>Visible para clientas</th><th></th></tr></thead><tbody>${cache.prz.map(p=>`<tr><td><b>${esc(p.name)}</b></td><td class="num">${p.cost}</td><td>${p.active?'Sí':'No (oculto)'}</td><td><div class="acts">${abtn('edit',p.id,'Editar')}${abtn('del',p.id,'Borrar','danger')}</div></td></tr>`).join('')}</tbody></table>`:'<p class="empty">Todavía no hay premios.</p>'}</div>`},

async ajustes(){
const c=C,m=t=>level({total:t},c)[1];
return `<div class="head"><h1>Reglas</h1></div>
<div id="rules"><div class="rules"><div class="col">
<div class="box2"><h3>Puntos</h3><p class="sub">Lo que gana la clienta por cada factura que escanea.</p>
${rf('rate','Puntos por cada USD',c.rate,'number','pts / USD','Se multiplica por el total de la factura. Gold y Diamond ganan un extra.','min="1" step="1"')}</div>
<div class="box2"><h3>Sellos</h3><p class="sub">Cada factura escaneada da un sello. Al completarlos, la clienta canjea un premio.</p>
${rf('goal','Sellos para el premio',c.goal,'number','sellos','Máximo 12.','min="1" max="12" step="1"')}
${rf('stamp_prize','Premio de sellos',c.stamp_prize,'text','','Lo que recibe al completar todos los sellos.','maxlength="80"')}
<div class="stampsrow" id="sr" role="img" aria-label="Meta de sellos"></div></div>
<div class="box2"><h3>Niveles</h3><p class="sub">La clienta sube de nivel con los puntos que acumula en total. Cada nivel multiplica los puntos que gana.</p>
<div class="steps">
<div class="step silk"><div class="sh"><span>Melena Silk</span><b class="mult">x${m(0)}</b></div><p class="from">Nivel de inicio</p><p class="help">Toda clienta nueva empieza aquí.</p></div>
<div class="step gold"><div class="sh"><span>Melena Gold</span><b class="mult">x${m(c.gold)}</b></div>${rf('gold','Puntos acumulados para Gold',c.gold,'number','pts','','min="1" step="1"')}<p class="help" id="rg"></p></div>
<div class="step diamond"><div class="sh"><span>Melena Diamond</span><b class="mult">x${m(c.diamond)}</b></div>${rf('diamond','Puntos acumulados para Diamond',c.diamond,'number','pts','','min="1" step="1"')}<p class="help" id="rd"></p></div>
</div><p class="err" id="lvwarn" role="alert"></p></div></div>
<div class="prev box2"><h3>Vista previa</h3><p class="sub">Se actualiza mientras escribes.</p>
<label>Factura de ejemplo<span class="inp"><input id="ex" type="number" min="0" step="1" value="${esc(exAmt)}"><span class="unit">USD</span></span></label>
<div id="pv"></div></div></div>
<div class="savebar" id="sbar"><div><b id="dirty">Todo guardado</b>${E}</div><button class="btn primary" id="savebtn" data-a="cfg" disabled>Guardar reglas</button></div></div>`},

async actividad(){
cache.act=await ok(sb.from('activity_log').select('*').order('created_at',{ascending:false}).limit(300));
return `<div class="head"><h1>Actividad</h1><div class="tools"><button class="btn" data-a="csvact">Exportar a Excel</button></div></div><div class="panel">${cache.act.length?`<table><thead><tr><th>Fecha</th><th>Quién</th><th>Acción</th><th>Detalle</th></tr></thead><tbody>${cache.act.map(x=>`<tr><td>${when(x.created_at)}</td><td>${esc(x.actor_name||'—')}</td><td><b>${esc(x.action)}</b></td><td>${esc(x.detail)}</td></tr>`).join('')}</tbody></table>`:'<p class="empty">Aún no hay actividad registrada.</p>'}</div>`}
};

// ---------- pantallas ----------
function shell(body){
return `<div class="shell"><aside><div class="brand">Yesenia Vargas<small>REWARDS · ADMINISTRACIÓN</small></div><nav aria-label="Secciones">${TABS.map(([k,t])=>`<button data-tab="${k}" ${k===tab?'aria-current="page"':''}>${ico(k)}${t}</button>`).join('')}</nav><div class="who">${esc(P.name||'Administración')}<br>${esc(P.email||'')}<button data-a="logout">Cerrar sesión</button></div></aside><section id="content">${body}</section></div>`}
function paintLogin(){$('app').innerHTML=`<main class="login"><div class="card"><h1>Yesenia Rewards</h1><p class="soft">Panel de administración</p><br>${field('mail','Correo','','email')}${field('pw','Contraseña','','password')}${E}${btn('auth','','Entrar')}</div></main>`}
function paintDenied(){$('app').innerHTML=`<main class="login"><div class="card"><h1>Sin acceso</h1><p class="soft">Esta cuenta no tiene permisos de administración.</p><br>${btn('logout','','Cerrar sesión')}</div></main>`}
async function render(){
if(!P)return paintLogin();
if(P.role!=='admin')return paintDenied();
let body;
try{body=await views[tab]()}catch(e){body=`<p class="err">Error: ${esc(e.message||e)}</p>`}
$('app').innerHTML=shell(body);
if(tab==='facturas'&&sub==='nueva')updTotals();if(tab==='ajustes')updRules()}
async function load(){
const {data:{session}}=await sb.auth.getSession();
if(!session){P=null;return render()}
try{P=await ok(sb.from('profiles').select('*').eq('id',session.user.id).single());if(P.role==='admin')C=await ok(sb.from('settings').select('*').single())}
catch(e){P=null;await render();return say('No se pudo cargar tu cuenta',esc(e.message))}
render()}

// ---------- acciones ----------
document.addEventListener('click',async e=>{
const t=e.target.closest('button');if(!t)return;
const {a,id,tab:go}=t.dataset;
try{
if(go){tab=go;sub=null;draft=null;await render();scrollTo(0,0);return}
if(a==='close')$('dlg').close();
if(a==='auth'){const m=val('mail').toLowerCase(),pw=$('pw').value;
if(!/^\S+@\S+\.\S+$/.test(m))return err('Escribe un correo completo.');
if(!pw)return err('Escribe tu contraseña.');
const r=await sb.auth.signInWithPassword({email:m,password:pw});
if(r.error)return err(r.error.message==='Invalid login credentials'?'Correo o contraseña incorrectos.':r.error.message);
tab='resumen';await load()}
if(a==='logout'){await sb.auth.signOut();P=null;draft=null;sub=null;if($('dlg').open)$('dlg').close();render()}
// facturas
if(a==='newinv'){tab='facturas';sub='nueva';draft=null;await render();scrollTo(0,0)}
if(a==='back'){sub=null;draft=null;await render()}
if(a==='additem'){readDraft();draft.items.push({name:'',qty:1,price:''});await render()}
if(a==='rmitem'){readDraft();draft.items.splice(+id,1);await render()}
if(a==='invoice'){readDraft();const c=calc();
const items=draft.items.map(it=>({name:it.name.trim(),qty:Math.round(+it.qty||0),price:+it.price||0}));
if(items.some(i=>!i.name))return err('Cada servicio necesita un nombre.');
if(items.some(i=>i.qty<1))return err('La cantidad debe ser al menos 1.');
if(c.disc>c.sub)return err('El descuento no puede ser mayor que el subtotal.');
if(!(c.tot>0))return err('El total debe ser mayor que cero.');
t.disabled=true;
const v=await rpc('admin_create_invoice',{p_customer:draft.customer.trim(),p_items:items,p_discount:c.disc,p_pay:draft.pay,p_note:draft.note.trim()});
draft=null;sub=null;await render();showInv(v)}
if(a==='showinv')showInv(findInv(id));
if(a==='print'){const v=findInv(id);if(v)printInv(v)}
if(a==='void'){const v=findInv(id);if(!v)return;const used=!!v.used_by;
modal(`<h2>Anular factura N° ${pad(v)}</h2><p>${used?`Esta factura ya fue escaneada${v.used?' por <b>'+esc(v.used.name)+'</b>':''}. Al anularla se le quitarán los puntos que sumó (hasta lo que tenga disponible) y 1 sello.`:'Esta factura todavía no fue escaneada. Su QR dejará de funcionar.'}</p><br><label>Motivo<input id="vr" maxlength="200" placeholder="Ej. Error en el precio"></label>${E}${btn('voidyes',id,'Anular factura')}`,'Cancelar')}
if(a==='voidyes'){const why=val('vr');if(!why)return err('Escribe el motivo de la anulación.');
const r=await rpc('admin_void_invoice',{p_id:id,p_reason:why});$('dlg').close();await render();
say('Factura anulada',r.was_used?`Se quitaron ${r.removed_points} puntos a la clienta.`:'El QR ya no sirve.')}
// canjes
if(a==='ok'||a==='no'){await rpc('admin_resolve_redemption',{p_id:id,p_ok:a==='ok'});await render()}
// clientas
if(a==='ficha'){const u=cache.cli.find(x=>x.id===id);if(!u)return;
const [inv,red,log]=await Promise.all([
ok(sb.from('invoices').select('id,n,svc,amt,status,used_at').eq('used_by',id).order('used_at',{ascending:false}).limit(15)),
ok(sb.from('redemptions').select('*').eq('user_id',id).order('created_at',{ascending:false}).limit(15)),
ok(sb.from('point_log').select('*').eq('user_id',id).order('created_at',{ascending:false}).limit(15))]);
modal(`<h2>${esc(u.name||'Sin nombre')}</h2><p class="soft">${esc(u.email||'')} · clienta desde ${day(u.created_at)}</p>
<div class="chips"><div><span>Nivel</span><b>${level(u,C)[0]}</b></div><div><span>Puntos disponibles</span><b>${u.pts}</b></div><div><span>Acumulados</span><b>${u.total}</b></div><div><span>Sellos</span><b>${u.stamps}/${C.goal}</b></div></div>
<h3>Facturas escaneadas</h3>${mini(['N°','Servicio','Total','Fecha','Estado'],inv.map(v=>['<b>'+pad(v)+'</b>',esc(v.svc),money(v.amt),day(v.used_at),tag(...st({status:v.status,used_by:1}))]))}
<h3>Canjes</h3>${mini(['Código','Premio','Costo','Estado'],red.map(x=>['<b>'+esc(x.id)+'</b>',esc(x.name),x.cost?x.cost+' pts':x.stamps+' sellos',tag(x.state,x.state[0].toUpperCase()+x.state.slice(1))]))}
<h3>Movimientos de puntos</h3>${mini(['Fecha','Detalle','Puntos'],log.map(l=>[day(l.created_at),esc(l.label),(l.delta>0?'+':'')+l.delta]))}
<div class="acts2">${abtn('adjust',u.id,'Ajustar puntos')}</div>`)}
if(a==='adjust'){const u=cache.cli.find(x=>x.id===id);if(!u)return;
modal(`<h2>Ajustar puntos</h2><p class="soft">${esc(u.name)} · ${u.pts} puntos disponibles</p><br>${field('adj','Puntos a sumar (negativo para restar)','100','number')}${field('why','Motivo','')}${E}${btn('saveadj',id,'Aplicar ajuste')}`,'Cancelar')}
if(a==='saveadj'){const d=Math.round(+val('adj'))||0,why=val('why');
if(!d)return err('Escribe un número distinto de cero.');if(!why)return err('Escribe el motivo del ajuste.');
await rpc('admin_adjust_points',{p_user:id,p_delta:d,p_reason:why});$('dlg').close();await render()}
// premios
if(a==='edit'){const p=cache.prz.find(x=>x.id==id)||{name:'',cost:500,active:true};
modal(`<h2>Premio</h2>${field('pn','Nombre',p.name)}${field('pc','Puntos',p.cost,'number')}<label>Visible para las clientas<select id="pa"><option value="1" ${p.active?'selected':''}>Sí</option><option value="0" ${p.active?'':'selected'}>No, ocultar</option></select></label>${E}${btn('saveprize',id,'Guardar premio')}`,'Cancelar')}
if(a==='saveprize'){const name=val('pn'),cost=Math.round(+val('pc')),active=val('pa')==='1';
if(!name)return err('Escribe el nombre del premio.');if(!(cost>0))return err('Los puntos deben ser mayores que cero.');
await ok(id?sb.from('prizes').update({name,cost,active}).eq('id',id):sb.from('prizes').insert({name,cost,active}));$('dlg').close();await render()}
if(a==='del')modal(`<h2>¿Borrar este premio?</h2><p class="soft">Las clientas dejarán de verlo. Los canjes ya hechos no se afectan.</p>${btn('delyes',id,'Borrar premio')}`,'Cancelar');
if(a==='delyes'){await ok(sb.from('prizes').delete().eq('id',id));$('dlg').close();await render()}
// reglas
if(a==='cfg'){const r=readRules();
if(r.diamond<=r.gold)return err('Diamond debe pedir más puntos que Gold.');
t.disabled=true;
C=await ok(sb.from('settings').update(r).eq('id',1).select().single());await render();toast('Reglas guardadas')}
// exportar
if(a==='csvinv')csv(`facturas-${stamp()}.csv`,['N°','Código','Fecha','Clienta','Servicios','Subtotal','Descuento','Total','Pago','Estado','Escaneada por','Puntos'],invRows().map(v=>[v.n,v.id,when(v.created_at),v.customer,v.svc,v.subtotal,v.discount,v.amt,PAY[v.pay_method]||'',st(v)[1],v.used?.name||'',v.pts_awarded??'']));
if(a==='csvcli')csv(`clientas-${stamp()}.csv`,['Nombre','Correo','Nivel','Puntos','Acumulados','Sellos','Alta'],cliRows().map(u=>[u.name,u.email||'',level(u,C)[0],u.pts,u.total,u.stamps,day(u.created_at)]));
if(a==='csvact')csv(`actividad-${stamp()}.csv`,['Fecha','Quién','Acción','Detalle'],cache.act.map(x=>[when(x.created_at),x.actor_name,x.action,x.detail]));
}catch(x){t.disabled=false;say('No se pudo completar',esc(x.message||x))}
});
// filtros y totales en vivo (sin perder el cursor)
document.addEventListener('input',e=>{
const f=e.target.dataset&&e.target.dataset.f;
if(f){filt[f]=e.target.value;const fn={inv:invTable,st:invTable,cli:cliTable,red:redTable}[f];if(fn&&$('tbl'))$('tbl').innerHTML=fn();return}
if(e.target.closest&&e.target.closest('#rules')){err('');updRules();return}
if(e.target.closest&&e.target.closest('#invform')&&draft)updTotals()});
load();
