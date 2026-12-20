// A fragment only reaches the browser, including when a link opens in this same tab.
function followRemodelingLink() {
  if (/^#(services|smart-remodeling|price-range|work|reviews|est-form|tracker)$/.test(location.hash)) {
    location.replace('https://remodeling.brightscalegroup.com/' + location.search + location.hash);
  }
}
window.addEventListener('hashchange',followRemodelingLink);
followRemodelingLink();
