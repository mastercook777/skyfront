import type {Mark} from './orders';

// The same 24-unit silhouettes are used by the flight display and chart.
// Filled shapes keep wheels, wings and the negative space of the sight at 16 px.
export const symbols={
 convoy:'M1 5H14V15H1Z M15 8H20L23 12V17H21A3 3 0 0 0 15 17H9A3 3 0 0 0 3 17H1V16H15Z M17 10V13H21L19 10Z M4 18a2.2 2.2 0 1 1 4.4 0a2.2 2.2 0 1 1-4.4 0M16 18a2.2 2.2 0 1 1 4.4 0a2.2 2.2 0 1 1-4.4 0',
 escort:'M12 1L20 4V11Q20 17 12 23Q4 17 4 11V4Z M7 9L12 5L17 9V12L12 8L7 12Z M7 14L12 10L17 14V17L12 13L7 17Z',
 rescue:'M9 2H15V9H22V15H15V22H9V15H2V9H9Z',
 home:'M10 1H14V9H19L12 16L5 9H10Z M2 14H5V19H19V14H22V22H2Z',
 defend:'M12 1L21 5V12Q21 18 12 23Q3 18 3 12V5Z M12 5L7 7V12Q7 15 12 19Z',
 attack:'M10 0H14V3Q20 4 21 10H24V14H21Q20 20 14 21V24H10V21Q4 20 3 14H0V10H3Q4 4 10 3Z M12 6A6 6 0 1 0 12 18A6 6 0 1 0 12 6 M10 10H14V14H10Z',
 inbound:'M9 4H15L16 7H20V5H23V13H20V10H16L14 14H10L8 10H4V13H1V5H4V7H8Z M6 14L12 18L18 14V18L12 22L6 18Z',
 column:'M5 1H19V4H5Z M2 7H22V10H2Z M2 12L12 17L22 12V17L12 23L2 17Z',
 tank:'M3 12H21L23 16L20 20H4L1 16Z M5 10L7 5H14L16 7H23V9H16V10Z M6 15V17H18V15Z',
 radio:'M1 10H4V15H1Z M6 6H9V19H6Z M11 2H14V22H11Z M16 7H19V18H16Z M21 10H24V15H21Z',
 person:'M8 7A4 4 0 1 1 16 7A4 4 0 1 1 8 7 M3 21V17Q4 12 12 12Q20 12 21 17V21Z'
} satisfies Record<Mark|'radio'|'tank'|'person',string>;
// Shared color and outline for the objective rail, map and world pointer.
export const ally='#65d0ff',hostile='#ffac58',rescue='#78f1bd';
export const toneFor=(mark:SymbolId,danger:boolean)=>danger?hostile:mark==='rescue'?rescue:ally;
export const frameFor=(mark:SymbolId,danger:boolean)=>danger
 ?'M4 -4H20L29 4V19L12 30L-5 19V4Z':mark==='rescue'
 ?'M12 -5a17 17 0 1 0 .01 0Z':'M-4 2L2 -4H22L28 2V22L22 28H2L-4 22Z';
export type SymbolId=keyof typeof symbols;
export function icon(id:SymbolId){
 return '<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="'+symbols[id]+'"/></svg>';
}
