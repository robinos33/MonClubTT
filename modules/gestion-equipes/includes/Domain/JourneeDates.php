<?php

declare(strict_types=1);

namespace MonClubTT\GestionEquipes\Domain;

/**
 * Dates des 7 journées de chaque phase. Une journée peut se jouer sur deux
 * jours (samedi et dimanche) : le premier jour reste la date de référence,
 * le second est facultatif et rangé dans une option à part, pour que tout
 * ce qui ne lit que la date de début continue de fonctionner.
 */
final class JourneeDates
{
    public const ROUNDS = 7;

    public static function optionDebut(int $phase): string
    {
        return 'monclubtt_ge_journee_dates_p' . $phase;
    }

    public static function optionFin(int $phase): string
    {
        return 'monclubtt_ge_journee_dates_fin_p' . $phase;
    }

    /** @return list<string> 7 dates AAAA-MM-JJ ou chaînes vides. */
    public static function debuts(int $phase): array
    {
        return self::pad((array) get_option(self::optionDebut($phase), []));
    }

    /** @return list<string> 2e jour de chaque journée, vide s'il n'y en a pas. */
    public static function fins(int $phase): array
    {
        return self::pad((array) get_option(self::optionFin($phase), []));
    }

    /** Dernier jour de la journée : le 2e jour s'il est saisi, sinon le premier. */
    public static function dernierJour(string $debut, string $fin): string
    {
        return $fin !== '' && $fin > $debut ? $fin : $debut;
    }

    /**
     * Dernier jour joué de la phase (AAAA-MM-JJ) : le plus tardif des
     * derniers jours de ses journées saisies, '' si aucune date n'est saisie.
     */
    public static function finDePhase(int $phase): string
    {
        $fins = self::fins($phase);
        $last = '';

        foreach (self::debuts($phase) as $index => $debut) {
            if ($debut === '') {
                continue;
            }
            $jour = self::dernierJour($debut, $fins[$index]);
            if ($jour > $last) {
                $last = $jour;
            }
        }

        return $last;
    }

    /** La journée (1 à 7) de la phase se joue sur deux jours. */
    public static function aDeuxJours(int $phase, int $round): bool
    {
        $debut = self::debuts($phase)[$round - 1] ?? '';
        $fin   = self::fins($phase)[$round - 1] ?? '';
        return $debut !== '' && self::dernierJour($debut, $fin) !== $debut;
    }

    /**
     * Libellé court : « sam. 19 sept. », « sam. 19 – dim. 20 sept. »,
     * « sam. 31 oct. – dim. 1 nov. ».
     */
    public static function libelle(string $debut, string $fin): string
    {
        $tsDebut = strtotime($debut . ' 12:00:00');
        if ($tsDebut === false) {
            return $debut;
        }
        $fin = self::dernierJour($debut, $fin);
        if ($fin === $debut) {
            return wp_date('D j M', $tsDebut);
        }
        $tsFin = strtotime($fin . ' 12:00:00');
        if ($tsFin === false) {
            return wp_date('D j M', $tsDebut);
        }
        $premier = substr($debut, 0, 7) === substr($fin, 0, 7) ? wp_date('D j', $tsDebut) : wp_date('D j M', $tsDebut);
        return $premier . "\u{00A0}– " . wp_date('D j M', $tsFin);
    }

    /**
     * @param array<mixed> $dates
     * @return list<string>
     */
    private static function pad(array $dates): array
    {
        $out = [];
        for ($i = 0; $i < self::ROUNDS; $i++) {
            $out[] = trim((string) ($dates[$i] ?? ''));
        }
        return $out;
    }
}
