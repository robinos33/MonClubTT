<?php

declare(strict_types=1);

namespace MonClubTT\Tests\Unit;

use MonClubTT_Joueur;
use MonClubTT_Joueurs;
use PHPUnit\Framework\TestCase;

/**
 * Tests de la détection des licences validées pour la saison en cours,
 * à partir du champ 'validation' de xml_licence_b.php.
 */
final class JoueurTest extends TestCase
{
    public function test_should_be_validated_when_validation_date_present(): void
    {
        $joueur = new MonClubTT_Joueur(array('nom' => 'FOUCHET', 'pointm' => '1697', 'validation' => '23/07/2026'));

        $this->assertTrue($joueur->isLicenceValidee());
    }

    public function test_should_not_be_validated_when_validation_empty_xml_element(): void
    {
        // Un élément XML vide (<validation/>) est converti en tableau vide.
        $joueur = new MonClubTT_Joueur(array('nom' => 'RAILLARD', 'pointm' => '1957', 'validation' => array()));

        $this->assertFalse($joueur->isLicenceValidee());
    }

    public function test_should_not_be_validated_when_validation_missing_or_blank(): void
    {
        $this->assertFalse((new MonClubTT_Joueur(array('nom' => 'X')))->isLicenceValidee());
        $this->assertFalse((new MonClubTT_Joueur(array('nom' => 'X', 'validation' => '  ')))->isLicenceValidee());
    }

    /** @dataProvider licences */
    public function test_should_detect_valid_competition_licence(array $donnees, bool $attendu): void
    {
        $this->assertSame($attendu, (new MonClubTT_Joueur($donnees))->hasLicenceCompetition());
    }

    public static function licences(): array
    {
        return array(
            'compétition validée'     => array(array('type' => 'T', 'validation' => '23/07/2026'), true),
            'compétition non validée' => array(array('type' => 'T', 'validation' => array()), false),
            'loisir validée'          => array(array('type' => 'P', 'validation' => '23/07/2026'), false),
            'type vide'               => array(array('type' => array(), 'validation' => '23/07/2026'), false),
            'type absent des données' => array(array('validation' => '23/07/2026'), true),
        );
    }

    public function test_should_put_players_without_competition_licence_last_keeping_order(): void
    {
        $joueurs = array();
        foreach (array('A' => 'P', 'B' => 'T', 'C' => 'I', 'D' => 'T') as $nom => $type) {
            $joueurs[] = new MonClubTT_Joueur(array('nom' => $nom, 'type' => $type, 'validation' => '23/07/2026'));
        }

        $noms = array_map(function ($j) { return $j->getNom(); }, MonClubTT_Joueurs::competiteursDAbord($joueurs));

        $this->assertSame(array('B', 'D', 'A', 'C'), $noms);
    }
}
