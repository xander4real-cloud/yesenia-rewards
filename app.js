// App de clientas · Yesenia Rewards. El panel de administración vive en admin.html
let P=null,C=null,tab='inicio',mode='login',prizes=[],log=[],reds=[],installEv=null;
// Instalación como app (PWA): Android ofrece un aviso propio; en iPhone solo se explica el paso manual
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent),canInstall=()=>!standalone();
const isAdmin=()=>P&&P.role==='admin';
const client={
inicio(u){const c=C,next=u.total<c.gold?c.gold:u.total<c.diamond?c.diamond:0,nextName=u.total<c.gold?'Melena Gold':'Melena Diamond',[n]=level(u,c),code='#VY-'+String(u.id).slice(0,4).toUpperCase(),first=esc((u.name||'').split(' ')[0]),q=(attr,t,k)=>`<button class="qa" ${attr}><span>${ico(k,24)}</span>${t}</button>`;
return `<header class="top"><span class="avatar">${esc((u.name||'?')[0].toUpperCase())}</span><div><p class="eyebrow">YESENIA VARGAS SALON</p><h1>Hola, ${first}</h1></div><button class="bell" data-a="bell" aria-label="Actividad reciente">${ico('bell')}</button></header><section class="wallet"><div class="wtop"><div><p class="eyebrow">YESENIA VARGAS · EXTENSIONES</p><h2>Yesenia Rewards</h2></div><span class="chip">${ico('crown',18)}${n}</span></div><div class="wmid"><div><p class="lbl">Balance acumulado</p><p class="big">${u.pts.toLocaleString('en-US')} <small>PUNTOS</small></p></div>${btn('scan','',ico('scan',20)+'Escanear factura').replace('pill','chip tap')}</div><div class="wnext"><span>${next?`Próximo nivel: <b>${nextName}</b>`:'<b>Nivel máximo</b>'}</span><span>${next?`${next-u.total} pts restantes`:''}</span></div><div class="bar"><i style="width:${next?Math.min(100,u.total/next*100):100}%"></i></div><div class="wfoot"><span>${ico('clock',18)}Válidos para servicios &amp; retoques</span><b>${code}</b></div></section><div class="quick">${q('data-a="scan"','Escanear','scan')}${q('data-tab="sellos"','Sellos','sellos')}${q('data-tab="premios"','Canjear','premios')}</div><h3>Actividad</h3>${log.map(l=>item(esc(l.label),(l.delta>0?'+':'')+l.delta+' puntos')).join('')||none('Escanea tu primera factura para sumar puntos.')}`},
premios(u){return `<h1>Premios</h1>${none(`Tienes ${u.pts} puntos`)}${prizes.map(p=>item(esc(p.name),p.cost+' puntos',btn('redeem',p.id,'Canjear',u.pts<p.cost))).join('')}<h3>Mis canjes</h3>${reds.map(r=>item(esc(r.name),`${r.id} · ${r.state}`)).join('')||none('Aún no has canjeado premios.')}`},
sellos(u){const g=C.goal;return `<h1>Mis sellos</h1>${none(`Una factura, un sello. Con ${g} ganas: ${esc(C.stamp_prize)}.`)}<div class="stamps">${Array.from({length:g},(_,i)=>i<u.stamps?`<span class="on" style="--k:${i}"><i class="mark"></i></span>`:`<span>${i+1}</span>`).join('')}</div>${btn('stamp','',`Canjear (${Math.min(u.stamps,g)}/${g})`,u.stamps<g).replace('pill','pill wide')}`},
cuenta(u){return `<h1>Mi cuenta</h1>${item(esc(u.name),esc(u.email||''))}${canInstall()?item('Instala la app','Ábrela desde tu pantalla de inicio, como cualquier otra app.',btn('install','','Instalar')):''}${btn('logout','','Cerrar sesión')}`}
};
// Si una cuenta de administración entra aquí, se le indica dónde está su panel
const adminNotice=()=>`<h1>Cuenta de administración</h1>${none('El panel de administración está en una página aparte y se usa desde una computadora.')}<br><a class="pill wide" href="/admin" style="text-decoration:none">Ir al panel de administración</a>${btn('logout','','Cerrar sesión').replace('pill','pill wide')}`;

