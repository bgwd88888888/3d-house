"""Prepare the original studio stems for a small offline build."""
from pathlib import Path
import subprocess
import shutil
import wave
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
STUDIO = ROOT.parent / 'out/shanhai-tools/audio'
DEST = ROOT / 'game/assets/audio'
FFMPEG = shutil.which('ffmpeg')
if not FFMPEG:
    import imageio_ffmpeg
    FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()


def render(take, name, filters):
    source, = (STUDIO / take).glob('*.wav')
    subprocess.run([FFMPEG, '-nostdin', '-v', 'error', '-y', '-i', source,
                    '-filter_complex', filters, '-ar', '44100', '-codec:a', 'libvorbis',
                    '-q:a', '5', DEST / (name + '.ogg')], check=True)


def loop(take, fade, gain, start=0, end=None):
    # Equal-power blend across the wrap point, retaining the source waveform.
    source, = (STUDIO / take).glob('*.wav')
    with wave.open(str(source)) as f:
        rate = f.getframerate()
        assert f.getnchannels() == f.getsampwidth() == 2
        data = np.frombuffer(f.readframes(f.getnframes()), '<i2').reshape(-1, 2)
    data = data[round(start*rate):round(end*rate) if end else None].astype('f') / 32768
    count = round(fade * rate)
    t = np.linspace(0., np.pi / 2, count).reshape(-1, 1)
    data[-count:] = data[-count:] * np.cos(t) + data[:count] * np.sin(t)
    data = data[count:] * 10**(gain/20.)
    assert .01 < abs(data).max() < 1
    subprocess.run([FFMPEG, '-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2',
                    '-ar', str(rate), '-i', 'pipe:0', '-ar', '44100', '-codec:a', 'libvorbis',
                    '-q:a', '5', DEST / (take + '.ogg')], input=data.astype('<f4').tobytes(), check=True)


def clip(take, name, start, end, gain, tail=.08):
    render(take, name, f'atrim={start}:{end},asetpts=PTS-STARTPTS,volume={gain}dB,'
           f'afade=t=in:d=0.004,afade=t=out:st={end-start-tail}:d={tail}')


def prologue():
    loop('aerie',1.3,35.)
    clip('silks','silk',.831,1.754,27.,.29)
    clip('silks','whip',4.581,5.68,22.,.29)
    clip('silks','settle',7.941,9.389,28.,.23)
    clip('drawsteel','draw',1.037,2.371,8.,.36)
    clip('drawsteel','edge',6.615,7.497,-.66,.22)
    clip('drawsteel','bind',9.182,10.72,-1.6,.369)


def score():
    loop('returning', .114, 1.43)
    loop('oath', .324, 2.41)


def guardians():
    clip('qilin','qilin',.218,2.883,1.7,.36)
    render('luan','luan','atrim=0.28:3.65,asetpts=PTS-STARTPTS,equalizer=f=2690:t=q:w=1.42:g=-3.5,'
           'volume=-1.3dB,afade=t=in:d=0.01,afade=t=out:st=2.95:d=0.42')
    clip('guardian','guardian',.295,4.136,-2.4,.36)


if __name__ == '__main__':
    DEST.mkdir(parents=True, exist_ok=True)
    loop('peak', 2., 4.)
    loop('soar', .84, -3.9)
    loop('bronze', .38, -2.5)
    loop('cloud', 2., 38.)
    loop('wind', 1.03, 3., 3.4, 10.45)
    clip('wind', 'takeoff', 1.68, 4.93, 7., 1.6)
    clip('strikes', 'swing', .146, .72, 1.)
    clip('strikes', 'strike', 4.06, 5.16, -2.)
    clip('strikes', 'parry', 7.621, 9.8, -1.)
    clip('bell', 'bell', .326, 7.93, 7., .5)
    clip('whale', 'whale', 0., 7.9, 12., .7)
    clip('jade', 'jade', .213, 3.98, 3., .5)
    clip('thunder', 'thunder', .013, 8.99, 1., .3)
    clip('steps', 'stone1', .364, .72, 9., .055)
    clip('steps', 'stone2', .746, 1.42, 7., .055)
    clip('steps', 'stone3', 2.192, 2.645, 8., .055)
    clip('steps', 'stone4', 2.652, 3.29, 7., .055)
    clip('armor', 'impact', 1.375, 2.08, 1.)
    guardians()
    prologue()
    score()
