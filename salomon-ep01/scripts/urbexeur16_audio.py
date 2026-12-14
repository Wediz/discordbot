"""Bande-son de l'intro URBEXEUR DU 16 — 100 % synthèse (aucun son externe, aucun droit).

    python3 scripts/urbexeur16_audio.py  →  public/audio/urbexeur16.wav

Nappe sombre, grésillement et « clic » de la lampe frontale, déclencheur d'appareil
photo + coup de tambour sur chaque mot, montée vers l'éblouissement, gros impact
au logo, puis rythme (120 BPM) jusqu'au dernier coup et la traîne de réverbération.
Les instants reprennent src/urbexeur16/content.ts.
"""
import numpy as np
from scipy import signal

from build_audio import AUDIO, SR, add, bandpass, env_exp, highpass, impact, kick, lowpass, riser, rng, saw, shimmer, snare, with_reverb, write

FPS = 30
BEAT = 15  # 120 BPM
DURATION = 330
T = dict(lamp_flicker=8, lamp_on=22, words=[45, 90, 135], flare=156, flash=180, eyes=196, sheen=212, tagline=[225, 240, 255], final=270, fade=312)
# Mêmes images « allumées » que FLICKER dans IntroUrbexeur16.tsx.
FLICKER = [0.7, 0.9, 0, 0, 0.6, 0, 0, 0.8, 1, 0.5, 0, 0.9, 0, 0]


def s(f: float) -> float:
    return f / FPS


# ───────────── Instruments ─────────────

def drone(length: float, root=36.71) -> np.ndarray:
    """Nappe grave (ré) qui respire lentement, filtre qui s'ouvre."""
    n = int(length * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for f, g in ((root, 1.0), (root * 2, 0.6), (root * 3, 0.25), (root * 2 * 1.189, 0.18)):  # + tierce mineure
        for det in (-0.003, 0.004):
            x += saw(f, n, det) * g
    x = lowpass(x, 420) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.35 * t))
    env = np.minimum(1, t / 1.2) * np.minimum(1, (length - t) / 0.4)
    return with_reverb(x * env * 0.12, 0.35)


def air(length: float) -> np.ndarray:
    """Souffle d'un grand bâtiment vide."""
    n = int(length * SR)
    x = bandpass(rng.standard_normal(n), 180, 1600) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.21 * np.arange(n) / SR))
    return x * 0.05


def click(gain=1.0) -> np.ndarray:
    """Interrupteur de la lampe : deux petits clics secs."""
    n = int(0.08 * SR)
    a = highpass(rng.standard_normal(n), 2200) * env_exp(n, 0.0025)
    b = np.zeros(n)
    k = int(0.022 * SR)
    b[k:] = highpass(rng.standard_normal(n - k), 3000) * env_exp(n - k, 0.0018) * 0.6
    return (a + b) * gain


def buzz(length: float) -> np.ndarray:
    """Grésillement électrique (LED qui hésite)."""
    n = int(length * SR)
    t = np.arange(n) / SR
    x = signal.square(2 * np.pi * 100 * t) * 0.3 + bandpass(rng.standard_normal(n), 2000, 6000) * 0.5
    return highpass(x, 400) * 0.25


def lamp_on() -> np.ndarray:
    """La lampe s'allume : petit « vouf » lumineux + aigu."""
    n = int(1.2 * SR)
    t = np.arange(n) / SR
    tone = sum(np.sin(2 * np.pi * f * t) for f in (1568, 2093, 3136)) * env_exp(n, 0.25) * 0.05
    swell = bandpass(rng.standard_normal(n), 800, 5000) * np.minimum(1, t / 0.05) * env_exp(n, 0.18) * 0.18
    return with_reverb(tone + swell, 0.45)


