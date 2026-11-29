# MonClubTT

Plugin WordPress non-officiel pour afficher les données d'un club issues de l'[API Smartping](https://www.fftt.com) de la Fédération Française de Tennis de Table (FFTT).

> **Non affilié à la FFTT.** Plugin gratuit, maintenu bénévolement.

---

## Fonctionnalités

### Côté public

- **Liste des joueurs** — tableau trié par classement, avec badges de progression mensuelle et annuelle, filtrable par sexe (H / F / mixte)
- **Page d'équipe** — classement de poule mis en évidence + résultats de championnat organisés par journée
- **Appli d'équipe** — sur mobile, chaque page d'équipe peut être ajoutée à l'écran d'accueil sous le nom, le logo et les couleurs du club (bandeau d'invitation en bas de page : bouton « Installer » sur Android, mode d'emploi sur iPhone) ; les résultats apparus depuis la dernière visite sont mis en avant
- **Feuilles de match** — au clic sur un résultat, la composition des deux équipes et le détail partie par partie s'affichent (chargement AJAX, mis en cache)
- **Comité directeur** — le bureau (photo, nom, poste) puis les autres membres du comité avec leurs commissions
- **Calendrier du club** — agenda de la saison, prochain rendez-vous d'une série (tour du Grand Prix, stage…) qui avance tout seul, listes de dates, abonnement des adhérents dans leur agenda
- **Application de gestion des équipes** (staff, connexion requise, installable sur mobile) — disponibilités des joueurs, compositions par journée, effectifs de phase, capitaines de phase et de journée, contrôle du brûlage (y compris projeté sur les journées à venir), image des compos à partager, SMS pré-rédigés, journal des actions, liens magiques pour que chaque joueur donne ses disponibilités sans compte ; rôle *Membre commission équipe* pour gérer les équipes sans accès au back-office

### Côté administration

Menu *Mon Club TT* :

- **Données FFTT** — onglets *Joueurs* (licenciés, photos), *Équipes* (génération / suppression automatique des pages d'équipe, corbeille réversible) et *Connexion* (identifiants de l'API, synchronisation, logs de l'API activables pour diagnostiquer un problème). La synchronisation se lance aussi seule, le dimanche à 20 h et le lundi à 6 h (heure du site) ; un échec s'affiche sous la date de la dernière synchronisation
- **Gestion des équipes** — réglages de l'application du staff : PWA, SMS, équipes et dates des journées, joueurs et rencontres jouées (importées des feuilles de match FFTT), règles de brûlage, import / export
- **Widget tableau de bord** avec bouton de synchronisation rapide
- **Calendrier** — événements saisis à la main ou importés du tableur de la saison (CSV ou JSON), rangés par série et par catégorie
- **Comité directeur** — fiche par membre (photo, prénom, nom, poste au bureau, commissions cochées, ordre) ; commissions dans *Comité directeur › Commissions*
- **Shortcodes** — tous les shortcodes du plugin, avec exemples à copier en un clic, attributs et slugs disponibles sur le site
- **Pong**, **Réglages** (nom, logo et couleurs du club, partenaires)
- **Réseaux sociaux** — visuels prêts à poster (Top Progression, nouveaux paliers de points, et pour le dernier week-end de championnat : résultats des équipes, top perfs, cartons pleins, victoires à la belle), générés dans le navigateur et téléchargeables en PNG portrait 4:5 (1080 × 1350, affiché en entier dans le fil Instagram et Facebook), avec un texte de publication pré-rempli. « Créer un article » en fait un brouillon : visuel en image à la une (avec texte alternatif), légende et données en texte, catégorie par visuel et lien de fin réglables ; un second clic pour la même période propose l'article existant. Depuis l'éditeur d'un article publié, « Publier sur les réseaux » le partage sur Facebook et Instagram avec un texte par réseau, jusqu'à 10 photos et l'historique des publications, en deux modes choisis réseau par réseau : **partage manuel** pour tous les comptes (texte à copier, photos prêtes à poster, partage du téléphone vers l'appli) ou **publication automatique** par l'API Graph de Meta pour une Page Facebook et un compte Instagram professionnel (app Meta du club, réglages *Réseaux sociaux*). Balises Open Graph sur les articles si aucune extension SEO ne les fournit

---

## Installation

1. Cloner ou télécharger ce dépôt dans `wp-content/plugins/MonClubTT/`
2. Activer le plugin dans *Extensions → Extensions installées*
3. Renseigner les identifiants API dans *MonClubTT → Paramètres* :
   - **ID Application** et **Mot de passe** fournis par la FFTT
   - **Numéro de club** (8 chiffres, ex. `10330011`)
4. Lancer une première synchronisation via le bouton *Synchroniser les données*

**Désinstallation.** Supprimer le plugin ne touche à aucune donnée, sauf si la case *Mon Club TT › Réglages › Suppression du plugin* est cochée : la suppression efface alors réglages et identifiants, gestion des équipes, calendrier, comité, scores et images du pong. Pages, articles et médiathèque restent.

---

## Shortcodes

### Liste des joueurs

```
[monclubtt_joueurs type="MF"]
```

| Attribut | Valeurs | Défaut | Description |
|----------|---------|--------|-------------|
| `type` | `M`, `F`, `MF` | `MF` | Sexe affiché |

Au-dessus de la liste, le podium Top Progression montre les 3 plus fortes progressions du mois ou de la saison : joueurs dessinés en pose de victoire, aux couleurs du club, avec leur photo détourée. Les têtes suivent le curseur (ou le doigt posé sur le podium) et reviennent à leur pose après 2,5 s sans mouvement ; elles restent fixes si l'appareil demande de réduire les animations.

### Page d'équipe

```
[monclubtt_equipe iddiv="198511" idpoule="1140384"]
```

Les valeurs `iddiv` et `idpoule` sont générées automatiquement dans *MonClubTT → Équipes*.  
Copier le shortcode affiché dans le tableau et le coller dans la page WordPress souhaitée.

**Écran d'accueil.** Sur mobile, un bandeau en bas de la page propose d'ajouter l'équipe à l'écran d'accueil (réglage *Mon Club TT › Réglages › Écran d'accueil*, activé par défaut). L'appli prend :

