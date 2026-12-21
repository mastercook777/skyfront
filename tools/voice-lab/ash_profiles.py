"""English Ash casting for Voice Lab generators. Run after draft_store hydrate."""
from dataclasses import replace
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CAST = json.loads(Path(__file__).with_name("ash-profiles.json").read_text(encoding="utf-8"))


def resolve(profile, perspective, guide, root=ROOT):
    """Return a fresh, serializable record for one cue. No last-used voice or guide."""
    spec = CAST["profiles"].get(profile)
    if not spec or spec["perspective"] != perspective:
        raise ValueError(f"Ash: incompatible profile {profile!r} for {perspective!r}")
    if guide not in spec["guides"]:
        raise ValueError(f"Ash: unapproved acting guide {guide!r} for {profile}")

    def source(key):
        entry = CAST["sources"][key]
        path = root / entry["path"]
        if hashlib.sha256(path.read_bytes()).hexdigest() != entry["sha256"]:
            raise ValueError(f"Ash: reference changed: {key}")
        return {"id": key, **entry}

    recipe = CAST["speakers"][spec["speaker"]]
    return dict(profile=profile, perspective=perspective, locale=CAST["locale"],
                model=CAST["model"], revision=CAST["revision"], speaker=spec["speaker"],
                base=source(recipe["base"]), baseWeight=recipe["baseWeight"],
                blend=[source(key) for key in recipe["blend"]], guide=source(guide))


def build_prompt(profile, perspective, guide, prompt, pcm):
    """Use the R23 prompt(x, text, embedding_only) and pcm(path) interfaces."""
    ref = resolve(profile, perspective, guide)
    def embedding(source):
        return prompt(pcm(ROOT / source["path"]), "", True).ref_spk_embedding

    speaker = embedding(ref["base"])
    if ref["blend"]:
        def unit(x):
            return x / x.norm()

        b = unit(sum(unit(embedding(src)).flatten() for src in ref["blend"]))
        w = ref["baseWeight"]
        mix = unit(w * unit(speaker).flatten() + (1 - w) * b)
        speaker = mix.reshape(speaker.shape) * speaker.norm()
    acting = ref["guide"]
    delivery = prompt(pcm(ROOT / acting["path"]), acting["text"], False)
    return replace(delivery, ref_spk_embedding=speaker), ref


def check_new_rows(batch, rows, items, root=ROOT):
    """Check new Ash takes at publication. Leave archived inputs and mixes alone."""
    catalog = {item["id"]: item for item in items}
    for row in rows:
        if not any(path.startswith(batch.lower() + "/") for path in row["files"].values()):
            continue
        item = catalog.get(row["id"], row)
        voice = row.get("voice", "")
        labels = " ".join(str(src.get(k, "")) for src in (row, item)
                          for k in ("speaker", "identity", "voiceLabel", "voice"))
        record = row.get("ashReference")
        if record is None:
            if voice == "ALL":
                continue
            named = re.search(r"(?<![a-z])ash(?![a-z])", labels, re.I)
            if not named and not (voice == "B2" and row.get("phase") == "narration"):
                continue
            raise ValueError(f"{row['id']}: declare ashReference using ash_profiles.resolve")
        profile = record["profile"]
        expected = resolve(profile, record["perspective"], record["guide"]["id"], root)
        if voice != profile or item.get("voice") != profile or record != expected:
            raise ValueError(f"{row['id']}: Ash voice or reference mismatch")


if __name__ == "__main__":
    for key, spec in CAST["profiles"].items():
        for name in spec["guides"]:
            print(key, name, resolve(key, spec["perspective"], name)["speaker"])
