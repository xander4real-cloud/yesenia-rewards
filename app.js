let P=null,C=null,tab='inicio',mode='login',prizes=[],log=[],reds=[],inv=[],prz=[];
const isAdmin=()=>P&&P.role==='admin';
const client={
inicio(u){const c=C,next=u.total<c.gold?c.gold:u.total<c.diamond?c.diamond:0,[n,x]=level(u,c);
return `<h1>Hola, ${esc(u.name)}</h1><section class="wallet"><div class="row"><span>${n} · puntos x${x}</span><i class="mark"></i></div><p class="big">${u.pts}</p><p>puntos disponibles</p><div class="bar"><i style="width:${next?u.total/next*100:100}%"></i></div><p>${next?`${next-u.total} puntos para subir de nivel`:'Estás en el nivel más alto'}</p></section>${btn('scan','',ico('scan')+'Escanear QR de mi factura').replace('pill','pill wide')}<h3>Actividad</h3>${log.map(l=>item(esc(l.label),(l.delta>0?'+':'')+l.delta+' puntos')).join('')||none('Escanea tu primera factura para sumar puntos.')}`},
premios(u){return `<h1>Premios</h1>${none(`Tienes ${u.pts} puntos`)}${prizes.map(p=>item(esc(p.name),p.cost+' puntos',btn('redeem',p.id,'Canjear',u.pts<p.cost))).join('')}<h3>Mis canjes</h3>${reds.map(r=>item(esc(r.name),`${r.id} · ${r.state}`)).join('')||none('Aún no has canjeado premios.')}`},
sellos(u){const g=C.goal;return `<h1>Mis sellos</h1>${none(`Una factura, un sello. Con ${g} ganas: ${esc(C.stamp_prize)}.`)}<div class="stamps">${Array.from({length:g},(_,i)=>i<u.stamps?`<span class="on" style="--k:${i}"><i class="mark"></i></span>`:`<span>${i+1}</span>`).join('')}</div>${btn('stamp','',`Canjear (${Math.min(u.stamps,g)}/${g})`,u.stamps<g).replace('pill','pill wide')}`},
cuenta(u){return `<h1>Mi cuenta</h1>${item(esc(u.name),esc(u.email||''))}${btn('logout','','Cerrar sesión')}`}
};
const panel={
async facturas(){inv=await ok(sb.from('invoices').select('*,profiles(name)').order('created_at',{ascending:false}).limit(50));
return `<h1>Nueva factura</h1>${field('svc','Servicio','Colocación de extensiones')}${field('amt','Total en USD','120','number')}${btn('invoice','','Generar factura con QR')}<h3>Facturas</h3>${inv.map(v=>item(esc(v.svc),`${v.id} · $${v.amt} · ${v.used_by?'usada por '+esc(v.profiles?.name||''):'pendiente'}`,btn('showinv',v.id,'Ver QR',v.used_by))).join('')||none('Todavía no hay facturas.')}`},
async canjes(){const r=await ok(sb.from('redemptions').select('*,profiles(name,email)').order('created_at',{ascending:false}).limit(50));
return `<h1>Canjes</h1>${r.map(x=>item(esc(x.name),`${x.id} · ${esc(x.profiles?.name||'')} · ${x.state}`,x.state==='pendiente'?`<div>${btn('ok',x.id,'Validar')} ${btn('no',x.id,'Anular')}</div>`:'')).join('')||none('No hay canjes por validar.')}`},
async premios(){prz=await ok(sb.from('prizes').select('*').order('cost'));
return `<h1>Premios</h1>${prz.map(p=>item(esc(p.name),p.cost+' puntos'+(p.active?'':' · oculto'),`<div>${btn('edit',p.id,'Editar')} ${btn('del',p.id,'Borrar')}</div>`)).join('')}${btn('edit','','Agregar premio')}`},
async clientas(){const r=await ok(sb.from('profiles').select('*').eq('role','client').order('created_at',{ascending:false}));
return `<h1>Clientas</h1>${r.map(u=>item(esc(u.name),`${esc(u.email||'')} · ${u.pts} pts · ${u.stamps} sellos · ${level(u,C)[0]}`,btn('adjust',u.id,'Ajustar'))).join('')||none('Aún no hay clientas registradas.')}`},
async ajustes(){const c=C;return `<h1>Reglas</h1>${field('rate','Puntos por cada USD',c.rate,'number')}${field('goal','Sellos para el premio',c.goal,'number')}${field('stamp_prize','Premio de sellos',c.stamp_prize)}${field('gold','Puntos acumulados para Gold',c.gold,'number')}${field('diamond','Puntos acumulados para Diamond',c.diamond,'number')}${btn('cfg','','Guardar reglas')}<br>${btn('logout','','Cerrar sesión')}`}
};

