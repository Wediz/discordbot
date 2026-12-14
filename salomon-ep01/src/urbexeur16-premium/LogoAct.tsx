import {CameraMotionBlur} from '@remotion/motion-blur';
import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {EASE, pulse, tween} from '../anim';
import {FONTS} from '../theme';
import {BEAT, CHANNEL, COLORS, COORDS, DURATION, IMAGES, LABEL, LOGO, T, TAGLINE} from './content';
import {Decode, DepthParticles, H, Smoke, Sparks, W} from './fx';

/* ───────────── Géométrie ───────────── */

const R = 380; // rayon du cercle du logo à l'écran
const Q = R / LOGO.circle.r; // échelle logo d'origine → écran
const LS = LOGO.size * Q; // taille de l'image du logo à l'écran
const CX = W / 2;
const CY = 468;
const LX = CX - LOGO.circle.x * Q; // coin haut-gauche de l'image du logo
const LY = CY - LOGO.circle.y * Q;
const OX = LOGO.circle.x * Q; // centre du cercle, dans l'image du logo
const OY = LOGO.circle.y * Q;
const EXPO = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));
const BACK = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; // léger dépassement

const beatEnv = (frame: number) => (frame < T.resolve || frame > T.fadeOut ? 0 : Math.exp(-((frame - T.resolve) % BEAT) / 5));
const hits = (frame: number) => pulse(frame, T.resolve - 1, T.resolve + 1, T.resolve + 22) + 0.7 * pulse(frame, T.final - 1, T.final + 1, T.final + 20);

/* ───────────── Fond ───────────── */

const Background: React.FC = () => {
	const frame = useCurrentFrame();
	const glow = 0.5 + 0.25 * beatEnv(frame) + 0.6 * hits(frame);
	const lit = tween(frame, [T.white, T.resolve], [0.35, 1]);
	const raysMask = `radial-gradient(circle at ${CX}px ${CY}px, black 0, rgba(0,0,0,0.6) 400px, transparent 1000px)`;
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{background: `radial-gradient(ellipse 75% 75% at 50% 43%, #1F110A 0%, #0B0706 52%, ${COLORS.bg} 100%)`}} />
			<Smoke opacity={0.55 * lit} tint="sepia(1) saturate(2.2) hue-rotate(-14deg) brightness(0.7)" />
			<AbsoluteFill
				style={{
					background: `repeating-conic-gradient(from ${frame * 0.18}deg at ${CX}px ${CY}px, rgba(255,150,60,0.6) 0deg 1.8deg, transparent 1.8deg 8deg)`,
					maskImage: raysMask,
					WebkitMaskImage: raysMask,
					filter: 'blur(4px)',
					opacity: 0.22 * glow * lit,
					mixBlendMode: 'screen',
				}}
			/>
			<AbsoluteFill style={{background: `radial-gradient(circle at ${CX}px ${CY}px, rgba(255,110,30,0.45) 0px, rgba(255,90,20,0.16) 340px, transparent 680px)`, opacity: glow * lit, mixBlendMode: 'screen'}} />
			{/* Brume au sol */}
			<AbsoluteFill style={{background: 'linear-gradient(0deg, rgba(255,120,50,0.10) 0%, rgba(255,120,50,0.03) 18%, transparent 34%)', mixBlendMode: 'screen'}} />
			<DepthParticles seed="l" plane="far" count={60} opacity={0.8 * lit} warm rise={1} />
		</AbsoluteFill>
	);
};

/* ───────────── Diaphragme d'objectif ───────────── */

const RI = 452; // ouverture max (bord intérieur de la bague)
const RO = 640;
const BLADES = 9;

