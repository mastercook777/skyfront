// Lightweight Studio-only reconstruction of the approved Command Hub art.
export function renderHubExit(c:CanvasRenderingContext2D,bay:HTMLImageElement,room:HTMLImageElement,operator:HTMLImageElement,menu:number){
 c.save();c.globalAlpha=menu;c.drawImage(bay,0,0,1280,720);c.drawImage(room,0,0,1280,720);
 c.globalAlpha=menu*Math.min(1,menu*1.5);c.fillStyle='rgba(8,24,38,.63)';c.strokeStyle='rgba(143,205,224,.53)';c.lineWidth=1.5;
 for(const y of [250,315,380]){c.fillRect(36,y,212,51);c.strokeRect(36,y,212,51);}
 c.font='600 17px system-ui';c.fillStyle='#c7e4eb';['OPERATION','HANGAR','SIMULATOR'].forEach((s,i)=>c.fillText(s,52,282+65*i));
 c.fillStyle='rgba(7,22,34,.66)';c.fillRect(1010,167,235,290);c.strokeRect(1010,167,235,290);c.save();c.beginPath();c.rect(1010,196,235,219);c.clip();
 const w=230,h=w*operator.naturalHeight/operator.naturalWidth;c.translate(1241,0);c.scale(-1,1);c.drawImage(operator,0,195,w,h);c.restore();
 c.font='600 13px monospace';c.fillStyle='#9fd6e5';c.fillText('COMMS / 01',1024,185);c.fillText('OPERATOR',1024,440);
 c.fillStyle='#d7edf5';c.font='700 23px system-ui';c.fillText('COMMAND HUB',42,63);c.font='600 13px monospace';c.fillStyle='#aac5d8';c.fillText('SKYFRONT / CARRIER',42,37);
 c.fillStyle='rgba(19,53,77,.88)';c.beginPath();c.moveTo(957,607);c.lineTo(1228,607);c.lineTo(1246,625);c.lineTo(1246,673);c.lineTo(939,673);c.lineTo(939,625);c.closePath();c.fill();c.stroke();c.fillStyle='#e6f5fb';c.font='700 21px system-ui';c.fillText('SORTIE  ›',1034,647);c.restore();
}
// Optical occlusion across the painted-to-live transition; asymmetric soft
// cloud banks hide the small difference in airframe scale and screen position.
export function renderLaunchVeil(c:CanvasRenderingContext2D,p:number,amount:number){
 c.clearRect(0,0,1280,720);if(amount<=.001)return;
 c.save();c.fillStyle='rgba(219,235,244,'+(amount*.23)+')';c.fillRect(0,0,1280,720);
 for(let i=0;i<5;i++){const x=145+i*258-p*240+Math.sin(i*2.4)*90,y=365+Math.sin(i*1.8)*160-p*100;const r=380+i%3*70;
 c.save();c.translate(x,y);c.scale(1,.62);const g=c.createRadialGradient(0,0,r*.05,0,0,r);g.addColorStop(0,'rgba(231,242,248,'+(amount*.76)+')');g.addColorStop(.42,'rgba(216,234,244,'+(amount*.53)+')');g.addColorStop(1,'rgba(211,228,240,0)');c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();}
 c.restore();
}
