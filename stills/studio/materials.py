import requests,hashlib
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
folder=Path(__file__).parent/'surfaces'
folder.mkdir(exist_ok=True)
def retrieve(k):
    s=requests.Session()
    s.headers.update({'User-Agent':'HKApartment-Still/1.0'})
    data=s.get('https://api.polyhaven.com/files/'+k,timeout=20).json()
    for t in ('Diffuse','Rough','nor_gl'):
        source=data[t]['4k']['jpg']
        p=folder/(k+'_'+t+'.jpg')
        if not p.exists():
            content=s.get(source['url'],timeout=90).content
            if hashlib.md5(content).hexdigest()!=source['md5']: raise ValueError((source['url'],len(content)))
            p.write_bytes(content)
        print(p,flush=True)
with ThreadPoolExecutor(3) as pool:
    list(pool.map(retrieve,['oak_veneer_01','white_oak_veneer','rough_linen']))
