(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const c = JSON.parse($('#config').textContent);
  const {trades, services, assets} = c;
  const image = name => assets+'images/'+name+'.webp';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const nav = $('#mobile-nav'), toggle = $('.toggle'), languages = $('.languages');
  function mobileMenu(open) {
    nav.hidden = !open;
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open ? c.close : c.menu);
    $('path',toggle).setAttribute('d',open ? 'M5 5l14 14M5 19 19 5' : 'M3 7h18M3 17h18');
  }
  toggle.onclick = () => mobileMenu(nav.hidden);
  document.addEventListener('click',e=>{
    if (!toggle.contains(e.target)) mobileMenu(false);
    if (!languages.contains(e.target)) languages.open=false;
  });
  document.addEventListener('keydown',e=>{
    if (e.key!=='Escape') return;
    if (languages.open) { languages.open=false; $('summary',languages).focus(); }
    if (!nav.hidden) { mobileMenu(false); toggle.focus(); }
  });

  const trade = $('#trade'), input = $('#business');
  let demoTrade;
  const nameOf = () => input.value.trim().replace(/\s+/g,' ');
  const toDomain = name => (name.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,63)||'example')+'.com';
  const current = () => trades.find(t=>t.id===trade.value) || trades[0];
  // The displayed sample name is never included as a visitor's company.
  function setLinks() {
    const company = nameOf();
    for (const link of $$('[data-wa]')) {
      const type = link.dataset.wa;
      const sample = type==='demo' && demoTrade;

      const lines = [type==='custom' ? c.waCustom : c.waIntro];
      if (company) lines.push(c.waCompany+': '+company);
      if (trade.value) lines.push(c.waService+': '+services[trades.indexOf(current())]);
      if (sample && sample.id!==trade.value) lines.push(c.reference+': '+services[trades.indexOf(sample)]);
      if (type!=='custom' && company && toDomain(company)!=='example.com') lines.push(c.waDomain+': '+toDomain(company));
      link.href = c.whatsapp+'?text='+encodeURIComponent(lines.join('\n'));
    }
  }
  function applyTheme(el,t) {
    el.dataset.design = t.id;
    const mark=$('.tile[data-design="'+t.id+'"] .trade-logo svg');
    if(mark) $('svg',el).replaceWith(mark.cloneNode(true));
    el.style.setProperty('--tone', t.ink);
    el.style.setProperty('--tint', t.tint);
  }
  function updateTrade() {
    const t=current();
    input.placeholder = c.sample+' '+t.name;
    for (const preview of $$('.stage .mini')) {
      applyTheme(preview,t);
      const cover=$('.cover',preview);
      cover.src=image(t.id).replace('images/','images/448/');
      cover.srcset=[448,896].map(w=>image(t.id).replace('images/','images/'+w+'/')+' '+w+'w').join(', ');
      $('.slogan span',preview).textContent=t.line;
      $('.slogan em',preview).textContent=t.em;
      $$('.projects img',preview).forEach((photo,index)=>photo.src=image(t.photos[index]).replace('images/','images/256/'));
      if (!reduce.matches) cover.animate([{opacity:.45,transform:'scale(1.04)'},{opacity:1,transform:'none'}], {duration:380,easing:'ease-out'});
    }
    applyTheme($('.paper-card'),t);
    updateName();
  }
  function updateName() {
    const name=nameOf()||current().name;
    $('.domain-note').hidden=!nameOf();
    $$('[data-domain]').forEach(label => label.textContent=toDomain(name));
    $$('.stage .trade-logo b,[data-company]').forEach(label => {label.textContent=name; label.title=name});
    for(const [key,label] of [['live',c.open],['mobile',c.mobile]]) {
      $('[data-open="'+key+'"]').setAttribute('aria-label',label+' · '+name+' · '+toDomain(name));
    }
    setLinks();
  }
  trade.onchange=updateTrade;
  input.oninput=updateName;
  input.onkeydown=e=>{ if(e.key==='Enter'){e.preventDefault();input.blur();openDemo('live')}};
  $('.browser').title = c.demoCaption+' · '+c.sampleDomain;
  // Transfer the two fields across a language switch in this tab, then clear them.
  for(const link of $$('.languages a')) link.addEventListener('click',event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey) return;
    try{sessionStorage.setItem('bs-switch', JSON.stringify({company:input.value,id:trade.value,lang:link.lang,at:Date.now()}))}catch{}
  });
  try{
    const saved=JSON.parse(sessionStorage.getItem('bs-switch'));
    sessionStorage.removeItem('bs-switch');
    if (saved && saved.lang===c.lang && Date.now()-saved.at<15000 && (!saved.id || trades.some(t=>t.id===saved.id))){
      input.value=saved.company.slice(0,64); trade.value=saved.id;
    }
  }catch{}
  if (trade.value) updateTrade(); else updateName();
  window.addEventListener('pageshow',e=>{if(e.persisted) updateTrade()});

  const stepButtons=$$('.step button');
  stepButtons.forEach((button,idx)=>button.onclick=()=>{
    stepButtons.forEach((btn,k)=>{
      btn.setAttribute('aria-expanded',String(k===idx));
      $('#step'+k).hidden=k!==idx;
      $$('.transcript')[k].hidden=k!==idx;
    });
  });

  const gallery=$('.gallery'), next=$('.next'), prev=$('.prev');
  function position(){
    prev.disabled=gallery.scrollLeft<2;
    next.disabled=gallery.scrollWidth-gallery.clientWidth-gallery.scrollLeft<2;
  }
  function advance(direction) {
    const step=gallery.children[1].offsetLeft-gallery.children[0].offsetLeft;
    gallery.scrollBy({left:direction*step,behavior:reduce.matches?'instant':'smooth'});
  }
  prev.onclick=()=>advance(-1);
  next.onclick=()=>advance(1);
  gallery.addEventListener('scroll',position,{passive:true});
  new ResizeObserver(position).observe(gallery);
  position();

  // The only public feed contains the business name and live site URL.
  async function portfolio() {
    const host = location.hostname;
    const local = !host || ['localhost','127.0.0.1','[::1]'].includes(host);
    if (local && location.protocol==='file:') return;
    // Local preview can use a fixture without contacting the production Worker.
    const source = local ? new URL('portfolio.json',new URL(assets+'../',document.baseURI)) : 'https://api.brightscalegroup.com/portfolio.json';
    try {
      const response = await fetch(source,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(7000)});
      if(!response.ok) return;
      const {sites}=await response.json();
      const list=$('.published-list');
      if(!Array.isArray(sites)) return;
      const safe = sites.filter(s=>{
        try {const u=new URL(s.url);return u.protocol==='https:'&&!u.username&&!u.password&&typeof s.name==='string'&&s.name.trim()}catch{return false}
      });
      if(!safe.length) return;
      const more=$('#published .more');
      let cursor=0;
      more.onclick=()=>{
        for(const {name,url} of safe.slice(cursor,cursor+6)){
          const a=document.createElement('a'),icon=document.createElement('span'),info=document.createElement('span');
          const title=document.createElement('b'),domain=document.createElement('small');
          a.href=url;a.target='_blank';a.rel='noopener noreferrer';
          a.setAttribute('aria-label',c.visit+' · '+name);
          icon.className='initial';icon.textContent=name.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();
          title.textContent=name;domain.textContent=new URL(url).hostname;
          info.className='site-info';info.append(title,domain);
          a.append(icon,info,$('.inspect .icon').cloneNode(true));
          list.append(a);
        }
        cursor+=6;
        more.hidden=cursor>=safe.length;
      };
      more.onclick();
      $('#published').hidden=false;
    }catch{ /* The interactive examples remain available offline and before deployment. */ }
  }
  portfolio();

  const modal=$('#demo'),page=$('.sample-page'), form=$('#fake-form form'), inbox=$('#inbox');
  let mode, hasStudio=false;
  function showPanel(id){
    mode=id;
    for (const panel of ['walkthrough','colors','fake-form']) $('#'+panel).hidden=panel!==id;
    $('#back').hidden=id==='walkthrough';
    modal.scrollTop=0;
    if(modal.open) (id==='walkthrough'?$('.dismiss'):$('#back')).focus({preventScroll:true});
  }
  function openDemo(key){
    const live=key==='live'||key==='mobile';
    const t=demoTrade=live?current():trades.find(it=>it.id===key);
    const name=(live && nameOf())||t.name;
    applyTheme(page,t);
    modal.classList.toggle('narrow',key==='mobile');
    $('#demo-address').textContent=toDomain(name);
    $('.trade-logo b',page).textContent=name;
    $('.cover',page).src=image(t.id);
    $('h2 span',page).textContent=t.line;
    $('h2 em',page).textContent=t.em;
    $('#job').replaceChildren(...t.jobs.map(label=>new Option(label,label)));
    $('ul',page).replaceChildren(...t.jobs.map(label=>{const li=document.createElement('li');li.textContent=label;return li}));
    $$('.sample-grid img').forEach((img,k)=>img.src=image(t.photos[k]));
    $('#try-studio').hidden=t.id!=='painting';
    form.reset(); form.hidden=false; inbox.hidden=true;
    setLinks();
    showPanel('walkthrough');
    modal.showModal();
    modal.scrollTop=0;
  }
  $$('[data-open]').forEach(el=>el.onclick=()=>openDemo(el.dataset.open));
  $('.dismiss').onclick=()=>modal.close();
  $('#back').onclick=()=>showPanel('walkthrough');
  modal.addEventListener('click',e=>{
    if(e.target!==modal) return;
    const {top,bottom,left,right}=modal.getBoundingClientRect();
    if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom) modal.close();
  });
  modal.addEventListener('cancel',e=>{
    if(mode!=='walkthrough'){e.preventDefault();showPanel('walkthrough')}
  });
  $$('.try-quote').forEach(button=>button.onclick=()=>showPanel('fake-form'));
  $('#paint-shortcut').onclick=()=>{openDemo('painting');$('#try-studio').click()};
  $('#try-studio').onclick=()=>{
    showPanel('colors');
    if(!hasStudio){window.initColorStudio($('#studio-content'),c.lang); hasStudio=true}
  };
  form.onsubmit=e=>{
    e.preventDefault();
    $('p:last-of-type',inbox).textContent=[$('#job').value,$('#city').value,$('#details').value].join('\n');
    inbox.hidden=false;form.hidden=true;modal.scrollTop=0;
    $('button',inbox).focus({preventScroll:true});
  };
  $('button',inbox).onclick=()=>{form.hidden=false; inbox.hidden=true; $('#job').focus()};
})();
