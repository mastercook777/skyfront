import {test,expect} from '@playwright/test';
test('WebKit real Take 1: slow download, decode, trusted gesture and advancing hardware clock',async({page})=>{
 test.setTimeout(70000);
 await page.route('**/op/audio/beyond-the-skyfront-take1.mp3',async route=>{
  const response=await route.fetch();await new Promise(r=>setTimeout(r,6000));await route.fulfill({response});
 });
 await page.route('**/audio-probe.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><button id="play">PLAY</button><script type="module">import {fetchOpeningAudio} from "/src/asset-network.ts";import {PreviewAudio} from "/src/op-audio-clock.ts";const a=new PreviewAudio(39.8304,d=>Math.abs(d-104.712)<.3?0:null,true);window.audioProbe=a;const b=await fetchOpeningAudio("/op/audio/beyond-the-skyfront-take1.mp3");document.body.dataset.bytes=String(b.size);const decoded=await a.decode(b,d=>Math.abs(d-104.712)<.3);a.use(decoded);document.body.dataset.ready="true";document.querySelector("#play").onclick=async()=>{await a.resume();a.playAt(0);document.body.dataset.playing="true";};</script>'}));
 await page.goto('/audio-probe.html');
 await expect(page.locator('body')).toHaveAttribute('data-ready','true',{timeout:45000});
 await expect(page.locator('body')).toHaveAttribute('data-bytes','2437295');
 await page.locator('#play').click();
 await expect(page.locator('body')).toHaveAttribute('data-playing','true');
 await expect.poll(()=>page.evaluate(()=>window.audioProbe.time)).toBeGreaterThan(.15);
});
