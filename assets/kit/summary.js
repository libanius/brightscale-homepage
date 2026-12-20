(() => {
  const recipient=document.querySelector('[data-recipient]');
  const company=document.getElementById('business');
  const fallback=recipient.textContent;
  function update(){recipient.textContent=company.value.trim()||fallback}
  company.addEventListener('input',update);
  window.addEventListener('pageshow',update);
  window.addEventListener('beforeprint',update);
  document.querySelector('.print-summary').addEventListener('click',()=>window.print());
  update();
})();

(()=>{
 const toggle=document.querySelector('#bid-toggle'),phone=document.querySelector('.bid-phone');
 if(!toggle||!phone)return;
 const preview=document.querySelector('.stage .desk .cover');
 const update=()=>{phone.querySelector('img').src=preview.src};
 new MutationObserver(update).observe(preview,{attributes:true,attributeFilter:['src']});
 toggle.onclick=()=>{
   const show=phone.hidden;
   phone.hidden=!show;
   document.querySelector('.card-scene').classList.toggle('digital',show);
   toggle.textContent=show?toggle.dataset.back:toggle.dataset.show;
   toggle.setAttribute('aria-pressed',String(show));
   update();
   if(innerWidth<850)document.querySelector('.card-scene').scrollIntoView({block:'center'});
 };
 document.querySelector('#bid-save').onclick=()=>{
   const name=phone.querySelector('b').textContent.replace(/([\\,;])/g,'\\$1').replace(/[\r\n]/g,' ');
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([`BEGIN:VCARD\r\nVERSION:3.0\r\nN:;Demo ${name};;;\r\nFN:Demo ${name}\r\nEND:VCARD\r\n`],{type:'text/vcard;charset=utf-8'}));
   a.download='Demo.vcf';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
 };
})();
