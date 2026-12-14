import {Audio} from '@remotion/media';
import React from 'react';
import {AbsoluteFill, Img, random, staticFile, useCurrentFrame} from 'remotion';
import {EASE, pulse, tween} from '../anim';
import {Glitch} from '../components/Glitch';
import {Grain} from '../components/Grain';
import {FONTS} from '../theme';
import {BEAT, COLORS, DURATION, HUD_PLACE, IMAGES, LOGO, PHOTO, T, TAGLINE, WORDS} from './content';

/* ───────────── Cadrage de la photo ─────────────
 * La photo vit dans un « viseur » (rectangle) : plein écran à l'ouverture,
 * puis il se range à droite pendant les trois mots.
 */

type Rect = {x: number; y: number; w: number; h: number};
const FULL: Rect = {x: 0, y: 0, w: 1920, h: 1080};
const PANEL_W = 540;
const PANEL: Rect = {x: 1250, y: 60, w: PANEL_W, h: Math.round((PANEL_W * PHOTO.h) / PHOTO.w)};
const MORPH: [number, number] = [T.words[0] - 12, T.words[0] + 2];
const OPEN_ANCHOR = {x: PHOTO.w / 2, y: 480};
const COVER = FULL.w / PHOTO.w;

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

const wordIndex = (frame: number) => {
	let i = -1;
	WORDS.forEach((_, k) => {
		if (frame >= T.words[k]) i = k;
	});
	return i;
};

/** Où est la photo à cette image : rectangle du viseur, échelle (px écran par px photo), point centré. */
const view = (frame: number) => {
	let rect = FULL;
	let k: number;
	let ax: number;
	let ay: number;
	const openK = COVER * tween(frame, [0, MORPH[0]], [1.0, 1.07], EASE.soft);
	const p = tween(frame, MORPH, [0, 1], EASE.inOut);
	const i = Math.max(0, wordIndex(frame));
	const w = WORDS[i];
	const at = T.words[i];
	const next = i < WORDS.length - 1 ? T.words[i + 1] : T.flash;
	const drift = tween(frame, [at, next], [0, 1], EASE.soft);
	const snap = i > 0 ? 1 + 0.2 * (1 - tween(frame - at, [0, 8], [0, 1], EASE.out)) : 1;
	const wordK = (PANEL.w / PHOTO.w) * lerp(w.zoom[0], w.zoom[1], drift) * snap;
	let wx = w.focus.x;
	let wy = w.focus.y;
	if (i === WORDS.length - 1) {
		// PARTAGE : la caméra glisse vers la lampe frontale qui s'emballe.
		const toLamp = tween(frame, [T.flareStart - 6, T.flash], [0, 0.85], EASE.in);
		wx = lerp(wx, PHOTO.lamp.x, toLamp);
		wy = lerp(wy, PHOTO.lamp.y, toLamp);
	}
	if (p <= 0) {
		k = openK;
		ax = OPEN_ANCHOR.x;
		ay = OPEN_ANCHOR.y;
	} else if (p < 1) {
		rect = {x: lerp(FULL.x, PANEL.x, p), y: lerp(FULL.y, PANEL.y, p), w: lerp(FULL.w, PANEL.w, p), h: lerp(FULL.h, PANEL.h, p)};
		k = Math.exp(lerp(Math.log(COVER * 1.07), Math.log(wordK), p));
		ax = lerp(OPEN_ANCHOR.x, wx, p);
		ay = lerp(OPEN_ANCHOR.y, wy, p);
	} else {
		rect = PANEL;
		k = wordK;
		ax = wx;
		ay = wy;
	}
	// Toujours couvrir le viseur (pas de bord vide).
	k = Math.max(k, rect.w / PHOTO.w, rect.h / PHOTO.h);
	ax = Math.min(Math.max(ax, rect.w / 2 / k), PHOTO.w - rect.w / 2 / k);
	ay = Math.min(Math.max(ay, rect.h / 2 / k), PHOTO.h - rect.h / 2 / k);
	const lamp = {x: rect.x + rect.w / 2 + (PHOTO.lamp.x - ax) * k, y: rect.y + rect.h / 2 + (PHOTO.lamp.y - ay) * k};
	return {rect, k, ax, ay, lamp, morph: p};
};

/* ───────────── Lampe frontale ───────────── */

/** La lampe grésille puis s'allume : 0 → 1. */
const FLICKER = [0.7, 0.9, 0, 0, 0.6, 0, 0, 0.8, 1, 0.5, 0, 0.9, 0, 0];
const lampLevel = (frame: number) => {
	if (frame < T.lampFlicker) return 0;
	if (frame < T.lampOn) return FLICKER[(frame - T.lampFlicker) % FLICKER.length];
	return 1;
};

