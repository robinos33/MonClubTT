<?php
if ( ! defined( 'ABSPATH' ) ) exit;

if ( ! class_exists( 'MonClubTT_AppliWP' ) ) {

/**
 * Appli d'équipe : une page [monclubtt_equipe] peut être ajoutée à l'écran
 * d'accueil du téléphone, sous le nom et le logo du club. La page du jeu de
 * pong [monclubtt_pong] aussi, comme appli à part (« Pong »), sans bandeau.
 *
 * - Manifest propre à chaque page (route REST publique), aux couleurs du club.
 * - L'appli s'ouvre sur une adresse stable (/?monclubtt_appli=M3) qui renvoie
 *   vers la page actuelle de l'équipe : la division, la poule et la page
 *   générée changent à chaque phase, l'icône installée continue de marcher.
 * - Bandeau en bas d'écran qui propose l'installation (bouton natif sur
 *   Android, mode d'emploi sur iPhone).
 *
 * Les règles (noms, sigle, clé d'équipe) sont dans MonClubTT_Appli.
 */
class MonClubTT_AppliWP {

    const REST_NS    = 'monclubtt/v1';
    const PARAM      = 'monclubtt_appli';
    const SHORTCODE  = 'monclubtt_equipe';

    /** Dossier des icônes générées, dans uploads. */
    const DOSSIER_ICONES = 'monclubtt-appli';

    /** À changer quand le dessin des icônes change : les téléphones les rechargent. */
    const VERSION_ICONE = '1';

    /** @var string Fichier principal du plugin (URL des assets). */
    private $fichierPlugin;

    /** @var array<string, mixed>|null|false Contexte de la page courante (false : pas encore calculé). */
    private $contexteCourant = false;

    public function __construct($fichierPlugin) {
        $this->fichierPlugin = $fichierPlugin;
        add_action('rest_api_init', array($this, 'enregistrer_routes'));
        add_action('template_redirect', array($this, 'rediriger_vers_equipe'), 0);
        add_action('wp_head', array($this, 'balises_head'), 2);
        add_action('wp_enqueue_scripts', array($this, 'charger_bandeau'));
    }

    /** Réglage global (Mon Club TT › Réglages), activé par défaut. */
    public static function active() {
        return get_option(MonClubTT_Constantes::MONCLUBTT_APPLI_EQUIPES, '1') === '1';
    }

    // ─── Contexte d'une page ────────────────────────────────────────────────

    /**
     * Ce qu'il faut savoir d'une page pour en faire une appli, null si elle n'en
     * est pas une (réglage désactivé, pas de shortcode, appli="non", page
     * protégée, application de gestion des équipes). Page du jeu de pong :
     * appli du pong.
     *
     * @param WP_Post|null $page
     * @return array<string, mixed>|null
     */
    public function contexte($page) {
        if (!self::active() || !($page instanceof WP_Post) || $page->post_status !== 'publish' || post_password_required($page)) {
            return null;
        }
        $contenu = (string) $page->post_content;
        if (strpos($contenu, '[tt_team_planner') !== false) {
            return null;
        }
        if (strpos($contenu, '[' . self::SHORTCODE) === false) {
            return strpos($contenu, '[monclubtt_pong') !== false ? $this->contextePong($page) : null;
        }
        $shortcodes = MonClubTT_Appli::shortcodesEquipe($contenu);
        if (empty($shortcodes)) {
            return null;
        }
        foreach ($shortcodes as $attributs) {
            if (MonClubTT_Appli::desactiveeParAttribut($attributs)) {
                return null;
            }
        }

        // Une seule équipe : appli de l'équipe. Plusieurs : appli de la page.
        $equipe = null;
        $type   = 'M';
        if (count($shortcodes) === 1) {
            $trouvee = $this->trouverEquipe($shortcodes[0]['iddiv'] ?? '', $shortcodes[0]['idpoule'] ?? '');
            if ($trouvee !== null) {
                list($equipe, $type) = $trouvee;
            }
        }

        $identite = MonClubTT_Appli::identite(monclubtt_nom_club(), $equipe, $type, $shortcodes[0]);
        $lien     = (string) get_permalink($page);

        // L'adresse stable n'est retenue que si elle ramène bien ici (pas un
        // doublon de la page de l'équipe, page en cours de remplacement…).
        $stable = false;
        if ($identite['cle'] !== '') {
            $cle    = MonClubTT_Appli::lireCle($identite['cle']);
            $stable = $cle !== null && $this->pageEquipe($cle['type'], $cle['numero']) === $lien;
        }

        // Portée de l'appli : le dossier de la page, pas tout le site. Sinon le
        // jeu de pong, les articles et la gestion des équipes s'ouvrent dans
        // l'appli de l'équipe, et Android y envoie les liens partagés du site.
        $racine = self::racine();
        $portee = MonClubTT_Appli::dossierParent((string) wp_parse_url($lien, PHP_URL_PATH));
        if (strpos($portee, $racine) !== 0) {
            $portee = $racine;
        }

        return array(
            'page'     => $page,
            'identite' => $identite,
            'stable'   => $stable,
            // Identifiant de l'appli installée : l'adresse stable à la racine,
            // celle des premières versions, pour que les applis déjà installées
            // restent reconnues (et mises à jour) malgré le nouveau départ.
            'id'       => $stable ? self::urlStable($identite['cle']) : $lien,
            // Départ dans la portée : l'adresse stable, posée sur le dossier.
            'depart'   => $stable ? self::urlStable($identite['cle'], $portee) : $lien,
            'portee'   => $portee,
            'lien'     => $lien,
            'icone'    => MonClubTT_Appli::libelleIcone($identite),
            'pong'     => false,
        );
    }

    /**
     * Appli du jeu de pong : sa portée est la page du jeu (défis partagés
     * compris, ?pong=…), elle ne recouvre ni les équipes ni le reste du site.
     *
     * @return array<string, mixed>
     */
    private function contextePong(WP_Post $page) {
        $lien   = (string) get_permalink($page);
        $racine = self::racine();
        $portee = (string) wp_parse_url($lien, PHP_URL_PATH);
        if ($portee === '' || strpos($portee, $racine) !== 0) {
            $portee = $racine;
        }
        return array(
            'page'     => $page,
            'identite' => MonClubTT_Appli::identitePong(monclubtt_nom_club()),
            'stable'   => false,
            'id'       => $lien,
            'depart'   => $lien,
            'portee'   => $portee,
            'lien'     => $lien,
            'icone'    => 'PONG',
            'pong'     => true,
        );
    }

    /** Chemin de l'accueil du site : « / », ou « /club/ » dans un sous-dossier. */
    private static function racine() {
        $racine = (string) wp_parse_url(home_url('/'), PHP_URL_PATH);
        return $racine !== '' ? $racine : '/';
    }

    /** Contexte de la page affichée (calculé une fois par requête). */
    private function contexteCourant() {
        if ($this->contexteCourant === false) {
            $this->contexteCourant = is_singular() ? $this->contexte(get_queried_object()) : null;
        }
        return $this->contexteCourant;
    }

    /**
     * Adresse stable d'une équipe : /?monclubtt_appli=M3, ou posée sur un
     * dossier du site (/competitions/equipes/?monclubtt_appli=M3) : la
     * redirection ne lit que le paramètre, quel que soit le chemin.
     *
     * @param string $cle
     * @param string $dossier Chemin absolu, dans le site (par défaut, l'accueil).
     */
    public static function urlStable($cle, $dossier = '') {
        $base = home_url('/');
        if ($dossier !== '') {
            $racine = self::racine();
            $base   = home_url('/' . ltrim(substr($dossier, strlen($racine)), '/'));
        }
        return add_query_arg(self::PARAM, $cle, $base);
    }

    /**
     * Équipe du club dans cette poule (listes en cache), avec son type.
     *
     * @return array{0: array<string, mixed>, 1: string}|null
     */
    private function trouverEquipe($iddiv, $idpoule) {
        $iddiv   = (string) $iddiv;
        $idpoule = (string) $idpoule;
        if ($iddiv === '' || $idpoule === '') {
            return null;
        }
        foreach ($this->equipesDuClub() as $type => $equipes) {
            foreach ($equipes as $equipe) {
                if ((string) ($equipe['iddiv'] ?? '') === $iddiv && (string) ($equipe['idpoule'] ?? '') === $idpoule) {
                    return array($equipe, $type);
                }
            }
        }
        return null;
    }

    /** @return array{M: array<int, array<string, mixed>>, F: array<int, array<string, mixed>>} */
    private function equipesDuClub() {
        $resultat = array('M' => array(), 'F' => array());
        $numClub  = MonClubTT_ParametresPlugin::getNumClub();
        $api      = MonClubTT_AccesFFTTApi::getInstance();
        if (!$numClub || !is_object($api)) {
            return $resultat;
        }
        foreach (array('M', 'F') as $type) {
            $equipes = $api->getEquipesByClub($numClub, $type);
            $resultat[$type] = is_array($equipes) ? array_values(array_filter($equipes, 'is_array')) : array();
        }
        return $resultat;
    }

    // ─── Redirection de l'adresse stable ────────────────────────────────────

    /**
     * /?monclubtt_appli=M3 : page actuelle de l'équipe 3, l'accueil du site
     * si elle n'en a pas (fin de saison, page retirée).
     */
    public function rediriger_vers_equipe() {
        // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- lien public, lecture seule
        if (!isset($_GET[self::PARAM])) {
            return;
        }
        // phpcs:ignore WordPress.Security.NonceVerification.Recommended
        $cle = MonClubTT_Appli::lireCle(sanitize_text_field(wp_unslash($_GET[self::PARAM])));
        $url = $cle !== null ? $this->pageEquipe($cle['type'], $cle['numero']) : '';

        nocache_headers();
        wp_safe_redirect($url !== '' ? $url : home_url('/'), 302);
        exit;
    }

    /** URL de la page publiée qui affiche l'équipe, '' si aucune. */
    private function pageEquipe($type, $numero) {
        $equipes = $this->equipesDuClub();
        foreach ($equipes[$type] as $equipe) {
            if (MonClubTT_Appli::numeroEquipe((string) ($equipe['libequipe'] ?? '')) !== $numero) {
                continue;
            }
            $url = $this->pagePoule((string) ($equipe['iddiv'] ?? ''), (string) ($equipe['idpoule'] ?? ''));
            if ($url !== '') {
                return $url;
            }
        }
        return '';
    }

    /** Page publiée contenant [monclubtt_equipe] de cette poule ; celle de la seule équipe en priorité. */
    private function pagePoule($iddiv, $idpoule) {
        if ($iddiv === '' || $idpoule === '') {
            return '';
        }
        global $wpdb;
        // phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- ouverture de l'appli seulement
        $lignes = $wpdb->get_results(
            $wpdb->prepare(
                "SELECT ID, post_content FROM {$wpdb->posts}
                 WHERE post_status = 'publish'
                   AND post_type IN ('page', 'post')
                   AND post_content LIKE %s
                   AND post_content LIKE %s
                 ORDER BY ID DESC
                 LIMIT 20",
                '%' . $wpdb->esc_like('[' . self::SHORTCODE) . '%',
                '%' . $wpdb->esc_like($idpoule) . '%'
            )
        );

        $repli = '';
        foreach ((array) $lignes as $ligne) {
            $shortcodes = MonClubTT_Appli::shortcodesEquipe((string) $ligne->post_content);
            foreach ($shortcodes as $attributs) {
                if (($attributs['iddiv'] ?? '') !== $iddiv || ($attributs['idpoule'] ?? '') !== $idpoule) {
                    continue;
                }
                $url = (string) get_permalink((int) $ligne->ID);
                if (count($shortcodes) === 1) {
                    return $url;
                }
                if ($repli === '') {
                    $repli = $url;
                }
            }
        }
        return $repli;
    }

    // ─── Manifest ───────────────────────────────────────────────────────────

    public function enregistrer_routes() {
        register_rest_route(self::REST_NS, '/appli', array(
            'methods'             => 'GET',
            'callback'            => array($this, 'manifest'),
            'permission_callback' => '__return_true',
            'args'                => array(
                'page' => array('required' => true, 'sanitize_callback' => 'absint'),
            ),
        ));
    }

    /** GET /monclubtt/v1/appli?page=ID : Web App Manifest de la page. */
    public function manifest(WP_REST_Request $requete) {
        $contexte = $this->contexte(get_post((int) $requete->get_param('page')));
        if ($contexte === null) {
            return new WP_REST_Response(array('message' => 'Pas d’appli pour cette page.'), 404);
        }

        $identite = $contexte['identite'];
        $couleurs = monclubtt_get_couleurs();

        $reponse = new WP_REST_Response(array(
            // L'identifiant de l'appli installée : stable d'une phase à l'autre.
            'id'               => $contexte['id'],
            'name'             => $identite['nom'],
            'short_name'       => $identite['nom_court'],
            'description'      => $identite['description'],
            'start_url'        => $contexte['depart'],
            'scope'            => $contexte['portee'],
            'display'          => 'standalone',
            'background_color' => '#ffffff',
            'theme_color'      => $couleurs['primaire'],
            'lang'             => 'fr',
            'dir'              => 'ltr',
            'categories'       => array('sports'),
            'icons'            => $this->icones($contexte),
        ), 200);
        $reponse->header('Content-Type', 'application/manifest+json; charset=utf-8');
        $reponse->header('Cache-Control', 'public, max-age=3600');
        return $reponse;
    }

    /**
     * Icônes de l'appli : le logo du club, avec un bandeau « ÉQUIPE 3 » pour
     * une appli d'équipe, rendues à la taille exacte annoncée (Chrome refuse
     * l'installation sur des tailles fausses). Sans GD : le logo tel quel
     * s'il est carré, sinon l'icône du plugin.
     *
     * @param array<string, mixed> $contexte
     * @return array<int, array<string, string>>
     */
    private function icones(array $contexte) {
        $icones = array();
        foreach (array(192, 512) as $taille) {
            $url = $this->iconeGeneree($contexte, $taille);
            if ($url === null) {
                $icones = array();
                break;
            }
            $icones[] = array('src' => $url, 'sizes' => $taille . 'x' . $taille, 'type' => 'image/png', 'purpose' => 'any');
        }
        if (!empty($icones)) {
            return $icones;
        }

        $source = self::sourceIcone();
        if ($source !== null && $source['largeur'] === $source['hauteur'] && $source['largeur'] >= 144) {
            return array(array('src' => $source['url'], 'sizes' => $source['largeur'] . 'x' . $source['hauteur'], 'type' => self::typeImage($source['url']), 'purpose' => 'any'));
        }
        return array(
            array('src' => $this->iconePlugin(192), 'sizes' => '192x192', 'type' => 'image/png', 'purpose' => 'any'),
            array('src' => $this->iconePlugin(512), 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'any'),
        );
    }

    /**
     * Image du logo de l'icône : logo du club s'il est carré, sinon icône du
     * site, sinon logo du club tel qu'il est. null sans aucun des deux.
     *
     * @return array{chemin: string, url: string, largeur: int, hauteur: int}|null
     */
    private static function sourceIcone() {
        $logo  = self::image((int) get_option(MonClubTT_Constantes::MONCLUBTT_LOGO, 0));
        $icone = self::image((int) get_option('site_icon', 0));
        if ($logo !== null && $logo['largeur'] === $logo['hauteur']) {
            return $logo;
        }
        return $icone !== null ? $icone : $logo;
    }

    /** @return array{chemin: string, url: string, largeur: int, hauteur: int}|null */
    private static function image($id) {
        if ($id <= 0) {
            return null;
        }
        $chemin = (string) get_attached_file($id);
        $image  = wp_get_attachment_image_src($id, 'full');
        if ($chemin === '' || !is_readable($chemin) || !is_array($image) || empty($image[0])) {
            return null;
        }
        return array('chemin' => $chemin, 'url' => (string) $image[0], 'largeur' => (int) $image[1], 'hauteur' => (int) $image[2]);
    }

    /**
     * URL de l'icône générée pour cette appli, à cette taille. Rendue une fois,
     * gardée dans uploads/monclubtt-appli/ ; le nom du fichier change avec le
     * logo, le texte ou la couleur, pour que les téléphones la rechargent.
     * null sans GD ou sans dossier inscriptible.
     *
     * @param array<string, mixed> $contexte
     */
    private function iconeGeneree(array $contexte, $taille) {
        $identite = $contexte['identite'];
        $nom      = $identite['cle'] !== '' ? strtolower($identite['cle']) : 'p' . (int) $contexte['page']->ID;
        return self::urlIcone($nom, (string) $contexte['icone'], $taille);
    }

    /**
     * URL d'une icône générée, pour toute appli du plugin (équipe, pong,
     * gestion des équipes). $nom identifie l'appli dans le nom du fichier.
     *
     * @return string|null
     */
    public static function urlIcone($nom, $libelle, $taille) {
        if (!MonClubTT_AppliIcone::disponible()) {
            return null;
        }
        $source   = self::sourceIcone();
        $chemin   = $source !== null ? $source['chemin'] : plugin_dir_path(MONCLUBTT_PLUGIN_FILE) . 'modules/gestion-equipes/assets/icons/icon-512.png';
        $couleur  = monclubtt_get_couleurs()['primaire'];
        $police   = plugin_dir_path(MONCLUBTT_PLUGIN_FILE) . 'assets/fonts/LiberationSans-Bold.ttf';

        $empreinte = substr(md5(implode('|', array(self::VERSION_ICONE, $chemin, (string) @filemtime($chemin), $libelle, $couleur))), 0, 10); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged -- fichier absent : empreinte sans date
        $uploads   = wp_upload_dir(null, false);
        $dossier   = trailingslashit($uploads['basedir']) . self::DOSSIER_ICONES;
        $fichier   = $nom . '-' . (int) $taille . '-' . $empreinte . '.png';

        if (!file_exists($dossier . '/' . $fichier)) {
            $png = MonClubTT_AppliIcone::rendre((int) $taille, $chemin, $libelle, $couleur, $police);
            if ($png === null || !wp_mkdir_p($dossier)) {
                return null;
            }
            foreach ((array) glob($dossier . '/' . $nom . '-' . (int) $taille . '-*.png') as $ancien) {
                wp_delete_file($ancien);
            }
            if (file_put_contents($dossier . '/' . $fichier, $png) === false) { // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_file_put_contents
                return null;
            }
        }
        return trailingslashit($uploads['baseurl']) . self::DOSSIER_ICONES . '/' . $fichier;
    }

    /** Icône pour l'iPhone (apple-touch-icon) et le bandeau. */
    private function iconeTactile(array $contexte) {
        $generee = $this->iconeGeneree($contexte, 180);
        if ($generee !== null) {
            return $generee;
        }
        $source = self::sourceIcone();
        return $source !== null ? $source['url'] : $this->iconePlugin(192);
    }

    private function iconePlugin($taille) {
        return plugins_url('modules/gestion-equipes/assets/icons/icon-' . (int) $taille . '.png', $this->fichierPlugin);
    }

    private static function typeImage($url) {
        $type = wp_check_filetype((string) wp_parse_url($url, PHP_URL_PATH));
        return $type['type'] ? (string) $type['type'] : 'image/png';
    }

    // ─── Page ───────────────────────────────────────────────────────────────

    public function balises_head() {
        $contexte = $this->contexteCourant();
        if ($contexte === null) {
            return;
        }
        $couleurs = monclubtt_get_couleurs();
        $manifest = add_query_arg('page', (int) $contexte['page']->ID, rest_url(self::REST_NS . '/appli'));

        echo '<link rel="manifest" href="' . esc_url($manifest) . '">' . "\n";
        echo '<meta name="theme-color" content="' . esc_attr($couleurs['primaire']) . '">' . "\n";
        echo '<meta name="mobile-web-app-capable" content="yes">' . "\n";
        echo '<meta name="apple-mobile-web-app-capable" content="yes">' . "\n";
        echo '<meta name="apple-mobile-web-app-title" content="' . esc_attr($contexte['identite']['nom_court']) . '">' . "\n";
        echo '<link rel="apple-touch-icon" href="' . esc_url($this->iconeTactile($contexte)) . '">' . "\n";
    }

    public function charger_bandeau() {
        $contexte = $this->contexteCourant();
        if ($contexte === null || $contexte['pong']) {
            return;
        }
        $fichier = plugin_dir_path($this->fichierPlugin) . 'assets/mon-club-tt-appli.js';
        wp_enqueue_script('monclubtt-appli-js', plugins_url('/assets/mon-club-tt-appli.js', $this->fichierPlugin), array(), (string) filemtime($fichier), true);
        $identite = $contexte['identite'];
        wp_localize_script('monclubtt-appli-js', 'MonClubTTAppli', array(
            // Bandeau fermé : mémorisé par équipe (ou par page).
            'cle'      => $identite['cle'] !== '' ? $identite['cle'] : 'p' . (int) $contexte['page']->ID,
            'nom'      => $identite['accroche'],
            'equipe'   => $identite['cle'] !== '',
            'icone'    => $this->iconeTactile($contexte),
            // Sur iPhone, l'écran d'accueil garde l'adresse affichée : on y met
            // l'adresse stable pour que l'icône survive au changement de phase.
            'stable'   => $contexte['stable'] ? $contexte['depart'] : '',
        ));
    }
}

}
