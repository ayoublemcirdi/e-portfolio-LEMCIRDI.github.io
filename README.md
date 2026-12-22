# Portfolio — Ayoub Lemcirdi

Site statique (HTML, CSS, JavaScript sans framework ni build), publié avec GitHub Pages :
https://ayoublemcirdi.github.io/e-portfolio-LEMCIRDI.github.io/

## Structure

```
index.html                 Page unique : accueil, projets, à propos, parcours, compétences, vidéo, contact
atelier.html               Espace de notes privé (non référencé, noindex)
EPORTFOLIO-OUVRIR.html     Redirection vers index.html (ancien lien conservé)
video-config.js            Source de la vidéo de présentation (YouTube ou MP4)
assets/css/main.css        Tous les styles (variables de couleurs, typo, espacements en haut du fichier)
assets/js/i18n.js          Traductions françaises + textes générés par le JavaScript (FR/EN)
assets/js/projects.js      Données des projets (cartes + fiches détaillées)
assets/js/demos.js         Démos interactives des projets (capteur Faraday, pile, matrice)
assets/js/string.js        Bord ondulant entre les sections (corde vibrante)
assets/js/main.js          Langue, menu, filtres, fiches projet, frise, ballon, vidéo, formulaire
assets/docs/               CV FR/EN et rapport TIPE (PDF)
assets/img/, assets/fonts/ Portrait, figure TIPE, favicon, polices auto-hébergées
```

## Modifier le contenu

- **Texte anglais** : directement dans `index.html`.
- **Texte français** : dans `assets/js/i18n.js` (`STATIC_FR`), même clé que l’attribut `data-i18n` de l’élément.
- **Ajouter un projet** : ajouter un objet dans `assets/js/projects.js`. Catégories : `prog`, `ai`, `math`, `eng`.
  Un champ à `null` (difficultés, résultats, lien GitHub) s’affiche comme `[À compléter]`.
  Le filtre d’une catégorie apparaît dès qu’un projet l’utilise (aucun projet `ai` pour l’instant).
  Le champ `demo` est facultatif : il nomme une fonction de `assets/js/demos.js`.
- **CV** : remplacer les PDF dans `assets/docs/` en gardant les mêmes noms.
- **Vidéo** : modifier `video-config.js`.

Les informations manquantes sont repérables avec la classe `todo` (rechercher `todo` ou `À compléter`).

## Langue

Ordre de détection : paramètre `?lang=fr|en`, choix mémorisé, langue du navigateur.
Les anciens liens (`#/fr/projects`, `#/en/tipe-project`, …) restent valides.

## Tester en local

```
python3 -m http.server 8000
```
puis ouvrir http://localhost:8000.
