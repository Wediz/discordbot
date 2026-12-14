# Urbex France — Présentation Matériel EP.01 · Salomon Speed Assault 2

Présentation verticale d'environ 60 s (1080 × 1920, 30 images/s, MP4 H.264 + son AAC) faite avec Remotion :
voix off, sous-titres, musique et bruitages originaux, 6 caractéristiques utiles en urbex.

- **Vidéo finale** : `out/urbex-presentation-materiel-ep01.mp4`
- **Captures de contrôle** : `stills/` (une ou plusieurs par séquence)

## Déroulé

| Séquence | Contenu | Fichier |
|---|---|---|
| Intro | Logo, PRÉSENTATION MATÉRIEL, ÉPISODE 01 | `src/scenes/Intro.tsx` |
| Révélation | Profil sorti de l'ombre, puis 3/4 avec le titre | `src/scenes/ProductReveal.tsx` |
| Caractéristiques | Accroche, amorti, anti-débris, laçage, discrétion, légèreté | `src/scenes/Details.tsx` |
| Hero shot | SPEED ASSAULT 2 | `src/scenes/Hero.tsx` |
| Outro | Logo, EP. 01, urbex-france.com | `src/scenes/Outro.tsx` |

Les durées ne sont pas fixées à la main : chaque séquence dure le temps de sa phrase
de voix off, arrondi au temps de la musique (100 BPM), pour que les coupes tombent en rythme.

## Caractéristiques citées (fiche officielle Salomon)

- Semelle **Mud Contagrip** : crampons profonds à arêtes vives, pour sols meubles et boueux.
- Semelle intermédiaire **EnergyCell** (mousse EVA qui amortit les chocs), **drop 4 mm** (26/22 mm).
- **Languette à soufflet** et **mesh anti-débris**.
- Laçage **Quicklace** avec poche de rangement du lacet.
- Matériaux **non réfléchissants**.
- Environ **320 g** la chaussure (version standard), **tige mi-montante**.

Si une info change (autre version, Gore-Tex…), corrige le texte de la voix
(`voiceover/script.json`) et les étiquettes (`src/content.ts` → `FEATURES`).

## Installation (une seule fois)

