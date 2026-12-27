# Portfolio d'Emrah Oztek

Un petit jeu dans le navigateur : un touriste extraterrestre visite une planète où chaque lieu est une étape de mon parcours, dans l’ordre. Deux lunes se rejoignent en OVNI (projets personnels, premiers essais), et un astronaute perdu traverse l’écran.

```
npm install
npm run dev
npm run build
```

## Où se trouve quoi

- `src/content.js` : tous les textes, en français et en anglais.
- `src/game/createGame.js` : le jeu (marche, vol, caméra, lieux, animations). Les lieux sont dans `PLACES`.
- `src/game/planets.js` : relief, couleurs et végétation des planètes.
- `src/game/toon.js` : le rendu dessiné (aplats et contours).
- `src/components/` : l'interface (menu, fiche, contact).
- `blender/monde.py` : tous les modèles 3D, décrits en Python pour Blender.

## Modifier un modèle

```
blender -b --factory-startup -P blender/monde.py -- brut.glb
npx @gltf-transform/cli meshopt brut.glb public/media/monde.glb
```

## Variables d'environnement

`VITE_APP_EMAILJS_SERVICE_ID`, `VITE_APP_EMAILJS_TEMPLATE_ID`, `VITE_APP_EMAILJS_PUBLIC_KEY`
