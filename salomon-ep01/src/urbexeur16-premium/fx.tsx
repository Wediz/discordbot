import {loadFont} from '@remotion/fonts';
import React from 'react';
import {AbsoluteFill, Img, random, staticFile, useCurrentFrame} from 'remotion';
import {COLORS, IMAGES} from './content';

loadFont({family: 'Montserrat', url: staticFile('fonts/montserrat-latin-600-normal.woff2'), weight: '600'});
loadFont({family: 'Montserrat', url: staticFile('fonts/montserrat-latin-500-normal.woff2'), weight: '500'});

export const W = 1920;
export const H = 1080;

/** Filtres SVG partagés : canaux R/V/B séparés (aberration chromatique), flou directionnel. */
export const SvgFilters: React.FC = () => (
	<svg width={0} height={0} style={{position: 'absolute'}}>
		<defs>
			<filter id="pR" colorInterpolationFilters="sRGB">
				<feColorMatrix type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" />
			</filter>
			<filter id="pG" colorInterpolationFilters="sRGB">
				<feColorMatrix type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" />
			</filter>
			<filter id="pB" colorInterpolationFilters="sRGB">
				<feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" />
			</filter>
		</defs>
	</svg>
);

/**
 * Aberration chromatique : les canaux rouge et bleu glissent de part et d'autre.
 * amount = décalage en pixels ; 0 → rendu normal (aucun coût).
 */
export const Chroma: React.FC<{amount: number; children: React.ReactNode}> = ({amount, children}) => {
	if (amount < 0.6) return <AbsoluteFill>{children}</AbsoluteFill>;
	return (
		<AbsoluteFill style={{background: '#000', isolation: 'isolate'}}>
			<AbsoluteFill style={{filter: 'url(#pR)', translate: `${-amount}px 0px`, scale: `${1 + amount / 1400}`, mixBlendMode: 'screen'}}>{children}</AbsoluteFill>
			<AbsoluteFill style={{filter: 'url(#pG)', mixBlendMode: 'screen'}}>{children}</AbsoluteFill>
			<AbsoluteFill style={{filter: 'url(#pB)', translate: `${amount}px 0px`, scale: `${1 - amount / 1400}`, mixBlendMode: 'screen'}}>{children}</AbsoluteFill>
		</AbsoluteFill>
	);
};

/* ───────────── Reflet d'objectif (lens flare) ───────────── */

const GHOSTS: {t: number; size: number; color: string; shape: 'hex' | 'disc' | 'ring'; o: number}[] = [
	{t: 0.32, size: 46, color: 'rgba(255,170,90,1)', shape: 'hex', o: 0.22},
	{t: 0.55, size: 120, color: 'rgba(110,200,255,1)', shape: 'disc', o: 0.07},
	{t: 0.78, size: 30, color: 'rgba(160,255,200,1)', shape: 'hex', o: 0.25},
	{t: 1.18, size: 210, color: 'rgba(255,140,60,1)', shape: 'hex', o: 0.08},
	{t: 1.42, size: 300, color: 'rgba(140,200,255,1)', shape: 'ring', o: 0.14},
	{t: 1.75, size: 70, color: 'rgba(255,210,140,1)', shape: 'disc', o: 0.16},
	{t: 2.1, size: 140, color: 'rgba(120,255,220,1)', shape: 'hex', o: 0.07},
];
const HEX = 'polygon(25% 6%, 75% 6%, 100% 50%, 75% 94%, 25% 94%, 0% 50%)';