def shutter() -> np.ndarray:
    """Déclencheur d'appareil photo : clac du miroir + rideau."""
    n = int(0.16 * SR)
    one = highpass(rng.standard_normal(n), 1500) * env_exp(n, 0.006)
    two = np.zeros(n)
    k = int(0.055 * SR)
    two[k:] = bandpass(rng.standard_normal(n - k), 1200, 7000) * env_exp(n - k, 0.01) * 0.8
    body = np.sin(2 * np.pi * 180 * np.arange(n) / SR) * env_exp(n, 0.012) * 0.3
    return (one + two + body) * 0.7


def tom(pitch=1.0) -> np.ndarray:
    n = int(1.3 * SR)
    t = np.arange(n) / SR
    f = (55 + 90 * np.exp(-t / 0.04)) * pitch
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, 0.3)
    skin = bandpass(rng.standard_normal(n), 150, 1200) * env_exp(n, 0.03) * 0.7
    return with_reverb(np.tanh((body + skin) * 1.7), 0.3)


def whoosh_up(length=0.5) -> np.ndarray:
    r = riser(length, 400, 8000)
    return r * np.minimum(1, (len(r) - np.arange(len(r))) / (0.03 * SR)) * 1.3


def reverse_swell(length=1.2) -> np.ndarray:
    """Cymbale inversée : monte et s'arrête net."""
    n = int(length * SR)
    x = highpass(rng.standard_normal(n), 3000) * (np.arange(n) / n) ** 3
    return x * 0.5


def crash(length=2.6) -> np.ndarray:
    n = int(length * SR)
    x = highpass(rng.standard_normal(n), 4500) * env_exp(n, 0.7) * 0.35
    return with_reverb(x, 0.4)


def bass_pulse(freq, length) -> np.ndarray:
    n = int(length * SR)
    x = saw(freq, n) + 0.7 * np.sin(2 * np.pi * freq / 2 * np.arange(n) / SR)
    x = lowpass(x, 520)
    a = np.minimum(1, np.arange(n) / (0.003 * SR)) * env_exp(n, 0.11)
    return x * a * 0.45


def stab(freqs, length=1.6, cutoff=2400) -> np.ndarray:
    """Accord « cuivré » large pour l'apparition du logo."""
    n = int(length * SR)
    x = np.zeros(n)
    for f in freqs:
        for det in (-0.006, 0, 0.006):
            x += saw(f, n, det)
    x = lowpass(x, cutoff) / (len(freqs) * 3)
    env = np.minimum(1, np.arange(n) / (0.01 * SR)) * env_exp(n, 0.55)
    return with_reverb(x * env * 0.8, 0.45)


def power_up() -> np.ndarray:
    """Les verres du masque s'allument : bourdonnement qui monte."""
    n = int(0.7 * SR)
    t = np.arange(n) / SR
    f = 90 + 260 * (t / t[-1]) ** 2
    x = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) * 0.5
    x = lowpass(x, 1800) * np.minimum(1, t / 0.08) * np.minimum(1, (t[-1] - t) / 0.12 + 0.001)
    return with_reverb(x * 0.22, 0.35)


def sheen() -> np.ndarray:
    """« Shing » métallique : reflet sur le logo."""
    n = int(1.1 * SR)
    t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * g for f, g in ((2637, 0.5), (3520, 0.35), (4699, 0.25), (6272, 0.15)))
    sweep = bandpass(rng.standard_normal(n), 3000, 11000) * env_exp(n, 0.08) * 0.6
    return with_reverb((x * env_exp(n, 0.3) * 0.12 + sweep * 0.25) * np.minimum(1, t / 0.01), 0.5)


def sub_drop(length=1.8) -> np.ndarray:
    n = int(length * SR)
    t = np.arange(n) / SR
    f = 70 * np.exp(-t / 0.5) + 28
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, 0.7) * 0.9


# ───────────── Montage ─────────────

