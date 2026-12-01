<?php
/**
 * Données des captures : la démo Playground (licenciés, pong), puis des pages
 * d'équipe branchées sur la FFTT fictive (mu-plugins/fftt-fictif.php).
 * Lancé par captures.sh via wp eval-file.
 */
if ( ! defined( 'ABSPATH' ) ) exit;

require WP_PLUGIN_DIR . '/mon-club-tt/demo/playground/seed.php';

// Licenciés relus depuis la FFTT fictive, aux progressions variées.
$cle = MonClubTT_AccesFFTTApi::getInstance()->buildCacheKeyPublic('joueurs_club', array('numclu' => '99999999'));
delete_transient($cle);
delete_transient($cle . '__updated_at');

update_option(MonClubTT_Constantes::MONCLUBTT_NOM_CLUB, 'US Pongistes');

foreach (array(
    'equipe-1'      => array('Équipe 1', '[monclubtt_equipe iddiv="900001" idpoule="910001"]'),
    'equipe-dames'  => array('Dames 1', '[monclubtt_equipe iddiv="900004" idpoule="910004"]'),
) as $slug => $page) {
    wp_insert_post(array('post_type' => 'page', 'post_status' => 'publish', 'post_name' => $slug, 'post_title' => $page[0], 'post_content' => $page[1]));
}
flush_rewrite_rules();
