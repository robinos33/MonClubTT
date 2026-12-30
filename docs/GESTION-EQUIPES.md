# Gestion des équipes

Ancienne extension *TT Team Planner*, intégrée au plugin (`modules/gestion-equipes/`).

**Application du staff.** Une page contenant le shortcode `[tt_team_planner]` (bouton *Créer la page* dans *Gestion des équipes › Général*) est remplacée par l'application, sans le thème. Connexion WordPress requise. Installable sur l'écran d'accueil (PWA) si l'option est cochée ; son service worker ne contrôle que la page de l'application.

**Qui y accède.** Ouvrir l'application, lire ses données comme les modifier demande le droit *Gérer les équipes* (`monclubtt_ge_manage_planner`), que portent les administrateurs, les éditeurs et le rôle **Membre commission équipe**. Ce rôle n'a que ce droit et la lecture : un capitaine qui l'a ouvre l'application, wp-admin le renvoie vers elle et la barre d'admin lui est masquée. Le journal des actions est réservé aux administrateurs.

**Joueurs.** Repris des données FFTT et mis à jour à chaque synchronisation de *Données FFTT*, manuelle ou automatique (dimanche soir et lundi matin). Les informations saisies dans l'application (téléphone, e-mail, équipe habituelle, commentaires) sont conservées. Le capitaine se nomme par équipe, pour la phase (écran *Effectifs*) et pour une journée (vue *Journée*).

**Bilan d'une journée.** La vue *Journée* s'ouvre sur l'onglet *📊 Bilan* : toutes les équipes de la journée sur un écran, avec en tête ce qui manque (places à pourvoir, joueurs placés indispo ou brûlés, brûlages projetés, joueurs à confirmer). Une équipe est *prête* quand ses 4 joueurs sont placés sans indispo ni brûlé. Un slot vide ouvre le choix du joueur, l'en-tête d'une équipe ouvre sa composition ; les joueurs dispo non placés et le nombre de joueurs sans réponse suivent. Les verdicts sont ceux de l'image de partage.

**Commentaires.** Deux par joueur, en onglets sur sa fiche. *Commission* : interne, modifiable avec ✏️, jamais montré au joueur. *Joueur* : le « Message à la commission équipes » qu'il écrit sous ses disponibilités, depuis son lien personnel ; en lecture seule dans l'application, le dernier message remplace le précédent. Un message sans disponibilité ne vaut pas réponse : la relance automatique part quand même.

**Demande de dispos par mail.** Écran *Joueurs* › *Sélectionner*, puis *✉️ Envoyer…* : choisir la phase (1 ou 2) et relire l'objet et le message, proposés par défaut et modifiables pour cet envoi (l'objet reste précédé du nom du club entre crochets). Le mail liste les journées à venir de la phase et porte le logo du club (réglages du plugin, à défaut l'icône du site). Le lien personnel expire à la fin du dernier jour de la dernière journée de la phase ; une phase sans date saisie ou déjà terminée ne peut pas être choisie. La relance automatique (7 jours sans réponse) reprend la phase et l'échéance du premier envoi, avec son propre texte.

**Migration depuis TT Team Planner.**

1. Désactiver TT Team Planner, **sans le supprimer** (sa suppression efface ses tables). Tant qu'il est actif, la gestion des équipes intégrée reste en pause.
2. *Gestion des équipes › Import / export* : *Importer depuis TT Team Planner* (tables encore présentes sur le site) ou importer le fichier JSON de son export (pour une migration d'un site à l'autre).
3. Vérifier dans l'application, puis supprimer TT Team Planner.

L'import remplace les données de la gestion des équipes (journal des actions et SMS personnels des membres compris) et conserve les identifiants. Les membres qui avaient le rôle *Membre commission équipe* de TT Team Planner reçoivent celui du module. Les liens magiques ne sont pas repris : en renvoyer depuis l'application. L'adresse de l'application et son shortcode ne changent pas, les mobiles où elle est installée continuent de l'ouvrir.

**Export.** *Gestion des équipes › Import / export › Exporter en JSON* : sauvegarde complète, réimportable sur ce site ou un autre.
