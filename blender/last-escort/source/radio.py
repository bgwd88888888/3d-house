"""Optional dialogue re-synthesis. The delivered dry take is already in sound/."""
import sys,json
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
import onnxruntime as ort

phonetics=[
 'ɹˈAvən wˈʌn. wɪəɹ ˈWtbaʊnd.',
 'fˈɔːti sˈɛvən wˈuːndɪd ɒn bˈɔːd.',
 'bˈændɪt! ɒn ɑː sˈɪks!',
 'ɹˈAvən, kˈiːp flˈIɪŋ. ðɪs ɪz fˈælkən.',
 'Iv ɡˈɑːt hɪm.',
 'fˈælkən! jɔː hˈɪt!',
 'I nˈO.',
 'fˈælkən? stˈɪl wɪð mˌiː?',
 'lˈʊk tə jʊɹ lˈɛft.'
]

def takes(folder,plan):
    session=ort.InferenceSession(str(folder/'model_quantized.onnx'),providers=['CPUExecutionProvider'])
    vocab=json.loads((folder/'vocab.json').read_text())['vocab']
    voices=[np.fromfile(folder/(name+'.bin'),'f').reshape(-1,256) for name in ('bm_george','am_fenrir')]
    dialog=np.zeros(48000*plan['frames']//plan['fps'],'f')
    for i,(cue,words) in enumerate(zip(plan['cues'],phonetics)):
        tokens=[vocab[k] for k in words]
        args={'input_ids':np.array([[0,*tokens,0]],dtype='int64'),'style':voices[cue['voice']][[len(tokens)]],'speed':np.array([1.12 if i in [2,3,5] else .97],'f')}
        x=session.run(None,args)[0].reshape(-1)
        p=np.flatnonzero(abs(x)>.012)
        x=x[max(0,p[0]-720):p[-1]+900]
        limit=(cue['out']-cue['in'])*48000//plan['fps']-1300
        k=min(200,round(limit*100/len(x)))
        x=resample_poly(x,k,100)
        start=cue['in']*48000//plan['fps']
        print(words,len(x)/48000,k,flush=True)
        dialog[start:start+len(x)]=x/max(abs(x))*.83
    wavfile.write('sound/dialogue.wav',48000,np.int16(dialog*32767))

if __name__=='__main__': takes(Path(sys.argv[1]),json.load(open('film.json')))
