<?php

declare(strict_types=1);

namespace MonClubTT\Tests\Unit;

use MonClubTT_AppliIcone;
use PHPUnit\Framework\TestCase;

require_once __DIR__ . '/../../models/AppliIcone.php';

/**
 * Icône d'une appli de l'écran d'accueil (logo et bandeau), rendue avec GD.
 */
final class AppliIconeTest extends TestCase
{
    private const POLICE = __DIR__ . '/../../assets/fonts/LiberationSans-Bold.ttf';
    private const LOGO   = __DIR__ . '/../../modules/gestion-equipes/assets/icons/icon-192.png';

    protected function setUp(): void
    {
        if (!MonClubTT_AppliIcone::disponible()) {
            $this->markTestSkipped('GD indisponible.');
        }
    }

    public function test_should_render_png_of_exactly_the_announced_size(): void
    {
        foreach (array(180, 192, 512) as $taille) {
            $png    = (string) MonClubTT_AppliIcone::rendre($taille, self::LOGO, 'ÉQUIPE 3', '#0d6b4a', self::POLICE);
            $infos  = getimagesizefromstring($png);

            $this->assertSame(array($taille, $taille, 'image/png'), array($infos[0], $infos[1], $infos['mime']));
        }
    }

    public function test_should_paint_label_band_in_club_colour(): void
    {
        $im = imagecreatefromstring((string) MonClubTT_AppliIcone::rendre(512, self::LOGO, 'ÉQUIPE 3', '#0d6b4a', self::POLICE));

        // Coin bas gauche : le bandeau ; coin haut gauche : le fond blanc.
        $this->assertSame(0x0d6b4a, imagecolorat($im, 2, 509) & 0xffffff);
        $this->assertSame(0xffffff, imagecolorat($im, 2, 2) & 0xffffff);
    }

    public function test_should_paint_taller_band_for_two_lines(): void
    {
        $im = imagecreatefromstring((string) MonClubTT_AppliIcone::rendre(512, self::LOGO, "GESTION\nÉQUIPES", '#0d6b4a', self::POLICE));

        // 35 % depuis le bas : bandeau sur deux lignes, fond blanc sur une seule.
        $this->assertSame(0x0d6b4a, imagecolorat($im, 2, 333) & 0xffffff);
        $this->assertSame(0xffffff, imagecolorat($im, 2, 300) & 0xffffff);
    }

    public function test_should_render_logo_alone_without_label_or_logo_file(): void
    {
        $im = imagecreatefromstring((string) MonClubTT_AppliIcone::rendre(192, '/chemin/inexistant.png', '', '#0d6b4a', self::POLICE));

        $this->assertSame(0xffffff, imagecolorat($im, 2, 189) & 0xffffff);
    }

    public function test_should_drop_label_when_font_is_unusable(): void
    {
        $im = imagecreatefromstring((string) MonClubTT_AppliIcone::rendre(192, self::LOGO, 'ÉQUIPE 3', '#0d6b4a', '/police/absente.ttf'));

        $this->assertSame(0xffffff, imagecolorat($im, 2, 189) & 0xffffff);
    }
}
