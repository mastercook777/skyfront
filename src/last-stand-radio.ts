// Exact P02-R8-LAST-STAND A/A radio takes accepted by the producer on 2026-12-18.
// Never fall back to the historical R04-B voice. Version the request to invalidate cached P01-R381 recordings.
export const LAST_STAND_ROSE = [
  {
    "id": "op.rally",
    "take": "op.rally.r8a",
    "text": "All units, regroup at HQ! Prepare for a counterattack!",
    "url": "last-stand/rally.mp3?voice=P02-R8-LAST-STAND",
    "sha256": "25f974153ccfdeb2191411964662d8a3a3458e91b249b014ff66e3e5fcac2d09"
  },
  {
    "id": "op.charge",
    "take": "op.charge.r8a",
    "text": "Counterattack! Now!",
    "url": "last-stand/charge.mp3?voice=P02-R8-LAST-STAND",
    "sha256": "d7a84a772f24450a6a0a9b81b54fc027ee78af67bf415dde5ac5fd9eb4372d24"
  }
] as const;