/* ───────────── Secousses ───────────── */

const IMPACTS: [number, number][] = [
	[T.words[0], 7],
	[T.words[1], 6],
	[T.words[2], 6],
	[T.flash, 26],
	...T.tagline.map((at) => [at, 3] as [number, number]),
	[T.final, 14],
];

const shakeAt = (frame: number) => {
	let x = 0;
	let y = 0;
	let r = 0;
	for (const [at, force] of IMPACTS) {
		const t = frame - at;
		if (t < 0 || t > 22) continue;
		const decay = Math.exp(-t / 4.5) * force;
		x += (random(`ux${at}-${frame}`) - 0.5) * 2 * decay;
		y += (random(`uy${at}-${frame}`) - 0.5) * 2 * decay;
		r += (random(`ur${at}-${frame}`) - 0.5) * 0.05 * decay;
	}
	return {x, y, r};
};

/* ───────────── Ambiance : fumée, braises, étincelles ───────────── */

const Smoke: React.FC<{frame: number; opacity: number}> = ({frame, opacity}) => (
	<AbsoluteFill style={{opacity}}>
		{[0, 1].map((i) => (
			<Img
				key={i}
				src={staticFile(IMAGES.smoke)}
				style={{
					position: 'absolute',
					width: 2400,
					height: 1350,
					left: -240 + (i ? -1 : 1) * frame * 0.9,
					top: -135 - frame * (i ? 0.3 : 0.15),
					scale: `${i ? 1.35 : 1.12}`,
					mixBlendMode: 'screen',
					opacity: i ? 0.2 : 0.28,
					filter: 'sepia(1) saturate(2.4) hue-rotate(-12deg) brightness(0.85)',
				}}
			/>
		))}
	</AbsoluteFill>
);

const Embers: React.FC<{frame: number; count: number; opacity: number; seed: string}> = ({frame, count, opacity, seed}) => (
	<AbsoluteFill style={{opacity, pointerEvents: 'none'}}>
		{Array.from({length: count}, (_, i) => {
			const vy = 1.4 + random(`${seed}v${i}`) * 3.2;
			const travel = 1260;
			const y = 1110 - ((frame * vy + random(`${seed}o${i}`) * travel) % travel);
			const x = random(`${seed}x${i}`) * 1920 + Math.sin(frame / (14 + random(`${seed}w${i}`) * 16) + i) * 26;
			const size = 2 + random(`${seed}s${i}`) * 4.5;
			const flick = 0.45 + 0.55 * Math.abs(Math.sin(frame / (3 + random(`${seed}f${i}`) * 5) + i * 1.7));
			return (
				<div
					key={i}
					style={{
						position: 'absolute',
						left: x,
						top: y,
						width: size,
						height: size,
						borderRadius: '50%',
						background: i % 4 === 0 ? COLORS.gold : COLORS.ember,
						boxShadow: `0 0 ${size * 3}px ${size}px rgba(255,120,30,0.55)`,
						opacity: flick * Math.min(1, (1110 - y) / 160) * Math.min(1, y / 260),
						mixBlendMode: 'screen',
					}}
				/>
			);
		})}
	</AbsoluteFill>
);

const Sparks: React.FC<{frame: number; at: number; x: number; y: number; count: number; speed: number; life: number; seed: string}> = ({
	frame,
	at,
	x,
	y,
	count,
	speed,
	life,
	seed,
}) => {
	const t = frame - at;
	if (t < 0 || t > life) return null;
	const g = 0.5;
	return (
		<>
			{Array.from({length: count}, (_, i) => {
				const a = random(`${seed}a${i}`) * Math.PI * 2;
				const v = speed * (0.3 + random(`${seed}v${i}`) * 0.95);
				const vx = Math.cos(a) * v * 0.96 ** t;
				const vy = Math.sin(a) * v * 0.96 ** t + g * t;
				const dist = (v * (1 - 0.96 ** t)) / 0.04;
				const px = x + Math.cos(a) * dist;
				const py = y + Math.sin(a) * dist + 0.5 * g * t * t;
				const len = Math.min(70, Math.hypot(vx, vy) * 2.4);
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: px,
							top: py,
							width: len,
							height: 3,
							borderRadius: 2,
							transformOrigin: '0 50%',
							rotate: `${Math.atan2(vy, vx) + Math.PI}rad`,
							background: `linear-gradient(90deg, #FFF6DC, ${COLORS.orange} 45%, transparent)`,
							opacity: 1 - t / life,
							mixBlendMode: 'screen',
						}}
					/>
				);
			})}
		</>
	);
};

