<?php

declare(strict_types=1);

namespace MonClubTT\GestionEquipes\Domain;

final class Availability
{
    public const STATUS_AVAILABLE   = 'available';
    public const STATUS_UNAVAILABLE = 'unavailable';
    public const STATUS_UNCERTAIN   = 'uncertain';
    public const STATUS_UNKNOWN     = 'unknown';

    public const VALID_STATUSES = [
        self::STATUS_AVAILABLE,
        self::STATUS_UNAVAILABLE,
        self::STATUS_UNCERTAIN,
        self::STATUS_UNKNOWN,
    ];

    public function __construct(
        public readonly int $id,
        public readonly int $playerId,
        public readonly string $season,
        public readonly int $phase,
        public readonly int $round,
        public readonly string $status,
        public readonly string $comment,
        // Réponse pour le 2e jour d'une journée sur le week-end ; « unknown »
        // quand la journée se joue sur un seul jour.
        public readonly string $statusFin = self::STATUS_UNKNOWN,
    ) {}

    /**
     * Dispo d'ensemble. Sur une journée de deux jours : dispo si l'un des
     * jours l'est, sans réponse s'il manque un jour, indispo si les deux le
     * sont, incertain sinon. Même règle que TTPRoster.availability (roster.js).
     */
    public function combined(bool $hasFin): string
    {
        if (! $hasFin) {
            return $this->status;
        }
        $days = [$this->status, $this->statusFin];
        if (in_array(self::STATUS_AVAILABLE, $days, true)) {
            return self::STATUS_AVAILABLE;
        }
        if (in_array(self::STATUS_UNKNOWN, $days, true)) {
            return self::STATUS_UNKNOWN;
        }
        if ($days === [self::STATUS_UNAVAILABLE, self::STATUS_UNAVAILABLE]) {
            return self::STATUS_UNAVAILABLE;
        }
        return self::STATUS_UNCERTAIN;
    }

    public static function fromRow(array $row): self
    {
        return new self(
            id:       (int)    $row['id'],
            playerId: (int)    $row['player_id'],
            season:   (string) $row['season'],
            phase:    (int)    $row['phase'],
            round:    (int)    $row['round'],
            status:   (string) $row['status'],
            comment:  (string) ($row['comment'] ?? ''),
            statusFin: (string) ($row['status_fin'] ?? self::STATUS_UNKNOWN),
        );
    }

    public function toArray(): array
    {
        return [
            'id'        => $this->id,
            'player_id' => $this->playerId,
            'season'    => $this->season,
            'phase'     => $this->phase,
            'round'     => $this->round,
            'status'    => $this->status,
            'status_fin' => $this->statusFin,
            'comment'   => $this->comment,
        ];
    }
}
