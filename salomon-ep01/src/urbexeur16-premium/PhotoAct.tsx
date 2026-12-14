import {CameraMotionBlur} from '@remotion/motion-blur';
import {noise2D} from '@remotion/noise';
import React from 'react';
import {AbsoluteFill, Img, random, staticFile, useCurrentFrame} from 'remotion';
import {EASE, pulse, tween} from '../anim';
import {FONTS} from '../theme';
import {COLORS, COORDS, IMAGES, LABEL, PHOTO, T, WORDS} from './content';
import {Chroma, Decode, DepthParticles, H, LensFlare, Smoke, W} from './fx';

/* ───────────── Caméra virtuelle ─────────────
 * s = pixels écran par pixel de la photo d'origine ; (fx, fy) = point de la photo au centre de l'écran.
 * Le décor (plate) bouge un peu moins que toi : c'est la parallaxe qui donne la profondeur.
 */

const OPEN_A = {s: 1.0, x: 545, y: 575};
const OPEN_B = {s: 1.12, x: 550, y: 548};
const WIDE = {s: 0.52, x: 470, y: 848};
const PUSH_END = 4.6;
const EXPO = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));

const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const logLerp = (a: number, b: number, p: number) => Math.exp(lerp(Math.log(a), Math.log(b), p));

export const cam = (frame: number) => {
	let s: number;
	let x: number;
	let y: number;
	const pull = tween(frame, [T.words[0], T.words[0] + 14], [0, 1], EXPO);
	const push = tween(frame, [T.push, T.white], [0, 1], EASE.in);
	if (frame < T.words[0]) {
		const p = tween(frame, [0, T.words[0]], [0, 1], EASE.soft);
		s = lerp(OPEN_A.s, OPEN_B.s, p);
		x = lerp(OPEN_A.x, OPEN_B.x, p);
		y = lerp(OPEN_A.y, OPEN_B.y, p);
	} else {
		const drift = 1 + 0.1 * tween(frame, [T.words[0] + 14, T.push], [0, 1], EASE.soft);
		s = logLerp(OPEN_B.s, WIDE.s * drift, pull);
		x = lerp(OPEN_B.x, WIDE.x - 26 * tween(frame, [T.words[1], T.push], [0, 1], EASE.soft), pull);
		y = lerp(OPEN_B.y, WIDE.y, pull);
		if (push > 0) {
			s = logLerp(s, PUSH_END, push ** 1.4);
			x = lerp(x, PHOTO.lamp.x, push);
			y = lerp(y, PHOTO.lamp.y, push);
		}
	}
	// Travelling latéral pendant DÉCOUVRE (le décor glisse moins vite que toi).
	const truck = tween(frame, [T.words[1] - 6, T.push], [38, -38], EASE.inOut) * (frame >= T.words[1] - 6 ? 1 : 0);
	const bgK = 1 - 0.07 * tween(frame, [0, T.push], [0, 1]) - 0.3 * push;
	const lamp = {x: W / 2 + (PHOTO.lamp.x - x) * s + truck, y: H / 2 + (PHOTO.lamp.y - y) * s};
	return {s, x, y, truck, bgK, push, lamp};
};

/** Petits mouvements « caméra à l'épaule » + secousses sur les impacts. */
const handheld = (frame: number) => {
	let x = noise2D('hx', frame / 48, 0) * 7;
	let y = noise2D('hy', 0, frame / 52) * 5;
	let r = noise2D('hr', frame / 70, 3) * 0.22;
	for (const [at, force] of [
		[T.ignite, 5],
		[T.words[0], 12],
		[T.words[1], 9],
		[T.words[2], 11],
	] as [number, number][]) {
		const t = frame - at;
		if (t < 0 || t > 20) continue;
		const d = Math.exp(-t / 4) * force;
		x += (random(`sx${at}-${Math.floor(frame)}`) - 0.5) * 2 * d;
		y += (random(`sy${at}-${Math.floor(frame)}`) - 0.5) * 2 * d;
		r += (random(`sr${at}-${Math.floor(frame)}`) - 0.5) * 0.06 * d;
	}
	return {x, y, r};
};

