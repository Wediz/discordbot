"""Sound design de l'intro PREMIUM « URBEXEUR DU 16 » — 100 % synthèse (aucun son externe, aucun droit).

    python3 scripts/urbexeur16_premium_audio.py  →  public/audio/urbexeur16-premium.wav

Ambiance de hangar (grondement, gouttes, métal qui grince), trait de lumière, ouverture
du cadre, coordonnées qui se décodent, lampe qui grésille puis s'allume, « braams » de
cuivres sur les trois mots, montée vers l'éblouissement, déclencheur + moteur du
diaphragme, clics des anneaux qui se verrouillent, gros impact, rythme de bande-annonce,
dernier impact et traîne. Les instants reprennent src/urbexeur16-premium/content.ts.
"""
import numpy as np
from scipy import signal

from build_audio import AUDIO, SR, add, bandpass, env_exp, highpass, impact, kick, lowpass, riser, rng, saw, shimmer, snare, with_reverb, write

FPS = 30
BEAT = 18  # 100 BPM
DURATION = 420
T = dict(
    line=6, open=30, decode=40, flicker=54, ignite=72, words=[90, 144, 198], push=206, white=234,
    iris=[238, 262], locks=[266, 272, 278, 284], resolve=288, eyes=296, sheen=306, tagline=324,
    final=360, glint=384, fade=402,
)
# Même motif que FLICK dans PhotoAct.tsx.
FLICK = [0, 0.9, 1, 0, 0, 0, 0.7, 0, 1, 0.8, 1, 0, 0, 0.9, 0, 0, 0.4, 0]
D2, F2, A2, BB1, C2 = 73.42, 87.31, 110.0, 58.27, 65.41


def s(f: float) -> float:
    return f / FPS


def env_ar(n, a, r):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.minimum(1, (n / SR - t) / max(r, 1e-4))


# ───────────── Ambiance ─────────────

def rumble(length):
    n = int(length * SR)
    t = np.arange(n) / SR
    x = lowpass(rng.standard_normal(n), 90, 4) * 3.5
    x += np.sin(2 * np.pi * 36.7 * t) * 0.25 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.2 * t))
    return x * env_ar(n, 1.5, 0.6) * 0.22


def air(length):
    n = int(length * SR)
    x = bandpass(rng.standard_normal(n), 250, 2400) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.17 * np.arange(n) / SR))
    return x * env_ar(n, 1.0, 0.8) * 0.035


def drip(pitch=1.0):
    n = int(0.5 * SR)
    t = np.arange(n) / SR
    f = (1400 + 1800 * np.exp(-t / 0.012)) * pitch
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, 0.035) * 0.25
    return with_reverb(x, 0.65)


def creak(length=1.3):
    """Métal qui grince : bruit filtré par une résonance qui glisse lentement."""
    n = int(length * SR)
    t = np.arange(n) / SR
    pulses = np.zeros(n)
    rate = 38 + 20 * np.sin(2 * np.pi * 0.6 * t)
    ph = np.cumsum(rate) / SR
    pulses[np.nonzero(np.diff(np.floor(ph), prepend=0))[0]] = 1
    x = np.zeros(n)
    for f, g in ((420, 1.0), (1130, 0.5), (2380, 0.25)):
        b, a = signal.iirpeak(f, 18, fs=SR)
        x += signal.lfilter(b, a, pulses) * g
    return with_reverb(x * env_ar(n, 0.25, 0.4) * 0.12, 0.6)


def glass_line(length=0.9):
    """Le trait de lumière : glissando cristallin."""
    n = int(length * SR)
    t = np.arange(n) / SR
    f = 1800 + 2200 * (t / t[-1]) ** 0.6
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.5 + np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) * 0.2
    return with_reverb(x * env_ar(n, 0.05, 0.35) * 0.06, 0.6)


def whoom(length=1.6, f0=120, f1=40):
    """Ouverture du cadre : souffle grave qui s'ouvre."""
    n = int(length * SR)
    t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t / 0.25)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, 0.5)
    nz = lowpass(rng.standard_normal(n), 900) * np.minimum(1, t / 0.08) * env_exp(n, 0.35) * 0.6
    return with_reverb((sub + nz) * 0.5, 0.35)


def blip(freq, length=0.05, gain=0.12):
    n = int(length * SR)
    return np.sin(2 * np.pi * freq * np.arange(n) / SR) * env_exp(n, length / 5) * gain


