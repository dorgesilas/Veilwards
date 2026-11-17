"""Authorized release-only transformations and verified atomic publication."""
import sys
sys.dont_write_bytecode=True
import argparse, copy, ctypes, errno, json, os, re, shutil, subprocess, tempfile, zipfile
from pathlib import Path
from m1_core import ROOT, INPUTS, ENGINE, require, sha, canonical, check_static, check_receipt, source_dir, render, write_json, M1Error
from registration import encoded, recipe_id, candidate_source_id, parent_archive, differences


def identity(version):
    require(isinstance(version,str) and re.fullmatch(r'[1-9][0-9]*\.(?:0|[1-9][0-9]*)(?:\.(?:0|[1-9][0-9]*))?',version),'E_RELEASE_ID','canonical numeric version required')
    return 'v'+version.replace('.','-')


def advancing_version(auth,index):
    def numeric(v):
        values=tuple(map(int,v.split('.')))
        return values+(0,)*(3-len(values))
    current=index['profiles'][index['latest_approved_release']]['label'].removeprefix('v')
    require(numeric(auth['version'])>numeric(current),'E_RELEASE_ID','release version must advance the official version')
    require(not any(p['role']=='official_release' and numeric(p['label'].removeprefix('v'))==numeric(auth['version']) for p in index['profiles'].values()),'E_RELEASE_COLLISION','release version already exists')


def authorization(auth,index):
    require(isinstance(auth,dict) and auth.get('operation')=='promote' and auth.get('schema')==1,'E_AUTHORIZATION','explicit promotion authorization required')
    for name in ['authorized_by','reference','reason']:
        require(isinstance(auth.get(name),str) and auth[name].strip(),'E_AUTHORIZATION',name)
    key=identity(auth.get('version'))
    require(auth.get('release_id')==key,'E_RELEASE_ID','release ID/version mismatch')
    parent=index['profiles'].get(auth.get('candidate_id'))
    require(parent is not None and parent['role']=='development_candidate','E_PARENT','eligible candidate required')
    require(parent['source_id']==auth.get('candidate_source_id'),'E_PARENT','candidate source mismatch')
    require(isinstance(auth.get('candidate_archive_sha256'),str) and re.fullmatch('[a-f0-9]{64}',auth['candidate_archive_sha256']), 'E_AUTHORIZATION','exact archive SHA required')
    require(type(auth.get('expected_revision')) is int and isinstance(auth.get('expected_index_sha256'),str) and isinstance(auth.get('expected_toolchain_id'),str),'E_AUTHORIZATION','expected registry and toolkit identity required')
    return key,parent


def transformed(parent,version):
    data={n:(source_dir(parent['id'])/n).read_bytes() for n in set(parent['inputs'])|set(parent['test_bundle'])}
    labels={'template_title':'Veilwards — v'+version+' — Official Development Release',
            'template_brand':'OFFICIAL · v'+version,'solo_brand':'SOLO · OFFICIAL · v'+version}
    for path,keys in [('src/index.template.html',['template_title','template_brand']),('src/engine/08_game_loop_and_boot.part',['solo_brand'])]:
        s=data[path].decode()
        for name in keys:
            require(s.count(parent['labels'][name])==1,'E_RELEASE_TRANSFORM',path+': '+name)
            s=s.replace(parent['labels'][name],labels[name])
        data[path]=s.encode()
    path='src/engine/03a_combat_effects_and_upgrade_registry.part';s=data[path].decode()
    # These literals exist only in diagnostic report metadata. No general replacement.
    pattern=r"metadata:\{buildId:'[^']+',parentCandidateId:'[^']+',\s*parentSourceId:'[a-f0-9]{64}'"
    replacement="metadata:{buildId:'v"+version+"',parentCandidateId:'"+parent['id']+"',\n  parentSourceId:'"+parent['source_id']+"'"
    s,count=re.subn(pattern,lambda m:replacement,s)
    require(count==1,'E_RELEASE_TRANSFORM','one explicit recorder identity required')
    data[path]=s.encode()
    return data,labels