export const LensFlare: React.FC<{x: number; y: number; power: number; burst?: number}> = ({x, y, power, burst = 0}) => {
	const frame = useCurrentFrame();
	if (power <= 0.01) return null;
	const cx = W / 2;
	const cy = H / 2;
	const core = 70 + 160 * power + 1400 * burst;
	const rays = `radial-gradient(circle at ${x}px ${y}px, black 0, rgba(0,0,0,0.55) ${120 + 500 * burst}px, transparent ${260 + 1400 * burst}px)`;
	return (
		<AbsoluteFill style={{mixBlendMode: 'screen', pointerEvents: 'none'}}>
			{/* Halo principal */}
			<div
				style={{
					position: 'absolute',
					left: x - core,
					top: y - core,
					width: core * 2,
					height: core * 2,
					borderRadius: '50%',
					background: 'radial-gradient(circle, #FFFFFF 0%, rgba(236,246,255,0.95) 6%, rgba(170,210,255,0.42) 18%, rgba(255,160,80,0.14) 40%, transparent 68%)',
					opacity: Math.min(1, power + burst),
				}}
			/>
			{/* Trait anamorphique */}
			<div
				style={{
					position: 'absolute',
					left: x - 1500,
					top: y - 2 - 8 * burst,
					width: 3000,
					height: 4 + 16 * burst,
					background: 'linear-gradient(90deg, transparent, rgba(90,160,255,0.55) 25%, rgba(190,225,255,0.95) 46%, #FFFFFF 50%, rgba(190,225,255,0.95) 54%, rgba(90,160,255,0.55) 75%, transparent)',
					boxShadow: `0 0 ${30 + 80 * burst}px ${8 + 30 * burst}px rgba(80,150,255,0.35)`,
					opacity: Math.min(1, power * 0.9 + burst),
				}}
			/>
			{/* Rayons fins autour de la source */}
			<AbsoluteFill
				style={{
					background: `repeating-conic-gradient(from ${frame * 0.6}deg at ${x}px ${y}px, rgba(255,245,230,0.55) 0deg 0.9deg, transparent 0.9deg 6deg)`,
					maskImage: rays,
					WebkitMaskImage: rays,
					filter: 'blur(1.5px)',
					opacity: Math.min(1, 0.55 * power + burst),
				}}
			/>
			{/* Fantômes le long de l'axe source → centre */}
			{GHOSTS.map((g, i) => {
				const gx = x + (cx - x) * g.t;
				const gy = y + (cy - y) * g.t;
				const s = g.size * (0.8 + 0.4 * power);
				const common: React.CSSProperties = {position: 'absolute', left: gx - s / 2, top: gy - s / 2, width: s, height: s, opacity: g.o * power * (1 - burst * 0.6)};
				if (g.shape === 'ring') {
					return <div key={i} style={{...common, borderRadius: '50%', border: `2px solid ${g.color}`, filter: 'blur(1.5px)'}} />;
				}
				return (
					<div
						key={i}
						style={{
							...common,
							clipPath: g.shape === 'hex' ? HEX : undefined,
							borderRadius: g.shape === 'disc' ? '50%' : undefined,
							background: `radial-gradient(circle, ${g.color.replace(',1)', ',0.35)')} 0%, ${g.color.replace(',1)', ',0.9)')} 80%, ${g.color.replace(',1)', ',0.2)')} 100%)`,
							filter: 'blur(1px)',
						}}
					/>
				);
			})}
		</AbsoluteFill>
	);
};

/* ───────────── Particules en profondeur ───────────── */

/** Poussière / braises sur 3 plans : loin (fines), milieu, près (grosses et floues = bokeh). */
export const DepthParticles: React.FC<{
	seed: string;
	count: number;
	plane: 'far' | 'mid' | 'near';
	opacity: number;
	warm?: boolean;
	rise?: number;
	drift?: {x: number; y: number};
}> = ({seed, count, plane, opacity, warm = false, rise = 0, drift = {x: 0, y: 0}}) => {
	const frame = useCurrentFrame();
	if (opacity <= 0.01) return null;
	const cfg = {
		far: {size: [1.2, 2.6], blur: 0, speed: 0.25, alpha: 0.75, par: 0.4},
		mid: {size: [2.5, 5], blur: 0.6, speed: 0.6, alpha: 0.6, par: 1},
		near: {size: [26, 70], blur: 9, speed: 1.4, alpha: 0.16, par: 2.2},
	}[plane];
	return (
		<AbsoluteFill style={{opacity, pointerEvents: 'none'}}>
			{Array.from({length: count}, (_, i) => {
				const r = (k: string) => random(`${seed}${plane}${k}${i}`);
				const size = cfg.size[0] + r('s') * (cfg.size[1] - cfg.size[0]);
				const span = H + 200;
				const vy = (0.2 + r('v') * 0.8) * cfg.speed * (rise ? rise : 0.35);
				const base = r('y') * span;
				const y = rise ? H + 100 - ((frame * vy + base) % span) : ((base + frame * vy * 0.4) % span) - 100;
				const x = r('x') * (W + 200) - 100 + Math.sin(frame / (20 + r('w') * 30) + i) * 18 * cfg.speed + drift.x * cfg.par;
				const tw = 0.5 + 0.5 * Math.sin(frame / (4 + r('f') * 9) + i * 2.1);
				const color = warm ? (i % 3 === 0 ? COLORS.gold : COLORS.ember) : 'rgba(230,238,255,1)';
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: x,
							top: y + drift.y * cfg.par,
							width: size,
							height: size,
							borderRadius: '50%',
							background: plane === 'near' ? `radial-gradient(circle, ${warm ? 'rgba(255,150,70,0.9)' : 'rgba(220,235,255,0.8)'} 0%, transparent 70%)` : color,
							boxShadow: plane !== 'near' && warm ? `0 0 ${size * 3}px ${size}px rgba(255,120,30,0.5)` : undefined,
							filter: cfg.blur ? `blur(${cfg.blur}px)` : undefined,
							opacity: cfg.alpha * (plane === 'near' ? 1 : 0.35 + 0.65 * tw),
							mixBlendMode: 'screen',
						}}
					/>
				);
			})}
		</AbsoluteFill>
	);
};

