<p align="center">
  <img src=".wordpress-org/banner-1544x500.png" alt="Mon Club TT — plugin WordPress pour clubs de tennis de table">
</p>

<p align="center">
  <strong>Tout ce qui concerne la gestion de ton club de ping et de son site… sur WordPress.</strong><br>
  Joueurs, équipes et résultats tirés de l'API Smartping de la FFTT, calendrier, comité, réseaux sociaux, gestion des équipes — et un jeu de pong.
</p>

<p align="center">
  <a href="https://github.com/robinos33/MonClubTT/releases/latest"><img src="https://img.shields.io/github/v/release/robinos33/MonClubTT?label=version" alt="Dernière version"></a>
  <img src="https://img.shields.io/badge/WordPress-%E2%89%A5%206.4-21759b?logo=wordpress" alt="WordPress 6.4 ou plus">
  <img src="https://img.shields.io/badge/PHP-%E2%89%A5%208.4-777bb4?logo=php&logoColor=white" alt="PHP 8.4 ou plus">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licence-GPLv2-blue" alt="Licence GPLv2"></a>
</p>

<p align="center">
  <a href="https://playground.wordpress.net/?blueprint-url=https://raw.githubusercontent.com/robinos33/MonClubTT/master/demo/playground/blueprint.json"><strong>▶ Essayer dans WordPress Playground</strong></a> — un site complet dans le navigateur, club fictif, rien à installer
</p>

> Plugin gratuit, maintenu bénévolement. **Non affilié à la FFTT.**

## Ce que ça fait

**Sur le site du club**

- 🏓 **Joueurs** — liste triée par classement, progression du mois et de la saison, podium Top Progression animé aux couleurs du club
- 🏆 **Équipes** — classement de poule, résultats par journée, feuilles de match partie par partie ; chaque équipe s'installe comme une appli sur le téléphone et signale les nouveaux résultats
- 📅 **Calendrier** — agenda de la saison, « prochain tour » qui avance tout seul, abonnement depuis Apple Calendrier, Outlook ou Google Agenda
- 👥 **Comité directeur** — le bureau et les commissions, avec photos
- 🎮 **Jeu de pong** — les licenciés contre le top 10 mondial ou entre eux : défi du jour, concours du mois à la cote FFTT, mode Arcade, et même sur la page 404

**Pour les bénévoles**

- 📋 **Gestion des équipes** — appli mobile du staff : disponibilités, compositions, contrôle du brûlage, SMS pré-rédigés, liens magiques pour que chaque joueur réponde sans compte
- 📣 **Réseaux sociaux** — visuels prêts à poster (résultats du week-end, perfs, progressions, paliers de points), transformés en article en un clic, puis partagés sur Facebook et Instagram
- 🔄 **Synchronisation FFTT** automatique le dimanche soir et le lundi matin, pages d'équipe créées et retirées depuis l'admin

## En images

**Équipes et joueurs** — classement de la poule, feuille de match ouverte d'un clic, podium Top Progression

<p align="center">
  <img src="docs/captures/equipe.png" width="49%" alt="Page d'équipe : classement de la poule, résultats de la journée et feuille de match détaillée">
  <img src="docs/captures/joueurs.png" width="49%" alt="Liste des joueurs : podium Top Progression du mois et chiffres du club">
</p>

**Jeu de pong** — défi du jour, choix parmi les licenciés, match contre le top 10 mondial

<p align="center">
  <img src="docs/captures/pong-defi.png" width="36%" alt="Pong : défi du jour et choix du joueur parmi les licenciés">
  <img src="docs/captures/pong.png" width="36%" alt="Pong : match d'un licencié contre Felix Lebrun, table aux logos des partenaires">
</p>

**Réseaux sociaux** — visuels du week-end générés depuis les feuilles de match, prêts pour Instagram et Facebook

<p align="center">
  <img src="docs/captures/social-resultats.png" width="32%" alt="Visuel Résultats des équipes de la journée">
  <img src="docs/captures/social-perfs.png" width="32%" alt="Visuel Top perfs du week-end">
  <img src="docs/captures/social-prog.png" width="32%" alt="Visuel Top Progression du mois">
</p>

<sub>Club fictif, données générées par <code>demo/captures/captures.sh</code>.</sub>

## Installation

1. Télécharger [`mon-club-tt.zip`](https://github.com/robinos33/MonClubTT/releases/latest/download/mon-club-tt.zip) depuis la dernière version, puis *Extensions › Ajouter une extension › Téléverser une extension*.
2. Dans *Mon Club TT › Données FFTT › Connexion*, saisir l'**ID application** et le **mot de passe** Smartping fournis par la FFTT, et le **numéro de club** (8 chiffres), puis *Synchroniser les données*.
3. Dans *Données FFTT › Équipes*, cocher les équipes à publier : une page par équipe est créée.
4. Dans *Réglages*, donner au club son nom, son logo et ses couleurs : tout le site les reprend.

**Prérequis** : WordPress 6.4+, PHP 8.4+, identifiants Smartping valides (à demander à la FFTT). L'extension PHP GD est recommandée : sans elle, les images de partage et les icônes d'appli se rabattent sur le logo du club.

## Shortcodes

| Shortcode | Affiche |
|-----------|---------|
| `[monclubtt_joueurs]` | Liste des joueurs et podium Top Progression |
| `[monclubtt_equipe iddiv="…" idpoule="…"]` | Page d'une équipe (shortcode fourni par l'onglet *Équipes*) |
| `[monclubtt_calendrier]` | Agenda de la saison |
| `[monclubtt_prochain serie="…"]` | Prochain rendez-vous d'une série, en encadré ou en texte |
| `[monclubtt_dates serie="…"]` | Dates d'une ou plusieurs séries pour la saison |
| `[monclubtt_comite]` | Comité directeur |
| `[monclubtt_pong]` | Jeu de pong |
| `[tt_team_planner]` | Application de gestion des équipes (staff) |

Attributs et exemples : [docs/SHORTCODES.md](docs/SHORTCODES.md), ou directement dans *Mon Club TT › Shortcodes*, avec copie en un clic.

## Documentation

| | |
|---|---|
| [Shortcodes](docs/SHORTCODES.md) | Attributs, appli d'équipe, calendrier et import du tableur, comité |
| [Jeu de pong](docs/PONG.md) | Adversaires, défi du jour, concours du mois, mode Arcade, modération, partage |
| [Gestion des équipes](docs/GESTION-EQUIPES.md) | Accès, rôle *Membre commission équipe*, migration depuis TT Team Planner |
| [Administration](docs/ADMINISTRATION.md) | Menu de l'admin, réseaux sociaux, génération des pages, cache, désinstallation |
| [Hooks](docs/HOOKS.md) | Lire joueurs, équipes, poules, feuilles de match, calendrier et comité depuis un autre plugin |
| [Diagnostic](docs/DEBUG.md) | Quand la synchronisation FFTT ne passe pas |
| [API FFTT](docs/API-FFTT.md) | Endpoints Smartping utilisés |
| [Architecture](docs/ARCHITECTURE.md) | Organisation du code |
| [Changelog](CHANGELOG.md) | Historique des versions |

## Contribuer

Issues et pull requests bienvenues : voir [CONTRIBUTING.md](CONTRIBUTING.md). Tests avec `composer install && composer test` (PHP 8.4+).

## Licence

[GPLv2](LICENSE)
