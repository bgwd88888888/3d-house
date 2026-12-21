"""Original stereo turbine, air, and servo sounds. Requires only NumPy and Python."""
import json
from pathlib import Path
import wave

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
RATE = 48000
TAU = np.pi*2


def ramp(t, start, end):
    v = np.clip((t-start)/(end-start), 0, 1)
    return v*v*(3-2*v)


def bell(t, centre, width):
    return np.exp(-((t-centre)/width)**2)


def phase(frequency):
    return TAU/RATE*np.cumsum(frequency)


def band(rng, count, lo, hi):
    f = np.fft.rfftfreq(count, 1/RATE)
    spectrum = np.fft.rfft(rng.normal(size=count))
    filtered = spectrum*ramp(f, lo*.38, lo)*(1-ramp(f, hi*.68, hi))
    signal = np.fft.irfft(filtered, count)
    return signal/np.std(signal)


def drive(t, cue, rng, pan):
    """Slightly detuned motor pairs with blade-pass harmonics and broad wind."""
    close = bell(t, cue['spin']+.61, .803)
    powered = ramp(t, cue['induction'], cue['liftoff']+.12)
    spool = ramp(t, cue['spin']-.21, cue['liftoff']+.27)
    push = ramp(t, cue['vector'], cue['lock'])
    passby = bell(t, cue['break']+.065, .48)
    depart = ramp(t, cue['break']-.09, cue['break']+1.79)
    far = 1-.932*depart
    doppler = 1+.084*passby-.285*depart
    power = (.72+.29*close+.18*push+.335*passby+.198*bell(t, cue['liftoff'], .71))*far
    freq = (31+64*spool+8*powered+10*push)*doppler
    texture = .003*band(rng, len(t), 1.82, 6.17)
    signal = np.zeros_like(t)
    for i, factor in enumerate((.986, 1.013)):
        spin = phase(freq*factor*(1+pan*.0034+texture))
        signal += (.094*np.sin(spin) + .028*np.sin(2*spin+.16*np.sin(spin*.17))
                   + .023*np.sin(3*spin+.336) + .013*np.sin(5*spin+.33*i))*powered
    motor = phase((187+403*powered+193*spool+89*push)*doppler*(1+pan*.004+texture))
    signal += .027*np.sin(motor)*powered+.012*np.sin(motor*1.497)*powered
    pulse = .83+.17*np.cos(phase(freq/13))
    jet = (.109*band(rng, len(t), 44, 318)+.051*band(rng, len(t), 185, 1476)
           +.018*band(rng, len(t), 926, 5467))
    signal += pulse*jet*(powered+.43*push+1.31*passby)
    return signal*power


def machinery(t, cue, rng):
    signal = np.zeros_like(t)
    clack = band(rng, len(t), 877, 7300)
    hiss = band(rng, len(t), 214, 3166)
    for name, level in [('power', .73), ('induction', .36), ('retract', .667),
                        ('uplock', .958), ('lock', .596)]:
        for delay, amp in [(0, level), (.044, level*.57)]:
            dt = np.maximum(t-cue[name]-delay, 0)
            attack = ramp(dt, 0, .002)
            hit = .297*np.sin(TAU*(132*dt+.98*(1-np.exp(-47*dt))))*np.exp(-23*dt)
            signal += amp*attack*(.134*clack*np.exp(-86*dt)+hit+.074*hiss*np.exp(-17*dt))
    for name, length, f, level in [('retract', 1.123, 374, .068), ('vector', 2.29, 186, .044)]:
        u = np.clip((t-cue[name])/length, 0, 1)
        active = np.sin(np.pi*u)**.69
        servo = phase(f*(1+.51*active+.04*np.sin(TAU*3*u)))
        signal += level*active*(np.sin(servo)+.47*np.sin(servo*2.03)+.84*hiss)
    for freq, delay in [(554.365, .031), (830.609, .172)]:
        dt = np.maximum(t-cue['power']-delay, 0)
        signal += .063*ramp(dt, 0, .015)*np.sin(TAU*freq*dt)*np.exp(-4.5*dt)
    return signal


def air(t, cue, rng):
    wake = bell(t, cue['liftoff']+.36, .729)+1.49*bell(t, cue['break']+.167, .536)
    bed = .054*band(rng, len(t), 28, 89)+.011*band(rng, len(t), 170, 896)
    wind = .0046*band(rng, len(t), 360, 6858)
    return (.563+1.41*wake)*bed+wind*(1.1+1.22*wake)


def mix(film):
    cue = {name: frame/film['fps'] for name, frame in film['events'].items()}
    duration = film['frames']/film['fps']
    t = np.arange(round(duration*RATE))/RATE
    rng = np.random.default_rng(2207)
    centre = machinery(t, cue, rng)
    distance = 1-ramp(t, cue['break']+.674, duration)
    result = []
    for side in (-1, 1):
        dry = air(t, cue, rng) + centre*distance + drive(t, cue, rng, side)
        wet = dry.copy()
        for delay, gain in [(.034+side*.003, .119), (.084-side*.011, .073), (.205+side*.023, .052)]:
            lag = round(delay*RATE)
            wet[lag:] += gain*dry[:-lag]
        result.append(wet)
    stereo = np.stack(result, axis=-1)
    fade = ramp(t, 0, .184)*(1-ramp(t, duration-.64, duration))
    return .779*np.tanh(stereo*1.32)*fade[:, None]


def save(path, samples):
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), 'wb') as stream:
        stream.setnchannels(2)
        stream.setsampwidth(2)
        stream.setframerate(RATE)
        stream.writeframes(np.round(32767*samples).astype('<i2').tobytes())


if __name__ == '__main__':
    film = json.loads((ROOT/'film.json').read_text(encoding='utf-8'))
    save(ROOT/film['mix'], mix(film))
