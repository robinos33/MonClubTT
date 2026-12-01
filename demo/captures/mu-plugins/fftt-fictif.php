<?php
/**
 * Plugin Name: FFTT fictive (captures)
 * Description: Répond à la place de l'API Smartping avec un club fictif, « US Pongistes » : équipes, poules, résultats et feuilles de match. Environnement de captures uniquement.
 *
 * Les données sont calculées, pas stockées : même graine, mêmes scores. Les
 * journées se calent sur le dernier samedi passé, pour que « le dernier
 * week-end » des visuels réseaux sociaux tombe toujours sur une journée jouée.
 */
if ( ! defined( 'ABSPATH' ) ) exit;
if ( wp_get_environment_type() !== 'local' ) return;

const FFTT_FICTIF_CLUB = '99999999';

/** Licenciés du club, mêmes que demo/playground/seed.php. */
function fftt_fictif_licencies() {
    return array(
        array('BERTIN', 'Camille', 'F', '9900101', 1184),
        array('CARRÈRE', 'Louis', 'M', '9900102', 1532),
        array('DIALLO', 'Awa', 'F', '9900103', 961),
        array('ÉTCHEGARAY', 'Mattin', 'M', '9900104', 1307),
        array('FOURNIER', 'Jean-Marc', 'M', '9900105', 834),
        array('GARCIA', 'Inès', 'F', '9900106', 1420),
        array('LAMBERT', 'Théo', 'M', '9900107', 702),
        array('MOREAU', 'Hugo', 'M', '9900108', 1096),
        array('NGUYEN', 'Linh', 'F', '9900109', 1268),
        array('PETIT', 'Lucie', 'F', '9900110', 598),
        array('ROUSSEAU', 'Nathan', 'M', '9900111', 1655),
        array('VIDAL', 'Élise', 'F', '9900112', 1013),
    );
}

/** Équipes du club : type, numéro, division, iddiv, idpoule, niveau adverse, joueurs (licences). */
function fftt_fictif_equipes() {
    return array(
        array('M', 1, 'Régionale 2 Messieurs Poule B', '900001', '910001', 1520, array('9900111', '9900102', '9900106', '9900104')),
        array('M', 2, 'Pré-Régionale Messieurs Poule A', '900002', '910002', 1180, array('9900109', '9900101', '9900108', '9900112')),
        array('M', 3, 'Départementale 1 Poule C', '900003', '910003', 820, array('9900103', '9900105', '9900107', '9900110')),
        array('F', 1, 'Régionale 1 Dames Poule A', '900004', '910004', 1230, array('9900106', '9900109', '9900101', '9900112')),
    );
}

function fftt_fictif_adversaires() {
    return array('TT RIVIÈRE', 'AS MARAIS', 'CP BASTIDE', 'ES COTEAUX', 'PPC DES PINS', 'TT DU LAC', 'AL GARONNE');
}

/** Graine stable pour une clé : mêmes données d'un rendu à l'autre. */
function fftt_fictif_rand($cle, $min, $max) {
    mt_srand(crc32($cle));
    return mt_rand($min, $max);
}

/** Dates des 7 tours : 6 joués, un tous les 15 jours jusqu'au dernier samedi, le 7e à venir. */
function fftt_fictif_dates() {
    $samedi = strtotime('last saturday', strtotime('tomorrow', current_time('timestamp')));
    $dates  = array();
    for ($tour = 1; $tour <= 7; $tour++) {
        $dates[$tour] = $samedi + ($tour - 6) * 14 * DAY_IN_SECONDS;
    }
    return $dates;
}

