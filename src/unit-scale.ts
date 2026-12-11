import type {UnitKind} from './unit-art';
export const unitFootprint:Record<UnitKind,number>={infantry:.70,rocket:.77,tank:1.13,heavyTank:1.47,artillery:1.18,aa:1.03,repair:1.17,helicopter:1.25};
export function unitSpacing(a:UnitKind,b:UnitKind){return unitFootprint[a]+unitFootprint[b]+.12;}
export const cargoScale=(kind:UnitKind)=>kind==='heavyTank'?.30:kind==='artillery'||kind==='repair'?.35:kind==='tank'||kind==='aa'?.38:.45;
