// Root is the production launch route; gameplay and development review remain independent.
const target=new URL('./sortie.html',location.href);
target.searchParams.set('mode','game');
if(new URLSearchParams(location.search).get('preview')==='title')target.searchParams.set('preview','title');
location.replace(target.href);
