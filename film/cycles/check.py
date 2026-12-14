from pathlib import Path
import numpy as np
import json, subprocess as sp

for movie in [Path('video') / f'Prince-Edward-Cycles-{cut}.mp4' for cut in ('clean', '60s')]:
    print(movie,round(movie.stat().st_size/1e6,2),'MB')
    info=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',movie]))
    v,a=info['streams']
    print(v['width'],v['height'],v['r_frame_rate'],v['codec_name'],v['nb_frames'],a['codec_name'],a['duration'],a['channels'])
    assert (v['width'],v['height'],v['nb_frames'],v['r_frame_rate'])==(1080,1920,'1800','30/1')
    assert v['color_space']==v['color_transfer']==v['color_primaries']=='bt709'
    assert float(v['duration'])==float(a['duration'])==60
    assert a['channels']==2 and a['sample_rate']=='48000'
    raw=sp.check_output(['ffmpeg','-v','error','-xerror','-i',movie,'-map','0:v','-vf','scale=90:160:flags=area,format=gray','-f','rawvideo','-','-map','0:a','-f','null','-'])
    p=np.frombuffer(raw,np.uint8).reshape((1800,160,90)).astype('float32')
    dif=np.mean(abs(np.diff(p,axis=0)),axis=(1,2))
    print('batches',[(j,round(float(dif[j-1]),2)) for j in [240,540,840,1140,1320,1500]])
    black=np.where(p.mean(axis=(1,2))<9)[0]
    print('black',black,'largest changes',sorted([(int(j+1),round(float(dif[j]),2)) for j in np.argsort(-dif)[:28]]))
    assert all(j>1793 for j in black)
    # The level rests on the pipes, the door waits 0.6 s before folding,
    # and the hob sits in place from 73% of its shot. See site/action.js and site/shots.js.
    holds=[(328,348),(480,498),(1004,1019)]
    quiet=np.flatnonzero(np.convolve((dif<.035).astype(int),np.ones(10),mode='valid')==10)
    unexpected=[int(j) for j in quiet if not any(a<=j and j+10<=b for a,b in holds)]
    assert not unexpected, unexpected
    for start,end in [(300,328),(348,359),(498,529),(960,1004)]:
        assert dif[start:end].max()>1,(start,end)
    assert not any(np.convolve((dif==0).astype(int),np.ones(10),mode='valid')==10)
    if 'clean' in movie.name:
        sub=p[::30]
        assert all(frame.std()>6 for frame in sub)