/** Poule : 8 équipes, la nôtre en premier ; calendrier par la méthode du cercle. */
function fftt_fictif_poule(array $equipe) {
    list($type, $num, , , $idpoule) = $equipe;
    $nous    = 'US PONGISTES ' . $num;
    $equipes = array($nous => FFTT_FICTIF_CLUB);
    // Adversaires dans un ordre propre à chaque poule, pour varier les affiches.
    $adversaires = fftt_fictif_adversaires();
    mt_srand(crc32($idpoule));
    shuffle($adversaires);
    foreach ($adversaires as $club) {
        $equipes[$club . ' ' . fftt_fictif_rand($idpoule . $club, 1, 3)] = (string) (33000001 + array_search($club, fftt_fictif_adversaires(), true));
    }
    $noms  = array_keys($equipes);
    $dates = fftt_fictif_dates();
    $tours = array();
    $rot   = $noms;
    for ($tour = 1; $tour <= 7; $tour++) {
        for ($m = 0; $m < 4; $m++) {
            $a = $rot[$m];
            $b = $rot[7 - $m];
            if (($tour + $m) % 2) {
                list($a, $b) = array($b, $a);
            }
            $joue   = $tour <= 6;
            $scoreA = $joue ? fftt_fictif_rand("$idpoule-$tour-$m", 3, 11) : null;
            // Le club de la démo gagne un peu plus souvent : deux parties de mieux, dans les bornes.
            if ($joue && ($a === $nous || $b === $nous)) {
                $scoreA = $a === $nous ? min(12, $scoreA + 2) : max(2, $scoreA - 2);
            }
            $tours[] = array(
                'tour' => $tour, 'date' => $dates[$tour], 'a' => $a, 'b' => $b,
                'clubA' => $equipes[$a], 'clubB' => $equipes[$b],
                'scoreA' => $scoreA, 'scoreB' => $joue ? 14 - $scoreA : null,
                'renc_id' => (string) ((int) $idpoule * 100 + $tour * 10 + $m),
            );
        }
        // Rotation : le premier reste fixe, les autres tournent.
        $fixe = array_shift($rot);
        array_unshift($rot, array_pop($rot));
        array_unshift($rot, $fixe);
    }
    return array('noms' => $noms, 'tours' => $tours);
}

function fftt_fictif_xml($racine, array $lignes) {
    $xml = '<?xml version="1.0" encoding="UTF-8"?><liste>';
    foreach ($lignes as $ligne) {
        $xml .= '<' . $racine . '>';
        foreach ($ligne as $champ => $valeur) {
            $xml .= '<' . $champ . '>' . htmlspecialchars((string) $valeur, ENT_XML1) . '</' . $champ . '>';
        }
        $xml .= '</' . $racine . '>';
    }
    return $xml . '</liste>';
}

function fftt_fictif_trouver_equipe($iddiv) {
    foreach (fftt_fictif_equipes() as $e) {
        if ($e[3] === (string) $iddiv) {
            return $e;
        }
    }
    return null;
}

function fftt_fictif_libelle($tour, $date, $division) {
    preg_match('/Poule (\w+)/', $division, $m);
    return 'Poule ' . ($m[1] ?? 'A') . ' - tour n°' . $tour . ' du ' . wp_date('d/m/Y', $date);
}

