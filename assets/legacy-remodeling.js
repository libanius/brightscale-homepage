// Old links to specific sections arrive at the root because fragments are browser-only.
if (/^#(services|smart-remodeling|price-range|work|reviews|est-form|tracker)$/.test(location.hash)) {
  location.replace('https://remodeling.brightscalegroup.com/' + location.search + location.hash);
}
