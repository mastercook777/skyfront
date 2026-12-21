"""Append-only Voice Lab draft publishing, independent of game releases.
Usage: hydrate before generating; publish BATCH after generation; verify BATCH locally.
The branch is a data store, never a game runtime source. Git compare-and-swap
(push non-fast-forward rejection + retry) serializes concurrent producers.
"""
import argparse, hashlib, json, os, pathlib, re, subprocess, tempfile, time, shutil
from datetime import datetime, timezone
ROOT=pathlib.Path(__file__).resolve().parents[2]
LAB=ROOT/'public/voice-lab'
BRANCH='voice-lab-assets'
REG=pathlib.Path('voice-lab-store/catalog.json')
SCHEMA='skyfront.voice-draft-store.v1'
ID=re.compile(r'^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$')
REL=re.compile(r'^[A-Za-z0-9][A-Za-z0-9._/-]{0,240}$')
def safe(p):
    assert isinstance(p,str) and REL.fullmatch(p) and all(x not in ('','.','..') for x in p.split('/')),p
    return p
def read(p):return json.loads(p.read_text(encoding='utf-8'))
def write(p,x):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def hashfile(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def git(*a,cwd=ROOT,check=True):return subprocess.run(['git',*a],cwd=cwd,check=check,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
def out(*a,cwd=ROOT):return git(*a,cwd=cwd).stdout
def get_registry(ref='FETCH_HEAD'):
    c=json.loads(out('show',ref+':'+str(REG)))
    assert c['schema']==SCHEMA and isinstance(c['versions'],list)
    ids=[x['version']['id'] for x in c['versions']];assert len(set(ids))==len(ids)
    return c
def fetch():
    local='refs/voice-lab-fetch/'+str(os.getpid())
    git('fetch','--no-tags','--no-write-fetch-head','origin','+refs/heads/'+BRANCH+':'+local)
    return out('rev-parse',local).decode().strip()
def verify(batch,lab=LAB,decode=True):
    assert ID.fullmatch(batch)
    c=read(lab/'catalog.json');matches=[v for v in c['versions'] if v['id']==batch];assert len(matches)==1,batch
    v=matches[0];report=safe(v['report']);folder=pathlib.PurePosixPath(report).parent
    assert str(folder)==batch.lower() and report==str(folder/'report.json'),report
    manifest=str(folder/'manifest.json');m=read(lab/manifest);assert m['revision']==batch
    rows=read(lab/report);assert isinstance(rows,list) and rows
    indexed={r['id']:r for r in rows};assert len(indexed)==len(rows)
    items=v['items'];assert isinstance(items,list) and items and len({r['id'] for r in items})==len(items)
    for item in items:
        r=indexed[item['id']];assert item['files']==r['files'] and item['text']==r['text'],item['id']
    hashes=m['sha256'];assert isinstance(hashes,dict) and hashes
    paths={report,manifest}
    checked={}
    for r in rows:
        assert isinstance(r['text'],str) and r['text'].strip() and r['role'] in ('operator','pilot'),r['id']
        assert set(r['files'])=={'clean','radio'},r['id']
        for mode,rel in r['files'].items():
            rel=safe(rel);assert rel.endswith('.mp3'),rel
            p=lab/rel;assert p.is_file() and not p.is_symlink(),rel
            h=hashfile(p);assert hashes.get(rel,hashes.get(p.name))==h,(rel,'manifest hash mismatch')
            if rel not in checked:
                if decode:
                    subprocess.run(['ffmpeg','-v','error','-i',str(p),'-f','null','-'],check=True)
                    seconds=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(p)],text=True))
                    assert 0<seconds<=float(r['maxSeconds'])+.015,(rel,seconds,r['maxSeconds'])
                    assert abs(seconds-float(r['encoded_seconds'][mode]))<.12,(rel,seconds)
                checked[rel]=h
            paths.add(rel)
    # Validate all manifest audio hashes, including any not in report.
    assert set(hashes)==set(checked) or set(hashes)=={pathlib.Path(p).name for p in checked},'manifest/report audio mismatch'
    if v.get('review'):
        review=safe(v['review']);seed=read(lab/review)
        assert seed['batch']==batch and set(seed['decisions'])<={i['id'] for i in items}
        assert all(x['status'] in ('pass','fail','pending') for x in seed['decisions'].values())
        paths.add(review)
    assets={p:hashfile(lab/p) for p in sorted(paths)}
    print('Validated',batch,len(items),'auditions',len(checked),'audio files',flush=True)
    return {'version':v,'assets':assets}