const Iris: React.FC = () => {
	const frame = useCurrentFrame();
	if (frame < T.white - 2 || frame > T.locks[1]) return null;
	const open = tween(frame, T.iris, [0, 1], EASE.inOut);
	const r = open * RI * 1.12;
	const rot = (-78 * (1 - open) + 8) * (Math.PI / 180);
	const L = RO * 2.2;
	const ring = tween(frame, [T.white, T.resolve], [0, -38], EASE.soft);
	const out = tween(frame, [T.iris[1] - 6, T.locks[1]], [0, 1], EASE.in);
	const blades = [];
	const hole: string[] = [];
	for (let i = 0; i < BLADES; i++) {
		const th = rot + (i * 2 * Math.PI) / BLADES;
		const n = [Math.cos(th), Math.sin(th)];
		const t = [-Math.sin(th), Math.cos(th)];
		const k = Math.tan(Math.PI / BLADES);
		const v = [r * n[0] - r * k * t[0], r * n[1] - r * k * t[1]];
		hole.push(`${v[0]},${v[1]}`);
		const p2 = [v[0] + t[0] * L, v[1] + t[1] * L];
		const p3 = [p2[0] + n[0] * L, p2[1] + n[1] * L];
		const p4 = [v[0] + n[0] * L, v[1] + n[1] * L];
		blades.push(
			<g key={i}>
				<polygon points={`${v[0]},${v[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]} ${p4[0]},${p4[1]}`} fill={i % 2 ? 'url(#bladeG2)' : 'url(#bladeG)'} />
				<line x1={v[0]} y1={v[1]} x2={p2[0]} y2={p2[1]} stroke="rgba(255,226,190,0.55)" strokeWidth={2} />
				<line x1={v[0] + n[0] * 3} y1={v[1] + n[1] * 3} x2={p2[0] + n[0] * 3} y2={p2[1] + n[1] * 3} stroke="rgba(0,0,0,0.65)" strokeWidth={4} />
			</g>,
		);
	}
	const scaleTicks = ['∞', '10', '5', '3', '2', '1.5', '1', '0.8', '0.6'];
	return (
		<AbsoluteFill style={{scale: `${1 + 1.6 * out ** 1.5}`, transformOrigin: `${CX}px ${CY}px`, opacity: 1 - out}}>
			<svg width={W} height={H} viewBox={`${-CX} ${-CY} ${W} ${H}`} style={{position: 'absolute', inset: 0}}>
				<defs>
					<linearGradient id="bladeG" x1="0" y1="0" x2="1" y2="1">
						<stop offset="0" stopColor="#3E3D42" />
						<stop offset="0.18" stopColor="#232326" />
						<stop offset="0.6" stopColor="#121214" />
						<stop offset="1" stopColor="#08080A" />
					</linearGradient>
					<linearGradient id="bladeG2" x1="0" y1="0" x2="1" y2="1">
						<stop offset="0" stopColor="#4A4740" />
						<stop offset="0.2" stopColor="#2A2926" />
						<stop offset="0.65" stopColor="#141413" />
						<stop offset="1" stopColor="#09090A" />
					</linearGradient>
					<radialGradient id="housingG" cx="0" cy="0" r={RO} gradientUnits="userSpaceOnUse">
						<stop offset={RI / RO} stopColor="#1C1C1F" />
						<stop offset={(RI + 30) / RO} stopColor="#0E0E10" />
						<stop offset="0.86" stopColor="#151517" />
						<stop offset="1" stopColor="#050506" />
					</radialGradient>
					<clipPath id="irisClip">
						<circle r={RI + 2} />
					</clipPath>
					<path id="engrave" d={`M ${-(RI + 46)},0 a ${RI + 46},${RI + 46} 0 1,1 ${2 * (RI + 46)},0 a ${RI + 46},${RI + 46} 0 1,1 ${-2 * (RI + 46)},0`} />
				</defs>
				{/* Lamelles */}
				{r < RI * 1.1 && (
					<g clipPath="url(#irisClip)">
						<path d={`M ${-RI - 4},0 a ${RI + 4},${RI + 4} 0 1,0 ${2 * RI + 8},0 a ${RI + 4},${RI + 4} 0 1,0 ${-2 * RI - 8},0 Z M ${hole.join(' L ')} Z`} fill="#0D0D0F" fillRule="evenodd" />
						{blades}
					</g>
				)}
				{/* Bague de l'objectif : moletage, gravures, échelle de distance */}
				<g transform={`rotate(${ring})`}>
					<path d={`M ${-RO},0 a ${RO},${RO} 0 1,0 ${2 * RO},0 a ${RO},${RO} 0 1,0 ${-2 * RO},0 Z M ${-RI},0 a ${RI},${RI} 0 1,1 ${2 * RI},0 a ${RI},${RI} 0 1,1 ${-2 * RI},0 Z`} fill="url(#housingG)" fillRule="evenodd" />
					<circle r={RI} fill="none" stroke="rgba(255,220,180,0.35)" strokeWidth={2} />
					<circle r={RI + 8} fill="none" stroke="rgba(0,0,0,0.8)" strokeWidth={6} />
					<circle r={RI + 92} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={1.5} />
					{Array.from({length: 240}, (_, i) => (
						<line key={i} x1={0} y1={-(RI + 104)} x2={0} y2={-(RI + 160)} stroke={i % 2 ? '#26262A' : '#0B0B0C'} strokeWidth={3} transform={`rotate(${i * 1.5})`} />
					))}
					<text fontFamily="Montserrat" fontWeight={600} fontSize={20} letterSpacing={7} fill="#D8D0C4" opacity={0.75}>
						<textPath href="#engrave" startOffset="0">
							{`${CHANNEL}  ·  ${TAGLINE.join('  ·  ')}  ·  1:1.4  ·  Ø 77  ·  ${LABEL}  ·  `}
						</textPath>
					</text>
					{scaleTicks.map((s, i) => {
						const a = -150 + i * 16;
						return (
							<g key={s} transform={`rotate(${a})`}>
								<line x1={0} y1={-(RI + 14)} x2={0} y2={-(RI + 26)} stroke="#E8E0D4" strokeWidth={2} />
								<text y={-(RI + 32)} textAnchor="middle" fontFamily={FONTS.mono} fontSize={14} fill={i === 0 ? COLORS.orange : '#E8E0D4'} opacity={0.85}>
									{s}
								</text>
							</g>
						);
					})}
				</g>
				{/* Repère orange fixe */}
				<polygon points={`0,${-(RI + 66)} -8,${-(RI + 80)} 8,${-(RI + 80)}`} fill={COLORS.orange} />
			</svg>
		</AbsoluteFill>
	);
};