/* ───────────── Partie 1 : la photo dans le viseur ───────────── */

const STEEL = 'linear-gradient(180deg, #FFFFFF 0%, #EEE8DF 36%, #9A948C 52%, #4C4744 54%, #D3CBC0 76%, #FFF4E2 100%)';

const PhotoView: React.FC<{frame: number}> = ({frame}) => {
	if (frame >= T.flash + 2) return null;
	const v = view(frame);
	const {rect, k, ax, ay} = v;
	const lampIn = {x: v.lamp.x - rect.x, y: v.lamp.y - rect.y};
	const imgStyle: React.CSSProperties = {
		position: 'absolute',
		left: rect.w / 2 - ax * k,
		top: rect.h / 2 - ay * k,
		width: PHOTO.w * k,
		height: PHOTO.h * k,
	};
	// Ouverture : seule la lumière de la lampe révèle la scène.
	const level = lampLevel(frame);
	const reveal = frame < T.lampOn ? 260 * level : tween(frame, [T.lampOn, T.words[0]], [380, 2600], EASE.out);
	const ambient = tween(frame, [T.lampOn, T.words[0]], [0.03, 0.4], EASE.soft);
	const masked = frame < T.words[0];
	const mask = `radial-gradient(circle at ${lampIn.x}px ${lampIn.y}px, black 0px, rgba(0,0,0,0.85) ${reveal * 0.3}px, transparent ${Math.max(1, reveal)}px)`;
	const panelFlash = WORDS.map((_, i) => (i > 0 ? pulse(frame, T.words[i] - 1, T.words[i], T.words[i] + 7) : 0)).reduce((a, b) => a + b, 0);

	return (
		<div
			style={{
				position: 'absolute',
				left: rect.x,
				top: rect.y,
				width: rect.w,
				height: rect.h,
				overflow: 'hidden',
				background: '#000',
				boxShadow: v.morph > 0 ? `0 30px 80px rgba(0,0,0,${0.8 * v.morph}), 0 0 0 1px rgba(255,255,255,${0.12 * v.morph})` : undefined,
			}}
		>
			{masked && <Img src={staticFile(IMAGES.photo)} style={{...imgStyle, filter: `brightness(${ambient}) saturate(0.6)`}} />}
			<Img
				src={staticFile(IMAGES.photo)}
				style={{
					...imgStyle,
					filter: 'contrast(1.08) saturate(0.88) sepia(0.12)',
					...(masked ? {maskImage: mask, WebkitMaskImage: mask, opacity: frame < T.lampOn ? level : 1} : {}),
				}}
			/>
			{/* Étalonnage chaud discret + coins assombris */}
			<AbsoluteFill style={{background: 'radial-gradient(ellipse 80% 70% at 50% 45%, transparent 55%, rgba(0,0,0,0.55) 100%)'}} />
			<AbsoluteFill style={{background: '#FFF4E6', opacity: 0.85 * panelFlash}} />
		</div>
	);
};

