// Module partenaires : types de partenaires, inscription, QR code de parrainage,
// tableau de bord de démonstration et simulateur. Réglages dans window.PARTNER_CFG.
(function(){
const C=window.PARTNER_CFG;if(!C)return;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const eur=n=>n.toLocaleString('fr-FR',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2})+' €';
const get=k=>{try{return JSON.parse(localStorage.getItem(C.key+':'+k))}catch(e){return null}};
const put=(k,v)=>{try{localStorage.setItem(C.key+':'+k,JSON.stringify(v))}catch(e){}};

/* 1. Code de parrainage dans l'adresse (?ref=CODE) */
let ref=null;
try{ref=new URLSearchParams(location.search).get('ref')}catch(e){}
if(ref&&/^[A-Z0-9-]{3,20}$/i.test(ref)){ref=ref.toUpperCase();put('ref',ref)}else ref=get('ref');
window.PARTNER_REF=ref;
const banner=$('refBanner');
if(banner&&ref){banner.textContent='Vous venez de la part d’un partenaire (code '+ref+').';banner.style.display='block'}

/* 2. Page partenaires */
const root=$('partnerApp');if(!root)return;
const T=C.types;
root.innerHTML=`
<div class="grid">${T.map(t=>`<div class="card ptype"><span class="ptag">${t.tag}</span><h3>${t.name}</h3><p>${t.desc}</p><div class="pgain">${t.gain}</div><p class="note" style="margin:6px 0 0">${t.when}</p></div>`).join('')}</div>
${C.warn?`<p class="pwarn">${C.warn}</p>`:''}
${C.simulator?`<div class="card psim"><h3>${C.simulator.title}</h3><div class="grid" style="gap:0 16px">${C.simulator.fields.map(f=>`<div><label for="${f.id}">${f.label}</label><input id="${f.id}" name="${f.id}" type="number" inputmode="numeric" min="0" value="${f.value}"></div>`).join('')}</div><div class="psimout" id="simOut"></div></div>`:''}
<div class="card" style="margin-top:16px">
  <h3>Devenir partenaire</h3>
  <form id="xForm" novalidate>
    <label for="xType">Vous êtes</label><select id="xType" name="xType">${T.map(t=>`<option value="${t.id}">${t.name}</option>`).join('')}</select>
    <div class="grid" style="gap:0 16px">
      <div><label for="xNom">Nom (ou nom du commerce)</label><input id="xNom" name="xNom" required></div>
      <div><label for="xContact">Nom du contact</label><input id="xContact" name="xContact" autocomplete="name"></div>
      <div><label for="xTel">Téléphone</label><input id="xTel" name="xTel" type="tel" autocomplete="tel" required></div>
      <div><label for="xVille">Ville</label><input id="xVille" name="xVille" required></div>
    </div>
    <label for="xSiret">SIRET (facultatif pour l'instant)</label><input id="xSiret" name="xSiret" inputmode="numeric">
    <div style="margin-top:16px"><button type="submit">Obtenir mon code et mon QR code</button></div>
  </form>
  <div id="xResult"></div>
</div>
<div class="card" style="margin-top:16px">
  <h3>Mon tableau de bord</h3>
  <p class="note">Démonstration avec des chiffres d'exemple. Avec la vraie version, ces chiffres se remplissent tout seuls à chaque scan et chaque paiement.</p>
  <div class="chips" id="dashTabs" role="group" aria-label="Type de partenaire">${T.map((t,i)=>`<button type="button" data-t="${t.id}" aria-pressed="${!i}">${t.short}</button>`).join('')}</div>
  <div id="dash"></div>
</div>`;

/* Simulateur */
if(C.simulator){const run=()=>{const v={};C.simulator.fields.forEach(f=>v[f.id]=Math.max(0,+$(f.id).value||0));$('simOut').innerHTML=C.simulator.out(v,eur)};
 C.simulator.fields.forEach(f=>$(f.id).addEventListener('input',run));run()}

/* Tableau de bord démo */
function dash(id){const t=T.find(x=>x.id===id);
 $('dash').innerHTML=`<div class="kpis">${t.demo.map(([l,v,b])=>`<div class="kpi${b?' big':''}"><span>${l}</span><b>${typeof v==='number'&&b?eur(v):v}</b></div>`).join('')}</div>`;
 $('dashTabs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===id))}
$('dashTabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b)dash(b.dataset.t)});dash(T[0].id);

/* Inscription + QR code */
function base(){const u=location.href.split('#')[0].split('?')[0];return u}
function show(p){
 const link=base()+'?ref='+p.code;
 let svg='';try{const q=qrcode(0,'M');q.addData(link);q.make();svg=q.createSvgTag({cellSize:6,margin:2,scalable:true})}catch(e){svg='<p class="note">QR code indisponible.</p>'}
 const t=T.find(x=>x.id===p.type)||T[0];
 $('xResult').innerHTML=`<div class="pres"><div class="pqr" id="qrBox">${svg}</div><div>
  <p style="margin:0 0 4px">Bienvenue, <b>${esc(p.nom)}</b> !</p>
  <p class="note" style="margin:0 0 10px">${esc(t.name)} · ${esc(p.ville)}</p>
  <div class="pcode">${esc(p.code)}</div>
  <p class="plink">${esc(link)}</p>
  <div class="row"><button type="button" id="xCopy">Copier le lien</button><button type="button" class="ghost" id="xDl">Télécharger le QR</button></div>
  <p class="note" id="xMsg" style="margin-top:8px">${esc(t.howto)}</p></div></div>`;
 $('xCopy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(link);$('xMsg').textContent='Lien copié.'}catch(e){$('xMsg').textContent='Copie impossible ici : sélectionnez le lien à la main.'}});
 $('xDl').addEventListener('click',()=>{try{const s=$('qrBox').querySelector('svg');const blob=new Blob([new XMLSerializer().serializeToString(s)],{type:'image/svg+xml'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='qr-'+p.code+'.svg';document.body.appendChild(a);a.click();a.remove();$('xMsg').textContent='QR code téléchargé (à imprimer en grand, il reste net).'}catch(e){$('xMsg').textContent='Téléchargement impossible dans l’aperçu : il fonctionnera une fois l’app en ligne.'}});
}
const saved=get('partner');if(saved){$('xType').value=saved.type;show(saved)}
$('xForm').addEventListener('submit',e=>{e.preventDefault();let ok=true;
 e.target.querySelectorAll('[required]').forEach(i=>{const bad=!i.value.trim();i.style.borderColor=bad?'var(--acc)':'';if(bad&&ok){i.focus();ok=false}});if(!ok)return;
 const nom=$('xNom').value.trim();
 const slug=nom.normalize('NFD').replace(/[^A-Za-z]/g,'').toUpperCase().slice(0,5)||'PART';
 const p={type:$('xType').value,nom,ville:$('xVille').value.trim(),code:slug+'-'+String(Math.floor(100+Math.random()*900))};
 put('partner',p);show(p);$('xResult').scrollIntoView({behavior:'smooth',block:'nearest'});
});
})();