/* ───────────── Logo : anneaux qui se verrouillent ───────────── */

const ringAngle = (frame: number, i: number) => {
	const lock = T.locks[i];
	const p = tween(frame, [T.iris[0], lock], [0, 1], EASE.out);
	let a = LOGO.ringOffsets[i] * (1 - p);
	const t = frame - lock;
	if (t > 0) a += 3.5 * Math.exp(-t / 3) * Math.sin(t * 1.9); // petit rebond mécanique
	return a;
};

const RingStack: React.FC = () => {
	const frame = useCurrentFrame();
	const b = LOGO.rings.map((r) => r * Q); // limites (px écran)
	// i = 0 extérieur, 1, 2, 3 = centre
	const bands: [number, number][] = [
		[b[2], 99999],
		[b[1], b[2]],
		[b[0], b[1]],
		[0, b[0]],
	];
	const focus = tween(frame, [T.iris[0] + 2, T.locks[3] + 2], [16, 0], EASE.soft);
	const heat = tween(frame, [T.white, T.iris[1] + 6], [2.6, 1], EASE.out);
	return (
		<div style={{position: 'absolute', left: LX, top: LY, width: LS, height: LS, filter: `blur(${focus}px) brightness(${heat})`}}>
			{bands.map(([r0, r1], i) => {
				const mask =
					r0 <= 0
						? `radial-gradient(circle at ${OX}px ${OY}px, black ${r1 - 0.6}px, transparent ${r1 + 0.6}px)`
						: `radial-gradient(circle at ${OX}px ${OY}px, transparent ${r0 - 0.6}px, black ${r0 + 0.6}px, black ${r1 - 0.6}px, transparent ${r1 + 0.6}px)`;
				return (
					<Img
						key={i}
						src={staticFile(IMAGES.logo)}
						style={{
							position: 'absolute',
							inset: 0,
							width: LS,
							height: LS,
							maskImage: mask,
							WebkitMaskImage: mask,
							rotate: `${ringAngle(frame, i)}deg`,
							transformOrigin: `${OX}px ${OY}px`,
						}}
					/>
				);
			})}
			{/* Joints entre les anneaux + éclair au verrouillage */}
			<svg width={LS} height={LS} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
				{b.map((r, k) => {
					const lockIdx = 2 - k; // joint k sépare la bande lockIdx… (approx.)
					const lockAt = T.locks[Math.min(3, lockIdx + 1)];
					const seam = tween(frame, [lockAt, lockAt + 5], [1, 0]);
					const flash = pulse(frame, lockAt - 1, lockAt + 1, lockAt + 10);
					return (
						<g key={k}>
							<circle cx={OX} cy={OY} r={r} fill="none" stroke="#000" strokeWidth={3} opacity={0.85 * seam} />
							<circle cx={OX} cy={OY} r={r + 2} fill="none" stroke="rgba(255,226,190,0.5)" strokeWidth={1} opacity={seam} />
							<circle cx={OX} cy={OY} r={r} fill="none" stroke={COLORS.gold} strokeWidth={6} opacity={flash} style={{filter: 'drop-shadow(0 0 12px rgba(255,140,40,1))'}} />
						</g>
					);
				})}
			</svg>
		</div>
	);
};

