# Maison Flora

Boutique botanique premium en français : roses et plantes de jardin, prix en dinars algériens (DA).

## Technologies

HTML5, CSS3 et JavaScript natif. Sans React, sans framework, sans compilation ni dépendance d’exécution. Photographies et polices hébergées localement : aucune ressource externe nécessaire.

## Démarrer

Ouvrir `index.html` dans un navigateur ou servir le dossier :

```sh
python3 -m http.server 3000 --bind 0.0.0.0
```

Puis ouvrir `http://localhost:3000`.

## Fonctionnalités

- Mise en page responsive, menu mobile, animations respectant les préférences de réduction du mouvement.
- Six références, filtres par catégorie et recherche ignorant la casse et les accents.
- Favoris et panier conservés dans `localStorage` (sans données personnelles).
- Modification des quantités, suppression des articles, calcul du sous-total et seuil de livraison offerte.
- Formulaire avec validation native et téléchargement local d’un récapitulatif `.txt`.
- Tiroir de panier accessible au clavier : focus contenu dans le dialogue, fermeture avec Échap et restauration du focus.
- Formulaire newsletter de démonstration et fenêtre d’informations de livraison.

## Important : démonstration

Maison Flora est une marque de démonstration. Les prix, promotions, engagements commerciaux et informations éditoriales sont illustratifs et doivent être adaptés avant publication commerciale. Aucune commande, adresse e-mail ou information de livraison n’est transmise à un serveur. Aucun paiement n’est effectué. Le récapitulatif est téléchargé sur l’appareil du visiteur ; le panier n’est pas vidé automatiquement.

Pour une vraie activité, connecter un service de commandes et de newsletter, confirmer les zones et tarifs de livraison, remplacer les textes de démonstration et ajouter les mentions légales, conditions de vente et politique de confidentialité applicables.

## Personnaliser

- `app.js` : catalogue `products`, prix, catégories et visuels.
- `styles.css` : palette et typographies dans `:root`, styles et points de rupture.
- `index.html` : textes, navigation et formulaires.
- `assets/` : photographies générées pour cette démo, favicon et polices locales.
- `assets/fonts/` : polices DM Sans et Playfair Display, licences OFL incluses.

## Vérifications réalisées

Tests dans Chromium avec Playwright, aux formats bureau (1440 px) et mobile (390 px) : ajout au panier, modification des quantités, persistance après rechargement, téléchargement du récapitulatif, favoris, filtres, recherche, état vide et menu mobile. Aucune erreur JavaScript, aucune image cassée, aucun débordement horizontal à 390 px. Vérification syntaxique avec `node --check app.js`.
