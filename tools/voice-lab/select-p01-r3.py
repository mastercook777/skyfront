import hashlib,json,os,pathlib,shutil
lab=pathlib.Path('public/voice-lab')
target=lab/'p01-r3'
target.mkdir(parents=True,exist_ok=True)
def read(v,n):return json.loads((lab/v/n).read_text())
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
base=read('p01-r2','report.json')
original={r['id']:r for r in read('p01','report.json')}
manifests={v:read(v,'manifest.json') for v in ['p01','p01-r2']}
rows=[];hashes={}
for prev in base:
    source='p01' if prev['id']=='op.arrival' else 'p01-r2'
    row=dict(original[prev['id']] if source=='p01' else prev)
    row['source_revision']=source
    row['method']='exact P01 full briefing restored' if source=='p01' else 'exact approved P01-R2 retained'
    row['attempts']=0;row['wall']=0
    files={}
    for mode,path in row['files'].items():
        name=pathlib.Path(path).name
        src=lab/source/name
        assert digest(src)==manifests[source]['sha256'][name],src
        shutil.copyfile(src,target/name)
        assert digest(target/name)==digest(src)
        hashes[name]=digest(target/name)
        files[mode]='p01-r3/'+name
    row['files']=files
    assert all(0<s<=row['maxSeconds'] for s in row['encoded_seconds'].values())
    rows.append(row)
brief=next(r for r in rows if r['id']=='op.arrival')
assert brief['text']=='Secure the outposts. Push toward enemy HQ.'
assert brief['encoded_seconds']['clean']==3.024
assert len(rows)==13 and len(hashes)==26
assert sum(r['source_revision']=='p01' for r in rows)==1
assert next(r for r in rows if r['id']=='op.victory')['text']=='Mission complete. We did it!'
manifest={'revision':'P01-R3','model':manifests['p01']['model'],'model_revision':manifests['p01']['model_revision'],'locale':'en-US','status':'producer-approved R2 performances; full briefing restored for final review; no runtime bindings','source_manifests':{v:digest(lab/v/'manifest.json') for v in manifests},'sha256':hashes,'new_synthesis':0}
(target/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False))
(target/'report.json').write_text(json.dumps(rows,indent=2,ensure_ascii=False))
shutil.copyfile(lab/'p01-r2/LICENSE-NOTES.txt',target/'LICENSE-NOTES.txt')
(target/'index.html').write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>P01-R3</title><h1>P01-R3 · 完整任务简报</h1><p><a href="../?version=P01-R3">打开统一试听工作台</a></p><p><a href="report.json">台词及来源报告</a></p></html>')
catalog=json.loads((lab/'catalog.json').read_text())
catalog['versions']=[v for v in catalog['versions'] if v['id']!='P01-R3']+[dict(id='P01-R3',label='正式配音 · 完整简报',run=int(os.environ['GITHUB_RUN_ID']),archive='p01-r3/',report='p01-r3/report.json',items=rows)]
catalog['latest']='P01-R3'
seen=set()
for v in catalog['versions']:
    d=lab if v['id']=='R01' else lab/v['id'].lower()
    m=json.loads((d/'manifest.json').read_text())['sha256']
    for row in v['items']:
        for f in row['files'].values():
            assert f not in seen
            seen.add(f)
            assert digest(lab/f)==m[pathlib.Path(f).name],f
assert len(seen)==230
(lab/'catalog.json').write_text(json.dumps(catalog,indent=2,ensure_ascii=False))
print('PASS: 13 exact source takes, 26 MP3, all duration caps, 230 catalog checksums; no synthesis')
