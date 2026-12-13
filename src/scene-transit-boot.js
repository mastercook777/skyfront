(function(){
 var root=document.documentElement,key='skyfront.sceneArrival',cover=false;
 try{var raw=sessionStorage.getItem(key);if(raw){sessionStorage.removeItem(key);var a=JSON.parse(raw);cover=a.path===location.pathname&&Date.now()-a.at<60000&&Date.now()>=a.at;}}catch(e){}
 if(/\/game\.html$/.test(location.pathname)&&/[?&]deploy=hub(?:&|$)/.test(location.search))cover=true;
 if(cover){root.dataset.sceneTransit='covered';setTimeout(function(){if(root.dataset.sceneTransit==='covered')root.dataset.sceneTransit='revealed';},16000);}
 window.addEventListener('pageshow',function(e){if(e.persisted)root.dataset.sceneTransit='revealed';});
})();