/* ───────────── Lumière ───────────── */

const FLICK = [0, 0.9, 1, 0, 0, 0, 0.7, 0, 1, 0.8, 1, 0, 0, 0.9, 0, 0, 0.4, 0];
export const lampPower = (frame: number) => {
	if (frame < T.flicker) return 0;
	if (frame < T.ignite) return FLICK[Math.floor(frame - T.flicker) % FLICK.length];
	return 1;
};

/** 0 = silhouette dans le noir, 1 = éclairé. */
const personLight = (frame: number) => {
	if (frame < T.ignite) return 0.07 + 0.12 * lampPower(frame);
	return tween(frame, [T.ignite, T.ignite + 14], [0.3, 1], EASE.out);
};
const warmth = (frame: number) => tween(frame, [T.ignite, T.ignite + 30], [0, 1], EASE.soft);

/* ───────────── Calques photo ───────────── */

const Plate: React.FC = () => {
	const frame = useCurrentFrame();
	const c = cam(frame);
	// Ouverture : le décor suit la caméra. Plan large : il devient un grand fond flou
	// (profondeur de champ) centré sur les fenêtres, pour ne pas laisser de noir autour de toi.
	const pull = tween(frame, [T.words[0], T.words[0] + 14], [0, 1], EXPO);
	const drift = tween(frame, [T.words[0] + 14, T.push], [0, 1], EASE.soft);
	const sOpen = c.s * c.bgK;
	const sWide = 2.15 * (1 + 0.06 * drift) * (1 + 0.45 * c.push);
	const s = pull <= 0 ? sOpen : logLerp(sOpen, sWide, pull);
	const fx = lerp(c.x, 520 + 30 * drift, pull);
	const fy = lerp(c.y, 560, pull);
	const w = PHOTO.w * s;
	const h = PHOTO.h * s;
	const left = W / 2 - fx * s + c.truck * 0.3;
	const top = H / 2 - fy * s;
	const light = lerp(0.5, 0.78, warmth(frame)) * lerp(1, 0.62, pull);
	const blur = 9 * pull;
	const e = lerp(50, 92, pull);
	const mask = `radial-gradient(ellipse ${e}% ${e}% at 50% 47%, black ${lerp(52, 40, pull)}%, transparent 100%)`;
	const rays = (0.42 + 0.08 * Math.sin(frame / 9) + 0.06 * noise2D('ray', frame / 20, 0)) * (1 - 0.5 * c.push) * lerp(1, 0.55, pull);
	return (
		<div style={{position: 'absolute', left, top, width: w, height: h, maskImage: mask, WebkitMaskImage: mask}}>
			<Img src={staticFile(IMAGES.plate)} style={{width: w, height: h, filter: `brightness(${light}) contrast(1.12) saturate(0.75)${blur > 0.3 ? ` blur(${blur}px)` : ''}`}} />
			{/* Rayons de lumière qui entrent par les fenêtres */}
			<svg width={w} height={h} viewBox={`0 0 ${PHOTO.w} ${PHOTO.h}`} style={{position: 'absolute', inset: 0, mixBlendMode: 'screen', opacity: rays}}>
				<defs>
					<linearGradient id="rayG" x1="1" y1="0" x2="0" y2="1">
						<stop offset="0" stopColor="#DDEBFF" stopOpacity="0.75" />
						<stop offset="0.55" stopColor="#9FC2FF" stopOpacity="0.18" />
						<stop offset="1" stopColor="#9FC2FF" stopOpacity="0" />
					</linearGradient>
					<filter id="rayBlur" x="-20%" y="-20%" width="140%" height="140%">
						<feGaussianBlur stdDeviation="9" />
					</filter>
				</defs>
				<g filter="url(#rayBlur)" fill="url(#rayG)">
					{PHOTO.windows.map((wd, i) => (
						<polygon
							key={i}
							points={`${wd.x},${wd.y} ${wd.x + wd.w},${wd.y} ${wd.x + wd.w - 420},${wd.y + wd.h + 620} ${wd.x - 560},${wd.y + wd.h + 520}`}
						/>
					))}
				</g>
			</svg>
		</div>
	);
};

