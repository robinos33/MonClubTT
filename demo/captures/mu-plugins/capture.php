<?php
/**
 * Plugin Name: Mise en scène des captures
 * Description: Avec ?capture=<scène>, connecte l'administrateur, joue la scène (clics) et isole le bloc du plugin avant la capture de Chrome headless. Environnement de captures uniquement.
 */
if ( ! defined( 'ABSPATH' ) ) exit;
if ( wp_get_environment_type() !== 'local' ) return;

function capture_scene() {
    return isset($_GET['capture']) ? sanitize_key(wp_unslash($_GET['capture'])) : '';
}

// Chrome headless n'a pas de session : la scène connecte l'admin et pose un
// cookie persistant, repris par l'admin et les appels AJAX de la page.
add_filter('determine_current_user', function ($id) {
    return capture_scene() !== '' ? 1 : $id;
}, 99);
add_action('init', function () {
    if (capture_scene() !== '' && !isset($_COOKIE[LOGGED_IN_COOKIE])) {
        wp_set_auth_cookie(1, true);
    }
});
add_filter('show_admin_bar', function ($afficher) {
    return capture_scene() !== '' ? false : $afficher;
});

/**
 * Scènes : bloc à isoler (sélecteur, largeur en px) et clics à jouer.
 * Le bloc est sorti du thème (position fixe en haut à gauche, le reste
 * masqué) ; captures.sh rogne ensuite l'image autour.
 */
function capture_scenes() {
    $social = array('#monclubtt-social-canvas', 540, '');
    return array(
        // Page d'équipe : classement et dernière journée, feuille de match ouverte.
        'feuille' => array('.monclubtt-div', 760, "jQuery.fx.off = true;
            attendre('.monclubtt-expandable', function () {
              var tables = Array.prototype.filter.call(document.querySelectorAll('.monclubtt-rencontres'), function (t) { return t.querySelector('.monclubtt-expandable'); });
              var garde = tables[tables.length - 1];
              document.querySelectorAll('.monclubtt-rencontres').forEach(function (t) { if (t !== garde) t.style.display = 'none'; });
              var l = Array.prototype.filter.call(garde.querySelectorAll('.monclubtt-expandable'), function (r) { return /PONGISTES/.test(r.textContent); })[0];
              // Le clic n'est écouté qu'une fois le ready de jQuery passé, parfois après load.
              (function cliquer(n) {
                var pret = ((jQuery._data(document, 'events') || {}).click || []).some(function (h) { return h.selector === '.monclubtt-expandable'; });
                if (pret) return l && l.click();
                if (n < 50) setTimeout(function () { cliquer(n + 1); }, 100);
              })(0);
            });"),
        // Jeu de pong, écran d'accueil du défi du jour.
        'pong-defi' => array('.monclubtt-pong', 430, ''),
        // Jeu de pong : match contre un joueur du top 10 mondial, prêt au service.
        'pong-match' => array('.monclubtt-pong', 430, "attendre('.pong-defi-accueil .pong-bouton--secondaire', function (b) { b.click(); });
            setTimeout(function () {
              var c = Array.prototype.filter.call(document.querySelectorAll('.pong-selection:not(.pong-choix-adv) .pong-carte'), function (c) { return /ROUSSEAU/.test(c.textContent); })[0];
              if (c) c.click();
              setTimeout(function () {
                var v = Array.prototype.filter.call(document.querySelectorAll('.pong-choix-adv .pong-carte'), function (c) { return /LEBRUN/.test(c.textContent); })[0];
                if (v) v.click();
              }, 900);
            }, 900);"),
        // Liste des joueurs et podium Top Progression.
        'joueurs' => array('.monclubtt-div', 760, ''),
        // Visuels réseaux sociaux.
        'social-resultats' => $social,
        'social-perfs'     => $social,
        'social-prog-mens' => $social,
    );
}

add_action('wp_head', 'capture_style', 999);
add_action('admin_head', 'capture_style', 999);
function capture_style() {
    $scenes = capture_scenes();
    $scene  = capture_scene();
    if (!isset($scenes[$scene])) {
        return;
    }
    list($sel, $largeur) = $scenes[$scene];
    echo '<style>html, body, #wpwrap, #wpcontent, #wpbody { background: #f3f6fc !important; }'
        . ' body * { visibility: hidden !important; } ' . $sel . ', ' . $sel . ' * { visibility: visible !important; }'
        . ' ' . $sel . ' { position: fixed !important; left: 40px !important; top: 40px !important; width: ' . (int) $largeur . 'px !important;'
        . ' height: auto !important; max-width: none !important; margin: 0 !important; z-index: 99999; }'
        . '</style>';
}

add_action('wp_footer', 'capture_script', 999);
add_action('admin_footer', 'capture_script', 999);
function capture_script() {
    $scenes = capture_scenes();
    $scene  = capture_scene();
    if (!isset($scenes[$scene])) {
        return;
    }
    $js = $scenes[$scene][2];
    if (strpos($scene, 'social-') === 0) {
        $js = "attendre('input[name=visuel][value=" . esc_js(substr($scene, 7)) . "]', function (r) { r.click(); r.dispatchEvent(new Event('change', { bubbles: true })); });";
    }
    echo '<script>window.addEventListener("load", function () {'
        . ' function attendre(sel, fn, n) { n = n || 0; var e = document.querySelector(sel); if (e) return fn(e); if (n < 100) setTimeout(function () { attendre(sel, fn, n + 1); }, 100); }'
        . ' ' . $js . ' });</script>';
}
