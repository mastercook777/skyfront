// Form is zero in flight and one on the ground. Keep these visual keyframes
// and the direction-aware mechanical cue schedule in one source of truth.
export const noseFold={start:.12,mid:.46,end:.90} as const;
export const transformStages=[{at:0,kind:'transformRelease'},{at:noseFold.start,kind:'transformDrive'},{at:noseFold.mid,kind:'transformShift'},{at:noseFold.end,kind:'transformLock'}] as const;
export const reverseTransformStages=[{at:0,kind:'transformRelease'},{at:1-noseFold.end,kind:'transformDrive'},{at:1-noseFold.mid,kind:'transformShift'},{at:1-noseFold.start,kind:'transformLock'}] as const;
