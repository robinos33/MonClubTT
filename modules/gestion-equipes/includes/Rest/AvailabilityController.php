<?php

declare(strict_types=1);

namespace MonClubTT\GestionEquipes\Rest;

use WP_REST_Request;
use WP_REST_Response;
use MonClubTT\GestionEquipes\Domain\Availability;
use MonClubTT\GestionEquipes\Repository\AvailabilityRepository;
use MonClubTT\GestionEquipes\Capabilities;

class AvailabilityController
{
    private const NS = 'monclubtt-equipes/v1';

    public function registerRoutes(): void
    {
        register_rest_route(self::NS, '/availability', [
            'methods'             => 'GET',
            'callback'            => [$this, 'getAvailability'],
            'permission_callback' => [$this, 'canRead'],
        ]);

        register_rest_route(self::NS, '/availability', [
            'methods'             => 'POST',
            'callback'            => [$this, 'setAvailability'],
            'permission_callback' => [$this, 'canWrite'],
        ]);
    }

    public function getAvailability(WP_REST_Request $request): WP_REST_Response
    {
        $season = sanitize_text_field($request->get_param('season') ?? get_option('monclubtt_ge_active_season', ''));
        $repo   = new AvailabilityRepository();

        if ($request->get_param('phase') && $request->get_param('round')) {
            $rows = $repo->findByRound($season, (int) $request['phase'], (int) $request['round']);
        } else {
            $rows = $repo->findBySeason($season);
        }

        return new WP_REST_Response(array_map(fn($a) => $a->toArray(), $rows), 200);
    }

    public function setAvailability(WP_REST_Request $request): WP_REST_Response
    {
        $playerId = (int) $request->get_param('player_id');
        $season   = sanitize_text_field($request->get_param('season') ?? get_option('monclubtt_ge_active_season', ''));
        $phase    = (int) $request->get_param('phase');
        $round    = (int) $request->get_param('round');
        $status   = sanitize_text_field($request->get_param('status') ?? 'unknown');
        $comment  = sanitize_textarea_field($request->get_param('comment') ?? '');
        $jour     = (int) $request->get_param('jour') === 2 ? 2 : 1;

        if (! in_array($status, Availability::VALID_STATUSES, true)) {
            return new WP_REST_Response(['message' => __('Statut invalide.', 'mon-club-tt')], 400);
        }

        $repo = new AvailabilityRepository();
        $repo->save($playerId, $season, $phase, $round, $status, $comment, $jour);

        return new WP_REST_Response(['success' => true], 200);
    }

    /**
     * Même droit que l'écriture : les réponses portent des données personnelles
     * (coordonnées des joueurs, disponibilités et leurs motifs, mineurs compris).
     */
    public function canRead(): bool
    {
        return Capabilities::canManagePlanner();
    }

    public function canWrite(): bool
    {
        return Capabilities::canManagePlanner();
    }
}
