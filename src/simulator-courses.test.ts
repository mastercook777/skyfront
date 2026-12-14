import {describe,it,expect} from 'vitest';
import {courses,parseCourse,simHref,simReturn,flightGates,courseTargets,airliftDrop,airliftPad} from './simulator-courses';
import {walkable} from './map';
import {hqRepairZone} from './operations';
describe('simulator courses',()=>{
 it('defaults to free and encodes explicit valid choices',()=>{expect(parseCourse(null)).toBe('free');expect(parseCourse('invalid')).toBe('free');expect(simHref('free')).toBe('./game.html?sim=1');for(const c of courses){expect(parseCourse(c.id)).toBe(c.id);expect(simReturn(c.id)).toContain('view=simulator');}});
 it('uses legal positions for real targets and airlift',()=>{expect(courseTargets('ground')).toHaveLength(3);expect(courseTargets('weapons')).toHaveLength(4);expect(courseTargets('flight')).toHaveLength(0);expect(walkable(airliftDrop.x,airliftDrop.z)).toBe(true);expect(hqRepairZone(airliftPad.x,airliftPad.z)).toBe(true);expect(flightGates).toHaveLength(3);});
});