/* ───────────── Logo : badge en relief (3D) ───────────── */

const EYE_FLICKER = [1, 0, 0.7, 0, 0, 1, 0.3, 1, 1, 0.6, 1];
const eyeLevel = (frame: number) => {
	const t = Math.floor(frame - T.eyes);
	if (t < 0) return 0;
	if (t < EYE_FLICKER.length) return EYE_FLICKER[t];
	return 0.82 + 0.18 * Math.sin(frame / 5) + 0.3 * pulse(frame, T.final - 1, T.final + 1, T.final + 16);
};

const DEPTH = 14;

const Badge: React.FC = () => {
	const frame = useCurrentFrame();
	const ry = frame < T.resolve ? 0 : tween(frame, [T.resolve, T.resolve + 50], [0, -13], EASE.soft) + tween(frame, [T.resolve + 50, DURATION], [0, 22], EASE.inOut);
	const rx = frame < T.resolve ? 0 : tween(frame, [T.resolve, T.resolve + 60], [0, 5], EASE.soft) + tween(frame, [T.resolve + 60, DURATION], [0, -8], EASE.inOut);
	const scale =
		tween(frame, [T.resolve, T.resolve + 12], [1.07, 1], EXPO) * (1 + 0.045 * pulse(frame, T.final - 1, T.final + 1, T.final + 18)) * (1 + 0.01 * beatEnv(frame)) * tween(frame, [T.resolve, DURATION], [1, 1.05], EASE.soft);
	const eyes = eyeLevel(frame);
	const sheenX = tween(frame, [T.sheen, T.sheen + 30], [-LS * 1.15, LS * 1.15], EASE.inOut) + 140 * Math.sin((ry * Math.PI) / 180);
	const sheen2 = tween(frame, [T.glint - 8, T.glint + 22], [-LS * 1.15, LS * 1.15], EASE.inOut);
	const ringR = 562 * Q;
	const sparkA = -110 + (frame - T.resolve - 10) * 5.5;
	const sparkOn = tween(frame, [T.resolve + 10, T.resolve + 20], [0, 1]) * tween(frame, [T.fadeOut - 10, T.fadeOut], [1, 0]);
	const ringMask = `radial-gradient(circle at center, transparent ${ringR - 12}px, black ${ringR - 5}px, black ${ringR + 5}px, transparent ${ringR + 12}px)`;
	const logoMask = `url(${staticFile(IMAGES.logo)})`;
	const leaf = (z: number): React.CSSProperties => ({position: 'absolute', inset: 0, transform: `translateZ(${z}px)`});
	return (
		<div style={{position: 'absolute', inset: 0, perspective: 1900, perspectiveOrigin: `${CX}px ${CY}px`}}>
			<div
				style={{
					position: 'absolute',
					left: LX,
					top: LY,
					width: LS,
					height: LS,
					transformStyle: 'preserve-3d',
					transformOrigin: `${OX}px ${OY}px`,
					transform: `scale(${scale}) rotateX(${rx}deg) rotateY(${ry}deg)`,
				}}
			>
				{/* Épaisseur du badge : copies sombres empilées en profondeur */}
				{Array.from({length: DEPTH}, (_, k) => (
					<Img
						key={k}
						src={staticFile(IMAGES.logo)}
						style={{...leaf(-(DEPTH - k) * 2.6), width: LS, height: LS, filter: `brightness(${0.1 + (0.22 * k) / DEPTH}) sepia(0.8) saturate(1.6)`}}
					/>
				))}
				<Img src={staticFile(IMAGES.logo)} style={{...leaf(0), width: LS, height: LS}} />
				{/* Reflets sur le métal (uniquement sur le logo) */}
				<div style={{...leaf(0.6), maskImage: logoMask, WebkitMaskImage: logoMask, maskSize: '100% 100%', WebkitMaskSize: '100% 100%', mixBlendMode: 'screen', overflow: 'hidden'}}>
					{[sheenX, sheen2].map((x, i) => (
						<div
							key={i}
							style={{
								position: 'absolute',
								top: 0,
								left: x,
								width: LS,
								height: LS,
								background: 'linear-gradient(108deg, transparent 37%, rgba(255,236,210,0.12) 45%, rgba(255,250,240,0.8) 50%, rgba(255,236,210,0.12) 55%, transparent 63%)',
								opacity: i ? 0.7 : 1,
							}}
						/>
					))}
				</div>
				{/* Étincelles qui font le tour de l'anneau */}
				<div style={{...leaf(1), filter: 'drop-shadow(0 0 10px rgba(255,140,40,0.95))', opacity: sparkOn}}>
					{[0, 180].map((off) => (
						<div
							key={off}
							style={{
								position: 'absolute',
								left: OX - ringR - 14,
								top: OY - ringR - 14,
								width: (ringR + 14) * 2,
								height: (ringR + 14) * 2,
								borderRadius: '50%',
								background: `conic-gradient(from ${sparkA + off}deg, transparent 0deg, transparent 240deg, rgba(255,120,30,0.05) 248deg, rgba(255,150,50,0.6) 340deg, #FFF3DC 357deg, transparent 360deg)`,
								maskImage: ringMask,
								WebkitMaskImage: ringMask,
								mixBlendMode: 'screen',
							}}
						/>
					))}
				</div>
				{/* Verres du masque à gaz */}
				{eyes > 0 &&
					LOGO.eyes.map((e, j) => {
						const r = LOGO.eyeR * Q * 2.7;
						return (
							<div
								key={j}
								style={{
									...leaf(1.4),
									left: e.x * Q - r,
									top: e.y * Q - r,
									width: r * 2,
									height: r * 2,
									inset: undefined,
									borderRadius: '50%',
									background: 'radial-gradient(circle, rgba(255,248,222,0.98) 0%, rgba(255,190,96,0.78) 22%, rgba(255,110,30,0.35) 46%, transparent 70%)',
									opacity: eyes,
									mixBlendMode: 'screen',
								}}
							/>
						);
					})}
			</div>
		</div>
	);
};