def profile_for(auth,parent,archive,root):
    key=identity(auth['version']);bundle,labels=transformed(parent,auth['version'])
    for n,b in bundle.items():require((root/n).read_bytes()==b,'E_RELEASE_TRANSFORM','unauthorized source/test difference: '+n)
    rows,patch=differences(parent,bundle)
    p={k:copy.deepcopy(parent[k]) for k in ['engine_order','test_bundle','inventory','tests','regression_sha256','comparisons','zip_timestamp','protocol','wireVersion','checkpoint_schema']}
    p.update(id=key,kind='promoted',role='official_release',label='v'+auth['version'],labels=labels,
        parent={'id':parent['id'],'source_id':parent['source_id'],'manifest_sha256':sha(encoded(parent)),'archive':archive},
        build_recipe_sha256=recipe_id(),authorization_sha256=sha(canonical(auth)),changes=rows,diff_sha256=sha(patch),
        inputs={n:sha(bundle[n]) for n in sorted(INPUTS)},package_root='Veilwards_v'+auth['version']+'_Official_Release',
        artifacts={n:{} for n in ['index.html','game3d.mjs','p2p_transport.mjs','Veilwards_v'+auth['version']+'_Solo.html','Veilwards_v'+auth['version']+'_Itch_Multiplayer.zip']})
    p['artifacts']={n:{'sha256':sha(b),'size_bytes':len(b)} for n,b in render(key,p,root,staged=True).items()}
    p['source_id']=candidate_source_id(p)
    return p,patch


def validate_release(key,p,index):
    folder=ROOT/'registry/promotions'/key
    auth=json.loads((folder/'authorization.json').read_bytes());actual,parent=authorization(auth,index)
    require(actual==key,'E_RELEASE_ID',key)
    ref=p['parent']['archive']
    require(ref['sha256']==auth['candidate_archive_sha256'] and ref['object_name']==ref['sha256']+'.zip','E_PARENT_ARCHIVE','release ancestry archive')
    expected,patch=profile_for(auth,parent,ref,source_dir(key))
    require(expected==p and (folder/'SOURCE_DIFF.patch').read_bytes()==patch,'E_PROMOTION','release must match exact authorized transformations')
    receipt=json.loads((folder/'candidate_receipt.json').read_bytes())
    require(receipt['status']=='verified' and receipt['source_id']==parent['source_id'] and
        receipt['test_counts']==dict(tests=parent['tests'],**{'pass':parent['tests'],'fail':0,'skipped':0,'cancelled':0,'todo':0}) and
        receipt['release_index_sha256']==auth['expected_index_sha256'] and receipt['toolchain_id']==auth['expected_toolchain_id'], 'E_PROMOTION','verified parent decision binding')
    before=json.loads((ROOT/f"registry/events/{auth['expected_revision']:06d}.json").read_bytes())['index']
    advancing_version(auth,before)
    require(sha(encoded(before))==auth['expected_index_sha256'] and key not in before['profiles'] and before['profiles'][parent['id']]==parent,'E_PROMOTION','authorization predecessor mismatch')
    event=json.loads((ROOT/f"registry/events/{auth['expected_revision']+1:06d}.json").read_bytes())
    require(event['operation']=='promote' and event['profile']==key and event['decision']==auth,'E_PROMOTION','promotion decision/event mismatch')


def inventory_digest(root):
    require(not any(p.is_symlink() for p in root.rglob('*')),'E_SYMLINK','source workspace')
    return sha(canonical({p.relative_to(root).as_posix():sha(p.read_bytes()) for p in root.rglob('*') if p.is_file()}))


def run(root,*args):
    r=subprocess.run([sys.executable,'-B',*map(str,args)],cwd=root,capture_output=True,text=True)
    require(r.returncode==0,'E_PROMOTION_VERIFY',r.stdout[-3000:]+r.stderr[-3000:])
    return r.stdout


