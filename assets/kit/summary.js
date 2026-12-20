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