const Person: React.FC = () => {
	const frame = useCurrentFrame();
	const c = cam(frame);
	const s = c.s;
	const w = PHOTO.w * s;
	const h = PHOTO.h * s;
	const light = personLight(frame);
	const wm = warmth(frame);
	const mask = 'linear-gradient(90deg, transparent 0%, black 15%), linear-gradient(0deg, transparent 0%, black 8%)';
	return (
		<Img
			src={staticFile(IMAGES.person)}
			style={{
				position: 'absolute',
				left: W / 2 - c.x * s + c.truck,
				top: H / 2 - c.y * s,
				width: w,
				height: h,
				maskImage: mask,
				WebkitMaskImage: mask,
				maskComposite: 'intersect',
				WebkitMaskComposite: 'source-in',
				filter: [
					`brightness(${light})`,
					'contrast(1.08) saturate(0.9)',
					`drop-shadow(${6 * s}px ${-2 * s}px ${12 * s}px rgba(130,185,255,${0.4 * (1 - 0.5 * wm)}))`,
					`drop-shadow(${-5 * s}px 0px ${16 * s}px rgba(255,130,50,${0.38 * wm}))`,
				].join(' '),
			}}
		/>
	);
};

/* ───────────── Les mots géants (derrière toi) ───────────── */

const METAL = 'linear-gradient(180deg, #FFFFFF 0%, #F1EBE2 34%, #A49C92 50%, #4E4945 52.5%, #D8CFC3 74%, #FFF5E6 100%)';
const HOT = 'linear-gradient(180deg, #FFF7EC 0%, #FFD3A1 38%, #FF8A2B 50%, #C94A00 53%, #FF9F4D 76%, #FFE2BF 100%)';
const WORD_TOP = 126; // haut de la boîte de texte (px écran)
const FONT = 432;

const Letters: React.FC<{text: string; ghost: boolean; fill: string; anim: (j: number) => {y: number; s: number; blur: number; o: number}}> = ({text, ghost, fill, anim}) => (
	<div style={{display: 'flex', justifyContent: 'center', fontFamily: FONTS.display, fontSize: FONT, lineHeight: 1.16, letterSpacing: '0.01em'}}>
		{text.split('').map((ch, j) => {
			const a = anim(j);
			return (
				<span
					key={j}
					style={{
						display: 'inline-block',
						translate: `0px ${a.y}%`,
						scale: `${a.s}`,
						filter: a.blur > 0.2 ? `blur(${a.blur}px)` : undefined,
						opacity: a.o,
						paddingTop: 40,
						...(ghost
							? {color: 'transparent', WebkitTextStroke: '2px rgba(255,240,225,0.55)'}
							: {background: fill, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent'}),
					}}
				>
					{ch}
				</span>
			);
		})}
	</div>
);

const Explore: React.FC<{ghost: boolean}> = ({ghost}) => {
	const frame = useCurrentFrame();
	const at = T.words[0];
	if (frame < at - 1 || frame > T.words[1] + 4) return null;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: WORD_TOP, clipPath: 'inset(0px -200px 0px -200px)', height: FONT * 1.16 + 40}}>
			{!ghost && (
				<div style={{position: 'absolute', inset: 0, filter: 'blur(30px)', opacity: 0.55}}>
					<Letters text={WORDS[0]} ghost={false} fill={`linear-gradient(${COLORS.orange}, ${COLORS.orange})`} anim={(j) => explAnim(frame, j)} />
				</div>
			)}
			<Letters text={WORDS[0]} ghost={ghost} fill={METAL} anim={(j) => explAnim(frame, j)} />
		</div>
	);
};
const explAnim = (frame: number, j: number) => {
	const inAt = T.words[0] + 1 + j * 1.6;
	const outAt = T.words[1] - 9 + j * 0.9;
	const y = tween(frame, [inAt, inAt + 11], [108, 0], EXPO) + tween(frame, [outAt, outAt + 7], [0, -112], EASE.in);
	return {y, s: 1 + 0.035 * tween(frame, [inAt, T.words[1]], [0, 1], EASE.soft), blur: 0, o: 1};
};

