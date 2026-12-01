# Administration

## Menu *Mon Club TT*

- **Données FFTT** — onglets *Joueurs* (licenciés, photos), *Équipes* (génération / suppression automatique des pages d'équipe, corbeille réversible) et *Connexion* (identifiants de l'API, synchronisation, logs de l'API activables pour diagnostiquer un problème). La synchronisation se lance aussi seule, le dimanche à 20 h et le lundi à 6 h (heure du site) ; un échec s'affiche sous la date de la dernière synchronisation
- **Gestion des équipes** — réglages de l'application du staff : PWA, SMS, équipes et dates des journées, joueurs et rencontres jouées (importées des feuilles de match FFTT), règles de brûlage, import / export
- **Widget tableau de bord** avec bouton de synchronisation rapide
- **Calendrier** — événements saisis à la main ou importés du tableur de la saison (CSV ou JSON), rangés par série et par catégorie
- **Comité directeur** — fiche par membre (photo, prénom, nom, poste au bureau, commissions cochées, ordre) ; commissions dans *Comité directeur › Commissions*
- **Shortcodes** — tous les shortcodes du plugin, avec exemples à copier en un clic, attributs et slugs disponibles sur le site
- **Pong**, **Réglages** (nom, logo et couleurs du club, partenaires)
- **Réseaux sociaux** — visuels prêts à poster (Top Progression, nouveaux paliers de points, et pour le dernier week-end de championnat : résultats des équipes, top perfs, cartons pleins, victoires à la belle), générés dans le navigateur et téléchargeables en PNG portrait 4:5 (1080 × 1350, affiché en entier dans le fil Instagram et Facebook), avec un texte de publication pré-rempli. « Créer un article » en fait un brouillon : visuel en image à la une (avec texte alternatif), légende et données en texte, catégorie par visuel et lien de fin réglables ; un second clic pour la même période propose l'article existant. Depuis l'éditeur d'un article publié, « Publier sur les réseaux » le partage sur Facebook et Instagram avec un texte par réseau, jusqu'à 10 photos et l'historique des publications, en deux modes choisis réseau par réseau : **partage manuel** pour tous les comptes (texte à copier, photos prêtes à poster, partage du téléphone vers l'appli) ou **publication automatique** par l'API Graph de Meta pour une Page Facebook et un compte Instagram professionnel (app Meta du club, réglages *Réseaux sociaux*). Balises Open Graph sur les articles si aucune extension SEO ne les fournit

## Désinstallation

Supprimer le plugin ne touche à aucune donnée, sauf si la case *Mon Club TT › Réglages › Suppression du plugin* est cochée : la suppression efface alors réglages et identifiants, gestion des équipes, calendrier, comité, scores et images du pong. Pages, articles et médiathèque restent.

## Génération automatique de pages

Dans *Mon Club TT › Données FFTT › Équipes* :

1. Cocher les équipes à publier, décocher celles à supprimer
2. Cliquer sur **Appliquer la sélection**

Le plugin crée une page parent *Équipes* et une sous-page par équipe cochée, pré-remplie avec le shortcode correct. Les pages décochées sont envoyées à la corbeille (suppression réversible).

## Cache

Les données sont mises en cache via les **transients WordPress** :

| Données | Durée |
|---------|-------|
| Joueurs du club | Jusqu'à la prochaine sync |
| Classement de poule | jusqu'à 8 h ou 13 h ; 30 min du samedi midi au dimanche soir |
| Résultats par journée | jusqu'à 8 h ou 13 h ; 30 min du samedi midi au dimanche soir |
| Feuille de match | 7 jours (résultats passés) |
