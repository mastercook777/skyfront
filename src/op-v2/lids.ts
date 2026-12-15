// Two local cel drawings for each blink. The partially lowered lid leaves
// the iris below it visible, without a translucent double exposure.
type C=CanvasRenderingContext2D;
export function lids(c:C,rose:boolean,closed:boolean){
 function paint(path:string,color:string|CanvasGradient){
  c.fillStyle=color;c.fill(new Path2D(path));
 }
 function skin(y:number,h:number){
  const g=c.createLinearGradient(0,y,0,y+h);
  g.addColorStop(0,rose?'#ac7066':'#945b4b');
  g.addColorStop(.31,rose?'#f0b6a2':'#db9e80');
  g.addColorStop(1,rose?'#fad1bb':'#f2bd9e');return g;
 }
 if(rose){
  const ink='#2d1722';
  paint('M375 174L389 173L396 170L402 172Q431 172 440 194L437 195'+
    (closed?'Q420 206 395 198Q388 194 375 174':'Q408 183 387 182Z'),skin(170,27));
  paint('M480 205Q491 187 504 190L521 191L525 202'+
    (closed?'L514 216Q502 221 485 212Z':'Q501 200 480 207Z'),skin(189,26));
  if(closed){
   paint('M378 183Q406 200 435 193Q413 205 392 194L389 195L391 193L384 191L387 191Z',ink);
   paint('M483 207Q502 216 522 201L516 209L519 209L511 212L513 214L506 214Q494 216 483 207',ink);
   paint('M386 181Q400 181 413 186Q397 182 386 181M493 202Q505 197 514 200Q503 199 493 202','#c5897a');
  }else{
   paint('M377 178L389 180L385 177L394 180Q427 181 437 194Q416 185 388 185Z',ink);
   paint('M480 207Q497 197 525 198L520 201L524 202Q497 201 480 207',ink);
  }
 }else{
  const ink='#28171a';
  paint('M287 173L295 171L299 171L302 170Q327 169 337 185'+
   (closed?'Q329 191 305 188L299 186Z':'Q318 179 300 180Z'),skin(170,19));
  paint('M375 191Q389 175 414 187'+
   (closed?'L406 197Q387 200 375 194Z':'Q393 185 375 193Z'),skin(181,17));
  paint(closed?'M288 177Q310 187 336 184Q313 192 296 183Z M375 192Q397 196 412 188L405 194Q394 200 375 192':
   'M288 175Q319 173 337 185Q315 179 298 181Z M375 192Q394 181 414 187L408 191Q395 186 375 192',ink);
  // Continue the two fringe tips that pass in front of the eyelids.
  paint('M297 170L301 170L297 175Z M403 182L406 181L403 185Z','#352328');
 }
}
