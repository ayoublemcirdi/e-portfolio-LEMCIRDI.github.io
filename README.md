# Portfolio — Ayoub Lemcirdi

Site statique (HTML, CSS, JavaScript sans framework ni build), publié avec GitHub Pages :
https://ayoublemcirdi.github.io/e-portfolio-LEMCIRDI.github.io/

## Structure

```
index.html                 Toutes les pages (accueil, projets, à propos, parcours, compétences, contact), affichées une à la fois
atelier.html               Espace de notes privé (non référencé, noindex)
EPORTFOLIO-OUVRIR.html     Redirection vers index.html (ancien lien conservé)
video-config.js            Source de la vidéo de présentation (YouTube ou MP4)
contact-config.js          Clé Web3Forms du formulaire de contact
assets/css/main.css        Tous les styles (variables de couleurs, typo, espacements en haut du fichier)
assets/js/i18n.js          Traductions françaises + textes générés par le JavaScript (FR/EN)
assets/js/projects.js      Données des projets (cartes + fiches détaillées)
assets/js/demos.js         Démos interactives des projets (capteur Faraday, pile, matrice)
assets/js/field.js         Fond animé (fibres optiques en WebGL), image fixe si l’appareil est lent
assets/js/art.js           Illustrations animées des trois projets sur l’accueil
assets/js/main.js          Langue, menu, changement de page, fiches projet, frise, ballon, vidéo, formulaire
assets/docs/               CV FR/EN et rapport TIPE (PDF)
assets/img/, assets/fonts/ Portrait, figure TIPE, favicon, polices auto-hébergées
```

## Modifier le contenu

- **Texte anglais** : directement dans `index.html`.
- **Texte français** : dans `assets/js/i18n.js` (`STATIC_FR`), même clé que l’attribut `data-i18n` de l’élément.
- **Ajouter un projet** : ajouter un objet dans `assets/js/projects.js`. Catégories : `prog`, `ai`, `math`, `eng`.
  Un champ à `null` (difficultés, résultats, lien GitHub) s’affiche comme `[À compléter]`.
  Le champ `demo` est facultatif : il nomme une fonction de `assets/js/demos.js`.
- **Couleurs** : changer `--accent` en haut de `assets/css/main.css` recolore les boutons et les accents ; le fond animé se règle dans `assets/js/field.js`.
- **CV** : remplacer les PDF dans `assets/docs/` en gardant les mêmes noms.
- **Vidéo** : modifier `video-config.js`.
- **Formulaire de contact** : les messages passent par [Web3Forms](https://web3forms.com) et arrivent à l’adresse liée à la clé de `contact-config.js`.
  Pour changer d’adresse, créer une autre clé et la coller dans ce fichier. Offre gratuite : 250 messages par mois.

Les informations manquantes sont repérables avec la classe `todo` (rechercher `todo` ou `À compléter`).

## Langue

Ordre de détection : paramètre `?lang=fr|en`, choix mémorisé, langue du navigateur.
Les anciens liens (`#/fr/projects`, `#/en/tipe-project`, …) restent valides.

## Tester en local

```
python3 -m http.server 8000
```
puis ouvrir http://localhost:8000.