/** Feuille de match : 4 joueurs par côté, 14 parties dont le vainqueur suit le score. */
function fftt_fictif_feuille($rencId) {
    foreach (fftt_fictif_equipes() as $e) {
        $poule = fftt_fictif_poule($e);
        foreach ($poule['tours'] as $r) {
            if ($r['renc_id'] !== (string) $rencId || $r['scoreA'] === null) {
                continue;
            }
            $licencies = array();
            foreach (fftt_fictif_licencies() as $l) {
                $licencies[$l[3]] = $l;
            }
            $prenoms = array('Antoine', 'Julie', 'Bastien', 'Margaux', 'Yanis', 'Chloé', 'Romain', 'Sarah', 'Kevin', 'Manon', 'Lucas', 'Emma');
            $noms    = array('LACOSTE', 'DUPRAT', 'MARTY', 'LABAT', 'CASTAING', 'BERGES', 'FAURE', 'LALANNE', 'DARRIET', 'PUJOL', 'SEGUIN', 'COUTURE');
            $cotes   = array();
            foreach (array('a' => $r['a'], 'b' => $r['b']) as $cote => $nomEquipe) {
                $joueurs = array();
                if (strpos($nomEquipe, 'US PONGISTES') === 0) {
                    foreach ($e[6] as $lic) {
                        $l         = $licencies[$lic];
                        $joueurs[] = array($l[0] . ' ' . $l[1], $l[2], $l[4]);
                    }
                } else {
                    for ($i = 0; $i < 4; $i++) {
                        $k         = fftt_fictif_rand($nomEquipe . $i, 0, 11);
                        // Prénoms : rang pair masculin, impair féminin.
                        $prenom    = $prenoms[2 * (($k * 7 + $i) % 6) + ($e[0] === 'F' ? 1 : 0)];
                        $joueurs[] = array($noms[($k + $i) % 12] . ' ' . $prenom, $e[0] === 'F' ? 'F' : 'M', $e[5] + fftt_fictif_rand($nomEquipe . 'p' . $i, -140, 200) - $i * 40);
                    }
                }
                $cotes[$cote] = $joueurs;
            }
            $lignes = array();
            for ($i = 0; $i < 4; $i++) {
                $lignes[] = array(
                    'xja' => $cotes['a'][$i][0], 'xca' => $cotes['a'][$i][1] . ' ' . $cotes['a'][$i][2] . 'pts',
                    'xjb' => $cotes['b'][$i][0], 'xcb' => $cotes['b'][$i][1] . ' ' . $cotes['b'][$i][2] . 'pts',
                );
            }
            // Avantage de A sur chaque partie, avec du hasard : les plus favorables à A sont ses victoires.
            $parties = array();
            for ($p = 0; $p < 14; $p++) {
                $ia        = $p % 4;
                $ib        = ($p + intdiv($p, 4)) % 4;
                $avantage  = $cotes['a'][$ia][2] - $cotes['b'][$ib][2] + fftt_fictif_rand($rencId . 'x' . $p, -320, 320);
                $parties[] = array('ia' => $ia, 'ib' => $ib, 'av' => $avantage);
            }
            $ordre = $parties;
            usort($ordre, function ($x, $y) { return $y['av'] <=> $x['av']; });
            $gagnees = array();
            foreach (array_slice($ordre, 0, $r['scoreA']) as $g) {
                $gagnees[$g['ia'] . '-' . $g['ib'] . '-' . $g['av']] = true;
            }
            $resultats = array();
            foreach ($parties as $p => $partie) {
                $aGagne = isset($gagnees[$partie['ia'] . '-' . $partie['ib'] . '-' . $partie['av']]);
                $sets   = array();
                $manches = fftt_fictif_rand($rencId . 's' . $p, 3, 5);
                for ($s = 0; $s < $manches; $s++) {
                    $perdue = $s >= 3 ? false : ($manches - 3 > $s);
                    $ecart  = sprintf('%02d', fftt_fictif_rand($rencId . 'e' . $p . $s, 3, 9));
                    $pourA  = $perdue ? !$aGagne : $aGagne;
                    $sets[] = ($pourA ? '' : '-') . $ecart;
                }
                $resultats[] = array(
                    'ja' => $cotes['a'][$partie['ia']][0], 'scorea' => $aGagne ? '1' : '-',
                    'jb' => $cotes['b'][$partie['ib']][0], 'scoreb' => $aGagne ? '-' : '1',
                    'detail' => implode(' ', $sets),
                );
            }
            $xml  = '<?xml version="1.0" encoding="UTF-8"?><liste>';
            $xml .= '<resultat><equa>' . esc_html($r['a']) . '</equa><equb>' . esc_html($r['b']) . '</equb><resa>' . $r['scoreA'] . '</resa><resb>' . $r['scoreB'] . '</resb></resultat>';
            $xml .= substr(fftt_fictif_xml('joueur', $lignes), strlen('<?xml version="1.0" encoding="UTF-8"?><liste>'), -strlen('</liste>'));
            $xml .= substr(fftt_fictif_xml('partie', $resultats), strlen('<?xml version="1.0" encoding="UTF-8"?><liste>'), -strlen('</liste>'));
            return $xml . '</liste>';
        }
    }
    return '<?xml version="1.0" encoding="UTF-8"?><liste/>';
}

