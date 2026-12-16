"""Generate four synchronized Foley families in three batches on a CPU."""
import sys
import json
import os
from pathlib import Path
from time import monotonic

os.environ.setdefault('TORCHDYNAMO_DISABLE', '1')
import numpy as np
import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from moss_soundeffect_v2 import MossSoundEffectPipeline

MODEL = 'OpenMOSS-Team/MOSS-SoundEffect-v2.0'
REVISION = '517659da401f2702565ddafda9379efc7ccfc6ab'
PROMPTS = {
    'A': 'A massive steel mechanism shifting into gear. A sharp latch clicks, heavy geared plates rapidly slide and slam into place with a deep solid metal clunk.',
    'B': 'A powerful hydraulic ram retracts quickly with a short pressurized air hiss, a low straining mechanical slide, then one hard steel locking thunk.',
    'C': 'A vintage science fiction robot transforming in a single fast movement. Stepped rising electric servo whirr, interlocking mechanical ratchets, a punchy metallic snap at the end.',
    'D': 'Aircraft landing gear folding up. A short motorized whine under load, large aluminum bay doors shut together with a tight double clack.',
}
TAIL = ' Close dry isolated sound effect in a quiet studio.'
SEEDS = (8713, 6151, 2947)
SECONDS = 1.7
STEPS = 44

@torch.inference_mode()
def main():
    only = int(sys.argv[1]) if len(sys.argv)>1 else None
    out = Path('sfx-renders')
    out.mkdir(exist_ok=True)
    print('Download', MODEL, REVISION, flush=True)
    local = snapshot_download(MODEL, revision=REVISION, max_workers=3)
    # Keep Qwen compact. CPU convolutions and the denoiser use float32.
    pipe = MossSoundEffectPipeline.from_pretrained(local, device='cpu', torch_dtype=torch.bfloat16)
    engine = pipe.engine
    engine.torch_dtype = torch.float32
    engine.dit.float().eval()
    engine.vae.float().eval()
    # Qwen uses a causal mask. Skip padded positions during text encoding
    # and restore the exact zero tail expected by the diffusion model.
    tokenizer = engine.prompter.tokenizer
    text_len = tokenizer.seq_len
    tokenizer.seq_len = 80
    encode = engine.prompter.encode_prompt
    cache = {}
    def encode_float(prompt, positive, device):
        key = (str(prompt), positive)
        if key not in cache:
            encoded = encode(prompt, positive=positive, device=device).float()
            cache[key] = torch.nn.functional.pad(encoded,(0,0,0,text_len-encoded.size(1)))
        return cache[key]
    engine.prompter.encode_prompt = encode_float
    prompts = [p + TAIL + f' duration: {SECONDS:.1f}s' for p in PROMPTS.values()]
    for prompt in prompts:
        assert len(tokenizer.tokenizer.encode(prompt)) <= tokenizer.seq_len
    rate = pipe.sample_rate
    manifest = dict(model=MODEL, revision=REVISION, seconds=SECONDS, steps=STEPS,
                    rate=rate, contextSeconds=pipe.max_inference_seconds, cfg=4, shift=5, items=[])
    for batch, seed in enumerate(SEEDS, 1):
        if only and batch != only:
            continue
        start = monotonic()
        def progress(steps):
            for i, step in enumerate(steps):
                if i % 10 == 0:
                    print('Batch', batch, 'step', i, 'elapsed', round(monotonic()-start, 1))
                yield step
        # Use the full training context. Cropping the latent itself produces noise.
        audio = engine(prompt=prompts, negative_prompt='', seed=seed, cfg_scale=4.,
                       sigma_shift=5., num_inference_steps=STEPS, num_samples=rate*pipe.max_inference_seconds,
                       num_channels=1, progress_bar_cmd=progress)
        assert len(audio) == len(prompts)
        for index, group in enumerate(PROMPTS):
            take = f'{group}{batch}'
            samples = audio[index, 0, :round(rate*SECONDS)].float().cpu().numpy()
            peak = float(np.abs(samples).max())
            print(take, samples.shape, peak, float(samples.std()))
            if not np.isfinite(peak) or samples.std() < 1e-5:
                raise ValueError(f'Invalid waveform for {take}')
            sf.write(out / f'{take}.wav', samples, rate, subtype='FLOAT')
            manifest['items'].append(dict(id=take, prompt=prompts[index], seed=seed, index=index))
        (out / (f'render-{only}.json' if only else 'render.json')).write_text(json.dumps(manifest, indent=2))
        print('Finished batch', batch, round(monotonic()-start, 1))

if __name__ == '__main__':
    main()
