"""Assemble the producer-selected opt-in performance catalog from immutable approved assets."""
import json,pathlib,hashlib,subprocess
LAB=pathlib.Path('public/voice-lab');DEST=LAB/'rehearsal-r12'
def read(p):return json.loads(p.read_text())
def remote(path):return subprocess.check_output(['git','show','refs/remotes/origin/voice-lab-assets:'+path])
def remote_json(path):return json.loads(remote(path))
def digest(b):return hashlib.sha256(b).hexdigest()
def write(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
a=remote_json('voice-lab-store/approvals/p01-r11.json')
b=remote_json('voice-lab-store/approvals/p01-r12.json')
assert a['summary']=={'pass':15,'fail':2,'pending':0} and a['selected_final_c']=='pilot.takedown.c1'
assert b['selected_final']=='op.launch-b' and b['decisions']['op.launch-b']['status']=='pass'
selected=next(x for x in b['approved'] if x['id']=='op.launch-b')
r11=read(LAB/'p01-r11/report.json')
old_hash=read(LAB/'p01-r11/manifest.json')['sha256']
approval={x['id']:x for x in a['approved']}
assert len(approval)==15 and 'pilot.takedown.c1' in approval
assert not set(approval)&{'pilot.takedown.c2','pilot.takedown.c3'}
r12=remote_json('public/voice-lab/p01-r12/report.json')
launch=next(x for x in r12 if x['id']==selected['id'])
assert launch['text']==selected['text']=="Vanguard, you're cleared for launch."
assert launch['files']==selected['files'] and launch['encoded_seconds']==selected['encoded_seconds']
assert 1.25+launch['encoded_seconds']['radio']<3.92
DEST.mkdir(parents=True,exist_ok=True)
files={};hashes={}
for mode,path in selected['files'].items():
    raw=remote('public/voice-lab/'+path);assert digest(raw)==selected['sha256'][mode],path
    dest=DEST/pathlib.Path(path).name;dest.write_bytes(raw)
    rel=str(dest.relative_to(LAB));files[mode]=rel;hashes[rel]=digest(raw)
    subprocess.run(['ffmpeg','-v','error','-i',str(dest),'-f','null','-'],check=True)
rows=[];provisional=[];counts={}
for row in r11:
    if row['phase']=='battle':
        if row['id'] not in approval:continue
        record=approval[row['id']];assert row['text']==record['text'] and row['files']==record['files']
        for mode,rel in row['files'].items():
            assert digest((LAB/rel).read_bytes())==record['sha256'][mode]==old_hash[rel],rel
            hashes[rel]=old_hash[rel]
        counts[row['eventId']]=counts.get(row['eventId'],0)+1
    elif row['id']=='op.launch':
        row=dict(row,text=launch['text'],shortText=launch['text'],files=files,seconds=launch['seconds'],encoded_seconds=launch['encoded_seconds'],source_revision='p01-r12',identity=launch['identity'],direction=launch['direction'],method='exact approved R12-B; no re-encoding',voice='B',voiceLabel='B · R12 approved')
    else:
        provisional.append(row['id'])
        for rel in row['files'].values():
            assert digest((LAB/rel).read_bytes())==old_hash[rel],rel
            hashes[rel]=old_hash[rel]
    rows.append(row)
assert counts==a['counts'] and len(rows)==23 and len(provisional)==7
assert len({r['id'] for r in rows})==23 and len(hashes)==46
write(DEST/'report.json',rows)
write(DEST/'manifest.json',dict(status='opt-in rehearsal only',launch='P01-R12/op.launch-b',battle='P01-R11',approved_battle_ids=sorted(approval),provisional_nonbattle_ids=provisional,sha256=hashes))
print('PASS 15 approved battle cues, R12-B launch and 7 unchanged provisional nonbattle cues; exact 46 audio hashes')