async function load(){
const {data:{session}}=await sb.auth.getSession();
if(!session){P=null;return render()}
const id=session.user.id;
try{P=await ok(sb.from('profiles').select('*').eq('id',id).single());C=await ok(sb.from('settings').select('*').single());
if(isAdmin()){if(!panel[tab])tab='facturas'}
else{if(!client[tab])tab='inicio';
[prizes,log,reds]=await Promise.all([
ok(sb.from('prizes').select('*').eq('active',true).order('cost')),
ok(sb.from('point_log').select('*').eq('user_id',id).order('created_at',{ascending:false}).limit(5)),
ok(sb.from('redemptions').select('*').eq('user_id',id).order('created_at',{ascending:false}))])}}
catch(e){say('No se pudo cargar tu cuenta',esc(e.message))}
render();
}
async function render(){
let h='<i class="logo" role="img" aria-label="Yesenia Vargas"></i>',views=client;
if(!P)h+=`<h1>Yesenia Rewards</h1><p>${mode==='login'?'Entra con tu correo.':'Crea tu cuenta.'}</p><br>${mode==='signup'?field('name','Nombre'):''}${field('mail','Correo','','email')}${field('pw','Contraseña','','password')}${E}${btn('auth','',mode==='login'?'Entrar':'Crear cuenta')}<button class="wide soft" data-a="toggle">${mode==='login'?'No tengo cuenta':'Ya tengo cuenta'}</button>`;
else if(isAdmin()){views=panel;h+=`<p class="soft" style="text-align:center">Administración · ${esc(P.email||'')}</p>`;try{h+=await panel[tab]()}catch(e){h+=none('Error: '+esc(e.message))}}
else h+=client[tab](P);
paint(h,Object.keys(views),tab,!!P,(isAdmin()?'a':'c')+tab+(P?1:0));
}
async function claim(text){
const m=/^DEVOLIA:(F-\w+)/.exec(text||'');
if(!m)return say('QR no válido','Usa el QR impreso en tu factura.');
try{const r=await rpc('claim_invoice',{p_id:m[1]});await load();say(`Sumaste ${r.points} puntos`,'Y un sello nuevo.')}
catch(e){say('No se pudo sumar',esc(e.message))}
}
async function redeem(fn,args){const r=await rpc(fn,args);await load();say(r.id,`Muestra este código en caja para recibir: ${esc(r.name)}`)}
function showInv(v){let q='';try{const g=qrcode(0,'M');g.addData(`DEVOLIA:${v.id}:${v.amt}`);g.make();q=g.createSvgTag(4,0)}catch(e){q='No se pudo crear el QR. Revisa tu conexión.'}
modal(`<h2>Factura ${v.id}</h2><p>${esc(v.svc)}<br><b>Total: $${v.amt}</b></p><div class="qr">${q}</div><p>Escanéalo en Yesenia Rewards para sumar puntos.</p>`)}