/** Habillage « caméra » : coins, REC, minutage, lieu, mise au point. */
const Viewfinder: React.FC<{frame: number}> = ({frame}) => {
	if (frame >= T.flash) return null;
	const {rect, morph} = view(frame);
	const appear = tween(frame, [0, 6], [0, 1]);
	const inset = lerp(40, 16, morph);
	const arm = lerp(70, 40, morph);
	const font = lerp(26, 19, morph);
	const pad = lerp(64, 26, morph);
	const corner = (cx: number, cy: number, sx: number, sy: number) => (
		<div
			style={{
				position: 'absolute',
				left: sx > 0 ? cx : cx - arm,
				top: sy > 0 ? cy : cy - arm,
				width: arm,
				height: arm,
				borderLeft: sx > 0 ? '3px solid rgba(255,255,255,0.85)' : undefined,
				borderRight: sx < 0 ? '3px solid rgba(255,255,255,0.85)' : undefined,
				borderTop: sy > 0 ? '3px solid rgba(255,255,255,0.85)' : undefined,
				borderBottom: sy < 0 ? '3px solid rgba(255,255,255,0.85)' : undefined,
			}}
		/>
	);
	const sec = Math.floor(frame / 30);
	const ff = frame % 30;
	const tc = `00:00:${String(sec).padStart(2, '0')}:${String(ff).padStart(2, '0')}`;
	const typed = HUD_PLACE.slice(0, Math.floor(tween(frame, [T.lampOn + 2, T.lampOn + 20], [0, HUD_PLACE.length], (t) => t)));
	const recOn = Math.floor(frame / 15) % 2 === 0;
	const i = wordIndex(frame);
	const lockT = i >= 0 ? frame - T.words[i] : frame - T.lampOn;
	const lock = frame >= T.lampOn ? tween(lockT, [0, 7], [1.5, 1], EASE.out) : 1.3;
	const locked = frame >= T.lampOn && lockT < 12;
	const text: React.CSSProperties = {position: 'absolute', fontFamily: FONTS.mono, fontWeight: 500, fontSize: font, letterSpacing: '0.12em', color: 'rgba(255,255,255,0.88)', whiteSpace: 'nowrap', textShadow: '0 1px 6px rgba(0,0,0,0.8)'};
	const reticle = 64;
	return (
		<div style={{position: 'absolute', left: rect.x, top: rect.y, width: rect.w, height: rect.h, opacity: appear}}>
			{corner(inset, inset, 1, 1)}
			{corner(rect.w - inset, inset, -1, 1)}
			{corner(inset, rect.h - inset, 1, -1)}
			{corner(rect.w - inset, rect.h - inset, -1, -1)}
			<div style={{...text, left: pad, top: pad * 0.75, display: 'flex', alignItems: 'center', gap: font * 0.5}}>
				<div style={{width: font * 0.6, height: font * 0.6, borderRadius: '50%', background: COLORS.rec, opacity: recOn ? 1 : 0.15, boxShadow: `0 0 12px ${COLORS.rec}`}} />
				REC
			</div>
			<div style={{...text, right: pad, top: pad * 0.75}}>{tc}</div>
			<div style={{...text, left: pad, bottom: pad * 0.75}}>
				{typed}
				{frame >= T.lampOn && frame < T.lampOn + 30 && Math.floor(frame / 4) % 2 === 0 ? '▌' : ''}
			</div>
			<div style={{...text, right: pad, bottom: pad * 0.75, opacity: tween(frame, [T.lampOn + 6, T.lampOn + 14], [0, 0.75])}}>ISO 3200 · f/2.8</div>
			{/* Mise au point */}
			<div
				style={{
					position: 'absolute',
					left: rect.w / 2 - reticle / 2,
					top: rect.h / 2 - reticle / 2,
					width: reticle,
					height: reticle,
					scale: `${lock}`,
					opacity: frame >= T.lampOn ? 0.9 : 0.35,
				}}
			>
				{[
					[0, 0, 1, 1],
					[reticle, 0, -1, 1],
					[0, reticle, 1, -1],
					[reticle, reticle, -1, -1],
				].map(([cx, cy, sx, sy], j) => (
					<div
						key={j}
						style={{
							position: 'absolute',
							left: sx > 0 ? cx : cx - 16,
							top: sy > 0 ? cy : cy - 16,
							width: 16,
							height: 16,
							borderLeft: sx > 0 ? `2px solid ${locked ? COLORS.orange : '#fff'}` : undefined,
							borderRight: sx < 0 ? `2px solid ${locked ? COLORS.orange : '#fff'}` : undefined,
							borderTop: sy > 0 ? `2px solid ${locked ? COLORS.orange : '#fff'}` : undefined,
							borderBottom: sy < 0 ? `2px solid ${locked ? COLORS.orange : '#fff'}` : undefined,
						}}
					/>
				))}
			</div>
		</div>
	);
};

/** Fond flouté derrière le viseur (apparaît quand il se range à droite). */
const WordsBackground: React.FC<{frame: number}> = ({frame}) => {
	const o = tween(frame, MORPH, [0, 1], EASE.inOut);
	if (o <= 0 || frame >= T.flash + 2) return null;
	return (
		<AbsoluteFill style={{opacity: o}}>
			<Img src={staticFile(IMAGES.blur)} style={{position: 'absolute', inset: 0, width: 1920, height: 1080, scale: `${1.12 + frame * 0.0006}`}} />
			<Smoke frame={frame} opacity={0.8} />
			<AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.55) 45%, rgba(0,0,0,0.1) 75%, rgba(0,0,0,0.35) 100%)'}} />
			<Embers frame={frame} count={26} opacity={0.7} seed="b" />
		</AbsoluteFill>
	);
};

