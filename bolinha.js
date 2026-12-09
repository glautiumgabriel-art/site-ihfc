(() => {
  'use strict';
  const $ = (selector, from = document) => from.querySelector(selector);
  const wa = 'a[href*="wa.me/5573981507715"]';
  const routes = {
    agendar: [wa, 'Por aqui você começa o agendamento.'],
    areas: ['.area', 'Toque numa área e veja os procedimentos.'],
    clinica: ['.clinic__ph', 'Espie a fachada da nossa clínica.'],
    equipe: ['.team__grid > *', 'Conheça quem faz parte da equipe.'],
    'dr-glautium': [wa, 'Quer conversar com a equipe? Comece aqui.'],
    duvidas: ['.question__q', 'Toque numa pergunta para abrir a resposta.'],
    contato: [wa, 'Toque aqui para conversar no WhatsApp.']
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const root = document.createElement('aside');
  const ring = document.createElement('div');
  ring.className = 'iris-ring'; ring.hidden = true; ring.setAttribute('aria-hidden', 'true');
  root.id = 'iris'; root.setAttribute('aria-label', 'Íris, guia de navegação');
  root.innerHTML = `
    <button type="button" class="iris-orb" aria-label="Íris: atalhos de navegação" aria-controls="iris-chips" aria-expanded="false"><span class="iris-skin" aria-hidden="true"><span class="iris-face"><i class="iris-eye"></i><i class="iris-eye"></i><i class="iris-mouth"></i></span></span></button>
    <button type="button" class="iris-close" aria-label="Fechar guia">×</button>
    <button type="button" class="iris-reopen" aria-label="Reabrir guia Íris" hidden>?</button>
    <div class="iris-note" hidden><div role="status" aria-atomic="true"><b>Íris · guia IHFC</b><span></span></div><button type="button" aria-label="Fechar guia">×</button></div>
    <div class="iris-chips" id="iris-chips" aria-label="Atalhos" hidden><b>Por onde vamos?</b>
      <button type="button" data-to="contato">Tirar dúvida no WhatsApp</button>
      <button type="button" data-to="areas">Ver procedimentos</button>
      <button type="button" data-to="equipe">Conhecer a equipe</button>
      <button type="button" data-to="agendar">Como agendar</button>
    </div>`;
  document.body.append(ring, root);
  const orb = $('.iris-orb', root), close = $('.iris-close', root), reopen = $('.iris-reopen', root);
  const note = $('.iris-note', root), chips = $('.iris-chips', root);
  const sections = Object.keys(routes).map(id => document.getElementById(id)).filter(Boolean);
  const seen = new Set();
  const overlap = (a,b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  let target, moving, tipTimer, idleTimer, frame, pending, closed = false, requested = '', hover = false;
  const menu = () => $('.nav [aria-expanded="true"], .nav.is-open, dialog[open]');
  const blocked = () => closed || !chips.hidden || root.hidden;
  const mood = () => { root.dataset.mood = hover ? 'happy' : 'neutral'; };
  function dock() {
    root.style.left = root.style.top = root.style.bottom = '';
    root.style.right = '';
    root.style.transform = '';
    const base = root.getBoundingClientRect();
    const corner = $('.hero__corner--r');
    if (corner && overlap(base,corner.getBoundingClientRect())) root.style.bottom = 'calc(var(--rest) + 35px)';
    for (const link of document.querySelectorAll('a[href*="wa.me"]')) {
      if (getComputedStyle(link).position !== 'fixed' && !link.closest('.whatsapp-float,.wa-float')) continue;
      const r = link.getBoundingClientRect();
      if (r.width && overlap(base, r)) root.style.right = `${innerWidth - r.left + 14}px`;
    }
  }
  function clearTip() {
    clearTimeout(tipTimer); note.hidden = ring.hidden = true;
    target = null; delete root.dataset.travel;
    moving?.cancel(); moving = null;
    dock();
  }
  function setChips(open) {
    chips.hidden = !open;
    root.toggleAttribute('data-chips', open);
    orb.setAttribute('aria-expanded', String(open));
    chips.style.transform = '';
    if (open) { clearTip(); $('.iris-chips button', root).focus({preventScroll:true}); evitaConversao(); }
  }
  // 09/12: painel aberto nunca cobre botão de conversão (WhatsApp / Agendar); sobe o painel acima dele
  function evitaConversao() {
    const pr = chips.getBoundingClientRect();
    const alvos = [...document.querySelectorAll('a[href*="wa.me"], a, button')].filter(a => !root.contains(a) && /wa\.me|agend/i.test((a.getAttribute('href') || '') + ' ' + a.textContent));
    let sobe = 0;
    for (const a of alvos) { const r = a.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
      if (r.left < pr.right && r.right > pr.left && r.top < pr.bottom + sobe * 0 && r.bottom > pr.top) sobe = Math.max(sobe, pr.bottom - r.top + 10); }
    if (sobe && pr.top - sobe > 8) chips.style.transform = `translateY(${-sobe}px)`;
  }
  const storageKey = 'ihfc.iris.minimized';
  function minimize(value, focus) {
    closed = value; requested = ''; setChips(false); clearTip();
    reopen.hidden = !value; orb.hidden = close.hidden = value;
    try { sessionStorage.setItem(storageKey, value ? '1' : '0'); } catch {}
    if (focus) (value ? reopen : orb).focus({preventScroll:true});
  }
  try { if (sessionStorage.getItem(storageKey) === '1') minimize(true, false); } catch {}
  root.querySelectorAll('[aria-label="Fechar guia"]').forEach(button => button.addEventListener('click', () => minimize(true,true)));
  reopen.addEventListener('click', () => { minimize(false,true); setChips(true); });
  orb.addEventListener('click', () => setChips(chips.hidden));
  root.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!chips.hidden) {setChips(false); orb.focus({preventScroll:true});}
    else minimize(true,true);
  });
  function label(text) {
    note.hidden = false; $('span', note).textContent = text;
    clearTimeout(tipTimer); tipTimer = setTimeout(clearTip, 7000);
  }
  function place(fly) {
    if (!target) return;
    const r = target.getBoundingClientRect();
    const w = innerWidth, h = innerHeight, s = root.offsetWidth, gap = 19;
    const clamp = (n,min,max) => Math.max(min, Math.min(max,n));
    if (r.bottom < 74 || r.top > h - 12) return clearTip();
    const y0 = clamp(r.top + (r.height - s)/2, 72, h-s-20);
    const x0 = clamp(r.right-s, 20, w-s-20);
    const group = target.closest(w < 600 ? '.final__inner' : '.final__btns');
    const safe = group?.getBoundingClientRect() || r;
    const options = [[safe.right+gap,y0],[safe.left-s-gap,y0],[x0,safe.bottom+gap],[x0,safe.top-s-gap]];
    const [x,y] = options.find(([a,b]) => a >= 14 && a+s <= w-14 && b >= 68 && b+s <= h-14) || [w-s-20,h-s-20];
    // If there is no room anywhere, leave the body out of the target's way.
    const body = {left:x,top:y,right:x+s,bottom:y+s};
    if (overlap(body,r)) return clearTip();
    const old = root.getBoundingClientRect();
    moving?.cancel(); moving = null;
    Object.assign(root.style,{left:`${x}px`,top:`${y}px`,right:'auto'});
    const noteW = note.offsetWidth, noteH = note.offsetHeight;
    const left = clamp(x > safe.right && x+noteW < w-12 ? x : x+s-noteW,12,w-noteW-12);
    note.style.right = `${x+s-left-noteW}px`;
    const fits = b => b >= 58 && b+noteH <= h-8 && !overlap({left,right:left+noteW,top:b,bottom:b+noteH},safe);
    const above = fits(y-12-noteH), below = fits(y+s+12);
    root.dataset.noteSide = above ? 'above' : 'below';
    note.style.visibility = above || below ? '' : 'hidden';
    Object.assign(ring.style,{left:`${r.left-4}px`,top:`${r.top-4}px`,width:`${r.width+8}px`,height:`${r.height+8}px`,borderRadius:getComputedStyle(target).borderRadius || '14px'});
    ring.hidden = false;
    if (fly && !reduced.matches) {
      const dx = old.left-x, dy = old.top-y;
      moving = root.animate([
        {transform:`translate(${dx}px,${dy}px)`},
        {transform:`translate(${dx*.47}px,${dy*.47-64}px)`,offset:.48},
        {transform:'translate(0,0)'}
      ], {duration:820,easing:'cubic-bezier(.18,.72,.24,1)'});
      root.dataset.travel = '';
      moving.onfinish = () => { moving = null; delete root.dataset.travel; schedule(); };
    } else delete root.dataset.travel;
  }
  function point(section) {
    const [selector,text] = routes[section.id];
    target = $(selector,section);
    if (!target) return;
    note.style.visibility = ''; label(text); place(true);
  }
  function refresh() {
    frame = 0; root.hidden = Boolean(menu());
    if (root.hidden) { clearTip(); return; }
    if (blocked()) return;
    const start = 76, end = innerHeight - 16;
    const active = sections.find(s => {
      if (requested && s.id !== requested) return false;
      const r = s.getBoundingClientRect();
      const a = $(routes[s.id][0],s)?.getBoundingClientRect();
      return r.top < innerHeight*.58 && r.bottom > start && a && a.top >= start && a.bottom <= end &&
        (!requested || Math.abs((a.top+a.bottom)/2-innerHeight/2) < 38);
    });
    if (active && (requested || !seen.has(active.id))) {
      seen.add(active.id); requested = ''; point(active);
    } else if (target && !moving) place(false);
    else if (!target) dock();
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(refresh); }
  const observer = new IntersectionObserver(schedule,{threshold:[0,.15,.4,.65,1]});
  sections.forEach(s => observer.observe(s));
  new MutationObserver(schedule).observe($('.nav') || document.body,{attributes:true,subtree:true,attributeFilter:['class','aria-expanded','open']});
  addEventListener('scroll', schedule,{passive:true});
  addEventListener('resize',schedule); reduced.addEventListener('change',() => { if (target) place(false); });
  chips.addEventListener('click', e => {
    const id = e.target.closest('[data-to]')?.dataset.to;
    if (!id) return;
    const section = document.getElementById(id), dest = $(routes[id][0],section);
    setChips(false); orb.focus({preventScroll:true});
    requested = id; clearTimeout(pending);
    (dest || section).scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'center'});
    pending = setTimeout(() => { requested = ''; },2400); schedule();
  });
  function idle() {
    clearTimeout(idleTimer);
    if (root.dataset.mood === 'curious') { mood(); if (!target) clearTip(); }
    idleTimer = setTimeout(() => {
      if (blocked() || target || hover || requested) return;
      root.dataset.mood = 'curious'; note.style.visibility = ''; note.style.right = ''; root.dataset.noteSide = 'above';
      label('Posso ajudar?');
    }, 8000);
  }
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    look(e); idle();
  }, {passive:true});
  addEventListener('pointerdown', e => { if (e.pointerType==='touch') look(e); idle(); },{passive:true});
  addEventListener('scroll',idle,{passive:true});
  function look(e) {
    const r = root.getBoundingClientRect(), x = e.clientX-r.left-r.width/2, y = e.clientY-r.top-r.height/2;
    const scale = Math.min(4 / (Math.hypot(x,y)||1), .15);
    root.style.setProperty('--eye-x',`${x*scale}px`); root.style.setProperty('--eye-y',`${y*scale}px`);
  }
  document.querySelectorAll(wa).forEach(link => {
    link.addEventListener('pointerenter', () => { if (fine.matches) { hover = true; mood(); } });
    link.addEventListener('pointerleave', () => { hover = false; mood(); });
  });
  document.addEventListener('click', e => {
    if (!target?.contains(e.target)) return;
    root.dataset.wink = ''; setTimeout(() => { delete root.dataset.wink; },330);
  });
  function blink() {
    setTimeout(() => {
      if (!closed && !reduced.matches) { root.dataset.blink = ''; setTimeout(() => { delete root.dataset.blink; },145); }
      blink();
    },3000 + Math.random()*3000);
  }
  blink(); idle(); schedule();
})();
