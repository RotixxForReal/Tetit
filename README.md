# ⏳ Échéance

**Ne laisse plus rien expirer en douce.**

Échéance est une application pour iPhone (et tout smartphone) qui garde en mémoire toutes les dates qui comptent dans ta vie et te prévient à temps :

- 🪪 **Papiers** : carte d'identité, passeport, permis, titre de séjour
- 💳 **Abonnements** : essais gratuits qui deviennent payants, abonnements mensuels et annuels
- 🧾 **Garanties** : garantie légale de 2 ans, délai de retour de 14 jours, avec la photo du ticket
- 🚗 **Véhicule** : contrôle technique, assurance, entretien
- 🩺 **Santé** : ordonnances, rappels de vaccins, dentiste
- 🏠 **Maison** : assurance habitation, entretien de la chaudière, pile du détecteur de fumée

## Ce qui la rend utile

- **Ajout en 10 secondes** : tu choisis un modèle (« Passeport, 10 ans »), tu entres la date et l'échéance se calcule toute seule.
- **De vrais rappels sur l'iPhone** : un bouton ajoute l'échéance au Calendrier d'Apple avec des alertes 30 jours, 7 jours et la veille. Elles fonctionnent même quand l'app est fermée.
- **Coût de tes abonnements** : le total annuel de tes frais récurrents s'affiche en haut de l'écran.
- **Photo du document** : le ticket de caisse ou la facture reste attaché à la garantie.
- **Renouvellement en un geste** : « C'est renouvelé » recalcule la prochaine échéance.
- **Hors ligne** : l'app fonctionne sans connexion une fois installée.
- **Vie privée totale** : tout reste sur ton téléphone. Pas de compte, pas de serveur, pas de pub, pas de pistage.
- **Sauvegarde** : tu exportes et importes tes données (photos comprises) vers Fichiers ou iCloud Drive.

## 💸 Coût : 0 €

L'app tient en quatre fichiers statiques (HTML, CSS, JS et un service worker). Elle n'a besoin d'aucun serveur, d'aucune base de données payante, d'aucune IA et d'aucun compte développeur Apple.

## 🚀 La mettre en ligne gratuitement (GitHub Pages)

1. Fusionne cette branche dans `main`.
2. Sur GitHub : **Settings → Pages → Build and deployment**.
3. Choisis **Deploy from a branch**, puis la branche `main` et le dossier `/ (root)`, et enregistre.
4. Au bout d'une minute, l'app est en ligne à l'adresse `https://<ton-pseudo>.github.io/<nom-du-repo>/`.

## 📱 L'installer sur iPhone

1. Ouvre l'adresse dans **Safari**.
2. Touche le bouton **Partager**, puis **Sur l'écran d'accueil**.
3. Lance Échéance depuis son icône : elle s'ouvre en plein écran comme une vraie app.

> Installer l'app sur l'écran d'accueil est recommandé. Safari peut effacer les données des sites non installés après plusieurs semaines d'inactivité, alors que les apps installées sont protégées.

## 🧑‍💻 Lancer en local

```bash
python3 -m http.server 8000
# puis ouvre http://localhost:8000
```

## Structure

| Fichier | Rôle |
| --- | --- |
| `index.html` | Structure de la page |
| `styles.css` | Design façon iOS, mode clair et sombre |
| `app.js` | Toute la logique : modèles, dates, stockage IndexedDB, Calendrier (.ics), sauvegarde |
| `sw.js` | Service worker pour le fonctionnement hors ligne |
| `manifest.webmanifest` | Nom, icônes et affichage de l'app installée |
| `icons/` | Icône de l'app |

## Idées pour la suite

- Comptes et synchronisation entre appareils (offre gratuite de Supabase)
- Partage d'échéances en famille
- Lecture automatique des tickets avec Tesseract.js (OCR gratuit dans le navigateur)
- Version premium : nombre d'échéances illimité, partage familial
