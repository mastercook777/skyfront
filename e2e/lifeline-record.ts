// Optional Playwright-only observation. Mirror final Web Audio connections to
// one recording stream. No change to the game's destination, clock or input.
import type {Page,TestInfo} from '@playwright/test';
import {spawn} from 'node:child_process';
import {writeFileSync} from 'node:fs';
export async function recordFlight(page:Page,info:TestInfo){
 const frames=info.outputPath('frames.mp4'),audio=info.outputPath('mix.webm');
 const ffmpeg=process.env.FFMPEG||'ffmpeg';
 const encoder=spawn(ffmpeg,['-loglevel','error','-y','-f','image2pipe','-framerate','15','-vcodec','mjpeg','-i','-','-vf','scale=1280:720:flags=bicubic,setsar=1','-threads','3','-c:v','libx264','-preset','veryfast','-crf','21','-pix_fmt','yuv420p',frames],{stdio:['pipe','inherit','inherit']});
 page.on('close',()=>{if(!encoder.stdin.writableEnded)encoder.stdin.end();});
 const finished=new Promise<number|null>(resolve=>encoder.on('close',resolve));
 const chunks:Buffer[]=[];let offset=0;
 await page.exposeFunction('captureMix',(base64:string)=>chunks.push(Buffer.from(base64,'base64')));
 await page.exposeFunction('startMix',()=>{offset=(Date.now()-start)/1000;});
 await page.addInitScript(()=>{
  const old=AudioNode.prototype.connect;
  let tap:MediaStreamAudioDestinationNode|undefined;
  const w=window as any;
  AudioNode.prototype.connect=function(this:AudioNode,...args:any[]){
   const result=Reflect.apply(old,this,args);
   if(args[0] instanceof AudioDestinationNode&&this.context instanceof AudioContext){
    if(!tap){
     const ctx=this.context;tap=ctx.createMediaStreamDestination();
     const record=new MediaRecorder(tap.stream,{mimeType:'audio/webm;codecs=opus'});
     const pending:Promise<unknown>[]=[];
     record.ondataavailable=e=>pending.push((async()=>{
      const data=new Uint8Array(await e.data.arrayBuffer());let raw='';
      for(let i=0;i<data.length;i+=8192)raw+=String.fromCharCode(...data.slice(i,i+8192));
      await w.captureMix(btoa(raw));
     })());
     w.finishMix=()=>new Promise(resolve=>{record.onstop=()=>resolve(Promise.all(pending));record.stop();});
     w.startMix();record.start(1000);
    }
    Reflect.apply(old,this,[tap,args[1]??0]);
   }
   return result;
  } as typeof old;
 });
 const cdp=await page.context().newCDPSession(page);
 let index=0,last:Buffer|undefined;
 const start=Date.now();
 cdp.on('Page.screencastFrame',({data,sessionId})=>{
  const goal=Math.round((Date.now()-start)*.015);
  if(goal>=index){
   const next=Buffer.from(data,'base64');
   while(index<goal){encoder.stdin.write(last??next);index++;}
   encoder.stdin.write(next);last=next;index++;
  }
  void cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{});
 });
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:85,maxWidth:1280,maxHeight:720,everyNthFrame:2});
 return async()=>{
  await page.evaluate(()=> (window as any).finishMix());
  await cdp.send('Page.stopScreencast');encoder.stdin.end();
  if(await finished!==0||!chunks.length)throw Error('Missing flight recording');
  writeFileSync(audio,Buffer.concat(chunks));
  const mux=spawn(ffmpeg,['-loglevel','error','-y','-i',frames,'-itsoffset',String(offset),'-i',audio,'-c:v','copy','-c:a','aac','-movflags','+faststart',info.outputPath('Lifeline.mp4')],{stdio:'inherit'});
  if(await new Promise(resolve=>mux.on('close',resolve))!==0)throw Error('Mux failed');
 };
}