/** Halo lumineux derrière le badge (bloom). */
const Bloom: React.FC = () => {
	const frame = useCurrentFrame();
	const o = 0.28 + 0.18 * beatEnv(frame) + 0.5 * hits(frame);
	return (
		<Img
			src={staticFile(IMAGES.logo)}
			style={{position: 'absolute', left: LX, top: LY, width: LS, height: LS, filter: 'blur(38px) brightness(1.7) saturate(1.4)', opacity: o, mixBlendMode: 'screen', scale: '1.04'}}
		/>
	);
};

const Shock: React.FC<{at: number; strength?: number}> = ({at, strength = 1}) => {
	const frame = useCurrentFrame();
	const t = frame - at;
	if (t < 0 || t > 28) return null;
	const r = tween(t, [0, 28], [R, 1500], EXPO);
	const a = tween(t, [0, 28], [0.9, 0]) * strength;
	return (
		<div
			style={{
				position: 'absolute',
				left: CX - r,
				top: CY - r,
				width: r * 2,
				height: r * 2,
				borderRadius: '50%',
				border: `${tween(t, [0, 28], [20, 1.5])}px solid rgba(255,200,140,${a})`,
				boxShadow: `0 0 80px rgba(255,120,30,${a}), inset 0 0 80px rgba(255,120,30,${a * 0.7})`,
				mixBlendMode: 'screen',
			}}
		/>
	);
};