def buzz(length):
    n = int(length * SR)
    t = np.arange(n) / SR
    x = signal.square(2 * np.pi * 100 * t) * 0.3 + bandpass(rng.standard_normal(n), 2000, 6500) * 0.6
    return highpass(x, 300) * 0.18


def click(gain=1.0):
    n = int(0.07 * SR)
    a = highpass(rng.standard_normal(n), 2500) * env_exp(n, 0.002)
    b = np.zeros(n)
    k = int(0.018 * SR)
    b[k:] = highpass(rng.standard_normal(n - k), 3200) * env_exp(n - k, 0.0016) * 0.6
    return (a + b) * gain * 0.8


def ignite():
    n = int(1.6 * SR)
    t = np.arange(n) / SR
    tone = sum(np.sin(2 * np.pi * f * t) * g for f, g in ((1568, 0.5), (2349, 0.35), (3136, 0.25))) * env_exp(n, 0.4) * 0.06
    swell = bandpass(rng.standard_normal(n), 600, 6000) * np.minimum(1, t / 0.03) * env_exp(n, 0.25) * 0.2
    sub = np.sin(2 * np.pi * np.cumsum(55 * np.exp(-t / 0.4) + 30) / SR) * env_exp(n, 0.35) * 0.5
    return with_reverb(tone + swell + sub, 0.45)


# ───────────── Musique ─────────────

def braam(root, length=3.2, bright=1.0):
    """Cuivres de bande-annonce : dents de scie désaccordées, filtre qui s'ouvre puis se ferme."""
    n = int(length * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for f, g in ((root, 1.0), (root * 2, 0.7), (root * 3, 0.35), (root * 4, 0.2), (root / 2, 0.6)):
        for det in (-0.007, -0.002, 0.003, 0.008):
            x += saw(f, n, det) * g
    x /= 10
    out = np.zeros(n)
    steps = 40
    for k in range(steps):
        a, b = k * n // steps, (k + 1) * n // steps
        tt = k / steps * length
        fc = 180 + 2200 * bright * np.exp(-tt / 0.55) * min(1, tt / 0.04 + 0.2)
        out[a:b] = lowpass(x[a:b], fc, 2)
    out = np.tanh(out * 2.2) * (1 + 0.15 * np.sin(2 * np.pi * 28 * t))
    return with_reverb(out * env_ar(n, 0.03, 0.9) * 0.55, 0.35)


def taiko(pitch=1.0, gain=1.0):
    n = int(1.5 * SR)
    t = np.arange(n) / SR
    f = (46 + 80 * np.exp(-t / 0.05)) * pitch
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, 0.35)
    skin = bandpass(rng.standard_normal(n), 120, 1000) * env_exp(n, 0.035) * 0.8
    return with_reverb(np.tanh((body + skin) * 1.7) * gain, 0.3)


def sub_drop(length=2.2, f0=80):
    n = int(length * SR)
    t = np.arange(n) / SR
    f = f0 * np.exp(-t / 0.5) + 26
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, 0.8) * 0.9


def crash(length=3.0, gain=0.35):
    n = int(length * SR)
    return with_reverb(highpass(rng.standard_normal(n), 4200) * env_exp(n, 0.8) * gain, 0.4)


def bass(freq, length):
    n = int(length * SR)
    x = saw(freq, n) + 0.8 * np.sin(2 * np.pi * freq / 2 * np.arange(n) / SR)
    x = lowpass(x, 480)
    return x * np.minimum(1, np.arange(n) / (0.003 * SR)) * env_exp(n, 0.1) * 0.42


def tick(gain=0.12):
    n = int(0.04 * SR)
    return highpass(rng.standard_normal(n), 6500, 4) * env_exp(n, 0.008) * gain


def pad(freqs, length, cutoff=1100, trem=0.0):
    n = int(length * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for f in freqs:
        for det in (-0.005, 0, 0.006):
            x += saw(f, n, det)
    x = lowpass(x / (len(freqs) * 3), cutoff)
    if trem:
        x *= 0.65 + 0.35 * np.sin(2 * np.pi * trem * t)
    return with_reverb(x * env_ar(n, 0.6, 0.8) * 0.5, 0.45)


def whoosh(length=0.55, up=True, gain=1.0):
    r = riser(length, 300 if up else 6000, 7000 if up else 300)
    n = len(r)
    shape = np.sin(np.pi * np.arange(n) / n) ** 1.5
    return r / (np.abs(r).max() + 1e-9) * shape * 0.5 * gain


def reverse_swell(length=1.0):
    n = int(length * SR)
    return highpass(rng.standard_normal(n), 2500) * (np.arange(n) / n) ** 3 * 0.45


def tinnitus(length=1.4):
    n = int(length * SR)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * 3520 * t) * env_ar(n, 0.01, 1.2) * 0.05


