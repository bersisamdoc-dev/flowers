# Audit et améliorations — Maison Flora

## Périmètre et méthode

Audit du code HTML/CSS/JavaScript et tests locaux dans Chromium. Le site est un catalogue statique sur GitHub Pages, sans serveur applicatif, compte client, paiement ni base de données. Il ne s’agit pas d’un pentest exhaustif de GitHub, d’une certification, ni d’une garantie d’absence de vulnérabilités. Aucun score Lighthouse ou classement Google n’est garanti.

## Constats et corrections

| Domaine                 | Constat initial                                                                         | Correction                                                                                                                                                       |
| ----------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SEO                     | Catalogue créé uniquement par JavaScript                                                | Six fiches présentes dans le HTML ; catalogue visible sans JS                                                                                                    |
| SEO                     | Titre générique et absence de canonique                                                 | Titre explicite Algérie/roses/plantes, URL canonique HTTPS                                                                                                       |
| Partage                 | Métadonnées sociales absentes                                                           | Open Graph, Twitter Card, visuel 1200 × 630 et alternatives textuelles                                                                                           |
| Exploration             | Aucun sitemap                                                                           | `sitemap.xml` avec l’URL canonique ; soumission manuelle possible                                                                                                |
| Données structurées     | Absentes                                                                                | JSON-LD `WebSite` cohérent avec le catalogue de démonstration                                                                                                    |
| XSS                     | Rendus avec chaînes `innerHTML`, sans faille exploitable démontrée dans le flux initial | Suppression des points d’insertion HTML dynamiques : nœuds DOM, `textContent`, catalogue statique                                                                |
| Durcissement navigateur | Pas de CSP applicative                                                                  | CSP restrictive : ressources locales, pas d’évaluation dynamique ni de JS/CSS inline libre, pas de connexions applicatives ni de soumission réseau de formulaire |
| Intégrité               | Pas de vérification CSS/JS                                                              | SRI SHA-384 sur CSS/JS ; hash SHA-256 autorisant uniquement le bloc JSON-LD prévu                                                                                |
| Données locales         | Validation partielle                                                                    | Identifiants sur liste autorisée, quantités entières 1–99, dédoublonnage favoris, rejet des clés inconnues et prototypes, limite de lecture du stockage          |
| Vie privée              | Informations trop limitées                                                              | Dialogue explicatif, effacement panier/favoris, formulaires explicitement démonstratifs                                                                          |
| Formulaires             | Champs sans longueurs maximales                                                         | Bornes de longueur, validation native, export texte uniquement et suppression des caractères de contrôle ; aucun envoi                                           |
| Images                  | JPEG uniquement                                                                         | WebP pleine taille et 480 px, `srcset`, `sizes`, dimensions explicites, décodage asynchrone, chargement différé hors image principale                            |
| Ergonomie               | Typographie et commandes trop petites                                                   | Textes secondaires agrandis, contrastes corrigés, zones tactiles agrandies, états de focus et lien d’évitement                                                   |
| Navigation              | Panier partiellement modal                                                              | Arrière-plan `inert`, gestion de focus, Échap, remise à zéro des coordonnées à la fermeture                                                                      |
| Catalogue               | Pas de tri ni conseils par produit                                                      | Tri par prix/nom, fiches conseils accessibles en dialogue, compteur de résultats                                                                                 |
| Contenu                 | Historique « depuis 2020 » non confirmé                                                 | Suppression de cette affirmation, information de démonstration visible, FAQ botanique                                                                            |

## Politique de sécurité déployée

La CSP est placée tôt dans le document, avant les ressources. Elle applique notamment :

- `default-src 'none'` : interdiction par défaut ;
- `script-src 'self'` et hash du JSON-LD : JavaScript local autorisé, scripts intégrés arbitraires et `eval` non autorisés ;
- `style-src 'self'`, `img-src 'self'`, `font-src 'self'` : ressources locales ;
- `connect-src 'none'` : pas de requêtes applicatives via fetch/XHR/WebSocket ;
- `object-src 'none'`, `base-uri 'none'`, `form-action 'none'` ;
- `upgrade-insecure-requests` pour la navigation de production HTTPS.

La politique de référent est `strict-origin-when-cross-origin`. Les polices, images et scripts ne nécessitent aucun CDN tiers. Aucun identifiant secret n’est présent dans le code client.

### Limites importantes de GitHub Pages

Une balise CSP n’est pas un en-tête HTTP complet. GitHub Pages ne permet pas de configurer librement les en-têtes par un fichier `_headers` ou `.htaccess`. Nous n’avons donc pas ajouté de configuration factice.

En particulier, `frame-ancestors` **ne fonctionne pas dans une balise meta** : aucune protection anti-clicjacking garantie n’est revendiquée. Les en-têtes `X-Frame-Options`, `X-Content-Type-Options`, `Permissions-Policy` et HSTS relèvent de l’hébergeur/CDN. Pour les maîtriser, utiliser un hébergement adapté ou un proxy/CDN contrôlé, avec HTTPS et tests d’intégration. La protection DDoS, les journaux et les limites de trafic relèvent aussi de l’hébergement.

SRI protège contre une modification isolée des ressources mais pas contre un attaquant qui pourrait modifier à la fois le HTML et ses empreintes. Sécuriser aussi le compte et le dépôt : authentification multifacteur, accès minimaux, revue des changements et protection de branche selon les possibilités du compte.

