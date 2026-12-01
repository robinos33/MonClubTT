# Hooks pour développeurs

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
