"""Discover Commons candidates, retaining evidence. Never silently approves unknown licenses.
Run from anywhere: python3 tools/discover_audio.py
Only catalog words are requested, at bounded concurrency. No media is downloaded.
"""
import concurrent.futures,html,json,pathlib,re,urllib.request,time
ROOT=pathlib.Path(__file__).resolve().parents[1]
words=json.loads((ROOT/'data/catalog.json').read_text())['words']
def strip(s): return html.unescape(re.sub('<[^>]+>','',s)).strip()
def fetch(word):
 url='https://commons.wikimedia.org/wiki/File:En-us-'+word+'.ogg'
 try:
  req=urllib.request.Request(url,headers={'User-Agent':'SoundPairs/1.0 (educational audio attribution research)'})
  s=urllib.request.urlopen(req,timeout=8).read().decode()
  link=re.search(r'class="fullMedia".*?<a href="([^"]+)"',s,re.S)
  author=re.search(r'Author</td>\s*<td[^>]*>(.*?)</td>',s,re.S)
  # Fail closed. A known US pronunciation description, named creator and explicit CC license are required.
  licensing=s.split('id="Licensing"',1)[1].split('id="filehistory"',1)[0] if 'id="Licensing"' in s and 'id="filehistory"' in s else ''
  license=re.search(r'https?://creativecommons.org/licenses/(by-sa|by)/(\d\.\d)/?',licensing)
  if not link or not author or not license or not any(t in s for t in ['Pronunciation of the term in US English','in United States English']): raise ValueError('Needs manual source/author/license/accent review')
  artist=strip(author.group(1))
  if not artist or len(artist)>160: raise ValueError('Author needs manual review')
  media=html.unescape(link.group(1)).split('?')[0]
  return word,dict(status='licensed',kind='human',accent='en-US',speaker=artist,source='Wikimedia Commons',sourcePage=url,url=media,license='CC '+license.group(1).upper()+' '+license.group(2),licenseUrl=license.group(0).replace('http:','https:'),changes='None; original recording',checkedAt=time.strftime('%Y-%m-%d'),qualityReview='pending-listening',alternatives=[])
 except Exception as e: return word,dict(status='missing',reason=str(e),sourcePage=url,alternatives=[])
with concurrent.futures.ThreadPoolExecutor(max_workers=16) as pool:
 result=dict(pool.map(fetch,words))
# Candidate output intentionally separate from the published manifest.
(ROOT/'data/audio-candidates.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
print('Candidates:',sum(x['status']=='licensed' for x in result.values()),'/',len(result))
