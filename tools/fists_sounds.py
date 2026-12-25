"""Makes every sound of Storm Fists: fists/snd/sfx.mp3 (one file, all sounds) + sfx.json (where each one starts) and two pieces of music.
Layers: recordings that are free for everybody (CC0: Kenney, OpenGameArt, Wyzowl SFX Kit) and waves made here. Run: python3 tools/fists_sounds.py <folder with the packs>"""
import numpy as np, subprocess, os, glob, sys, json
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
SR = 44100; ROOT = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fists', 'snd'); WAV = sys.argv[2] if len(sys.argv) > 2 else None; os.makedirs(OUT, exist_ok=True)
IDX = {}; RN = np.random.default_rng(7); TAU = np.pi * 2
for f in glob.glob(ROOT + '/**/sounds/*/*.*', recursive=True): IDX.setdefault(os.path.splitext(os.path.basename(f))[0], f)
RAW = {}
def raw(n):
    if n not in RAW:
        d = subprocess.run(['ffmpeg', '-v', 'error', '-i', IDX[n], '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout; x = np.frombuffer(d, np.float32).astype(np.float64); e = np.abs(x); RAW[n] = x[max(0, int(np.argmax(e > e.max() * 0.03)) - 40):] / max(1e-6, e.max())
    return RAW[n]
def filt(x, hp=0, lp=0):
    if hp: x = sosfilt(butter(2, hp, 'hp', fs=SR, output='sos'), x)
    if lp: x = sosfilt(butter(2, lp, 'lp', fs=SR, output='sos'), x)
    return x
def S(n, g=1, at=0, r=1, st=0, d=None, hp=0, lp=0, fin=0, fout=None, dr=0, rev=0):
    x = raw(n)[int(st * SR):]; 
    if d: x = x[:int(d * r * SR) + 1]
    if r != 1: x = np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x)
    x = filt(x.copy(), hp, lp)
    if rev: x = x[::-1].copy()
    if fin: k = min(len(x), int(fin * SR)); x[:k] *= np.linspace(0, 1, k) ** 1.5
    fo = fout if fout is not None else (0.25 * len(x) / SR if d else 0.01); k = min(len(x), int(fo * SR)); x[-k:] *= np.linspace(1, 0, k) ** 1.5 if k else 1
    if dr: x = np.tanh(x * dr) / np.tanh(dr)
    return (x * g, at)
tt = lambda d: np.arange(int(d * SR)) / SR
def env(n, a=0.004, k=5): t = np.arange(n) / n; return np.minimum(1, np.arange(n) / (a * SR + 1)) * np.exp(-k * t) * np.minimum(1, (1 - t) * 20)
def glide(f0, f1, d): t = tt(d); f = f0 * (f1 / f0) ** (t / d); return np.cumsum(f) / SR * TAU
def sub(f0, f1, d, g=1, at=0, dr=2.2): p = glide(f0, f1, d); x = np.tanh(np.sin(p) * dr) / np.tanh(dr); return (x * env(len(x), 0.002, 3.6) * g, at)  # driven, so small speakers can play it too
def noise(d, g=1, at=0, hp=0, lp=0, k=5, a=0.002): x = filt(RN.normal(0, 0.33, int(d * SR)), hp, lp); return (x * env(len(x), a, k) * g, at)
def tone(f0, f1, d, g=1, at=0, a=0.01, k=3, kind='sin', vib=0): p = glide(f0, f1, d); t = tt(d); p = p + vib * np.sin(TAU * 5.5 * t); x = np.sin(p) if kind == 'sin' else 2 * ((p / TAU) % 1) - 1 if kind == 'saw' else np.sin(p) + 0.3 * np.sin(3 * p); return (x * env(len(x), a, k) * g, at)
def swell(d, f0, f1, g=1, at=0): p = glide(f0, f1, d); x = sum(2 * (((p * q) / TAU) % 1) - 1 for q in (1, 1.006, 1.503)) / 3; x = filt(x, 80, 2600); t = tt(d) / d; return (x * t ** 1.6 * np.minimum(1, (1 - t) * 30) * g, at)
def arcs(d, g=1, at=0, n=None):  # electric snaps
    x = np.zeros(int(d * SR) + 4000)
    for _ in range(n or int(d * 60)): i = int(RN.random() ** 1.3 * d * SR); L = int(RN.uniform(60, 900)); q = RN.normal(0, 0.5, L) * np.exp(-np.arange(L) / (L * 0.22)); x[i:i + L] += q * RN.uniform(0.3, 1)
    b = np.sign(np.sin(TAU * 118 * np.arange(len(x)) / SR)) * RN.normal(0, 0.2, len(x)) * np.exp(-np.arange(len(x)) / (d * 0.5 * SR)); return (filt(x + b * 0.5, 900) * g, at)
def partials(f, d, L, g=1, at=0): t = tt(d); x = sum(a * np.sin(TAU * f * q * t + q) * np.exp(-t * k) for q, a, k in L); return (x * np.minimum(1, t * 400) * g * 0.4, at)
BELL = [(0.5, 0.5, 1.0), (1, 1, 1.5), (1.19, 0.6, 1.9), (1.5, 0.4, 2.3), (2, 0.7, 2.6), (2.74, 0.35, 4), (3.76, 0.22, 6), (5.2, 0.12, 9)]
def choir(d, notes, g=1, at=0, a=0.15):  # many soft voices singing "ah"
    t = tt(d); x = np.zeros(len(t))
    for f in notes:
        for k in range(4): q = f * (1 + (k - 1.5) * 0.004); x += (2 * ((q * t + 0.012 * q * np.sin(TAU * (4.6 + k * 0.4) * t + k) / 10 + RN.random()) % 1) - 1)
    y = sum(sosfilt(butter(2, [c * 0.88, c * 1.12], 'bp', fs=SR, output='sos'), x) * w for c, w in ((730, 1), (1090, 0.6), (2440, 0.25), (380, 0.4))); e = np.minimum(1, t / a) * np.minimum(1, (d - t) / (d * 0.5)); return (y / (np.abs(y).max() + 1e-9) * e * g, at)
def many(names, n, d, g=1, at=0, r=(0.8, 1.2), **k): return [S(names[i % len(names)], g * RN.uniform(0.4, 1), at + d * RN.random() ** 1.4, r=RN.uniform(*r), **k) for i in range(n)]
IRS = {}
def ir(T):
    if T not in IRS: n = int(T * SR); x = RN.normal(0, 1, n) * np.exp(-np.arange(n) / n * 6.5); x = filt(x, 180, 5200); x[:int(0.012 * SR)] *= 0.2; IRS[T] = x / np.sqrt((x ** 2).sum())
    return IRS[T]
def mix(*L, rv=0, T=1.0, dr=0, g=1, hp=0, lp=0, d=None):
    Q = [];
    for q in L: Q.extend(q if isinstance(q, list) else [q])
    n = max(int(a * SR) + len(x) for x, a in Q); y = np.zeros(n + (int(T * SR) if rv else 0))
    for x, a in Q: i = int(a * SR); y[i:i + len(x)] += x
    if rv: w = fftconvolve(y, ir(T))[:len(y)]; y = y + w * rv
    y = filt(y, max(28, hp), lp)
    if d: y = y[:int(d * SR)]; k = int(0.2 * d * SR); y[-k:] *= np.linspace(1, 0, k) ** 1.4
    y = y / (np.abs(y).max() + 1e-9)
    if dr: y = np.tanh(y * dr) / np.tanh(dr)
    e = np.abs(y); k = len(y) - int(np.argmax(e[::-1] > 0.004)); y = y[:min(len(y), k + 200)]; m = min(300, len(y)); y[-m:] *= np.linspace(1, 0, m); return y / (np.abs(y).max() + 1e-9) * g
SN = {}
# ---- hands and feet
for i in (1, 2, 3):
    SN[f'punch{i}'] = mix(S(f'impactPunch_medium_00{i}', 1), S(f'impactSoft_heavy_00{i}', 0.5), sub(170, 60, 0.12, 0.5), S('ground_slam-5', 0.22, r=1.3 + i * 0.08), dr=1.6, g=0.62)
    SN[f'hit{i}'] = mix(S(f'impactPunch_heavy_00{i}', 1), S('ground_slam-2', 0.4, r=0.9 + i * 0.07), S('impact-medium-firm', 0.5), sub(130, 45, 0.18, 0.7), dr=2, g=0.8)
    SN[f'swing{i}'] = mix(S('whoosh-fast-medium', 1, r=0.9 + i * 0.09), S('swipe-fast-firm', 0.5, r=0.85 + i * 0.1), g=0.32)
    SN[f'step{i}'] = mix(S(f'footstep_concrete_00{i}', 1), g=0.2); SN[f'steps{i}'] = mix(S(f'footstep_snow_00{i}', 1), g=0.24); SN[f'stepg{i}'] = mix(S(f'footstep_grass_00{i}', 1), g=0.22)
SN['slam'] = mix(S('ground_slam-1', 1, r=0.8), S('impactPunch_heavy_002', 1, r=0.75), S('impactMining_001', 0.7), S('explosionCrunch_002', 0.25), sub(110, 34, 0.35, 0.8), rv=0.15, T=0.6, dr=1.8, g=0.9)
SN['boom'] = mix(S('explosionCrunch_001', 0.9), S('lowFrequency_explosion_000', 0.8), S('ground_slam-4', 0.8, r=0.7), S('car_crash-1', 0.3, 0.05, r=0.65), sub(100, 27, 0.9, 0.8), noise(0.06, 0.8, hp=1200), rv=0.3, T=1.5, dr=2, d=2.6)
SN['rumble'] = mix(S('bass-rumble-medium', 1, dr=2), many(['impactMining_000', 'impactMining_001', 'impactMining_003', 'ground_slam-4'], 9, 0.8, 0.5, r=(0.5, 0.9)), noise(1.1, 0.8, lp=240, a=0.2, k=2.5), d=1.5, dr=1.8, g=0.8)
SN['whoosh'] = mix(S('whoosh-medium-hard', 1), S('whoosh-slow-medium', 0.6, r=1.2), g=0.6)
SN['dash'] = mix(S('whoosh-fast-hard', 1, r=0.9), S('whoosh-medium-medium', 0.7, r=1.1), S('cloth1', 0.4), g=0.5)
SN['rush'] = mix(S('whoosh-slow-hard', 1, r=1.15), S('whoosh-medium-hard', 0.8, 0.05), S('thrusterFire_002', 0.18, d=0.9, st=0.6), rv=0.12, T=0.7, g=0.8)
SN['jump'] = mix(S('swipe-medium-soft', 1, r=1.1), S('cloth2', 0.6), g=0.3); SN['land'] = mix(S('footstep_concrete_001', 1, r=0.75), S('impactSoft_medium_001', 0.8, r=0.9), g=0.42)
SN['block'] = mix(S('impactPlate_medium_000', 0.9), S('impactPunch_medium_003', 1), S('impactWood_medium_000', 0.4), sub(200, 90, 0.1, 0.4), dr=1.6, g=0.62)
SN['parry'] = mix(S('clang-4', 0.9), S('impactBell_heavy_001', 0.5, r=1.5), S('swish-hard', 0.5), partials(1180, 0.7, BELL, 0.5), rv=0.2, T=0.9, g=0.75)
SN['snap'] = mix(S('twig_snap-1', 0.9), S('clap-1', 0.5, r=1.4), S('impactWood_light_001', 0.6, r=1.4), rv=0.12, T=0.6, g=0.6)
SN['glass'] = mix(S('impactGlass_heavy_000', 1), S('impactGlass_medium_001', 0.8), S('porcelain-1', 0.4, r=1.4), many(['impactGlass_light_000', 'impactGlass_light_001', 'impactGlass_light_003', 'impactGlass_light_004'], 16, 0.5, 0.55, 0.03, r=(1, 1.9)), rv=0.15, T=0.8, g=0.75)
for i in (1, 2, 3): SN[f'tink{i}'] = mix(S(f'impactGlass_light_00{i}', 1, r=1.25 + i * 0.12), partials(1700 + i * 260, 0.35, BELL, 0.3), g=0.36)
SN['bell'] = mix(S('impactBell_heavy_000', 0.8, r=0.5), partials(220, 2.6, BELL, 1), S('impactMetal_000', 0.3), rv=0.35, T=2, d=2.8, g=0.8)
SN['bellr'] = mix(S('bell-4', 1), partials(980, 1.0, BELL, 0.6), S('bell-4', 0.9, 0.24), partials(980, 1.2, BELL, 0.6, 0.24), rv=0.12, T=0.7, g=0.62)
SN['tick'] = mix(S('clock_tick-3', 1), g=0.4); SN['pop'] = mix(S('pop-1', 1), S('pop-3', 0.6, 0.02), noise(0.09, 0.3, hp=2500), g=0.6)
SN['charge'] = mix(swell(0.75, 90, 330, 0.7), S('riser-1s-strong', 1, r=1.3), S('reverse-whoosh-medium-strong', 0.9), g=0.55)
for i in (1, 2): SN[f'cut{i}'] = mix(S('swish-hard', 1, r=0.95 + i * 0.08), S(f'drawKnife{i}', 0.5, r=1.4), S('knifeSlice', 0.7, r=1.1), g=0.55)
SN['clang'] = mix(S('clang-2', 0.8), S('impactMetal_003', 0.8), S('impactPlate_heavy_001', 0.7), rv=0.12, T=0.8, g=0.7)
SN['fire'] = mix(S('thrusterFire_000', 1, d=1.4, st=0.5, fin=0.05), S('campfire-2', 0.7, st=1.5, d=1.4, hp=300), g=0.65); SN['wind'] = mix(S('wind-2', 1, st=1.6, d=1.9, fin=0.3), S('whoosh-slow-hard', 0.6, r=0.8), g=0.6)
SN['splash'] = mix(S('splash-3', 1, st=0.2, r=0.95), S('splash-1', 0.6), sub(100, 45, 0.25, 0.4), g=0.7); SN['ice'] = mix(S('ice-1', 0.8, r=1.2), S('ice-4', 1), g=0.6); SN['thunder'] = mix(S('cinematic-thunder-big', 1), S('thunder-1', 0.9, st=0.55), noise(0.07, 1, hp=1200), arcs(0.3, 0.8), rv=0.25, T=1.6, d=2.6, dr=1.8, g=0.95)
SN['slow'] = mix(S('faller-1s-strong', 1), tone(520, 55, 1.1, 0.5, kind='tri'), g=0.55)
SN['ko'] = mix(S('cinematic-slam-massive', 1), S('cinematic-metal-massive', 0.7), S('explosionCrunch_003', 0.7), S('impactPunch_heavy_004', 0.9, r=0.8), sub(120, 26, 1.2, 0.9), rv=0.3, T=2, dr=2, d=3)
SN['final'] = mix(S('cinematic-drum-massive', 1), S('riser-1s-strong', 0.8), swell(1.0, 70, 280, 0.5), choir(2.2, [146.8, 220, 293.7, 349.2], 0.55, 0.1), rv=0.3, T=1.8, dr=1.5, d=2.8)
SN['magnet'] = mix(tone(62, 150, 0.8, 0.6, kind='saw', k=1.5), S('forceField_001', 1), g=0.6); SN['kick'] = mix(sub(190, 42, 0.4, 1, dr=4), S('drum-3', 0.6), noise(0.02, 0.7, hp=2500), S('impactPunch_heavy_001', 0.5), dr=2.2, g=0.95)
SN['click'] = mix(S('impactWood_light_003', 1, r=1.5), g=0.3); SN['chest'] = mix(S('creak1', 0.7, r=1.2), S('metalLatch', 0.8), S('handleCoins', 1, 0.35), S('chime-1', 0.8, 0.4), S('shimmer-long-bright', 1.5, 0.35), partials(880, 1.6, BELL, 0.4, 0.45), rv=0.2, T=1.2, g=0.8); SN['quest'] = mix(*[partials(f, 1.2, BELL, 0.6, i * 0.1) for i, f in enumerate((587, 784, 988, 1175))], S('chime-3', 0.5, 0.3), rv=0.25, T=1.3, g=0.6)
# ---- lightning
Z = lambda g=1, d=0.4, st=2.4, at=0, r=1: S('electric-1', g, at, st=st, d=d, r=r)
SN['volt.zap'] = mix(Z(1, 0.45), arcs(0.35, 1), S('laserLarge_004', 0.5, r=1.4), S('whoosh-fast-hard', 0.8), g=0.75); SN['volt.charge'] = mix(S('electric-1', 0.8, st=0.4, d=0.85, r=1.2, fin=0.5), swell(0.8, 110, 520, 0.6), arcs(0.7, 0.5), g=0.6)
SN['volt.thunder'] = mix(S('cinematic-thunder-massive', 1), S('thunder-1', 1, st=0.55), noise(0.09, 1.4, hp=900), arcs(0.5, 1), sub(90, 26, 0.8, 0.7), rv=0.3, T=1.8, dr=2.2, d=3); SN['volt.rail'] = mix(S('laserLarge_002', 1, r=0.65), S('laserLarge_003', 0.8), Z(0.8, 0.6), arcs(0.5, 0.9), noise(0.05, 1, hp=1500), S('explosionCrunch_002', 0.6), sub(140, 32, 0.5, 0.7), rv=0.22, T=1.1, dr=1.9)
SN['volt.crackle'] = mix(arcs(0.8, 1), Z(0.8, 0.8, 1.2), g=0.5); SN['volt.rush'] = mix(S('whoosh-slow-hard', 1, r=1.2), Z(0.9, 0.8, 2.2), arcs(0.6, 0.6), g=0.8); SN['volt.roar'] = mix(S('roar-3', 0.7, r=0.65), S('thunder-1', 1, r=0.8), Z(0.7, 1.2), arcs(1.0, 0.7), rv=0.3, T=1.8, dr=1.8, d=2.6, g=0.95); SN['volt.boom'] = mix(S('explosionCrunch_001', 0.9), S('cinematic-thunder-massive', 0.9), arcs(0.6, 1.1), noise(0.08, 1.2, hp=900), sub(100, 25, 1, 0.9), rv=0.35, T=2, dr=2.2, d=3)
# ---- water
SN['tide.splash'] = mix(S('splash-3', 1, st=0.3, r=0.85), S('splash-1', 0.7), S('splash-4', 0.8, r=0.8), S('ocean_wave-2', 0.6, st=0.5, d=1.1), sub(95, 40, 0.35, 0.6), rv=0.12, T=0.8, dr=1.4, g=0.85); SN['tide.wave'] = mix(S('ocean_wave-1', 1, r=0.8), S('ocean_wave-3', 0.8, 0.4, r=0.8), S('water_flow-1', 0.4, 0.2, d=2), noise(2.6, 0.5, lp=300, a=0.8, k=1.5), rv=0.2, T=1.6, d=3.2, dr=1.6, g=0.95)
SN['tide.rumble'] = mix(S('bubbles-1', 0.9, st=3.2, r=0.55), S('ocean_wave-1', 0.8, st=1.0, d=1.2, lp=700), noise(1.0, 0.9, lp=220, a=0.2, k=2), g=0.8); SN['tide.bubble'] = mix(S('bubbles-2', 1, r=0.9), S('bubbles-3', 0.9, 0.12, r=1.2), S('pop-2', 0.4, 0.3), S('swim-1', 0.5), g=0.6); SN['tide.pop'] = mix(S('pop-1', 0.8, r=0.7), S('splash-2', 1), S('splash-5', 0.8), S('bubbles-3', 0.5), sub(180, 60, 0.2, 0.6), g=0.8)
SN['tide.charge'] = mix(S('water_flow-1', 1, st=0.7, d=0.85, fin=0.3), S('bubbles-2', 0.6, 0.1, r=1.3), S('reverse-whoosh-medium-strong', 0.8), swell(0.75, 80, 260, 0.3), g=0.6); SN['tide.cut'] = mix(S('spray-1', 0.9, r=0.9), S('swish-hard', 1), S('splash-5', 0.7), S('knifeSlice', 0.5), S('whoosh-medium-hard', 0.6), g=0.75)
def whale(d=2.6): t = tt(d); f = 190 + 150 * np.sin(np.pi * np.minimum(1, t / 1.1)) ** 2 - 70 * np.clip((t - 1.2) / 1.4, 0, 1); p = np.cumsum(f * (1 + 0.012 * np.sin(TAU * 6 * t))) / SR * TAU; x = np.sin(p) + 0.5 * np.sin(2 * p + 0.6) + 0.22 * np.sin(3 * p); e = np.minimum(1, t / 0.25) * np.minimum(1, (d - t) / 0.9) * (1 - 0.55 * np.exp(-((t - 1.2) / 0.09) ** 2)); return (x * e, 0)
SN['tide.whale'] = mix(whale(), S('ocean_wave-1', 0.35, r=0.7), rv=0.7, T=3, d=3.6, g=0.85); SN['tide.boom'] = mix(S('splash-3', 1, st=0.4, r=0.6), S('ocean_wave-2', 1, r=0.7, st=0.4), S('lowFrequency_explosion_000', 0.9), S('splash-1', 0.8, r=0.7), S('explosionCrunch_003', 0.6), sub(95, 26, 1, 0.9), rv=0.3, T=1.8, dr=1.9, d=3)
# ---- fire
SN['forge.charge'] = mix(S('thrusterFire_000', 0.9, st=0.3, d=0.9, fin=0.6), S('campfire-2', 0.6, st=1, d=0.9, hp=300), S('riser-1s-strong', 0.7, r=1.2), swell(0.8, 60, 200, 0.5), g=0.65); SN['forge.boom'] = mix(S('explosionCrunch_003', 1), S('thrusterFire_002', 0.8, st=0.9, d=1.5, fout=1.2), S('lowFrequency_explosion_000', 0.8), S('campfire-1', 0.5, 0.3, st=11, d=1.3, hp=400), noise(0.07, 0.9, hp=900), sub(100, 27, 0.9, 0.8), rv=0.25, T=1.4, dr=2, d=2.6)
SN['forge.a.boom'] = mix(S('clang-2', 1, r=0.6), S('impactBell_heavy_003', 0.8, r=0.55), S('hammer-1', 0.9, r=0.6), partials(330, 1.4, BELL, 0.6), S('explosionCrunch_003', 0.8), S('thrusterFire_002', 0.5, st=0.9, d=1), sub(120, 32, 0.6, 0.9), rv=0.2, T=1.1, dr=1.9, d=2.2); SN['forge.b.rumble'] = mix(S('bubbles-1', 0.7, st=3.2, r=0.45), S('thrusterFire_000', 0.8, st=0.5, d=1.6), S('explosionCrunch_002', 0.7, r=0.7), S('campfire-2', 0.7, st=1, d=1.6, hp=300), many(['impactMining_000', 'ground_slam-4'], 6, 1.0, 0.7, r=(0.5, 0.8)), dr=1.9, d=1.9, g=0.9)
SN['forge.fire'] = mix(S('thrusterFire_000', 1, st=0.8, d=1.9, fin=0.05, r=0.9), S('roar-3', 0.5, r=0.7), S('campfire-1', 0.5, st=11, d=1.8, hp=400), noise(1.8, 0.5, lp=900, a=0.1, k=2), dr=1.7, d=2.1, g=0.9); SN['forge.d.boom'] = mix(S('explosionCrunch_004', 1), S('explosionCrunch_001', 0.9), S('car_crash-2', 0.6, 0.06, r=0.55), S('thrusterFire_002', 0.7, st=0.9, d=1.6), S('ground_slam-4', 1, r=0.5), noise(0.08, 1, hp=800), sub(90, 24, 1.2, 1), rv=0.35, T=1.9, dr=2.2, d=3)
SN['forge.rumble'] = mix(S('bass-rumble-long', 1, d=2.2, dr=2), S('campfire-1', 0.5, st=11, d=2.2), many(['impactMining_000', 'impactMining_002', 'ground_slam-4'], 12, 1.8, 0.7, r=(0.4, 0.8)), S('thrusterFire_000', 0.4, st=0.4, d=2.2, fin=1), dr=1.8, d=2.4, g=0.9); SN['forge.roar'] = mix(S('roar-1', 1, r=0.6), S('roar-2', 1, r=0.7), S('thrusterFire_000', 0.5, st=0.8, d=2.2), S('zombie-1', 0.3, r=0.5), rv=0.35, T=2, dr=2, d=3.2)
# ---- wind and paper
FL = [S('wing_flap-2', 0.9, a, r=r) for a, r in ((0.02, 1.1), (0.13, 1.25), (0.25, 1), (0.36, 1.2))]
SN['gale.paper'] = mix(S('page_turn-1', 0.8), S('page_turn-3', 0.7, 0.05, r=1.2), S('paper-1', 0.6, 0.14, r=1.2), FL, S('whoosh-medium-medium', 0.6), g=0.7); SN['gale.wind'] = mix(S('wind-1', 1, st=1.5, d=2.2, fin=0.3, r=1.25), S('wind-2', 0.8, st=1.6, d=2.2, r=0.8), S('whoosh-slow-hard', 0.8, r=0.7), S('paper-3', 0.4, 0.5), noise(2.0, 0.5, lp=700, a=0.5, k=1.5), dr=1.5, d=2.4, g=0.85)
SN['gale.whoosh'] = mix(S('whoosh-medium-hard', 1, r=0.9), S('wing_flap-2', 0.8, r=0.7), S('wind-3', 0.8), g=0.7); SN['gale.slam'] = mix(S('ground_slam-1', 0.9, r=0.85), S('whoosh-slow-hard', 1, r=1.2), S('wind-3', 0.9, 0.05), S('impactPunch_heavy_002', 0.8), sub(110, 36, 0.35, 0.7), rv=0.15, T=0.8, dr=1.7, g=0.9)
SN['gale.cut'] = mix(S('swish-hard', 1), S('whip-1', 0.45, r=1.4), S('page_turn-1', 0.5, r=1.4), S('whoosh-fast-hard', 0.8), g=0.65); SN['gale.whale'] = mix(S('wing_flap-1', 1, r=0.8, dr=2), S('wing_flap-2', 1, 0.05, r=0.45), S('wing_flap-2', 1, 0.6, r=0.42), S('wind-1', 0.8, st=1.6, d=1.8), g=0.9)
def cry(d=1.5): t = tt(d); f = 620 + 480 * np.sin(np.pi * np.minimum(1, t / 0.9)) ** 0.7 - 260 * np.clip((t - 0.7) / 0.8, 0, 1); p = np.cumsum(f * (1 + 0.02 * np.sin(TAU * 28 * t))) / SR * TAU; x = np.tanh((np.sin(p) + 0.6 * np.sin(2 * p) + 0.35 * np.sin(3 * p)) * 1.5); return (x * np.minimum(1, t / 0.06) * np.minimum(1, (d - t) / 0.6), 0)
SN['gale.cry'] = mix(cry(), S('seagull-2', 0.4, r=0.6), S('wind-3', 0.5), rv=0.6, T=2.4, d=2.8, g=0.75); SN['gale.rush'] = mix(S('whoosh-slow-hard', 1), S('wind-1', 1, st=1.8, d=1.4, r=1.3), many(['page_turn-1', 'paper-1', 'wing_flap-2'], 12, 0.9, 0.7, r=(0.9, 1.4)), g=0.85); SN['gale.boom'] = mix(S('explosionCrunch_001', 0.8), S('wind-1', 0.9, st=1.8, d=2), S('whoosh-slow-hard', 1, r=0.6), many(['page_turn-1', 'page_turn-3', 'paper-1'], 14, 1.4, 0.6, 0.15), sub(100, 28, 0.9, 0.8), rv=0.3, T=1.7, dr=1.8, d=2.8)
# ---- stone
RK = ['impactMining_000', 'impactMining_001', 'impactMining_002', 'impactMining_004', 'ground_slam-3', 'ground_slam-4']
SN['titan.rumble'] = mix(S('bass-rumble-medium', 1, dr=2.4), many(RK, 14, 0.9, 0.8, r=(0.45, 0.8)), S('car_crash-2', 0.3, r=0.45, hp=200), noise(1.2, 0.9, lp=260, a=0.15, k=2.2), dr=1.9, d=1.6, g=0.9); SN['titan.slam'] = mix(S('ground_slam-4', 1, r=0.55), S('impactMining_000', 1, r=0.65), S('explosionCrunch_003', 0.7), S('car_crash-1', 0.5, 0.04, r=0.5), many(RK, 8, 0.7, 0.4, 0.15, r=(0.6, 1.2)), sub(105, 28, 0.6, 1), rv=0.2, T=1.1, dr=2.1, d=2)
SN['titan.whoosh'] = mix(S('whoosh-slow-hard', 1, r=0.65), S('whoosh-medium-hard', 0.6, r=0.6), noise(0.9, 0.7, lp=300, a=0.3, k=2), g=0.75); SN['titan.boom'] = mix(S('explosionCrunch_004', 1), S('ground_slam-4', 1, r=0.5), S('car_crash-2', 0.8, 0.03, r=0.5), S('car_crash-1', 0.5, 0.2, r=0.6), many(RK, 12, 1.2, 0.5, 0.2, r=(0.5, 1.1)), noise(0.07, 0.9, hp=700), sub(92, 24, 1.1, 1), rv=0.3, T=1.7, dr=2.2, d=3)
SN['titan.charge'] = mix(S('bass-rumble-short', 0.9, dr=2), S('roar-4', 0.8, 0.1, r=0.75), many(RK, 7, 0.6, 0.5, r=(0.6, 1)), swell(0.7, 50, 150, 0.4), dr=1.6, g=0.7); SN['titan.step'] = mix(S('impactMining_002', 1, r=0.6), S('ground_slam-4', 0.8, r=0.7), sub(100, 38, 0.25, 0.8), dr=2, g=0.75); SN['titan.roar'] = mix(S('roar-2', 1, r=0.5), S('roar-3', 1, r=0.45), S('roar-1', 0.5, r=0.5), many(RK, 10, 1.6, 0.4, r=(0.5, 0.9)), rv=0.4, T=2.4, dr=2.2, d=3.6)
# ---- glass and light
def shine(d, f, up=1.0, g=1, at=0): t = tt(d); x = sum(np.sin(TAU * f * q * (t + (up - 1) * t * t / (2 * d)) + q) * a for q, a in ((1, 1), (1.5, 0.7), (2.01, 0.6), (3.0, 0.4), (4.02, 0.25))); return (x * np.minimum(1, t / 0.08) * np.minimum(1, (d - t) / (0.5 * d)) * (0.75 + 0.25 * np.sin(TAU * 11 * t)) * g * 0.35, at)
LG = ['impactGlass_light_000', 'impactGlass_light_001', 'impactGlass_light_002', 'impactGlass_light_003', 'impactGlass_light_004']
SN['prism.glass'] = mix(S('impactGlass_heavy_001', 0.9), S('impactGlass_medium_002', 1), many(LG, 20, 0.6, 0.7, 0.02, r=(1.1, 2.1)), shine(0.8, 1320, 1.1, 0.3), rv=0.25, T=1.2, g=0.8); SN['prism.charge'] = mix(shine(0.9, 660, 2.0, 0.8), S('magic-2', 0.6), S('riser-1s-strong', 0.5, r=1.2), many(LG, 10, 0.8, 0.3, r=(1.4, 2.2)), rv=0.2, T=1, g=0.6)
SN['prism.rail'] = mix(S('laserLarge_003', 0.9, r=0.8), shine(1.3, 880, 1.02, 1), S('magic-5', 0.6), tone(220, 214, 1.1, 0.4, kind='saw', k=2), noise(0.05, 0.7, hp=2500), sub(150, 50, 0.4, 0.5), rv=0.3, T=1.4, dr=1.6, g=0.9); SN['prism.boom'] = mix(S('explosionCrunch_001', 0.8), S('impactGlass_heavy_000', 1), S('impactGlass_heavy_003', 0.9, 0.03), S('dishes-1', 0.5, 0.05), many(LG, 34, 1.6, 0.8, 0.05, r=(0.9, 2)), shine(1.6, 990, 0.9, 0.4), sub(110, 28, 0.8, 0.7), rv=0.35, T=1.9, dr=1.7, d=2.9)
SN['prism.snap'] = mix(S('twig_snap-1', 0.8), S('impactGlass_medium_003', 0.8, r=1.2), shine(0.5, 1760, 1, 0.3), g=0.6); SN['prism.cut'] = mix(S('swish-hard', 1, r=1.1), S('impactGlass_medium_004', 0.6, r=1.3), shine(0.4, 1500, 1.4, 0.35), g=0.65)
# ---- time
GE = ['mechanical-ratchet-heavy', 'mechanical-ratchet-light', 'mechanical-latch-heavy', 'impactMetal_light_001', 'impactMetal_light_003']
pn = SN['hit1']; e4 = np.zeros(len(pn) + int(0.62 * SR))
for i, g in enumerate((1, 0.62, 0.4, 0.24, 0.13)): q = filt(pn, 0, 5200 - i * 1000); a = int(i * 0.14 * SR); e4[a:a + len(q)] += q * g
SN['clock.punch'] = mix((e4, 0), g=0.8); SN['clock.tick'] = mix(S('clock_tick-3', 1), S('clock_tick-1', 0.8, d=0.3), S('impactMetal_light_001', 0.3, r=1.3), g=0.55); SN['clock.slam'] = mix(S('ground_slam-1', 1, r=0.8), S('clang-1', 0.6), many(GE, 5, 0.4, 0.5, 0.05), sub(110, 36, 0.35, 0.8), rv=0.15, T=0.8, dr=1.7, g=0.9)
SN['clock.charge'] = mix([S('clock_tick-3', 0.7, a) for a in (0, 0.2, 0.36, 0.49, 0.59, 0.66, 0.72)], S('mechanical-ratchet-heavy', 0.7, 0.1), S('reverse-whoosh-medium-strong', 0.8), g=0.55); SN['clock.saw'] = mix(S('sawing-1', 0.7, st=0.1, d=0.24, r=1.3), S('drill-1', 0.5, st=0.3, d=0.22, r=0.8), S('clang-4', 0.5), g=0.55)
SN['clock.slow'] = mix(S('faller-2s-strong', 1), tone(440, 40, 1.8, 0.45, kind='tri', k=2), [S('clock_tick-1', 0.9 - i * 0.12, a, d=0.3, r=1 - i * 0.12) for i, a in enumerate((0, 0.35, 0.8, 1.4))], partials(294, 2, BELL, 0.5), rv=0.4, T=2, d=2.8, g=0.75); SN['clock.whoosh'] = mix(S('whoosh-slow-hard', 1, r=0.8), S('drawKnife3', 0.6, r=0.7), S('mechanical-ratchet-light', 0.5), g=0.7); SN['clock.snap'] = mix(S('mechanical-lock-heavy', 1), S('impactPlate_medium_002', 0.7), S('clock_tick-3', 0.6), rv=0.15, T=0.8, g=0.7)
SN['clock.bell'] = mix(partials(147, 3, BELL, 1), S('impactBell_heavy_002', 0.7, r=0.4), S('clang-3', 0.5, r=0.6), S('cinematic-metal-big', 0.5), rv=0.5, T=2.6, d=3.4, dr=1.4); SN['clock.boom'] = mix(S('explosionCrunch_001', 0.9), partials(147, 2.6, BELL, 0.7), S('clang-1', 0.7, r=0.7), many(GE + ['chain-2'], 16, 1.4, 0.5, 0.1), sub(100, 27, 0.9, 0.9), rv=0.35, T=2, dr=1.9, d=3)
# ---- iron
def hum(d, f0, f1, g=1, at=0): p = glide(f0, f1, d); t = tt(d); x = np.tanh(sum(2 * ((p * q / TAU) % 1) - 1 for q in (1, 1.01, 2.0)) * 0.9); x = filt(x, 60, 1400) * (0.65 + 0.35 * np.sin(TAU * 31 * t)); return (x * np.minimum(1, t / 0.08) * np.minimum(1, (d - t) / 0.25) * g, at)
SN['scrap.magnet'] = mix(hum(0.9, 55, 130, 0.9), S('forceField_001', 0.9), S('chain-1', 0.7, 0.1, st=0.6, d=0.8), S('reverse-whoosh-medium-strong', 0.7), g=0.7); SN['scrap.slam'] = mix(S('impactPlate_heavy_000', 1, r=0.75), S('clang-1', 0.9, r=0.8), S('ground_slam-1', 0.9, r=0.8), sub(110, 36, 0.35, 0.8), rv=0.15, T=0.8, dr=1.8, g=0.9); SN['scrap.clang'] = mix(S('clang-2', 0.9), S('impactMetal_003', 0.8), S('impactPlate_heavy_002', 0.8), S('metalPot1', 0.5), rv=0.12, T=0.8, g=0.75); SN['scrap.whoosh'] = mix(S('whoosh-medium-hard', 1, r=0.8), S('chain-2', 0.4), S('metalPot2', 0.3, r=0.7), g=0.65)
SN['scrap.c.magnet'] = mix(hum(1.1, 50, 160, 0.8), S('forceField_001', 0.8), S('car_horn-1', 0.35, 0.45, r=0.95), S('faller-1s-strong', 0.7, 0.2), g=0.7); SN['scrap.boom'] = mix(S('car_crash-1', 1), S('car_crash-2', 1, 0.02, r=0.75), S('explosionCrunch_001', 0.8), S('impactPlate_heavy_003', 0.8, r=0.6), S('dishes-3', 0.3, 0.1), sub(100, 28, 0.8, 0.9), rv=0.22, T=1.4, dr=2, d=2.6); SN['scrap.charge'] = mix(hum(0.9, 60, 330, 0.8), S('digital-power-up', 0.9), S('riser-1s-strong', 0.6, r=1.1), g=0.6)
SN['scrap.rail'] = mix(S('laserLarge_000', 1, r=0.55), S('clang-4', 0.8), S('explosionCrunch_002', 0.8), hum(0.7, 220, 50, 0.6), noise(0.05, 1.2, hp=1300), arcs(0.25, 0.5), sub(150, 30, 0.6, 0.9), rv=0.25, T=1.3, dr=2, d=2); SN['scrap.roar'] = mix(S('roar-2', 0.9, r=0.55), S('creak1', 0.8, r=0.35), S('creak2', 0.7, 0.4, r=0.4), S('clang-3', 0.5, r=0.5), hum(2, 45, 70, 0.4), rv=0.35, T=2, dr=2, d=3)
# ---- ice
SN['frost.ice'] = mix(S('ice-4', 1), S('ice-1', 0.8, r=1.3), S('footstep_snow_001', 0.6, r=0.8), many(LG, 8, 0.4, 0.4, r=(1.4, 2.2)), rv=0.15, T=0.9, g=0.72); SN['frost.cut'] = mix(S('swish-hard', 1), S('drawKnife1', 0.6, r=1.3), S('ice-3', 0.6, r=1.4, st=0.2), g=0.65); SN['frost.wind'] = mix(S('wind-1', 1, st=1.5, d=2, r=1.4, fin=0.3), S('hiss-1', 0.35), S('wind-2', 0.7, st=1.6, d=2), S('footstep_snow_003', 0.4, 0.3), g=0.7)
SN['frost.boom'] = mix(S('ice-2', 1, r=0.7), S('explosionCrunch_001', 0.9), S('impactGlass_heavy_002', 0.8, r=0.7), S('ice-1', 0.8, 0.05, r=0.7), many(LG + ['ice-4'], 18, 1.2, 0.6, 0.08, r=(0.8, 1.7)), sub(100, 27, 0.9, 0.9), rv=0.35, T=1.9, dr=1.9, d=2.8); SN['frost.snap'] = mix(S('ice-4', 1, r=1.25), S('twig_snap-1', 0.8, r=0.8), S('impactGlass_heavy_001', 0.6), sub(160, 60, 0.15, 0.5), rv=0.2, T=1, g=0.8); SN['frost.rush'] = mix(S('whoosh-slow-hard', 1), S('wind-3', 0.9), S('drawKnife1', 0.5, 0.05, r=0.9), S('ice-3', 0.5), g=0.8); SN['frost.glass'] = mix(S('impactGlass_heavy_000', 1, r=0.8), S('ice-2', 0.8), many(LG, 24, 1.0, 0.7, 0.03, r=(0.9, 1.8)), S('ice-4', 0.7, 0.05), rv=0.3, T=1.6, g=0.9)
# ---- bass
def growl(d, f=49, g=1, at=0):
    t = tt(d); p = TAU * f * t; x = np.tanh(3 * (np.sin(p) + 0.8 * (2 * ((p / TAU) % 1) - 1) + 0.5 * np.sin(p * 2.01 + 3 * np.sin(p)))); y = np.zeros(len(t)); a = b = 0.0; L = 180 + 1700 * (0.5 - 0.5 * np.cos(TAU * 4.6 * t)) ** 2; k = 1 - np.exp(-TAU * L / SR)
    for i in range(len(t)): a += k[i] * (x[i] - a); b += k[i] * (a - b); y[i] = b
    return (y * np.minimum(1, t / 0.01) * np.minimum(1, (d - t) / (0.35 * d)) * g, at)
SN['bass.kick'] = mix(sub(210, 40, 0.5, 1, dr=5), S('bass-808-medium', 1), noise(0.015, 0.9, hp=3000), S('drum-3', 0.5), rv=0.1, T=0.6, dr=2.4); SN['bass.whoosh'] = mix(S('whoosh-slow-hard', 1, r=1.1), S('riser-1s-strong', 0.7, r=1.3), g=0.65)
SN['bass.charge'] = mix([noise(0.08, 0.35 + a * 0.6, a, hp=900, k=6) for a in (0, 0.16, 0.32, 0.44, 0.54, 0.62, 0.68, 0.74, 0.79, 0.84)], S('riser-1s-strong', 1), swell(0.9, 110, 660, 0.45), g=0.62); SN['bass.boom'] = mix(growl(1.5, 46, 0.9), sub(120, 38, 1.2, 1, dr=4), S('explosionCrunch_003', 0.7), noise(1.0, 0.4, hp=5000, k=4), S('bass-sub-drop-medium', 0.9), rv=0.22, T=1.3, dr=2.2, d=2.6)
for i, f in enumerate((294, 349, 440, 523, 587)): SN[f'bass.note{i + 1}'] = mix(tone(f, f, 0.42, 0.7, kind='saw', k=5), tone(f * 2.003, f * 2.003, 0.3, 0.35, kind='tri', k=6), tone(f * 1.5, f * 1.5, 0.35, 0.3, k=5), noise(0.012, 0.4, hp=3000), rv=0.25, T=0.8, lp=5200, g=0.42)
SN['bass.crowd'] = mix(S('crowd-1', 1, st=3, d=2.6, fin=0.2), S('applause-1', 0.6, st=6, d=2.6, fin=0.4), S('scream-1', 0.18, 0.3), rv=0.2, T=1.5, g=0.7)
# ---- the owner: gold, night, dragon
GOLD = [293.7, 440, 587.3, 740, 880]
SN['royal.zap'] = mix(S('whoosh-fast-hard', 1), S('portal-3', 0.6), partials(1175, 0.6, BELL, 0.4), g=0.65); SN['royal.cut'] = mix(S('swish-hard', 1), S('drawKnife2', 0.7, r=1.2), S('impactPunch_medium_002', 0.7), partials(1480, 0.35, BELL, 0.35), g=0.7); SN['royal.boom'] = mix(S('explosionCrunch_003', 0.9), S('cinematic-metal-massive', 0.9), partials(147, 2.4, BELL, 0.6), choir(1.8, GOLD[:4], 0.35, 0.02, 0.05), noise(0.08, 1, hp=900), sub(100, 24, 1.1, 1), rv=0.35, T=2.1, dr=2, d=3.1); SN['royal.bell'] = mix(partials(196, 2.6, BELL, 1), partials(392, 1.6, BELL, 0.4), S('impactBell_heavy_001', 0.6, r=0.7), S('shimmer-long-bright', 0.9), rv=0.4, T=2.2, d=2.8, g=0.85)
SN['royal.charge'] = mix(S('reverse-whoosh-long-strong', 1), swell(1.2, 45, 180, 0.7), tone(60, 34, 1.4, 0.8, k=1), S('forceField_001', 0.6), S('wind-2', 0.6, st=1.7, d=1.2, fin=0.6), dr=1.5, g=0.75); SN['royal.slow'] = mix(S('faller-2s-strong', 0.9), choir(2.2, [98, 146.8, 155.6], 0.6, 0, 0.3), tone(110, 36, 2, 0.7, k=1.5), rv=0.4, T=2.4, d=2.8, g=0.75); SN['royal.thunder'] = SN['volt.thunder'] * 1.0; SN['royal.clang'] = mix(S('clang-4', 0.9), S('impactBell_heavy_004', 0.6, r=1.2), S('impactPlate_medium_001', 0.7), partials(990, 0.5, BELL, 0.4), rv=0.15, T=0.8, g=0.65); SN['royal.whoosh'] = mix(S('whoosh-fast-hard', 1, r=0.8), S('arrow-2', 0.4), partials(880, 0.4, BELL, 0.2), g=0.55)
SN['royal.final'] = mix(S('cinematic-drum-massive', 1), S('cinematic-metal-big', 0.8), choir(2.4, GOLD, 0.9, 0.02, 0.06), partials(147, 2.4, BELL, 0.5), sub(110, 30, 0.8, 0.8), rv=0.45, T=2.4, dr=1.7, d=3.3); SN['royal.kick'] = mix(S('ground_slam-4', 1, r=0.55), S('cinematic-slam-big', 1), sub(130, 28, 0.7, 1), dr=2.2, rv=0.2, T=1.2, d=2); SN['royal.rumble'] = mix(S('bass-rumble-long', 1, d=2.4, dr=2.2), choir(2.4, [73.4, 110, 116.5], 0.6, 0, 0.9), noise(2.2, 0.7, lp=220, a=0.6, k=1.4), rv=0.25, T=1.8, dr=1.7, d=2.8, g=0.9)
SN['royal.roar'] = mix(S('roar-1', 0.9, r=0.48), S('roar-3', 1, r=0.42), S('roar-2', 0.9, 0.08, r=0.6), S('zombie-1', 0.35, r=0.42), S('thrusterFire_000', 0.25, st=0.8, d=2.4), rv=0.5, T=2.8, dr=2.4, d=4); SN['royal.rail'] = mix(S('laserLarge_001', 1, r=0.45), S('thrusterFire_002', 0.9, st=0.9, d=2, r=0.8), hum(1.9, 98, 73, 0.7), choir(1.8, GOLD[:3], 0.35, 0.05, 0.1), noise(0.07, 1, hp=1000), sub(120, 26, 1, 0.9), rv=0.3, T=1.8, dr=2, d=2.8); SN['royal.fire'] = SN['forge.fire'] * 1.0; SN['royal.rush'] = mix(S('whoosh-slow-hard', 1, r=0.7), S('reverse-whoosh-long-strong', 0.8), tone(160, 40, 1, 0.6, k=1), g=0.85)
# ---- extra attacks
SN['x_quake.slam'] = SN['titan.slam'] * 1.0; SN['x_hook.snap'] = mix(S('whip-1', 1), S('chain-1', 0.8, 0.05, st=0.6, d=0.5), S('whoosh-fast-hard', 0.7), g=0.7); SN['x_rocket.charge'] = mix(S('mechanical-ratchet-heavy', 1), S('mechanical-latch-heavy', 0.8, 0.3), S('digital-power-up', 0.5), g=0.6); SN['x_rocket.whoosh'] = mix(S('thrusterFire_001', 1, st=0.9, d=0.7), S('whoosh-medium-hard', 0.8, r=1.2), S('hiss-2', 0.4), g=0.55); SN['x_rocket.boom'] = mix(S('explosionCrunch_002', 1), S('explosionCrunch_000', 0.8), noise(0.05, 0.8, hp=1200), sub(130, 40, 0.4, 0.8), rv=0.15, T=0.9, dr=1.9, d=1.4, g=0.8)
wd = tt(0.9); SN['x_disc.whoosh'] = mix((filt(RN.normal(0, 0.4, len(wd)), 500, 3200) * (0.5 + 0.5 * np.sin(TAU * 13 * wd)) ** 2 * np.minimum(1, wd / 0.05) * np.minimum(1, (0.9 - wd) / 0.4), 0), S('whoosh-medium-hard', 0.7), g=0.6); SN['x_swap.pop'] = mix(S('portal-2', 1), S('magic-5', 0.6, r=1.3), S('pop-3', 0.5, 0.03), rv=0.15, T=0.8, g=0.7); SN['x_dome.bell'] = mix(S('forceField_000', 1), S('forceField_002', 1, r=1.5), S('portal-4', 0.7), shine(1.4, 440, 1.2, 0.7), S('shimmer-long-soft', 0.8), rv=0.3, T=1.6, d=2.2, g=0.75); SN['x_heal.bell'] = mix(S('chime-1', 0.8), S('magic-1', 0.8), S('shimmer-long-sparkle', 1), partials(587, 1.8, BELL, 0.4), choir(1.8, [293.7, 370, 440], 0.35, 0.05, 0.3), rv=0.4, T=2, d=2.8, g=0.75); SN['x_army.charge'] = mix([S('portal-1', 0.8, i * 0.08, r=0.9 + i * 0.1) for i in range(6)], S('riser-1s-strong', 0.6, r=1.3), g=0.6); SN['x_army.pop'] = mix(S('portal-3', 1), S('explosionCrunch_002', 0.6), S('pop-1', 0.5), sub(150, 50, 0.25, 0.7), dr=1.6, g=0.7)
# ---- the owner's set: deep, cold, quiet, then very heavy
COLD = [73.4, 110, 146.8, 155.6]
SN['void.zap'] = mix(S('portal-3', 0.8, r=0.7), S('whoosh-fast-hard', 0.8, r=0.8), noise(0.05, 0.8, hp=4200), sub(160, 40, 0.22, 0.7), rv=0.2, T=0.9, g=0.66); SN['void.cut'] = mix(S('swish-hard', 1, r=0.9), S('drawKnife2', 0.9, r=0.9), S('impactPunch_medium_002', 0.6, r=0.8), partials(622, 0.5, BELL, 0.25), sub(120, 40, 0.18, 0.5), rv=0.16, T=0.8, g=0.72); SN['void.whoosh'] = mix(S('whoosh-medium-hard', 1, r=0.62), S('wind-2', 0.4, st=1.7, d=0.6, fin=0.2, r=0.7), rv=0.15, T=0.8, g=0.66)
SN['void.boom'] = mix(S('explosionCrunch_003', 0.9, r=0.8), S('cinematic-slam-big', 1, r=0.85), sub(110, 24, 1.2, 1.1), choir(1.8, COLD, 0.4, 0.03, 0.03), noise(0.05, 0.9, hp=2400), dr=2.2, rv=0.34, T=2, d=2.8); SN['void.charge'] = mix(S('reverse-whoosh-long-strong', 1, r=0.8), swell(1.3, 38, 120, 0.6), choir(1.4, COLD[:3], 0.4, 0, 0.7), dr=1.5, rv=0.2, T=1.2, g=0.74); SN['void.slow'] = mix(S('faller-2s-strong', 0.8, r=0.75), choir(2.4, COLD, 0.7, 0, 0.5), tone(92, 30, 2.2, 0.7, k=1.4), rv=0.45, T=2.6, d=3.2, g=0.76)
SN['void.thunder'] = mix(S('cinematic-metal-massive', 1, r=0.75), S('explosionCrunch_003', 0.7, r=0.6), sub(90, 22, 1.4, 1), noise(0.08, 1, hp=1800), dr=2, rv=0.4, T=2.4, d=3); SN['void.clang'] = mix(S('drawKnife2', 1, r=0.62), partials(196, 2.2, BELL, 0.8), partials(293, 1.6, BELL, 0.4), S('cinematic-metal-big', 0.5, r=0.9), rv=0.34, T=1.8, d=2.4, g=0.8); SN['void.snap'] = mix(S('chain-1', 0.7, st=0.6, d=0.4, r=0.8), noise(0.03, 1, hp=2600), partials(311, 0.8, BELL, 0.5), sub(140, 50, 0.16, 0.7), rv=0.25, T=1.2, g=0.7)
SN['void.final'] = mix(S('cinematic-drum-massive', 1, r=0.85), choir(2.8, COLD, 1, 0.02, 0.05), partials(73.4, 2.8, BELL, 0.7), sub(98, 24, 1, 0.9), rv=0.5, T=2.8, dr=1.8, d=3.6); SN['void.roar'] = mix(S('roar-2', 0.8, r=0.42), S('roar-1', 0.7, r=0.4), choir(2.6, COLD, 0.9, 0.05, 0.2), S('cinematic-metal-massive', 0.5, r=0.6), S('wind-2', 0.6, st=1.7, d=1.8, fin=0.4, r=0.6), sub(80, 30, 1.6, 0.6), rv=0.5, T=3, dr=2, d=4); SN['void.rumble'] = mix(S('bass-rumble-long', 1, d=2.8, dr=2.4, r=0.85), choir(2.6, COLD[:2], 0.5, 0, 0.8), many(['stone-1'] if 'stone-1' in IDX else ['cinematic-metal-big'], 3, 2, 0.25), rv=0.25, T=1.8, d=3.4, g=0.85)
SN['void.glass'] = mix(SN['prism.glass'] * 0.9 if False else S('cinematic-metal-big', 0.4, r=1.3), many([k for k in IDX if k.startswith('impactGlass_heavy')] or ['drawKnife2'], 14, 1.1, 0.9, 0, (0.55, 1.2)), noise(0.4, 0.5, hp=5200), sub(120, 30, 0.6, 0.7), rv=0.4, T=2, d=2.6, g=0.86)
SN = {k: np.asarray(v) for k, v in SN.items()}
# ---- music
def ks(f, d, g=1, seed=0, br=0.5, dec=0.996):  # a plucked string
    n = int(d * SR); P = SR / f; N = int(P); r = np.random.default_rng(seed + int(f * 10)); e = np.zeros(n); b = r.uniform(-1, 1, N); b = b * br + np.roll(b, 1) * (1 - br); e[:min(N, n)] = b[:min(N, n)]; fr = P - N; a = np.zeros(N + 3); a[0] = 1; a[N] -= dec * 0.5 * (1 - fr) ; a[N + 1] -= dec * 0.5; a[N + 2] -= dec * 0.5 * fr; return lfilter([1], a, e) * g
NOTE = lambda s: 440 * 2 ** ((dict(C=-9, D=-7, E=-5, F=-4, G=-2, A=0, B=2)[s[0]] + (1 if '#' in s else -1 if 'b' in s else 0)) / 12 + int(s[-1]) - 4)
class Song:
    def __init__(s, bpm, bars): s.b = 60 / bpm; s.L = int(round(bars * 4 * s.b * SR)); s.x = np.zeros((s.L * 2, 2))
    def add(s, y, beat, g=1, pan=0): i = int(beat * s.b * SR); m = min(len(y), len(s.x) - i); s.x[i:i + m, 0] += y[:m] * g * min(1, 1 - pan); s.x[i:i + m, 1] += y[:m] * g * min(1, 1 + pan)
    def loop(s): y = s.x[:s.L].copy(); y += s.x[s.L:s.L * 2]; return y
kick = mix(sub(165, 46, 0.28, 1, dr=3), noise(0.012, 0.8, hp=2500), S('drum-3', 0.4), dr=2); snare = mix(noise(0.2, 1, hp=700, k=6), tone(210, 170, 0.12, 0.7, k=6), S('clap-1', 0.5), S('impactPunch_medium_001', 0.4), dr=1.8, rv=0.12, T=0.5); hat = mix(noise(0.05, 1, hp=7500, k=7)); hato = mix(noise(0.24, 1, hp=7000, k=4)); crash = mix(noise(2.2, 1, hp=4200, k=5), S('cinematic-metal-big', 0.12, hp=400)); taiko = mix(S('drum-4', 1, r=0.9), sub(120, 55, 0.35, 0.8, dr=3), S('impactWood_heavy_001', 0.3), rv=0.2, T=0.9, dr=1.7); taikoh = mix(S('drum-2', 1), S('impactWood_heavy_003', 0.4), rv=0.15, T=0.8); wood = mix(S('impactWood_light_002', 1, r=1.3))
def guitar(notes, d, mute, seed): # two or three strings into a loud amp
    y = sum(ks(f, d + 0.05, 1, seed + i, 0.75, 0.955 if mute else 0.9985) for i, f in enumerate(notes)); y = filt(y, 110); y = np.tanh(y * (2.2 if mute else 3.0)); y = filt(y, 90, 4200); y = filt(y, 0, 5200); n = len(y); k = int(0.02 * SR); y[-k:] *= np.linspace(1, 0, k); return y * 0.5
def lead(f, d, g=1, vib=1): t = tt(d); p = np.cumsum(f * (1 + 0.006 * vib * np.sin(TAU * 5.6 * t) * np.clip((t - 0.12) * 5, 0, 1))) / SR; x = sum(2 * ((p * q + k * 0.3) % 1) - 1 for k, q in enumerate((1, 1.005, 0.995, 2.0))) / 4; x = filt(x, 200, 3600); return x * np.minimum(1, t / 0.012) * np.minimum(1, (d - t) / 0.05) * np.exp(-t * 0.7) * g
def fight():
    s = Song(158, 16); CH = ['Bb', 'C', 'A', 'D'] * 2 + ['Bb', 'C', 'D', 'D', 'G', 'A', 'D', 'D']; R = dict(Bb='Bb1', C='C2', A='A1', D='D2', G='G1'); R2 = dict(Bb='Bb2', C='C3', A='A2', D='D3', G='G2')
    for b, c in enumerate(CH):
        f = NOTE(R[c]); q = NOTE(R2[c]); q5 = q * 1.4983; pat = [0, 0.75, 1.5, 2, 2.5, 3, 3.5] if b % 4 != 3 else [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.25, 3.5, 3.75]
        for side in (-1, 1):
            for i, o in enumerate(pat): mu = not (i == 0 or (b % 2 and o == 2.5)); s.add(guitar([q, q5] if mu else [q, q5, q * 2], (0.16 if mu else 0.62) * 1, mu, 100 * side + b * 7 + i), b * 4 + o + (0.012 if side > 0 else 0), 0.3 if mu else 0.36, side * 0.75)
        for i in range(8): y = ks(f, 0.3, 1, b + i, 0.6, 0.992); y = np.tanh(filt(y, 40, 900) * 2.6); y[-800:] *= np.linspace(1, 0, 800); s.add(y, b * 4 + i * 0.5, 0.42)
        for i in ([0, 0.75, 1.5, 2, 2.75, 3.5] if b % 2 == 0 else [0, 0.5, 1.5, 2, 2.5, 3.25]): s.add(kick, b * 4 + i, 0.8)
        for i in (1, 3): s.add(snare, b * 4 + i, 0.62)
        if b % 4 == 3: [s.add(snare, b * 4 + 3 + i * 0.25, 0.3 + i * 0.09) for i in range(4)]
        for i in range(8): s.add(hat, b * 4 + i * 0.5, 0.17 if i % 2 else 0.24, 0.25)
        s.add(hato, b * 4 + 3.5, 0.14, 0.25)
        for i, h in ((0, 0), (1.5, 1), (2, 0), (2.75, 1), (3.5, 1)): s.add(taikoh if h else taiko, b * 4 + i, 0.4 if h else 0.6, -0.3 if h else 0.1)
        if b % 8 == 0: s.add(crash, b * 4, 0.24)
    ME = [('F4', 0, 1.5), ('D4', 1.5, .5), ('F4', 2, 1), ('G4', 3, 1), ('G4', 4, 1.5), ('E4', 5.5, .5), ('G4', 6, 1), ('A4', 7, 1), ('A4', 8, 1), ('C5', 9, 1), ('A4', 10, .5), ('G4', 10.5, .5), ('E4', 11, 1), ('D4', 12, 3), ('A4', 15, .5), ('C5', 15.5, .5),
          ('D5', 16, 1.5), ('C5', 17.5, .5), ('Bb4', 18, 1), ('D5', 19, 1), ('E5', 20, 1.5), ('D5', 21.5, .5), ('C5', 22, 1), ('G4', 23, 1), ('A4', 24, 1.5), ('G4', 25.5, .5), ('E4', 26, 1), ('C#5', 27, 1), ('D5', 28, 3.5)]
    for n, a, l in ME: s.add(lead(NOTE(n), l * s.b * 0.96, 0.3), a, 1, 0.1); s.add(lead(NOTE(n), l * s.b * 0.96, 0.12), a + 0.75, 1, -0.5)
    P1 = ['D5', 'A4', 'F5', 'D5', 'A5', 'F5', 'D5', 'A4'] # fast koto figure in the second half
    for b in range(8, 16):
        c = CH[b]; tr = dict(Bb=['D5', 'Bb4', 'F5', 'D5', 'Bb5', 'F5', 'D5', 'Bb4'], C=['E5', 'C5', 'G5', 'E5', 'C5', 'G5', 'E5', 'C5'], G=['D5', 'Bb4', 'G5', 'D5', 'Bb5', 'G5', 'D5', 'Bb4'], A=['E5', 'C#5', 'A5', 'E5', 'C#5', 'A5', 'G5', 'E5'], D=P1)[c]
        for i in range(8): y = ks(NOTE(tr[i]), 0.9, 1, b * 9 + i, 0.9, 0.994); s.add(filt(y, 250), b * 4 + i * 0.5, 0.34 if i % 4 == 0 else 0.25, 0.45 if i % 2 else -0.45)
    return s
def calm():
    s = Song(88, 8); CH = [('D3', 'A3', 'F4'), ('Bb2', 'F3', 'D4'), ('C3', 'G3', 'E4'), ('A2', 'E3', 'C4')] * 2; AR = [['D4', 'A4', 'D5', 'F5', 'E5', 'D5', 'A4', 'F4'], ['Bb3', 'F4', 'Bb4', 'D5', 'C5', 'Bb4', 'F4', 'D4'], ['C4', 'G4', 'C5', 'E5', 'D5', 'C5', 'G4', 'E4'], ['A3', 'E4', 'A4', 'C5', 'B4', 'A4', 'E4', 'C4']]
    for b in range(8):
        d = 4 * s.b * 1.15; t = tt(d); pad = np.zeros(len(t))
        for n in CH[b]: f = NOTE(n); pad += sum(2 * ((f * q * t + k * 0.37) % 1) - 1 for k, q in enumerate((1, 1.004, 0.996)))
        pad = filt(pad, 100, 750) * np.minimum(1, t / 0.7) * np.minimum(1, (d - t) / 0.8); s.add(pad, b * 4, 0.075, -0.2); s.add(np.roll(pad, 700), b * 4, 0.075, 0.2)
        for i, n in enumerate(AR[b % 4]): y = filt(ks(NOTE(n), 2.2, 1, b * 11 + i, 0.8, 0.9965), 160); s.add(y, b * 4 + i * 0.5 + (0.01 if i % 2 else 0), 0.4 if i % 4 == 0 else 0.27, 0.35 * (-1) ** i)
        y = filt(ks(NOTE(CH[b][0]) / 1, 2.4, 1, b, 0.4, 0.997), 40, 700); s.add(y, b * 4, 0.6); s.add(y, b * 4 + 2.5, 0.35)
        s.add(taiko, b * 4, 0.34); s.add(taikoh, b * 4 + 2.5, 0.16, 0.2); [s.add(wood, b * 4 + i, 0.09, 0.4) for i in (1, 3, 3.5)]
    for n, a, l in [('A5', 0, 2), ('G5', 2, 1), ('F5', 3, 1), ('D5', 4, 3), ('F5', 7, 1), ('G5', 8, 2), ('E5', 10, 1), ('C5', 11, 1), ('E5', 12, 3.6), ('A5', 16, 1.5), ('C6', 17.5, .5), ('A5', 18, 1), ('G5', 19, 1), ('F5', 20, 2), ('D5', 22, 1), ('F5', 23, 1), ('G5', 24, 1.5), ('F5', 25.5, .5), ('E5', 26, 1), ('G5', 27, 1), ('A5', 28, 3.6)]:
        d = l * s.b; t = tt(d); p = np.cumsum(NOTE(n) * (1 + 0.007 * np.sin(TAU * 5.2 * t) * np.clip((t - 0.2) * 4, 0, 1))) / SR * TAU; x = (np.sin(p) + 0.18 * np.sin(2 * p) + 0.05 * RN.normal(0, 1, len(t))) * np.minimum(1, t / 0.07) * np.minimum(1, (d - t) / 0.12); s.add(filt(x, 200, 4200), a, 0.15, -0.1); s.add(filt(x, 200, 2600), a + 0.5, 0.05, 0.5)
    return s
def master(s, rv, peak, lim=1.6):
    y = s.loop()
    if rv: # the room, turned around the loop so that the end flows into the start
        for c in (0, 1): w = fftconvolve(np.concatenate([y[-SR * 2:, c], y[:, c]]), ir(1.7 if c else 1.8))[SR * 2:SR * 2 + len(y)]; y[:, c] += w * rv
    y /= np.abs(y).max(); y = np.tanh(y * lim) / np.tanh(lim); return y / np.abs(y).max() * peak
def enc(y, f, br): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(1 if y.ndim == 1 else 2), '-i', '-', '-c:a', 'libmp3lame', '-b:a', br, f], input=y.astype(np.float32).tobytes(), check=True)
if __name__ == '__main__':
    J = {'s': {}, 'm': {}}; at = 0; parts = []
    for k in sorted(SN): x = SN[k]; J['s'][k] = [round((at + int(0.03 * SR)) / SR, 4), round(len(x) / SR, 3)]; g = np.zeros(int(0.03 * SR)); parts += [g, x, np.zeros(int(0.05 * SR))]; at += len(g) + len(x) + int(0.05 * SR)
    all_ = np.concatenate(parts); enc(all_ * 0.97, OUT + '/sfx.mp3', '112k'); PAD = int(0.4 * SR)
    for n, s, rv, pk, br in (('fight', fight(), 0.1, 0.9, '128k'), ('calm', calm(), 0.35, 0.8, '112k')): y = master(s, rv, pk); J['m'][n] = [0.4, round(len(y) / SR, 5)]; enc(np.concatenate([y[-PAD:], y, y[:PAD]]), f'{OUT}/{n}.mp3', br); WAV and enc(y, f'{WAV}/m_{n}.mp3', '256k')
    json.dump(J, open(OUT + '/sfx.json', 'w'), separators=(',', ':')); print(len(SN), 'sounds', round(len(all_) / SR, 1), 's', {n: round(os.path.getsize(f'{OUT}/{n}.mp3') / 1024) for n in ('sfx', 'fight', 'calm')}, 'KB', J['m'])
    if WAV: np.savez(WAV + '/sfx.npz', **{k: v.astype(np.float32) for k, v in SN.items()})
