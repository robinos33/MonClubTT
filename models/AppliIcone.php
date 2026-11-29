<?php
if ( ! defined( 'ABSPATH' ) ) exit;

if ( ! class_exists( 'MonClubTT_AppliIcone' ) ) {

/**
 * Icône d'une appli de l'écran d'accueil, rendue avec GD : le logo du club
 * sur fond blanc, et un bandeau aux couleurs du club qui dit de quelle appli
 * il s'agit (« ÉQUIPE 3 », « PONG »). Sans bandeau, le logo seul.
 *
 * L'image fait exactement la taille demandée : le manifest annonce des tailles
 * vraies, quel que soit le format du logo d'origine.
 * Aucune dépendance à WordPress : chemins et textes sont fournis par l'appelant.
 */
class MonClubTT_AppliIcone {

    /** Hauteur du bandeau, en part de l'icône. */
    const BANDEAU = 0.30;

    /** GD avec PNG disponible. */
    public static function disponible() {
        return function_exists('imagecreatetruecolor') && function_exists('imagepng');
    }

    /**
     * @param int    $taille  Côté de l'icône, en pixels.
     * @param string $source  Image du logo (chemin), '' pour un fond uni.
     * @param string $libelle Texte du bandeau, '' pour ne pas en mettre.
     * @param string $couleur Couleur du bandeau (#rrggbb).
     * @param string $police  Police TrueType du bandeau.
     * @return string|null PNG binaire, null si GD est indisponible.
     */
    public static function rendre($taille, $source, $libelle, $couleur, $police) {
        if (!self::disponible()) {
            return null;
        }
        $n  = max(16, (int) $taille);
        $im = imagecreatetruecolor($n, $n);
        imagealphablending($im, true);
        imagefilledrectangle($im, 0, 0, $n - 1, $n - 1, imagecolorallocate($im, 255, 255, 255));

        // Sans FreeType, pas de texte lisible : le logo seul.
        $libelle = self::freetype($police) ? trim((string) $libelle) : '';
        $bandeau = $libelle !== '' ? (int) round($n * self::BANDEAU) : 0;

        $marge = (int) round($n * ($bandeau > 0 ? 0.07 : 0.10));
        self::logo($im, $source, $marge, $marge, $n - 2 * $marge, $n - $bandeau - 2 * $marge);

        if ($bandeau > 0) {
            list($r, $g, $b) = self::rgb($couleur);
            imagefilledrectangle($im, 0, $n - $bandeau, $n - 1, $n - 1, imagecolorallocate($im, $r, $g, $b));
            $encre = self::clair($r, $g, $b) ? imagecolorallocate($im, 0x23, 0x34, 0x4a) : imagecolorallocate($im, 255, 255, 255);
            self::texte($im, $police, $libelle, $n, $n - $bandeau, $bandeau, $encre);
        }

        ob_start();
        imagepng($im, null, 9);
        imagedestroy($im);
        return (string) ob_get_clean();
    }

    /** FreeType réellement opérationnel avec cette police (mesure d'essai). */
    private static function freetype($police) {
        return function_exists('imagettfbbox') && is_readable((string) $police)
            && is_array(@imagettfbbox(12, 0, $police, 'A')); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged -- avertissement attendu sans FreeType
    }

    /** Logo réduit (ou agrandi) pour tenir dans la boîte, centré, transparence gardée. */
    private static function logo($im, $source, $x, $y, $largeur, $hauteur) {
        if ($source === '' || !is_readable($source) || $largeur < 1 || $hauteur < 1) {
            return;
        }
        $src = @imagecreatefromstring((string) file_get_contents($source)); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged, WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- image locale, illisible : pas de logo
        if (!$src) {
            return;
        }
        $sw = imagesx($src);
        $sh = imagesy($src);
        $k  = min($largeur / $sw, $hauteur / $sh);
        $w  = max(1, (int) round($sw * $k));
        $h  = max(1, (int) round($sh * $k));
        imagecopyresampled($im, $src, (int) round($x + ($largeur - $w) / 2), (int) round($y + ($hauteur - $h) / 2), 0, 0, $w, $h, $sw, $sh);
        imagedestroy($src);
    }

    /** Texte centré dans le bandeau, réduit jusqu'à tenir dans 86 % de la largeur. */
    private static function texte($im, $police, $texte, $n, $haut, $bandeau, $encre) {
        $taille = $bandeau * 0.42;
        while ($taille > 6 && self::largeur($police, $taille, $texte) > $n * 0.86) {
            $taille -= 0.5;
        }
        // Centrage sur la hauteur des capitales : l'accent de « É » déborde au-dessus.
        $h        = imagettfbbox($taille, 0, $police, 'H');
        $capitale = abs($h[7] - $h[1]);
        $x        = ($n - self::largeur($police, $taille, $texte)) / 2;
        $y        = $haut + ($bandeau + $capitale) / 2;
        imagettftext($im, $taille, 0, (int) round($x), (int) round($y), $encre, $police, $texte);
    }

    private static function largeur($police, $taille, $texte) {
        $b = imagettfbbox($taille, 0, $police, $texte);
        return abs($b[2] - $b[0]);
    }

    /** @return array{0: int, 1: int, 2: int} */
    private static function rgb($hex) {
        $hex = ltrim((string) $hex, '#');
        if (!preg_match('/^[0-9a-f]{6}$/i', $hex)) {
            $hex = '23344a';
        }
        $v = hexdec($hex);
        return array(($v >> 16) & 255, ($v >> 8) & 255, $v & 255);
    }

    /** Le texte foncé (#23344a) contraste-t-il mieux que le blanc sur cette couleur ? (luminance relative, WCAG) */
    private static function clair($r, $g, $b) {
        $lum = function ($r, $g, $b) {
            $lin = function ($c) {
                $c /= 255;
                return $c <= 0.03928 ? $c / 12.92 : pow(($c + 0.055) / 1.055, 2.4);
            };
            return 0.2126 * $lin($r) + 0.7152 * $lin($g) + 0.0722 * $lin($b);
        };
        $fond  = $lum($r, $g, $b);
        $fonce = $lum(0x23, 0x34, 0x4a);
        return ($fond + 0.05) / ($fonce + 0.05) > 1.05 / ($fond + 0.05);
    }
}

}
