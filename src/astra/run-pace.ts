import {advanceGait,gaitProfile} from '../gait'

// Isolated speed/cadence experiment. The D4 FK master is never edited.
// Distances are per complete left-right cycle at full stride; speed ratios
// apply only to the D4 Lab and leave the saved/production config untouched.
const baseCycle=2*1.25/.44
export const runPaces={
 base:{label:'D4 基准',speed:1,distance:baseCycle},
 e1:{label:'E1 慢步频',speed:1,distance:11.36},
 e2:{label:'E2 高移速',speed:2,distance:11.36},
 e3:{label:'E3 折中',speed:1.5,distance:9.6}
} as const
export type RunPace=keyof typeof runPaces
export function advanceRunPace(phase:number,distance:number,stride:number,pace:RunPace){
 const g=gaitProfile(stride),ratio=1+(baseCycle/runPaces[pace].distance-1)*g.run
 return advanceGait(phase,distance*ratio,stride)
}