/** Étincelles projetées depuis un point (impact). */
export const Sparks: React.FC<{at: number; x: number; y: number; count: number; speed: number; life: number; seed: string}> = ({at, x, y, count, speed, life, seed}) => {
	const frame = useCurrentFrame();
	const t = frame - at;
	if (t < 0 || t > life) return null;
	const g = 0.45;
	return (
		<AbsoluteFill style={{pointerEvents: 'none'}}>
			{Array.from({length: count}, (_, i) => {
				const a = random(`${seed}a${i}`) * Math.PI * 2;
				const v = speed * (0.3 + random(`${seed}v${i}`) * 0.95);
				const k = 0.955;
				const dist = (v * (1 - k ** t)) / (1 - k);
				const vx = Math.cos(a) * v * k ** t;
				const vy = Math.sin(a) * v * k ** t + g * t;
				const len = Math.min(80, Math.hypot(vx, vy) * 2.6);
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: x + Math.cos(a) * dist,
							top: y + Math.sin(a) * dist + 0.5 * g * t * t,
							width: len,
							height: 2.6,
							borderRadius: 2,
							transformOrigin: '0 50%',
							rotate: `${Math.atan2(vy, vx) + Math.PI}rad`,
							background: `linear-gradient(90deg, #FFF8E4, ${COLORS.orange} 45%, transparent)`,
							opacity: (1 - t / life) * (0.6 + 0.4 * random(`${seed}o${i}`)),
							mixBlendMode: 'screen',
						}}
					/>
				);
			})}
		</AbsoluteFill>
	);
};

/** Fumée qui dérive (texture en niveaux de gris, teintée). */
export const Smoke: React.FC<{opacity: number; tint: string}> = ({opacity, tint}) => {
	const frame = useCurrentFrame();
	return (
		<AbsoluteFill style={{opacity, pointerEvents: 'none'}}>
			{[0, 1].map((i) => (
				<Img
					key={i}
					src={staticFile(IMAGES.smoke)}
					style={{
						position: 'absolute',
						width: 2400,
						height: 1350,
						left: -240 + (i ? -1 : 1) * frame * 0.7,
						top: -135 - frame * (i ? 0.25 : 0.12),
						scale: `${i ? 1.35 : 1.12}`,
						mixBlendMode: 'screen',
						opacity: i ? 0.22 : 0.3,
						filter: tint,
					}}
				/>
			))}
		</AbsoluteFill>
	);
};

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/%&+';

/** Texte qui se « décode » : chaque caractère défile au hasard avant de se fixer. */
export const Decode: React.FC<{text: string; start: number; perChar?: number; scramble?: number; style?: React.CSSProperties; charWidth?: number; scrambleColor?: string}> = ({
	text,
	start,
	perChar = 1,
	scramble = 7,
	style,
	charWidth,
	scrambleColor = COLORS.orange,
}) => {
	const frame = useCurrentFrame();
	return (
		<div style={{display: 'flex', whiteSpace: 'pre', ...style}}>
			{text.split('').map((ch, i) => {
				const at = start + i * perChar;
				const t = frame - at;
				const settled = t >= scramble || ch === ' ';
				const shown = t < 0 ? ' ' : settled ? ch : GLYPHS[Math.floor(random(`dc${i}-${Math.floor(frame)}`) * GLYPHS.length)];
				return (
					<span key={i} style={{display: 'inline-block', width: charWidth, textAlign: 'center', color: settled ? undefined : scrambleColor, opacity: t < 0 ? 0 : 1}}>
						{shown}
					</span>
				);
			})}
		</div>
	);
};
