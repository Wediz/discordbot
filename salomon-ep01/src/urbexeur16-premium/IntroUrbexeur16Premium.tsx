import {Audio} from '@remotion/media';
import React from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {EASE, pulse, tween} from '../anim';
import {Grain} from '../components/Grain';
import {DURATION, T} from './content';
import {SvgFilters} from './fx';
import {LogoAct} from './LogoAct';
import {PhotoAct} from './PhotoAct';

/**
 * Intro PREMIUM « URBEXEUR DU 16 » (14 s, 1920×1080).
 * 1. Ouverture cinéma : trait de lumière, cadre 2,39:1, ta lampe frontale s'allume (reflet d'objectif).
 * 2. EXPLORE / DÉCOUVRE / PARTAGE en lettres géantes, glissées entre le décor et toi.
 * 3. La caméra fonce dans la lampe → éblouissement → diaphragme d'objectif qui s'ouvre.
 * 4. Les anneaux du logo tournent et se verrouillent (mise au point) → impact → badge en relief.
 * 5. Slogan qui se décode, dernier impact, éclat d'étoile, fondu.
 */
export const IntroUrbexeur16Premium: React.FC = () => {
	const frame = useCurrentFrame();
	const white =
		frame < T.white
			? tween(frame, [T.white - 8, T.white], [0, 1], EASE.in) ** 1.6
			: tween(frame, [T.white, T.white + 12], [1, 0], EASE.soft) + 0.55 * pulse(frame, T.resolve - 1, T.resolve, T.resolve + 9) + 0.22 * pulse(frame, T.final - 1, T.final, T.final + 8);
	const fade = tween(frame, [T.fadeOut, DURATION], [0, 1], EASE.in);
	return (
		<AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
			<SvgFilters />
			<LogoAct />
			<PhotoAct />
			<AbsoluteFill style={{background: '#FFF5E8', opacity: Math.min(1, white), pointerEvents: 'none'}} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse 78% 72% at 50% 46%, transparent 55%, rgba(0,0,0,0.6) 100%)', pointerEvents: 'none'}} />
			<Grain opacity={0.07} />
			<AbsoluteFill style={{background: '#000', opacity: fade}} />
			<Audio name="Musique + sound design" src={staticFile('audio/urbexeur16-premium.wav')} />
		</AbsoluteFill>
	);
};
