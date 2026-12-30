<?php
if ( ! defined( 'ABSPATH' ) ) exit;

if (!class_exists('MonClubTT_Joueur')) {

    class MonClubTT_Joueur {

        /** Champ 'type' de l'API : licence compétition (ex-traditionnelle). */
        const LICENCE_COMPETITION = 'T';

        /**
         * Types qui permettent de jouer en compétition. 'A' n'est pas documenté,
         * mais ses titulaires disputent des matchs officiels toute la saison.
         */
        const LICENCES_COMPETITION = array(self::LICENCE_COMPETITION, 'A');

        private $nom;
        private $prenom;
        private $sexe;
        private $licence;
        private $club;
        private $classement;
        private $categorie;
        private $etranger;
        private $photoUrl = '';
        private $licenceValidee;
        private $typeLicence;

        /**
         * Initialisation du joueur depuis les données xml_licence_b.php
         * @param array $donnees Données brutes retournées par l'API
         */
        public function __construct($donnees) {
            $this->setClassement($donnees);
            $this->setClub($donnees['numclub'] ?? '');
            $this->setNom($donnees['nom'] ?? '');
            $this->setPrenom($donnees['prenom'] ?? '');
            $this->setSexe($donnees['sexe'] ?? '');
            $this->setLicence($donnees['licence'] ?? '');
            $this->setCategorie($donnees['cat'] ?? '');
            $this->setEtranger($donnees['natio'] ?? 'F');
            $this->setLicenceValidee($donnees['validation'] ?? '');
            $this->setTypeLicence($donnees['type'] ?? self::LICENCE_COMPETITION);
        }

        public function getNom() {
            return $this->nom;
        }

        public function getPrenom() {
            return $this->prenom;
        }

        public function getSexe() {
            return $this->sexe;
        }

        public function getLicence() {
            return $this->licence;
        }

        public function getClub() {
            return $this->club;
        }

        /**
         * @return MonClubTT_Classement
         */
        public function getClassement() {
            return $this->classement;
        }

        public function setNom($nom) {
            $this->nom = $nom;
        }

        public function setPrenom($prenom) {
            $this->prenom = $prenom;
        }

        public function setSexe($sexe) {
            $this->sexe = $sexe;
        }

        public function setLicence($licence) {
            $this->licence = $licence;
        }

        public function setClub($numClub) {
            $this->club = $numClub;
        }

        public function setClassement($donnees) {
            $this->classement = new MonClubTT_Classement($donnees);
        }

        public function getCategorie() {
            return $this->categorie;
        }

        public function setCategorie($categorie) {
            $this->categorie = $categorie;
        }

        public function getPhotoUrl() {
            return $this->photoUrl;
        }

        public function setPhotoUrl($photoUrl) {
            $this->photoUrl = (string) $photoUrl;
        }

        public function getEtranger() {
            return $this->etranger;
        }

        public function setEtranger($natio) {
            $this->etranger = ($natio === 'E');
        }

        public function isEtranger() {
            return $this->etranger;
        }

        /**
         * 'validation' porte la date de validation de la licence pour la saison
         * en cours ; un élément XML vide (licence non reprise) arrive en tableau.
         */
        public function setLicenceValidee($validation) {
            $this->licenceValidee = is_string($validation) && trim($validation) !== '';
        }

        public function isLicenceValidee() {
            return $this->licenceValidee;
        }

        /**
         * 'type' : T et A = compétition, P = loisir, I = découverte, E = événementiel.
         * Un élément XML vide arrive en tableau. Champ absent des données :
         * type inconnu, le joueur n'est pas signalé à tort.
         */
        public function setTypeLicence($type) {
            $this->typeLicence = is_string($type) ? trim($type) : '';
        }

        public function getTypeLicence() {
            return $this->typeLicence;
        }

        /** Licence compétition validée pour la saison en cours. */
        public function hasLicenceCompetition() {
            return $this->licenceValidee && in_array($this->typeLicence, self::LICENCES_COMPETITION, true);
        }

    }

}
