/* Graphe du parcours robotique. Les données viennent de data.js (window.PARCOURS), généré depuis source/parcours.txt. */
(function () {
  'use strict';
  const D = window.PARCOURS;
  if (!D) return;

  // ---------- Index des données ----------
  const THEMES = D.themes, PROJ = D.projets;
  const TRONC = PROJ.filter(p => !p.final), FINALS = PROJ.filter(p => p.final);
  const themeBy = {}, projBy = {}, subBy = {}, notionBy = {}, where = {}, themeDe = {};
  THEMES.forEach(t => {
    themeBy[t.code] = t;
    t.competences.forEach(c => c.notions.forEach(n => { notionBy[n.code] = n; where[n.code] = []; themeDe[n.code] = t.code; }));
  });
  PROJ.forEach(p => {
    projBy[p.code] = p;
    p.sous.forEach(s => { s.projet = p.code; subBy[s.id] = s; s.notions.forEach(n => where[n].push(s.id)); });
  });
  const NB_SOUS = Object.keys(subBy).length, NB_NOTIONS = Object.keys(notionBy).length;
  const COURT_T = { SYS: 'Système', MEC: 'Mécanique', FAB: 'Fabrication', ELE: 'Électronique', ACT: 'Actionneurs',
    PER: 'Perception', CMD: 'Commande', LOG: 'Logiciel', IA: 'Apprentissage', USA: 'Usage' };
  const color = code => 'var(--' + code.toLowerCase() + ')';
  const numero = p => TRONC.indexOf(p) + 1;

  function closure(code, acc) {
    acc = acc || [];
    projBy[code].needs.forEach(n => { if (!acc.includes(n)) { closure(n, acc); acc.push(n); } });
    return acc;
  }
  const itin = {};
  PROJ.forEach(p => { itin[p.code] = closure(p.code).concat([p.code]); });
  const notionsDe = codes => { const set = new Set(); codes.forEach(c => projBy[c].sous.forEach(s => s.notions.forEach(n => set.add(n)))); return set; };
  const dureeDe = codes => [codes.reduce((a, c) => a + projBy[c].we[0], 0), codes.reduce((a, c) => a + projBy[c].we[1], 0)];
  const LIENS = [];
  PROJ.forEach(p => {
    p.needs.forEach(n => LIENS.push({ de: n, vers: p.code, conseil: false }));
    (p.conseille || []).forEach(c => LIENS.push({ de: c.code, vers: p.code, conseil: true }));
  });

  // ---------- État ----------
  const state = { fait: new Set(), objectif: null, sel: { type: 'projet', id: 'V1' }, ouvert: false, theme: null };
  const projFait = p => p.sous.every(s => state.fait.has(s.id));
  const projOuvert = p => p.needs.every(n => projFait(projBy[n]));
  const statutProj = p => projFait(p) ? 'fait' : (projOuvert(p) ? 'ouvert' : 'verrou');
  const statut = s => state.fait.has(s.id) ? 'fait' : (projOuvert(projBy[s.projet]) ? 'ouvert' : 'verrou');
  const LIB = { fait: 'Fait', ouvert: 'À faire', verrou: 'Verrouillé' };
  const notionVue = n => where[n].some(id => state.fait.has(id));
  const nbVues = () => Object.keys(notionBy).filter(notionVue).length;

  // ---------- Petits outils DOM ----------
  function h(tag, props, kids) {
    const e = document.createElement(tag);
    for (const k in (props || {})) {
      const v = props[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k === 'style') e.style.cssText = v;
      else if (k === 'on') for (const ev in v) e.addEventListener(ev, v[ev]);
      else e.setAttribute(k, v === true ? '' : v);
    }
    (kids || []).forEach(c => { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  const NS = 'http://www.w3.org/2000/svg';
  function sv(tag, attrs, parent, text) {
    const e = document.createElementNS(NS, tag);
    for (const k in (attrs || {})) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function bouton(el, fn) {
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    el.addEventListener('click', fn);
    el.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fn(); } });
  }
  const f1 = v => Math.round(v * 10) / 10;

  // ---------- Géométrie ----------
  // Lecture de gauche à droite. Les niveaux 3 à 6 sont posés sur des arcs de même centre, à gauche de l'origine.
  const svg = document.getElementById('g'), scene = document.getElementById('scene');
  const C = 700, R = 46, RI = 36.5, RF = 52, RIF = 42;
  const AXES = [[600, 'NIVEAU 3'], [820, 'NIVEAU 4'], [1040, 'NIVEAU 5'], [1260, 'NIVEAU 6']];
  // Une colonne par niveau. Les objets finaux, cerclés, se placent dans la colonne qui suit leurs prérequis.
  const PLACE = { V1: [0, 0], V2: [124, 0], V3: [248, 0], V4: [372, 0],
    V15: [600, -310], V7: [600, -186], V8: [600, -62], V12: [600, 62], V6: [600, 186], V5: [600, 310],
    V10: [820, -316], V9: [820, -196], F8: [820, -76], V17: [820, 42], V14: [820, 156], V13: [820, 270],
    F1: [1040, -244], F3: [1040, -128], V16: [1040, -18], V18: [1040, 86], V11: [1040, 190], F9: [1040, 344],
    F2: [1260, -316], F7: [1260, -20], F6: [1260, 96], F4: [1260, 212], F5: [1260, 328] };
  const HAUT = 396;
  const arcX = (axe, y) => -C + Math.sqrt((C + axe) * (C + axe) - y * y);
  const xy = {};
  PROJ.forEach(p => { const pl = PLACE[p.code]; if (pl) xy[p.code] = [f1(arcX(pl[0], pl[1])), pl[1]]; });
  const rayon = p => p.final ? RF : R;
  const VUE0 = { x: -74, y: -424, w: 1408, h: 846 };
  let vue = Object.assign({}, VUE0);

  function secteur(ri, ro, a0, a1) {
    const pt = (r, a) => { const t = (a - 90) * Math.PI / 180; return f1(r * Math.cos(t)) + ' ' + f1(r * Math.sin(t)); };
    return `M${pt(ro, a0)}A${ro} ${ro} 0 0 1 ${pt(ro, a1)}L${pt(ri, a1)}A${ri} ${ri} 0 0 0 ${pt(ri, a0)}Z`;
  }
  function lignes(court) {
    const mots = court.split(' ');
    if (mots.length === 1 || court.length <= 9) return [court];
    let best = null;
    for (let i = 1; i < mots.length; i++) {
      const a = mots.slice(0, i).join(' '), b = mots.slice(i).join(' '), m = Math.max(a.length, b.length);
      if (!best || m < best.m) best = { m: m, l: [a, b] };
    }
    return best.l;
  }

  const projEl = {}, coeurEl = {}, segEl = {}, lienEl = [];
  function construire() {
    // Arcs de niveau et leurs noms
    AXES.forEach(a => {
      const x = f1(arcX(a[0], HAUT)), rho = C + a[0];
      sv('path', { class: 'arc', d: `M${x} ${-HAUT}A${rho} ${rho} 0 0 1 ${x} ${HAUT}` }, svg);
      sv('text', { class: 'niv', x: x, y: -HAUT - 10, 'text-anchor': 'middle' }, svg, a[1]);
    });
    [['NIVEAU 1', 'V1', 'V2'], ['NIVEAU 2', 'V3', 'V4']].forEach(n => {
      if (!xy[n[1]] || !xy[n[2]]) return;
      const x1 = xy[n[1]][0] - R, x2 = xy[n[2]][0] + R;
      sv('line', { class: 'regle', x1: x1, x2: x2, y1: -62, y2: -62 }, svg);
      sv('text', { class: 'niv', x: (x1 + x2) / 2, y: -71, 'text-anchor': 'middle' }, svg, n[0]);
    });
    // Liens
    LIENS.forEach(l => {
      if (!xy[l.de] || !xy[l.vers]) return;
      const a = xy[l.de], b = xy[l.vers], ra = rayon(projBy[l.de]), rb = rayon(projBy[l.vers]);
      const ca = PLACE[l.de][0], cb = PLACE[l.vers][0];
      let d;
      if (ca === cb) {
        // Même colonne : trait vertical entre deux médaillons voisins.
        const s = b[1] > a[1] ? 1 : -1;
        d = `M${a[0]} ${a[1] + s * (ra + 3)}L${b[0]} ${b[1] - s * (rb + 3)}`;
      } else {
        const x0 = a[0] + ra + 3, x1 = b[0] - rb - 3;
        // Un lien qui saute une colonne la traverse à l'horizontale, puis rejoint sa cible.
        const xs = cb - ca > 330 ? f1(x1 - 112) : x0, m = f1((xs + x1) / 2);
        d = a[1] === b[1] ? `M${x0} ${a[1]}L${x1} ${b[1]}`
          : `M${x0} ${a[1]}` + (xs !== x0 ? `L${xs} ${a[1]}` : '') + `C${m} ${a[1]} ${m} ${b[1]} ${x1} ${b[1]}`;
      }
      lienEl.push({ l: l, el: sv('path', { d: d }, svg) });
    });
    // Médaillons
    PROJ.forEach(p => {
      if (!xy[p.code]) return;
      const ro = rayon(p), ri = p.final ? RIF : RI, hub = ri - 3;
      const g = sv('g', { transform: `translate(${xy[p.code][0]} ${xy[p.code][1]})` }, svg);
      sv('circle', { class: 'piste', r: (ro + ri) / 2, 'stroke-width': ro - ri }, g);
      THEMES.forEach((t, k) => {
        const subs = p.sous.filter(s => s.theme === t.code), pas = 36 / (subs.length || 1);
        subs.forEach((s, j) => {
          const el = sv('path', { d: secteur(ri, ro, k * 36 + j * pas + 1.3, k * 36 + (j + 1) * pas - 1.3), fill: color(t.code), 'data-id': s.id, role: 'button' }, g);
          el.addEventListener('click', () => ouvrir('sous', s.id));
          segEl[s.id] = el;
        });
      });
      const c = sv('g', { class: 'coeur', 'data-code': p.code }, g);
      sv('circle', { class: 'moyeu', r: hub }, c);
      const ls = lignes(p.court), large = ls.length > 1 ? 2 * Math.sqrt(hub * hub - 256) - 8 : 2 * hub - 10;
      const fs = f1(Math.min(15.5, large / (Math.max.apply(null, ls.map(l => l.length)) * 0.42)));
      ls.forEach((l, j) => sv('text', { class: 'nom', 'font-size': fs, y: f1(ls.length > 1 ? (j ? 0.89 : -0.21) * fs : 0.34 * fs) }, c, l));
      sv('circle', { class: 'halo', r: ro + 5 }, g);
      bouton(c, () => ouvrir('projet', p.code));
      projEl[p.code] = g;
      coeurEl[p.code] = c;
    });
    // Clé de lecture : un bouton par thématique, avec la place de son secteur
    const leg = document.getElementById('legende');
    THEMES.forEach((t, k) => {
      const ic = document.createElementNS(NS, 'svg');
      ic.setAttribute('viewBox', '-9 -9 18 18');
      ic.setAttribute('aria-hidden', 'true');
      sv('circle', { r: 8, fill: 'none', stroke: 'var(--line-2)', 'stroke-width': 1 }, ic);
      const pt = a => { const r = (a - 90) * Math.PI / 180; return f1(8.5 * Math.cos(r)) + ' ' + f1(8.5 * Math.sin(r)); };
      sv('path', { d: `M0 0L${pt(k * 36)}A8.5 8.5 0 0 1 ${pt(k * 36 + 36)}Z`, fill: color(t.code) }, ic);
      const b = h('button', { class: 'th', type: 'button', 'data-theme': t.code, title: t.nom, on: { click: () => filtrer(t.code) } });
      b.appendChild(ic);
      b.appendChild(document.createTextNode(COURT_T[t.code] || t.nom));
      leg.appendChild(b);
    });
  }

  // ---------- Actions ----------
  const tiroir = document.getElementById('tiroir');
  let retour = null;
  function aller(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const doux = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    el.scrollIntoView({ block: 'start', behavior: doux ? 'smooth' : 'auto' });
  }
  function cadre() {
    const sl = state.sel, redige = (sl.type === 'projet' && projBy[sl.id] && projBy[sl.id].fiche) || (sl.type === 'sous' && subBy[sl.id] && subBy[sl.id].fiche);
    const large = state.ouvert && (sl.type === 'theme' || !!redige);
    tiroir.hidden = !state.ouvert;
    tiroir.classList.toggle('large', large);
    scene.classList.toggle('ouverte', state.ouvert);
    scene.classList.toggle('large', large);
  }
  function ouvrir(type, id, ancre) {
    if (!state.ouvert) retour = document.activeElement;
    state.sel = { type: type, id: id, ancre: ancre || null };
    state.ouvert = true;
    if (type === 'theme') state.theme = id;
    cadre();
    rafraichir();
    const cible = ancre ? document.getElementById(ancre) : null;
    if (cible) cible.scrollIntoView({ block: 'center' }); else tiroir.scrollTop = 0;
  }
  function fermer() {
    if (!state.ouvert) return;
    state.ouvert = false;
    cadre();
    rafraichir();
    if (retour && document.contains(retour) && typeof retour.focus === 'function') retour.focus();
    retour = null;
  }
  function filtrer(code) {
    if (state.theme === code) {
      state.theme = null;
      if (state.ouvert && state.sel.type === 'theme') { fermer(); return; }
      rafraichir();
    } else ouvrir('theme', code);
  }
  function viser(code) { state.objectif = code; noter({ k: 'o', v: code }); rafraichir(); }
  function basculer(id) {
    const v = !state.fait.has(id);
    if (v) state.fait.add(id); else state.fait.delete(id);
    noter({ k: 't', id: id, v: v });
    rafraichir();
  }

  // ---------- Rendu ----------
  function rafraichir() {
    const route = state.objectif ? itin[state.objectif] : null;
    const selSous = state.ouvert && state.sel.type === 'sous' ? state.sel.id : null;
    const selProj = !state.ouvert ? null : (state.sel.type === 'projet' ? state.sel.id : (selSous && subBy[selSous] ? subBy[selSous].projet : null));
    PROJ.forEach(p => {
      const g = projEl[p.code];
      if (!g) return;
      const st = statutProj(p), faits = p.sous.filter(s => state.fait.has(s.id)).length;
      g.setAttribute('class', 'proj ' + st + (p.final ? ' final' : '') + (route && !route.includes(p.code) ? ' hors' : '') +
        (selProj === p.code ? ' sel' : '') + (state.objectif === p.code ? ' vise' : ''));
      coeurEl[p.code].setAttribute('aria-label', `${p.final ? 'Objet final' : 'Projet ' + numero(p)} : ${p.nom}. ${LIB[st]}, ${faits} sous-projets faits sur ${p.sous.length}.`);
      p.sous.forEach(s => {
        const fait = state.fait.has(s.id);
        segEl[s.id].setAttribute('class', 'seg' + (fait ? ' fait' : '') + (state.theme && state.theme !== s.theme ? ' estompe' : '') + (selSous === s.id ? ' sel' : ''));
        segEl[s.id].setAttribute('aria-label', `${p.court}, ${themeBy[s.theme].nom} : ${s.nom}. ${fait ? 'Fait' : 'À faire'}.`);
      });
    });
    lienEl.forEach(o => {
      const surRoute = route && !o.l.conseil && route.includes(o.l.de) && route.includes(o.l.vers);
      o.el.setAttribute('class', 'lien' + (o.l.conseil ? ' conseil' : '') + (projFait(projBy[o.l.de]) ? ' acquis' : '') + (route ? (surRoute ? ' route' : ' hors') : ''));
    });
    document.getElementById('compte').textContent = `${state.fait.size} / ${NB_SOUS} sous-projets · ${nbVues()} / ${NB_NOTIONS} notions` +
      (state.objectif ? ` · objectif : ${projBy[state.objectif].nom.toLowerCase()}` : '');
    document.querySelectorAll('#legende [data-theme]').forEach(b => b.setAttribute('aria-pressed', String(b.getAttribute('data-theme') === state.theme)));
    if (state.ouvert) fiche();
  }

  function coche(s) {
    const st = statut(s);
    return h('button', { class: 'coche', type: 'button',
      style: `border-color:${st === 'fait' ? 'transparent' : color(s.theme)};background:${st === 'fait' ? color(s.theme) : 'transparent'};opacity:${st === 'verrou' ? .4 : 1}`,
      'aria-label': (st === 'fait' ? 'Marquer comme non fait : ' : 'Marquer comme fait : ') + s.nom,
      on: { click: () => basculer(s.id) } });
  }
  function listeSous(p) {
    return h('ul', { class: 'sous' }, p.sous.map(s => h('li', null, [
      coche(s), h('span', { class: 'code', text: s.theme }),
      h('button', { class: 'lien-t', type: 'button', text: s.nom, on: { click: () => ouvrir('sous', s.id) } })
    ])));
  }
  function liensProjets(codes) {
    if (!codes.length) return [document.createTextNode('aucun')];
    const out = [];
    codes.forEach((c, i) => {
      if (i) out.push(document.createTextNode(', '));
      out.push(h('button', { class: 'lien-t', type: 'button', text: projBy[c].nom.toLowerCase(), on: { click: () => ouvrir('projet', c) } }));
    });
    return out;
  }
  const point = code => h('i', { style: 'background:' + color(code) });

  function fiche() {
    const box = document.getElementById('fiche');
    box.textContent = '';
    const s = state.sel;
    if (s.type === 'sous' && subBy[s.id]) ficheSous(box, subBy[s.id]);
    else if (s.type === 'theme' && themeBy[s.id]) ficheTheme(box, themeBy[s.id]);
    else if (s.type === 'progression') ficheProgression(box);
    else ficheProjet(box, projBy[s.id] || TRONC[0]);
  }

  // ---------- Fiches rédigées ----------
  // Texte courant avec **gras**, [[renvoi]] vers un sous-projet, un projet ou une notion, et [texte](adresse).
  function renvoi(ref, p) {
    const s = p && p.sous.find(x => x.nom === ref);
    if (s) return h('button', { class: 'renvoi', type: 'button', text: ref, on: { click: () => ouvrir('sous', s.id) } });
    if (notionBy[ref]) return h('button', { class: 'code lien-code', type: 'button', text: ref, title: notionBy[ref].nom, on: { click: () => ouvrir('theme', themeDe[ref], 'n-' + ref) } });
    const q = PROJ.find(x => x.nom === ref);
    if (q) return h('button', { class: 'renvoi', type: 'button', text: ref, on: { click: () => ouvrir('projet', q.code) } });
    return document.createTextNode(ref);
  }
  function enLigne(txt, p) {
    const out = [], re = /\*\*(.+?)\*\*|\[\[(.+?)\]\]|\[([^\]]+)\]\((https?:[^)\s]+)\)/g;
    let i = 0, m;
    while ((m = re.exec(txt))) {
      if (m.index > i) out.push(document.createTextNode(txt.slice(i, m.index)));
      if (m[1]) out.push(h('strong', { text: m[1] }));
      else if (m[2]) out.push(renvoi(m[2], p));
      else out.push(h('a', { href: m[4], target: '_blank', rel: 'noopener noreferrer', text: m[3] }));
      i = re.lastIndex;
    }
    if (i < txt.length) out.push(document.createTextNode(txt.slice(i)));
    return out;
  }
  // Une section dont le titre figure dans « propres » est rendue par l'application (liste des sous-projets, notions).
  function sections(box, fiche, p, propres) {
    fiche.forEach(sec => {
      box.appendChild(h('h3', { text: sec.titre }));
      if (propres[sec.titre]) { propres[sec.titre](box); return; }
      const corps = h('div', { class: 'corps' });
      sec.blocs.forEach(b => {
        if (b.k === 'h') corps.appendChild(h('h4', { text: b.t }));
        else if (b.k === 'p') corps.appendChild(h('p', null, enLigne(b.t, p)));
        else if (b.k === 'note') corps.appendChild(h('div', { class: 'note' }, b.l.map(t => h('p', null, enLigne(t, p)))));
        else corps.appendChild(h(b.k === 'ol' ? 'ol' : 'ul', { class: b.k === 'ol' ? 'etapes' : (b.k === 'cases' ? 'cases' : null) },
          b.l.map(t => h('li', null, [h('span', null, enLigne(t, p))]))));
      });
      box.appendChild(corps);
    });
  }
  function notionsDeSous(s) {
    return h('ul', { class: 'notions' }, s.notions.map(n => {
      const ailleurs = [];
      where[n].forEach(id => { const c = projBy[subBy[id].projet].court; if (id !== s.id && !ailleurs.includes(c)) ailleurs.push(c); });
      return h('li', null, [
        h('button', { class: 'code lien-code', type: 'button', text: n, title: 'Lire cette notion dans sa thématique', on: { click: () => ouvrir('theme', themeDe[n], 'n-' + n) } }),
        h('strong', { text: notionBy[n].nom }),
        notionBy[n].desc ? h('p', { class: 'nd', text: notionBy[n].desc }) : null,
        h('small', { text: ailleurs.length ? 'Reprise dans : ' + ailleurs.join(', ') : 'Reprise dans un autre sous-projet de ce projet' })]);
    }));
  }
  function ficheSousRedigee(box, s) {
    const p = projBy[s.projet], st = statut(s), t = themeBy[s.theme];
    const w = h('div', { class: 'lecture', style: '--t:' + color(t.code) });
    w.appendChild(h('span', { class: 'filet' }));
    w.appendChild(h('p', { class: 'sur' }, [point(t.code),
      h('button', { type: 'button', text: t.nom, on: { click: () => ouvrir('theme', t.code) } }), '·',
      h('button', { type: 'button', text: p.nom, on: { click: () => ouvrir('projet', p.code) } })]));
    w.appendChild(h('h2', { text: s.nom }));
    w.appendChild(h('p', { class: 'chapo', text: s.desc }));
    w.appendChild(h('span', { class: 'etat ' + st, text: LIB[st] }));
    if (st === 'verrou') {
      const manque = p.needs.filter(n => !projFait(projBy[n]));
      w.appendChild(h('span', { class: 'note-v' }, [document.createTextNode('À terminer d\'abord : ')].concat(liensProjets(manque))));
    }
    w.appendChild(h('div', { class: 'actions' }, [
      h('button', { class: 'btn' + (st === 'fait' ? ' sec' : ''), type: 'button', text: st === 'fait' ? 'Marquer comme non fait' : 'Marquer comme fait', on: { click: () => basculer(s.id) } }),
      h('button', { class: 'btn sec', type: 'button', text: 'Voir le projet', on: { click: () => ouvrir('projet', p.code) } })
    ]));
    let vu = false;
    sections(w, s.fiche, p, { 'Notions travaillées': b => { vu = true; b.appendChild(notionsDeSous(s)); } });
    if (!vu) { w.appendChild(h('h3', { text: 'Notions travaillées' })); w.appendChild(notionsDeSous(s)); }
    box.appendChild(w);
  }
  function ficheProjetRedigee(box, p) {
    const st = statutProj(p);
    const w = h('div', { class: 'lecture' });
    w.appendChild(h('p', { class: 'sur', text: p.final ? 'Objet final' : `Projet ${numero(p)} · niveau ${p.niveau}` }));
    w.appendChild(h('h2', { text: p.nom }));
    w.appendChild(h('p', { class: 'chapo', text: p.pitch }));
    w.appendChild(h('span', { class: 'etat ' + st, text: LIB[st] }));
    const meta = h('dl', { class: 'meta' }, [h('dt', { text: 'Prérequis' }), h('dd', null, liensProjets(p.needs))]);
    (p.conseille || []).forEach(c => {
      meta.appendChild(h('dt', { text: 'Conseillé avant' }));
      meta.appendChild(h('dd', null, liensProjets([c.code]).concat([document.createTextNode('. ' + c.motif)])));
    });
    meta.appendChild(h('dt', { text: 'Durée' }));
    meta.appendChild(h('dd', { text: `${p.we[0]} à ${p.we[1]} week-ends` }));
    meta.appendChild(h('dt', { text: 'Sous-projets' }));
    meta.appendChild(h('dd', { text: `${p.sous.length}, un par thématique au moins` }));
    w.appendChild(meta);
    const titres = p.fiche.map(x => x.titre);
    sections(w, p.fiche, p, { 'Sous-projets': b => b.appendChild(listeSous(p)) });
    if (!titres.includes('Essais de sortie')) {
      w.appendChild(h('h3', { text: 'Essais de sortie' }));
      w.appendChild(h('ul', { class: 'essais' }, p.essais.map(e => h('li', { text: e }))));
    }
    if (!titres.includes('Sous-projets')) { w.appendChild(h('h3', { text: 'Sous-projets' })); w.appendChild(listeSous(p)); }
    box.appendChild(w);
  }

  function ficheSous(box, s) {
    if (s.fiche) { ficheSousRedigee(box, s); return; }
    const p = projBy[s.projet], st = statut(s), t = themeBy[s.theme];
    box.appendChild(h('p', { class: 'sur' }, [point(t.code),
      h('button', { type: 'button', text: t.nom, on: { click: () => ouvrir('theme', t.code) } }), '·',
      h('button', { type: 'button', text: p.nom, on: { click: () => ouvrir('projet', p.code) } })]));
    box.appendChild(h('h2', { text: s.nom }));
    box.appendChild(h('p', { text: s.desc }));
    box.appendChild(h('span', { class: 'etat ' + st, text: LIB[st] }));
    if (st === 'verrou') {
      const manque = p.needs.filter(n => !projFait(projBy[n]));
      box.appendChild(h('span', { class: 'note' }, [document.createTextNode('À terminer d\'abord : ')].concat(liensProjets(manque))));
    }
    box.appendChild(h('div', { class: 'actions' }, [
      h('button', { class: 'btn' + (st === 'fait' ? ' sec' : ''), type: 'button', text: st === 'fait' ? 'Marquer comme non fait' : 'Marquer comme fait', on: { click: () => basculer(s.id) } }),
      h('button', { class: 'btn sec', type: 'button', text: 'Voir le projet', on: { click: () => ouvrir('projet', p.code) } })
    ]));
    box.appendChild(h('h3', { text: 'Notions travaillées' }));
    box.appendChild(h('ul', { class: 'notions' }, s.notions.map(n => {
      const ailleurs = [];
      where[n].forEach(id => { const c = projBy[subBy[id].projet].court; if (id !== s.id && !ailleurs.includes(c)) ailleurs.push(c); });
      const th = themeDe[n];
      return h('li', null, [
        h('button', { class: 'code lien-code', type: 'button', text: n, title: 'Lire cette notion dans sa thématique', on: { click: () => ouvrir('theme', th, 'n-' + n) } }),
        h('strong', { text: notionBy[n].nom }),
        notionBy[n].desc ? h('p', { class: 'nd', text: notionBy[n].desc }) : null,
        h('small', { text: ailleurs.length ? 'Reprise dans : ' + ailleurs.join(', ') : 'Reprise dans un autre sous-projet de ce projet' })]);
    })));
  }

  function ficheProjet(box, p) {
    if (p.fiche) { ficheProjetRedigee(box, p); return; }
    const route = itin[p.code], st = statutProj(p), d = dureeDe(route);
    box.appendChild(h('p', { class: 'sur', text: p.final ? 'Objet final' : `Projet ${numero(p)} · niveau ${p.niveau}` }));
    box.appendChild(h('h2', { text: p.nom }));
    box.appendChild(h('p', { text: p.pitch }));
    box.appendChild(h('span', { class: 'etat ' + st, text: LIB[st] }));
    const meta = h('dl', { class: 'meta' }, [h('dt', { text: 'Prérequis' }), h('dd', null, liensProjets(p.needs))]);
    (p.conseille || []).forEach(c => {
      meta.appendChild(h('dt', { text: 'Conseillé avant' }));
      meta.appendChild(h('dd', null, liensProjets([c.code]).concat([document.createTextNode('. ' + c.motif)])));
    });
    meta.appendChild(h('dt', { text: 'Durée' }));
    meta.appendChild(h('dd', { text: `${p.we[0]} à ${p.we[1]} week-ends` }));
    meta.appendChild(h('dt', { text: 'Matériel' }));
    meta.appendChild(h('dd', { text: p.materiel }));
    if (p.final) {
      meta.appendChild(h('dt', { text: 'Itinéraire' }));
      meta.appendChild(h('dd', { text: `${route.length} projets, ${d[0]} à ${d[1]} week-ends, ${notionsDe(route).size} notions sur ${NB_NOTIONS}` }));
    }
    box.appendChild(meta);
    if (p.final) {
      const vise = state.objectif === p.code;
      box.appendChild(h('div', { class: 'actions' }, [h('button', { class: 'btn' + (vise ? ' sec' : ''), type: 'button',
        text: vise ? 'Ne plus viser cet objet' : 'Viser cet objet', on: { click: () => viser(vise ? null : p.code) } })]));
    }
    box.appendChild(h('h3', { text: 'Essais de sortie' }));
    box.appendChild(h('ul', { class: 'essais' }, p.essais.map(e => h('li', { text: e }))));
    box.appendChild(h('h3', { text: p.final ? 'Sous-projets propres à cet objet' : 'Sous-projets' }));
    box.appendChild(listeSous(p));
  }

  const NOMBRES = ['', 'Un', 'Deux', 'Trois', 'Quatre', 'Cinq', 'Six', 'Sept', 'Huit', 'Neuf', 'Dix', 'Onze', 'Douze'];
  function ficheTheme(box, t) {
    const k = THEMES.indexOf(t), nb = t.competences.length;
    const w = h('div', { class: 'theme', style: '--t:' + color(t.code) });
    w.appendChild(h('span', { class: 'filet' }));
    w.appendChild(h('p', { class: 'sur', text: `Thématique ${k + 1} sur ${THEMES.length}` }));
    w.appendChild(h('h2', { text: t.nom }));
    w.appendChild(h('p', { class: 'chapo', text: t.perimetre + '.' }));
    if (t.presentation && t.presentation.length) w.appendChild(h('div', { class: 'intro' }, t.presentation.map(x => h('p', { text: x }))));
    w.appendChild(h('nav', { class: 'som', 'aria-label': 'Concepts de la thématique' }, [
      h('h3', { text: (NOMBRES[nb] || String(nb)) + ' concepts' }),
      h('ol', null, t.competences.map((c, i) => h('li', null, [h('button', { type: 'button', on: { click: () => aller('c-' + c.code) } }, [
        h('span', { class: 'pastille', text: String(i + 1) }), h('span', { class: 't', text: c.nom }),
        h('span', { class: 'n', text: c.notions.length + ' notions' })])])))
    ]));
    t.competences.forEach((c, i) => {
      const sec = h('section', { class: 'concept', id: 'c-' + c.code }, [
        h('header', null, [h('span', { class: 'pastille', text: String(i + 1) }), h('h3', { text: c.nom })]),
        c.desc ? h('p', { class: 'c-desc', text: c.desc }) : null
      ]);
      c.notions.forEach(n => {
        const id = 'n-' + n.code;
        sec.appendChild(h('div', { class: 'notion' + (state.sel.ancre === id ? ' cible' : ''), id: id }, [
          h('span', { class: 'code', text: n.code }),
          h('div', null, [
            h('h4', { text: n.nom }),
            n.desc ? h('p', { text: n.desc }) : null,
            h('div', { class: 'ou' }, [h('span', { class: 'lab', text: 'Travaillée dans' })].concat(where[n.code].map(sid =>
              h('button', { type: 'button', class: state.fait.has(sid) ? 'fait' : '', text: projBy[subBy[sid].projet].court,
                title: subBy[sid].nom, on: { click: () => ouvrir('sous', sid) } }))))
          ])
        ]));
      });
      w.appendChild(sec);
    });
    box.appendChild(w);
  }

  function ficheProgression(box) {
    const route = state.objectif ? itin[state.objectif] : null, codes = route || TRONC.map(p => p.code);
    const d = dureeDe(codes), sous = codes.reduce((a, c) => a.concat(projBy[c].sous), []), faits = sous.filter(s => state.fait.has(s.id)).length;
    box.appendChild(h('p', { class: 'sur', text: 'Vue d\'ensemble' }));
    box.appendChild(h('h2', { text: 'Progression' }));
    box.appendChild(h('p', { text: `${state.fait.size} sous-projets faits sur ${NB_SOUS}, ${nbVues()} notions travaillées sur ${NB_NOTIONS}.` }));
    box.appendChild(h('h3', { text: 'Objectif' }));
    const chips = h('div', { class: 'chips' }, [h('button', { class: 'chip', type: 'button', 'aria-pressed': String(!state.objectif), text: 'Tout le tronc', on: { click: () => viser(null) } })]);
    FINALS.forEach(p => chips.appendChild(h('button', { class: 'chip', type: 'button', 'aria-pressed': String(state.objectif === p.code), text: p.nom, on: { click: () => viser(p.code) } })));
    box.appendChild(chips);
    box.appendChild(h('p', { style: 'margin-top:12px', text: (route ? `Itinéraire vers ${projBy[state.objectif].nom.toLowerCase()} : ` : 'Tronc complet : ') +
      `${codes.length} projets, ${d[0]} à ${d[1]} week-ends, ${notionsDe(codes).size} notions sur ${NB_NOTIONS}. ${faits} sous-projets faits sur ${sous.length}.` }));
    box.appendChild(h('h3', { text: 'Notions travaillées par thématique' }));
    box.appendChild(h('ul', { class: 'jauges' }, THEMES.map(t => {
      const toutes = t.competences.reduce((a, c) => a.concat(c.notions), []), vues = toutes.filter(n => notionVue(n.code)).length;
      return h('li', null, [
        h('button', { class: 'nom', type: 'button', on: { click: () => ouvrir('theme', t.code) } }, [point(t.code), t.nom]),
        h('span', { class: 'val', text: `${vues} / ${toutes.length}` }),
        h('span', { class: 'piste' }, [h('i', { style: `width:${Math.round(100 * vues / toutes.length)}%;background:${color(t.code)}` })])
      ]);
    })));
    box.appendChild(h('p', { class: 'note', style: 'margin-top:14px', text: MSG[syncEtat] }));
  }

  // ---------- Déplacement et zoom ----------
  const poserVue = () => svg.setAttribute('viewBox', `${f1(vue.x)} ${f1(vue.y)} ${f1(vue.w)} ${f1(vue.h)}`);
  function versSvg(cx, cy) {
    const m = svg.getScreenCTM();
    if (!m) return { x: vue.x + vue.w / 2, y: vue.y + vue.h / 2 };
    return new DOMPoint(cx, cy).matrixTransform(m.inverse());
  }
  function largeur(w, px, py) {
    const nw = Math.min(VUE0.w * 1.4, Math.max(VUE0.w / 7, w)), k = nw / vue.w;
    vue = { x: px - (px - vue.x) * k, y: py - (py - vue.y) * k, w: nw, h: vue.h * k };
    poserVue();
  }
  const zoomer = f => largeur(vue.w * f, vue.x + vue.w / 2, vue.y + vue.h / 2);
  function toutVoir() { vue = Object.assign({}, VUE0); poserVue(); }
  const ptrs = new Map();
  let glisse = null, aGlisse = false, pince = null;
  const bulle = document.getElementById('bulle');
  svg.addEventListener('pointerdown', ev => {
    if (ev.button) return;
    ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (ptrs.size === 1) { glisse = { x: ev.clientX, y: ev.clientY, vx: vue.x, vy: vue.y, actif: false }; aGlisse = false; }
    else if (ptrs.size === 2) { const p = Array.from(ptrs.values()); pince = { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1, w: vue.w }; aGlisse = true; }
  });
  svg.addEventListener('pointermove', ev => {
    if (!ptrs.has(ev.pointerId)) { survol(ev); return; }
    ptrs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (ptrs.size === 2 && pince) {
      const p = Array.from(ptrs.values()), d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1, c = versSvg((p[0].x + p[1].x) / 2, (p[0].y + p[1].y) / 2);
      largeur(pince.w * pince.d / d, c.x, c.y);
      return;
    }
    if (!glisse) return;
    const dx = ev.clientX - glisse.x, dy = ev.clientY - glisse.y;
    if (!glisse.actif) {
      if (Math.hypot(dx, dy) < 5) return;
      glisse.actif = true; aGlisse = true;
      try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* capture refusée */ }
      svg.classList.add('glisse');
      bulle.hidden = true;
    }
    const m = svg.getScreenCTM(), k = m ? m.a : 1;
    vue.x = glisse.vx - dx / k; vue.y = glisse.vy - dy / k;
    poserVue();
  });
  function finPointeur(ev) {
    ptrs.delete(ev.pointerId);
    if (ptrs.size < 2) pince = null;
    if (ptrs.size === 0) { glisse = null; svg.classList.remove('glisse'); }
    else { const p = Array.from(ptrs.values())[0]; glisse = { x: p.x, y: p.y, vx: vue.x, vy: vue.y, actif: true }; }
  }
  svg.addEventListener('pointerup', finPointeur);
  svg.addEventListener('pointercancel', finPointeur);
  svg.addEventListener('click', ev => { if (aGlisse) { ev.stopPropagation(); ev.preventDefault(); aGlisse = false; } }, true);
  svg.addEventListener('wheel', ev => {
    ev.preventDefault();
    const p = versSvg(ev.clientX, ev.clientY);
    largeur(vue.w * Math.exp(ev.deltaY * (ev.ctrlKey ? 0.01 : 0.0016)), p.x, p.y);
  }, { passive: false });
  function survol(ev) {
    if (ev.pointerType === 'touch') return;
    const el = ev.target && ev.target.closest ? ev.target.closest('[data-id],[data-code]') : null;
    if (!el) { bulle.hidden = true; return; }
    const id = el.getAttribute('data-id');
    if (id) { const s = subBy[id]; bulle.textContent = `${themeBy[s.theme].nom} · ${s.nom} (${state.fait.has(id) ? 'fait' : 'à faire'})`; }
    else { const p = projBy[el.getAttribute('data-code')]; bulle.textContent = `${p.nom} · ${p.sous.filter(s => state.fait.has(s.id)).length} / ${p.sous.length} sous-projets · ${p.we[0]} à ${p.we[1]} week-ends`; }
    bulle.hidden = false;
    const r = scene.getBoundingClientRect();
    const x = Math.min(ev.clientX - r.left + 14, r.width - bulle.offsetWidth - 8), y = Math.min(ev.clientY - r.top + 18, r.height - bulle.offsetHeight - 8);
    bulle.style.transform = `translate(${Math.max(8, x)}px,${Math.max(8, y)}px)`;
  }
  svg.addEventListener('pointerleave', () => { bulle.hidden = true; });
  document.getElementById('z-plus').addEventListener('click', () => zoomer(1 / 1.3));
  document.getElementById('z-moins').addEventListener('click', () => zoomer(1.3));
  document.getElementById('z-tout').addEventListener('click', toutVoir);
  document.getElementById('fermer').addEventListener('click', fermer);
  document.getElementById('b-prog').addEventListener('click', () => {
    if (state.ouvert && state.sel.type === 'progression') fermer(); else ouvrir('progression', null);
  });
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape') { fermer(); return; }
    const t = ev.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || tiroir.contains(t))) return;
    if (ev.key === '+' || ev.key === '=') zoomer(1 / 1.3);
    else if (ev.key === '-') zoomer(1.3);
    else if (ev.key === '0') toutVoir();
  });

  // ---------- Enregistrement ----------
  // Format 2 : les projets ont été renumérotés. Une progression au format 1 est convertie à la lecture.
  const CLE = 'parcours-robotique-progression';
  const ANCIEN = { V1: ['V1', 'V2'], V2: ['V3'], V3: ['V4'], V4: ['V6'], V5: ['V7'], V6: ['V8'], V7: ['V9'], V8: ['V10'], V9: ['V11'] };
  function convertir(ids) {
    const out = [];
    ids.forEach(id => {
      if (typeof id !== 'string') return;
      const i = id.indexOf('.'), pc = id.slice(0, i), th = id.slice(i + 1).replace(/\d+$/, '');
      if (ANCIEN[pc]) ANCIEN[pc].forEach(np => projBy[np] && projBy[np].sous.forEach(s => { if (s.theme === th) out.push(s.id); }));
      else if (subBy[id]) out.push(id);
    });
    return out;
  }
  const serie = () => ({ v: 2, fait: Array.from(state.fait).sort(), objectif: state.objectif, maj: new Date().toISOString() });
  function appliquer(d) {
    if (!d || typeof d !== 'object') return;
    if (Array.isArray(d.fait)) state.fait = new Set((d.v === 2 ? d.fait : convertir(d.fait)).filter(id => typeof id === 'string' && subBy[id]));
    state.objectif = (typeof d.objectif === 'string' && projBy[d.objectif] && projBy[d.objectif].final) ? d.objectif : null;
  }
  function rejouer(op) {
    if (op.k === 'o') state.objectif = op.v;
    else if (op.v) state.fait.add(op.id); else state.fait.delete(op.id);
  }
  const MSG = {
    local: 'Progression gardée dans ce navigateur seulement.',
    attente: 'Chargement de la progression enregistrée…',
    retard: 'La progression enregistrée est injoignable pour l\'instant ; l\'affichage peut être en retard.',
    page: 'Progression enregistrée avec cette page.',
    erreur: 'L\'enregistrement a échoué ; la progression reste dans ce navigateur.'
  };
  const ALERTE = { retard: 'Progression enregistrée injoignable', erreur: 'Enregistrement en échec' };
  let syncEtat = 'local';
  function sync(k) {
    syncEtat = k;
    const el = document.getElementById('sync');
    el.textContent = ALERTE[k] || '';
    el.hidden = !ALERTE[k];
    if (state.ouvert && state.sel.type === 'progression') fiche();
  }
  let ref = null, pret = false, ecrit = false, sale = false;
  const avant = [];
  function local() { try { localStorage.setItem(CLE, JSON.stringify(serie())); } catch (e) { /* stockage indisponible */ } }
  function noter(op) {
    local();
    if (!ref) return;
    if (!pret) { avant.push(op); return; }
    sale = true;
    vider();
  }
  function vider() {
    if (!ref || !pret || ecrit || !sale) return;
    ecrit = true; sale = false;
    ref.set(serie()).then(() => { ecrit = false; sync('page'); vider(); }, () => { ecrit = false; sync('erreur'); });
  }
  async function brancher() {
    let db = null;
    try { db = (window.claude && typeof window.claude.use === 'function') ? await window.claude.use('db') : null; } catch (e) { db = null; }
    if (!db) { sync('local'); return; }
    try { ref = db.doc('parcours/progression'); } catch (e) { ref = null; sync('local'); return; }
    sync('attente');
    const delai = setTimeout(() => { if (!pret) sync('retard'); }, 10000);
    ref.onSnapshot(snap => {
      const m = snap.metadata || {};
      if (m.hasPendingWrites || ecrit) return;
      if (m.fromCache) {
        if (!pret && snap.exists && !avant.length) { appliquer(snap.data()); rafraichir(); }
        return;
      }
      clearTimeout(delai);
      const premier = !pret;
      pret = true;
      if (snap.exists) appliquer(snap.data());
      if (premier && avant.length) { avant.forEach(rejouer); avant.length = 0; sale = true; }
      sync('page');
      local();
      rafraichir();
      vider();
    }, () => { clearTimeout(delai); ref = null; sync('local'); });
  }

  // ---------- Démarrage ----------
  function demarrer(repris) {
    try { appliquer(JSON.parse(localStorage.getItem(CLE) || 'null')); } catch (e) { /* stockage indisponible */ }
    construire();
    const r = scene.getBoundingClientRect();
    if (r.width && r.height && r.width / r.height < 1.1) vue = { x: VUE0.x, y: VUE0.y, w: VUE0.h * r.width / r.height, h: VUE0.h };
    if (repris && typeof repris === 'object') {
      const v = repris.vue;
      if (v && [v.x, v.y, v.w, v.h].every(n => typeof n === 'number' && isFinite(n)) && v.w > 0 && v.h > 0) vue = { x: v.x, y: v.y, w: v.w, h: v.h };
      if (repris.theme && themeBy[repris.theme]) state.theme = repris.theme;
      const s = repris.sel;
      if (repris.ouvert && s && (s.type === 'progression' || subBy[s.id] || projBy[s.id] || themeBy[s.id])) {
        state.sel = { type: s.type, id: s.id, ancre: null }; state.ouvert = true; cadre();
      }
    }
    poserVue();
    rafraichir();
    brancher();
  }
  const chaud = window.claude && window.claude.hot;
  if (chaud && typeof chaud.snapshot === 'function') chaud.snapshot(() => ({ sel: state.sel, ouvert: state.ouvert, theme: state.theme, vue: vue }));
  if (chaud && typeof chaud.ready === 'function') chaud.ready(demarrer);
  else demarrer(chaud && chaud.data ? chaud.data : {});
})();