const Decouvre: React.FC<{ghost: boolean}> = ({ghost}) => {
	const frame = useCurrentFrame();
	const uid = React.useId().replace(/:/g, '');
	const id = (k: string) => `${k}${uid}`;
	const at = T.words[1];
	if (frame < at - 1 || frame > T.words[2] + 2) return null;
	const draw = tween(frame, [at, at + 16], [0, 1], EASE.inOut);
	const fill = tween(frame, [at + 8, at + 26], [-0.1, 1.1], EASE.inOut);
	const out = tween(frame, [T.words[2] - 7, T.words[2]], [0, 1], EASE.in);
	const baseY = WORD_TOP + 40 + FONT * 0.93;
	const dash = 2600;
	return (
		<svg
			width={W}
			height={H}
			style={{
				position: 'absolute',
				inset: 0,
				overflow: 'visible',
				opacity: 1 - out,
				scale: `${1 + 0.04 * tween(frame, [at, T.words[2]], [0, 1]) + 0.25 * out}`,
				filter: out > 0 ? `blur(${14 * out}px)` : undefined,
			}}
		>
			<defs>
				<linearGradient id={id('dcFill')} x1="0" y1="0" x2="1" y2="0">
					<stop offset={Math.max(0, fill - 0.08)} stopColor="#F4EDE3" stopOpacity={1} />
					<stop offset={Math.max(0, fill - 0.015)} stopColor="#FFFFFF" stopOpacity={1} />
					<stop offset={Math.max(0, fill)} stopColor={COLORS.orange} stopOpacity={0.9} />
					<stop offset={Math.min(1, fill + 0.02)} stopColor={COLORS.orange} stopOpacity={0} />
				</linearGradient>
				<linearGradient id={id('dcMetal')} x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stopColor="#FFFFFF" />
					<stop offset="0.48" stopColor="#CFC6BB" />
					<stop offset="0.52" stopColor="#5B544E" />
					<stop offset="1" stopColor="#FFF1DE" />
				</linearGradient>
				<mask id={id('dcMask')}>
					<rect x={0} y={0} width={W} height={H} fill={`url(#${id('dcFillMask')})`} />
				</mask>
				<linearGradient id={id('dcFillMask')} x1="0" y1="0" x2="1" y2="0">
					<stop offset={Math.max(0, fill - 0.01)} stopColor="#fff" />
					<stop offset={Math.max(0, fill + 0.01)} stopColor="#000" />
				</linearGradient>
			</defs>
			{!ghost && (
				<>
					<text x={W / 2} y={baseY} textAnchor="middle" fontFamily={FONTS.display} fontSize={FONT * 0.95} letterSpacing="0.02em" fill={`url(#${id('dcMetal')})`} mask={`url(#${id('dcMask')})`}>
						{WORDS[1]}
					</text>
					<text x={W / 2} y={baseY} textAnchor="middle" fontFamily={FONTS.display} fontSize={FONT * 0.95} letterSpacing="0.02em" fill={`url(#${id('dcFill')})`} opacity={0.9} style={{mixBlendMode: 'screen'}}>
						{WORDS[1]}
					</text>
				</>
			)}
			<text
				x={W / 2}
				y={baseY}
				textAnchor="middle"
				fontFamily={FONTS.display}
				fontSize={FONT * 0.95}
				letterSpacing="0.02em"
				fill="none"
				stroke={ghost ? 'rgba(255,240,225,0.5)' : COLORS.bone}
				strokeWidth={ghost ? 2 : 3}
				strokeDasharray={dash}
				strokeDashoffset={dash * (1 - draw)}
			>
				{WORDS[1]}
			</text>
		</svg>
	);
};