- sous l'icône, le numéro de l'équipe (« Équipe 3 », « Dames 1 ») : le logo du club l'identifie déjà ; le nom complet, affiché à l'installation et dans la liste des applis, garde le club (« Équipe 3 · US Talence ») ;
- une icône dessinée par le serveur avec GD : le logo du club (sinon l'icône du site) sur fond blanc, et un bandeau aux couleurs du club qui porte le nom de l'appli (« ÉQUIPE 3 »), pour distinguer les équipes sur l'écran d'accueil ; gardée dans `wp-content/uploads/monclubtt-appli/`. Sans GD, le logo seul s'il est carré ;
- la couleur primaire du club.

L'icône installée ouvre `?monclubtt_appli=M3` (M ou F, puis le numéro de l'équipe) posé sur le dossier de la page (`/competitions/equipes/?monclubtt_appli=M3`), qui renvoie vers la page actuelle de l'équipe : elle reste valable quand la division, la poule ou la page changent d'une phase à l'autre. Une page qui affiche plusieurs équipes devient une appli « Résultats » de la page.

L'appli ne couvre que le dossier de sa page : un lien vers le jeu de pong, un article ou la gestion des équipes s'ouvre dans le navigateur, et non dans la fenêtre de l'équipe.

| Attribut | Effet |
|----------|-------|
| `appli="non"` | pas d'appli ni de bandeau sur cette page |
| `nom_appli="Les Requins"` | nom de l'appli |
| `nom_court="Requins"` | nom sous l'icône |

