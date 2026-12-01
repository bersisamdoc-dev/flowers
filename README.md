# Maison Flora

Catalogue botanique premium en français : roses et plantes de jardin en Algérie, prix indicatifs en dinars algériens (DA/DZD).

**Site : https://bersisamdoc-dev.github.io/flowers/**

## Technologies et lancement

HTML5, CSS3 et JavaScript natif. Sans React, sans framework, sans compilation ni dépendance d’exécution. Images, polices et scripts hébergés localement.

```sh
python3 -m http.server 3000 --bind 0.0.0.0
```

Ouvrir `http://localhost:3000`. Le catalogue est aussi consultable sans JavaScript. Utiliser un serveur HTTP local pour tester fidèlement CSP, SRI et les ressources.

## Fonctionnalités

- Design responsive, textes lisibles, contrastes améliorés, lien d’évitement et navigation clavier.
- Six fiches directement dans le HTML : catalogue consultable sans JavaScript et indexable.
- Filtres par catégorie/favoris, recherche insensible aux accents, tri par prix/nom et compteur de résultats.
- Fiches de conseils par plante, FAQ et informations de confidentialité.
- Panier/favoris persistants avec validation du stockage, quantités de 1 à 99 et effacement local explicite.
- Panier modal avec focus contenu, arrière-plan inerte, fermeture par Échap et retour du focus.
- Récapitulatif téléchargeable en texte ; aucun paiement ni envoi de commande.
- Images WebP adaptatives, dimensions réservées et chargement différé hors visuel principal.
- Métadonnées SEO/sociales, canonique HTTPS, JSON-LD et sitemap.
- CSP restrictive, empreintes SRI CSS/JS, aucune insertion de HTML dynamique depuis les entrées et aucune ressource tierce.

## Important : démonstration

Maison Flora est une marque de démonstration. Prix, promotions, engagements commerciaux et visuels sont illustratifs. Aucun serveur applicatif, base de données SQL, compte client ou paiement n’existe. Les formulaires ne transmettent rien à un vendeur. Le panier stocke uniquement des identifiants de produit et des quantités ; les favoris stockent des identifiants. Les coordonnées saisies ne sont pas conservées par le code de l’application et sont remises à zéro à la fermeture du panier ou après l’export.

GitHub Pages peut traiter les informations techniques de connexion selon sa politique. La protection contre toutes les attaques ne peut pas être garantie par ce frontend. Les en-têtes HTTP, l’anti-clicjacking, les limites de trafic et la sécurité d’un futur backend nécessitent une configuration adaptée.

**Voir [AUDIT.md](AUDIT.md)** pour les constats, corrections, limites SQL/XSS/CSRF, limites de GitHub Pages, précautions backend et étapes SEO avant une mise en vente réelle.

## Personnaliser

- `index.html` : catalogue (`data-product`, `data-price`, `data-category`), textes, formulaires, SEO et JSON-LD. Le JavaScript lit les fiches HTML : pas de catalogue dupliqué dans le script.
- `app.js` : interactions et règles du panier.
- `styles.css` : palette, typographies, mise en page et responsive.
- `assets/` : images générées de démonstration, WebP en deux tailles, couverture sociale et favicon.
- `assets/fonts/` : DM Sans et Playfair Display, licences OFL incluses.
- `sitemap.xml` : URL canonique à soumettre manuellement dans Search Console après vérification de la propriété.

### Après toute modification CSS, JS ou JSON-LD

```sh
python3 scripts/update-security.py
python3 tests/check_static.py
node --check app.js
```

**Important :** formater les fichiers avant de recalculer les empreintes. Si SRI ou le hash CSP ne correspond plus, le navigateur bloque la ressource, par conception.

## Tests navigateur

Les dépendances ci-dessous sont uniquement destinées aux tests ; aucune n’est chargée par le site.

```sh
npm install --no-save --package-lock=false playwright @sparticuz/chromium @axe-core/playwright
# Avec le serveur local lancé :
node tests/browser.cjs
```

Le binaire nécessite les bibliothèques système Chromium ; possibilité d’utiliser `CHROMIUM_PATH` et `SITE_URL`. Les tests couvrent catalogue, panier, conseils, filtres/tri, stockage altéré, entrées XSS, blocage CSP, fonctionnement sans JS et stockage restreint. Vérifications responsive à 320, 390, 768 et 1440 px, et axe-core à 390/1440 px. Voir les limites de ces tests dans l’audit.

## Déploiement

GitHub Pages publie la racine de la branche `main`. Les changements de la branche de travail doivent être intégrés à `main` pour être visibles sur le site. `.nojekyll` évite une transformation Jekyll inutile. Une branche de travail poussée seule n’actualise pas le site public.
