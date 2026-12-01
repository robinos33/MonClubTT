# Bannière — brief et historique

La bannière (`.wordpress-org/banner-1544x500.png` et `banner-772x250.png`, reprise en tête du README) est une page HTML, `banniere.html`, rendue en PNG par Chrome headless avec `build.sh`. Pas d'image générée par IA : le texte reste net et juste, et chaque version se relit dans un diff.

## Itérer

1. Modifier le **brief** ci-dessous (ou ajouter une demande en bas de l'historique).
2. Donner à Claude ce fichier et `banniere.html` : « applique la dernière entrée de l'historique ».
3. `./docs/banniere/build.sh` régénère les deux PNG.
4. Ajouter une ligne à l'historique : version, date, ce qui a changé et pourquoi.

## Brief (état courant)

> Bannière 1544 × 500 px pour le plugin WordPress **Mon Club TT**, lisible aussi réduite de moitié (772 × 250).
>
> **Message** : le plugin ne fait pas qu'afficher des classements, il fait tourner le site *et* la vie du club. Accroche : « Le site et la vie de ton club de ping, sur WordPress. »
>
> **À gauche** : l'icône du plugin (`.wordpress-org/icon-256x256.png`), le nom en très gros, l'accroche, puis six modules en pastilles (icône + nom + trois mots) : Joueurs, Équipes, Calendrier, Compos, Réseaux sociaux, Pong.
>
> **À droite** : un collage de cartes d'interface stylisées, qui montrent le produit plutôt que de le décrire : le jeu de pong (table en perspective, marqueur, « Défi du jour ») au centre, l'appli d'équipe sur un téléphone, le prochain rendez-vous du calendrier, un visuel « Top perfs du week-end » prêt pour Instagram, une compo avec les disponibilités. Données fictives, club « US Pongistes ».
>
> **Style** : celui de l'icône — bleu marine `#0b1f3f`, bleu `#1f6fe5`, orange `#f28c28` en accent, fond clair bleuté. Police Inter. Cartes blanches arrondies, ombres douces. Pas de photo de joueur réel, pas de logo FFTT.

## Historique

| Version | Date | Changement | Pourquoi |
|---|---|---|---|
| v1 | 2026-12-01 | Première bannière en HTML, six modules et collage d'interfaces | L'ancienne bannière (image générée) ne montrait que classements, progressions et équipes, et sous-vendait le plugin |
