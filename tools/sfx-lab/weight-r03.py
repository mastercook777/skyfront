"""Render W1 and W2 with combat edits from the same recordings.
Run inside the lab with renders/parts02 and renders/parts03.
"""
from pathlib import Path
import runpy
import argparse
import json

assemble = runpy.run_path(str(Path(__file__).with_name('fold-r02.py')))['assemble']

# Stem, part, start, offset, duration, speed, dB, HP Hz, LP Hz, attack, release
SCORES = {
    "W1": [
        ["joint","R2",67,0,232,0.51,-15,130,6318,4,59],
        ["drive","S2",111,57,755,[0.49,1.17],-20,150,6000,97,151],
        ["joint","L1",205,374,285,0.92,-17,350,6552,5,45],
        ["drive","T2",280,132,601,[0.64,1.3],-15,78,1150,172,196],
        ["joint","R1",380,210,205,[0.61,1.17],-21,350,8700,42,29],
        ["joint","K1",488,90,440,0.75,-15,170,5300,22,91],
        ["joint","R2",621,651,242,0.58,-12,130,4758,6,55],
        ["drive","T1",633,332,392,[1.09,0.65],-16,95,3200,63,123],
        ["joint","R1",768,126,233,[0.73,0.48],-21,220,5000,35,42],
        ["joint","L1",849,528,218,0.49,-16,200,4700,7,99],
        ["lock","R2",1042,611,320,0.66,-10,140,5694,10,126],
        ["lock","K3",1075,292,448,1.02,-12,51,2250,9,179],
        ["lock","K1",1192,176,302,0.96,-28,230,6400,8,90],
        ["joint","H1",5,93,371,0.84,-15,72,1120,25,170],
        ["drive","H2",135,96,905,[0.58,1.15],-13,82,1350,211,232],
        ["joint","H1",610,483,398,0.85,-14,94,1550,39,204],
        ["lock","H5",1107,638,461,0.84,-10,67,1630,22,270],
        ["lock","H3",1168,0,382,0.54,-19,260,3900,2,209],
        ["joint","H2",831,937,233,0.77,-15,87,1130,63,113],
    ],
    "W2": [
        ["joint","R2",67,0,232,0.51,-15,130,6318,4,59],
        ["drive","S2",111,57,755,[0.49,1.17],-20,150,6000,97,151],
        ["joint","L1",205,374,285,0.92,-17,350,6552,5,45],
        ["drive","T2",280,132,601,[0.64,1.3],-15,78,1150,172,196],
        ["joint","R1",380,210,205,[0.61,1.17],-21,350,8700,42,29],
        ["joint","K1",488,90,440,0.75,-15,170,5300,22,91],
        ["joint","R2",621,651,242,0.58,-12,130,4758,6,55],
        ["drive","T1",633,332,392,[1.09,0.65],-16,95,3200,63,123],
        ["joint","R1",768,126,233,[0.73,0.48],-21,220,5000,35,42],
        ["joint","L1",849,528,218,0.49,-16,200,4700,7,99],
        ["lock","R2",1042,611,320,0.66,-10,140,5694,10,126],
        ["lock","K3",1075,292,448,1.02,-12,51,2250,9,179],
        ["lock","K1",1192,176,302,0.96,-28,230,6400,8,90],
        ["joint","H5",24,652,358,0.77,-14,96,1660,15,170],
        ["drive","H4",65,0,986,[1.47,2.12],-14,77,1010,138,213],
        ["drive","H5",193,49,856,[0.48,1.16],-13,110,1450,131,230],
        ["joint","H3",708,0,303,0.46,-21,190,3000,3,120],
        ["lock","H1",1070,63,498,0.71,-10,50,2150,21,231],
        ["lock","H5",1159,670,409,0.71,-15,100,850,18,251],
        ["joint","H1",604,125,323,0.78,-15,83,1080,34,162],
    ],
}

def combat(take, mode):
    # Keep the metal transients and decays at their natural pitch. Retain
    # only one large mid-motion joint on the fast upgrade.
    quick = mode == 'quick'
    opening = mode == 'open'
    shift = 216 if quick else 299 if opening else 351
    lock = 352 if quick else 585 if opening else 572
    drive = 40 if quick else 78 if opening else 65
    h = take == 'W1'
    layers = [
        ['joint','R2',0,8,119,.59,-15,150,5000,2,49],
        ['joint','H1' if h else 'H5',0,125 if h else 665,143 if quick else 208,.92,-14,82,1370,9,93],
        ['drive','H2' if h else 'H5',drive,142 if h else 340,lock-drive-33,
            [1.16,.59] if opening else [.58,1.19],-12,83,1440,53,85],
        ['drive','T1',drive+10,311,lock-drive-49,[1.23,.71] if opening else [.74,1.18],-16,116,2500,65,83],
        ['joint','R2',shift-49,666,135,.63,-13,156,5350,5,58],
        ['joint','H1',shift-54,490,149 if quick else 203,.85,-15,74,1360,15,69],
        ['lock','R2',lock-49,666,191,.67,-11,125,5650,7,76],
        ['lock','K3',lock-56,323,276,.85,-12,61,2060,8,141],
        ['lock','H5' if h else 'H1',lock-43,667 if h else 100,308,
            .91 if h else .78,-10,57,1810,13,173],
    ]
    if not quick:
        layers.append(['joint','L1',shift+64,529,143,.66,-16,175,5700,6,68])
    if opening:
        layers.append(['drive','S2',drive,102,382,[1.18,.57],-16,150,4100,62,125])
    else:
        layers.append(['drive','S2',drive,132,lock-drive-20,[.59,1.22],-17,175,4230,42,82])
    if not h:
        layers.append(['drive','H4',drive,297,lock-drive-24,[1.71,2.02],-15,80,920,87,127])
    return layers, lock+270

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('output',type=Path)
    parser.add_argument('--preview',action='store_true')
    args = parser.parse_args()
    out = args.output
    out.mkdir(parents=True,exist_ok=True)
    rows = []
    for take,layers in SCORES.items():
        rows.append(assemble(layers,take,out,args.preview))
        for mode in ('open','fold','quick'):
            edits,ms = combat(take,mode)
            rows.append(assemble(edits,take+'-'+mode,out,args.preview,size=ms*48,solo=False))
    if not args.preview:
        data = dict(model='OpenMOSS-Team/MOSS-SoundEffect-v2.0',rate=48000,units='ms',items=rows)
        (out/'manifest.json').write_text(json.dumps(data,indent=2)+'\n',encoding='utf8')

if __name__=='__main__':
    main()