/** EXPLORE / DÉCOUVRE / PARTAGE, un mot par temps fort. */
const WordBlock: React.FC<{frame: number}> = ({frame}) => {
	const i = wordIndex(frame);
	if (i < 0 || frame >= T.flash) return null;
	const at = T.words[i];
	const t = frame - at;
	const next = i < WORDS.length - 1 ? T.words[i + 1] : T.flash;
	const text = WORDS[i].text;
	const burn = tween(frame, [T.flareStart, T.flash], [0, 1], EASE.in);
	const type: React.CSSProperties = {fontFamily: FONTS.display, fontSize: 250, lineHeight: 1.18, paddingTop: 12, letterSpacing: '0.01em', whiteSpace: 'nowrap'};
	return (
		<div style={{position: 'absolute', left: 150, top: 268}}>
			<div
				style={{
					fontFamily: FONTS.mono,
					fontWeight: 500,
					fontSize: 30,
					letterSpacing: '0.3em',
					color: COLORS.orange,
					opacity: tween(t, [2, 8], [0, 1]),
					translate: `${tween(t, [2, 10], [-30, 0])}px 0px`,
				}}
			>
				{`0${i + 1} / 0${WORDS.length}`}
			</div>
			<div
				style={{
					position: 'relative',
					scale: `${tween(t, [0, 7], [1.5, 1]) * (1 + 0.045 * tween(t, [7, next - at], [0, 1], EASE.soft))}`,
					transformOrigin: '0% 55%',
					filter: `blur(${tween(t, [0, 6], [16, 0]) + 10 * burn}px) brightness(${1 + 1.5 * burn})`,
					opacity: tween(t, [0, 3], [0, 1]),
				}}
			>
				<div style={{...type, position: 'absolute', left: 0, top: 0, color: COLORS.orange, filter: 'blur(28px)', opacity: 0.6}}>{text}</div>
				<div style={{...type, position: 'relative', background: STEEL, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent'}}>{text}</div>
			</div>
			<div style={{marginTop: 8, height: 6, width: tween(t, [3, 14], [0, 460], EASE.out), background: `linear-gradient(90deg, ${COLORS.orange}, rgba(255,122,26,0))`, boxShadow: `0 0 18px ${COLORS.orange}`}} />
		</div>
	);
};

/** Éclat de la lampe frontale (et l'éblouissement qui mène au logo). */
const LampGlare: React.FC<{frame: number}> = ({frame}) => {
	if (frame >= T.flash) return null;
	const {lamp, morph} = view(frame);
	const level = lampLevel(frame);
	const flare = tween(frame, [T.flareStart, T.flash], [0, 1], EASE.in);
	const size = lerp(1, 0.55, morph);
	const core = (60 + 900 * flare) * size + 40 * flare;
	const streak = level * (0.55 - 0.25 * morph) + 1.2 * flare;
	const streakW = lerp(2200, 760, morph) + 2400 * flare;
	if (level <= 0 && flare <= 0) return null;
	const rays = `radial-gradient(circle at ${lamp.x}px ${lamp.y}px, black 0, rgba(0,0,0,0.6) ${160 + 700 * flare}px, transparent ${300 + 1300 * flare}px)`;
	return (
		<AbsoluteFill style={{mixBlendMode: 'screen', pointerEvents: 'none'}}>
			<div
				style={{
					position: 'absolute',
					left: lamp.x - core,
					top: lamp.y - core,
					width: core * 2,
					height: core * 2,
					borderRadius: '50%',
					background: 'radial-gradient(circle, #FFFFFF 0%, rgba(235,245,255,0.95) 8%, rgba(190,220,255,0.45) 22%, rgba(255,170,90,0.18) 45%, transparent 70%)',
					opacity: Math.max(level * 0.95, flare),
				}}
			/>
			<div
				style={{
					position: 'absolute',
					left: lamp.x - streakW / 2,
					top: lamp.y - 3 - 6 * flare,
					width: streakW,
					height: 6 + 12 * flare,
					background: 'linear-gradient(90deg, transparent, rgba(140,190,255,0.8) 30%, #FFFFFF 50%, rgba(140,190,255,0.8) 70%, transparent)',
					boxShadow: `0 0 ${40 + 60 * flare}px ${10 + 20 * flare}px rgba(110,170,255,0.45)`,
					opacity: Math.min(1, streak),
				}}
			/>
			{flare > 0 && (
				<AbsoluteFill
					style={{
						background: `repeating-conic-gradient(from ${frame * 1.2}deg at ${lamp.x}px ${lamp.y}px, rgba(255,240,220,0.7) 0deg 1.6deg, transparent 1.6deg 7deg)`,
						maskImage: rays,
						WebkitMaskImage: rays,
						filter: 'blur(3px)',
						opacity: flare,
					}}
				/>
			)}
		</AbsoluteFill>
	);
};

/* ───────────── Partie 2 : le logo ───────────── */

const LSIZE = 800;
const LQ = LSIZE / LOGO.size;
const CCX = 960; // centre du cercle à l'écran
const CCY = 466;
const LX = CCX - LOGO.circle.x * LQ;
const LY = CCY - LOGO.circle.y * LQ;

/** Pulsation sur chaque temps (0 → 1 → décroît). */
const beatEnv = (frame: number) => {
	if (frame < T.flash || frame > T.fadeOut) return 0;
	return Math.exp(-((frame - T.flash) % BEAT) / 5);
};

const LogoBackground: React.FC<{frame: number}> = ({frame}) => {
	const on = tween(frame, [T.flash, T.flash + 10], [0, 1]);
	const glow = 0.55 + 0.25 * beatEnv(frame) + 0.5 * pulse(frame, T.final - 1, T.final + 1, T.final + 20);
	const raysMask = `radial-gradient(circle at ${CCX}px ${CCY}px, black 0, rgba(0,0,0,0.6) 380px, transparent 980px)`;
	return (
		<AbsoluteFill style={{opacity: on}}>
			<AbsoluteFill style={{background: `radial-gradient(ellipse 70% 70% at 50% 44%, #22120A 0%, #0D0806 50%, ${COLORS.bg} 100%)`}} />
			<Smoke frame={frame} opacity={0.7} />
			<AbsoluteFill
				style={{
					background: `repeating-conic-gradient(from ${frame * 0.22}deg at ${CCX}px ${CCY}px, rgba(255,150,60,0.55) 0deg 2.4deg, transparent 2.4deg 10deg)`,
					maskImage: raysMask,
					WebkitMaskImage: raysMask,
					filter: 'blur(5px)',
					opacity: 0.28 * glow,
					mixBlendMode: 'screen',
				}}
			/>
			<AbsoluteFill
				style={{
					background: `radial-gradient(circle at ${CCX}px ${CCY}px, rgba(255,110,30,0.5) 0px, rgba(255,90,20,0.2) 330px, transparent 640px)`,
					opacity: glow,
					mixBlendMode: 'screen',
				}}
			/>
		</AbsoluteFill>
	);
};

const EYE_FLICKER = [1, 0, 0.6, 0, 0, 1, 0.4, 1, 1, 0.7];
const eyeLevel = (frame: number) => {
	const t = frame - T.eyes;
	if (t < 0) return 0;
	if (t < EYE_FLICKER.length) return EYE_FLICKER[t];
	return 0.8 + 0.2 * Math.sin(frame / 5) + 0.3 * pulse(frame, T.final - 1, T.final + 1, T.final + 16);
};

const Logo: React.FC<{frame: number}> = ({frame}) => {
	if (frame < T.flash) return null;
	const t = frame - T.flash;
	const scale = tween(t, [0, 16], [1.55, 1], EASE.out) * (1 + 0.05 * pulse(frame, T.final - 1, T.final + 1, T.final + 18)) * (1 + 0.012 * beatEnv(frame)) * tween(frame, [T.flash, DURATION], [1, 1.035], EASE.soft);
	const eyes = eyeLevel(frame);
	const sheenX = tween(frame, [T.sheen, T.sheen + 28], [-LSIZE * 1.1, LSIZE * 1.1], EASE.inOut);
	const sparkA = -120 + (frame - T.flash - 6) * 6.5;
	const ringR = 562 * LQ;
	const ringMask = `radial-gradient(circle at center, transparent ${ringR - 12}px, black ${ringR - 5}px, black ${ringR + 5}px, transparent ${ringR + 12}px)`;
	const sparkOn = tween(frame, [T.flash + 6, T.flash + 14], [0, 1]) * tween(frame, [T.fadeOut - 10, T.fadeOut], [1, 0]);
	const logoMask = `url(${staticFile(IMAGES.logo)})`;
	return (
		<div
			style={{
				position: 'absolute',
				left: LX,
				top: LY,
				width: LSIZE,
				height: LSIZE,
				scale: `${scale}`,
				transformOrigin: `${LOGO.circle.x * LQ}px ${LOGO.circle.y * LQ}px`,
				filter: `blur(${tween(t, [0, 10], [14, 0])}px) brightness(${tween(t, [0, 14], [2.4, 1])})`,
			}}
		>
			{/* Ombre portée pour détacher le badge */}
			<div style={{position: 'absolute', left: LOGO.circle.x * LQ - 390, top: LOGO.circle.y * LQ - 390, width: 780, height: 780, borderRadius: '50%', boxShadow: '0 40px 120px 30px rgba(0,0,0,0.85)'}} />
			<Img src={staticFile(IMAGES.logo)} style={{position: 'absolute', inset: 0, width: LSIZE, height: LSIZE}} />
			{/* Reflet sur le métal, uniquement sur le logo */}
			<div style={{position: 'absolute', inset: 0, maskImage: logoMask, WebkitMaskImage: logoMask, maskSize: '100% 100%', WebkitMaskSize: '100% 100%', mixBlendMode: 'screen', overflow: 'hidden'}}>
				<div
					style={{
						position: 'absolute',
						top: 0,
						left: sheenX,
						width: LSIZE,
						height: LSIZE,
						background: 'linear-gradient(105deg, transparent 38%, rgba(255,236,210,0.15) 45%, rgba(255,246,232,0.75) 50%, rgba(255,236,210,0.15) 55%, transparent 62%)',
					}}
				/>
			</div>
			{/* Étincelles qui font le tour de l'anneau */}
			<div style={{position: 'absolute', inset: 0, filter: 'drop-shadow(0 0 10px rgba(255,140,40,0.95))', opacity: sparkOn}}>
				{[0, 180].map((off) => (
					<div
						key={off}
						style={{
							position: 'absolute',
							left: LOGO.circle.x * LQ - ringR - 14,
							top: LOGO.circle.y * LQ - ringR - 14,
							width: (ringR + 14) * 2,
							height: (ringR + 14) * 2,
							borderRadius: '50%',
							background: `conic-gradient(from ${sparkA + off}deg, transparent 0deg, transparent 230deg, rgba(255,120,30,0.05) 240deg, rgba(255,150,50,0.65) 340deg, #FFF1D6 357deg, transparent 360deg)`,
							maskImage: ringMask,
							WebkitMaskImage: ringMask,
							mixBlendMode: 'screen',
						}}
					/>
				))}
			</div>
			{/* Les verres du masque à gaz s'allument */}
			{eyes > 0 &&
				LOGO.eyes.map((e, j) => {
					const r = LOGO.eyeR * LQ * 2.6;
					return (
						<div
							key={j}
							style={{
								position: 'absolute',
								left: e.x * LQ - r,
								top: e.y * LQ - r,
								width: r * 2,
								height: r * 2,
								borderRadius: '50%',
								background: 'radial-gradient(circle, rgba(255,246,214,0.95) 0%, rgba(255,186,90,0.75) 22%, rgba(255,110,30,0.35) 45%, transparent 70%)',
								opacity: eyes,
								mixBlendMode: 'screen',
							}}
						/>
					);
				})}
		</div>
	);
};

const Shock: React.FC<{frame: number; at: number; strength?: number}> = ({frame, at, strength = 1}) => {
	const t = frame - at;
	if (t < 0 || t > 26) return null;
	const r = tween(t, [0, 26], [360, 1500], EASE.out);
	return (
		<div
			style={{
				position: 'absolute',
				left: CCX - r,
				top: CCY - r,
				width: r * 2,
				height: r * 2,
				borderRadius: '50%',
				border: `${tween(t, [0, 26], [22, 2])}px solid rgba(255,190,120,${tween(t, [0, 26], [0.85, 0]) * strength})`,
				boxShadow: `0 0 70px rgba(255,120,30,${tween(t, [0, 26], [0.8, 0]) * strength}), inset 0 0 70px rgba(255,120,30,${tween(t, [0, 26], [0.6, 0]) * strength})`,
				mixBlendMode: 'screen',
			}}
		/>
	);
};

/** EXPLORE · DÉCOUVRE · PARTAGE sous le logo. */
const Tagline: React.FC<{frame: number}> = ({frame}) => {
	if (frame < T.tagline[0] - 2) return null;
	const lines = tween(frame, [T.tagline[2] + 4, T.tagline[2] + 22], [0, 230], EASE.out);
	const glow = pulse(frame, T.final - 1, T.final + 1, T.final + 20);
	const line = (dir: 1 | -1) => (
		<div style={{width: lines, height: 3, background: `linear-gradient(${dir > 0 ? 90 : 270}deg, rgba(255,122,26,0), ${COLORS.orange})`, boxShadow: `0 0 12px ${COLORS.orange}`}} />
	);
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 916, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 34}}>
			{line(1)}
			{TAGLINE.map((w, j) => {
				const t = frame - T.tagline[j];
				const hit = pulse(t, -1, 1, 14);
				return (
					<React.Fragment key={w}>
						{j > 0 && (
							<div
								style={{
									width: 12,
									height: 12,
									rotate: '45deg',
									background: COLORS.orange,
									boxShadow: `0 0 14px ${COLORS.orange}`,
									opacity: tween(t, [0, 4], [0, 1]),
									scale: `${tween(t, [0, 8], [2.2, 1], EASE.out)}`,
								}}
							/>
						)}
						<div
							style={{
								fontFamily: FONTS.condensed,
								fontWeight: 700,
								fontSize: 62,
								letterSpacing: `${tween(t, [0, 12], [0.55, 0.3], EASE.out)}em`,
								marginRight: '-0.3em',
								color: COLORS.bone,
								opacity: tween(t, [0, 5], [0, 1]),
								translate: `0px ${tween(t, [0, 9], [26, 0], EASE.out)}px`,
								filter: `blur(${tween(t, [0, 6], [10, 0])}px)`,
								textShadow: `0 0 ${18 + 30 * (hit + glow)}px rgba(255,122,26,${0.55 + 0.4 * (hit + glow)}), 0 2px 8px rgba(0,0,0,0.9)`,
							}}
						>
							{w}
						</div>
					</React.Fragment>
				);
			})}
			{line(-1)}
		</div>
	);
};

