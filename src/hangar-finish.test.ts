import * as T from 'three';
import {expect,it} from 'vitest';
import {installProbe} from './hangar-finish';

it('keeps the carrier reflections local and releases the probe when leaving the dock',()=>{
 const scene=new T.Scene(),prior=new T.Texture();
 scene.environment=prior;scene.environmentIntensity=.7;
 const release=installProbe(scene);
 const environment=scene.environment!;
 expect(environment.mapping).toBe(T.EquirectangularReflectionMapping);
 expect(environment).not.toBe(prior);
 let released=false;
 environment.addEventListener('dispose',()=>{released=true;});
 release();
 expect(released).toBe(true);
 expect(scene.environment).toBe(prior);
 expect(scene.environmentIntensity).toBe(.7);
});
