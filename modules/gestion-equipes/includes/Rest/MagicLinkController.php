<?php

declare(strict_types=1);

namespace MonClubTT\GestionEquipes\Rest;

use WP_REST_Request;
use WP_REST_Response;
use MonClubTT\GestionEquipes\Domain\Availability;
use MonClubTT\GestionEquipes\Domain\JourneeDates;
use MonClubTT\GestionEquipes\Front\Assets;
use MonClubTT\GestionEquipes\Front\MagicLinkTemplate;
use MonClubTT\GestionEquipes\Mail\MagicLinkMailer;
use MonClubTT\GestionEquipes\Repository\AvailabilityRepository;
use MonClubTT\GestionEquipes\Repository\MagicLinkRepository;
use MonClubTT\GestionEquipes\Repository\PlayerRepository;
use MonClubTT\GestionEquipes\Capabilities;

/**
 * Endpoints publics accessibles via un lien magique (token à usage personnel,
 * envoyé par mail) : chaque token ne peut jamais lire ou écrire les données
 * d'un autre joueur que celui pour lequel il a été émis — le player_id est
 * TOUJOURS résolu depuis le token, jamais accepté depuis le corps de la requête.
 */
class MagicLinkController
{
    private const NS = 'monclubtt-equipes/v1';
    private const TOKEN_PATTERN = '[a-f0-9]{64}';

    /** Longueur maximale du message du joueur à la commission équipes. */
    private const PLAYER_MESSAGE_MAX_LENGTH = 1000;

    public function registerRoutes(): void
    {
        register_rest_route(self::NS, '/magic-links/generate', [
            'methods'             => 'POST',
            'callback'            => [$this, 'generate'],
            'permission_callback' => [$this, 'canWrite'],
        ]);

        register_rest_route(self::NS, '/magic-links/(?P<token>' . self::TOKEN_PATTERN . ')', [
            'methods'             => 'GET',
            'callback'            => [$this, 'getContext'],
            'permission_callback' => '__return_true',
        ]);

        register_rest_route(self::NS, '/magic-links/(?P<token>' . self::TOKEN_PATTERN . ')/availability', [
            'methods'             => 'POST',
            'callback'            => [$this, 'setAvailability'],
            'permission_callback' => '__return_true',
        ]);

        register_rest_route(self::NS, '/magic-links/(?P<token>' . self::TOKEN_PATTERN . ')/message', [
            'methods'             => 'POST',
            'callback'            => [$this, 'setMessage'],
            'permission_callback' => '__return_true',
        ]);
    }

    /**
     * Génère en masse des liens magiques pour les joueurs sélectionnés et
     * envoie un mail à chacun (ceux sans adresse mail sont ignorés, pas
     * en erreur — la sélection peut mélanger joueurs avec/sans email).
     *
     * L'envoi cible une phase : les liens expirent à la fin du dernier jour
     * de sa dernière journée (heure du site). Sans phase (client en cache
     * d'une version antérieure), on prend la phase active.
     */
    public function generate(WP_REST_Request $request): WP_REST_Response
    {
        $playerIds = array_map('intval', (array) $request->get_param('player_ids'));
        $season    = sanitize_text_field($request->get_param('season') ?? Assets::computeSeason());
        $phase     = (int) $request->get_param('phase');
        $phase     = in_array($phase, [1, 2], true) ? $phase : Assets::detectPhase();
        $message   = $this->sanitizeMessage((string) ($request->get_param('message') ?? ''));
        // Objet du mail, sans le « [Club] » ajouté devant. Vide = objet par défaut.
        $subject   = mb_substr(sanitize_text_field((string) ($request->get_param('subject') ?? '')), 0, MagicLinkMailer::SUBJECT_MAX_LENGTH);

        $lastDay = JourneeDates::finDePhase($phase);
        if ($lastDay === '') {
            return new WP_REST_Response([
                /* translators: %d: numéro de phase */
                'message' => sprintf(__('Aucune date de journée n\'est saisie pour la phase %d.', 'mon-club-tt'), $phase),
            ], 400);
        }
        if ($lastDay < current_time('Y-m-d')) {
            return new WP_REST_Response([
                /* translators: %d: numéro de phase */
                'message' => sprintf(__('La phase %d est terminée : les liens auraient déjà expiré.', 'mon-club-tt'), $phase),
            ], 400);
        }

        // Fin du dernier jour, heure du site, convertie en UTC pour la base.
        $expiresAt = get_gmt_from_date($lastDay . ' 23:59:59');

        $players = new PlayerRepository();
        $links   = new MagicLinkRepository();
        $mailer  = new MagicLinkMailer();
        $results = [];

        foreach ($playerIds as $playerId) {
            $player = $players->findById($playerId);
            if (! $player) {
                $results[] = ['player_id' => $playerId, 'status' => 'not_found'];
                continue;
            }
            if (empty($player->email) || ! is_email($player->email)) {
                $results[] = ['player_id' => $playerId, 'name' => $player->fullName(), 'status' => 'no_email'];
                continue;
            }

            $token = $links->create($playerId, $season, $expiresAt, $phase);
            $url   = MagicLinkTemplate::buildUrl($token);
            $sent  = $mailer->send($player->email, $player->firstName, $url, $expiresAt, $phase, false, $message, $subject);

            $results[] = [
                'player_id' => $playerId,
                'name'      => $player->fullName(),
                'status'    => $sent ? 'sent' : 'mail_failed',
            ];
        }

        return new WP_REST_Response([
            'results'    => $results,
            'phase'      => $phase,
            'expires_on' => $lastDay,
        ], 200);
    }