const LogoScene: React.FC<{frame: number}> = ({frame}) => {
	if (frame < T.flash) return null;
	return (
		<AbsoluteFill>
			<LogoBackground frame={frame} />
			<Embers frame={frame} count={46} opacity={tween(frame, [T.flash, T.flash + 20], [0, 1])} seed="d" />
			<Shock frame={frame} at={T.flash} />
			<Shock frame={frame} at={T.flash + 5} strength={0.6} />
			<Shock frame={frame} at={T.final} strength={0.8} />
			<Logo frame={frame} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse 50% 16% at 50% 89%, rgba(0,0,0,0.75), transparent 75%)', opacity: tween(frame, [T.tagline[0] - 8, T.tagline[0] + 6], [0, 1])}} />
			<Tagline frame={frame} />
			<Sparks frame={frame} at={T.flash} x={CCX} y={CCY} count={90} speed={30} life={44} seed="flash" />
			<Sparks frame={frame} at={T.final} x={CCX} y={CCY} count={60} speed={24} life={38} seed="final" />
		</AbsoluteFill>
	);
};

/* ───────────── Composition ───────────── */

export const IntroUrbexeur16: React.FC = () => {
	const frame = useCurrentFrame();
	const shake = shakeAt(frame);
	const glitch =
		WORDS.map((_, i) => 0.45 * pulse(frame, T.words[i], T.words[i] + 1, T.words[i] + 6)).reduce((a, b) => a + b, 0) +
		0.6 * pulse(frame, T.flash, T.flash + 1, T.flash + 7) +
		0.3 * pulse(frame, T.final, T.final + 1, T.final + 6);
	const flareWhite = tween(frame, [T.flareStart + 8, T.flash], [0, 1], EASE.in) ** 2;
	const white = frame < T.flash ? flareWhite : tween(frame, [T.flash, T.flash + 16], [1, 0], EASE.soft) + 0.35 * pulse(frame, T.final - 1, T.final, T.final + 10);
	const fade = tween(frame, [T.fadeOut, DURATION], [0, 1], EASE.in);

	return (
		<AbsoluteFill style={{background: COLORS.bg, overflow: 'hidden'}}>
			<Glitch intensity={glitch} seed="u16">
				<AbsoluteFill style={{translate: `${shake.x}px ${shake.y}px`, rotate: `${shake.r}deg`}}>
					<WordsBackground frame={frame} />
					<PhotoView frame={frame} />
					<Viewfinder frame={frame} />
					<WordBlock frame={frame} />
					<LampGlare frame={frame} />
					<LogoScene frame={frame} />
				</AbsoluteFill>
			</Glitch>

			{/* Flash blanc chaud (lampe → logo, impact final) */}
			<AbsoluteFill style={{background: '#FFF6EA', opacity: Math.min(1, white), pointerEvents: 'none'}} />

			{/* Étalonnage : vignette + grain argentique */}
			<AbsoluteFill style={{background: 'radial-gradient(ellipse 75% 68% at 50% 46%, transparent 52%, rgba(0,0,0,0.78) 100%)', pointerEvents: 'none'}} />
			<Grain opacity={0.08} />

			<AbsoluteFill style={{background: '#000', opacity: fade}} />
			<Audio name="Musique + bruitages" src={staticFile('audio/urbexeur16.wav')} />
		</AbsoluteFill>
	);
};