/** Éclat en étoile sur l'anneau. */
const Glint: React.FC = () => {
	const frame = useCurrentFrame();
	const p = pulse(frame, T.glint, T.glint + 6, T.glint + 22);
	if (p <= 0) return null;
	const a = (-42 * Math.PI) / 180;
	const x = CX + Math.cos(a) * (R - 4);
	const y = CY + Math.sin(a) * (R - 4);
	const L = 260 * p;
	return (
		<div style={{position: 'absolute', left: x, top: y, rotate: `${(frame - T.glint) * 1.5}deg`, mixBlendMode: 'screen'}}>
			<div style={{position: 'absolute', left: -L, top: -1.5, width: L * 2, height: 3, background: 'linear-gradient(90deg, transparent, #FFF6E6, transparent)'}} />
			<div style={{position: 'absolute', left: -1.5, top: -L * 0.7, width: 3, height: L * 1.4, background: 'linear-gradient(180deg, transparent, #FFF6E6, transparent)'}} />
			<div style={{position: 'absolute', left: -40 * p, top: -40 * p, width: 80 * p, height: 80 * p, borderRadius: '50%', background: 'radial-gradient(circle, #FFFFFF 0%, rgba(255,200,120,0.6) 30%, transparent 70%)'}} />
		</div>
	);
};