def merge_catalog(c,registry):
    existing={v['id']:v for v in c['versions']}
    for entry in registry['versions']:
        v=entry['version'];prior=existing.get(v['id'])
        if prior:
            assert prior['items']==v['items'],('version collision',v['id'])
        else:
            c['versions'].append(v);existing[v['id']]=v;c['latest']=v['id']
    return c
def hydrate():
    ref=fetch();registry=get_registry(ref)
    c=read(LAB/'catalog.json');merge_catalog(c,registry)
    for entry in registry['versions']:
        for rel,h in entry['assets'].items():
            rel=safe(rel);p=LAB/rel
            if p.exists():assert hashfile(p)==h,('immutable asset collision',rel)
            else:
                b=out('show',ref+':public/voice-lab/'+rel);assert hashlib.sha256(b).hexdigest()==h,rel
                p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
    write(LAB/'catalog.json',c)
    print('Hydrated draft store',ref,len(registry['versions']),flush=True)
def publish(batch):
    entry=verify(batch)
    for attempt in range(8):
        ref=fetch();registry=get_registry(ref)
        prior=next((x for x in registry['versions'] if x['version']['id']==batch),None)
        if prior:
            assert prior['version']==entry['version'] and prior['assets']==entry['assets'],('immutable batch already exists',batch)
            print('Already published',batch,ref,flush=True);return ref
        # New drafts only. Previously published reports retain their original schema.
        from ash_profiles import check_new_rows
        check_new_rows(batch, read(LAB / entry['version']['report']), entry['version']['items'])
        # Refuse edits to previously accepted or published files, including shared references.
        with tempfile.TemporaryDirectory(prefix='voice-store-') as d:
            work=pathlib.Path(d)/'checkout'
            git('worktree','add','--detach',str(work),ref)
            try:
                for rel,h in entry['assets'].items():
                    src=LAB/rel;dst=work/'public/voice-lab'/rel
                    if dst.exists():
                        assert hashfile(dst)==h,('immutable file collision',rel)
                    else:
                        dst.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(src,dst)
                    assert hashfile(dst)==h,rel
                registry['versions'].append(dict(entry,publishedAt=datetime.now(timezone.utc).isoformat()))
                write(work/REG,registry)
                git('add',str(REG),'public/voice-lab',cwd=work)
                git('-c','user.name=github-actions[bot]','-c','user.email=41898282+github-actions[bot]@users.noreply.github.com','commit','-m','Voice Lab draft '+batch,cwd=work)
                head=out('rev-parse','HEAD',cwd=work).decode().strip()
                result=git('push','origin','HEAD:refs/heads/'+BRANCH,cwd=work,check=False)
                if result.returncode==0:
                    print('Published draft',batch,head,flush=True);return head
                print('Concurrent push or network failure; re-fetch and retry',attempt+1,result.stderr.decode()[-500:],flush=True)
            finally:git('worktree','remove','--force',str(work),check=False)
        time.sleep(min(2**attempt,12))
    raise RuntimeError('Could not publish draft store after 8 attempts')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('command',choices=['hydrate','publish','verify']);p.add_argument('batch',nargs='?');a=p.parse_args()
    if a.command=='hydrate':hydrate()
    else:
        assert a.batch
        if a.command=='verify':verify(a.batch)
        else:publish(a.batch)
