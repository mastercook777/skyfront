import {legacy,shots,type Shot} from './edit';
const setups=[
 '黑场 · 中上云隙 / 末半秒透光','云内仰升 · 太阳左上 / 云体下沉','仰拍跟尾 · 近翼出画至远景 / 16 共用',
 '客舱眼平 · 固定舷窗遮罩 / 翼尖微颤','右移 · 前岩、列车、后山 / 火车出阴影','右移 · 夹臂转轴至吊架 / 焊花局部',
 '横移 · 吊机遮挡至桥船、远城 / 中央通航','人眼至天顶 · 人群、屋檐、飞机 / 仰摇',
 '俯视拉升 · 翼后白线接内海 / 同岸叠化','西北推近 · 银蓝高光至穹顶 / 32–60% 叠化',
 '向东横移 · 代表席至工业区 / 32–60% 叠化','沿岸推进 · 港口至水线 / 32–60% 叠化',
 '全图拉远 · 内海南口 / 中线闪断','眼平固定 · 屏幕、窗架、塔台 / 逐行停航',
 '海面平移 · 锚链至末船 / 雾分层','沿用 03 · 两侧截入 / 运输机转弯','住区窗前 · 海平线闪光 / 延迟爆响',
 '纪年居中 · 战名后显 / 独立排字','低角度 · 钢梁抬起至手掌 / 暖逆光',
 '掌心局部至战场 · 同轴握紧 / 冷光','编队跟降 · 中央变形 / 前景弹道','14 原机位 · 裂纹层、倒地机体、塔台',
 '右升 · 双僚机错层 / 母舰纵轴','中景 · 双人、头盔、栏杆、整备层 / 轻推',
 '终端左遮 · 接讯后切正面 / 灰粉制服','徽章拉开 · 头盔上提至机库通电 / 中轴',
 '由断线下钻 · 西侧车队、塔、东站 / 示意切换','头盔近景至座舱接管 · 左上任务字版 / 硬切放行'
];
const reuse:Record<string,string>={RIG:'Vanguard R4.3 / 近摄手为独立候选',R7:'R7 02 / 03',EMBLEM:'072 翼羽',SKY:'Sortie 天空 / 云海',COCKPIT:'现有戴盔与座舱切镜',REDSPAN:'关卡坐标 / 地图重绘',SFX:legacy?'甲板拟音与程序环境声':'R2 · 本地拟音与空间混音'};
export function asset(id:string){
 const related=shots.filter(s=>s.ids.includes(id));
 return {id,version:!legacy&&id==='SFX'?'PV-R2':'PV-R1',source:reuse[id]??(id.startsWith('CG')?'引擎重构 · 待独立原画':'程序候选 · 待审'),shots:related.map(s=>s.id),fallback:'航路图',seconds:related.reduce((v,s)=>v+s.end-s.start,0)};
}
const acting:Record<number,string>={
 2:'云层散开 · 亮度延续至机鼻入画',
 3:'画左进入 · 侧前跟拍抬至翼梢接舷窗',
 6:'引擎上举 · 先后点焊两侧安装座',
 8:'沿孩子视线上仰 · 追随同一架客机',
 9:'绕过翼梢升至俯拍 · 拉远到内海航路',
 4:'左舷客座 · 同机翼梁起伏 / 窗沿反光',
 16:'双发护航机从两侧加入',
 18:'纪年落定 · 战争名称延续至救援画面',
 5:'云上航线交汇 · 切东方运矿列车',
 19:'五指合拢 · 液压起重 / 吊索接力后伸手',
 20:'右手锁握 · 同侧拉开 / 伸臂与后坐',
 21:'跑道触地 · 视线转入候机厅',
 23:'回忆 · 航母甲板和两翼护航',
 27:'赤桥断路 · 车队滞留西岸',
 28:'驾驶舱应答 · 红灯接正式飞行甲板',
 22:'战场烟尘散开 · 塔台映入 Ash 的面罩',
 24:'栏边对视 · Ash 短笑 / 战友邀拳 / 回应',
 25:'侧面中景 · 按键、停手、转头与微笑',
 26:'072 队旗与肩章 · 戴盔 / 整备通电'
};
export function setup(s:Shot,review=false){
 return {shot:s.id,frame:'1920 × 1080',bleed:[3,5,7,8,9,11,16,23].includes(+s.id)?'两侧各 35%':'四边各 12%',light:+s.id===19?'左后':+s.id===17?'海平线':'左上',axis:review&&s.id==='26'&&s.ids.includes('AIR')?'旗帜、眼神、镜面、机库 · 回到左舷童年视角':(review&&acting[+s.id])||setups[+s.id-1],assets:s.ids.map(id=>{
  const a=asset(id);
  if(review&&id==='MAP')return {...a,version:'PV-P6',source:'地形原画 · 港口与动态航线'};
  if(review&&s.id==='17'&&id==='CG10')return {...a,version:'PV-P6',source:'内海余焰 · 延迟冲击波'};
  if(review&&(id==='AIR'||s.id==='04'&&id==='CG01'))return {...a,version:'PV-P8',source:'同型四发客机 · 3D 机体与左舷机位'};
  if(review&&s.id==='26'&&id==='EMBLEM')return {...a,version:'PV-P8',source:'072 机库队旗 · 共享翼羽轮廓'};
  if(review&&s.id==='24'&&id==='CG13')return {...a,version:'PV-P6',source:'双人正反打与碰拳'};
  if(review&&s.id==='26'&&id==='RIG')return {...a,version:'PV-P8',source:'Vanguard 机库整备与受电'};
  if(review&&s.id==='19'&&id==='RESCUE')return {...a,version:'PV-P7',source:'吊索接力与手掌分离'};
  if(review&&s.id==='20'&&id==='RIG')return {...a,version:'PV-P9',source:'工程机改装型 · 右臂连续瞄准'};
  if(review&&acting[+s.id]&&['CG12','CG13','CG14','CG15','RIG','RESCUE'].includes(id)&&!(id==='RIG'&&s.id==='26'))
   return {...a,version:[19,25].includes(+s.id)?'PV-P2':'PV-P3',source:id.startsWith('CG')?'分帧演出 · 待审':'机械手近摄 · 待审',fallback:'本镜原剪辑'};
  if(review&&(id.startsWith('CG')||id==='FIELD'))return {...a,version:['CG04','CG08','CG12'].includes(id)?'PV-R2':'PV-P1',source:'原画候选 · 待审',fallback:'本镜原剪辑'};
  if(review&&id==='SFX')return {...a,version:'PV-P10',source:'场景拟音 · 七幕环境与动作分轨'};
  return a;
 })};
}
