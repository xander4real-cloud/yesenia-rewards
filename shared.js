// ===== CONFIGURA ESTAS DOS LÍNEAS (Supabase → Project Settings → API) =====
const SUPABASE_URL='https://xgurcqgpabphifxczttz.supabase.co',SUPABASE_ANON_KEY='sb_publishable_CHB-XDqIdgjrnqRu-q5QFg_kRF04rjn';
// ==========================================================================
const sb=supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
const $=i=>document.getElementById(i),val=i=>$(i).value.trim();
const esc=t=>String(t).replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`);
const item=(a,b,c='')=>`<div class="box row"><div><b>${a}</b><div class="soft">${b}</div></div>${c}</div>`;
const btn=(a,id,t,off)=>`<button class="pill" data-a="${a}" data-id="${id}" ${off?'disabled':''}>${t}</button>`;
const field=(id,l,v='',type='text')=>`<label>${l}<input id="${id}" type="${type}" value="${esc(v)}"></label>`;
const none=t=>`<p class="soft">${t}</p>`;
const IC={inicio:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
premios:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
sellos:'<circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7"/>',
cuenta:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
facturas:'<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
canjes:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
clientas:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
ajustes:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
resumen:'<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
actividad:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',
bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4"/>',
crown:'<path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
scan:'<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 12h8"/>'};
const ico=(k,z=22)=>`<svg viewBox="0 0 24 24" width="${z}" height="${z}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]||''}</svg>`;
const E='<p id="err" class="err" role="alert"></p>',err=t=>{if($('err'))$('err').textContent=t};
const level=(u,c)=>u.total>=c.diamond?['Melena Diamond',1.25]:u.total>=c.gold?['Melena Gold',1.1]:['Melena Silk',1];
const ok=async p=>{const r=await p;if(r.error)throw r.error;return r.data};
const rpc=(fn,args)=>ok(sb.rpc(fn,args));
function modal(h,x='Cerrar'){$('dlg').innerHTML=h.replace('<h2>','<h2 id="dlgt">')+`<button class="wide" data-a="close">${x}</button>`;$('dlg').setAttribute('aria-labelledby','dlgt');if(!$('dlg').open)$('dlg').showModal()}
const say=(t,p='')=>modal(`<h2>${t}</h2><p>${p}</p>`);
let lastKey='';
function paint(html,keys,tab,show,key){
$('view').innerHTML=html;const same=key===lastKey;lastKey=key;$('view').classList.toggle('still',same);
[...$('view').children].forEach((el,i)=>el.style.setProperty('--i',Math.min(i,9)));
$('nav').style.display=show?'':'none';
const NAME={cuenta:'Perfil'};
$('nav').innerHTML=keys.map(k=>k==='scan'?`<button class="fab" data-a="scan" aria-label="Escanear factura">${ico('scan',28)}</button>`:`<button data-tab="${k}" ${k===tab?'aria-current="page"':''}>${ico(k)}<span>${NAME[k]||k[0].toUpperCase()+k.slice(1)}</span></button>`).join('');
}
$('dlg').addEventListener('click',e=>{if(e.target!==$('dlg'))return;const r=$('dlg').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('dlg').close()});
document.addEventListener('keydown',e=>{if(e.key!=='Enter'||e.target.tagName!=='INPUT'||e.target.type==='file')return;const b=e.target.closest('dialog,main')?.querySelector('button.pill[data-a]');if(b){e.preventDefault();b.click()}});