def atomic_publish(stage,destination):
    # Linux renameat2 provides non-overwrite atomically, including concurrent collisions.
    libc=ctypes.CDLL(None,use_errno=True)
    require(hasattr(libc,'renameat2'),'E_ATOMIC_UNSUPPORTED','renameat2 required; no overwrite fallback')
    rename=libc.renameat2;rename.argtypes=[ctypes.c_int,ctypes.c_char_p,ctypes.c_int,ctypes.c_char_p,ctypes.c_uint];rename.restype=ctypes.c_int
    if rename(-100,os.fsencode(stage),-100,os.fsencode(destination),1)!=0:
        error=ctypes.get_errno()
        raise M1Error('E_PUBLICATION: '+os.strerror(error))
    fd=os.open(destination.parent,os.O_RDONLY|os.O_DIRECTORY)
    try:os.fsync(fd)
    finally:os.close(fd)


def promote(auth,archive,destination,fail_at=None):
    index,seal=check_static();key,parent=authorization(auth,index)
    require(key not in index['profiles'],'E_RELEASE_COLLISION',key)
    advancing_version(auth,index)
    require((index['revision'],sha(encoded(index)),seal['toolchain_id'])==(auth['expected_revision'],auth['expected_index_sha256'],auth['expected_toolchain_id']),'E_STALE_PROMOTION','registry/toolkit changed')
    archive=archive.resolve();destination=destination.absolute()
    require(not destination.exists() and not destination.is_symlink() and not destination.is_relative_to(ROOT),'E_WORKSPACE','new external destination required')
    destination=destination.parent.resolve()/destination.name
    require(not destination.is_relative_to(ROOT),'E_WORKSPACE','resolved destination must be external')
    require(sha(archive.read_bytes())==auth['candidate_archive_sha256'],'E_PARENT_ARCHIVE','candidate ZIP checksum mismatch')
    ref=parent_archive(archive,parent);receipt=check_receipt(parent['id'],index,seal)
    baseline=inventory_digest(ROOT);archive_hash=sha(archive.read_bytes())
    destination.parent.mkdir(parents=True,exist_ok=True)
    def checkpoint(name):
        require(fail_at!=name,'E_INJECTED_FAILURE',name)
    with tempfile.TemporaryDirectory(prefix='.veilwards-promotion-',dir=destination.parent) as temporary:
        bundle=Path(temporary)/'publication';bundle.mkdir();stage=bundle/'toolkit';shutil.copytree(ROOT,stage)
        data,labels=transformed(parent,auth['version']);release_root=stage/'versions'/key
        for n,b in data.items():
            f=release_root/n;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b)
        profile,patch=profile_for(auth,parent,ref,release_root)
        updated=copy.deepcopy(index);updated['revision']+=1;updated['profiles'][key]=profile;updated['latest_approved_release']=key
        event={'operation':'promote','profile':key,'decision':auth,'before_index_sha256':sha(encoded(index)),
            'previous_event_sha256':sha((ROOT/f"registry/events/{index['revision']:06d}.json").read_bytes()),'index':updated}
        writes={'RELEASE_INDEX.json':encoded(updated),f'registry/profiles/{key}.json':encoded(profile),
            f"registry/events/{updated['revision']:06d}.json":encoded(event),
            f'registry/promotions/{key}/authorization.json':encoded(auth),f'registry/promotions/{key}/SOURCE_DIFF.patch':patch,
            f'registry/promotions/{key}/candidate_receipt.json':encoded(receipt)}
        for n,b in data.items():writes[f'versions/{key}/{n}']=b
        # Current navigation is regenerated in this NEW workspace; originals are archived.
        for name in ['CURRENT_STATE.md','AI_HANDOFF.md']:
            writes[f'archive/promotion/{key}/previous_{name}']=(ROOT/name).read_bytes()
        notes=(f'# Veilwards v{auth["version"]} — accepted development release\n\nOfficial profile: `{key}`. Source: `{profile["source_id"]}`.\n'
            f'Accepted candidate: `{parent["id"]}`; source `{parent["source_id"]}`; archive SHA-256 `{ref["sha256"]}`.\n'
            f'Active development pointer remains `{index["current_development_candidate"]}`. M1.1 remains adopted.\n\n'
            'Only release labels and recorder provenance changed. All inherited regression callbacks and gameplay behavior are preserved.\n\n'
            'Known issues: ordinary healing/model restoration; final casualty rules; future DBNO/resurrection/respawn/Last Stand; universal two-second cadence; physical Android; live WebRTC; crowded 320px Training placement; historical M1.1 diagnostic assertion.\n\n'
            'Read PROMOTION_WORKFLOW.md for recovery and explicit future-candidate commands. Registration is not acceptance. Do not start Batch 2 without authorization.\n')
        writes['CURRENT_STATE.md']=notes.encode();writes['AI_HANDOFF.md']=notes.encode()
        payload=dict(seal['payload'])
        for n,b in writes.items():
            f=stage/n;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b);payload[n]=sha(b)
        write_json(stage/'M1_MANIFEST.json',{'schema':1,'toolchain_id':sha(canonical(payload)),'payload':payload})
        for k in updated['profiles']:
            shutil.rmtree(stage/'verification'/k,ignore_errors=True)
        checkpoint('staged')
        logs={}
        for name,args in [('static',['tools/verify.py','--check-static']),('build',['build.py','--all']),('verify',['tools/verify.py','--all'])]:
            logs[name]=run(stage,*args)
        checkpoint('verified')
        output=bundle/'artifacts';output.mkdir();zipname='Veilwards_v'+auth['version']+'_Complete_Recovery.zip'
        logs['package']=run(stage,'tools/package_release.py','--source',key,'--output',output/zipname)
        checkpoint('packaged')
        recovery=Path(temporary)/'recovery'
        with zipfile.ZipFile(output/zipname) as z:
            require(z.testzip() is None,'E_RECOVERY','ZIP CRC')
            z.extractall(recovery)
        restored=recovery/profile['package_root']
        logs['recovery_build']=run(restored,'build.py','--all');logs['recovery_verify']=run(restored,'tools/verify.py','--all')
        for k,p in updated['profiles'].items():
            for n,h in p['artifacts'].items():require(sha((restored/'versions'/k/'dist'/n).read_bytes())==h['sha256'],'E_RECOVERY',k+'/'+n)
        checkpoint('recovered')
        for n in profile['artifacts']:
            if n.endswith('_Solo.html') or n.endswith('_Itch_Multiplayer.zip'):shutil.copyfile(stage/'versions'/key/'dist'/n,output/n)
        write_json(bundle/'PROMOTION_RESULT.json',{'release_id':key,'source_id':profile['source_id'],'registry_revision':updated['revision'],
            'active_development_pointer':updated['current_development_candidate'],'authorization':auth,'logs':logs,
            'artifacts':{p.name:{'sha256':sha(p.read_bytes()),'size_bytes':p.stat().st_size} for p in output.iterdir()}})
        require(inventory_digest(ROOT)==baseline and sha(archive.read_bytes())==archive_hash,'E_STALE_PROMOTION','source or archive changed during preparation')
        check_static();checkpoint('before-publish')
        for p in bundle.rglob('*'):
            if p.is_file():
                with p.open('rb') as f:os.fsync(f.fileno())
        for p in sorted([bundle]+[p for p in bundle.rglob('*') if p.is_dir()],key=lambda p:len(p.parts),reverse=True):
            fd=os.open(p,os.O_RDONLY|os.O_DIRECTORY)
            try:os.fsync(fd)
            finally:os.close(fd)
        atomic_publish(bundle,destination)
    print('PROMOTED verified '+key+' to '+str(destination))


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--authorization',required=True,type=Path);p.add_argument('--candidate-archive',required=True,type=Path);p.add_argument('--destination',required=True,type=Path)
    p.add_argument('--fail-at',choices=['staged','verified','packaged','recovered','before-publish'],help='Disposable failure injection; never permits publication')
    args=p.parse_args()
    try:promote(json.loads(args.authorization.read_bytes()),args.candidate_archive,args.destination,args.fail_at)
    except (M1Error,OSError,ValueError,KeyError,TypeError,zipfile.BadZipFile) as e:print('PROMOTION FAILED: '+str(e),file=sys.stderr);return 1
    return 0


if __name__=='__main__':raise SystemExit(main())