document.addEventListener('click',async e=>{
const t=e.target.closest('button');if(!t)return;
const {a,id,tab:go}=t.dataset;
try{
if(go){tab=go;await render();scrollTo(0,0);return}
if(a==='close')$('dlg').close();
if(a==='toggle'){mode=mode==='login'?'signup':'login';render()}
if(a==='auth'){const m=val('mail').toLowerCase(),pw=$('pw').value;
if(!/^\S+@\S+\.\S+$/.test(m))return err('Escribe un correo completo, como nombre@correo.com.');
if(mode==='signup'&&!val('name'))return err('Falta tu nombre.');
if(pw.length<6)return err('La contraseña debe tener al menos 6 caracteres.');
const r=mode==='signup'?await sb.auth.signUp({email:m,password:pw,options:{data:{name:val('name')}}}):await sb.auth.signInWithPassword({email:m,password:pw});
if(r.error)return err(r.error.message);
if(!r.data.session)return say('Revisa tu correo','Te enviamos un enlace para confirmar tu cuenta.');
tab='inicio';await load()}
if(a==='logout'){await sb.auth.signOut();P=null;render()}
// --- clienta ---
if(a==='scan')modal(`<h2>Escanear factura</h2><label class="pill wide">Tomar foto del QR<input id="cam" type="file" accept="image/*" capture="environment" hidden></label>`);
if(a==='redeem'){const p=prizes.find(x=>x.id==id);if(p&&P.pts>=p.cost)modal(`<h2>¿Canjear este premio?</h2><p>${esc(p.name)}<br><b>${p.cost} puntos</b></p>${btn('redeemyes',id,'Sí, canjear')}`,'Cancelar')}
if(a==='redeemyes'){$('dlg').close();await redeem('redeem_prize',{p_id:+id})}
if(a==='stamp'&&P.stamps>=C.goal)modal(`<h2>¿Canjear tus sellos?</h2><p>${esc(C.stamp_prize)}</p>${btn('stampyes','','Sí, canjear')}`,'Cancelar');
if(a==='stampyes'){$('dlg').close();await redeem('redeem_stamps',{})}
// --- admin (el servidor vuelve a validar el rol en cada operación) ---
if(a==='invoice'){const amt=+val('amt');if(!(amt>0))return say('Falta el total','Escribe un valor mayor que cero.');
const v=await ok(sb.from('invoices').insert({svc:val('svc')||'Servicio',amt}).select().single());await render();showInv(v)}
if(a==='showinv')showInv(inv.find(v=>v.id===id));
if(a==='ok'||a==='no'){await rpc('admin_resolve_redemption',{p_id:id,p_ok:a==='ok'});await render()}
if(a==='edit'){const p=prz.find(x=>x.id==id)||{name:'',cost:500};modal(`<h2>Premio</h2>${field('pn','Nombre',p.name)}${field('pc','Puntos',p.cost,'number')}${E}${btn('saveprize',id,'Guardar premio')}`,'Cancelar')}
if(a==='saveprize'){const name=val('pn'),cost=Math.round(+val('pc'));if(!name)return err('Escribe el nombre del premio.');if(!(cost>0))return err('Los puntos deben ser mayores que cero.');
await ok(id?sb.from('prizes').update({name,cost}).eq('id',id):sb.from('prizes').insert({name,cost}));$('dlg').close();await render()}
if(a==='del')modal(`<h2>¿Borrar este premio?</h2>${btn('delyes',id,'Borrar premio')}`,'Cancelar');
if(a==='delyes'){await ok(sb.from('prizes').delete().eq('id',id));$('dlg').close();await render()}
if(a==='adjust')modal(`<h2>Ajustar puntos</h2>${field('adj','Puntos a sumar (negativo para restar)','100','number')}${E}${btn('saveadj',id,'Aplicar ajuste')}`,'Cancelar');
if(a==='saveadj'){const d=Math.round(+val('adj'))||0;if(!d)return err('Escribe un número distinto de cero.');await rpc('admin_adjust_points',{p_user:id,p_delta:d});$('dlg').close();await render()}
if(a==='cfg'){const n=k=>Math.max(1,Math.round(+val(k))||C[k]),g=Math.min(n('goal'),12);
C=await ok(sb.from('settings').update({rate:n('rate'),goal:g,gold:n('gold'),diamond:n('diamond'),stamp_prize:val('stamp_prize')||C.stamp_prize}).eq('id',1).select().single());await render();say('Reglas guardadas')}
}catch(x){say('No se pudo completar',esc(x.message||x))}
});
document.addEventListener('change',e=>{
if(e.target.id!=='cam'||!e.target.files[0])return;
const img=new Image(),url=URL.createObjectURL(e.target.files[0]);
img.onload=()=>{URL.revokeObjectURL(url);if(!window.jsQR)return say('No se pudo cargar el lector','Revisa tu conexión a internet e inténtalo de nuevo.');const k=Math.min(1,1000/Math.max(img.width,img.height)),cv=document.createElement('canvas');cv.width=img.width*k;cv.height=img.height*k;const x=cv.getContext('2d');x.drawImage(img,0,0,cv.width,cv.height);
const r=jsQR(x.getImageData(0,0,cv.width,cv.height).data,cv.width,cv.height);r?claim(r.data):say('No encontré un QR','Toma la foto más cerca y con buena luz.')};
img.onerror=()=>{URL.revokeObjectURL(url);say('No pude abrir la foto','Intenta de nuevo.')};
img.src=url;
});
load();
