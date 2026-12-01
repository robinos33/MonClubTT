# Shortcodes

Tous les shortcodes du plugin, avec exemples à copier, sont aussi listés dans *Mon Club TT › Shortcodes*. Le jeu de pong a sa propre page : [PONG.md](PONG.md).

## Liste des joueurs

```
[monclubtt_joueurs type="MF"]
```

| Attribut | Valeurs | Défaut | Description |
|----------|---------|--------|-------------|
| `type` | `M`, `F`, `MF` | `MF` | Sexe affiché |

Au-dessus de la liste, le podium Top Progression montre les 3 plus fortes progressions du mois ou de la saison : joueurs dessinés en pose de victoire, aux couleurs du club, avec leur photo détourée. Les têtes suivent le curseur (ou le doigt posé sur le podium) et reviennent à leur pose après 2,5 s sans mouvement ; elles restent fixes si l'appareil demande de réduire les animations.

## Page d'équipe

```
[monclubtt_equipe iddiv="198511" idpoule="1140384"]
```

Les valeurs `iddiv` et `idpoule` sont générées automatiquement dans *Mon Club TT › Données FFTT › Équipes*.  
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

## Calendrier du club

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

## Comité directeur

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
