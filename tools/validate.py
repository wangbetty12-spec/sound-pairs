"""Validate the catalog and audio mapping; refresh the actionable recording queue."""
import json,pathlib,urllib.parse
r=pathlib.Path(__file__).resolve().parents[1]
c=json.loads((r/'data/catalog.json').read_text());a=json.loads((r/'data/audio-map.json').read_text());g=json.loads((r/'data/phoneme-guide.json').read_text());contrasts={x['id']:x for x in c['contrasts']}
assert len({p['id'] for p in c['pairs']})==len(c['pairs'])
for p in c['pairs']:
 x,y=[c['words'][w]['phonemes'] for w in p['wordIds']];diff=[i for i,(u,v) in enumerate(zip(x,y)) if u!=v]
 assert len(x)==len(y) and diff==[p['changedIndex']],p['id']
 i=diff[0];assert set([x[i],y[i]])==set(contrasts[p['contrastId']]['phonemes']),p['id']
 assert p['position']==('initial' if i==0 else 'final' if i==len(x)-1 else 'medial'),p['id']
for w,asset in a.items():
 assert w in c['words']
 for x in [asset]+asset.get('alternatives',[]):
  if x['status']!='licensed':continue
  for k in ['url','speaker','accent','sourcePage','license','licenseUrl','checkedAt','kind','changes']:assert x.get(k),(w,k)
  assert x['kind']=='human' and x['accent']=='en-US'
  assert x['license'] in ['CC BY-SA 3.0','CC BY-SA 4.0','CC BY 3.0','CC BY 4.0','CC0 1.0']
  for key in ['url','sourcePage','licenseUrl']:assert urllib.parse.urlsplit(x[key]).scheme=='https',(w,key)
guide_symbols=set(c['phonemes']['vowels']+c['phonemes']['consonants'])
assert set(g['phonemes'])==guide_symbols
guide_licenses={'CC BY-SA 3.0','CC BY-SA 4.0','CC BY 3.0','CC BY 4.0','CC0 1.0','Public domain (PD-self)','CC BY-NC-ND 4.0'}
for symbol, item in g['phonemes'].items():
 assert item.get('category') in {'vowel','consonant'},(symbol,'category')
 if item.get('audioFile') or item.get('sampleFile') or item.get('sampleUrl'):
  effective={**g.get('audioDefaults',{}),**item}
  for key in ['speaker','accent','license','licenseUrl']:assert effective.get(key),(symbol,key)
  assert effective['license'] in guide_licenses,(symbol,'license')
  assert urllib.parse.urlsplit(effective['licenseUrl']).scheme=='https',(symbol,'licenseUrl')
  if item.get('sampleFile'):
   assert item.get('sampleType')=='word-context',(symbol,'sampleType')
   assert item.get('sampleWord') and item.get('samplePosition'),(symbol,'sampleWord/samplePosition')
  if item.get('sampleUrl'):
   assert item.get('sampleType')=='phoneme-sprite',(symbol,'sampleType')
   assert isinstance(item.get('sampleStart'),(int,float)) and item['sampleStart'] >= 0,(symbol,'sampleStart')
   assert isinstance(item.get('sampleDuration'),(int,float)) and item['sampleDuration'] > 0,(symbol,'sampleDuration')
   assert urllib.parse.urlsplit(item['sampleUrl']).scheme=='https',(symbol,'sampleUrl')
 else:
  example=item.get('exampleWord')
  assert example and a.get(example,{}).get('status')=='licensed',(symbol,'exampleWord')
gaps=[dict(word=w,ipa=c['words'][w]['ipa'],status=a.get(w,{}).get('status','missing'),reason=a.get(w,{}).get('reason','No approved asset'),nextAction='Find licensed en-US recording or commission a human recording; verify word sense, speaker, license and listening quality.') for w in c['words'] if a.get(w,{}).get('status')!='licensed']
(r/'data/audio-gaps.json').write_text(json.dumps(gaps,ensure_ascii=False,indent=2))
ready=sum(all(a.get(w,{}).get('status')=='licensed' for w in p['wordIds']) for p in c['pairs'])
direct=sum(bool(item.get('audioFile') or item.get('sampleFile') or item.get('sampleUrl')) for item in g['phonemes'].values())
print(f'Validated {len(c["pairs"])} minimal pairs; {len(c["words"])-len(gaps)} licensed words; {ready} complete pairs; {len(gaps)} gaps; {direct}/{len(guide_symbols)} phoneme samples mapped.')