## SQL, CSRF et futur backend

### Aujourd’hui

- **Injection SQL** : aucune base ni requête SQL n’existe dans ce projet. Il n’y a donc pas de point d’injection SQL applicatif à corriger ici. Ajouter un filtre de mots SQL en JavaScript serait inutile et trompeur.
- **CSRF et authentification** : aucun endpoint de commande, session utilisateur ou changement d’état serveur n’existe.
- **Paiement** : aucune donnée bancaire n’est demandée ni traitée.
- La validation côté navigateur améliore l’expérience ; elle **ne constitue pas une barrière de confiance pour un futur serveur**.
- Le navigateur reste sous le contrôle du visiteur : il peut modifier les prix ou son panier local. Ne jamais s’en servir comme source de vérité commerciale.

### Avant d’accepter de vraies commandes

1. Ajouter un backend HTTPS ; recalculer prix, promotions, taxes, disponibilité et frais sur le serveur depuis un catalogue de confiance.
2. Valider côté serveur les types, longueurs, identifiants et quantités ; utiliser des requêtes SQL paramétrées, des droits de base minimaux et des migrations contrôlées.
3. Garder les secrets hors du frontend et du dépôt ; utiliser le gestionnaire de secrets de l’hébergeur.
4. Utiliser des cookies de session `HttpOnly`, `Secure`, `SameSite`, une authentification adaptée et une protection CSRF si nécessaire.
5. Définir CORS sur les seules origines nécessaires ; adapter prudemment la CSP `connect-src` et `form-action` aux seuls services utilisés.
6. Limiter le débit, traiter les abus et doublons, surveiller les erreurs sans journaliser inutilement les données personnelles.
7. Si des fichiers sont téléversés : contrôler taille, contenu, type et stockage ; ne jamais servir de code exécutable fourni par un utilisateur.
8. Adopter un prestataire de paiement reconnu plutôt que gérer les cartes ; vérifier les signatures des webhooks côté serveur.
9. Prévoir sauvegardes, suivi des dépendances, alertes, tests d’autorisation et politique de conservation/suppression des données.
10. Compléter les mentions légales, coordonnées réelles, conditions de vente et politique de confidentialité applicables avant ouverture commerciale.

## SEO : prochaines étapes commerciales

- Le sitemap est `https://bersisamdoc-dev.github.io/flowers/sitemap.xml`. Le soumettre dans Google Search Console après vérification de la propriété. Aucune soumission n’a été effectuée par cet audit.
- Un `robots.txt` de projet à `/flowers/robots.txt` ne gouverne pas le crawl du domaine : les robots cherchent `/robots.txt` à la racine de l’hôte. Le site n’a pas de restriction de crawl ajoutée ; ne pas inventer de blocage ou de solution inefficace.
- Confirmer nom commercial, coordonnées, zones de livraison, stocks, prix et authenticité des photos/variétés avant publication commerciale.
- Créer de vraies pages produit avec URL stable et contenu unique si le catalogue grandit. Ajouter ensuite des données `Product`/`Offer` uniquement pour de vraies offres. Aucune fausse disponibilité, note ou adresse n’a été créée ici.
- Envisager un domaine propre. Mettre à jour canonique, sitemap, métadonnées et JSON-LD lors du changement d’adresse.
- Mesurer les Core Web Vitals et le référencement dans les conditions réelles ; une optimisation de code ne garantit pas un classement.

## Tests reproductibles

```sh
node --check app.js
python3 tests/check_static.py
```

Les cinq tests statiques vérifient les identifiants et le H1, les ressources locales et dimensions d’images, les empreintes SRI/CSP, les principales métadonnées SEO et l’absence de points d’insertion HTML dynamiques connus.

Tests navigateur (dépendances de développement temporaires, pas requises pour servir le site) :

```sh
npm install --no-save --package-lock=false playwright @sparticuz/chromium @axe-core/playwright
python3 -m http.server 3000 --bind 0.0.0.0
# Dans un autre terminal :
node tests/browser.cjs
```

Le binaire Chromium nécessite les bibliothèques système adaptées. Un navigateur installé peut être fourni via `CHROMIUM_PATH`, et une autre URL via `SITE_URL`.

Vérifications effectuées : tri, filtres, favoris, fiches conseils, panier, téléchargement, persistance, JSON corrompu, données locales hostiles/prototype, recherche de chaînes XSS/SQL comme texte, non-exécution d’un script intégré bloqué par la CSP, fonctionnement sans JS, stockage inaccessible et absence d’appels réseau tiers pendant le scénario normal. L’export malveillant de test reste du texte et n’est pas interprété comme du HTML.

Pas de débordement horizontal dans les tests à 320, 390, 768 et 1440 px. Analyse automatisée axe-core des règles WCAG A/AA sélectionnées : aucune violation détectée sur la page aux largeurs 390 et 1440 px. Cela **ne constitue pas une certification WCAG** et ne remplace pas une revue manuelle complète, notamment des lecteurs d’écran et de tous les états de dialogue.

## Maintenance obligatoire des empreintes

Après chaque modification de `app.js`, `styles.css` ou du JSON-LD :

```sh
python3 scripts/update-security.py
python3 tests/check_static.py
```

Sans actualisation, SRI/CSP peuvent volontairement bloquer la ressource modifiée. Formater les fichiers **avant** de recalculer les empreintes. Ne pas contourner une erreur avec `unsafe-inline`.