const Partage: React.FC<{ghost: boolean}> = ({ghost}) => {
	const frame = useCurrentFrame();
	const at = T.words[2];
	if (frame < at - 1 || frame > T.white) return null;
	const c = cam(frame);
	const grow = (c.s / (WIDE.s * 1.1)) ** 0.62;
	const fade = tween(frame, [T.white - 12, T.white - 3], [1, 0]);
	const anim = (j: number) => {
		const a0 = at + j * 1.1;
		return {y: 0, s: tween(frame, [a0, a0 + 8], [2.8, 1], EXPO), blur: tween(frame, [a0, a0 + 7], [22, 0]), o: tween(frame, [a0, a0 + 3], [0, 1])};
	};
	return (
		<div
			style={{
				position: 'absolute',
				left: 0,
				right: 0,
				top: WORD_TOP,
				scale: `${Math.max(1, grow)}`,
				transformOrigin: `${c.lamp.x}px ${c.lamp.y - WORD_TOP}px`,
				opacity: fade,
			}}
		>
			{!ghost && (
				<div style={{position: 'absolute', inset: 0, filter: 'blur(34px)', opacity: 0.75}}>
					<Letters text={WORDS[2]} ghost={false} fill={`linear-gradient(${COLORS.orange}, ${COLORS.orange})`} anim={anim} />
				</div>
			)}
			<Letters text={WORDS[2]} ghost={ghost} fill={HOT} anim={anim} />
		</div>
	);
};

const Words: React.FC<{ghost?: boolean}> = ({ghost = false}) => (
	<AbsoluteFill style={{opacity: ghost ? 0.55 : 1, mixBlendMode: ghost ? 'screen' : undefined}}>
		<Explore ghost={ghost} />
		<Decouvre ghost={ghost} />
		<Partage ghost={ghost} />
	</AbsoluteFill>
);

/* ───────────── Étalonnage + reflet de la lampe ───────────── */

const Grade: React.FC = () => {
	const frame = useCurrentFrame();
	const c = cam(frame);
	const wm = warmth(frame);
	return (
		<>
			<AbsoluteFill style={{background: COLORS.teal, mixBlendMode: 'soft-light', opacity: 0.75 - 0.4 * wm}} />
			<AbsoluteFill
				style={{
					background: `radial-gradient(circle at ${c.lamp.x}px ${c.lamp.y}px, rgba(255,150,70,0.5) 0px, rgba(255,120,40,0.16) 360px, transparent 900px)`,
					mixBlendMode: 'screen',
					opacity: 0.55 * wm * lampPower(frame),
				}}
			/>
			<AbsoluteFill style={{background: 'radial-gradient(ellipse 62% 70% at 50% 46%, transparent 40%, rgba(0,0,0,0.82) 100%)'}} />
		</>
	);
};

const Flare: React.FC = () => {
	const frame = useCurrentFrame();
	const c = cam(frame);
	const p = lampPower(frame);
	const ignite = pulse(frame, T.ignite - 1, T.ignite + 1, T.ignite + 14);
	const burst = tween(frame, [T.push + 6, T.white], [0, 1], EASE.in);
	const scale = Math.min(1, 0.55 + 0.45 * (c.s / OPEN_B.s));
	return <LensFlare x={c.lamp.x} y={c.lamp.y} power={p * (0.55 + 0.45 * scale) + 0.6 * ignite} burst={burst} />;
};

/* ───────────── Scène ───────────── */

const Scene: React.FC<{blurWords: boolean}> = ({blurWords}) => {
	const frame = useCurrentFrame();
	const hh = handheld(frame);
	const lit = 0.25 + 0.75 * warmth(frame);
	return (
		<AbsoluteFill style={{translate: `${hh.x}px ${hh.y}px`, rotate: `${hh.r}deg`, scale: '1.02'}}>
			<AbsoluteFill style={{background: '#030405'}} />
			<Smoke opacity={0.45} tint="grayscale(1) brightness(0.55) sepia(0.4) hue-rotate(165deg) saturate(1.4)" />
			<Plate />
			<DepthParticles seed="p" plane="far" count={70} opacity={0.55 * lit} />
			{blurWords ? (
				<CameraMotionBlur samples={6} shutterAngle={200}>
					<Words />
				</CameraMotionBlur>
			) : (
				<Words />
			)}
			<Person />
			<Words ghost />
			<DepthParticles seed="p" plane="mid" count={26} opacity={0.6 * lit} />
			<DepthParticles seed="p" plane="near" count={9} opacity={lit} />
			<Grade />
			<Flare />
		</AbsoluteFill>
	);
};

