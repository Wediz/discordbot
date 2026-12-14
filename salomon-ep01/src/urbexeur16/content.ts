/**
 * ─── INTRO « URBEXEUR DU 16 » : FICHIER À MODIFIER ─────────────────────
 * YouTube 16:9 (1920×1080), 30 images/s, 11 s.
 * Musique à 120 BPM → 1 temps = 15 images. Les coupes tombent sur les temps.
 * Si tu changes un moment (T), mets la même valeur en haut de
 * scripts/urbexeur16_audio.py puis relance `npm run audio:urbexeur16`.
 */

export const BEAT = 15;
export const DURATION = 330;

/** Les trois mots, dans l'ordre, et où la photo zoome pour chacun. */
export const WORDS: {text: string; focus: {x: number; y: number}; zoom: [number, number]}[] = [
	// focus = point de la photo d'origine (941 × 1672) placé au centre du cadre ;
	// zoom = début → fin (1 = photo entière ; au-delà de 1,7 l'image devient floue).
	{text: 'EXPLORE', focus: {x: 470, y: 836}, zoom: [1.0, 1.06]},
	{text: 'DÉCOUVRE', focus: {x: 600, y: 610}, zoom: [1.45, 1.55]},
	{text: 'PARTAGE', focus: {x: 545, y: 470}, zoom: [1.7, 2.3]},
];

/** Phrase sous le logo (reprend les trois mots). */
export const TAGLINE = ['EXPLORE', 'DÉCOUVRE', 'PARTAGE'];

/** Petite ligne « caméra » en bas à gauche de l'ouverture. */
export const HUD_PLACE = 'CHARENTE · 16';

/** Moments clés (en images, 30 = 1 s). */
export const T = {
	lampFlicker: 8, // la lampe frontale grésille
	lampOn: 22, // elle s'allume vraiment
	words: [45, 90, 135], // EXPLORE, DÉCOUVRE, PARTAGE (sur les temps)
	flareStart: 156, // la lampe s'emballe
	flash: 180, // flash blanc → le logo apparaît
	eyes: 196, // les verres du masque s'allument
	sheen: 212, // reflet sur le logo
	tagline: [225, 240, 255], // les trois mots sous le logo
	final: 270, // dernier impact
	fadeOut: 312,
};

export const IMAGES = {
	logo: 'assets/urbexeur16/logo.png',
	photo: 'assets/urbexeur16/photo-hd.jpg',
	blur: 'assets/urbexeur16/photo-blur.jpg',
	smoke: 'assets/ragnar/smoke.jpg',
};

/** Photo d'origine (pixels) et position de la lampe frontale dedans. */
export const PHOTO = {w: 941, h: 1672, lamp: {x: 631, y: 410}};

/** Logo d'origine (pixels) : centre et rayon du cercle, verres du masque à gaz. */
export const LOGO = {size: 1254, circle: {x: 627, y: 652, r: 590}, eyes: [{x: 487, y: 250}, {x: 773, y: 250}], eyeR: 46};

export const COLORS = {
	bg: '#050506',
	orange: '#FF7A1A',
	ember: '#FF9A3C',
	gold: '#FFC46B',
	bone: '#F2ECE2',
	steel: '#C9CED4',
	rec: '#FF3B30',
};