def main() -> None:
    length = s(DURATION) + 0.2
    buf = np.zeros((int(length * SR), 2))

    # Ambiance (jusqu'au logo)
    add(buf, drone(s(T["flash"]) + 0.3), 0, 1.0)
    add(buf, air(s(T["flash"])), 0, 1.0)

    # Lampe frontale : grésille puis s'allume
    for i, v in enumerate(FLICKER):
        if v > 0 and (i == 0 or FLICKER[i - 1] == 0):
            add(buf, click(0.5), s(T["lamp_flicker"] + i), 1.0, 0.25)
        if v > 0:
            add(buf, buzz(1 / FPS), s(T["lamp_flicker"] + i), v, 0.25)
    add(buf, click(1.0), s(T["lamp_on"]), 1.0, 0.25)
    add(buf, lamp_on(), s(T["lamp_on"]), 1.0, 0.2)
    add(buf, whoosh_up(0.55), s(T["words"][0]) - 0.55, 0.9)

    # Les trois mots : déclencheur + tambour + basse
    roots = [73.42, 65.41, 58.27]  # ré, do, si bémol
    for j, at in enumerate(T["words"]):
        add(buf, shutter(), s(at), 1.0, 0.35)
        add(buf, tom(1.0 - 0.06 * j), s(at), 1.0)
        add(buf, impact(0.55), s(at), 0.6)
        for b in range(3):  # croches de basse jusqu'au mot suivant
            for half in (0, 1):
                f = at + b * BEAT + half * BEAT / 2
                add(buf, bass_pulse(roots[j], 0.22), s(f), 0.9 if half == 0 else 0.6)
            add(buf, kick(0.7), s(at + b * BEAT), 0.6)
        if j < 2:
            add(buf, whoosh_up(0.35), s(T["words"][j + 1]) - 0.35, 0.7)

    # Montée vers l'éblouissement
    rise = s(T["flash"] - T["flare"] + 10)
    add(buf, riser(rise, 200, 9000), s(T["flash"]) - rise, 1.3)
    add(buf, reverse_swell(1.0), s(T["flash"]) - 1.0, 1.1)
    for k in range(8):  # roulement qui accélère
        f = T["flare"] + k * 3
        add(buf, snare(), s(f), 0.25 + 0.06 * k)

    # LOGO : impact
    at = s(T["flash"])
    add(buf, impact(1.0), at, 1.4)
    add(buf, sub_drop(), at, 1.0)
    add(buf, crash(), at, 1.0)
    add(buf, stab([146.83, 220.0, 293.66, 349.23]), at, 1.0)  # ré mineur
    add(buf, power_up(), s(T["eyes"]) - 0.25, 1.0)
    add(buf, sheen(), s(T["sheen"] + 8), 1.0)

    # Rythme jusqu'au dernier coup
    groove_end = T["final"]
    beat = T["flash"] + BEAT
    n = 0
    while beat < groove_end:
        add(buf, kick(0.9), s(beat), 0.9)
        if n % 2 == 1:
            add(buf, snare(), s(beat), 0.55)
        for half in (0, 1):
            add(buf, bass_pulse(73.42 if n < 4 else 58.27, 0.2), s(beat + half * BEAT / 2), 0.7)
        beat += BEAT
        n += 1
    for j, at_t in enumerate(T["tagline"]):
        add(buf, tom(1.15 + 0.08 * j), s(at_t), 0.7)
        add(buf, shutter(), s(at_t), 0.5, -0.3 + 0.3 * j)

    # Dernier coup + traîne
    add(buf, impact(1.0), s(T["final"]), 1.3)
    add(buf, crash(3.0), s(T["final"]), 0.9)
    add(buf, stab([146.83, 220.0, 293.66, 440.0], 2.4, 1800), s(T["final"]), 1.1)
    add(buf, shimmer(1.6), s(T["final"]) + 0.1, 1.2)

    # Fondu final (en même temps que l'image)
    t = np.arange(len(buf)) / SR
    fade = np.clip((s(DURATION) - t) / (s(DURATION - T["fade"])), 0, 1)
    buf *= fade[:, None]

    write(AUDIO / "urbexeur16.wav", buf, -1.0)
    print("urbexeur16.wav", f"{len(buf) / SR:.2f} s")


if __name__ == "__main__":
    main()
