# Nutri Scan 🍏

Application mobile (web app installable / PWA) pour **tout savoir sur ce que l'on mange et boit**,
en utilisant **l'appareil photo du téléphone**.

## Fonctionnalités

| Onglet | Ce qu'il fait |
|---|---|
| **▥ Code-barres** | Scanne en direct le code-barres d'un produit emballé (aliment ou boisson) et interroge la base [Open Food Facts](https://world.openfoodfacts.org) (plus de 3 millions de produits). Saisie manuelle du code possible. |
| **📷 Photo** | Prenez en photo un aliment non emballé (fruit, légume, plat, café, vin…) : un modèle d'IA (MobileNet / TensorFlow.js), exécuté **dans le téléphone**, reconnaît l'aliment. Si un code-barres est visible sur la photo, il est lu automatiquement. |
| **🔎 Recherche** | Recherche par nom dans la base locale (~65 aliments et boissons courants) + Open Food Facts. Filtre « À manger » / « À boire ». |
| **📒 Journal** | Ajoutez ce que vous avez mangé ou bu (avec la quantité) : total de calories, protéines, glucides, sucres, lipides, fibres, sel, boissons, caféine et alcool, comparés à vos objectifs. Historique jour par jour. |

Pour chaque aliment ou boisson, la fiche affiche :
- **Nutri-Score**, groupe **NOVA** (niveau de transformation) et **Éco-score** ;
- repères « feux tricolores » (graisses, graisses saturées, sucres, sel) ;
- **tableau nutritionnel** pour 100 g/ml et par portion, avec le % des apports de référence ;
- vitamines et minéraux quand ils sont connus ;
- **allergènes** et traces, **additifs** (avec ceux qui sont controversés signalés), huile de palme, végan/végétarien, labels ;
- **liste des ingrédients** et origine ;
- alertes **caféine** et **alcool** (grammes d'alcool, verres standard).

Les données du journal restent sur le téléphone (`localStorage`), rien n'est envoyé sur un serveur.

## Lancer l'application

Aucune installation ni compilation : ce sont des fichiers statiques (HTML / CSS / JavaScript).

> ⚠️ Les navigateurs n'autorisent la caméra que sur une page en **https** (ou `localhost`).

**En local sur l'ordinateur :**
```bash
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

**Sur le téléphone :** publiez le dépôt avec **GitHub Pages**
(Settings → Pages → Branch → `/ (root)`), puis ouvrez l'adresse `https://<utilisateur>.github.io/nutriscan/`
sur le téléphone. Menu du navigateur → **« Ajouter à l'écran d'accueil »** pour l'installer comme une vraie application.

## NutriScan Pro (IA) — `pro.html`

Une seconde interface, **NutriScan Pro**, utilise l'IA Gemini de Google :

- **Saisie libre** : « 2 œufs et un avocat » → calories et macros estimées, ajoutées au journal ;
- **Scan de code-barres** (Open Food Facts), valeurs par portion quand elles sont connues, sinon pour 100 g ;
- **Mode frigo** : photo du frigo ou des ingrédients → 2 idées de recettes ;
- **Coach** : bilan de la journée et conseils, avec lecture audio.

Ouvrir `https://<utilisateur>.github.io/nutriscan/pro.html`, puis ⚙️ **Réglages** pour coller une clé API
Gemini (gratuite sur [Google AI Studio](https://aistudio.google.com/apikey)) et choisir son objectif en kcal.
La clé et le journal restent dans le téléphone (`localStorage`) ; la clé n'est envoyée qu'à l'API de Google.

## Organisation du code

```
index.html            interface (4 onglets + fiche détaillée)
pro.html              NutriScan Pro : journal + coach IA Gemini (fichier autonome)
pro.webmanifest       installation de NutriScan Pro
css/style.css         styles (mobile d'abord, thème sombre automatique)
js/app.js             caméra, scan, reconnaissance photo, recherche, fiche, journal
js/foods.js           base locale d'aliments/boissons + correspondance avec les classes de l'IA
sw.js                 service worker (fonctionnement hors ligne)
manifest.webmanifest  installation sur l'écran d'accueil
```

Technologies : API `BarcodeDetector` native (Android/Chrome) avec repli sur
[ZXing](https://github.com/zxing-js/library) (iPhone, Firefox), TensorFlow.js + MobileNet pour la photo,
API Open Food Facts.

## Limites

- La reconnaissance photo identifie une soixantaine d'aliments courants (classes du modèle MobileNet).
  Pour un plat complexe, utilisez la recherche par nom. Les valeurs des aliments non emballés sont des moyennes.
- Les données Open Food Facts sont collaboratives et peuvent être incomplètes.
- Ces informations sont indicatives et ne remplacent pas l'avis d'un professionnel de santé.
