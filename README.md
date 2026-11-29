# ✦ Tetit

**Des modèles d'IA qui tournent en local sur ton téléphone.** Chat et images, sans internet, sans compte, sans payer.

- 💬 **161 modèles de chat** : Llama 3.2, Qwen 3.5, Qwen 3, Gemma 4, Gemma 3, Phi 4, Mistral/Ministral 3, DeepSeek R1, SmolLM2, Hermes, OLMo 2…
- 🖼️ **2 modèles d'image** : Janus Pro 1B et Janus 1.3B, qui génèrent des images 384×384
- 🔀 **Bascule automatique** : en mode chat, écris « Dessine un chat astronaute » et Tetit passe tout seul en mode image. Une question en mode image le ramène au chat.
- 🔒 **100 % privé** : tout est calculé sur le téléphone, rien n'est envoyé sur internet
- ✈️ **Hors ligne** : une fois téléchargé, un modèle marche sans connexion
- 🗂️ Discussions sauvegardées, personnalité réglable, mode réflexion pour Qwen 3, mode sombre

> **La vidéo n'est pas disponible** : aucun téléphone n'est assez puissant pour générer de la vidéo en local. Tetit propose de créer une image à la place.

## Ce qu'il faut

- **iPhone avec iOS 26 ou plus récent**, pour WebGPU dans Safari. Sur iOS 18, on peut l'activer dans Réglages › Apps › Safari › Avancé › Feature Flags › WebGPU.
- Ou un ordinateur avec Chrome ou Edge récent.
- **De la mémoire** : sur iPhone, choisis les modèles marqués « Léger » ou « Moyen ». Le filtre « Pour téléphone » est activé par défaut. Les modèles « Lourd » (7B et plus) feront probablement fermer Safari.
- **De l'espace de stockage** : de 0,4 Go à 3 Go par modèle, téléchargés une seule fois (le Wi-Fi est conseillé).

## L'installer sur iPhone

1. Ouvre le site dans **Safari**.
2. Touche **Partager**, puis **Sur l'écran d'accueil**.
3. Lance Tetit depuis son icône, choisis un modèle et télécharge-le.

## Le tester sans téléphone compatible

Ajoute `?demo` à l'adresse (par exemple `https://…/Tetit/?demo`) : l'interface fonctionne avec de fausses réponses, pratique pour voir la bascule chat → image.

## Comment ça marche

| Fichier | Rôle |
| --- | --- |
| `index.html`, `styles.css` | Interface noir et blanc façon iOS |
| `app.js` | Discussions, choix des modèles, détection chat / image / vidéo, téléchargements |
| `llm-worker.js` | Fait tourner le modèle de chat (WebLLM) en arrière-plan |
| `image-worker.js` | Fait tourner le modèle d'image (Janus via Transformers.js) en arrière-plan |
| `vendor/` | Bibliothèques WebLLM 0.2.88 et Transformers.js 4.3.2, empaquetées |
| `models.json` | Catalogue des modèles, généré automatiquement |
| `sw.js` | Fonctionnement hors ligne |

Les poids des modèles sont téléchargés depuis Hugging Face à la première utilisation, puis gardés dans le cache du navigateur. Un seul modèle est chargé en mémoire à la fois, pour éviter de saturer le téléphone.

## Mettre à jour les bibliothèques et le catalogue

```bash
npm install
npm run build   # régénère vendor/ et models.json
npm start       # http://localhost:8000
```
