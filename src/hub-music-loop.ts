// Producer-approved Ready Room Take 2. The MP3 is the untouched supplied master.
export const HUB_MUSIC_PATH='hub/audio/ready-room-take2.mp3';
export const HUB_MUSIC_BYTES=5080659;
export const HUB_MUSIC_SHA256='0ebdbcf48c047e57751da08a4362cbf82d579fd8cf63e03d271c48a5a72e7c31';
export const HUB_MUSIC_DURATION=213.9335;
export const HUB_LOOP_START=34.75;
export const HUB_LOOP_END=208.35;
export const HUB_LOOP_FADE=1.5;
export const HUB_MUSIC_GAIN=.44;
export const HUB_EXIT_FADE=.16;
// Spectral/rhythm similarity candidate, not an ear-certified seamless splice.
// Blend the outgoing tail into the samples immediately preceding loopStart.
// This keeps the one-time introduction, avoids the original fade to silence,
// and makes the final sample the natural predecessor of the next loop sample.
export function prepareHubLoop(buffer:Pick<AudioBuffer,'duration'|'length'|'sampleRate'|'numberOfChannels'|'getChannelData'>){
 if(Math.abs(buffer.duration-HUB_MUSIC_DURATION)>.6||buffer.numberOfChannels!==2)throw Error('Unexpected Hub soundtrack');
 const rate=buffer.sampleRate,start=Math.round(HUB_LOOP_START*rate),end=Math.round(HUB_LOOP_END*rate),fade=Math.round(HUB_LOOP_FADE*rate);
 if(fade<2||start<fade||end>buffer.length||start+fade>=end-fade)throw Error('Invalid Hub loop bounds');
 for(let c=0;c<buffer.numberOfChannels;c++){
  const data=buffer.getChannelData(c);
  for(let i=0;i<fade;i++){const t=i/(fade-1),w=t*t*(3-2*t);data[end-fade+i]=data[end-fade+i]*(1-w)+data[start-fade+i]*w;}
 }
 return {start:start/rate,end:end/rate};
}