def shutter_big():
    n = int(0.3 * SR)
    a = bandpass(rng.standard_normal(n), 800, 8000) * env_exp(n, 0.012)
    b = np.zeros(n)
    k = int(0.07 * SR)
    b[k:] = bandpass(rng.standard_normal(n - k), 500, 6000) * env_exp(n - k, 0.02) * 0.9
    thump = np.sin(2 * np.pi * 90 * np.arange(n) / SR) * env_exp(n, 0.03) * 0.6
    return with_reverb((a + b + thump) * 0.8, 0.3)


def servo(length):
    """Moteur du diaphragme : bourdonnement qui monte + engrenages."""
    n = int(length * SR)
    t = np.arange(n) / SR
    f = 160 + 140 * np.sin(np.pi * t / length)
    x = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * 0.4
    x = bandpass(x, 300, 3000)
    gears = np.zeros(n)
    for k in range(int(length * 34)):
        p = int(k / 34 * SR)
        m = min(n - p, int(0.01 * SR))
        gears[p:p + m] += highpass(rng.standard_normal(m), 3000) * env_exp(m, 0.002)
    slide = bandpass(rng.standard_normal(n), 1500, 5000) * 0.25
    return with_reverb((x + gears * 0.5 + slide) * env_ar(n, 0.05, 0.15) * 0.22, 0.25)


def metal_click(pitch=1.0):
    n = int(0.6 * SR)
    t = np.arange(n) / SR
    snap = highpass(rng.standard_normal(n), 3000) * env_exp(n, 0.004)
    ping = sum(np.sin(2 * np.pi * f * pitch * t) * g for f, g in ((2100, 0.5), (3470, 0.3), (5230, 0.2))) * env_exp(n, 0.09)
    thud = np.sin(2 * np.pi * 120 * t) * env_exp(n, 0.04) * 0.6
    return with_reverb((snap + ping * 0.35 + thud) * 0.6, 0.3)


def bell(root=587.33, length=3.0):
    """Anneau métallique (partiels inharmoniques) pour l'impact du logo."""
    n = int(length * SR)
    t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * root * r * t) * g * env_exp(n, d) for r, g, d in ((1, 1, 1.2), (2.76, 0.5, 0.6), (5.4, 0.25, 0.35), (8.93, 0.12, 0.2)))
    return with_reverb(x * 0.08, 0.5)


def power_up():
    n = int(0.8 * SR)
    t = np.arange(n) / SR
    f = 80 + 320 * (t / t[-1]) ** 2
    x = lowpass(signal.sawtooth(2 * np.pi * np.cumsum(f) / SR), 2000) * np.minimum(1, t / 0.05) * np.minimum(1, (t[-1] - t) / 0.1 + 0.001)
    zap = bandpass(rng.standard_normal(n), 2000, 8000) * env_exp(n, 0.05) * 0.4
    return with_reverb((x * 0.2 + zap * 0.3), 0.35)


def sheen():
    n = int(1.3 * SR)
    t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * g for f, g in ((2637, 0.5), (3520, 0.35), (4699, 0.25), (6272, 0.15)))
    sweep = bandpass(rng.standard_normal(n), 3000, 12000) * env_exp(n, 0.1)
    return with_reverb((x * env_exp(n, 0.35) * 0.1 + sweep * 0.2) * np.minimum(1, t / 0.02), 0.55)


def thud(gain=1.0):
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * np.cumsum(70 + 120 * np.exp(-t / 0.02)) / SR) * env_exp(n, 0.07)
    return np.tanh(x * 1.5) * gain * 0.5


# ───────────── Montage ─────────────