    /**
     * Texte d'introduction saisi par le coach : texte brut (échappé au rendu),
     * borné en longueur. Vide = texte par défaut du mail.
     */
    private function sanitizeMessage(string $message): string
    {
        $message = trim(sanitize_textarea_field($message));

        return mb_substr($message, 0, MagicLinkMailer::MESSAGE_MAX_LENGTH);
    }

    public function getContext(WP_REST_Request $request): WP_REST_Response
    {
        $link = (new MagicLinkRepository())->findValidByToken((string) $request['token']);
        if (! $link) {
            return new WP_REST_Response(['message' => __('Lien invalide ou expiré.', 'mon-club-tt')], 404);
        }

        $player = (new PlayerRepository())->findById($link->playerId);
        if (! $player) {
            return new WP_REST_Response(['message' => __('Joueur introuvable.', 'mon-club-tt')], 404);
        }

        $availabilities = (new AvailabilityRepository())->findByPlayer($link->playerId, $link->season);

        return new WP_REST_Response([
            'player'         => [
                'first_name' => $player->firstName,
                'last_name'  => $player->lastName,
            ],
            // Son propre message ; le commentaire interne de la commission n'est jamais exposé ici.
            'player_message' => $player->playerMessage,
            'message_max_length' => self::PLAYER_MESSAGE_MAX_LENGTH,
            'season'         => $link->season,
            // Phase de l'envoi : la page n'affiche qu'elle. 0 = les deux (anciens liens).
            'phase'          => $link->phase,
            'club_name'      => \monclubtt_nom_club(),
            'journee_dates'  => [JourneeDates::debuts(1), JourneeDates::debuts(2)],
            'journee_dates_fin' => [JourneeDates::fins(1), JourneeDates::fins(2)],
            'availabilities' => array_map(fn($a) => $a->toArray(), $availabilities),
        ], 200);
    }

    public function setAvailability(WP_REST_Request $request): WP_REST_Response
    {
        $links = new MagicLinkRepository();
        $link  = $links->findValidByToken((string) $request['token']);
        if (! $link) {
            return new WP_REST_Response(['message' => __('Lien invalide ou expiré.', 'mon-club-tt')], 404);
        }

        $phase   = (int) $request->get_param('phase');
        $round   = (int) $request->get_param('round');
        $status  = sanitize_text_field($request->get_param('status') ?? 'unknown');
        $comment = sanitize_textarea_field($request->get_param('comment') ?? '');
        $jour    = (int) $request->get_param('jour') === 2 ? 2 : 1;

        // Un lien envoyé pour une phase ne répond que pour elle.
        if (! $link->allowsPhase($phase)) {
            return new WP_REST_Response(['message' => __('Ce lien ne concerne pas cette phase.', 'mon-club-tt')], 403);
        }

        if (! in_array($status, Availability::VALID_STATUSES, true)) {
            return new WP_REST_Response(['message' => __('Statut invalide.', 'mon-club-tt')], 400);
        }

        // player_id et season proviennent EXCLUSIVEMENT du lien résolu ci-dessus,
        // jamais du corps de la requête : un token ne peut écrire que pour lui-même.
        (new AvailabilityRepository())->save($link->playerId, $link->season, $phase, $round, $status, $comment, $jour);
        $links->markUsed($link->id);

        return new WP_REST_Response(['success' => true], 200);
    }

    /**
     * Message du joueur à la commission équipes. Il ne vaut pas réponse : le
     * lien n'est pas marqué utilisé, un joueur sans dispo reste relançable.
     */
    public function setMessage(WP_REST_Request $request): WP_REST_Response
    {
        $link = (new MagicLinkRepository())->findValidByToken((string) $request['token']);
        if (! $link) {
            return new WP_REST_Response(['message' => __('Lien invalide ou expiré.', 'mon-club-tt')], 404);
        }

        $players = new PlayerRepository();
        $player  = $players->findById($link->playerId);
        if (! $player) {
            return new WP_REST_Response(['message' => __('Joueur introuvable.', 'mon-club-tt')], 404);
        }

        $message = trim(sanitize_textarea_field((string) ($request->get_param('message') ?? '')));
        $message = mb_substr($message, 0, self::PLAYER_MESSAGE_MAX_LENGTH);

        // Même texte renvoyé : la date du message ne bouge pas.
        $changed = $message !== $player->playerMessage;
        if ($changed && ! $players->updatePlayerMessage($link->playerId, $message)) {
            return new WP_REST_Response(['message' => __('Enregistrement impossible.', 'mon-club-tt')], 500);
        }

        return new WP_REST_Response(['success' => true, 'changed' => $changed, 'player_message' => $message], 200);
    }

    public function canWrite(): bool
    {
        return Capabilities::canManagePlanner();
    }
}
