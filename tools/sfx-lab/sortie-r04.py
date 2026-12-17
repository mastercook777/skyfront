"""Build the carrier stems from isolated recordings in parts02, parts03 and parts04.
Run in the sound lab with an explicit destination. Reuses the W series editor.
"""
from pathlib import Path
import runpy, argparse, json, hashlib
import numpy as np
import soundfile as sf
from master import measure

root = Path(__file__).resolve().parent
edit = runpy.run_path(str(root / 'fold-r02.py'))['edit']
new = {a['id'] for a in json.loads((root / 'parts-r04.json').read_text(encoding='utf8'))}
# part, start ms, source offset ms, length ms, speed, reference dB, HP Hz, LP Hz, fades ms
score = {
    "bay": [
        ["B1",0,42,3200,[0.46,0.81],-22,68,1490,720,1500],
        ["A1",216,72,1270,[0.54,0.93],-21,138,1850,622,503],
        ["V1",265,92,561,0.69,-31,430,4700,151,233],
        ["H4",546,82,1530,[0.74,1.18],-23,59,790,315,762],
    ],
    "trolley": [
        ["K1",0,181,348,0.76,-17,200,5600,13,107],
        ["H1",0,130,453,0.85,-16,63,1430,18,220],
        ["V1",39,86,554,0.69,-25,195,5500,21,282],
        ["H2",54,460,530,[0.45,1],-18,83,1140,98,140],
        ["L1",373,412,371,0.83,-19,163,6900,6,111],
        ["T1",443,68,722,[0.53,1.35],-16,89,3600,89,195],
        ["H2",590,41,1688,[0.62,1.12],-17,88,2170,316,401],
        ["T2",799,52,1548,[0.93,0.58],-19,83,1520,371,443],
        ["R1",1295,49,690,[0.81,0.58],-31,270,3800,118,190],
        ["H5",1700,119,1001,[1.09,0.88],-18,71,2030,178,284],
        ["H1",2359,104,461,0.78,-12,51,1830,21,251],
        ["R2",2356,645,288,0.72,-15,100,5250,8,101],
        ["V1",2375,56,441,0.79,-25,277,6800,46,191],
    ],
    "lift": [
        ["R2",0,0,268,0.57,-16,133,5750,6,89],
        ["H4",16,131,2226,[0.53,0.81],-15,51,804,175,454],
        ["G1",34,27,2301,[0.68,1.31],-14,77,2700,164,384],
        ["H2",355,74,1750,[0.73,0.91],-18,100,1013,430,470],
        ["V1",0,80,653,0.64,-24,200,4900,39,411],
        ["T1",1420,112,741,[1.21,0.52],-20,131,1830,208,227],
        ["S2",1484,41,835,[1.27,0.51],-21,118,2650,216,126],
        ["H5",2234,631,526,0.77,-17,53,1100,16,321],
        ["K3",2256,302,458,0.79,-16,51,1600,10,260],
        ["L1",2239,505,319,0.61,-19,187,4650,7,90],
        ["V1",2321,118,439,0.67,-31,233,4100,26,249],
    ],
    "spin": [
        ["J1",0,74,1810,[0.76,1.44],-17,112,3500,629,125],
        ["J2",322,75,1488,[0.48,0.8],-23,65,870,1018,146],
        ["S2",1269,49,532,[0.86,1.35],-22,360,3300,289,109],
        ["L1",1517,385,292,0.84,-22,280,6900,13,84],
    ],
    "kick": [
        ["C1",0,491,230,0.78,-12,160,8200,3,123],
        ["R2",0,689,237,0.61,-11,145,5900,3,84],
        ["H1",0,113,574,[1.05,0.69],-11,58,2470,4,456],
        ["K3",0,362,345,0.71,-11,43,1300,4,144],
        ["V1",0,98,472,1.1,-20,280,8300,12,227],
        ["J2",11,0,1134,[0.9,1.16],-17,88,3650,53,940],
        ["J1",124,1210,1012,[1.28,0.71],-21,197,3420,139,456],
        ["T1",15,131,471,[1.1,1.67],-17,141,4600,41,219],
    ],
    "tunnel": [
        ["A1",0,123,1435,[1.06,1.68],-19,124,3920,197,411],
        ["H5",36,76,1012,1.12,-20,85,1210,125,289],
        ["J2",201,296,1217,[0.69,1.13],-22,96,2000,228,375],
        ["V1",1002,118,433,1.12,-29,332,6500,174,200],
    ],
    "sky": [
        ["J3",0,810,2413,[1.03,0.58],-15,94,5200,229,1041],
        ["J2",0,287,2578,[0.88,0.51],-19,57,1830,256,1929],
        ["A1",0,376,868,[1.79,0.68],-21,430,5700,153,577],
        ["B1",402,84,2418,0.76,-26,70,1750,535,1158],
    ],
}
timing = [
    {"id":"bay","anchor":"start","ms":0,"length":3250,"gain":0.39},
    {"id":"trolley","anchor":"start","ms":620,"length":2820,"gain":0.56},
    {"id":"lift","anchor":"lock","ms":-2350,"length":2760,"gain":0.45},
    {"id":"spin","anchor":"release","ms":-1930,"length":1810,"gain":0.39},
    {"id":"kick","anchor":"release","ms":0,"length":1430,"gain":0.69},
    {"id":"tunnel","anchor":"release","ms":285,"length":1435,"gain":0.5},
    {"id":"sky","anchor":"release","ms":1350,"length":2820,"gain":0.45},
]

def render(out, probe):
    out.mkdir(exist_ok=True, parents=True)
    stems = []
    for mark in timing:
        name = mark['id']
        size = mark['length'] * 48
        mix = np.zeros(size)
        edits = []
        for part,*args in score[name]:
            layer, meta = edit(part, *args, size=size, folder='renders/parts04' if part in new else None)
            edits.append(meta)
            mix += layer
        # Keep the relative level of quiet backgrounds, the engine and the release.
        mix = .85*np.tanh(mix/.85)
        dst = out/(name+'.wav')
        sf.write(dst,mix,48000,subtype='PCM_16')
        row = dict(**mark,sha256=hashlib.sha256(dst.read_bytes()).hexdigest(),edits=edits)
        if probe:
            row['lufs'],row['truePeak']=measure(dst)
            assert row['truePeak'] < -1.25, row['truePeak']
        print(name,round(np.max(abs(mix)),3),row.get('lufs'),row.get('truePeak'))
        stems.append(row)
    data=dict(rate=48000,model='OpenMOSS-Team/MOSS-SoundEffect-v2.0',units='ms',stems=stems)
    (out/'cues.json').write_text(json.dumps(data,indent=2)+'\n',encoding='utf8')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('output',type=Path)
    parser.add_argument('--preview',action='store_true')
    args=parser.parse_args()
    render(args.output,not args.preview)
