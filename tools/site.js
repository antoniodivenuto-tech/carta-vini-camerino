/* Carta vini Camerino – pagina pubblica statica (indipendente da Claude) */
(function(){
  const D = JSON.parse(document.getElementById('carta').textContent);
  const A = D.assets;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const eur = n => n == null ? '' : (+n).toFixed(2).replace('.', ',') + ' €';
  const quando = t => { const d = new Date(t); return d.toLocaleDateString('it-IT', {day: 'numeric', month: 'long', year: 'numeric'}) };
  const SEZ = [['Bollicine',['Bollicine']],['Bianchi',['Bianco','Bianco frizzante']],['Rosati',['Rosato','Rosato frizzante']],['Rossi',['Rosso']],['Dolci',['Dolce / Moscato']],['Dealcolati',['Dealcolato']]];
  function gruppi(cis){
    const used = new Set(), g = [];
    SEZ.forEach(([l, ts]) => { const x = cis.filter(c => ts.includes(c.t)); x.forEach(c => used.add(c.k)); if (x.length) g.push([l, x]) });
    const altri = cis.filter(c => !used.has(c.k)); if (altri.length) g.push(['Altri vini', altri]);
    g.forEach(x => x[1].sort((a, b) => (a.pr ?? 0) - (b.pr ?? 0) || String(a.n).localeCompare(b.n, 'it')));
    return g;
  }
  const items = D.items || [], G = gruppi(items), L = G.flatMap(g => g[1]), slug = s => norm(s).replace(/[^a-z]+/g, '-');
  const el = document.getElementById('pubv');
  const riga = c => { const l3 = [c.v, c.abv].filter(Boolean).join(' · ');
    return `<article class="pv-it" data-pk="${esc(c.k)}"><div><div class="pv-nm">${esc(c.nome)}</div><div class="pv-l2">${esc(c.p)}<span class="rg"> · ${esc(c.luogo)}</span></div>${l3 ? `<div class="pv-l3">${esc(l3)}</div>` : ''}</div>
      <div class="pv-pr">${eur(c.pr)}${c.prc != null ? `<small>calice ${eur(c.prc)}</small>` : ''}</div>
      <button type="button" class="pv-sch" data-pk="${esc(c.k)}" aria-label="Apri la scheda di ${esc(c.n)}"><i>i</i>Scheda del vino</button></article>` };
  el.innerHTML = !items.length ? `<div class="pv-hero"><img class="pv-wm" src="${A.wmd}" alt=""><img class="pv-title" src="${A.title}" alt="Carta vini"></div><div class="pv-empty">La carta dei vini sarà disponibile a breve.</div>`
    : `<header class="pv-hero"><img class="pv-wm" src="${A.wmd}" alt=""><img class="pv-title" src="${A.title}" alt="Carta vini – Il piacere di cambiare programma"></header>
      <nav class="pv-nav" aria-label="Sezioni">${G.map(([l]) => `<a href="#pv-${slug(l)}">${esc(l)}</a>`).join('')}</nav>
      <main class="pv-list">${G.map(([l, ws]) => `<section class="pv-sec" id="pv-${slug(l)}"><h2>${esc(l)}</h2>${ws.map(riga).join('')}</section>`).join('')}</main>
      <footer class="pv-foot"><img src="${A.back}" alt="Camerino – Ristorante · Cinema · Opera – Via Matteo Renato Imbriani, 27, Barletta"><p>Carta aggiornata al ${esc(quando(D.at))}</p></footer>`;
  const box = document.createElement('div'); box.className = 'cvd'; box.innerHTML = '<div class="cvm" role="dialog" aria-modal="true"></div>'; document.body.appendChild(box);
  let CI = -1;
  function chiudi(){ box.classList.remove('show'); document.body.style.overflow = ''; CI = -1; if (location.hash.startsWith('#vino-')) history.replaceState(null, '', location.pathname) }
  function apri(k){
    const i = L.findIndex(x => x.k === k); if (i < 0) return; CI = i;
    const c = L[i], s = c.s, pr = (s && s.prof) || [];
    const rows = [['Tipologia', c.t], ['Annata', c.y], ['Denominazione', c.den], ['Vitigni', c.v], ['Gradazione', c.abv], ['Vinificazione', c.vin], ['Conduzione', c.ag], ['Zona', c.z], ['Provenienza', c.luogo], ['Formato', c.fmt]].filter(r => r[1]);
    const bar = (lab, v) => v == null ? '' : `<span>${lab}</span><span class="bar">${[1,2,3,4,5].map(j => `<i class="${j <= v ? 'on' : ''}"></i>`).join('')}</span>`;
    box.firstElementChild.innerHTML = `<button class="x" aria-label="Chiudi">×</button>
      <div class="mimg">${c.img ? `<img src="${esc(c.img)}" alt="${esc(c.n)}">` : ''}<img class="lg" src="${A.logo}" alt=""></div>
      <div class="info"><h2>${esc(c.n)}</h2><div class="prod"><b>${esc(c.p)}</b>${c.y && c.y !== 's.a.' ? ' · ' + esc(c.y) : ''} · ${esc(c.luogo)}</div>
        <div class="bigp">${eur(c.pr)}<small>bottiglia${c.fmt && c.fmt !== '0,75 L' ? ' ' + esc(c.fmt) : ''}</small>${c.prc != null ? ` · ${eur(c.prc)}<small>al calice</small>` : ''}</div>
        ${c.d ? `<p class="desc">“${esc(c.d)}”</p>` : ''}
        <dl class="dl">${rows.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
        ${c.pn ? `<p class="txt"><b>Il produttore.</b> ${esc(c.pn)}</p>` : ''}
        ${s ? `<div class="deg"><div class="sec">Degustazione</div><p><b>Vista</b> ${esc(s.vista)}</p><p><b>Naso</b> ${esc(s.naso)}</p><p><b>Bocca</b> ${esc(s.bocca)}</p></div>
          ${pr.length ? `<div class="sec">Profilo</div><div class="bars">${bar('Corpo', pr[0])}${bar('Freschezza', pr[1])}${bar('Tannino', pr[2])}${bar('Aromaticità', pr[3])}</div>` : ''}
          ${s.abb ? `<div class="sec">Abbinamenti</div><p class="txt">${esc(s.abb)}</p>` : ''}
          <div class="sec">Servizio</div><div class="serv"><div><small>Temperatura</small>${esc(s.temp || '–')}</div><div><small>Calice</small>${esc(s.calice || '–')}</div><div><small>Longevità</small>${esc(s.long || '–')}</div></div>` : ''}
        <div class="navm"><button class="btn" data-nav="-1" ${i <= 0 ? 'disabled' : ''}>‹ Precedente</button><button class="btn" data-nav="1" ${i >= L.length - 1 ? 'disabled' : ''}>Successivo ›</button></div>
      </div>`;
    box.classList.add('show'); box.firstElementChild.scrollTop = 0; document.body.style.overflow = 'hidden';
    history.replaceState(null, '', '#vino-' + i);
  }
  box.addEventListener('click', e => {
    if (e.target === box || e.target.closest('.x')){ chiudi(); return }
    const n = e.target.closest('[data-nav]'); if (n && CI >= 0){ const j = CI + (+n.dataset.nav); if (L[j]) apri(L[j].k) }
  });
  el.addEventListener('click', e => {
    const a = e.target.closest('.pv-nav a'); if (a){ e.preventDefault(); const t = document.getElementById(a.getAttribute('href').slice(1)); if (t) t.scrollIntoView({behavior: 'smooth'}); return }
    const r = e.target.closest('[data-pk]'); if (r) apri(r.dataset.pk);
  });
  document.addEventListener('keydown', e => {
    if (CI < 0) return;
    if (e.key === 'Escape') chiudi(); else if (e.key === 'ArrowRight' && L[CI + 1]) apri(L[CI + 1].k); else if (e.key === 'ArrowLeft' && L[CI - 1]) apri(L[CI - 1].k);
  });
  const m = /^#vino-(\d+)$/.exec(location.hash); if (m && L[+m[1]]) apri(L[+m[1]].k);
})();
