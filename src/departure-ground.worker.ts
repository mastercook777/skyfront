import {bakeField,bakeHorizon} from './terrain-art';

// The same deterministic terrain as world(), without a second renderer.
const field=bakeField(1024,704,true);
const horizon=bakeHorizon(768,650,true);
self.postMessage({field,horizon},{transfer:[field.buffer,horizon.buffer]});