function fftt_fictif_reponse($url) {
    $q = array();
    parse_str((string) wp_parse_url($url, PHP_URL_QUERY), $q);
    $page = basename((string) wp_parse_url($url, PHP_URL_PATH));

    if ($page === 'xml_licence_b.php') {
        $lignes = array();
        foreach (fftt_fictif_licencies() as $l) {
            $lignes[] = array(
                'licence' => $l[3], 'nom' => $l[0], 'prenom' => $l[1], 'numclub' => FFTT_FICTIF_CLUB, 'sexe' => $l[2],
                'cat' => 'S', 'natio' => 'F', 'validation' => '01/09/2026',
                // Progressions variées : du mois (pointm - point) et de la saison (pointm - initm).
                'point' => $l[4], 'pointm' => $l[4] + fftt_fictif_rand('m' . $l[3], -18, 64),
                'apointm' => $l[4], 'initm' => $l[4] - fftt_fictif_rand('s' . $l[3], -30, 160),
            );
        }
        return fftt_fictif_xml('licence', $lignes);
    }

    if ($page === 'xml_equipe.php') {
        $lignes = array();
        foreach (fftt_fictif_equipes() as $e) {
            if ($e[0] !== ($q['type'] ?? 'M')) {
                continue;
            }
            $lignes[] = array(
                'idequipe' => $e[4], 'libequipe' => 'US PONGISTES ' . $e[1] . ' - Phase 1', 'libdivision' => $e[2],
                'liendivision' => 'cx_poule=' . $e[4] . '&D1=' . $e[3] . '&organisme_pere=33',
                'idepr' => $e[0] === 'F' ? '15955' : '15954',
                'libepr' => $e[0] === 'F' ? 'Championnat de France par Equipes Feminin' : 'Championnat de France par Equipes Masculin',
            );
        }
        return fftt_fictif_xml('equipe', $lignes);
    }

    if ($page === 'xml_result_equ.php' && isset($q['D1'])) {
        $e = fftt_fictif_trouver_equipe($q['D1']);
        if (!$e) {
            return '<?xml version="1.0" encoding="UTF-8"?><liste/>';
        }
        $poule = fftt_fictif_poule($e);
        if (($q['action'] ?? '') === 'classement') {
            $pts = array_fill_keys($poule['noms'], 0);
            $jou = array_fill_keys($poule['noms'], 0);
            foreach ($poule['tours'] as $r) {
                if ($r['scoreA'] === null) {
                    continue;
                }
                $jou[$r['a']]++;
                $jou[$r['b']]++;
                $pts[$r['a']] += $r['scoreA'] > $r['scoreB'] ? 3 : ($r['scoreA'] === $r['scoreB'] ? 2 : 1);
                $pts[$r['b']] += $r['scoreB'] > $r['scoreA'] ? 3 : ($r['scoreA'] === $r['scoreB'] ? 2 : 1);
            }
            arsort($pts);
            $lignes = array();
            $clt    = 0;
            foreach ($pts as $nom => $p) {
                $lignes[] = array('poule' => $e[2], 'clt' => ++$clt, 'equipe' => $nom, 'joue' => $jou[$nom], 'pts' => $p);
            }
            return fftt_fictif_xml('classement', $lignes);
        }
        $lignes = array();
        foreach ($poule['tours'] as $r) {
            $lignes[] = array(
                'libelle' => fftt_fictif_libelle($r['tour'], $r['date'], $e[2]),
                'equa' => $r['a'], 'equb' => $r['b'],
                'scorea' => $r['scoreA'] ?? '', 'scoreb' => $r['scoreB'] ?? '',
                'lien' => http_build_query(array(
                    'renc_id' => $r['renc_id'], 'is_retour' => 0, 'phase' => 1, 'res' => 1,
                    'equip_1' => $r['a'], 'equip_2' => $r['b'], 'clubnum_1' => $r['clubA'], 'clubnum_2' => $r['clubB'],
                )),
                'dateprevue' => wp_date('d/m/Y', $r['date']),
                'datereelle' => $r['scoreA'] === null ? '' : wp_date('d/m/Y', $r['date']),
            );
        }
        return fftt_fictif_xml('tour', $lignes);
    }

    if ($page === 'xml_chp_renc.php' && isset($q['renc_id'])) {
        return fftt_fictif_feuille($q['renc_id']);
    }

    return '<?xml version="1.0" encoding="UTF-8"?><liste/>';
}

add_filter('pre_http_request', function ($preempt, $args, $url) {
    if (strpos($url, 'fftt.com/mobile/pxml/') === false) {
        return $preempt;
    }
    return array(
        'headers'  => array('content-type' => 'text/xml; charset=UTF-8'),
        'body'     => fftt_fictif_reponse($url),
        'response' => array('code' => 200, 'message' => 'OK'),
        'cookies'  => array(),
        'filename' => null,
    );
}, 10, 3);
