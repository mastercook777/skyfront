import type {Director} from '../lifeline-director';
import {valleyChinese as zh} from '../lifeline-save';
import {dist,hub} from '../lifeline-map';
import {walkable,type Point} from '../map';

const tr=(en:string,cn:string)=>zh?cn:en;
const fronts=[
 tr('Red Span','西线 · 红桥'),tr('Kiln road','南线 · 窑厂公路'),tr('Two fronts','两线夹击'),tr('Heavy armor','重装突击')
];
const transmissions={
 convoy:tr('LEAD TRUCK  /  Our escort took a hit! Tanks on the bridge!','头车  /  护卫车中弹！桥头有坦克，后面的车别再往前开了！'),
 counter:tr('ASH  /  Dropships! Hold the convoy west of the cables.','阿什  /  敌方运输机！车队停在西岸。'),
 guns:tr('HIGHWATCH  /  Battery below the broken span. Take out those guns!','雷达站  /  高架桥断了。对岸的炮已经打到站里了！'),
 ridge:tr('HIGHWATCH  /  Three of us left. We’re by the dish.','雷达站  /  还有三个人，都在天线南面。信号灯亮了。'),
 home:tr('ROSE  /  East Freight has no garrison. Get those rifles across.','罗丝  /  东货站已经无人驻守。把他们送过去，先守住桥口。'),
 relay:tr('HIGHWATCH  /  West gate secure. Restoring power to the tank bay.','雷达班  /  西侧工事就位。掩护我们把货站电台接起来！'),
 wreck:tr('LIFTER 06  /  Follow the smoke north. We’re behind the tail.','运输六号  /  我们迫降在林谷，塌方封住了山路。看黑烟！'),
 evac:tr('LIFTER 06  /  We see you, Ash. Bringing the last man out!','运输六号  /  三名机组人员都在机尾后面。我们看见你了！'),
 pursuit:tr('ROSE  /  Flak on the north road. Swing west over the river!','罗丝  /  北面公路出现防空车！可以往西绕，沿河谷回来。'),
 back:tr('LIFTER 06  /  We’ll cover the mill road. Get that convoy moving!','运输六号  /  南边交给我们。车队还在等，别让他们白等。'),
 reserve:tr('ROSE  /  Post silent. Bring up the convoy’s rear guard.','罗丝  /  据点失联了。去西岸车队接后卫班！'),
 column:tr('LEAD TRUCK  /  Engines running, Ash. Give us a wing over the bridge.','头车  /  阿什，发动机一直没熄火。看见你我们就走！'),
 intercept:tr('LEAD TRUCK  /  Transports over the span! They’re cutting us off!','头车  /  桥面上空有敌军运输机！全队刹车！'),
 exit:tr('ASH  /  Follow my lights. One last stretch.','阿什  /  跟着我的航灯。最后这一段，我陪你们走。')
};
const alert=[
 tr('HIGHWATCH  /  Incoming airlift. Watch the west approach.','雷达班  /  运输机正在接近。守住西侧桥口。'),
 tr('LIFTER 06  /  Tracks coming up the hill from Kiln Works.','运输六号  /  听见履带声了，窑厂方向正在上坡。'),
 tr('BASTION  /  Dropships west, tanks south. Hold both roads, Ash.','堡垒  /  他们在路口分兵了。阿什，两条路都要盯住。'),
 tr('ROSE  /  Heavy armor on both approaches. Protect the garrison!','罗丝  /  两翼都有重型坦克！别让它们把步兵逼出工事。')
];
export type Mark='convoy'|'attack'|'inbound'|'rescue'|'home'|'defend'|'escort'|'column';
export function orders(d:Director,p:Point,form:number,cargo:number,keys:string[],canDrop:boolean,previous?:Point):{
 goal:Point; title:string; hint:string; danger:boolean; cue:string; radio:string; mark:Mark;
}{
 const b=d.battle!,beat=b.beat,[move,transform,salvo,load,drop]=keys;
 const foes=b.live;
 // Stay on a moving contact through small changes in formation.
 let best=Infinity,foe:typeof foes[number]|undefined;
 for(const unit of foes){
  const score=dist(p,unit.root.position)-(unit.root.position===previous?3:0);
  if(score<best){best=score;foe=unit;}
 }
 let mark:Mark='defend';
 const waiting=d.waiting,onFoot=form>.05;
 let goal:Point=hub,title='',hint='',danger=false,cue:string=beat;
 const fly=transform+tr('  /  Take off','  /  起飞');
 let radio=beat==='stand'?alert[d.wave-1]:transmissions[beat];
 if(beat==='stand')cue+=d.wave;
 const strike=(label:string)=>{
  mark='attack';goal=foe?.root.position??hub;danger=true;
  title=label+'  ·  '+foes.length+tr(foes.length===1?' hostile':' hostiles',' 敌军');
  if(beat==='stand'&&d.wave>=3){
   const south=foes.filter(({root:{position:v}})=>v.z>Math.abs(v.x)).length;
   title=tr('Hostiles   ·   West ','敌军   ·   西侧 ')+(foes.length-south)+tr('   /   South ','   /   南侧 ')+south;
  }
  hint=form>.5?tr('Hold '+salvo+' to lock  ·  Release to fire','自动开火  ·  长按'+salvo+'锁定，松开发射'):
   (walkable(p.x,p.z)?transform+tr(' / Land to fire',' / 落地开火'):tr('Find level ground','移到开阔地'))+'   '+salvo+tr(' / Salvo',' / 齐射');
 };
 const landing=b.dispatch.incoming;
 if(landing&&!foe&&!waiting.length&&!cargo&&b.delay<=0){
  const road=landing.via==='road';
  mark=road?'column':'inbound';goal=landing;danger=true;
  title=road?tr('Column approaching','车队接近中'):tr('Enemy airlift','敌方空运');
  hint=road?tr('Watch the Kiln road','注意窑厂路'):beat==='intercept'?tr('Trucks braking  /  Cover the lead cab','车队制动  /  掩护头车'):beat==='relay'?tr('Hold the yard  /  Field repairs online','守住货站  /  抢修中'):tr('Watch the landing zone','注意敌方着陆点');
 }else if(d.phase==='arrival'){
  mark='convoy';goal=d.valley!.contact;title=tr('Reach the pinned convoy','驰援受困车队');hint=move+tr('  /  Fly east to Red Span','  /  向东飞往红桥');
 }else if(d.phase==='intervention')strike(beat==='counter'?tr('Repel reinforcements','截住桥上增援'):tr('Cover convoy','保护车队'));
 else if(beat==='guns'){
  strike(tr('Silence ridge guns','压制断桥炮群'));

 }else if(beat==='wreck'){
  // The beacon stays on the crew even when a faster extraction is possible.
  mark='rescue';goal=d.pad;title=tr('Reach Fallen Wing','突入坠机现场');
  hint=tr('Clear the cordon or fly behind the wreck','击破封锁部队，或从机尾绕入救人');
 }else if(waiting.length&&(!cargo||dist(p,d.pad)<4)){
  mark='rescue';goal=d.pad;
  title=(d.relief?tr('West reserve','西岸后卫班'):d.second?'Fallen Wing':'Highwatch')+'  ·  '+waiting.length+tr(' stranded',' 人待接应');
  if(zh)title=title.replace('Fallen Wing','林谷坠机点').replace('Highwatch','雷达高地');
  hint=onFoot?fly:tr('Hold '+load+'  ·  '+cargo+' aboard','长按'+load+'接人  ·  已登机 '+cargo+' 人');
  if(d.relief){cue='reserve';radio=transmissions.reserve;}
 }else if(cargo){
  mark='home';title=canDrop&&!onFoot?tr('Drop infantry now','向圈内投放步兵'):tr('Return to East Freight','送回东货站');
  hint=onFoot?fly:tr((drop==='Drop'?'Drop':drop+' / Drop')+' in the ring  ·  '+cargo+' aboard',drop+'  /  圈内投放  ·  载员 '+cargo);
  if(!d.second){cue='home';radio=transmissions.home;}
 }else if(beat==='stand'&&b.delay>0){
  title=fronts[d.wave-1]+'  ·  '+Math.ceil(b.delay)+' s';
  const [west,south]=d.valley!.slots.map(row=>row.filter(s=>d.defender(s)).length);
  hint=zh?'西侧 '+west+'   南侧 '+south+'  ·  圈内可维修':'West '+west+'   /   South '+south+'  ·  Regroup for repairs';
 }else if(foe){
  strike(beat==='relay'?tr('Cover the radio team','掩护通信班'):beat==='pursuit'?tr('Clear the north road','击退北路追兵'):beat==='intercept'?tr('Break the ambush','击破桥面伏兵'):fronts[d.wave-1]);
 }else if(b.escort){
  mark='escort';goal=b.leader;title=b.moving?tr('Escort the lead truck','掩护头车过桥'):tr('Rendezvous with the convoy','与西岸车队会合');
  hint=tr('Stay within 17 m  ·  Trucks stop without cover','保持在头车 17 米内  ·  失去掩护车队将停车');
 }else{
  if(beat==='pursuit'){radio=transmissions.back;cue='back';}
  title=(d.post.owner==='blue'?tr('Linking East Freight','恢复货站通信'):tr('Securing East Freight','建立货站防线'))+'  ·  '+
   Math.max(0,Math.floor(100*(d.post.owner==='blue'?d.post.supplyTime/12:d.post.progress)))+'%';
  if(beat==='relay'&&b.seconds<3.6)hint=tr('Field repairs  ·  Stay inside the ring','抢修机体  ·  留在货站圈内');
  else hint=d.rescued+tr(' / 6 rescued  ·  Keep infantry in the ring',' / 6 人获救  ·  保持步兵驻守');
 }
 // A shell already in flight can outlive its gun and the attack order.
 if(b.round&&dist(p,b.round.to)<7)hint=tr('Incoming! Leave the red circle','炮弹来袭！离开红圈');
 return {goal,title,hint,danger,cue,radio,mark};
}