def main() -> None:
    buf = np.zeros((int((s(DURATION) + 0.3) * SR), 2))

    # 1. Hangar dans le noir
    add(buf, rumble(s(T["white"]) + 0.5), 0, 1.7)
    add(buf, air(s(T["white"])), 0, 1.0)
    for at, p, pan in ((0.35, 1.0, -0.4), (1.25, 0.85, 0.5), (2.05, 1.1, -0.2), (5.6, 0.9, 0.6)):
        add(buf, drip(p), at, 1.1, pan)
    add(buf, creak(1.4), 0.7, 1.0, 0.6)
    add(buf, glass_line(0.9), s(T["line"]), 1.0)
    add(buf, whoom(), s(T["open"]), 1.0)

    # Coordonnées qui se décodent
    for i in range(16):
        add(buf, blip(1800 + 900 * rng.random(), 0.035, 0.05), s(T["decode"] + i), 1.0, -0.5)
    for i in range(13):
        add(buf, blip(2600 + 900 * rng.random(), 0.03, 0.035), s(T["decode"] + 8 + i * 1.2), 1.0, -0.5)

    # Lampe frontale
    for i, v in enumerate(FLICK):
        if v > 0:
            add(buf, buzz(1 / FPS), s(T["flicker"] + i), v, 0.2)
            if i == 0 or FLICK[i - 1] == 0:
                add(buf, click(0.45), s(T["flicker"] + i), 1.0, 0.2)
    add(buf, reverse_swell(0.6), s(T["ignite"]) - 0.6, 0.6)
    add(buf, click(1.0), s(T["ignite"]), 1.0, 0.2)
    add(buf, ignite(), s(T["ignite"]), 1.0, 0.1)
    add(buf, riser(s(T["words"][0] - T["ignite"]), 250, 6000), s(T["ignite"]), 0.6)
    for k in range(8):  # tic-tac qui monte
        add(buf, tick(0.06 + 0.02 * k), s(T["ignite"] + k * BEAT / 4 + BEAT / 2), 1.0)

    # 2. Les trois mots
    roots = [D2, BB1, C2]
    for j, at in enumerate(T["words"]):
        add(buf, braam(roots[j], 3.0, 1.0 - 0.1 * j), s(at), 1.1)
        add(buf, taiko(1.0 - 0.05 * j, 1.0), s(at), 0.9)
        add(buf, impact(0.7), s(at), 0.7)
        add(buf, sub_drop(1.4, 70), s(at), 0.5)
    add(buf, whoosh(0.5, up=False, gain=1.3), s(T["words"][0]), 1.0)  # caméra qui recule
    for j in range(7):  # lettres qui montent
        add(buf, whoosh(0.18, True, 0.35), s(T["words"][0] + 1 + j * 1.6), 1.0, -0.6 + 0.2 * j)
    add(buf, whoosh(0.45, True, 0.9), s(T["words"][1] - 10), 1.0)  # EXPLORE s'en va
    add(buf, glass_line(0.6), s(T["words"][1] + 2), 0.9)  # contour qui se dessine
    add(buf, sheen(), s(T["words"][1] + 10), 0.8)  # remplissage
    add(buf, whoosh(0.35, True, 0.9), s(T["words"][2] - 8), 1.0)  # DÉCOUVRE s'en va
    for j in range(7):  # lettres qui claquent
        add(buf, thud(0.6), s(T["words"][2] + j * 1.1 + 6), 1.0, -0.5 + 0.16 * j)

    # Rythme 90 → 206 : basse en croches, tics en doubles, kick/clap
    groove_start, groove_end = T["words"][0], T["push"]
    b = groove_start
    n = 0
    while b < groove_end:
        root = D2 if b < T["words"][1] else (BB1 if b < T["words"][2] else C2)
        for h in (0, 0.5):
            add(buf, bass(root, 0.25), s(b + h * BEAT), 0.85 if h == 0 else 0.55)
        for q in range(4):
            add(buf, tick(0.05 if q % 2 else 0.08), s(b + q * BEAT / 4), 1.0, 0.3 if q % 2 else -0.3)
        add(buf, kick(0.8), s(b), 0.7)
        if b >= T["words"][1] and n % 2 == 1:
            add(buf, snare(), s(b), 0.4)
        b += BEAT
        n += 1
    add(buf, pad([146.83, 174.61, 220.0], s(T["words"][1] - T["words"][0]) + 0.6, 900), s(T["words"][0]), 0.8)
    add(buf, pad([116.54, 146.83, 174.61], s(T["words"][2] - T["words"][1]) + 0.6, 1000), s(T["words"][1]), 0.8)

    # 3. Plongée dans la lumière
    push = s(T["white"] - T["push"])
    add(buf, riser(push, 150, 11000), s(T["push"]), 1.6)
    add(buf, reverse_swell(push), s(T["push"]), 1.2)
    add(buf, pad([130.81, 196.0, 261.63], push, 1600, trem=12), s(T["push"]), 0.9)
    k, f = 0, T["push"]
    while f < T["white"] - 2:  # roulement qui accélère
        add(buf, snare(), s(f), 0.18 + 0.025 * k)
        add(buf, taiko(1.3, 0.25), s(f), 0.3)
        k += 1
        f += max(1.5, 4.5 - 0.25 * k)

    # 4. Éblouissement → diaphragme
    w = s(T["white"])
    add(buf, tinnitus(1.4), w, 1.0)
    add(buf, shutter_big(), w + 0.05, 1.0)
    add(buf, sub_drop(1.6, 60), w, 0.6)
    add(buf, servo(s(T["iris"][1] - T["iris"][0])), s(T["iris"][0]), 1.0)
    add(buf, whoosh(0.7, True, 0.8), s(T["iris"][1]) - 0.2, 1.0)
    add(buf, pad([146.83, 220.0, 293.66], s(T["resolve"] - T["iris"][0]), 1400, trem=8), s(T["iris"][0]), 0.7)
    for j, at in enumerate(T["locks"]):
        add(buf, metal_click(1.0 + 0.08 * j), s(at), 1.0, (-0.4, 0.4, -0.2, 0.2)[j])
    add(buf, reverse_swell(0.5), s(T["resolve"]) - 0.5, 1.0)

    # 5. IMPACT : le logo
    r = s(T["resolve"])
    add(buf, impact(1.0), r, 1.5)
    add(buf, impact(0.8), r + 0.02, 0.8)
    add(buf, sub_drop(2.6, 90), r, 1.0)
    add(buf, crash(3.2, 0.4), r, 1.0)
    add(buf, braam(D2, 3.6, 1.2), r, 1.3)
    add(buf, braam(A2, 3.0, 0.9), r, 0.5)
    add(buf, bell(587.33, 3.0), r, 1.0)
    add(buf, shimmer(1.6), r + 0.15, 0.9)
    add(buf, power_up(), s(T["eyes"]) - 0.3, 1.0)
    add(buf, sheen(), s(T["sheen"] + 10), 1.0)

    # Rythme de bande-annonce jusqu'au dernier impact
    b, n = T["resolve"] + BEAT, 0
    while b < T["final"]:
        add(buf, kick(1.0), s(b), 0.9)
        if n % 2 == 1:
            add(buf, snare(), s(b), 0.6)
            add(buf, taiko(1.2, 0.4), s(b), 0.5)
        for h in (0, 0.5):
            add(buf, bass(D2 if n < 2 else BB1, 0.22), s(b + h * BEAT), 0.7)
        for q in range(4):
            add(buf, tick(0.05), s(b + q * BEAT / 4), 1.0, 0.25 if q % 2 else -0.25)
        b += BEAT
        n += 1
    add(buf, pad([146.83, 174.61, 220.0, 293.66], s(T["final"] - T["resolve"]) + 0.8, 1300), r, 0.8)
    for i in range(21):  # slogan qui se décode
        add(buf, blip(2200 + 1500 * rng.random(), 0.03, 0.04), s(T["tagline"] + i), 1.0, rng.uniform(-0.5, 0.5))

    # Dernier impact + traîne
    fz = s(T["final"])
    add(buf, impact(1.0), fz, 1.3)
    add(buf, braam(D2, 4.0, 1.0), fz, 1.2)
    add(buf, sub_drop(2.4, 70), fz, 0.9)
    add(buf, crash(3.4, 0.35), fz, 0.9)
    add(buf, pad([146.83, 220.0, 293.66, 440.0], 2.4, 1200), fz, 0.7)
    add(buf, shimmer(1.8), s(T["glint"]), 1.3)
    add(buf, bell(1174.66, 2.0), s(T["glint"]), 0.6)

    # Fondu final (en même temps que l'image)
    t = np.arange(len(buf)) / SR
    buf *= np.clip((s(DURATION) - t) / s(DURATION - T["fade"]), 0, 1)[:, None]
    write(AUDIO / "urbexeur16-premium.wav", buf, -1.0)
    print("urbexeur16-premium.wav", f"{len(buf) / SR:.2f} s")


if __name__ == "__main__":
    main()
