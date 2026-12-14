/**
 * ─── INTRO PREMIUM « URBEXEUR DU 16 » : FICHIER À MODIFIER ─────────────
 * YouTube 16:9 (1920×1080), 30 images/s, 14 s.
 * Musique à 100 BPM → 1 temps = 18 images. Les moments forts tombent sur les temps.
 * Si tu changes un moment (T), mets la même valeur en haut de
 * scripts/urbexeur16_premium_audio.py puis relance `npm run audio:urbexeur16-premium`.
 */

export const BEAT = 18;
export const DURATION = 420;

/** Les trois mots géants, glissés entre le décor et toi. */
export const WORDS = ['EXPLORE', 'DÉCOUVRE', 'PARTAGE'];

/** Slogan final, sous le logo. */
export const TAGLINE = ['EXPLORE', 'DÉCOUVRE', 'PARTAGE'];

/** Petites mentions « carnet de repérage » (ouverture + écran final). */
export const LABEL = 'CHARENTE (16)';
export const COORDS = '45°39′N · 0°09′E'; // Angoulême, préfecture de la Charente
export const CHANNEL = 'URBEXEUR DU 16';

/** Moments clés (en images, 30 = 1 s). */
export const T = {
	line: 6, // un trait de lumière traverse le noir
	open: 30, // le cadre cinéma s'ouvre
	decode: 40, // coordonnées qui se décodent
	flicker: 54, // la lampe frontale grésille
	ignite: 72, // elle s'allume : reflet d'objectif
	words: [90, 144, 198], // EXPLORE, DÉCOUVRE, PARTAGE
	push: 206, // la caméra fonce dans la lampe
	white: 234, // éblouissement → diaphragme
	iris: [238, 262] as [number, number], // le diaphragme s'ouvre
	locks: [266, 272, 278, 284], // les anneaux du logo se verrouillent (extérieur → centre)
	resolve: 288, // IMPACT : le logo est net
	eyes: 296, // les verres du masque s'allument
	sheen: 306, // reflet sur le métal
	tagline: 324, // slogan qui se décode
	final: 360, // dernier impact
	glint: 384, // éclat d'étoile sur l'anneau
	fadeOut: 402,
};

export const IMAGES = {
	plate: 'assets/urbexeur16/premium/plate.jpg',
	person: 'assets/urbexeur16/premium/person.webp',
	logo: 'assets/urbexeur16/logo.png',
	smoke: 'assets/ragnar/smoke.jpg',
};

/** Photo d'origine (pixels) : lampe frontale et fenêtres (pour les rayons de lumière). */
export const PHOTO = {
	w: 941,
	h: 1672,
	lamp: {x: 631, y: 410},
	windows: [
		{x: 738, y: 330, w: 62, h: 420},
		{x: 875, y: 380, w: 60, h: 380},
	],
};

/** Logo d'origine (pixels) : cercle, verres du masque, rayons des anneaux qui tournent. */
export const LOGO = {
	size: 1254,
	circle: {x: 627, y: 652, r: 590},
	eyes: [
		{x: 487, y: 250},
		{x: 773, y: 250},
	],
	eyeR: 46,
	rings: [250, 395, 500], // limites entre centre / anneau 1 / anneau 2 / extérieur
	ringOffsets: [-48, 118, -150, 64], // angle de départ (extérieur → centre)
};

export const COLORS = {
	bg: '#040405',
	orange: '#FF7A1A',
	ember: '#FF9A3C',
	gold: '#FFC46B',
	bone: '#F2ECE2',
	ice: '#9CCBFF',
	teal: '#0B3440',
};