Il faut [Node.js](https://nodejs.org) (version 18 ou plus). Dans ce dossier :

```bash
npm install
```

## Voir et retoucher la vidéo

```bash
npm run studio
```

Le navigateur s'ouvre sur Remotion Studio. La composition **SpeedAssault2** est la pub complète ;
le dossier **Sequences** permet de voir chaque séquence séparément.

## Son : voix off, musique, bruitages

Il faut Python 3 avec `numpy` et `scipy` (`pip install numpy scipy piper-tts`).

1. **Voix off** : `npm run voice`. Elle est générée avec Piper, une synthèse vocale gratuite qui
   fonctionne sans connexion ; voix française d'homme `fr_FR-tom-medium`. Le modèle se télécharge
   une fois depuis huggingface.co. Les pistes arrivent dans `public/audio/vo/`.
   Pour mettre **ta propre voix**, enregistre une piste par séquence et nomme-la comme son `id`
   (`intro.wav`, `reveal.wav`, `grip.wav`…) dans `public/audio/vo/`.
2. **Montage + musique + bruitages** : `npm run audio`. Recalcule les durées d'après la voix, puis
   recompose la musique et les bruitages pour qu'ils tombent pile sur les coupes.
   Tant qu'il n'y a pas de voix, la durée est estimée d'après la longueur du texte.
3. Volumes : `src/content.ts` → `VOLUME` (voix, musique, bruitages).

La musique et les bruitages sont fabriqués par le script (synthèse) : aucun son externe, aucun droit à payer.

## Exporter le MP4

```bash
npm run render
```

Le fichier sort dans `out/urbex-presentation-materiel-ep01.mp4`, avec un son normalisé à −14 LUFS,
le niveau standard des réseaux sociaux.
Si Remotion ne parvient pas à télécharger son navigateur, indique un Chrome local :
`REMOTION_BROWSER=/chemin/vers/chrome npm run render`.

Captures de contrôle : `npm run stills` (ou `node scripts/stills.mjs 120 300` pour des images précises).

## Modifier les textes, les images et la durée

- **Voix off et sous-titres** : `voiceover/script.json` (`say` = ce qui est prononcé,
  `caption` = sous-titre affiché). Ensuite : `npm run voice` puis `npm run audio`.
- **Textes à l'écran** : `src/content.ts` → `TEXTS`.
- **Caractéristiques** : `src/content.ts` → `FEATURES` (titre, données, étiquette, photo,
  cadrage de la caméra `camFrom` → `camTo` en pixels de l'image + zoom, point annoté `target`).
- **Durées** : automatiques. Pour allonger une séquence sans changer le texte, augmente son
  `min` (en images, 30 = 1 s) dans `voiceover/script.json`, puis `npm run audio`.
- **Images** : `src/content.ts` → `IMAGES`. Pour changer de photo, la mettre dans `public/assets/`
  et mettre à jour `src`, `w` et `h` (largeur et hauteur en pixels).

**Couleurs et polices** : `src/theme.ts` (noir, anthracite, blanc cassé, orange signalisation ;
Anton, Barlow Condensed, JetBrains Mono, chargées depuis `public/fonts/`, sans connexion).

## Images utilisées

Uniquement les fichiers fournis, rangés dans `public/assets/source/`.
`npm run assets` (Python 3 + Pillow + NumPy) les prépare, sans rien inventer :

- `logo-urbex-france.png` : logo extrait du visuel fourni (fond rendu transparent) ;
- `shoe-side-cut.png`, `shoe-34-cut.png` : photos produit avec le fond blanc retiré ;
- `hero-scene.jpg` : scène du visuel fourni, recadrée sans ses textes ;
- `ambience-blur.jpg` : la même scène floutée, pour les fonds.

Aucune vidéo, musique ou image externe, aucune API payante.

---

# Intro Urbex-France.com (22 s, YouTube 16:9 — 1920×1080)

Composition **IntroUrbexFrance** (même projet). Vidéo : `out/intro-urbex-france.mp4`.

| Temps | Contenu |
|---|---|
| 0 → 3,6 s | Avertissement : lumière qui grésille, ruban de signalisation, « L'URBEX EST UNE PRATIQUE DANGEREUSE » |
| 3,6 → 8,4 s | 4 risques en coupes rapides : bâtiments instables, sols qui cèdent, propriétés privées, obscurité |
| 8,4 → 12 s | Le code de l'explorateur : jamais seul, jamais d'effraction, ne prends que des photos |
| 12 → 15,6 s | Noir total, une lampe torche cherche… et révèle le logo |
| 15,6 → 21,6 s | URBEX-FRANCE.COM, la communauté, ce qu'on trouve sur le site, « REJOINS LA COMMUNAUTÉ » |

- **Textes, images, rythme** : `src/intro-urbex/content.ts`.
- **Logo officiel** : déposer le fichier dans `public/assets/brand/source/logo-urbex-fr.png`, puis
  `npm run assets:intro` (retire le fond blanc autour du badge rond).
- **Son** (musique + bruitages synthétisés) : `npm run audio:intro` → `public/audio/intro-urbex.wav`.
  Si tu changes le nombre de risques ou de règles, mets les mêmes nombres en haut de `scripts/intro_audio.py`.
- **Export** : `npm run render:intro`.
- **Fond** : un seul décor « lieu abandonné » (mur de béton sali, fissures, coulures), généré par
  `python3 scripts/make_wall.py` → `public/assets/urbex/wall.jpg`. Aucune photo externe.
  Le mur est éclairé par une lampe torche animée, avec de la poussière en suspension.

---

# Outro / écran de fin YouTube (15 s, 1920×1080)

Composition **OutroUrbexFrance**. Vidéo : `out/outro-urbex-france.mp4`.

- « MERCI D'AVOIR REGARDÉ », **ABONNE-TOI**, ton logo entouré d'un cercle orange qui tourne.
- Un curseur clique sur **S'ABONNER**, qui devient **ABONNÉ ✓**, la cloche sonne, puis
  « ACTIVE LA CLOCHE POUR NE RIEN RATER ».
- À droite, deux cadres **VIDÉO SUIVANTE** / **À VOIR AUSSI**, et en bas URBEX-FRANCE.COM.

**Dans YouTube Studio** (Éditer la vidéo → Écran de fin) : pose l'élément *S'abonner* sur le logo
et deux éléments *Vidéo* sur les cadres de droite, sur les 15 dernières secondes.

- **Textes** : en haut de `src/outro-urbex/OutroUrbex.tsx` (`OUTRO`).
- **Son** : `npm run audio:outro` · **Export** : `npm run render:outro`.

---

# HUD Urbex (à superposer sur tes vidéos, 1920×1080, fond transparent)

Compositions **HudUrbex** (transparent) et **HudApercu** (le même sur un fond, pour voir le rendu).

**Ce qu'il affiche** : REC + compteur, lieu, heure qui défile, jauge **PEUR** (devient rouge et
tremble au-dessus de 70 %, les bords de l'écran rougissent), **STRESS** (cœur qui bat + électrocardiogramme
au rythme des BPM), **BATTERIE** de la lampe (clignote en rouge sous 20 %), et des **alertes** au centre.

## Le modifier

Tout se règle dans `src/hud/config.ts`, ou sans toucher au code dans **Remotion Studio**
(`npm run studio` → dossier HUD → *HudUrbex* → panneau **Props** à droite) :

- `dureeSecondes` : durée du HUD (mets la durée de ta vidéo) ;
- `lieu`, `sousTitreLieu`, `heureDepart` (ex. `"02:47"`) ;
- `peur` (0–100), `stress` (BPM), `batterie` (0–100) : listes de points `{t: seconde, v: valeur}`.
  Ex. un sursaut à 12 s : `{t: 11, v: 20}, {t: 12, v: 90}` ;
- `alertes` : `{t: 12, duree: 3, texte: "BRUIT SUSPECT"}` ;
- `afficher` : coche/décoche chaque élément (REC, heure, lieu, jauges, effet de peur).

## L'exporter

- `npm run render:hud` → `out/hud-urbex-transparent.mov` (ProRes 4444 avec transparence :
  Premiere Pro, DaVinci Resolve, Final Cut, After Effects) ;
- `npm run render:hud-webm` → `out/hud-urbex-transparent.webm` (plus léger, transparence VP9) ;
- `npm run render:hud-apercu` → `out/hud-urbex-apercu.mp4` (aperçu sur fond).

Dans ton logiciel : place le fichier transparent **sur une piste au-dessus** de ta vidéo.

---

# Intro ALPHA RAGNAR (15 s, YouTube 16:9 — 1920×1080)

Composition **IntroAlphaRagnar**. Vidéo : `out/intro-alpha-ragnar.mp4`.
Univers « forge nordique » : runes, lave, éclair, métal forgé — volontairement différent de l'intro Urbex France.

| Temps | Contenu |
|---|---|
| 0 → 2 s | Noir, bandes cinéma, battements de cœur, la rune ᚱ couve dans l'ombre, braises |
| 1 → 5 s | Fissures de lave depuis l'emblème, l'anneau des 24 runes se dessine, tambours qui accélèrent, « LIEUX OUBLIÉS / TERRES INTERDITES / SANS PEUR » |
| 5 s | **ÉCLAIR** sur l'emblème : flash, onde de choc, gerbe d'étincelles, les bandes s'ouvrent, tonnerre + cor |
| 5,6 → 9 s | **ALPHA RAGNAR** forgé lettre par lettre (métal incandescent qui refroidit, enclume à chaque lettre) |
| 8,2 → 9 s | Reflet sur le métal, coup de lame doré qui révèle **URBEX** |
| 10 → 15 s | Tambours de guerre, éclair lointain, impact final, fondu au noir |

- **Textes, logo, rythme** : `src/alpha-ragnar/content.ts`.
- **Logo** : déposer le fichier dans `public/assets/ragnar/` et renseigner `LOGO = {src: 'assets/ragnar/…png'}`
  (sinon l'emblème est la rune ᚱ, « Raidho » = le voyage).
- **Son** : `npm run audio:ragnar` · **Éléments générés** (fumée, fissures) : `npm run assets:ragnar` ·
  **Export** : `npm run render:ragnar`.

---

# INNA SHOP — Fidélité & Parrainage (40 s, vertical 1080×1920)

Composition **InnaFideliteParrainage**. Vidéo : `out/inna-fidelite-parrainage.mp4` (stories, Reels, TikTok).

| Temps | Contenu |
|---|---|
| 0 → 6 s | Logo INNA SHOP, « Nouveau », *Fidélité* écrit à la main avec reflet doré |
| 6 → 14 s | Gagne des points : pièce qui tourne, 1 € = 1 point, bonus Inscription +10, Instagram +20, TikTok +20, Anniversaire +40 |
| 14 → 20 s | Transforme-les en réductions : tickets 500 points = 5 €, 1000 points = 12 € |
| 20 → 34 s | **Parraine tes copines** : Toi ♥ Ta copine, lien de parrainage + « Partager », cartes **-10 %** pour elle et **5 € offerts** pour toi, confettis |
| 34 → 40 s | Rendez-vous sur inna-shops.com, doigt qui appuie sur le bouton ✦ FIDÉLITÉ ✦ |

- **Textes et chiffres** : `src/inna/content.ts` (repris du programme Smile du site).
- **Logo** : `public/assets/inna/logo-inna-shop.png` (extrait d'une capture ; remplaçable par le fichier d'origine).
- **Musique + bruitages** (synthèse) : `npm run audio:inna` · **Export** : `npm run render:inna`.

Vitesse : `SLOW` dans `src/inna/content.ts` (2 = lent, 40 s ; 1 = rapide, 20 s), même valeur en haut de `scripts/inna_audio.py`.

---

# Animation « J'aime / Abonne-toi / Cloche » (7 s, 1920×1080, fond transparent)

Compositions **AbonneUrbexFrance** et **AbonneAlphaRagnar** (transparentes), **AbonneApercu…** (sur fond).
Un bandeau apparaît en bas à gauche (avatar + nom de la chaîne), un curseur clique sur J'aime,
S'abonner (→ Abonné ✓) puis la cloche, « Merci pour le soutien ! ♥ », et le bandeau repart. Avec les sons.

- **Fichiers** : `out/abonne-<chaîne>-transparent.mov` (ProRes 4444, pour DaVinci / Premiere),
  `…-transparent.webm` (plus léger), `…-apercu.mp4`.
- **Nom, sous-titre, avatar, couleur** : dans `src/Root.tsx` (props des compositions Abonne…).
- **Export** : `npm run render:abonne-urbex-france` / `npm run render:abonne-alpha-ragnar` · **Sons** : `npm run audio:abonne`.

**Dans DaVinci** : glisse le `.mov` sur une piste au-dessus de ta vidéo, au moment voulu
(souvent vers 30 s – 1 min, puis à la fin). Si le fond apparaît noir : clic droit sur le clip dans
le Media Pool → Clip Attributes → Alpha Mode : Straight.

---

# Intro URBEXEUR DU 16 (11 s, YouTube 16:9 — 1920×1080)

Composition **IntroUrbexeurDu16**. Vidéo : `out/intro-urbexeur-du-16.mp4`.
Faite avec ton logo et ta photo, tels quels (rangés dans `public/assets/urbexeur16/source/`).

| Temps | Contenu |
|---|---|
| 0 → 1,5 s | Noir, viseur de caméra (REC, minutage). Ta lampe frontale grésille, s'allume et te révèle ; « CHARENTE · 16 » s'écrit en bas |
| 1,5 → 3 s | Le viseur se range à droite : **EXPLORE** (bruit de déclencheur + tambour) |
| 3 → 4,5 s | **DÉCOUVRE** : zoom vers toi et les fenêtres |
| 4,5 → 6 s | **PARTAGE** : la caméra glisse vers ta lampe, qui s'emballe jusqu'à l'éblouissement |
| 6 s | Flash blanc, gros impact : ton **logo** surgit, onde de choc, gerbe d'étincelles |
| 6,5 → 9 s | Les verres du masque à gaz s'allument, des étincelles font le tour de l'anneau, reflet sur le métal |
| 7,5 → 8,5 s | **EXPLORE · DÉCOUVRE · PARTAGE** apparaît sous le logo, un mot par temps |
| 9 → 11 s | Dernier impact, braises, fondu au noir |

- **Textes, zooms, rythme** : `src/urbexeur16/content.ts` (`WORDS`, `TAGLINE`, `HUD_PLACE`, `T`).
- **Images** : `npm run assets:urbexeur16` (Python 3 + Pillow + NumPy) prépare, depuis `source/` :
  le logo détouré (`logo.png`), la photo agrandie (`photo-hd.jpg`) et le fond flouté (`photo-blur.jpg`).
  Pour changer de photo, remplace `source/photo-urbexeur.png`, relance la commande, puis indique
  la position de la lampe frontale dans `PHOTO.lamp` (`content.ts`).
- **Son** (musique + bruitages synthétisés, sans droits) : `npm run audio:urbexeur16` → `public/audio/urbexeur16.wav`.
  Si tu changes un moment dans `T`, mets la même valeur en haut de `scripts/urbexeur16_audio.py`.
- **Export** : `npm run render:urbexeur16` (son normalisé à −14 LUFS, le niveau de YouTube).

---

# Intro PREMIUM URBEXEUR DU 16 (14 s, YouTube 16:9 — 1920×1080)

Composition **IntroUrbexeurDu16Premium**. Vidéo : `out/intro-urbexeur-du-16-premium.mp4`.
Version « motion design » de l'intro, avec ta photo détourée et ton logo.

| Temps | Contenu |
|---|---|
| 0 → 1 s | Noir, grondement de hangar. Un trait de lumière traverse l'écran, puis le cadre cinéma (2,39:1) s'ouvre |
| 1 → 3 s | Tu es en silhouette devant les fenêtres (rayons de lumière, poussière). Les coordonnées se décodent en bas à gauche. Ta lampe grésille puis s'allume : reflet d'objectif |
| 3 s | La caméra recule d'un coup : **EXPLORE** monte lettre par lettre, *derrière toi* |
| 4,8 s | **DÉCOUVRE** se dessine en contour, puis se remplit de lumière (travelling latéral) |
| 6,6 s | **PARTAGE** claque en orange, puis la caméra plonge dans ta lampe jusqu'à l'éblouissement |
| 7,8 s | Un diaphragme d'objectif (bague gravée « URBEXEUR DU 16 ») s'ouvre sur ton logo flou |
| 8,9 → 9,5 s | Les 4 anneaux du logo tournent et se verrouillent un par un, la mise au point se fait |
| 9,6 s | IMPACT : onde de choc, étincelles, le badge devient un objet en relief qui pivote |
| 10 → 12 s | Les verres du masque s'allument, étincelles autour de l'anneau, reflets sur le métal, slogan qui se décode |
| 12 → 14 s | Dernier impact, éclat d'étoile, fondu au noir |

- **Textes et rythme** : `src/urbexeur16-premium/content.ts` (`WORDS`, `TAGLINE`, `LABEL`, `COORDS`, `T`).
- **Calques photo** : `npm run assets:urbexeur16-premium` (Python : `pip install rembg onnxruntime opencv-python-headless`).
  Il détoure la photo (`person.webp`) et fabrique le décor seul (`plate.jpg`) pour glisser les mots
  entre les deux. Le modèle de détourage gratuit se télécharge une fois depuis GitHub.
- **Son** (100 % synthèse, sans droits) : `npm run audio:urbexeur16-premium`.
  Si tu changes un moment dans `T`, mets la même valeur en haut de `scripts/urbexeur16_premium_audio.py`.
- **Export** : `npm run render:urbexeur16-premium` (son normalisé à −14 LUFS).
