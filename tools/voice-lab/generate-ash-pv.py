"""Campaign PV R1. Three synthetic performance guides, one R06-B speaker, no game bindings."""
import dataclasses, gc, hashlib, json, os, pathlib, subprocess, tempfile
import numpy as np
import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel

LAB = pathlib.Path("public/voice-lab")
BATCH = "P04-R1-ASH"
folder = BATCH.lower()
out = LAB / folder
out.mkdir(exist_ok=False)
base = json.loads((LAB / "p01/manifest.json").read_text())
ref = base["references"]["pilot"]
models = {"Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign": "5ecdb67327fd37bb2e042aab12ff7391903235d3",
          base["model"]: base["model_revision"]}
notes = {
    "A": ("温暖回望", "An easy, warm middle register, still recognizably the young ace he was. Remember flying with old friends, a small smile just audible. Light, connected, conversational."),
    "B": ("沉静克制", "A composed veteran pilot. Steady mid-low speaking voice. Precise, measured phrasing, quiet conviction and a gentle downward landing. Keep your feelings very private."),
    "C": ("疲惫与余温", "It is late. Your old squadron is scattered. A slightly worn grain, unhurried, with a little breath between thoughts. Let a fond memory soften the last few words. Stay fully voiced.")
}
identity = ("An American man in his early thirties, natural general American English. "
            "A pilot speaking intimately to one old friend in a quiet room. No announcer projection or theatrical trailer voice. ")
guide_text = "I remember the light on the wings. We used to fly out there together."
lines = [
    ("sky", "I · 童年", "When I was a boy… I believed there were no borders in the sky.", 3.1, 10),
    ("wings", "VI · 战友", "We were so young back then.", 1.1, 5),
    ("morning", "VII · 回到那天", "I still remember that morning. It was just another call for support. At least… that's what I thought.", 4.6, 15)
]
filters = {"clean": "highpass=f=70,loudnorm=I=-18:TP=-2:LRA=7",
           "radio": "highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3,loudnorm=I=-18:TP=-2:LRA=7"}

def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def write(p, data):
    p.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")

def load(name):
    return Qwen3TTSModel.from_pretrained(snapshot_download(name, revision=models[name]),
                                        device_map="cpu", dtype=torch.float32, attn_implementation="sdpa")

def valid(w, sr, lo, hi):
    return lo < w.size / sr < hi and np.isfinite(w).all() and np.max(np.abs(w)) > .01

torch.set_num_threads(4)
torch.set_num_interop_threads(1)
assert digest(pathlib.Path(ref["path"])) == ref["sha256"]
rows, hashes, guides = [], {}, {}
with tempfile.TemporaryDirectory() as tmp, torch.inference_mode():
    tmp = pathlib.Path(tmp)
    design = load(next(iter(models)))
    for i, (letter, (label, note)) in enumerate(notes.items()):
        for trial in range(3):
            seed = 26122000 + 10*i + trial
            torch.manual_seed(seed)
            ws, sr = design.generate_voice_design(text=guide_text, language="English",
                instruct=identity + note, max_new_tokens=175)
            w = np.asarray(ws[0]).reshape(-1)
            if valid(w, sr, 2.8, 11):
                break
        else:
            raise ValueError("guide " + letter)
        p = tmp / (letter + ".wav")
        sf.write(p, w, sr)
        guides[letter] = dict(label=label, instruction=identity + note, seed=seed, sha256=digest(p))
        print("Guide", letter, seed, len(w)/sr, flush=True)
    del design
    gc.collect()
    model = load(base["model"])
    master = model.create_voice_clone_prompt(ref_audio=ref["path"], ref_text=ref["text"], x_vector_only_mode=True)[0]
    prompts = {}
    for letter in notes:
        guide = model.create_voice_clone_prompt(ref_audio=str(tmp / (letter + ".wav")), ref_text=guide_text, x_vector_only_mode=False)[0]
        prompts[letter] = dataclasses.replace(guide, ref_spk_embedding=master.ref_spk_embedding)
    for i, (scene, title, text, lo, hi) in enumerate(lines):
        for j, (letter, (label, _)) in enumerate(notes.items()):
            event = "ash.pv." + scene
            uid = event + "." + letter.lower()
            p = tmp / "candidate.wav"
            candidates = []
            for trial in range(3):
                seed = 26122100 + i*100 + j*10 + trial
                torch.manual_seed(seed)
                ws, sr = model.generate_voice_clone(text=text, language="English",
                    voice_clone_prompt=[prompts[letter]], max_new_tokens=int(hi*13)+10)
                w = np.asarray(ws[0]).reshape(-1)
                if not valid(w, sr, lo, hi-.15):
                    continue
                sf.write(p, w, sr)
                sp = model.create_voice_clone_prompt(ref_audio=str(p), ref_text=text, x_vector_only_mode=True)[0]
                sim = float(torch.nn.functional.cosine_similarity(sp.ref_spk_embedding.flatten().float(),
                    master.ref_spk_embedding.flatten().float(), dim=0))
                candidates.append((sim, seed, w.copy(), sr))
                print(uid, seed, w.size/sr, sim, flush=True)
                if sim >= .82:
                    break
            assert candidates, uid
            sim, seed, w, sr = max(candidates, key=lambda c: c[0])
            sf.write(p, w, sr)
            files, encoded = {}, {}
            for mode, flt in filters.items():
                dest = out / (uid + "-" + mode + ".mp3")
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(p), "-af", flt, "-ar", "24000",
                                "-ac", "1", "-b:a", "96k", str(dest)], check=True)
                rel = dest.relative_to(LAB).as_posix()
                files[mode] = rel
                hashes[rel] = digest(dest)
                encoded[mode] = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries",
                    "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(dest)]))
            rows.append(dict(id=uid, role="pilot", phase="narration", voice=letter, voiceLabel=letter, style=label,
                scene=event, sceneLabel=title, eventId=event, text=text, files=files, seconds=round(w.size/sr,3),
                encoded_seconds=encoded, maxSeconds=hi, identity="R06-B", guide=letter, seed=seed,
                speaker_similarity=round(sim,4), source_revision=folder))
assert len(set(hashes.values())) == 18
write(out/"report.json", rows)
write(out/"manifest.json", dict(revision=BATCH, models=models, reference=ref, guides=guides, guide_text=guide_text,
      filters=filters, sha256=hashes, status="Audition only. Judge the clean narration."))
catalog = json.loads((LAB/"catalog.json").read_text())
catalog["versions"].append(dict(id=BATCH, label="Campaign PV · 多年后的 Ash · 声线初选",
    run=int(os.environ["GITHUB_RUN_ID"]), report=folder+"/report.json", items=rows))
catalog["latest"] = BATCH
write(LAB/"catalog.json", catalog)