/** Slogan qui se décode + filets + repères dans les coins. */
const Tagline: React.FC = () => {
	const frame = useCurrentFrame();
	if (frame < T.tagline - 2) return null;
	const lines = tween(frame, [T.tagline + 18, T.tagline + 40], [0, 210], EXPO);
	const glow = 0.4 * hits(frame);
	const starts = [T.tagline, T.tagline + 8, T.tagline + 17];
	const corners = tween(frame, [T.tagline + 6, T.tagline + 20], [0, 1]);
	const label: React.CSSProperties = {position: 'absolute', fontFamily: FONTS.mono, fontWeight: 500, fontSize: 15, letterSpacing: '0.32em', color: 'rgba(242,236,226,0.55)'};
	const corner = (x: number, y: number, sx: number, sy: number) => (
		<div
			style={{
				position: 'absolute',
				left: sx > 0 ? x : x - 26,
				top: sy > 0 ? y : y - 26,
				width: 26,
				height: 26,
				borderLeft: sx > 0 ? '1.5px solid rgba(242,236,226,0.45)' : undefined,
				borderRight: sx < 0 ? '1.5px solid rgba(242,236,226,0.45)' : undefined,
				borderTop: sy > 0 ? '1.5px solid rgba(242,236,226,0.45)' : undefined,
				borderBottom: sy < 0 ? '1.5px solid rgba(242,236,226,0.45)' : undefined,
			}}
		/>
	);
	return (
		<AbsoluteFill>
			<div style={{position: 'absolute', left: 0, right: 0, top: 902, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 26}}>
				<div style={{width: lines, height: 2, background: `linear-gradient(90deg, rgba(255,122,26,0), ${COLORS.orange})`, boxShadow: `0 0 10px ${COLORS.orange}`}} />
				{TAGLINE.map((w, j) => (
					<React.Fragment key={w}>
						{j > 0 && (
							<div
								style={{
									width: 9,
									height: 9,
									rotate: '45deg',
									background: COLORS.orange,
									boxShadow: `0 0 12px ${COLORS.orange}`,
									opacity: tween(frame, [starts[j], starts[j] + 4], [0, 1]),
								}}
							/>
						)}
						<Decode
							text={w}
							start={starts[j]}
							perChar={1}
							scramble={6}
							charWidth={44}
							style={{
								fontFamily: FONTS.condensed,
								fontWeight: 700,
								fontSize: 50,
								color: COLORS.bone,
								textShadow: `0 0 ${16 + 30 * glow}px rgba(255,122,26,${0.45 + glow}), 0 2px 8px rgba(0,0,0,0.9)`,
							}}
						/>
					</React.Fragment>
				))}
				<div style={{width: lines, height: 2, background: `linear-gradient(270deg, rgba(255,122,26,0), ${COLORS.orange})`, boxShadow: `0 0 10px ${COLORS.orange}`}} />
			</div>
			<AbsoluteFill style={{opacity: corners}}>
				{corner(56, 56, 1, 1)}
				{corner(W - 56, 56, -1, 1)}
				{corner(56, H - 56, 1, -1)}
				{corner(W - 56, H - 56, -1, -1)}
				<div style={{...label, left: 96, top: 60}}>{CHANNEL}</div>
				<div style={{...label, right: 96, top: 60}}>{LABEL}</div>
				<div style={{...label, left: 96, bottom: 60}}>{COORDS}</div>
				<div style={{...label, right: 96, bottom: 60}}>EXPLORATION URBAINE</div>
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

/* ───────────── Acte logo ───────────── */

export const LogoAct: React.FC = () => {
	const frame = useCurrentFrame();
	if (frame < T.white - 2) return null;
	const resolved = frame >= T.resolve;
	const spinning = frame >= T.iris[0] && frame < T.locks[3] + 4;
	return (
		<AbsoluteFill style={{overflow: 'hidden'}}>
			<Background />
			<Bloom />
			<Shock at={T.resolve} />
			<Shock at={T.resolve + 6} strength={0.5} />
			<Shock at={T.final} strength={0.8} />
			{resolved ? (
				<Badge />
			) : spinning ? (
				<CameraMotionBlur samples={6} shutterAngle={240}>
					<RingStack />
				</CameraMotionBlur>
			) : (
				<RingStack />
			)}
			<Iris />
			<Glint />
			<Sparks at={T.resolve} x={CX} y={CY} count={110} speed={32} life={46} seed="res" />
			<Sparks at={T.final} x={CX} y={CY} count={70} speed={26} life={40} seed="fin" />
			<DepthParticles seed="l" plane="mid" count={30} opacity={tween(frame, [T.resolve, T.resolve + 20], [0, 1])} warm rise={1.3} />
			<DepthParticles seed="l" plane="near" count={10} opacity={tween(frame, [T.resolve, T.resolve + 30], [0, 1])} warm rise={1.6} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse 52% 14% at 50% 86%, rgba(0,0,0,0.7), transparent 75%)', opacity: tween(frame, [T.tagline - 10, T.tagline + 6], [0, 1])}} />
			<Tagline />
		</AbsoluteFill>
	);
};