/** Coordonnées qui se décodent, en bas à gauche, pendant l'ouverture. */
const Hud: React.FC = () => {
	const frame = useCurrentFrame();
	const o = tween(frame, [T.decode - 2, T.decode + 4], [0, 1]) * tween(frame, [T.words[0] - 8, T.words[0] - 1], [1, 0]);
	if (o <= 0) return null;
	return (
		<div style={{position: 'absolute', left: 150, top: 836, opacity: o, display: 'flex', gap: 22, alignItems: 'stretch'}}>
			<div style={{width: 3, background: COLORS.orange, boxShadow: `0 0 10px ${COLORS.orange}`, scale: `1 ${tween(frame, [T.decode - 2, T.decode + 8], [0, 1], EXPO)}`, transformOrigin: '50% 0%'}} />
			<div>
				<Decode text={COORDS} start={T.decode} perChar={1} style={{fontFamily: FONTS.mono, fontWeight: 500, fontSize: 24, letterSpacing: '0.08em', color: COLORS.bone}} />
				<Decode
					text={LABEL}
					start={T.decode + 8}
					perChar={1.2}
					style={{fontFamily: 'Montserrat', fontWeight: 600, fontSize: 17, letterSpacing: '0.5em', color: COLORS.orange, marginTop: 10}}
				/>
			</div>
		</div>
	);
};

/** Bandes cinéma : un trait de lumière, puis le cadre 2,39:1 s'ouvre. */
const Letterbox: React.FC = () => {
	const frame = useCurrentFrame();
	const half = tween(frame, [T.open, T.open + 24], [0, 402], EASE.inOut) + tween(frame, [T.white - 6, T.white + 2], [0, 140], EASE.in);
	const bar = Math.max(0, H / 2 - half);
	const line = tween(frame, [T.line, T.open], [0, 1], EXPO);
	const lineO = tween(frame, [T.line, T.line + 4], [0, 1]) * tween(frame, [T.open + 8, T.open + 30], [1, 0]);
	const lineStyle = (top: number): React.CSSProperties => ({
		position: 'absolute',
		left: W / 2 - (W / 2) * line,
		width: W * line,
		top: top - 1,
		height: 2,
		background: 'linear-gradient(90deg, transparent, rgba(160,205,255,0.9) 20%, #FFFFFF 50%, rgba(160,205,255,0.9) 80%, transparent)',
		boxShadow: '0 0 24px 4px rgba(120,180,255,0.55)',
		opacity: lineO,
	});
	return (
		<>
			<div style={{position: 'absolute', left: 0, right: 0, top: 0, height: bar, background: '#000'}} />
			<div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: bar, background: '#000'}} />
			<div style={lineStyle(bar)} />
			{half > 1 && <div style={lineStyle(H - bar)} />}
		</>
	);
};

export const PhotoAct: React.FC = () => {
	const frame = useCurrentFrame();
	if (frame >= T.white + 3) return null;
	const chroma =
		14 * pulse(frame, T.words[0] - 1, T.words[0], T.words[0] + 6) +
		10 * pulse(frame, T.words[1] - 1, T.words[1], T.words[1] + 6) +
		14 * pulse(frame, T.words[2] - 1, T.words[2], T.words[2] + 6) +
		tween(frame, [T.white - 10, T.white], [0, 18], EASE.in);
	const camMoving = (frame >= T.words[0] && frame < T.words[0] + 14) || (frame >= T.push + 8 && frame < T.white);
	const wordsMoving = !camMoving && ((frame >= T.words[0] && frame < T.words[0] + 26) || (frame >= T.words[1] - 10 && frame < T.words[1] + 26) || (frame >= T.words[2] - 8 && frame < T.words[2] + 14));
	const scene = camMoving ? (
		<CameraMotionBlur samples={5} shutterAngle={220}>
			<Scene blurWords={false} />
		</CameraMotionBlur>
	) : (
		<Scene blurWords={wordsMoving} />
	);
	return (
		<AbsoluteFill>
			<Chroma amount={chroma}>{scene}</Chroma>
			<Hud />
			<Letterbox />
		</AbsoluteFill>
	);
};