Les rencontres dont le score est apparu depuis la visite précédente sont surlignées, avec une pastille « 2 nouveaux résultats depuis ta dernière visite » (mémoire du navigateur, rien n'est enregistré sur le site).

### Calendrier du club

Les dates du club vivent à un seul endroit, *Mon Club TT › Calendrier*. Chaque page qui affiche une date la lit avec un shortcode : quand un tour ou un stage est passé, le suivant s'affiche tout seul.

**Saisie.** Chaque saison, importer le tableur dans *Mon Club TT › — Importer* (CSV exporté du tableur, séparateur `;` ou `,`, ou le JSON de l'ancien calendrier), puis compléter les événements dans l'admin (lieu, lien d'inscription, série). Colonnes reconnues sur la première ligne : `debut` et `titre` obligatoires ; `fin`, `categorie`, `serie`, `heure`, `heure fin`, `lieu`, `lien`, `note`, `source` facultatives. Dates `28/11/2026` ou `2026-11-28`. Un nouvel import met à jour les événements déjà importés (reconnus par `source`, sinon par date et intitulé) sans effacer le lieu, le lien ou la note saisis dans l'admin si le tableur ne les renseigne pas. Les événements ajoutés à la main ne sont jamais touchés par un import.

**Séries.** Une série regroupe les rendez-vous qui reviennent (« Grand Prix du Conseil départemental », « Stage Multisports »…). Son *slug* (*Mon Club TT › — Séries*) sert dans les shortcodes. **Saison** : chaque événement appartient à une saison (choisie à l'import), ce qui permet de ranger les stages d'août dans la saison qui se termine.

```
[monclubtt_calendrier]
```

Agenda de la saison du prochain rendez-vous : vue mois ou liste, filtres par catégorie, choix d'une période, détail d'un rendez-vous, téléchargement `.ics` et **abonnement** (Apple Calendrier, Outlook, Google Agenda) qui suit les changements du club.

| Attribut | Valeurs | Défaut | Description |
|----------|---------|--------|-------------|
| `saison` | année de début (`2026`) | saison du prochain rendez-vous | Saison affichée |
| `categorie` | noms ou slugs, séparés par des virgules | — | Restreindre à certaines catégories |
| `serie` | slugs, séparés par des virgules | — | Restreindre à certaines séries |

```
[monclubtt_prochain serie="grand-prix-du-conseil-departemental" libelle="Tour %n"]
```

Prochain rendez-vous (ou celui en cours) d'une série ou d'une catégorie : encadré avec date, lieu, note et lien. En `format="texte"`, renvoie un seul champ, à glisser dans une phrase ou un bloc HTML :

```
Prochain tour : Tour [monclubtt_prochain serie="grand-prix-du-conseil-departemental" format="texte" champ="numero"] : [monclubtt_prochain serie="grand-prix-du-conseil-departemental" format="texte"]
→ Prochain tour : Tour 1 : 28 et 29 novembre

Horaires du [monclubtt_prochain serie="grand-prix-du-conseil-departemental" format="texte" champ="ordinal"] tour
→ Horaires du 1er tour

<a href="[monclubtt_prochain serie="grand-prix-du-conseil-departemental" format="texte" champ="lien"]">S'inscrire</a>
```

| Attribut | Valeurs | Défaut | Description |
|----------|---------|--------|-------------|
| `serie` | slugs | — | Série(s) concernée(s) |
| `categorie` | noms ou slugs | — | Ou une catégorie |
| `libelle` | texte avec `%n` (rang dans la série), `%t` (titre), `%s` (série) | titre | Libellé affiché |
| `format` | `bloc`, `texte` | `bloc` | Encadré ou texte seul |
| `champ` | `periode`, `libelle`, `titre`, `numero`, `ordinal`, `heure`, `lieu`, `lien`, `note`, `debut`, `fin` | `periode` | Champ renvoyé en `format="texte"` |
| `annee` | `0`, `1` | `0` | Ajouter l'année à la date |
| `vide` | texte | `Dates à venir` | Texte quand il n'y a plus de date |

```
[monclubtt_dates serie="grand-prix-du-conseil-departemental" libelle="Tour %n"]
[monclubtt_dates serie="stage-multisports,stage-perfectionnement" titres="Multisports,Perfectionnements"]
[monclubtt_dates serie="stage-multisports" format="cartes" classe="ust-dates" passes="masquer"]
```

Dates de la saison d'une série : cartes avec la prochaine mise en avant et les passées grisées. Avec plusieurs séries, tableau par mois (une colonne par série), le prochain rendez-vous de chaque série en avant.

| Attribut | Valeurs | Défaut | Description |
|----------|---------|--------|-------------|
| `serie` | slugs, séparés par des virgules | — | Série(s) |
| `categorie` | noms ou slugs | — | Ou une catégorie |
| `saison` | année de début | saison du prochain rendez-vous | Saison affichée |
| `libelle` | comme `[monclubtt_prochain]` | titre | Libellé des cartes |
| `titres` | textes séparés par des virgules | noms des séries | En-têtes des colonnes du tableau |
| `grouper` | `auto`, `liste`, `mois` | `auto` | Cartes, ou tableau par mois (auto : tableau dès deux séries) |
| `passes` | `afficher`, `masquer` | `afficher` | Dates passées grisées ou masquées |
| `format` | `cartes` | — | Une carte par date : `<li><strong>19 – 23</strong> octobre</li>`, la prochaine marquée `is-prochain` (en tête avec `passes="masquer"`) |
| `classe` | classes CSS | — | Classes ajoutées à la liste en `format="cartes"`, pour reprendre le style du thème |
| `annee` | `0`, `1` | `0` | Ajouter l'année aux dates |

**Flux d'abonnement** : `https://votre-site/?monclubtt_calendrier=ics` (paramètres facultatifs `saison`, `categorie`, `serie`, `du`, `au`, `evenement`, `telecharger=1`).

### Comité directeur

```
[monclubtt_comite]
```

Les membres de *Mon Club TT › Comité directeur* en deux parties, dans l'ordre choisi puis par nom :

- **le bureau** : les membres qui ont un *poste au bureau* (Président, Trésorière…), affiché en pastille ;
- **les autres membres** : les autres, avec en pastille les commissions cochées dans leur fiche (« Commission Communication / Équipes », dans l'ordre des commissions).

Chaque membre est une carte : nom, photo ronde (ou initiales aux couleurs du club), pastille. La liste de tous les shortcodes, avec exemples à copier, est aussi dans *Mon Club TT › Shortcodes*.

| Attribut | Valeurs | Défaut | Rôle |
|---|---|---|---|
| `partie` | `tout`, `bureau`, `comite` | `tout` | Parties affichées |
| `commission` | slugs séparés par des virgules | — | Ne garder que les membres de ces commissions |
| `surtitre_bureau` | texte (vide : aucun) | `Le bureau` | Petit texte au-dessus du titre du bureau |
| `titre_bureau` | texte (vide : aucun) | `Qui fait quoi ?` | Titre du bureau |
| `surtitre_comite` | texte (vide : aucun) | `Le comité` | Petit texte au-dessus du titre des autres membres |
| `titre_comite` | texte (vide : aucun) | `Les autres membres` | Titre des autres membres |
| `niveau` | `2` à `5` | `2` | Niveau des titres (`h2`…`h5`), les noms des membres un niveau en dessous |
| `photos` | `1`, `0` | `1` | Photos (ou initiales) |
| `classe` | classes CSS | — | Classes ajoutées au bloc |
| `vide` | texte | — | Texte affiché s'il n'y a aucun membre |

### Jeu de pong

> **Démo** : [ouvrir dans WordPress Playground](https://playground.wordpress.net/?blueprint-url=https://raw.githubusercontent.com/robinos33/MonClubTT/master/demo/playground/blueprint.json) — WordPress complet dans le navigateur, club fictif, photos et réglages (dossier `demo/playground/`, exclu du ZIP).

```
[monclubtt_pong]
```

Le visiteur choisit son joueur parmi les licenciés (photo détourée avec liseré blanc, sinon avatar dessiné), puis choisit son adversaire : un joueur du top 10 mondial messieurs ou dames, un autre licencié du club, ou « Au hasard », sur une table aux couleurs du club, vue légèrement inclinée (bord du plateau, filet et balle en relief). Au fond, une rangée de séparations bleu marine porte les logos des partenaires du club (*Mon Club TT › Réglages › Partenaires*), en blanc, à tour de rôle d'un match à l'autre s'ils sont plus nombreux que les 4 panneaux (départ tiré au hasard à chaque visite, pour une exposition égale) ; sans partenaire, le logo ou le nom du club. Les joueurs sont dessinés en position de match (attente, coup droit, revers à chaque frappe), raquette en main, au maillot du club. La liste des 20 adversaires (nom écrit comme sur le site de la WTT, affiché tel quel, photo détourée de la médiathèque et pays, qui habille le joueur aux couleurs de sa sélection) se règle dans *Mon Club TT › Pong* ; elle est pré-remplie avec le classement mondial de la semaine 40 de 2026 et doit être tenue à jour à la main. Score sur un marqueur à fiches, match en une manche de 11 points par défaut, service alterné tous les 2 points. Au doigt sur mobile, à la souris ou aux flèches + espace sur ordinateur.

| Attribut | Valeurs | Défaut | Description |
|----------|---------|--------|-------------|
| `adversaire` | texte | — | Adversaire joué directement après le choix du joueur (sans écran de choix) ; « Changer d'adversaire » donne ensuite accès au top 10 et au club |
| `adversaire_titre` | texte | — | Sous-titre affiché sur l'écran de sélection |
| `adversaire_photo` | ID de média ou URL | — | Photo détourée (PNG transparent) de l'adversaire ; à défaut, avatar dessiné |
| `adversaire_sexe` | `M`, `F` | `M` | Avatar utilisé pour le corps |
| `adversaire_pays` | code pays (`FRA`, `CHN`, `JPN`…) | — | Tenue aux couleurs de la sélection ; à défaut, couleur secondaire du club |
| `manches` | `1`, `3`, `5` | `1` | Nombre de manches du match (en une manche, le marqueur n'affiche que les points) |

**Défi du jour** : chaque jour (changement à minuit, heure de Paris), un même adversaire pour tous les visiteurs, tiré au sort parmi le top 10 mondial et les licenciés. Un écran d'accueil le présente à la première visite de la journée, puis un bandeau reste en haut de la sélection. Le match se joue en une manche, niveau Normal, sans ajustement de force au joueur choisi. Une seule tentative comptée par joueur et par appareil, dès le premier service ; les suivantes se jouent hors classement. Classement du jour sous la sélection, défaites comprises : plus grand écart de points, puis match le plus court ; le vainqueur de la veille y est rappelé. Le classement du jour se vide dans *Mon Club TT › Pong*.

**Effets** : étincelles à chaque frappe, secousse de l'écran sur un smash ou un service rapide gagnant, ralenti quand la balle de match passe la raquette, traînée à grande vitesse. Ni secousse ni ralenti si l'appareil demande de réduire les animations.

**Mode Arcade** (au choix de l'adversaire, à côté du niveau) : le joueur choisit son coup spécial parmi cinq (balle de feu, zigzag, balle fantôme, boomerang, ou glace qui fige l'adversaire une demi-seconde dans un glaçon), gardé sur son appareil ; l'adversaire a un coup attitré tiré de son nom, le même à chaque match. Chaque coup a son picto ; les deux coups sont affichés sous les scores, picto compris. La jauge se remplit vite avec les effets (lifté, coupé, balle courbée), et aussi pendant les échanges longs et à chaque point gagné ; pleine, le joueur brille, et Espace (ou un appui sur l'écran) arme le coup, qui part à la frappe suivante avec un arrêt sur image. L'adversaire a la même jauge. Tous les coups restent renvoyables. Les matchs en mode Arcade sont partagés comme les autres (mode et nombre de coups spéciaux dans le texte), mais n'entrent pas au tableau des meilleurs scores, et le défi du jour se joue toujours en mode Classique.

**Plein écran et musique** : boutons sous la table pour passer en plein écran, couper les effets sonores et la musique. La musique de fond (boucle) se règle dans *Mon Club TT › Pong › Musique* : fichier audio de la médiathèque ou adresse directe d'un fichier MP3/OGG/M4A/WAV (pas de lien YouTube/Spotify). Les navigateurs ne la lancent qu'au premier toucher du visiteur.

**Concours du mois** : chaque licencié a une cote pong, qui démarre à ses points FFTT officiels à son premier match classé du mois (sous son nom de licencié, en mode Classique, contre un joueur du club ou du top 10 mondial). Chaque adversaire a sa propre cote par niveau : ses points FFTT au départ (+300 en Expert, 3 000 pour le top 10 mondial), qui évolue ensuite avec les résultats de tous les joueurs et se garde d'un mois à l'autre, si bien qu'un adversaire que tout le monde bat voit sa cote baisser. Après chaque match, les deux cotes bougent selon le barème FFTT des points classement (`MonClubTT_PongConcours::BAREME`). Le classement, sous la sélection, suit la progression depuis le premier match du mois, à partir de 5 matchs ; une explication repliée le détaille et le champion du mois précédent y est rappelé. Les matchs classés se jouent à force égale (sans ajustement au joueur choisi). Un match classé est déclaré au serveur à son lancement : abandonné, il compte perdu au bout de 30 minutes ou au match suivant du même joueur sur le même appareil. 5 matchs classés par joueur et par jour au plus, pour limiter les dégâts d'un mauvais plaisant qui jouerait exprès sous le nom d'un licencié. Le concours repart à zéro le 1er de chaque mois (son podium entre au palmarès) ; *Mon Club TT › Pong › Concours du mois* permet de retirer un joueur ou de remettre le mois à zéro.

**Meilleurs scores** : les 10 meilleures victoires (contre le top 10 mondial ou un licencié) sont affichées sous la sélection des joueurs, classées par niveau (Expert d'abord), puis écart de points. Commun à tous les visiteurs ; les scores étant déclarés par le navigateur, une case « Vider le tableau » est disponible dans *Mon Club TT › Pong*.

**Modération** (*Mon Club TT › Pong*) : *Prénoms interdits*, un terme par ligne, refuse l'enregistrement d'un visiteur hors club dont le prénom en contient un (sans tenir compte des majuscules, accents, espaces, ponctuation, lettres répétées ni chiffres mis pour des lettres) et retire ceux déjà au tableau, au défi et dans les matchs partagés. *Parties par adresse IP* plafonne les parties enregistrées par heure depuis une même adresse (30 par défaut, 0 sans limite) ; au-delà, on joue toujours, sans enregistrement.

**Page 404** (*Mon Club TT › Pong*) : cochée, une adresse introuvable du site affiche le jeu sous un message « Balle dehors ! », avec un lien vers l'accueil et la recherche, à la place de la page 404 du thème. L'en-tête et le pied du site restent (thème classique ou en blocs), le statut HTTP reste 404. Scores et défi du jour comptent ; le partage d'un match n'y est pas proposé, le lien mènerait à une adresse introuvable.

**Écran d'accueil** : la page du jeu a sa propre appli (« Pong · nom du club », icône au bandeau « PONG »), installable depuis le menu du navigateur, sans bandeau d'invitation. Elle ne couvre que la page du jeu, défis partagés compris. Même réglage que les applis d'équipe (*Mon Club TT › Réglages › Écran d'accueil*).

**Partage** : en fin de match, Facebook, X et WhatsApp partagent un lien vers la page du jeu (`?pong=…`) qui porte les balises Open Graph du match ; l'image (1200×630, joueurs, marqueur, résultat, couleurs du club) est dessinée par le serveur avec GD (police Liberation Sans, licence SIL OFL, dans `assets/fonts/`) et mise en cache dans `wp-content/uploads/monclubtt-pong/` (300 derniers matchs). L'image et la description invitent à jouer, et le lien partagé ouvre le jeu sur un **défi** (bandeau « Relever le défi » : même adversaire, même niveau, verdict en fin de partie). Instagram n'ayant pas de lien de partage web, le bouton utilise le partage natif du téléphone (image en fichier), sinon ouvre l'image à enregistrer. Sans GD, le logo du club sert d'image. Une extension SEO (Yoast, Rank Math…) qui ajoute ses propres balises Open Graph peut entrer en concurrence avec celles du match.

Le plugin ne fournit aucune photo de joueur professionnel : n'utilisez que des images dont le club a les droits, par exemple des photos de Wikimedia Commons sous licence libre. La **légende** de l'image dans la médiathèque sert de crédit, affiché sur l'écran de sélection et sous le jeu (auteur et licence obligatoires pour Commons).

---

## Gestion des équipes

Ancienne extension *TT Team Planner*, intégrée au plugin (`modules/gestion-equipes/`).

**Application du staff.** Une page contenant le shortcode `[tt_team_planner]` (bouton *Créer la page* dans *Gestion des équipes › Général*) est remplacée par l'application, sans le thème. Connexion WordPress requise. Installable sur l'écran d'accueil (PWA) si l'option est cochée ; son service worker ne contrôle que la page de l'application.

**Qui y accède.** Ouvrir l'application, lire ses données comme les modifier demande le droit *Gérer les équipes* (`monclubtt_ge_manage_planner`), que portent les administrateurs, les éditeurs et le rôle **Membre commission équipe**. Ce rôle n'a que ce droit et la lecture : un capitaine qui l'a ouvre l'application, wp-admin le renvoie vers elle et la barre d'admin lui est masquée. Le journal des actions est réservé aux administrateurs.

**Joueurs.** Repris des données FFTT et mis à jour à chaque synchronisation de *Données FFTT*, manuelle ou automatique (dimanche soir et lundi matin). Les informations saisies dans l'application (téléphone, e-mail, équipe habituelle, notes) sont conservées. Le capitaine se nomme par équipe, pour la phase (écran *Effectifs*) et pour une journée (vue *Journée*).

**Migration depuis TT Team Planner.**

1. Désactiver TT Team Planner, **sans le supprimer** (sa suppression efface ses tables). Tant qu'il est actif, la gestion des équipes intégrée reste en pause.
2. *Gestion des équipes › Import / export* : *Importer depuis TT Team Planner* (tables encore présentes sur le site) ou importer le fichier JSON de son export (pour une migration d'un site à l'autre).
3. Vérifier dans l'application, puis supprimer TT Team Planner.

L'import remplace les données de la gestion des équipes (journal des actions et SMS personnels des membres compris) et conserve les identifiants. Les membres qui avaient le rôle *Membre commission équipe* de TT Team Planner reçoivent celui du module. Les liens magiques ne sont pas repris : en renvoyer depuis l'application. L'adresse de l'application et son shortcode ne changent pas, les mobiles où elle est installée continuent de l'ouvrir.

**Export.** *Gestion des équipes › Import / export › Exporter en JSON* : sauvegarde complète, réimportable sur ce site ou un autre.

---

## Génération automatique de pages

Dans *MonClubTT → Équipes* :

1. Cocher les équipes à publier, décocher celles à supprimer
2. Cliquer sur **Appliquer la sélection**

Le plugin crée une page parent *Équipes* et une sous-page par équipe cochée, pré-remplie avec le shortcode correct. Les pages décochées sont envoyées à la corbeille (suppression réversible).

---

## Cache

Les données sont mises en cache via les **transients WordPress** :

| Données | Durée |
|---------|-------|
| Joueurs du club | Jusqu'à la prochaine sync |
| Classement de poule | jusqu'à 8 h ou 13 h ; 30 min du samedi midi au dimanche soir |
| Résultats par journée | jusqu'à 8 h ou 13 h ; 30 min du samedi midi au dimanche soir |
| Feuille de match | 7 jours (résultats passés) |

---

## Hooks pour développeurs

D'autres plugins peuvent consommer les données sans appel API supplémentaire :

```php
// Joueurs (retourne un tableau d'objets Joueur)
$joueurs = apply_filters('monclubtt_get_joueurs', 'MF'); // 'M', 'F' ou 'MF'

// Équipes (retourne un tableau d'objets Equipe)
$equipes = apply_filters('monclubtt_get_equipes', 'MF');

// Classement d'une poule
$classement = apply_filters('monclubtt_get_classement_poule', null, [
    'division' => '198511',
    'poule'    => '1140384',
]);

// Rencontres d'une poule
$rencontres = apply_filters('monclubtt_get_rencontres_poule', null, [
    'division' => '198511',
    'poule'    => '1140384',
]);

// Feuille de match d'une rencontre (renc_id et is_retour se lisent dans le
// champ « lien » des rencontres) : resultat, joueur, partie — ou false
$feuille = apply_filters('monclubtt_get_feuille_rencontre', null, [
    'renc_id'   => '6595431',
    'is_retour' => 0,
]);

// Événements du calendrier (debut, fin, heure, titre, categorie, serie, lieu,
// lien, note, saison, numero…), triés par date
$stages = apply_filters('monclubtt_get_evenements', [], [
    'serie'  => 'stage-multisports', // slugs séparés par des virgules
    'saison' => '2026',              // défaut : toutes
]);

// Comité directeur : [ 'bureau' => [...], 'comite' => [...] ], chaque membre avec
// prenom, nom, photo, posteBureau, commissions, libelleCommissions
$comite = apply_filters('monclubtt_get_comite', [], 'communication'); // vide : tous
```

---

## Prérequis

- WordPress ≥ 6.4
- PHP ≥ 8.4
- Extension cURL activée
- Identifiants API FFTT valides (à demander auprès de la FFTT)

---

## Documentation

| Document | Description |
|----------|-------------|
| [CHANGELOG.md](CHANGELOG.md) | Historique des versions |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Comment contribuer |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Structure du code |
| [docs/API-FFTT.md](docs/API-FFTT.md) | Référence des endpoints FFTT utilisés |
| [docs/DEBUG.md](docs/DEBUG.md) | Diagnostic des problèmes de synchronisation |
| [docs/TDD.md](docs/TDD.md) | Guide TDD pour contribuer |

---

## Licence

[GPLv2](LICENSE)
