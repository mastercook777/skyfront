# Missile lock first-use performance

Producer reports a short hitch on first missile acquisition in both real battle and SIM. Shared LockDisplay previously hid the shader mesh until input and allocated reticle DOM on demand. Both are plausible first-use stalls; the exact duration on producer hardware is not measured.

Warm the actual world radar material/geometry on the existing framebuffer during scene mount using a temporary isolated camera layer, matching light/fog settings, two-pixel scissor, disabled color writes, no clear or shadow update. Restore camera-layer, radar, scene and renderer states even on failure. Warm again after a WebGL context restore. Reserve four reusable reticles (three normal targets plus missile upgrade) before input, retain identity-based assignment. Prepare the existing audio graph and samples on scene entry without resuming a suspended context. No lock timing, range, targeting, attack, visual, or audio-content changes. Dispose radar resources with scene scope.

Browser regression instruments actual WebGL shader submissions before the first lock, verifies no new radar shader is submitted during two lock presses, checks the preallocated pool and hidden idle HUD, and exercises both formal Title-to-battle and SIM weapons entry on desktop/mobile. This tests cold initialization behavior, not a hardware FPS guarantee.
