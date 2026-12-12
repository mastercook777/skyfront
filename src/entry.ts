// Root is the production launch route; gameplay and development review remain independent.
const target=new URL('./sortie.html',location.href);
target.searchParams.set('mode','game');
location.replace(target.href);