async function load(){
const {data:{session}}=await sb.auth.getSession();
if(!session){P=null;return render()}
const id=session.user.id;
try{P=await ok(sb.from('profiles').select('*').eq('id',id).single());C=await ok(sb.from('settings').select('*').single());
if(!isAdmin()){if(!client[tab])tab='inicio';
[prizes,log,reds]=await Promise.all([
ok(sb.from('prizes').select('*').eq('active',true).order('cost')),
ok(sb.from('point_log').select('*').eq('user_id',id).order('created_at',{ascending:false}).limit(5)),
ok(sb.from('redemptions').select('*').eq('user_id',id).order('created_at',{ascending:false}))])}}
catch(e){say('No se pudo cargar tu cuenta',esc(e.message))}
render();
}
async function render(){
let h='';
if(!P)h+=`<i class="logo" role="img" aria-label="Yesenia Vargas"></i><h1>Yesenia Rewards</h1><p>${mode==='login'?'Entra con tu correo.':'Crea tu cuenta.'}</p><br>${mode==='signup'?field('name','Nombre'):''}${field('mail','Correo','','email')}${field('pw','Contraseña','','password')}${E}${btn('auth','',mode==='login'?'Entrar':'Crear cuenta')}<button class="wide soft" data-a="toggle">${mode==='login'?'No tengo cuenta':'Ya tengo cuenta'}</button>`;
else if(isAdmin())h+=adminNotice();
else h+=client[tab](P);
const showNav=!!P&&!isAdmin();
paint(h,showNav?['inicio','premios','scan','sellos','cuenta']:[],tab,showNav,(isAdmin()?'a':'c')+tab+(P?1:0));
}
async function claim(text){
const m=/^DEVOLIA:(F-[^:\s]+)/.exec((text||'').trim());
if(!m)return say('QR no válido','Usa el QR impreso en tu factura.');
try{const r=await rpc('claim_invoice',{p_id:m[1]});await load();say(`Sumaste ${r.points} puntos`,'Y un sello nuevo.')}
catch(e){say('No se pudo sumar',esc(e.message))}
}
async function redeem(fn,args){const r=await rpc(fn,args);await load();say(r.id,`Muestra este código en caja para recibir: ${esc(r.name)}`)}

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
if(a==='install'){if(installEv){installEv.prompt();await installEv.userChoice;installEv=null;render()}
else if(isIOS)say('Instala la app en tu iPhone','Abre esta página en Safari, toca el botón Compartir (el cuadro con la flecha hacia arriba) y elige “Añadir a pantalla de inicio”.');
else say('Instala la app','Abre esta página en Chrome, toca el menú ⋮ (arriba a la derecha) y elige “Instalar app” o “Añadir a pantalla de inicio”.')}
if(a==='bell')modal(`<h2>Actividad reciente</h2>${log.map(l=>item(esc(l.label),(l.delta>0?'+':'')+l.delta+' puntos')).join('')||none('Aún no hay movimientos.')}`);
if(a==='scan'){modal(scanHtml());startScan()}
if(a==='codeyes'){const c=val('code').replace(/\s/g,'');if(!c)return err('Escribe el código de tu factura.');stopScan();$('dlg').close();claim('DEVOLIA:'+c)}
if(a==='redeem'){const p=prizes.find(x=>x.id==id);if(p&&P.pts>=p.cost)modal(`<h2>¿Canjear este premio?</h2><p>${esc(p.name)}<br><b>${p.cost} puntos</b></p>${btn('redeemyes',id,'Sí, canjear')}`,'Cancelar')}
if(a==='redeemyes'){$('dlg').close();await redeem('redeem_prize',{p_id:+id})}
if(a==='stamp'&&P.stamps>=C.goal)modal(`<h2>¿Canjear tus sellos?</h2><p>${esc(C.stamp_prize)}</p>${btn('stampyes','','Sí, canjear')}`,'Cancelar');
if(a==='stampyes'){$('dlg').close();await redeem('redeem_stamps',{})}
}catch(x){say('No se pudo completar',esc(x.message||x))}
});
// ---------- lector de QR: cámara en vivo + foto ----------
let stream=null,raf=0,scanning=false;
const scanMsg=t=>{if($('scanmsg'))$('scanmsg').textContent=t};
function stopScan(){scanning=false;cancelAnimationFrame(raf);if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}}
$('dlg').addEventListener('close',stopScan);
const scanHtml=()=>`<h2>Escanear factura</h2><div class="cam"><video id="vid" playsinline muted></video><i class="frame"></i></div><p class="soft" id="scanmsg">Apunta la cámara al QR de tu factura.</p><label class="pill wide">Tomar o elegir una foto<input id="cam" type="file" accept="image/*" hidden></label>${field('code','¿No lee? Escribe el código de tu factura','')}${E}${btn('codeyes','','Usar código').replace('pill','pill wide')}`;
const makeDet=()=>{try{return 'BarcodeDetector' in window?new BarcodeDetector({formats:['qr_code']}):null}catch(e){return null}};
async function startScan(){
const v=$('vid');if(!v)return;
if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)return scanMsg('Este navegador no permite usar la cámara aquí. Usa una foto.');
try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false})}
catch(e){return scanMsg('No se pudo abrir la cámara. Revisa el permiso del navegador o usa una foto.')}
if(!$('vid')||!$('dlg').open){stopScan();return}
v.srcObject=stream;try{await v.play()}catch(e){}
const det=makeDet(),cv=document.createElement('canvas'),x=cv.getContext('2d',{willReadFrequently:true});
let last=0,busy=false;scanning=true;
const tick=async t=>{
if(!scanning)return;raf=requestAnimationFrame(tick);
if(busy||t-last<120||v.readyState<2||!v.videoWidth)return;
busy=true;last=t;let text=null;
try{if(det){const r=await det.detect(v);if(r[0])text=r[0].rawValue}
if(!text&&window.jsQR){const k=Math.min(1,800/Math.max(v.videoWidth,v.videoHeight));cv.width=Math.round(v.videoWidth*k);cv.height=Math.round(v.videoHeight*k);x.drawImage(v,0,0,cv.width,cv.height);const r=jsQR(x.getImageData(0,0,cv.width,cv.height).data,cv.width,cv.height);if(r)text=r.data}}catch(e){}
busy=false;
if(!scanning||!text)return;
if(/^DEVOLIA:/.test(text)){stopScan();$('dlg').close();claim(text)}else scanMsg('Ese QR no es de una factura de Yesenia.')};
raf=requestAnimationFrame(tick)}
// foto: prueba varios tamaños, porque una foto grande reducida de más deja el QR ilegible
async function decodeImage(file){
const url=URL.createObjectURL(file);
const img=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=url}).finally(()=>URL.revokeObjectURL(url));
const det=makeDet();
if(det){try{const r=await det.detect(img);if(r[0])return r[0].rawValue}catch(e){}}
if(!window.jsQR)throw new Error('lector');
for(const max of [2400,1600,1000,640]){
const k=Math.min(1,max/Math.max(img.width,img.height)),w=Math.round(img.width*k),h=Math.round(img.height*k),cv=document.createElement('canvas');
cv.width=w;cv.height=h;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,w,h);
const r=jsQR(x.getImageData(0,0,w,h).data,w,h,{inversionAttempts:'attemptBoth'});if(r)return r.data}
return null}
document.addEventListener('change',async e=>{
if(e.target.id!=='cam'||!e.target.files[0])return;
const f=e.target.files[0];e.target.value='';stopScan();scanMsg('Leyendo la foto…');
try{const t=await decodeImage(f);
if(!t)return say('No encontré un QR','Acerca la cámara al QR, con buena luz y sin reflejos. También puedes escribir el código de tu factura.');
$('dlg').close();claim(t)}
catch(x){say(x.message==='lector'?'No se pudo cargar el lector':'No pude abrir la foto',x.message==='lector'?'Revisa tu conexión a internet e inténtalo de nuevo.':'Intenta de nuevo.')}
});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEv=e;if(P&&tab==='cuenta')render()});
addEventListener('appinstalled',()=>{installEv=null;if(P&&tab==='cuenta')render()});
load();
