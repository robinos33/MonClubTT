/* TT Team Planner — Direction A "Coach"
 * Vanilla JS · No build step · No dependencies
 * Tokens from app-coach.jsx (Claude Design handoff)
 */
(function (w, d) {
  'use strict';

  // ═══════════════════════════════════════════
  // CONFIG — injected by wp_localize_script
  // ═══════════════════════════════════════════
  var cfg = w.TTPConfig || {};
  var API = cfg.apiBase || '/wp-json/monclubtt-equipes/v1';
  var NONCE = cfg.nonce || '';

  // ═══════════════════════════════════════════
  // DESIGN TOKENS — Direction A "Coach"
  // ═══════════════════════════════════════════
  var C = {
    bg: '#f5f7fb',      bgD: '#0b1220',
    surf: '#ffffff',    surfD: '#131c2e',
    surf2: '#eef2f8',   surf2D: '#1b263d',
    bord: '#e2e8f0',    bordD: '#243049',
    ink: '#0f172a',     inkD: '#e7eaf3',
    ink2: '#475569',    ink2D: '#94a3b8',
    pri: '#2563eb',     priInk: '#1d4ed8',
    priSoft: '#dbeafe', priSoftD: '#1e3a5f',
    ok: '#16a34a',      okSoft: '#dcfce7',
    warn: '#ca8a04',    warnSoft: '#fef3c7',
    err: '#dc2626',     errSoft: '#fee2e2',
    purp: '#7c3aed',    purpSoft: '#ede9fe'
  };

  function tk(dark) {
    return {
      bg:      dark ? C.bgD    : C.bg,
      surf:    dark ? C.surfD  : C.surf,
      surf2:   dark ? C.surf2D : C.surf2,
      bord:    dark ? C.bordD  : C.bord,
      ink:     dark ? C.inkD   : C.ink,
      ink2:    dark ? C.ink2D  : C.ink2,
      priSoft: dark ? C.priSoftD : C.priSoft
    };
  }

  // ═══════════════════════════════════════════
  // STATE
  // ═══════════════════════════════════════════
  var S = {
    screen: 'dashboard', tab: 'dashboard',
    dark: false, phase: cfg.phase || 0,
    journeeN: 3, playerId: null,
    activeTeamI: 0,
    // Vue Journée : 'overview' (bilan de toutes les équipes), 'dispos' ou 'team'.
    journeeView: 'overview', disposUnavailOpen: false, disposQ: '',
    offline: !navigator.onLine,
    players: [], availabilities: [], compositions: [], phaseCompositions: [],
    loading: true, syncing: false, loadError: null, syncError: null,
    picker: null, pickerQ: '',
    searchQ: '', playerFilter: 'all',
    bulkMode: false, bulkSelected: {}, bulkSending: false, bulkResult: null, mailCompose: null,
    playerEdit: false, editPhone: '', editEmail: '', editNotes: '', editSaving: false, commentTab: 'commission',
    deleteConfirm: null, wipeConfirm: null,
    squads: [], squadLoading: false, squadPickerTeam: null, squadPickerQ: '',
    burnage: {}, ceilings: {}, validations: {}, forfeits: {},
    teams: cfg.teams || [],
    journees: buildJournees(cfg.phase || 0),
    pwaPrompt: null, pwaIos: false, pwaDismissed: !!localStorage.getItem('ttp-pwa-dismissed'),
    share: null,
    smsEdit: null,
    audit: null, auditFilter: { team: '', member: '', phase: 0, round: 0 },
    rulesOpen: false, rulesDetail: {}
  };

  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  function buildJournees(phase) {
    if (phase === undefined) phase = S ? S.phase : (cfg.phase || 0);
    var allDates = cfg.journeeDates || [];
    // journeeDates est maintenant [[p1 dates], [p2 dates]]
    var phDates = Array.isArray(allDates[phase]) ? allDates[phase] : allDates;
    var phFins = (cfg.journeeDatesFin || [])[phase] || [];
    var today = todayISO();
    var foundNext = false;
    return Array.from({ length: 7 }, function (_, i) {
      var date = phDates[i] || '';
      var fin = finOf(date, phFins[i]);
      // Une journée sur le week-end n'est terminée qu'après le dimanche.
      var done = !!(date && (fin || date) < today);
      var current = false;
      if (!done && date && !foundNext) { current = true; foundNext = true; }
      return { n: i + 1, date: date, fin: fin, done: done, current: current };
    });
  }

  // 2e jour d'une journée sur deux jours, vide s'il n'y en a pas.
  function finOf(date, fin) {
    return date && fin && fin > date ? fin : '';
  }

  // « sam. 19 sept. », « sam. 19 – dim. 20 sept. », « sam. 31 oct. – dim. 1 nov. ».
  function dayLabel(date, fin) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || '');
    if (!m) return date || '';
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    var full = { weekday: 'short', day: 'numeric', month: 'short' };
    var f = fin ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(fin) : null;
    if (!f) return d.toLocaleDateString('fr-FR', full);
    var e = new Date(+f[1], +f[2] - 1, +f[3]);
    var first = d.getMonth() === e.getMonth()
      ? d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })
      : d.toLocaleDateString('fr-FR', full);
    return first + '\u00a0– ' + e.toLocaleDateString('fr-FR', full);
  }

  // 2e jour de la journée jn de la phase affichée, pour les SMS.
  function finOfRound(jn, date) {
    var j = S && S.journees ? S.journees[jn - 1] : null;
    return j && j.date === date ? j.fin : '';
  }

  function findGlobalNext() {
    var allDates = cfg.journeeDates || [];
    if (!Array.isArray(allDates[0])) return null;
    var today = todayISO();
    var best = null;
    for (var ph = 0; ph < 2; ph++) {
      var dates = allDates[ph] || [];
      var fins = (cfg.journeeDatesFin || [])[ph] || [];
      for (var i = 0; i < dates.length; i++) {
        var d = dates[i];
        var fin = finOf(d, fins[i]);
        if (d && (fin || d) >= today && (!best || d < best.date)) {
          best = { phase: ph + 1, round: i + 1, date: d, fin: fin };
        }
      }
    }
    return best;
  }

  // ═══════════════════════════════════════════
  // UTILS
  // ═══════════════════════════════════════════
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function initials(name) {
    return (name || '').split(' ').filter(Boolean).map(function (w) { return w[0] || ''; }).join('').slice(0, 2).toUpperCase() || '?';
  }

  function avStatus(av) {
    return { available: 'Dispo', unavailable: 'Indispo', uncertain: 'Incertain', unknown: 'Non renseigné' }[av] || '—';
  }
  function avEmoji(av) {
    return { available: '✅', unavailable: '🚫', uncertain: '❓', unknown: '⚪' }[av] || '⚪';
  }
  function avColor(av, dark) {
    if (av === 'available') return C.ok;
    if (av === 'unavailable') return C.err;
    if (av === 'uncertain') return C.warn;
    return tk(dark).ink2;
  }

  function smsTemplate(kind) {
    return (cfg.smsTemplates && cfg.smsTemplates[kind]) || w.TTPSms.DEFAULTS[kind];
  }

  // {equipe} : l'équipe où le joueur est placé pour une confirmation, son
  // équipe habituelle pour une demande de dispo.
  function smsHref(kind, p, jn, date, teamName) {
    var body = w.TTPSms.body(smsTemplate(kind), {
      prenom: p.first_name, nom: p.last_name, equipe: teamName, journee: jn, date: w.TTPSms.formatDate(date, finOfRound(jn, date))
    });
    return w.TTPSms.href(p.phone, body);
  }

  function availabilitySmsHref(p, jn, date) {
    var team = S.teams.find(function (tm) { return (tm.code || tm.id) === p.usual_team; });
    return smsHref('availability', p, jn, date, team ? team.name : p.usual_team);
  }

  // ═══════════════════════════════════════════
  // API
  // ═══════════════════════════════════════════
  function apiUrl(path) {
    // When pretty permalinks are off, API ends with ?rest_route=...
    // Extra query params must use & not ? to avoid breaking the route.
    if (API.indexOf('?') !== -1 && path.indexOf('?') !== -1) {
      return API + path.replace('?', '&');
    }
    return API + path;
  }

  function apiFetch(path, opts) {
    return fetch(apiUrl(path), Object.assign(
      { headers: { 'X-WP-Nonce': NONCE, 'Content-Type': 'application/json' } },
      opts || {}
    )).then(function (r) {
      if (!r.ok) return r.text().then(function (t) { throw new Error(t); });
      return r.json();
    });
  }

  function loadAll() {
    var season = encodeURIComponent(cfg.season || '');
    var phase  = S.phase + 1;
    return Promise.all([
      apiFetch('/players'),
      apiFetch('/availability?season=' + season),
      apiFetch('/phase-squads?season=' + season + '&phase=' + phase),
      apiFetch('/compositions?season=' + season + '&phase=' + phase),
      // Pour les compteurs du tableau de bord ; sans eux, aucune équipe n'est forfait.
      fetchForfeits(phase).catch(function () {})
    ]).then(function (res) {
      setState({ players: res[0] || [], availabilities: res[1] || [], squads: res[2] || [], phaseCompositions: res[3] || [], loading: false, loadError: null });
    }).catch(function (err) {
      setState({ loading: false, loadError: String(err) });
    });
  }

  // Compos complètes d'une journée, comptées comme sur l'image de partage :
  // une équipe forfait sort du dénominateur et s'affiche à part.
  function countCompos(compos, phase, round) {
    var forfeits = S.forfeits['p' + phase] || {};
    var count = { complete: 0, playing: 0, forfeits: 0 };
    S.teams.forEach(function (team) {
      var code = team.code || team.id || '';
      if (forfeits[burnageKey(code, round)]) { count.forfeits++; return; }
      count.playing++;
      var filled = compos.filter(function (c) {
        return c.team_code === code && Number(c.phase) === phase && Number(c.round) === round && c.player_id;
      }).length;
      if (filled >= 4) count.complete++;
    });
    return count;
  }

  function composLabel(count, unit) {
    return count.complete + '/' + count.playing + ' ' + unit +
      (count.forfeits ? ' · ' + count.forfeits + ' forfait' + (count.forfeits > 1 ? 's' : '') : '');
  }

  // Les compos de la journée affichée remplacent celles de la même journée
  // dans les compos de la phase, qui alimentent le tableau de bord.
  function setRoundCompositions(compos, extra) {
    var ph = S.phase + 1, rn = S.journeeN;
    var phaseCompos = S.phaseCompositions.filter(function (c) {
      return !(Number(c.phase) === ph && Number(c.round) === rn);
    }).concat(compos);
    setState(Object.assign({ compositions: compos, phaseCompositions: phaseCompos }, extra || {}));
  }

  function loadCompositions() {
    var ph = S.phase + 1, rn = S.journeeN;
    apiFetch('/compositions?season=' + encodeURIComponent(cfg.season || '') +
             '&phase=' + ph + '&round=' + rn)
      .then(function (c) {
        // Journée quittée entre-temps : ses compos seraient rangées sous la nouvelle.
        if (S.phase + 1 !== ph || S.journeeN !== rn) return;
        setRoundCompositions(c || []);
        loadBurnageContext(currentTeamCode(), S.journeeN);
      })
      .catch(function () {});
  }

  // ── Brûlage : statut de validation + statut de brûlage par joueur ──
  function currentTeamCode() {
    var team = S.teams[S.activeTeamI];
    return team ? (team.code || team.id || '') : '';
  }

  function burnageKey(teamCode, round) {
    return teamCode + '_r' + round;
  }

  // Les fetch* rangent le résultat dans S sans re-rendre, et le renvoient :
  // l'appelant décide quand rendre (une équipe à l'écran, ou toutes pour l'image).
  function fetchForfeits(ph) {
    return apiFetch('/forfeits?season=' + encodeURIComponent(cfg.season || '') + '&phase=' + ph)
      .then(function (res) {
        var map = {};
        (res || []).forEach(function (f) { map[burnageKey(f.team_code, f.round)] = true; });
        var fo = Object.assign({}, S.forfeits); fo['p' + ph] = map;
        S.forfeits = fo;
        return map;
      });
  }

  function fetchValidation(teamCode, round) {
    var key = burnageKey(teamCode, round);
    return apiFetch('/appearances/validate?season=' + encodeURIComponent(cfg.season || '') +
             '&phase=' + (S.phase + 1) + '&round=' + round + '&team_code=' + encodeURIComponent(teamCode))
      .then(function (res) {
        var v = Object.assign({}, S.validations);
        v[key] = !!(res && res.validated);
        S.validations = v;
        return v[key];
      });
  }

  function fetchBurnage(teamCode, round) {
    var key = burnageKey(teamCode, round);
    var ids = S.players.map(function (p) { return p.id; }).join(',');
    return apiFetch('/burnage?season=' + encodeURIComponent(cfg.season || '') +
             '&phase=' + (S.phase + 1) + '&round=' + round + '&team_code=' + encodeURIComponent(teamCode) +
             '&player_ids=' + ids)
      .then(function (res) {
        var b = Object.assign({}, S.burnage);
        b[key] = res || {};
        S.burnage = b;
        return b[key];
      });
  }

  // Plafond de brûlage de chaque joueur à une journée, toutes équipes confondues (onglet Dispos).
  function ceilingKey(round) {
    return 'p' + (S.phase + 1) + '_r' + round;
  }

  function fetchCeilings(round) {
    var key = ceilingKey(round);
    var ids = S.players.map(function (p) { return p.id; }).join(',');
    return apiFetch('/burnage/ceilings?season=' + encodeURIComponent(cfg.season || '') +
             '&phase=' + (S.phase + 1) + '&round=' + round + '&player_ids=' + ids)
      .then(function (res) {
        var c = Object.assign({}, S.ceilings);
        c[key] = res || {};
        S.ceilings = c;
        return c[key];
      });
  }

  function loadBurnageContext(teamCode, round) {
    if (round && S.players.length && S.ceilings[ceilingKey(round)] === undefined) {
      S.ceilings[ceilingKey(round)] = null; // en cours : pas de 2e requête
      fetchCeilings(round).then(function () { render(); }).catch(function () {
        delete S.ceilings[ceilingKey(round)];
      });
    }
    if (!teamCode || !round) return;
    var ph  = S.phase + 1;

    // Forfaits déclarés : chargés une fois par phase, indexés comme le brûlage.
    if (S.forfeits['p' + ph] === undefined) {
      S.forfeits['p' + ph] = {};
      fetchForfeits(ph).then(rerender).catch(ignore);
    }

    // Le bilan montre toutes les équipes : il lui faut le contexte de chacune.
    var codes = S.journeeView === 'overview'
      ? S.teams.map(function (tm) { return tm.code || tm.id || ''; })
      : [teamCode];
    codes.forEach(function (code) { loadTeamContext(code, round); });
  }

  function rerender() { render(); }
  function ignore() {}

  function loadTeamContext(teamCode, round) {
    var key = burnageKey(teamCode, round);
    if (S.validations[key] === undefined) {
      fetchValidation(teamCode, round).then(rerender).catch(ignore);
    }
    if (!S.burnage[key] && S.players.length) {
      fetchBurnage(teamCode, round).then(rerender).catch(ignore);
    }
  }

  function validateTeamRound(teamCode, round) {
    apiFetch('/appearances/validate', {
      method: 'POST',
      body: JSON.stringify({ season: cfg.season || '', phase: S.phase + 1, round: round, team_code: teamCode })
    }).then(function () {
      var v = Object.assign({}, S.validations); v[burnageKey(teamCode, round)] = true;
      setState({ validations: v, burnage: burnageBefore(round), ceilings: ceilingsUpTo(round) });
      loadBurnageContext(teamCode, round);
    }).catch(function (err) { alert('Erreur : ' + err.message); });
  }

  function unvalidateTeamRound(teamCode, round) {
    if (!confirm('Annuler la validation de cette composition ? Cela peut modifier le statut de brûlage des journées suivantes.')) return;
    apiFetch('/appearances/validate', {
      method: 'DELETE',
      body: JSON.stringify({ season: cfg.season || '', phase: S.phase + 1, round: round, team_code: teamCode })
    }).then(function () {
      var v = Object.assign({}, S.validations); v[burnageKey(teamCode, round)] = false;
      setState({ validations: v, burnage: burnageBefore(round), ceilings: ceilingsUpTo(round) });
      loadBurnageContext(teamCode, round);
    }).catch(function (err) { alert('Erreur : ' + err.message); });
  }

  // Équipe régionale à moins de 4 joueurs (team-check.js) : null, 'notice'
  // tant que la journée est loin, 'alert' dans la semaine de la journée.
  function teamCompleteness(team, filled, round) {
    var j = S.journees.find(function (x) { return x.n === round; });
    return w.TTPTeamCheck.completeness(team, filled, j ? j.date : '', todayISO());
  }

  function isForfeit(teamCode, round) {
    return !!(S.forfeits['p' + (S.phase + 1)] || {})[burnageKey(teamCode, round)];
  }

  // Une équipe qui a joué incomplète n'est pas forfait (LNATT 4.6.2) : la
  // déclarer forfait appliquerait à tort II.112.2 au brûlage des autres.
  function forfeitQuestion(teamCode, round) {
    var question = 'Déclarer le forfait de cette équipe pour la J' + round + ' ? Les règles de qualification des autres équipes en tiennent compte.';
    var placed = getCompoSlots(teamCode).filter(function (s) { return s.player_id; }).length;
    if (!placed) return question;
    return (placed > 1 ? placed + ' joueurs sont placés' : '1 joueur est placé') + ' dans cette compo.\n\n' +
      'Une équipe qui a joué incomplète n’est PAS forfait : sa rencontre est perdue, mais ses joueurs ont joué et le brûlage des autres équipes n’est pas modifié.\n\n' +
      'Déclarer quand même le forfait pour la J' + round + ' ?';
  }

  function setForfeit(teamCode, round, declared) {
    if (declared && !confirm(forfeitQuestion(teamCode, round))) return;
    var ph = S.phase + 1;
    apiFetch('/forfeits', {
      method: declared ? 'POST' : 'DELETE',
      body: JSON.stringify({ season: cfg.season || '', phase: ph, round: round, team_code: teamCode })
    }).then(function () {
      var fo = Object.assign({}, S.forfeits);
      var map = Object.assign({}, fo['p' + ph] || {});
      if (declared) map[burnageKey(teamCode, round)] = true; else delete map[burnageKey(teamCode, round)];
      fo['p' + ph] = map;
      // Un forfait change la qualification des autres équipes : tout le brûlage est à recalculer.
      setState({ forfeits: fo, burnage: {}, ceilings: {} });
      loadBurnageContext(currentTeamCode(), S.journeeN);
    }).catch(function (err) { alert('Erreur : ' + err.message); });
  }

  // Brûlage en cache des journées antérieures à `round` : une journée validée
  // ou recomposée change le brûlage de toutes les équipes aux journées suivantes.
  function burnageBefore(round) {
    var b = {};
    Object.keys(S.burnage).forEach(function (key) {
      var m = /_r(\d+)$/.exec(key);
      if (m && Number(m[1]) < round) b[key] = S.burnage[key];
    });
    return b;
  }

  // Plafonds en cache jusqu'à `round` inclus : ils ne dépendent que des
  // journées antérieures, donc une journée validée ou recomposée ne change
  // que ceux des journées suivantes.
  function ceilingsUpTo(round) {
    var c = {};
    Object.keys(S.ceilings).forEach(function (key) {
      var m = /_r(\d+)$/.exec(key);
      if (m && Number(m[1]) <= round && S.ceilings[key]) c[key] = S.ceilings[key];
    });
    return c;
  }

  function assignSlot(teamCode, slotNum, playerId) {
    var ph = S.phase + 1, rn = S.journeeN, se = cfg.season || '';
    var compos = S.compositions.filter(function (c) {
      return !(c.team_code === teamCode && c.slot_number === slotNum);
    }).map(function (c) {
      // Comme le serveur (clearPlayerFromRound) : un joueur déjà placé
      // ailleurs dans la journée quitte son ancien slot.
      return Number(c.player_id) === playerId ? Object.assign({}, c, { player_id: null }) : c;
    });
    compos.push({ team_code: teamCode, slot_number: slotNum, player_id: playerId, phase: ph, round: rn, season: se });
    // Le brûlage projeté des journées suivantes compte cette composition.
    setRoundCompositions(compos, { picker: null, pickerQ: '', burnage: burnageBefore(rn), ceilings: ceilingsUpTo(rn) });
    apiFetch('/compositions', {
      method: 'POST',
      body: JSON.stringify({ team_code: teamCode, slot_number: slotNum, player_id: playerId, phase: ph, round: rn, season: se })
    }).then(function () {
      loadBurnageContext(teamCode, rn);
    }).catch(function () { loadCompositions(); });
  }

  function removeSlot(teamCode, slotNum) {
    var ph = S.phase + 1, rn = S.journeeN, se = cfg.season || '';
    var compos = S.compositions.map(function (c) {
      return (c.team_code === teamCode && c.slot_number === slotNum)
        ? Object.assign({}, c, { player_id: null }) : c;
    });
    setRoundCompositions(compos, { burnage: burnageBefore(rn), ceilings: ceilingsUpTo(rn) });
    apiFetch('/compositions', {
      method: 'DELETE',
      body: JSON.stringify({ team_code: teamCode, slot_number: slotNum, phase: ph, round: rn, season: se })
    }).then(function () {
      loadBurnageContext(teamCode, rn);
    }).catch(function () { loadCompositions(); });
  }

  // Remplace, pour cette journée, le capitaine de phase ou celui déjà nommé.
  function setRoundCaptain(teamCode, playerId) {
    var ph = S.phase + 1, rn = S.journeeN, se = cfg.season || '';
    var compos = S.compositions.map(function (c) {
      return c.team_code === teamCode
        ? Object.assign({}, c, { is_captain: Number(c.player_id) === playerId }) : c;
    });
    setRoundCompositions(compos);
    apiFetch('/compositions/captain', {
      method: 'POST',
      body: JSON.stringify({ team_code: teamCode, player_id: playerId, phase: ph, round: rn, season: se })
    }).catch(function () { loadCompositions(); });
  }

  function syncPlayers() {
    setState({ syncing: true, syncError: null });
    apiFetch('/players/sync', { method: 'POST' })
      .then(function (res) {
        return loadAll().then(function () {
          setState({ syncError: null });
          if (res && res.message) alert('✅ ' + res.message);
        });
      })
      .catch(function (err) {
        setState({ syncError: String(err) });
      })
      .finally(function () { setState({ syncing: false }); });
  }

  // ═══════════════════════════════════════════
  // COMPUTED
  // ═══════════════════════════════════════════
  function getPlayer(id) {
    var sid = String(id);
    return S.players.find(function (p) { return String(p.id) === sid; });
  }

  function getAvail(playerId) {
    return getAvailForRound(playerId, S.phase + 1, S.journeeN);
  }

  // Dispo d'ensemble : sur une journée de deux jours, combine les deux réponses.
  function getAvailForRound(playerId, phase, round) {
    return w.TTPRoster.availability(availRow(playerId, phase, round), !!roundFin(phase, round));
  }

  function availRow(playerId, phase, round) {
    var sid = String(playerId);
    return S.availabilities.find(function (a) {
      return String(a.player_id) === sid &&
             Number(a.phase) === phase &&
             Number(a.round) === round;
    });
  }

  // 2e jour de la journée (phase 1|2), vide si elle se joue sur un seul jour.
  function roundFin(phase, round) {
    var d = ((cfg.journeeDates || [])[phase - 1] || [])[round - 1] || '';
    return finOf(d, ((cfg.journeeDatesFin || [])[phase - 1] || [])[round - 1]);
  }

  function weekdayShort(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString('fr-FR', { weekday: 'short' }) : '';
  }

  // « sam. ✅ · dim. 🚫 » quand les deux jours diffèrent, sinon rien : la
  // dispo d'ensemble suffit.
  function availDays(playerId, phase, round) {
    if (phase === undefined) { phase = S.phase + 1; round = S.journeeN; }
    var fin = roundFin(phase, round);
    if (!fin) return '';
    var av = availRow(playerId, phase, round) || {};
    var s1 = av.status || 'unknown', s2 = av.status_fin || 'unknown';
    if (s1 === s2) return '';
    var d = ((cfg.journeeDates || [])[phase - 1] || [])[round - 1];
    return weekdayShort(d) + ' ' + avEmoji(s1) + ' · ' + weekdayShort(fin) + ' ' + avEmoji(s2);
  }

  function availDaysHtml(playerId, t) {
    var txt = availDays(playerId);
    return txt ? '<span style="font-size:11px;color:' + t.ink2 + ';white-space:nowrap">' + esc(txt) + '</span>' : '';
  }

  function getCompoSlots(teamCode) {
    return S.compositions
      .filter(function (c) { return c.team_code === teamCode; })
      .sort(function (a, b) { return a.slot_number - b.slot_number; });
  }

  function getSquadIds(teamCode, phase) {
    return S.squads
      .filter(function (s) { return s.team_code === teamCode && s.phase === phase; })
      .map(function (s) { return s.player_id; });
  }

  // Capitaine de phase d'une équipe, quelle qu'elle soit, pour la phase affichée.
  function isPhaseCaptain(playerId) {
    return S.squads.some(function (s) {
      return s.phase === S.phase + 1 && s.is_captain && String(s.player_id) === String(playerId);
    });
  }

  function isSquadCaptain(playerId, teamCode, phase) {
    return S.squads.some(function (s) {
      return s.team_code === teamCode && s.phase === phase && s.is_captain && String(s.player_id) === String(playerId);
    });
  }

  function isInSquad(playerId, teamCode, phase) {
    return S.squads.some(function (s) {
      return s.team_code === teamCode && s.phase === phase && String(s.player_id) === String(playerId);
    });
  }

  function loadSquads() {
    apiFetch('/phase-squads?season=' + encodeURIComponent(cfg.season || '') + '&phase=' + (S.phase + 1))
      .then(function (res) { setState({ squads: res || [] }); })
      .catch(function () {});
  }

  // Minuscules sans accents : « helene » trouve « Hélène ».
  function foldText(s) {
    s = String(s || '').toLowerCase();
    return s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s;
  }

  function filteredPlayers() {
    var q = S.searchQ.toLowerCase();
    return S.players.filter(function (p) {
      var name = ((p.first_name || '') + ' ' + (p.last_name || '')).toLowerCase();
      if (q && !name.includes(q)) return false;
      var f = S.playerFilter;
      if (f === 'all') return true;
      if (f === 'ko')    return getAvail(p.id) === 'unavailable';
      if (f === 'capt')  return isPhaseCaptain(p.id);
      if (f === 'E')     return !!p.is_foreign;
      if (f === 'jeune') return !!p.is_young;
      return true;
    });
  }

  // ═══════════════════════════════════════════
  // RENDER HELPERS
  // ═══════════════════════════════════════════
  function badge(text, color, dark, xs) {
    var pal = {
      primary: { bg: dark ? C.priSoftD : C.priSoft, fg: dark ? '#bfdbfe' : C.priInk },
      ok:      { bg: dark ? '#14532d'  : C.okSoft,  fg: dark ? '#86efac' : '#15803d' },
      warn:    { bg: dark ? '#713f12'  : C.warnSoft, fg: dark ? '#fde68a' : '#a16207' },
      danger:  { bg: dark ? '#7f1d1d'  : C.errSoft,  fg: dark ? '#fca5a5' : '#b91c1c' },
      purple:  { bg: dark ? '#3b1e6b'  : C.purpSoft, fg: dark ? '#c4b5fd' : '#6d28d9' },
      neutral: { bg: dark ? C.surf2D   : '#f1f5f9',  fg: dark ? '#cbd5e1' : C.ink2 }
    };
    var p = pal[color] || pal.neutral;
    var sz = xs ? '10px' : '11px';
    var pad = xs ? '2px 6px' : '3px 8px';
    return '<span style="display:inline-flex;align-items:center;gap:4px;background:' + p.bg + ';color:' + p.fg + ';font-size:' + sz + ';font-weight:600;padding:' + pad + ';border-radius:999px;line-height:1.2;white-space:nowrap">' + esc(text) + '</span>';
  }

  // Motif de brûlage renvoyé par /burnage → libellé affiché. Partagé avec l'image de partage.
  var BURN_LABELS = { rule3: '⚠ Limite J2', min_points: '⚠ Points min.', foreign: '⚠ 2e étranger', forfeit: '⚠ Forfait' };

  // Brûlage projeté : le joueur le serait si les journées précédentes non
  // validées se jouaient comme composées. Avertissement, pas interdiction.
  var PROJECTED_LABELS = { rule2: '🔮 Brûlé si compos jouées', rule3: '🔮 Limite J2 si J1 jouée', forfeit: '🔮 Forfait si compos jouées' };

  var NO_LICENCE_LABEL = 'Pas de licence compét’ valide';

  function isProjectedBurn(burnStatus) {
    return !!(burnStatus && !burnStatus.burned && burnStatus.projected);
  }

  // captain : le capitanat dépend de l'équipe et de la journée, c'est
  // l'appelant qui le sait.
  function playerBadges(p, dark, burnStatus, captain) {
    var h = '<div style="display:flex;gap:3px;flex-wrap:wrap;margin-top:3px">';
    if (p.is_active === false) h += badge('🗑️ Hors effectif', 'neutral', dark, true);
    if (w.TTPRoster.noLicence(p)) h += badge(NO_LICENCE_LABEL, 'danger', dark, true);
    if (captain) h += badge('© Cap.', 'primary', dark, true);
    if (p.is_foreign) h += badge('E', 'purple', dark, true);
    if (p.is_young)   h += badge('Jeune', 'ok', dark, true);
    if (p.is_mutation)h += badge('Mut.', 'warn', dark, true);
    if (burnStatus && burnStatus.burned) {
      h += badge(BURN_LABELS[burnStatus.reason] || '🔥 Brûlé', 'danger', dark, true);
    } else if (isProjectedBurn(burnStatus)) {
      h += badge(PROJECTED_LABELS[burnStatus.projected.reason] || '🔮 Brûlé si compos jouées', 'warn', dark, true);
    }
    h += '</div>';
    return h;
  }

  function avatar(init, avail, dark, size) {
    size = size || 38;
    var grad = avail === 'unavailable'
      ? 'linear-gradient(135deg,#ef4444,#b91c1c)'
      : 'linear-gradient(135deg,' + C.pri + ',' + C.priInk + ')';
    var dot = avColor(avail, dark);
    var surf = tk(dark).surf;
    return '<div style="position:relative;width:' + size + 'px;height:' + size + 'px;flex-shrink:0">' +
      '<div style="width:' + size + 'px;height:' + size + 'px;border-radius:50%;background:' + grad + ';color:white;display:flex;align-items:center;justify-content:center;font-size:' + Math.round(size * 0.34) + 'px;font-weight:700">' + esc(init) + '</div>' +
      '<div style="position:absolute;bottom:-2px;right:-2px;width:13px;height:13px;border-radius:50%;background:' + dot + ';border:2px solid ' + surf + '"></div>' +
    '</div>';
  }

  function topBar(title, sub, dark, back, action) {
    var t = tk(dark);
    return '<div style="padding:14px 16px 12px;display:flex;align-items:flex-start;gap:10px;border-bottom:1px solid ' + t.bord + ';background:' + t.surf + ';position:sticky;top:0;z-index:5">' +
      (back ? '<button data-action="back" style="width:32px;height:32px;border-radius:8px;border:none;background:' + t.surf2 + ';color:' + t.ink + ';font-size:18px;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0">‹</button>' : '') +
      '<div style="flex:1;min-width:0">' +
        '<div style="font-size:17px;font-weight:700;color:' + t.ink + ';letter-spacing:-0.2px">' + esc(title) + '</div>' +
        (sub ? '<div style="font-size:12px;color:' + t.ink2 + ';margin-top:2px">' + esc(sub) + '</div>' : '') +
      '</div>' +
      (action || '') +
    '</div>';
  }

  function sectionWrap(title, content, dark) {
    var t = tk(dark);
    return '<div style="margin-bottom:14px">' +
      '<div style="font-size:10px;color:' + t.ink2 + ';font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;padding:0 2px">' + esc(title) + '</div>' +
      '<div style="background:' + t.surf + ';border:1px solid ' + t.bord + ';border-radius:10px;padding:4px 0;overflow:hidden">' +
        content +
      '</div></div>';
  }

  function deleteRestoreBtn(p, dark, size) {
    var t = tk(dark);
    size = size || 34;
    var fs = size >= 34 ? '14px' : '13px';
    if (p.is_active === false) {
      var restoreBtn = '<button data-action="player-restore" data-value="' + esc(p.id) + '" title="Réintégrer à l\'effectif" style="width:' + size + 'px;height:' + size + 'px;border-radius:8px;background:' + t.surf2 + ';color:' + t.ink2 + ';border:none;display:flex;align-items:center;justify-content:center;font-size:' + fs + ';cursor:pointer;flex-shrink:0">♻️</button>';
      var wipeBtn = '<button data-action="player-wipe-open" data-value="' + esc(p.id) + '" title="Supprimer définitivement" style="width:' + size + 'px;height:' + size + 'px;border-radius:8px;background:' + C.errSoft + ';color:' + C.err + ';border:none;display:flex;align-items:center;justify-content:center;font-size:' + fs + ';cursor:pointer;flex-shrink:0">❌</button>';
      return restoreBtn + wipeBtn;
    }
    return '<button data-action="player-delete-open" data-value="' + esc(p.id) + '" title="Supprimer de l\'effectif" style="width:' + size + 'px;height:' + size + 'px;border-radius:8px;background:' + C.errSoft + ';color:' + C.err + ';border:none;display:flex;align-items:center;justify-content:center;font-size:' + fs + ';cursor:pointer;flex-shrink:0">🗑️</button>';
  }

  function renderDeleteConfirm() {
    var dark = S.dark; var t = tk(dark);
    var p = getPlayer(S.deleteConfirm);
    var name = p ? ((p.first_name || '') + ' ' + (p.last_name || '')) : 'ce joueur';
    return '<div style="position:absolute;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:20px">' +
      '<div data-action="player-delete-cancel" style="position:absolute;inset:0;background:rgba(0,0,0,0.5)"></div>' +
      '<div style="position:relative;background:' + t.surf + ';border-radius:14px;padding:20px;max-width:320px;width:100%;box-shadow:0 10px 40px rgba(0,0,0,0.3)">' +
        '<div style="font-size:28px;margin-bottom:8px">🗑️</div>' +
        '<div style="font-size:15px;font-weight:700;color:' + t.ink + ';margin-bottom:6px">Supprimer ' + esc(name) + ' de l’effectif ?</div>' +
        '<div style="font-size:12px;color:' + t.ink2 + ';line-height:1.5;margin-bottom:16px">Il ne sera plus sélectionnable dans les compositions ni les effectifs de phase. Son historique est conservé et vous pourrez le réintégrer à tout moment depuis sa fiche.</div>' +
        '<div style="display:flex;gap:8px">' +
          '<button data-action="player-delete-cancel" style="flex:1;padding:10px;border-radius:8px;border:1px solid ' + t.bord + ';background:transparent;color:' + t.ink + ';font-size:13px;font-weight:600;cursor:pointer">Annuler</button>' +
          '<button data-action="player-delete-confirm" style="flex:1;padding:10px;border-radius:8px;border:none;background:' + C.err + ';color:white;font-size:13px;font-weight:700;cursor:pointer">Supprimer</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderBulkResult() {
    var dark = S.dark; var t = tk(dark);
    var results = S.bulkResult || [];
    var sent    = results.filter(function (r) { return r.status === 'sent'; });
    var noEmail = results.filter(function (r) { return r.status === 'no_email'; });
    var failed  = results.filter(function (r) { return r.status === 'mail_failed' || r.status === 'not_found'; });
    var line = function (r) {
      return '<div style="font-size:12px;color:' + t.ink2 + ';padding:2px 0">' + esc(r.name || ('#' + r.player_id)) + '</div>';
    };
    return '<div style="position:absolute;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:20px">' +
      '<div data-action="bulk-result-close" style="position:absolute;inset:0;background:rgba(0,0,0,0.5)"></div>' +
      '<div style="position:relative;background:' + t.surf + ';border-radius:14px;padding:20px;max-width:340px;width:100%;max-height:70vh;overflow-y:auto;box-shadow:0 10px 40px rgba(0,0,0,0.3)">' +
        '<div style="font-size:28px;margin-bottom:8px">✉️</div>' +
        '<div style="font-size:15px;font-weight:700;color:' + t.ink + ';margin-bottom:10px">' + sent.length + ' lien' + (sent.length !== 1 ? 's' : '') + ' envoyé' + (sent.length !== 1 ? 's' : '') + '</div>' +
        (S.bulkExpiresOn ? '<div style="font-size:12px;color:' + t.ink2 + ';margin:-6px 0 10px">Phase ' + S.bulkPhase + ' · valable jusqu’au ' + esc(dayLabel(S.bulkExpiresOn, '')) + ' inclus</div>' : '') +
        (noEmail.length ? '<div style="font-size:11px;font-weight:700;color:' + t.ink2 + ';text-transform:uppercase;letter-spacing:0.4px;margin-top:10px">Sans e-mail (' + noEmail.length + ')</div>' + noEmail.map(line).join('') : '') +
        (failed.length ? '<div style="font-size:11px;font-weight:700;color:' + C.err + ';text-transform:uppercase;letter-spacing:0.4px;margin-top:10px">Échec d’envoi (' + failed.length + ')</div>' + failed.map(line).join('') : '') +
        '<button data-action="bulk-result-close" style="margin-top:16px;width:100%;padding:10px;border-radius:8px;border:none;background:' + C.pri + ';color:white;font-size:13px;font-weight:700;cursor:pointer">OK</button>' +
      '</div>' +
    '</div>';
  }

  function renderShare() {
    var t = tk(S.dark);
    var sh = S.share;
    var btn = 'flex:1;padding:10px;border-radius:8px;font-size:13px;font-weight:700;cursor:pointer;text-align:center;text-decoration:none;display:block';
    var body;
    if (sh.loading) {
      body = '<div style="padding:28px 0;text-align:center;font-size:13px;color:' + t.ink2 + ';line-height:1.6">Préparation de l’image…<br><small>Brûlage et validation de chaque équipe</small></div>';
    } else if (sh.error) {
      body = '<div style="font-size:13px;color:' + C.err + ';line-height:1.5">Impossible de générer l’image : ' + esc(sh.error) + '</div>';
    } else {
      body = '<div style="max-height:58vh;overflow-y:auto;border:1px solid ' + t.bord + ';border-radius:8px;margin-bottom:12px;-webkit-overflow-scrolling:touch">' +
          '<img src="' + esc(sh.url) + '" alt="Compositions de la journée" style="display:block;width:100%">' +
        '</div>' +
        '<div style="display:flex;gap:8px;margin-bottom:8px">' +
          '<input data-share-link readonly value="' + esc(sh.link) + '" aria-label="Lien vers la journée" style="flex:1;min-width:0;padding:8px 10px;border-radius:8px;border:1px solid ' + t.bord + ';background:' + t.surf2 + ';color:' + t.ink2 + ';font-size:12px">' +
          '<button data-action="share-copy-link" style="padding:8px 12px;border-radius:8px;border:1px solid ' + t.bord + ';background:transparent;color:' + t.ink + ';font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap">' + (sh.copied ? '✓ Copié' : '🔗 Copier') + '</button>' +
        '</div>' +
        '<div style="display:flex;gap:8px">' +
          (sh.canShare ? '<button data-action="share-send" style="' + btn + ';border:none;background:' + C.pri + ';color:white">📤 Partager</button>' : '') +
          '<a href="' + esc(sh.url) + '" download="' + esc(sh.name) + '" style="' + btn + ';border:1px solid ' + t.bord + ';background:transparent;color:' + t.ink + '">⬇️ Télécharger</a>' +
        '</div>';
    }
    return '<div style="position:absolute;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:16px">' +
      '<div data-action="share-close" style="position:absolute;inset:0;background:rgba(0,0,0,0.5)"></div>' +
      '<div style="position:relative;background:' + t.surf + ';border-radius:14px;padding:16px;max-width:420px;width:100%;box-shadow:0 10px 40px rgba(0,0,0,0.3)">' +
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:12px">' +
          '<div style="flex:1;font-size:15px;font-weight:700;color:' + t.ink + '">Partager les compos</div>' +
          '<button data-action="share-close" style="width:28px;height:28px;border-radius:8px;border:none;background:' + t.surf2 + ';color:' + t.ink2 + ';font-size:14px;cursor:pointer">✕</button>' +
        '</div>' +
        body +
      '</div>' +
    '</div>';
  }

  // Rappel des règles pour qui n'a pas accès aux réglages : la version
  // courte, le texte complet sur demande.
  function renderRules() {
    var t = tk(S.dark);
    var items = (cfg.rules || []).map(function (rule, i) {
      var open = !!S.rulesDetail[i];
      return '<div style="padding:10px 0;border-top:1px solid ' + t.bord + '">' +
        '<div style="display:flex;align-items:baseline;gap:8px">' +
          '<div style="flex:1;font-size:13px;font-weight:700;color:' + t.ink + '">' + esc(rule.title) + '</div>' +
          '<div style="font-size:10px;color:' + t.ink2 + ';white-space:nowrap">' + esc(rule.reference) + '</div>' +
        '</div>' +
        '<div style="margin-top:4px;font-size:12px;color:' + t.ink + ';line-height:1.5">' + esc(rule.summary) + '</div>' +
        (open ? '<div style="margin-top:6px;padding:8px;border-radius:8px;background:' + t.surf2 + ';font-size:12px;color:' + t.ink2 + ';line-height:1.5">' + esc(rule.detail) + '</div>' : '') +
        '<button data-action="rule-detail" data-value="' + i + '" style="margin-top:4px;padding:2px 0;background:none;border:none;color:' + C.pri + ';font-size:11px;font-weight:600;cursor:pointer">' + (open ? 'Masquer le détail' : 'Voir le détail') + '</button>' +
      '</div>';
    }).join('');
    return '<div style="position:absolute;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:16px">' +
      '<div data-action="rules-close" style="position:absolute;inset:0;background:rgba(0,0,0,0.5)"></div>' +
      '<div style="position:relative;background:' + t.surf + ';border-radius:14px;padding:16px;max-width:480px;width:100%;box-shadow:0 10px 40px rgba(0,0,0,0.3)">' +
        '<div style="display:flex;align-items:flex-start;gap:8px;margin-bottom:8px">' +
          '<div style="flex:1"><div style="font-size:15px;font-weight:700;color:' + t.ink + '">Règles de brûlage et de qualification</div>' +
          '<div style="font-size:11px;color:' + t.ink2 + ';margin-top:2px">Championnat régional par équipes, ligue Nouvelle-Aquitaine</div></div>' +
          '<button data-action="rules-close" aria-label="Fermer" style="width:28px;height:28px;border-radius:8px;border:none;background:' + t.surf2 + ';color:' + t.ink2 + ';font-size:14px;cursor:pointer;flex-shrink:0">✕</button>' +
        '</div>' +
        '<div style="max-height:65vh;overflow-y:auto;-webkit-overflow-scrolling:touch">' + items + '</div>' +
      '</div>' +
    '</div>';
  }

  function renderWipeConfirm() {
    var dark = S.dark; var t = tk(dark);
    var p = getPlayer(S.wipeConfirm);
    var name = p ? ((p.first_name || '') + ' ' + (p.last_name || '')) : 'ce joueur';
    return '<div style="position:absolute;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:20px">' +
      '<div data-action="player-wipe-cancel" style="position:absolute;inset:0;background:rgba(0,0,0,0.5)"></div>' +
      '<div style="position:relative;background:' + t.surf + ';border-radius:14px;padding:20px;max-width:320px;width:100%;box-shadow:0 10px 40px rgba(0,0,0,0.3)">' +
        '<div style="font-size:28px;margin-bottom:8px">❌</div>' +
        '<div style="font-size:15px;font-weight:700;color:' + t.ink + ';margin-bottom:6px">Supprimer définitivement ' + esc(name) + ' ?</div>' +
        '<div style="font-size:12px;color:' + t.ink2 + ';line-height:1.5;margin-bottom:16px">Action <strong>irréversible</strong> : le joueur et tout son historique (disponibilités, compositions, présences en match) seront effacés de la base de données. Impossible à annuler.</div>' +
        '<div style="display:flex;gap:8px">' +
          '<button data-action="player-wipe-cancel" style="flex:1;padding:10px;border-radius:8px;border:1px solid ' + t.bord + ';background:transparent;color:' + t.ink + ';font-size:13px;font-weight:600;cursor:pointer">Annuler</button>' +
          '<button data-action="player-wipe-confirm" style="flex:1;padding:10px;border-radius:8px;border:none;background:' + C.err + ';color:white;font-size:13px;font-weight:700;cursor:pointer">Supprimer définitivement</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function infoRow(label, value, dark, hi) {
    var t = tk(dark);
    return '<div style="display:flex;justify-content:space-between;padding:8px 12px;font-size:12px;align-items:center">' +
      '<span style="color:' + t.ink2 + '">' + esc(label) + '</span>' +
      '<span style="color:' + (hi ? C.pri : t.ink) + ';font-weight:' + (hi ? '600' : '500') + '">' + value + '</span>' +
    '</div>';
  }

  // ═══════════════════════════════════════════
  // BOTTOM NAV
  // ═══════════════════════════════════════════
  function renderNav() {
    var t = tk(S.dark);
    var tabs = [
      { id: 'dashboard', icon: '🏠', label: 'Accueil' },
      { id: 'journees',  icon: '📅', label: 'Journées' },
      { id: 'joueurs',   icon: '🏓', label: 'Joueurs' },
      { id: 'squads',    icon: '📋', label: 'Effectifs' },
      { id: 'reglages',  icon: '⚙️',  label: 'Réglages' }
    ];
    // padding-bottom : en mode application, viewport-fit=cover etend le viewport
    // sous la barre de gestes Android / l'indicateur d'accueil iOS. Vaut 0 ailleurs.
    var h = '<nav style="display:flex;border-top:1px solid ' + t.bord + ';background:' + t.surf + ';padding:4px 0;padding-bottom:calc(4px + env(safe-area-inset-bottom, 0px));flex-shrink:0">';
    tabs.forEach(function (tab) {
      var active = S.tab === tab.id;
      var color  = active ? C.priInk : t.ink2;
      var pillBg = active ? t.priSoft : 'transparent';
      h += '<button data-action="tab" data-value="' + tab.id + '" style="flex:1;border:none;background:transparent;padding:6px 4px 8px;display:flex;flex-direction:column;align-items:center;gap:2px;cursor:pointer;color:' + color + ';position:relative">' +
        '<div style="width:52px;height:28px;border-radius:14px;background:' + pillBg + ';display:flex;align-items:center;justify-content:center">' +
          '<span style="font-size:17px;line-height:1">' + tab.icon + '</span>' +
        '</div>' +
        '<span style="font-size:10px;font-weight:' + (active ? '700' : '600') + '">' + tab.label + '</span>' +
      '</button>';
    });
    h += '</nav>';
    return h;
  }

  // ═══════════════════════════════════════════
  // DASHBOARD
  // ═══════════════════════════════════════════
  function renderDashboard() {
    var dark = S.dark; var t = tk(dark);
    var jj = S.journees;
    var done = jj.filter(function (j) { return j.done; }).length;

    // Prochaine journée globale (toutes phases confondues)
    var nextGlobal = findGlobalNext();
    // Affiche la journée globale si elle est dans une autre phase que la courante
    var showGlobal = !!(nextGlobal && nextGlobal.phase !== S.phase + 1);
    // Journée courante dans la phase affichée (première avec date future)
    var nextLocal  = jj.find(function (j) { return j.current; }) || jj[jj.length - 1];
    // Objet unifié : { round, date, phase }
    var next = showGlobal
      ? nextGlobal
      : { round: nextLocal.n, date: nextLocal.date, fin: nextLocal.fin, phase: S.phase + 1 };

    var h = '<div style="padding:16px;display:flex;flex-direction:column;gap:14px">';

    // Phase switcher
    h += '<div style="display:flex;background:' + t.surf2 + ';padding:3px;border-radius:10px">';
    ['Phase 1', 'Phase 2'].forEach(function (lbl, i) {
      var active = S.phase === i;
      h += '<button data-action="phase" data-value="' + i + '" style="flex:1;padding:8px 6px;border:none;border-radius:8px;background:' + (active ? t.surf : 'transparent') + ';color:' + (active ? t.ink : t.ink2) + ';font-size:11px;font-weight:600;cursor:pointer;box-shadow:' + (active ? '0 1px 2px rgba(0,0,0,0.08)' : 'none') + '">' + lbl + '</button>';
    });
    h += '</div>';

    // Next journée card
    var nextPhaseLabel = showGlobal ? ' · Phase ' + next.phase : '';
    var nextAction = showGlobal
      ? 'data-action="goto-phase-journee" data-phase="' + (next.phase - 1) + '" data-journee="' + next.round + '"'
      : 'data-action="journee" data-value="' + next.round + '"';
    h += '<div style="background:linear-gradient(135deg,' + C.pri + ',' + C.priInk + ');color:white;border-radius:14px;padding:14px;position:relative;overflow:hidden">' +
      '<div style="font-size:11px;opacity:0.85;font-weight:500;letter-spacing:0.4px;text-transform:uppercase">Prochaine journée' + esc(nextPhaseLabel) + '</div>' +
      '<div style="font-size:22px;font-weight:700;margin-top:4px;letter-spacing:-0.3px">J' + next.round + (next.date ? ' · ' + esc(dayLabel(next.date, next.fin)) : '') + '</div>' +
      '<div style="font-size:12px;opacity:0.9;margin-top:2px">' + composLabel(countCompos(S.phaseCompositions, next.phase, next.round), 'compositions complètes') + '</div>' +
      '<div style="display:flex;gap:6px;margin-top:12px">' +
        '<button ' + nextAction + ' style="background:white;color:' + C.priInk + ';border:none;padding:8px 14px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer">Préparer les compos →</button>' +
      '</div>' +
      '<div style="position:absolute;right:-20px;top:-30px;font-size:90px;opacity:0.12;line-height:1;pointer-events:none">🏓</div>' +
    '</div>';

    // Journées list
    h += '<div><div style="font-size:11px;color:' + t.ink2 + ';font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;padding:0 2px">Journées de la phase</div>';
    h += '<div style="display:flex;flex-direction:column;gap:6px">';
    jj.forEach(function (j) {
      var cur = j.current;
      var numBg = j.done ? C.okSoft : cur ? t.priSoft : t.surf2;
      var numFg = j.done ? '#15803d' : cur ? C.priInk : t.ink2;
      h += '<button data-action="journee" data-value="' + j.n + '" style="display:flex;align-items:center;gap:12px;padding:10px 12px;background:' + t.surf + ';border:1px solid ' + (cur ? C.pri : t.bord) + ';border-radius:10px;cursor:pointer;text-align:left;width:100%;box-shadow:' + (cur ? '0 0 0 3px ' + C.pri + '22' : 'none') + '">' +
        '<div style="width:36px;height:36px;border-radius:8px;background:' + numBg + ';color:' + numFg + ';display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;flex-shrink:0">J' + j.n + '</div>' +
        '<div style="flex:1;min-width:0;text-align:left">' +
          '<div style="font-size:13px;font-weight:600;color:' + t.ink + '">' + (j.date ? esc(dayLabel(j.date, j.fin)) : 'Journée ' + j.n) + '</div>' +
          '<div style="font-size:11px;color:' + t.ink2 + ';margin-top:1px">' +
            (j.done ? 'Terminée' : composLabel(countCompos(S.phaseCompositions, S.phase + 1, j.n), 'compos')) +
          '</div>' +
        '</div>' +
        (j.done ? '<span style="font-size:14px">✅</span>' : '') +
        '<span style="color:' + t.ink2 + ';font-size:16px">›</span>' +
      '</button>';
    });
    h += '</div></div></div>';
    return h;
  }

  // ═══════════════════════════════════════════
  // JOURNÉE
  // ═══════════════════════════════════════════
  function renderJournee() {
    var dark = S.dark; var t = tk(dark);
    var jn = S.journeeN;
    var j = S.journees.find(function (x) { return x.n === jn; }) || S.journees[0];
    var tc = S.teams.length;
    var teams = S.teams;

    var tcLabel = tc ? composLabel(countCompos(S.compositions, S.phase + 1, jn), 'compos') : 'Pas d\'équipe configurée';
    var shareBtn = tc
      ? '<button data-action="share-open" title="Image des compos de toutes les équipes, à partager" style="height:32px;padding:0 10px;border-radius:8px;border:none;background:' + C.pri + ';color:white;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;flex-shrink:0">📤 Partager les compos</button>'
      : '';
    var rulesBtn = (cfg.rules || []).length
      ? '<button data-action="rules-open" title="Règles de brûlage et de qualification" aria-label="Règles de brûlage et de qualification" style="width:32px;height:32px;border-radius:8px;border:1px solid ' + t.bord + ';background:' + t.surf + ';color:' + t.ink2 + ';font-size:16px;cursor:pointer;flex-shrink:0">ⓘ</button>'
      : '';
    var h = topBar('Journée ' + jn, (j.date ? esc(dayLabel(j.date, j.fin)) + ' · ' : '') + tcLabel, dark, true,
      '<div style="display:flex;gap:6px;flex-shrink:0">' + rulesBtn + shareBtn + '</div>');

    // Journée tabs (scrollable)
    h += '<div style="display:flex;overflow-x:auto;padding:10px 12px;gap:6px;background:' + t.surf + ';border-bottom:1px solid ' + t.bord + ';-webkit-overflow-scrolling:touch">';
    S.journees.forEach(function (jx) {
      var active = jx.n === jn;
      h += '<button data-action="journee" data-value="' + jx.n + '" style="padding:5px 11px;border-radius:999px;font-size:11px;font-weight:600;border:1px solid ' + (active ? C.pri : t.bord) + ';background:' + (active ? C.pri : t.surf) + ';color:' + (active ? 'white' : t.ink2) + ';cursor:pointer;white-space:nowrap;flex-shrink:0">J' + jx.n + '</button>';
    });
    h += '</div>';

    // Team carousel
    if (teams.length) {
      h += '<div style="display:flex;overflow-x:auto;padding:8px 12px 4px;gap:8px;-webkit-overflow-scrolling:touch">';
      var viewChip = function (view, action, title, label) {
        var on = S.journeeView === view;
        return '<button data-action="' + action + '" title="' + title + '" style="padding:6px 10px;border-radius:8px;border:1px solid ' + (on ? C.pri : t.bord) + ';background:' + (on ? C.pri : t.surf) + ';color:' + (on ? 'white' : t.ink) + ';cursor:pointer;font-size:11px;font-weight:600;white-space:nowrap;flex-shrink:0">' + label + '</button>';
      };
      h += viewChip('overview', 'overview-open', 'Toutes les équipes de la journée : ce qui est complet, ce qui manque', '📊 Bilan');
      h += viewChip('dispos', 'dispos-open', 'Tout l’effectif de la journée, par disponibilité', '👥 Dispos');
      teams.forEach(function (team, i) {
        var active = S.journeeView === 'team' && i === S.activeTeamI;
        var slots = getCompoSlots(team.code || team.id || '');
        var filled = slots.filter(function (s) { return s.player_id; }).length;
        var lost = !isForfeit(team.code || team.id || '', jn) && teamCompleteness(team, filled, jn) === 'alert';
        h += '<button data-action="team-tab" data-value="' + i + '" style="padding:6px 10px;border-radius:8px;border:1px solid ' + (active ? (team.color || C.pri) : t.bord) + ';background:' + (active ? (team.color || C.pri) : t.surf) + ';color:' + (active ? 'white' : t.ink) + ';cursor:pointer;font-size:11px;font-weight:600;white-space:nowrap;display:flex;align-items:center;gap:6px;flex-shrink:0">' +
          '<span>' + esc(team.code || team.id || 'E' + (i + 1)) + '</span>' +
          '<span style="opacity:0.7">' + (lost ? '⚠ ' : '') + filled + '/4</span>' +
        '</button>';
      });
      h += '</div>';
      if (S.journeeView === 'overview') {
        h += renderOverview(dark);
      } else if (S.journeeView === 'dispos') {
        h += renderDispos(dark);
      } else if (teams[S.activeTeamI]) {
        h += renderTeamCompo(teams[S.activeTeamI], dark);
      }
    } else {
      h += '<div style="padding:32px;text-align:center;color:' + t.ink2 + ';font-size:13px"><div style="font-size:32px;margin-bottom:8px">📋</div>Aucune équipe.<br><small>Configurez vos équipes dans les réglages admin.</small></div>';
    }
    return h;
  }

  function renderTeamCompo(team, dark) {
    var t = tk(dark);
    var tc = team.color || C.pri;
    var tcode = team.code || team.id || '';
    var round = S.journeeN;
    var slots = getCompoSlots(tcode);
    var arr = [null, null, null, null];
    slots.forEach(function (s) { if (s.slot_number >= 1 && s.slot_number <= 4) arr[s.slot_number - 1] = s; });
    var filled = arr.filter(function (s) { return s && s.player_id; }).length;

    var bKey      = burnageKey(tcode, round);
    var burnMap   = S.burnage[bKey] || {};
    var validated = !!S.validations[bKey];
    var forfeit   = isForfeit(tcode, round);
    // Rien à confirmer pour une rencontre jouée ou forfait.
    var canConfirm = !validated && !forfeit;
    var roundDate  = (S.journees[round - 1] || {}).date || '';
    var check     = forfeit ? null : teamCompleteness(team, filled, round);
    var captainId = w.TTPRoster.captain(tcode, S.phase + 1, S.compositions, S.squads);

    var h = '<div style="padding:12px">';
    // Team header
    h += '<div style="background:' + t.surf + ';border:1px solid ' + t.bord + ';border-left:4px solid ' + tc + ';border-radius:10px;padding:12px;margin-bottom:10px">' +
      '<div style="display:flex;align-items:center;gap:8px">' +
        '<div style="flex:1"><div style="font-size:15px;font-weight:700;color:' + t.ink + '">' + esc(team.name || team.id || 'Équipe') + '</div><div style="font-size:11px;color:' + t.ink2 + '">' + esc(team.level || '') + (check === 'notice' ? ' · 4 joueurs obligatoires' : '') + '</div></div>' +
        (validated ? badge('✓ Journée validée', 'ok', dark, true) : '') +
        (forfeit ? badge('Forfait', 'danger', dark, true)
          : check === 'alert' ? badge(filled + '/4 · rencontre perdue', 'danger', dark)
          : badge(filled + '/4', filled === 4 ? 'ok' : 'warn', dark)) +
      '</div>';
    if (check === 'alert') {
      h += '<div style="margin-top:8px;font-size:12px;color:' + C.err + ';line-height:1.5">Équipe incomplète : en régional, il faut 4 joueurs. À moins de 4, la rencontre est perdue (0 point) et coûte 30 €. Ce n’est pas un forfait.</div>';
    }
    var ghostBtn = 'margin-top:10px;width:100%;padding:9px;border-radius:8px;background:transparent;border:1px solid ' + t.bord + ';color:' + t.ink2 + ';font-size:12px;font-weight:600;cursor:pointer';
    var roundAttrs = ' data-team="' + esc(tcode) + '" data-round="' + round + '"';
    var linkBtn = 'padding:2px 0;background:none;border:none;color:' + t.ink2 + ';font-size:11px;text-decoration:underline;cursor:pointer';
    var headerLinks = [];
    if (validated) {
      h += '<button data-action="round-unvalidate"' + roundAttrs + ' style="' + ghostBtn + '">Annuler la validation</button>';
    } else if (forfeit) {
      h += '<div style="margin-top:10px;font-size:12px;color:' + t.ink2 + ';line-height:1.5">Forfait déclaré pour cette journée. Les compositions des autres équipes en tiennent compte (règlement FFTT II.112.2).</div>';
      h += '<button data-action="round-forfeit-cancel"' + roundAttrs + ' style="' + ghostBtn + '">Annuler le forfait</button>';
    } else {
      // Les journées jouées sont importées des feuilles FFTT ; la validation
      // manuelle reste possible (exempt, feuille pas encore publiée…).
      if (filled === 4) {
        h += '<button data-action="round-validate"' + roundAttrs + ' style="margin-top:10px;width:100%;padding:9px;border-radius:8px;background:' + C.pri + ';border:none;color:white;font-size:12px;font-weight:600;cursor:pointer">✓ Valider cette composition (rencontre jouée)</button>';
      }
      // Rare (une fois par saison, au plus) : un lien discret, pas un bouton
      // au niveau de la validation.
      headerLinks.push('<button data-action="round-forfeit"' + roundAttrs + ' style="' + linkBtn + '">Déclarer un forfait</button>');
    }
    if (cfg.canViewAuditLog) {
      headerLinks.push('<button data-action="audit-open"' + roundAttrs + ' data-phase="' + (S.phase + 1) + '" style="' + linkBtn + '">Historique</button>');
    }
    if (headerLinks.length) {
      h += '<div style="margin-top:8px;display:flex;justify-content:flex-end;gap:14px">' + headerLinks.join('') + '</div>';
    }
    h += '</div>';

    // Slots
    h += '<div style="font-size:10px;color:' + t.ink2 + ';font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;padding:0 2px">4 slots joueurs</div>';
    h += '<div style="display:flex;flex-direction:column;gap:8px">';
    arr.forEach(function (slot, i) {
      var num = i + 1;
      var tcodeAttr = esc(tcode);
      if (!slot || !slot.player_id) {
        h += '<button data-action="slot-open" data-team="' + tcodeAttr + '" data-slot="' + num + '" style="width:100%;display:flex;align-items:center;gap:10px;padding:10px;background:transparent;border:1px dashed ' + t.bord + ';border-radius:10px;cursor:pointer;text-align:left;min-height:56px">' +
          '<div style="width:22px;height:22px;border-radius:6px;background:' + t.surf2 + ';color:' + t.ink2 + ';font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center">' + num + '</div>' +
          '<div style="flex:1;font-size:13px;color:' + t.ink2 + ';font-weight:500">Slot vide<div style="font-size:11px;opacity:0.7;margin-top:2px">Toucher pour ajouter</div></div>' +
          '<span style="color:' + C.pri + ';font-size:18px;font-weight:600">+</span>' +
        '</button>';
      } else {
        var p = getPlayer(slot.player_id);
        if (!p) { h += '<div style="padding:10px;background:' + t.surf + ';border:1px solid ' + t.bord + ';border-radius:10px;font-size:12px;color:' + t.ink2 + '">Joueur introuvable</div>'; return; }
        var avail = getAvail(p.id);
        var burnStatus = burnMap[p.id];
        var danger = avail === 'unavailable' || (burnStatus && burnStatus.burned);
        var foreseen = !danger && isProjectedBurn(burnStatus);
        var isCaptain = String(p.id) === String(captainId);
        var init = initials((p.first_name || '') + ' ' + (p.last_name || ''));
        var slotBg     = danger ? C.errSoft : foreseen ? C.warnSoft : t.surf;
        var slotBorder = danger ? '2px solid ' + C.err : foreseen ? '2px solid ' + C.warn : '1px solid ' + t.bord;
        h += '<div style="display:flex;align-items:center;background:' + slotBg + ';border:' + slotBorder + ';border-radius:10px;overflow:hidden">' +
          '<button data-action="player" data-value="' + esc(p.id) + '" style="flex:1;display:flex;align-items:center;gap:10px;padding:10px;background:transparent;border:none;cursor:pointer;text-align:left;min-width:0">' +
            '<div style="width:22px;height:22px;border-radius:6px;background:' + t.surf2 + ';color:' + t.ink2 + ';font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0">' + num + '</div>' +
            '<div style="width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,' + C.pri + ',' + C.priInk + ');color:white;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0">' + esc(init) + '</div>' +
            '<div style="flex:1;min-width:0">' +
              '<div style="font-size:13px;font-weight:600;color:' + t.ink + ';overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc((p.first_name || '') + ' ' + (p.last_name || '')) + '</div>' +
              '<div style="display:flex;align-items:center;gap:6px;margin-top:3px">' +
                '<span style="font-size:11px;color:' + t.ink2 + '">' + (p.ranking || 0) + '</span>' +
                '<span style="font-size:11px;color:' + t.ink2 + '">·</span>' +
                '<span style="font-size:11px;color:' + avColor(avail, dark) + '">' + avEmoji(avail) + ' ' + avStatus(avail) + '</span>' +
                availDaysHtml(p.id, t) +
              '</div>' +
              playerBadges(p, dark, burnStatus, isCaptain) +
            '</div>' +
          '</button>' +
          // Le capitaine ne se retire pas : on en nomme un autre.
          (isCaptain
            ? '<span title="Capitaine de la journée" style="width:36px;min-height:56px;align-self:stretch;border-left:1px solid ' + t.bord + ';color:' + C.pri + ';display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;flex-shrink:0">©</span>'
            : '<button data-action="slot-captain" data-team="' + tcodeAttr + '" data-player-id="' + esc(p.id) + '" title="Nommer capitaine pour cette journée" style="width:36px;min-height:56px;align-self:stretch;border:none;border-left:1px solid ' + t.bord + ';background:transparent;color:' + t.ink2 + ';opacity:0.45;font-size:14px;font-weight:700;cursor:pointer;flex-shrink:0">©</button>') +
          (canConfirm && p.phone
            ? '<a href="' + esc(smsHref('confirmation', p, round, roundDate, team.name || tcode)) + '" title="Confirmer sa place par SMS" style="width:40px;min-height:56px;align-self:stretch;border-left:1px solid ' + t.bord + ';color:' + C.pri + ';display:flex;align-items:center;justify-content:center;text-decoration:none;font-size:15px;flex-shrink:0">💬</a>'
            : '') +
          '<button data-action="slot-remove" data-team="' + tcodeAttr + '" data-slot="' + num + '" style="width:40px;height:100%;min-height:56px;border:none;border-left:1px solid ' + t.bord + ';background:transparent;color:' + t.ink2 + ';font-size:15px;cursor:pointer;flex-shrink:0" title="Retirer">✕</button>' +
        '</div>';
      }
    });
    h += '</div>';
    h += '</div>';
    return h;
  }

  // ── Onglet Bilan : toutes les équipes de la journée en un écran ──
  // Même modèle que l'image de partage (TTPShareImage.buildModel), donc les
  // mêmes verdicts ; ici à partir de ce qui est déjà chargé, et cliquable.
  function overviewModel(round) {
    var ph = S.phase + 1;
    var forfeitMap = S.forfeits['p' + ph];
    var forfeits = forfeitMap ? {} : null;
    var contexts = {};
    S.teams.forEach(function (tm) {
      var code = tm.code || tm.id || '';
      var key = burnageKey(code, round);
      if (forfeits && forfeitMap[key]) forfeits[code] = true;
      contexts[code] = {
        validated: S.validations[key] === undefined ? null : S.validations[key],
        burnage: S.burnage[key] || null
      };
    });
    var j = S.journees.find(function (x) { return x.n === round; }) || {};
    return w.TTPShareImage.buildModel({
      phase: ph, round: round, date: j.date || '', fin: j.fin || '', hasFin: !!j.fin, generatedAt: new Date(),
      teams: S.teams, compositions: S.compositions, players: S.players, availabilities: S.availabilities,
      squads: S.squads, contexts: contexts, forfeits: forfeits, burnLabels: BURN_LABELS
    });
  }

  function renderOverview(dark) {
    var t = tk(dark);
    var round = S.journeeN;
    var m = overviewModel(round);
    var forfeits = {};
    m.teams.forEach(function (tm) { if (tm.forfeit) forfeits[tm.code] = true; });
    var g = w.TTPRoster.group({
      phase: S.phase + 1, round: round, players: S.players, availabilities: S.availabilities,
      compositions: S.compositions, teams: S.teams, forfeits: forfeits,
      hasFin: !!roundFin(S.phase + 1, round)
    });

    // Les manques, du plus bloquant au moins urgent.
    var playing = m.teams.filter(function (tm) { return !tm.forfeit; });
    var empty = 0, blocking = 0, toConfirm = 0, foreseen = 0;
    var toReplace = {};
    playing.forEach(function (tm) {
      tm.slots.forEach(function (sl) {
        if (sl.empty) { empty++; return; }
        if (sl.danger) { blocking++; toReplace[tm.code] = (toReplace[tm.code] || 0) + 1; }
        else if (sl.projected) foreseen++;
        if (sl.avail === 'uncertain' || sl.avail === 'unknown') toConfirm++;
      });
    });
    // Prête : 4 joueurs placés, aucun indispo ni brûlé.
    var ready = playing.filter(function (tm) { return tm.filled === 4 && !toReplace[tm.code]; }).length;
    var unverified = m.teams.some(function (tm) { return tm.unverified && !tm.forfeit; });
    var tone = blocking || (empty && g.free.length < empty) ? C.err : (empty || toConfirm || foreseen) ? C.warn : C.ok;

    var line = function (icon, text, color) {
      return '<div style="display:flex;gap:8px;align-items:baseline;font-size:12px;color:' + (color || t.ink) + ';margin-top:4px"><span style="width:16px;text-align:center;flex-shrink:0">' + icon + '</span><span>' + text + '</span></div>';
    };
    var plural = function (n, one, many) { return n + ' ' + (n > 1 ? many : one); };

    var h = '<div style="padding:12px">';
    h += '<div style="background:' + t.surf + ';border:1px solid ' + t.bord + ';border-left:4px solid ' + tone + ';border-radius:10px;padding:12px;margin-bottom:12px">' +
      '<div style="font-size:15px;font-weight:700;color:' + t.ink + '">' + plural(ready, 'équipe prête', 'équipes prêtes') + ' sur ' + playing.length +
        (m.teams.length > playing.length ? '<span style="font-weight:500;color:' + t.ink2 + '"> · ' + plural(m.teams.length - playing.length, 'forfait', 'forfaits') + '</span>' : '') + '</div>';
    if (empty)     h += line('➕', plural(empty, 'place à pourvoir', 'places à pourvoir') + ' · ' + plural(g.free.length, 'joueur dispo non placé', 'joueurs dispo non placés'), g.free.length < empty ? C.err : t.ink);
    if (blocking)  h += line('⛔', plural(blocking, 'joueur placé indispo ou brûlé', 'joueurs placés indispo ou brûlés'), C.err);
    if (foreseen)  h += line('🔮', plural(foreseen, 'joueur brûlé si les compos précédentes se jouent', 'joueurs brûlés si les compos précédentes se jouent'), t.ink);
    if (toConfirm) h += line('❓', plural(toConfirm, 'joueur placé à confirmer', 'joueurs placés à confirmer') + ' (incertain ou sans réponse)', t.ink);
    if (!empty && !blocking && !foreseen && !toConfirm && playing.length) h += line('✅', 'Rien à signaler', C.ok);
    if (unverified) h += line('⏳', 'Brûlage en cours de vérification…', t.ink2);
    h += '</div>';

    m.teams.forEach(function (tm) {
      var i = S.teams.findIndex(function (x) { return (x.code || x.id || '') === tm.code; });
      h += '<div style="background:' + t.surf + ';border:1px solid ' + t.bord + ';border-left:4px solid ' + tm.color + ';border-radius:10px;margin-bottom:10px;overflow:hidden">';
      h += '<button data-action="team-tab" data-value="' + i + '" title="Ouvrir la composition" style="width:100%;display:flex;align-items:center;gap:8px;padding:10px 12px;background:transparent;border:none;cursor:pointer;text-align:left">' +
        '<div style="flex:1;min-width:0"><div style="font-size:14px;font-weight:700;color:' + t.ink + ';overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(tm.name) + '</div>' +
        (tm.level ? '<div style="font-size:11px;color:' + t.ink2 + '">' + esc(tm.level) + '</div>' : '') + '</div>' +
        // « Complète » ne suffit pas : 4 placés dont un indispo n'est pas prête.
        (toReplace[tm.code] && tm.status.tone === 'ok' && tm.status.label === 'Complète'
          ? badge(tm.filled + '/4 · ' + toReplace[tm.code] + ' à remplacer', 'danger', dark, true)
          : badge(tm.status.label, tm.status.tone, dark, true)) +
        '<span style="color:' + t.ink2 + ';font-size:16px">›</span>' +
      '</button>';
      if (!tm.forfeit) {
        h += '<div style="border-top:1px solid ' + t.bord + '">';
        tm.slots.forEach(function (sl) { h += overviewSlot(tm, sl, dark); });
        h += '</div>';
      }
      h += '</div>';
    });

    // Pour boucher les trous : qui est dispo, et qui n'a pas répondu.
    if (empty) h += disposSection('✅ Dispo, non placés', g.free, dark, {});
    if (g.unknown.length) {
      h += '<button data-action="dispos-open" style="width:100%;padding:10px;border-radius:10px;border:1px dashed ' + t.bord + ';background:transparent;color:' + t.ink2 + ';font-size:12px;font-weight:600;cursor:pointer">⚪ ' +
        plural(g.unknown.length, 'joueur sans réponse', 'joueurs sans réponse') + ' pour cette journée · relancer ›</button>';
    }
    h += '</div>';
    return h;
  }

  function overviewSlot(tm, sl, dark) {
    var t = tk(dark);
    var row = 'width:100%;display:flex;align-items:center;gap:8px;padding:7px 12px;border:none;border-bottom:1px solid ' + t.bord + ';cursor:pointer;text-align:left;font-size:12px';
    var num = '<span style="width:18px;height:18px;border-radius:5px;background:' + t.surf2 + ';color:' + t.ink2 + ';font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0">' + sl.num + '</span>';
    if (sl.empty) {
      return '<button data-action="slot-open" data-team="' + esc(tm.code) + '" data-slot="' + sl.num + '" style="' + row + ';background:transparent;color:' + C.pri + ';font-weight:600">' +
        num + '<span style="flex:1">À pourvoir</span><span style="font-size:15px">+</span></button>';
    }
    var bg = sl.danger ? C.errSoft : sl.projected ? C.warnSoft : 'transparent';
    var ink = sl.danger || sl.projected ? C.ink : t.ink;
    var chips = sl.chips.filter(function (c) { return c.label !== 'E' && c.label !== 'Mut.'; }) // statuts : rien à régler
      .map(function (c) { return badge(c.label, c.tone, dark && !sl.danger && !sl.projected, true); }).join('');
    if (sl.projected) chips += badge(PROJECTED_LABELS[sl.projected] || '🔮 Brûlé si compos jouées', 'warn', false, true);
    return '<button data-action="player" data-value="' + esc(sl.id) + '" style="' + row + ';background:' + bg + '">' +
      num +
      '<span style="flex:1;min-width:0;display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
        '<span style="font-weight:600;color:' + ink + '">' + esc(sl.name) + '</span>' +
        '<span style="color:' + (sl.danger || sl.projected ? C.ink2 : t.ink2) + '">' + (sl.points === null ? '' : sl.points) + '</span>' +
        chips +
      '</span>' +
    '</button>';
  }

  // ── Onglet Dispos : tout l'effectif de la journée, par disponibilité ──
  // Répond à « il manque des gens ? » avant de composer, sans ouvrir un slot.
  function renderDispos(dark) {
    var t = tk(dark);
    var round = S.journeeN;
    var forfeits = {};
    S.teams.forEach(function (tm) {
      var code = tm.code || tm.id || '';
      if (isForfeit(code, round)) forfeits[code] = true;
    });
    var g = w.TTPRoster.group({
      phase: S.phase + 1, round: round, players: S.players, availabilities: S.availabilities,
      compositions: S.compositions, teams: S.teams, forfeits: forfeits,
      hasFin: !!roundFin(S.phase + 1, round)
    });
    var jDate = (S.journees[round - 1] || {}).date || '';

    // Filtre par nom : les sections ne gardent que les correspondances,
    // le bandeau du haut reste le bilan de toute la journée.
    var q = foldText(S.disposQ.trim());
    var keep = function (entries) {
      if (!q) return entries;
      return entries.filter(function (e) {
        return foldText((e.player.first_name || '') + ' ' + (e.player.last_name || '')).indexOf(q) !== -1;
      });
    };
    var sections = [
      ['✅ Dispo, non placés', keep(g.free), {}],
      ['✅ Dispo, placés', keep(g.placed), {}],
      ['❓ Incertains', keep(g.uncertain), {}],
      // Ceux à relancer : le SMS de la fiche joueur, pour cette journée.
      ['⚪ Non renseignés', keep(g.unknown), { smsDate: jDate }],
      // En recherche, les indispos trouvés s'affichent même si la section est repliée.
      ['🚫 Indispo', keep(g.unavailable), { collapsed: !q && !S.disposUnavailOpen }]
    ];

    var short = g.available < g.places;
    var detail = g.unknown.length + ' sans réponse' +
      (g.uncertain.length ? ' · ' + g.uncertain.length + ' incertain' + (g.uncertain.length > 1 ? 's' : '') : '');
    var h = '<div style="padding:12px">';
    h += '<div style="background:' + t.surf + ';border:1px solid ' + t.bord + ';border-left:4px solid ' + (short ? C.warn : C.ok) + ';border-radius:10px;padding:12px;margin-bottom:12px">' +
      '<div style="font-size:15px;font-weight:700;color:' + t.ink + '">' + g.available + ' dispo pour ' + g.places + ' place' + (g.places > 1 ? 's' : '') + '</div>' +
      '<div style="font-size:12px;color:' + t.ink2 + ';margin-top:2px">' + detail + '</div>' +
    '</div>';

    h += '<div style="display:flex;align-items:center;gap:8px;background:' + t.surf + ';border:1px solid ' + t.bord + ';border-radius:10px;padding:8px 12px;margin-bottom:12px">' +
      '<span style="font-size:13px;opacity:0.6">🔍</span>' +
      '<input data-input="dispos-search" type="search" value="' + esc(S.disposQ) + '" placeholder="Rechercher un joueur…" aria-label="Rechercher un joueur" autocomplete="off" style="flex:1;min-width:0;border:none;background:transparent;outline:none;color:' + t.ink + ';font-size:13px">' +
      (S.disposQ ? '<button data-action="dispos-search-clear" aria-label="Effacer la recherche" style="border:none;background:none;color:' + t.ink2 + ';cursor:pointer;font-size:14px;padding:0;line-height:1">✕</button>' : '') +
    '</div>';

    var found = 0;
    sections.forEach(function (sec) {
      found += sec[1].length;
      // En recherche, une section vide n'apporte rien : on la masque.
      if (q && !sec[1].length) return;
      h += disposSection(sec[0], sec[1], dark, sec[2]);
    });
    if (q && !found) {
      h += '<div style="padding:24px;text-align:center;color:' + t.ink2 + ';font-size:13px">Aucun joueur trouvé</div>';
    }
    h += '</div>';
    return h;
  }

  function disposSection(title, entries, dark, opts) {
    var t = tk(dark);
    opts = opts || {};
    var label = title + ' · ' + entries.length;
    var titleStyle = 'font-size:10px;color:' + t.ink2 + ';font-weight:600;text-transform:uppercase;letter-spacing:0.5px';
    var h = '<div style="margin-bottom:14px">';
    if ('collapsed' in opts) {
      h += '<button data-action="dispos-unavail-toggle" style="' + titleStyle + ';display:flex;align-items:center;gap:6px;width:100%;padding:0 2px;margin-bottom:8px;background:none;border:none;cursor:pointer;text-align:left">' +
        '<span>' + (opts.collapsed ? '▸' : '▾') + '</span><span>' + esc(label) + '</span></button>';
      if (opts.collapsed) return h + '</div>';
    } else {
      h += '<div style="' + titleStyle + ';padding:0 2px;margin-bottom:8px">' + esc(label) + '</div>';
    }
    if (!entries.length) return h + '<div style="font-size:12px;color:' + t.ink2 + ';padding:0 2px">Personne</div></div>';
    h += '<div style="display:flex;flex-direction:column;gap:6px">';
    entries.forEach(function (e) { h += disposRow(e, dark, opts.smsDate); });
    return h + '</div></div>';
  }

  // Plus grand numéro d'équipe où le joueur peut jouer à la journée affichée
  // (règle 2, forfait de la journée précédente). Rien s'il n'est pas limité.
  var CEILING_REASONS = {
    rule2: 'a disputé 2 rencontres dans une équipe de ce numéro ou inférieur',
    forfeit: 'a joué la journée précédente dans une équipe forfait à cette journée'
  };

  function ceilingBadge(playerId, dark) {
    var c = (S.ceilings[ceilingKey(S.journeeN)] || {})[playerId];
    if (!c) return '';
    var real = c.max_rank !== null && c.max_rank !== undefined;
    var ceil = real ? c : c.projected;
    if (!ceil) return '';
    var title = (real ? 'Ne peut plus jouer au-delà de l’équipe ' : 'Si les compos précédentes se jouent comme prévu, ne pourra plus jouer au-delà de l’équipe ') +
      ceil.max_rank + ' : ' + (CEILING_REASONS[ceil.reason] || 'brûlage') + '.';
    if (real && c.projected) {
      title += ' Si les compos précédentes se jouent comme prévu : équipe ' + c.projected.max_rank + ' maximum.';
    }
    var label = (real ? '🔥' : '🔮') + ' Éq. ' + ceil.max_rank + ' max' + (real && c.projected ? ' (🔮 ' + c.projected.max_rank + ')' : '');
    return '<span title="' + esc(title) + '" style="flex-shrink:0">' + badge(label, real ? 'danger' : 'warn', dark, true) + '</span>';
  }

  function disposRow(e, dark, smsDate) {
    var t = tk(dark);
    var p = e.player;
    var team = e.team ? S.teams.find(function (tm) { return (tm.code || tm.id) === e.team; }) : null;
    var phone = p.phone || '';
    var noLic = w.TTPRoster.noLicence(p);
    var h = '<div style="display:flex;align-items:center;gap:8px;background:' + t.surf + ';border:1px solid ' + t.bord + ';border-radius:10px;padding:8px 10px">' +
      '<button data-action="player" data-value="' + esc(p.id) + '" style="flex:1;display:flex;align-items:center;gap:8px;background:transparent;border:none;padding:0;cursor:pointer;text-align:left;min-width:0' + (noLic ? ';flex-wrap:wrap' : '') + '">' +
        '<span style="font-size:13px;font-weight:600;color:' + t.ink + ';overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc((p.first_name || '') + ' ' + (p.last_name || '')) + '</span>' +
        '<span style="font-size:11px;color:' + t.ink2 + ';flex-shrink:0">' + (p.ranking || 0) + '</span>' +
        availDaysHtml(p.id, t) +
        (noLic ? badge(NO_LICENCE_LABEL, 'danger', dark, true) : '') +
      '</button>';
    h += ceilingBadge(p.id, dark);
    if (e.team) {
      h += '<span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:999px;background:' + ((team && team.color) || C.pri) + ';color:white;flex-shrink:0">' + esc(e.team) + '</span>';
    }
    if (smsDate !== undefined && phone) {
      h += '<a href="' + esc(availabilitySmsHref(p, S.journeeN, smsDate)) + '" title="Demander sa dispo par SMS" style="width:30px;height:30px;border-radius:8px;background:' + t.priSoft + ';color:' + C.priInk + ';display:flex;align-items:center;justify-content:center;text-decoration:none;font-size:13px;flex-shrink:0">💬</a>';
    }
    return h + '</div>';
  }

  // ═══════════════════════════════════════════
  // PLAYER PICKER
  // ═══════════════════════════════════════════
  function renderPicker() {
    var dark = S.dark; var t = tk(dark);
    var teamCode = S.picker.teamCode;
    var slotNum  = S.picker.slotNum;
    var q = S.pickerQ.toLowerCase();

    var team = S.teams.find(function (tm) { return (tm.code || tm.id) === teamCode; });
    var tc       = team ? (team.color || C.pri) : C.pri;
    var teamName = team ? (team.name || teamCode) : teamCode;

    // Joueurs déjà placés dans une AUTRE équipe ce round
    var elsewhere = {};
    S.compositions.forEach(function (c) {
      if (c.player_id && c.team_code !== teamCode) elsewhere[c.player_id] = c.team_code;
    });
    // Joueurs déjà dans CETTE équipe (autre slot)
    var inTeam = {};
    S.compositions.forEach(function (c) {
      if (c.player_id && c.team_code === teamCode && c.slot_number !== slotNum) inTeam[c.player_id] = true;
    });

    // Filtrage + tri : squad en tête, puis joueurs habituels, puis classement DESC ;
    // sans licence compétition valide, tout en bas
    var squadIds = getSquadIds(teamCode, S.phase + 1);
    var filtered = S.players.filter(function (p) {
      if (p.is_active === false) return false; // supprimé de l'effectif : non sélectionnable
      if (!q) return true;
      return ((p.first_name || '') + ' ' + (p.last_name || '')).toLowerCase().includes(q)
          || String(p.ranking || '').includes(q);
    }).sort(function (a, b) {
      var lic = w.TTPRoster.licensedFirst(a, b);
      if (lic) return lic;
      var aInSquad = squadIds.indexOf(a.id) !== -1 ? 0 : 1;
      var bInSquad = squadIds.indexOf(b.id) !== -1 ? 0 : 1;
      if (aInSquad !== bInSquad) return aInSquad - bInSquad;
      var au = (a.usual_team === teamCode) ? 0 : 1;
      var bu = (b.usual_team === teamCode) ? 0 : 1;
      return au !== bu ? au - bu : (b.ranking || 0) - (a.ranking || 0);
    });

    var h = '<div style="position:absolute;inset:0;z-index:50;display:flex;flex-direction:column">';

    // Backdrop semi-transparent (tap = fermer)
    h += '<div data-action="picker-close" style="background:rgba(0,0,0,0.45);flex:0 0 64px;cursor:pointer"></div>';

    // Panel
    h += '<div style="flex:1;background:' + t.surf + ';display:flex;flex-direction:column;overflow:hidden">';

    // En-tête
    h += '<div style="padding:14px 16px 10px;border-bottom:1px solid ' + t.bord + ';display:flex;align-items:center;gap:10px;flex-shrink:0">';
    h += '<div style="width:8px;height:8px;border-radius:50%;background:' + tc + ';flex-shrink:0"></div>';
    h += '<div style="flex:1"><div style="font-size:15px;font-weight:700;color:' + t.ink + '">Choisir un joueur</div>';
    h += '<div style="font-size:11px;color:' + t.ink2 + ';margin-top:1px">' + esc(teamName) + ' &mdash; Slot ' + slotNum + '</div></div>';
    h += '<button data-action="picker-close" style="width:28px;height:28px;border-radius:8px;border:none;background:' + t.surf2 + ';color:' + t.ink2 + ';font-size:14px;cursor:pointer">✕</button>';
    h += '</div>';

    // Recherche
    h += '<div style="padding:10px 12px;border-bottom:1px solid ' + t.bord + ';flex-shrink:0">';
    h += '<div style="display:flex;align-items:center;gap:8px;background:' + t.surf2 + ';border-radius:8px;padding:8px 12px">';
    h += '<span style="font-size:13px">🔍</span>';
    h += '<input data-input="picker-search" value="' + esc(S.pickerQ) + '" placeholder="Rechercher…" autocomplete="off" style="flex:1;border:none;background:transparent;outline:none;color:' + t.ink + ';font-size:13px">';
    if (S.pickerQ) {
      h += '<button data-action="picker-clear" style="border:none;background:none;color:' + t.ink2 + ';cursor:pointer;font-size:14px;padding:0;line-height:1">✕</button>';
    }
    h += '</div></div>';

    // Liste joueurs
    h += '<div class="ttp-screen-content">';
    if (filtered.length === 0) {
      h += '<div style="padding:32px;text-align:center;color:' + t.ink2 + ';font-size:13px">Aucun joueur trouvé</div>';
    } else {
      var lastGroup = null;
      filtered.forEach(function (p) {
        var inSq = squadIds.indexOf(p.id) !== -1;
        var grp  = w.TTPRoster.noLicence(p) ? NO_LICENCE_LABEL : inSq ? 'Effectif de phase' : (p.usual_team === teamCode ? 'Joueurs habituels' : 'Autres joueurs');
        if (grp !== lastGroup) {
          lastGroup = grp;
          h += '<div style="padding:8px 12px 4px;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;color:' + t.ink2 + '">' + grp + '</div>';
        }

        var avail  = getAvail(p.id);
        var init   = initials((p.first_name || '') + ' ' + (p.last_name || ''));
        var busy   = !!elsewhere[p.id];   // placé ailleurs — déconseillé mais autorisé
        var taken  = !!inTeam[p.id];      // déjà dans ce slot ou autre slot de l'équipe
        var burnStatus = (S.burnage[burnageKey(teamCode, S.journeeN)] || {})[p.id];
        var grad   = avail === 'unavailable' ? 'linear-gradient(135deg,#ef4444,#b91c1c)' : 'linear-gradient(135deg,' + C.pri + ',' + C.priInk + ')';

        h += '<button data-action="slot-assign" data-player-id="' + p.id + '"'
           + (taken ? ' disabled' : '')
           + ' style="width:100%;display:flex;align-items:center;gap:10px;padding:10px 12px;background:transparent;border:none;border-bottom:1px solid ' + t.bord + ';cursor:' + (taken ? 'not-allowed' : 'pointer') + ';text-align:left;opacity:' + (taken ? '0.35' : '1') + '">';

        // Avatar
        h += '<div style="position:relative;flex-shrink:0">'
           + '<div style="width:36px;height:36px;border-radius:50%;background:' + grad + ';color:white;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700">' + esc(init) + '</div>'
           + '<div style="position:absolute;bottom:-1px;right:-1px;width:10px;height:10px;border-radius:50%;background:' + avColor(avail, dark) + ';border:2px solid ' + t.surf + '"></div>'
           + '</div>';

        // Infos
        h += '<div style="flex:1;min-width:0">';
        h += '<div style="font-size:13px;font-weight:600;color:' + t.ink + ';overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc((p.first_name || '') + ' ' + (p.last_name || '')) + '</div>';
        h += '<div style="display:flex;align-items:center;gap:6px;margin-top:2px;flex-wrap:wrap">';
        h += '<span style="font-size:11px;color:' + t.ink2 + '">' + (p.ranking || 0) + '</span>';
        h += availDaysHtml(p.id, t);
        if (squadIds.indexOf(p.id) !== -1) h += badge('📋 ' + teamName, 'primary', dark, true);
        if (busy) h += badge('Déjà en ' + elsewhere[p.id], 'warn', dark, true);
        h += '</div>' + playerBadges(p, dark, burnStatus) + '</div>';

        h += (taken ? '' : '<span style="color:' + t.ink2 + ';font-size:18px;opacity:0.4">›</span>');
        h += '</button>';
      });
    }
    h += '</div></div></div>';
    return h;
  }

  // ═══════════════════════════════════════════
  // JOUEURS
  // ═══════════════════════════════════════════
  function renderJoueurs() {
    var dark = S.dark; var t = tk(dark);
    var players = filteredPlayers();
    var bulkMode = S.bulkMode;
    var addBtn = '<button style="width:32px;height:32px;border-radius:8px;border:none;background:' + C.pri + ';color:white;font-size:18px;cursor:pointer">+</button>';
    var selectBtn = '<button data-action="bulk-mode-toggle" style="height:32px;padding:0 10px;border-radius:8px;border:none;background:' + t.surf2 + ';color:' + t.ink + ';font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap">' + (bulkMode ? 'Annuler' : 'Sélectionner') + '</button>';
    var h = topBar('Joueurs', S.players.length + ' licenciés', dark, false, '<div style="display:flex;gap:6px">' + selectBtn + (bulkMode ? '' : addBtn) + '</div>');

    // Search + filters
    h += '<div style="padding:12px;background:' + t.surf + ';border-bottom:1px solid ' + t.bord + '">';
    h += '<div style="display:flex;align-items:center;gap:8px;background:' + t.surf2 + ';padding:9px 12px;border-radius:10px">' +
      '<span style="font-size:14px;opacity:0.6">🔍</span>' +
      '<input data-input="search" value="' + esc(S.searchQ) + '" placeholder="Rechercher…" style="flex:1;border:none;background:transparent;outline:none;color:' + t.ink + ';font-size:13px">' +
    '</div>';
    var filters = [['all','Tous'],['ko','🚫 Indispo'],['capt','© Capitaines'],['E','E Étrangers'],['jeune','Jeunes']];
    h += '<div style="display:flex;gap:6px;margin-top:10px;overflow-x:auto;-webkit-overflow-scrolling:touch">';
    filters.forEach(function (f) {
      var active = S.playerFilter === f[0];
      h += '<button data-action="filter" data-value="' + f[0] + '" style="padding:5px 10px;border-radius:999px;font-size:11px;font-weight:600;border:1px solid ' + (active ? C.pri : t.bord) + ';background:' + (active ? C.pri : t.surf) + ';color:' + (active ? 'white' : t.ink2) + ';cursor:pointer;white-space:nowrap;flex-shrink:0">' + f[1] + '</button>';
    });
    h += '</div></div>';

    h += '<div style="padding:12px">';
    var teams = S.teams;
    var shown = false;
    var knownCodes = teams.map(function (tm) { return tm.code || tm.id || ''; });
    // Sans licence compétition valide : à part, tout en bas, quelle que soit l'équipe.
    var licensed   = players.filter(function (p) { return !w.TTPRoster.noLicence(p); });
    var unlicensed = players.filter(w.TTPRoster.noLicence);
    if (teams.length) {
      teams.forEach(function (team) {
        var tp = licensed.filter(function (p) { return p.usual_team === (team.code || team.id || ''); });
        if (!tp.length) return;
        shown = true;
        h += '<div style="margin-bottom:16px">';
        h += '<div style="display:flex;align-items:center;gap:6px;padding:0 2px 6px;font-size:10px;color:' + t.ink2 + ';font-weight:600;text-transform:uppercase;letter-spacing:0.5px">' +
          '<div style="width:6px;height:6px;border-radius:50%;background:' + (team.color || C.pri) + '"></div>' +
          esc(team.name || team.id || '') + (team.level ? ' · ' + esc(team.level) : '') +
        '</div>';
        h += '<div style="display:flex;flex-direction:column;gap:6px">';
        tp.forEach(function (p) { h += renderPlayerCard(p, dark, bulkMode); });
        h += '</div></div>';
      });
      // Joueurs dont l'équipe habituelle ne correspond à aucune équipe configurée
      var unmatched = licensed.filter(function (p) { return knownCodes.indexOf(p.usual_team) === -1; });
      if (unmatched.length) {
        shown = true;
        h += '<div style="margin-bottom:16px">';
        h += '<div style="display:flex;align-items:center;gap:6px;padding:0 2px 6px;font-size:10px;color:' + t.ink2 + ';font-weight:600;text-transform:uppercase;letter-spacing:0.5px">' +
          '<div style="width:6px;height:6px;border-radius:50%;background:' + t.ink2 + '"></div>Sans équipe assignée</div>';
        h += '<div style="display:flex;flex-direction:column;gap:6px">';
        unmatched.forEach(function (p) { h += renderPlayerCard(p, dark, bulkMode); });
        h += '</div></div>';
      }
    }
    // Pas d'équipes configurées : liste à plat
    if (!teams.length) {
      h += '<div style="display:flex;flex-direction:column;gap:6px">';
      licensed.forEach(function (p) { h += renderPlayerCard(p, dark, bulkMode); });
      h += '</div>';
      shown = licensed.length > 0;
    }
    if (unlicensed.length) {
      shown = true;
      h += '<div style="margin:16px 0">';
      h += '<div style="display:flex;align-items:center;gap:6px;padding:0 2px 6px;font-size:10px;color:' + t.ink2 + ';font-weight:600;text-transform:uppercase;letter-spacing:0.5px">' +
        '<div style="width:6px;height:6px;border-radius:50%;background:' + C.err + '"></div>' + NO_LICENCE_LABEL + ' · ' + unlicensed.length + '</div>';
      h += '<div style="display:flex;flex-direction:column;gap:6px">';
      unlicensed.forEach(function (p) { h += renderPlayerCard(p, dark, bulkMode); });
      h += '</div></div>';
    }
    if (!shown) {
      h += '<div style="padding:40px;text-align:center;color:' + t.ink2 + ';font-size:13px"><div style="font-size:36px;margin-bottom:8px">🔍</div>Aucun joueur trouvé</div>';
    }
    h += '</div>';

    if (bulkMode) {
      var selCount   = Object.keys(S.bulkSelected).length;
      var visibleIds = players.map(function (p) { return String(p.id); });
      var allSel     = visibleIds.length > 0 && visibleIds.every(function (id) { return S.bulkSelected[id]; });
      h += '<div style="position:sticky;bottom:0;left:0;right:0;background:' + t.surf + ';border-top:1px solid ' + t.bord + ';padding:10px 12px;display:flex;align-items:center;gap:8px;box-shadow:0 -4px 12px rgba(0,0,0,0.08)">' +
        '<button data-action="bulk-select-all" style="padding:8px 10px;border-radius:8px;border:1px solid ' + t.bord + ';background:transparent;color:' + t.ink + ';font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap">' + (allSel ? 'Tout désélectionner' : 'Tout sélectionner') + '</button>' +
        '<div style="flex:1;font-size:12px;color:' + t.ink2 + '">' + selCount + ' sélectionné' + (selCount > 1 ? 's' : '') + '</div>' +
        (S.bulkSending
          ? '<button disabled style="padding:9px 14px;border-radius:8px;border:none;background:' + t.surf2 + ';color:' + t.ink2 + ';font-size:13px;font-weight:700;cursor:not-allowed;white-space:nowrap">Envoi…</button>'
          : '<button data-action="bulk-generate"' + (selCount ? '' : ' disabled') + ' style="padding:9px 14px;border-radius:8px;border:none;background:' + (selCount ? C.pri : t.surf2) + ';color:' + (selCount ? 'white' : t.ink2) + ';font-size:13px;font-weight:700;cursor:' + (selCount ? 'pointer' : 'not-allowed') + ';white-space:nowrap">✉️ Envoyer…</button>') +
      '</div>';
    }

    return h;
  }

  function renderPlayerCard(p, dark, bulkMode) {
    var t = tk(dark);
    var avail = getAvail(p.id);
    var init = initials((p.first_name || '') + ' ' + (p.last_name || ''));
    var phone = p.phone || '';
    var jDate = (S.journees[S.journeeN - 1] || {}).date || '';
    var inactive = p.is_active === false;
    var selected = !!S.bulkSelected[String(p.id)];
    // En mode sélection, toute la carte (pastille comprise) bascule la sélection
    var h = '<div' + (bulkMode ? ' data-action="bulk-toggle" data-value="' + esc(p.id) + '"' : '') + ' style="background:' + t.surf + ';border:1px solid ' + (bulkMode && selected ? C.pri : t.bord) + ';border-radius:10px;padding:10px;display:flex;align-items:center;gap:10px;opacity:' + (inactive ? '0.6' : '1') + (bulkMode ? ';cursor:pointer' : '') + '">';
    h += '<button data-action="' + (bulkMode ? 'bulk-toggle' : 'player') + '" data-value="' + esc(p.id) + '" style="flex:1;display:flex;align-items:center;gap:10px;background:transparent;border:none;padding:0;cursor:pointer;text-align:left;min-width:0">' +
      avatar(init, avail, dark, 38) +
      '<div style="flex:1;min-width:0">' +
        '<div style="display:flex;align-items:center;gap:5px">' +
          '<span style="font-size:13px;font-weight:600;color:' + t.ink + ';overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc((p.first_name || '') + ' ' + (p.last_name || '')) + '</span>' +
          '<span style="font-size:11px;color:' + t.ink2 + ';font-weight:500;flex-shrink:0">' + (p.ranking || 0) + '</span>' +
          availDaysHtml(p.id, t) +
        '</div>' +
        playerBadges(p, dark, null, isPhaseCaptain(p.id)) +
      '</div>' +
    '</button>';
    if (bulkMode) {
      h += '<div style="width:26px;height:26px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;border:2px solid ' + (selected ? C.pri : t.bord) + ';background:' + (selected ? C.pri : 'transparent') + ';color:white;font-size:13px;font-weight:700">' + (selected ? '✓' : '') + '</div>';
    } else {
      h += '<div style="display:flex;gap:6px;flex-shrink:0">';
      if (phone && !inactive) {
        h += '<a href="tel:' + esc(phone.replace(/\s/g, '')) + '" onclick="event.stopPropagation()" style="width:34px;height:34px;border-radius:8px;background:' + C.okSoft + ';color:#15803d;display:flex;align-items:center;justify-content:center;text-decoration:none;font-size:14px">📞</a>';
        h += '<a href="' + esc(availabilitySmsHref(p, S.journeeN, jDate)) + '" onclick="event.stopPropagation()" style="width:34px;height:34px;border-radius:8px;background:' + t.priSoft + ';color:' + C.priInk + ';display:flex;align-items:center;justify-content:center;text-decoration:none;font-size:14px">💬</a>';
      }
      h += deleteRestoreBtn(p, dark, 34);
      h += '</div>';
    }
    h += '</div>';
    return h;
  }

  // ═══════════════════════════════════════════
  // PLAYER DETAIL
  // ═══════════════════════════════════════════
  function renderPlayerDetail() {
    var dark = S.dark; var t = tk(dark);
    var p = getPlayer(S.playerId);
    if (!p) return '<div style="padding:32px;text-align:center;color:' + t.ink2 + '">Joueur introuvable.</div>';

    if (S.playerEdit) return renderPlayerEdit(p, dark, t);

    var avail = getAvail(p.id);
    var init = initials((p.first_name || '') + ' ' + (p.last_name || ''));
    var phone = p.phone || '';
    var jDate = (S.journees[S.journeeN - 1] || {}).date || '';
    var team = S.teams.find(function (tm) { return (tm.code || tm.id) === p.usual_team; });
    var editBtn = '<button data-action="player-edit-open" style="width:32px;height:32px;border-radius:8px;border:none;background:' + t.surf2 + ';color:' + t.ink + ';font-size:14px;cursor:pointer">✏️</button>';
    var actions = '<div style="display:flex;gap:6px">' + deleteRestoreBtn(p, dark, 32) + editBtn + '</div>';

    var h = topBar('Fiche joueur', '', dark, true, actions);
    h += '<div style="padding:16px">';

    if (p.is_active === false) {
      h += '<div style="display:flex;align-items:center;gap:10px;background:' + t.surf2 + ';border:1px solid ' + t.bord + ';color:' + t.ink2 + ';padding:10px 12px;border-radius:10px;margin-bottom:14px;font-size:12px">' +
        '<span style="font-size:16px">🗑️</span>' +
        '<span style="flex:1"><strong style="font-weight:700;color:' + t.ink + '">Retiré de l’effectif</strong> — non sélectionnable dans les équipes.</span>' +
        '<button data-action="player-restore" data-value="' + esc(p.id) + '" style="padding:6px 10px;border-radius:8px;border:none;background:' + C.pri + ';color:white;font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap">Réintégrer</button>' +
      '</div>';
    }

    // Hero
    var heroKo = avail === 'unavailable';
    var heroBg = heroKo ? (dark ? '#7f1d1d33' : C.errSoft) : 'transparent';
    var heroBord = heroKo ? '1px solid ' + (dark ? '#7f1d1d' : '#fecaca') : 'none';
    h += '<div style="display:flex;align-items:center;gap:14px;margin-bottom:12px;padding:' + (heroKo ? '12px' : '0') + ';background:' + heroBg + ';border:' + heroBord + ';border-radius:14px">';
    h += '<div style="position:relative;width:64px;height:64px;flex-shrink:0">' +
      '<div style="width:64px;height:64px;border-radius:50%;background:' + (heroKo ? 'linear-gradient(135deg,#ef4444,#b91c1c)' : 'linear-gradient(135deg,' + C.pri + ',' + C.priInk + ')') + ';color:white;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:700">' + esc(init) + '</div>' +
      // Photo MonClubTT par-dessus les initiales, qui restent en repli si l'image ne charge pas
      (p.photo_url ? '<img src="' + esc(p.photo_url) + '" alt="" onerror="this.remove()" style="position:absolute;inset:0;width:64px;height:64px;border-radius:50%;object-fit:cover;background:' + t.surf2 + (heroKo ? ';box-shadow:0 0 0 2px #ef4444' : '') + '">' : '') +
      (heroKo ? '<span style="position:absolute;bottom:-2px;right:-2px;width:22px;height:22px;border-radius:50%;background:white;display:flex;align-items:center;justify-content:center;font-size:12px;box-shadow:0 1px 3px rgba(0,0,0,0.15)">🚫</span>' : '') +
    '</div>';
    h += '<div style="flex:1;min-width:0">' +
      '<div style="font-size:18px;font-weight:700;color:' + (heroKo ? (dark ? '#fca5a5' : '#b91c1c') : t.ink) + ';letter-spacing:-0.3px">' + esc((p.first_name || '') + ' ' + (p.last_name || '')) + '</div>' +
      '<div style="font-size:12px;color:' + t.ink2 + ';margin-top:2px">' + (p.ranking || 0) + ' pts · ' + esc(team ? team.name : p.usual_team || '—') + '</div>' +
      playerBadges(p, dark, null, isPhaseCaptain(p.id)) +
    '</div></div>';

    // Status banners
    if (avail === 'unavailable') {
      h += '<div style="display:flex;align-items:flex-start;gap:10px;background:' + (dark ? '#7f1d1d40' : '#fee2e2') + ';border:1px solid ' + (dark ? '#991b1b' : '#fca5a5') + ';color:' + (dark ? '#fca5a5' : '#991b1b') + ';padding:10px 12px;border-radius:10px;margin-bottom:14px">' +
        '<span style="font-size:16px;line-height:1.2">🚫</span>' +
        '<div style="flex:1;font-size:12px;line-height:1.45"><strong style="font-weight:700">Indisponible</strong> pour la J' + S.journeeN + ' · ' + esc(dayLabel(jDate, finOfRound(S.journeeN, jDate))) +
          (p.notes ? '<div style="font-weight:500;opacity:0.85;margin-top:2px">' + esc(p.notes) + '</div>' : '') +
        '</div></div>';
    } else if (avail === 'uncertain') {
      h += '<div style="display:flex;align-items:center;gap:10px;background:' + (dark ? '#713f1240' : '#fef3c7') + ';border:1px solid ' + (dark ? '#854d0e' : '#fde68a') + ';color:' + (dark ? '#fde68a' : '#92400e') + ';padding:10px 12px;border-radius:10px;margin-bottom:14px;font-size:12px">' +
        '<span style="font-size:16px">❓</span>' +
        '<span style="flex:1"><strong style="font-weight:700">Réponse en attente</strong> — relance par SMS pré-rédigé.</span>' +
      '</div>';
    }

    // Quick actions
    h += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px">';
    h += '<a href="tel:' + esc(phone.replace(/\s/g, '')) + '" style="display:flex;align-items:center;justify-content:center;gap:6px;background:' + C.ok + ';color:white;padding:12px;border-radius:10px;text-decoration:none;font-size:13px;font-weight:600">📞 Appeler</a>';
    h += '<a href="' + esc(availabilitySmsHref(p, S.journeeN, jDate)) + '" style="display:flex;align-items:center;justify-content:center;gap:6px;background:' + C.pri + ';color:white;padding:12px;border-radius:10px;text-decoration:none;font-size:13px;font-weight:600">💬 SMS</a>';
    h += '</div>';

    // Availability grids — both phases, interactive
    h += renderAvailGrid(p, 1, dark, t);
    h += renderAvailGrid(p, 2, dark, t);

    // Coordonnées
    h += sectionWrap('Coordonnées',
      infoRow('Téléphone',  phone ? '<a href="tel:' + esc(phone.replace(/\s/g,'')) + '" style="color:' + C.pri + ';text-decoration:none;font-weight:600">' + esc(phone) + '</a>' : '<span style="color:' + t.ink2 + '">—</span>', dark, false) +
      infoRow('E-mail',     p.email ? '<a href="mailto:' + esc(p.email) + '" style="color:' + C.pri + ';text-decoration:none;font-weight:600">' + esc(p.email) + '</a>' : '<span style="color:' + t.ink2 + '">—</span>', dark, false) +
      infoRow('Licence',    esc(p.license_number || '—'), dark, false) +
      infoRow('Classement', (p.ranking || 0) + ' pts', dark, false),
      dark);

    h += renderComments(p, dark, t);

    h += '</div>';
    return h;
  }

  // Deux commentaires par joueur : l'interne, écrit ici par la commission, et
  // le message que le joueur laisse depuis son lien de dispos (lecture seule).
  function renderComments(p, dark, t) {
    var tabs = [
      { id: 'commission', label: 'Commission', text: p.notes, empty: 'Aucun commentaire. Le bouton ✏️ en haut de la fiche permet d’en ajouter un.',
        hint: 'Interne à la commission équipes : le joueur ne le voit pas.' },
      { id: 'joueur', label: 'Joueur', text: p.player_message, empty: 'Le joueur n’a pas laissé de message.',
        hint: p.player_message && p.player_message_at ? 'Écrit par le joueur le ' + longDate(p.player_message_at) + '.' : 'Le joueur l’écrit depuis son lien de dispos.' }
    ];
    var cur = tabs.find(function (tb) { return tb.id === S.commentTab; }) || tabs[0];
    var bar = tabs.map(function (tb) {
      var on = tb === cur;
      return '<button role="tab" id="ttp-ctab-' + tb.id + '" aria-selected="' + on + '" aria-controls="ttp-cpanel" tabindex="' + (on ? '0' : '-1') + '" data-action="comment-tab" data-value="' + tb.id + '"' +
        ' style="flex:1;padding:10px 6px;border:none;border-bottom:2px solid ' + (on ? C.pri : 'transparent') + ';background:transparent;color:' + (on ? C.pri : t.ink2) + ';font-size:13px;font-weight:600;cursor:pointer">' +
        tb.label + (tb.text ? ' <span role="img" aria-label="(renseigné)" style="display:inline-block;width:7px;height:7px;border-radius:50%;background:' + C.pri + ';vertical-align:middle;margin-left:3px"></span>' : '') +
      '</button>';
    }).join('');
    return sectionWrap('Commentaires',
      '<div role="tablist" aria-label="Commentaires" style="display:flex;margin-top:-4px;border-bottom:1px solid ' + t.bord + '">' + bar + '</div>' +
      '<div role="tabpanel" id="ttp-cpanel" aria-labelledby="ttp-ctab-' + cur.id + '" style="padding:10px 12px">' +
        '<div style="font-size:13px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;color:' + (cur.text ? t.ink : t.ink2) + '">' + esc(cur.text || cur.empty) + '</div>' +
        '<div style="font-size:11px;color:' + t.ink2 + ';margin-top:8px">' + esc(cur.hint) + '</div>' +
      '</div>',
      dark);
  }

  // « 2026-12-30 18:04:00 » → « 30 décembre 2026 ».
  function longDate(sql) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(sql || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  }

  function selectCommentTab(id) {
    setState({ commentTab: id });
    var tab = root.querySelector('#ttp-ctab-' + id);
    if (tab) tab.focus({ preventScroll: true });
  }

  function renderAvailGrid(p, phase, dark, t) {
    var CYCLE = ['unknown', 'available', 'unavailable', 'uncertain'];
    function cell(av, round, jour, label, title) {
      var bg  = av === 'available' ? C.okSoft : av === 'unavailable' ? C.errSoft : av === 'uncertain' ? C.warnSoft : t.surf2;
      var fg  = av === 'available' ? '#15803d' : av === 'unavailable' ? '#b91c1c' : av === 'uncertain' ? '#a16207' : t.ink2;
      var brd = av === 'unknown' ? '1px dashed ' + t.bord : '1px solid transparent';
      return '<button data-action="avail-toggle" data-player-id="' + p.id + '" data-phase="' + phase + '" data-round="' + round + '" data-jour="' + jour + '"' +
        (title ? ' title="' + esc(title) + '" aria-label="' + esc(title) + '"' : '') +
        ' style="padding:7px 2px;border-radius:8px;background:' + bg + ';color:' + fg + ';text-align:center;font-size:11px;font-weight:600;border:' + brd + ';cursor:pointer;width:100%;min-width:0">' +
        '<div>' + esc(label) + '</div><div style="font-size:13px;margin-top:2px">' + avEmoji(av) + '</div>' +
      '</button>';
    }
    // Dates lues dans la config : la fiche peut montrer une autre phase que S.journees.
    var cells = [1, 2, 3, 4, 5, 6, 7].map(function (n) {
      var fin = roundFin(phase, n);
      if (!fin) return cell(getAvailForRound(p.id, phase, n), n, 1, 'J' + n, '');
      // Journée sur deux jours : une case par jour, empilées dans la colonne.
      var row = availRow(p.id, phase, n) || {};
      var d = ((cfg.journeeDates || [])[phase - 1] || [])[n - 1];
      return '<div style="display:flex;flex-direction:column;gap:2px">' +
        cell(row.status || 'unknown', n, 1, 'J' + n + ' ' + weekdayShort(d).slice(0, 3), 'J' + n + ', ' + weekdayShort(d)) +
        cell(row.status_fin || 'unknown', n, 2, weekdayShort(fin).slice(0, 3), 'J' + n + ', ' + weekdayShort(fin)) +
      '</div>';
    }).join('');
    var hint = '<div style="font-size:10px;color:' + t.ink2 + ';padding:4px 8px 8px;text-align:right">Tap pour changer</div>';
    return sectionWrap('Disponibilités · Phase ' + phase,
      '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;padding:8px">' + cells + '</div>' + hint,
      dark);
  }

  function renderPlayerEdit(p, dark, t) {
    var cancelBtn = '<button data-action="player-edit-cancel" style="padding:0 12px;height:32px;border-radius:8px;border:none;background:' + t.surf2 + ';color:' + t.ink2 + ';font-size:13px;font-weight:600;cursor:pointer">Annuler</button>';
    var saveBtn   = S.editSaving
      ? '<button disabled style="padding:0 14px;height:32px;border-radius:8px;border:none;background:' + t.surf2 + ';color:' + t.ink2 + ';font-size:13px;font-weight:600;cursor:not-allowed">…</button>'
      : '<button data-action="player-edit-save" style="padding:0 14px;height:32px;border-radius:8px;border:none;background:' + C.pri + ';color:white;font-size:13px;font-weight:600;cursor:pointer">Enregistrer</button>';
    var actions = '<div style="display:flex;gap:6px">' + cancelBtn + saveBtn + '</div>';

    var h = topBar('Modifier', (p.first_name || '') + ' ' + (p.last_name || ''), dark, false, actions);
    h += '<div style="padding:16px;display:flex;flex-direction:column;gap:14px">';

    var fieldStyle = 'width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid ' + t.bord + ';border-radius:10px;background:' + t.surf + ';color:' + t.ink + ';font-size:14px;outline:none;font-family:inherit';

    // Phone field
    h += '<div>';
    h += '<label style="display:block;font-size:11px;font-weight:600;color:' + t.ink2 + ';text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px">Téléphone</label>';
    h += '<input data-input="edit-phone" type="tel" value="' + esc(S.editPhone) + '" placeholder="06 XX XX XX XX" style="' + fieldStyle + '">';
    h += '</div>';

    // Email field
    h += '<div>';
    h += '<label style="display:block;font-size:11px;font-weight:600;color:' + t.ink2 + ';text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px">E-mail</label>';
    h += '<input data-input="edit-email" type="text" inputmode="email" autocapitalize="off" value="' + esc(S.editEmail) + '" placeholder="joueur@exemple.fr" style="' + fieldStyle + '">';
    h += '</div>';

    // Commentaire interne
    h += '<div>';
    h += '<label style="display:block;font-size:11px;font-weight:600;color:' + t.ink2 + ';text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px">Commentaire interne à la commission</label>';
    h += '<textarea data-input="edit-notes" rows="5" placeholder="Disponibilités habituelles, contraintes, remarques…" style="' + fieldStyle + ';resize:vertical;line-height:1.5">' + esc(S.editNotes) + '</textarea>';
    h += '</div>';

    // Read-only info
    h += sectionWrap('Informations FFTT (non modifiables)',
      infoRow('Licence',    esc(p.license_number || '—'), dark, false) +
      infoRow('Classement', (p.ranking || 0) + ' pts',    dark, false),
      dark);

    h += '</div>';
    return h;
  }

  // ═══════════════════════════════════════════
  // EFFECTIFS DE PHASE
  // ═══════════════════════════════════════════
  function renderSquads() {
    var dark = S.dark; var t = tk(dark);
    var phase = S.phase + 1; // 1-indexed
    var teams = S.teams;

    // Bouton ventilation
    var ventBtn = S.squadLoading
      ? '<button disabled style="padding:0 14px;height:32px;border-radius:8px;border:none;background:' + t.surf2 + ';color:' + t.ink2 + ';font-size:13px;font-weight:600;cursor:not-allowed">…</button>'
      : '<button data-action="squad-ventilate" style="padding:0 12px;height:32px;border-radius:8px;border:none;background:' + C.ok + ';color:white;font-size:13px;font-weight:600;cursor:pointer">⚡ Ventiler</button>';
    var h = topBar('Effectifs · Phase ' + phase, teams.length + ' équipes', dark, true, ventBtn);

    if (!teams.length) {
      h += '<div style="padding:32px;text-align:center;color:' + t.ink2 + ';font-size:13px">Aucune équipe configurée.<br>Allez dans Réglages pour en ajouter.</div>';
      return h;
    }

    h += '<div style="padding:12px;display:flex;flex-direction:column;gap:12px">';

    // Picker joueur (overlay inline)
    if (S.squadPickerTeam) {
      h += renderSquadPicker(S.squadPickerTeam, phase, dark, t);
      h += '</div>';
      return h;
    }

    teams.forEach(function (team) {
      var teamCode = team.code || team.id || '';
      var squadIds = getSquadIds(teamCode, phase);
      var squadPlayers = squadIds.map(getPlayer).filter(Boolean);

      h += '<div style="background:' + t.surf + ';border:1px solid ' + t.bord + ';border-radius:12px;overflow:hidden">';
      // En-tête équipe
      h += '<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-bottom:1px solid ' + t.bord + '">';
      h += '<div style="display:flex;align-items:center;gap:8px">';
      h += '<div style="width:8px;height:8px;border-radius:50%;background:' + (team.color || C.pri) + ';flex-shrink:0"></div>';
      h += '<span style="font-size:13px;font-weight:700;color:' + t.ink + '">' + esc(team.name || teamCode) + '</span>';
      if (team.level) h += '<span style="font-size:11px;color:' + t.ink2 + '">' + esc(team.level) + '</span>';
      h += '<span style="font-size:11px;color:' + t.ink2 + '">' + squadPlayers.length + ' joueur' + (squadPlayers.length > 1 ? 's' : '') + '</span>';
      h += '</div>';
      h += '<button data-action="squad-picker-open" data-team="' + esc(teamCode) + '" style="width:28px;height:28px;border-radius:6px;border:none;background:' + C.pri + ';color:white;font-size:16px;cursor:pointer;display:flex;align-items:center;justify-content:center">+</button>';
      h += '</div>';

      // Liste des joueurs du squad
      if (!squadPlayers.length) {
        h += '<div style="padding:14px 12px;font-size:12px;color:' + t.ink2 + ';font-style:italic;text-align:center">Aucun joueur — appuyez sur + pour en ajouter</div>';
      } else {
        h += '<div>';
        squadPlayers.forEach(function (p) {
          var avail = getAvail(p.id);
          var init  = initials((p.first_name || '') + ' ' + (p.last_name || ''));
          h += '<div style="display:flex;align-items:center;gap:10px;padding:8px 12px;border-bottom:1px solid ' + t.bord + '">';
          h += avatar(init, avail, dark, 32);
          h += '<div style="flex:1;min-width:0">';
          h += '<span style="font-size:13px;font-weight:600;color:' + t.ink + '">' + esc((p.first_name || '') + ' ' + (p.last_name || '')) + '</span>';
          h += '<span style="font-size:11px;color:' + t.ink2 + ';margin-left:6px">' + (p.ranking || 0) + '</span>';
          h += playerBadges(p, dark);
          h += '</div>';
          var capt = isSquadCaptain(p.id, teamCode, phase);
          h += '<button data-action="squad-captain" data-team="' + esc(teamCode) + '" data-player-id="' + (capt ? 0 : p.id) + '" title="' + (capt ? 'Retirer le capitanat' : 'Nommer capitaine de phase') + '" style="width:28px;height:28px;border-radius:6px;border:' + (capt ? 'none' : '1px solid ' + t.bord) + ';background:' + (capt ? C.pri : 'transparent') + ';color:' + (capt ? 'white' : t.ink2) + ';font-size:13px;font-weight:700;cursor:pointer;flex-shrink:0">©</button>';
          h += '<button data-action="squad-remove" data-team="' + esc(teamCode) + '" data-player-id="' + p.id + '" style="width:28px;height:28px;border-radius:6px;border:none;background:' + C.errSoft + ';color:' + C.err + ';font-size:14px;cursor:pointer;flex-shrink:0">×</button>';
          h += '</div>';
        });
        h += '</div>';
      }
      h += '</div>';
    });

    h += '</div>';
    return h;
  }

  function renderSquadPicker(teamCode, phase, dark, t) {
    var team = S.teams.find(function (tm) { return (tm.code || tm.id) === teamCode; });
    var squadIds = getSquadIds(teamCode, phase);
    var q = S.squadPickerQ.toLowerCase();

    var available = S.players.filter(function (p) {
      if (p.is_active === false) return false; // supprimé de l'effectif : non sélectionnable
      if (squadIds.indexOf(p.id) !== -1) return false; // déjà dans le squad
      if (q) {
        var name = ((p.first_name || '') + ' ' + (p.last_name || '')).toLowerCase();
        if (!name.includes(q)) return false;
      }
      return true;
    }).sort(function (a, b) {
      var lic = w.TTPRoster.licensedFirst(a, b);
      if (lic) return lic;
      // Joueurs habituels de l'équipe en premier
      var aUsual = a.usual_team === teamCode;
      var bUsual = b.usual_team === teamCode;
      if (aUsual && !bUsual) return -1;
      if (!aUsual && bUsual) return 1;
      return (b.ranking || 0) - (a.ranking || 0);
    });

    var teamName = team ? (team.name || teamCode) : teamCode;
    var h = '<div style="background:' + t.surf + ';border:1px solid ' + t.bord + ';border-radius:12px;overflow:hidden">';
    h += '<div style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid ' + t.bord + '">';
    h += '<button data-action="squad-picker-close" style="width:28px;height:28px;border-radius:6px;border:none;background:' + t.surf2 + ';color:' + t.ink2 + ';font-size:16px;cursor:pointer">‹</button>';
    h += '<span style="flex:1;font-size:13px;font-weight:700;color:' + t.ink + '">Ajouter à ' + esc(teamName) + '</span>';
    h += '<span style="font-size:11px;color:' + t.ink2 + '">' + squadIds.length + ' joueur' + (squadIds.length > 1 ? 's' : '') + '</span>';
    h += '</div>';
    h += '<div style="padding:8px 10px;border-bottom:1px solid ' + t.bord + '">';
    h += '<input data-input="squad-picker-search" value="' + esc(S.squadPickerQ) + '" placeholder="Rechercher…" style="width:100%;box-sizing:border-box;padding:7px 10px;border:1px solid ' + t.bord + ';border-radius:8px;background:' + t.surf2 + ';color:' + t.ink + ';font-size:13px;outline:none">';
    h += '</div>';
    h += '<div data-scroll="squad-picker|' + esc(teamCode + '|' + S.squadPickerQ) + '" style="max-height:340px;overflow-y:auto">';
    if (!available.length) {
      h += '<div style="padding:20px;text-align:center;font-size:12px;color:' + t.ink2 + '">Aucun joueur disponible</div>';
    }
    available.forEach(function (p) {
      var init  = initials((p.first_name || '') + ' ' + (p.last_name || ''));
      var avail = getAvail(p.id);
      var isUsual = p.usual_team === teamCode;
      h += '<button data-action="squad-add" data-team="' + esc(teamCode) + '" data-player-id="' + p.id + '"';
      h += ' style="display:flex;align-items:center;gap:10px;padding:8px 12px;width:100%;background:transparent;border:none;border-bottom:1px solid ' + t.bord + ';cursor:pointer;text-align:left">';
      h += avatar(init, avail, dark, 32);
      h += '<div style="flex:1;min-width:0">';
      var pTeamObj2 = S.teams.find(function (tm) { return (tm.code || tm.id) === p.usual_team; });
      var pTeamLbl2 = pTeamObj2 ? (pTeamObj2.name || p.usual_team) : p.usual_team;
      h += '<div style="font-size:13px;font-weight:600;color:' + t.ink + '">' + esc((p.first_name || '') + ' ' + (p.last_name || '')) + (pTeamLbl2 ? ' <span style="font-size:10px;color:' + t.ink2 + ';font-weight:600">' + esc(pTeamLbl2) + '</span>' : '') + '</div>';
      h += '<div style="font-size:11px;color:' + t.ink2 + '">' + (p.ranking || 0) + ' pts</div>';
      if (w.TTPRoster.noLicence(p)) h += '<div style="margin-top:3px">' + badge(NO_LICENCE_LABEL, 'danger', dark, true) + '</div>';
      h += '</div>';
      h += '</button>';
    });
    h += '</div></div>';
    return h;
  }


  // ═══════════════════════════════════════════
  // RÉGLAGES
  // ═══════════════════════════════════════════
  function renderReglages() {
    var dark = S.dark; var t = tk(dark);
    var h = topBar('Réglages', '', dark, false, '');
    h += '<div style="padding:16px;display:flex;flex-direction:column;gap:14px">';

    // Club card
    h += '<div style="background:' + t.surf + ';border:1px solid ' + t.bord + ';border-radius:12px;padding:14px">' +
      '<div style="display:flex;align-items:center;gap:12px">' +
        '<div style="width:48px;height:48px;border-radius:12px;background:linear-gradient(135deg,#fbbf24,' + C.pri + ');display:flex;align-items:center;justify-content:center;font-size:22px">🏓</div>' +
        '<div>' +
          '<div style="font-size:14px;font-weight:700;color:' + t.ink + '">' + esc(cfg.clubName || 'Mon Club TT') + '</div>' +
          '<div style="font-size:11px;color:' + t.ink2 + ';margin-top:2px">Saison ' + esc(cfg.season || '—') + ' · ' + S.teams.length + ' équipe' + (S.teams.length > 1 ? 's' : '') + '</div>' +
        '</div>' +
      '</div></div>';

    // Affichage
    h += sectionWrap('Affichage',
      renderToggle('Mode sombre', S.dark, 'toggle-dark', t),
      dark);

    // Données
    h += sectionWrap('Données',
      infoRow('Joueurs synchronisés', String(S.players.length), dark, false) +
      '<div style="padding:8px 12px">' +
        '<button data-action="sync" style="width:100%;background:' + C.pri + ';color:white;border:none;padding:10px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer">' + (S.syncing ? '⏳ Synchronisation…' : '🔄 Synchroniser les joueurs') + '</button>' +
        (S.syncError ? '<div style="margin-top:8px;padding:10px;background:' + C.errSoft + ';border-radius:8px;font-size:12px;color:' + C.err + '">❌ Erreur de synchro : ' + esc(S.syncError) + '</div>' : '') +
      '</div>',
      dark);

    // SMS
    h += sectionWrap('SMS pré-rédigés',
      smsEditRow('availability', t) + smsEditRow('confirmation', t),
      dark);

    if (cfg.canViewAuditLog) {
      h += sectionWrap('Historique',
        '<button data-action="audit-open" style="width:100%;display:flex;justify-content:space-between;padding:8px 12px;font-size:12px;align-items:center;background:transparent;border:none;cursor:pointer;text-align:left">' +
          '<span style="color:' + t.ink2 + '">Qui a modifié quoi, sur 7 jours</span>' +
          '<span style="color:' + C.pri + ';font-weight:600">Voir →</span>' +
        '</button>',
        dark);
    }

    // About
    h += sectionWrap('À propos',
      infoRow('Version', esc(cfg.version || '—'), dark, false),
      dark);

    h += '</div>';
    return h;
  }

  var SMS_KINDS = {
    availability: { label: 'Demande de dispo', help: 'Envoyé depuis la liste des joueurs et la fiche d’un joueur. {equipe} : son équipe habituelle.' },
    confirmation: { label: 'Confirmation compo', help: 'Envoyé aux joueurs placés, depuis la compo de la vue Journée. {equipe} : l’équipe de la compo.' }
  };

  function smsEditRow(kind, t) {
    return '<button data-action="sms-edit" data-value="' + kind + '" style="width:100%;display:flex;justify-content:space-between;padding:8px 12px;font-size:12px;align-items:center;background:transparent;border:none;cursor:pointer;text-align:left">' +
      '<span style="color:' + t.ink2 + '">' + esc(SMS_KINDS[kind].label) + '</span>' +
      '<span style="color:' + C.pri + ';font-weight:600">' + (isSmsCustom(kind) ? '<span style="color:' + t.ink2 + ';font-weight:500">Personnalisé · </span>' : '') + 'Modifier →</span>' +
    '</button>';
  }

  function isSmsCustom(kind) {
    return !!(cfg.smsCustom && cfg.smsCustom[kind]);
  }

  // Joueur fictif, prochaine journée datée (à défaut, aujourd'hui) : l'aperçu
  // montre un texte complet, quelle que soit la journée affichée.
  function smsPreview(text) {
    var team = S.teams[0];
    var next = findGlobalNext();
    return w.TTPSms.body(text, {
      prenom: 'Camille', nom: 'MARTIN', equipe: team ? (team.name || team.code) : 'Équipe 1',
      journee: next ? next.round : 1, date: w.TTPSms.formatDate(next ? next.date : todayISO(), next ? next.fin : '')
    });
  }

  function renderSmsEdit() {
    var t = tk(S.dark);
    var se = S.smsEdit;
    var kind = SMS_KINDS[se.kind];
    var vars = w.TTPSms.VARIABLES.map(function (v) {
      return '<code style="font-size:11px;padding:1px 5px;border-radius:4px;background:' + t.surf2 + ';color:' + t.ink + '">{' + v + '}</code>';
    }).join(' ');
    var btn = 'flex:1;padding:10px;border-radius:8px;font-size:13px;font-weight:700;cursor:pointer';
    return '<div style="position:absolute;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:16px">' +
      '<div data-action="sms-edit-close" style="position:absolute;inset:0;background:rgba(0,0,0,0.5)"></div>' +
      '<div style="position:relative;background:' + t.surf + ';border-radius:14px;padding:16px;max-width:420px;width:100%;box-shadow:0 10px 40px rgba(0,0,0,0.3)">' +
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px">' +
          '<div style="flex:1;font-size:15px;font-weight:700;color:' + t.ink + '">' + esc(kind.label) + '</div>' +
          '<button data-action="sms-edit-close" style="width:28px;height:28px;border-radius:8px;border:none;background:' + t.surf2 + ';color:' + t.ink2 + ';font-size:14px;cursor:pointer">✕</button>' +
        '</div>' +
        '<div style="font-size:11px;color:' + t.ink2 + ';line-height:1.5;margin-bottom:10px">' + esc(kind.help) + '<br>Ce texte n’est utilisé que par vous ; ' + (isSmsCustom(se.kind) ? 'les autres membres gardent le leur.' : 'tant que vous ne le modifiez pas, c’est celui du club.') + '</div>' +
        '<textarea data-input="sms-text" rows="5" aria-label="Texte du SMS" style="width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid ' + t.bord + ';background:' + t.surf2 + ';color:' + t.ink + ';font-size:16px;font-family:inherit;line-height:1.4;resize:vertical">' + esc(se.text) + '</textarea>' +
        '<div style="font-size:11px;color:' + t.ink2 + ';margin:6px 0 12px;line-height:1.8">Variables : ' + vars + '</div>' +
        '<div style="font-size:10px;color:' + t.ink2 + ';font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px">Aperçu</div>' +
        '<div data-sms-preview style="font-size:13px;color:' + t.ink + ';background:' + t.priSoft + ';border-radius:12px;padding:10px 12px;margin-bottom:12px;white-space:pre-wrap;word-break:break-word">' + esc(smsPreview(se.text)) + '</div>' +
        (se.error ? '<div style="font-size:12px;color:' + C.err + ';background:' + C.errSoft + ';border-radius:8px;padding:8px 10px;margin-bottom:12px">' + esc(se.error) + '</div>' : '') +
        (isSmsCustom(se.kind) ? '<div style="text-align:right;margin:-4px 0 10px"><button data-action="sms-edit-reset"' + (se.saving ? ' disabled' : '') + ' style="padding:2px 0;background:none;border:none;color:' + t.ink2 + ';font-size:11px;text-decoration:underline;cursor:pointer">Revenir au modèle du club</button></div>' : '') +
        '<div style="display:flex;gap:8px">' +
          '<button data-action="sms-edit-close" style="' + btn + ';border:1px solid ' + t.bord + ';background:transparent;color:' + t.ink + '">Annuler</button>' +
          '<button data-action="sms-edit-save"' + (se.saving ? ' disabled' : '') + ' style="' + btn + ';border:none;background:' + C.pri + ';color:white;opacity:' + (se.saving ? '0.6' : '1') + '">' + (se.saving ? 'Enregistrement…' : 'Enregistrer') + '</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function openSmsEdit(kind) {
    if (!SMS_KINDS[kind]) return;
    setState({ smsEdit: { kind: kind, text: smsTemplate(kind), saving: false, error: null } });
  }

  // Le serveur répond { message } en cas d'erreur ; apiFetch le transmet brut.
  function apiErrorMessage(err) {
    var raw = (err && err.message) || String(err);
    try { return JSON.parse(raw).message || raw; } catch (e) { return raw; }
  }

  function saveSmsEdit() {
    var se = S.smsEdit;
    if (!se || se.saving) return;
    if (!se.text.trim()) {
      setState({ smsEdit: Object.assign({}, se, { error: 'Le texte du SMS ne peut pas être vide.' }) });
      return;
    }
    var payload = {};
    payload[se.kind] = se.text;
    setState({ smsEdit: Object.assign({}, se, { saving: true, error: null }) });
    apiFetch('/sms-templates', { method: 'PUT', body: JSON.stringify(payload) })
      .then(applySmsTemplates, smsEditFailed);
  }

  function resetSmsEdit() {
    var se = S.smsEdit;
    if (!se || se.saving) return;
    setState({ smsEdit: Object.assign({}, se, { saving: true, error: null }) });
    apiFetch('/sms-templates/' + se.kind, { method: 'DELETE' })
      .then(applySmsTemplates, smsEditFailed);
  }

  // Réponse du serveur : { templates, custom } du membre connecté.
  function applySmsTemplates(res) {
    cfg.smsTemplates = res.templates;
    cfg.smsCustom = res.custom;
    setState({ smsEdit: null });
  }

  function smsEditFailed(err) {
    if (!S.smsEdit) return;
    setState({ smsEdit: Object.assign({}, S.smsEdit, { saving: false, error: apiErrorMessage(err) }) });
  }

  // ═══════════════════════════════════════════
  // HISTORIQUE — journal des actions (administrateurs)
  // ═══════════════════════════════════════════
  var AUDIT_SOURCES = { 'back-office': 'back-office', 'lien joueur': 'lien joueur', automatique: 'automatique' };

  function openAudit(filter) {
    S.auditFilter = Object.assign({ team: '', member: '', phase: 0, round: 0 }, filter || {});
    setState({ screen: 'historique', tab: filter && filter.round ? 'journees' : 'reglages' });
    loadAudit();
  }

  function loadAudit() {
    setState({ audit: { loading: true } });
    apiFetch('/audit-log').then(function (entries) {
      setState({ audit: { entries: entries || [] } });
    }).catch(function (err) {
      setState({ audit: { error: apiErrorMessage(err) } });
    });
  }

  function auditEntries() {
    var f = S.auditFilter;
    return ((S.audit && S.audit.entries) || []).filter(function (e) {
      return (!f.team || e.team_code === f.team) &&
        (!f.member || e.actor === f.member) &&
        (!f.round || (e.phase === f.phase && e.round === f.round));
    });
  }

  function auditDay(date) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var day = new Date(date); day.setHours(0, 0, 0, 0);
    var diff = Math.round((today - day) / 86400000);
    if (diff === 0) return 'Aujourd’hui';
    if (diff === 1) return 'Hier';
    return date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  function renderHistorique() {
    var dark = S.dark; var t = tk(dark);
    var f = S.auditFilter;
    var a = S.audit || { loading: true };
    var h = topBar('Historique', 'Qui a modifié quoi, sur les 7 derniers jours', dark, true, '');
    h += '<div style="padding:12px 16px;display:flex;flex-direction:column;gap:10px">';

    var sel = 'flex:1;min-width:0;padding:8px;border-radius:8px;border:1px solid ' + t.bord + ';background:' + t.surf + ';color:' + t.ink + ';font-size:13px';
    var members = [];
    ((a.entries) || []).forEach(function (e) { if (members.indexOf(e.actor) === -1) members.push(e.actor); });
    members.sort(function (x, y) { return x.localeCompare(y, 'fr'); });
    h += '<div style="display:flex;gap:8px">' +
      '<select data-input="audit-team" aria-label="Équipe" style="' + sel + '"><option value="">Toutes les équipes</option>' +
        S.teams.map(function (tm) { var c = tm.code || tm.id; return '<option value="' + esc(c) + '"' + (f.team === c ? ' selected' : '') + '>' + esc(tm.name || c) + '</option>'; }).join('') +
      '</select>' +
      '<select data-input="audit-member" aria-label="Membre" style="' + sel + '"><option value="">Tout le monde</option>' +
        members.map(function (m) { return '<option value="' + esc(m) + '"' + (f.member === m ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('') +
      '</select>' +
    '</div>';
    if (f.round) {
      h += '<div><button data-action="audit-round-clear" style="padding:5px 10px;border-radius:999px;border:1px solid ' + C.pri + ';background:' + t.priSoft + ';color:' + t.ink + ';font-size:12px;font-weight:600;cursor:pointer">J' + f.round + ' de la phase ' + f.phase + ' ✕</button></div>';
    }

    if (a.loading) {
      h += '<div style="padding:28px 0;text-align:center;font-size:13px;color:' + t.ink2 + '">Chargement…</div>';
    } else if (a.error) {
      h += '<div style="padding:10px;background:' + C.errSoft + ';border-radius:8px;font-size:12px;color:' + C.err + '">' + esc(a.error) + '</div>';
    } else {
      var list = auditEntries();
      if (!list.length) {
        h += '<div style="padding:28px 0;text-align:center;font-size:13px;color:' + t.ink2 + '">Aucune action ' + (f.team || f.member || f.round ? 'pour ce filtre ' : '') + 'sur les 7 derniers jours.</div>';
      }
      var lastDay = null;
      list.forEach(function (e) {
        var date = new Date(e.created_at);
        var day = auditDay(date);
        if (day !== lastDay) {
          if (lastDay !== null) h += '</div>';
          h += '<div style="font-size:10px;color:' + t.ink2 + ';font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin:6px 2px 0">' + esc(day) + '</div>' +
            '<div style="background:' + t.surf + ';border:1px solid ' + t.bord + ';border-radius:10px;overflow:hidden">';
          lastDay = day;
        }
        var src = AUDIT_SOURCES[e.source];
        h += '<div style="display:flex;gap:10px;padding:9px 12px;border-top:1px solid ' + t.bord + ';margin-top:-1px;font-size:12px;line-height:1.45">' +
          '<span style="color:' + t.ink2 + ';font-variant-numeric:tabular-nums;flex-shrink:0">' + date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + '</span>' +
          '<span style="color:' + t.ink + ';min-width:0"><strong style="font-weight:700">' + esc(e.actor) + '</strong> ' + esc(e.summary) +
            (src ? ' <span style="font-size:10px;font-weight:600;padding:1px 6px;border-radius:999px;background:' + t.surf2 + ';color:' + t.ink2 + ';white-space:nowrap">' + esc(src) + '</span>' : '') +
          '</span>' +
        '</div>';
      });
      if (lastDay !== null) h += '</div>';
    }
    h += '</div>';
    return h;
  }

  function renderToggle(label, value, action, t) {
    var bg = value ? C.pri : t.surf2;
    var left = value ? '18px' : '2px';
    return '<div style="display:flex;justify-content:space-between;padding:10px 12px;font-size:12px;align-items:center;color:' + t.ink + '">' +
      '<span>' + label + '</span>' +
      '<button data-action="' + action + '" style="width:38px;height:22px;border-radius:999px;border:none;cursor:pointer;background:' + bg + ';position:relative">' +
        '<div style="position:absolute;top:2px;left:' + left + ';width:18px;height:18px;border-radius:50%;background:white;box-shadow:0 1px 3px rgba(0,0,0,0.2)"></div>' +
      '</button>' +
    '</div>';
  }

  // ═══════════════════════════════════════════
  // LOADING
  // ═══════════════════════════════════════════
  function renderLoading() {
    var t = tk(S.dark);
    if (S.loadError) {
      return '<div style="padding:24px;display:flex;flex-direction:column;gap:12px">'
        + '<div style="background:' + C.errSoft + ';border:1px solid ' + C.err + ';border-radius:10px;padding:14px">'
        + '<div style="font-size:13px;font-weight:700;color:' + C.err + ';margin-bottom:6px">⚠️ Erreur de chargement</div>'
        + '<code style="font-size:11px;color:' + t.ink + ';word-break:break-all;white-space:pre-wrap">' + esc(S.loadError) + '</code>'
        + '<div style="font-size:11px;color:' + t.ink2 + ';margin-top:8px">URL API : <code>' + esc(API) + '</code></div>'
        + '</div></div>';
    }
    return '<div style="display:flex;align-items:center;justify-content:center;height:60%;color:' + t.ink2 + ';font-size:13px;flex-direction:column;gap:12px"><div style="font-size:40px">🏓</div>Chargement…</div>';
  }

  // ═══════════════════════════════════════════
  // PWA INSTALL BANNER
  // ═══════════════════════════════════════════
  function renderPwaBanner() {
    if (S.pwaDismissed) return '';
    var isStandalone = w.navigator.standalone === true || w.matchMedia('(display-mode: standalone)').matches;
    if (isStandalone) return '';
    var dark = S.dark; var t = tk(dark);
    var base = 'display:flex;align-items:center;gap:10px;padding:10px 14px;background:' + C.priSoft + ';border-bottom:1px solid ' + C.pri + '30;';
    if (S.pwaIos) {
      return '<div style="' + base + 'flex-wrap:wrap">' +
        '<div style="font-size:20px">📲</div>' +
        '<div style="flex:1;min-width:0">' +
          '<div style="font-size:13px;font-weight:700;color:' + C.pri + '">Installer l\'application</div>' +
          '<div style="font-size:11px;color:' + t.ink2 + ';margin-top:2px">Appuyez sur <strong>⎙ Partager</strong> puis <strong>« Sur l\'écran d\'accueil »</strong></div>' +
        '</div>' +
        '<button data-action="pwa-dismiss" style="background:transparent;border:none;font-size:18px;color:' + t.ink2 + ';cursor:pointer;padding:4px;line-height:1">×</button>' +
      '</div>';
    }
    if (S.pwaPrompt) {
      return '<div style="' + base + '">' +
        '<div style="font-size:20px">📲</div>' +
        '<div style="flex:1;min-width:0">' +
          '<div style="font-size:13px;font-weight:700;color:' + C.pri + '">Installer l\'application</div>' +
          '<div style="font-size:11px;color:' + t.ink2 + ';margin-top:2px">Accès rapide depuis l\'écran d\'accueil</div>' +
        '</div>' +
        '<button data-action="pwa-install" style="padding:7px 12px;background:' + C.pri + ';color:white;border:none;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer">Installer</button>' +
        '<button data-action="pwa-dismiss" style="background:transparent;border:none;font-size:18px;color:' + t.ink2 + ';cursor:pointer;padding:4px;line-height:1">×</button>' +
      '</div>';
    }
    return '';
  }

  // ═══════════════════════════════════════════
  // RENDER APP
  // ═══════════════════════════════════════════
  function renderApp() {
    var dark = S.dark; var t = tk(dark);
    var off = S.offline
      ? '<div class="ttp-offline">📡 Hors ligne — données du cache</div>'
      : '';
    var screen;
    if (S.loading) {
      screen = renderLoading();
    } else {
      switch (S.screen) {
        case 'journee':  screen = renderJournee(); break;
        case 'joueurs':  screen = renderJoueurs(); break;
        case 'player':   screen = renderPlayerDetail(); break;
        case 'squads':   screen = renderSquads();  break;
        case 'reglages': screen = renderReglages(); break;
        case 'historique': screen = renderHistorique(); break;
        default:         screen = renderDashboard(); break;
      }
    }
    return '<div style="width:100%;height:100%;display:flex;flex-direction:column;background:' + t.bg + ';color:' + t.ink + ';overflow:hidden;position:relative">' +
      renderPwaBanner() +
      off +
      '<div data-scroll="' + esc(viewKey()) + '" style="flex:1;overflow-y:auto;overflow-x:hidden;background:' + t.bg + ';-webkit-overflow-scrolling:touch">' + screen + '</div>' +
      renderNav() +
      (S.picker ? renderPicker() : '') +
      (S.deleteConfirm ? renderDeleteConfirm() : '') +
      (S.mailCompose ? renderMailCompose() : '') +
      (S.bulkResult ? renderBulkResult() : '') +
      (S.wipeConfirm ? renderWipeConfirm() : '') +
      (S.share ? renderShare() : '') +
      (S.smsEdit ? renderSmsEdit() : '') +
      (S.rulesOpen ? renderRules() : '') +
    '</div>';
  }

  // ═══════════════════════════════════════════
  // STATE + EVENTS
  // ═══════════════════════════════════════════
  var root;

  function setState(patch) {
    var prevScreen = S.screen;
    Object.assign(S, patch);
    if ('screen' in patch && S.screen !== prevScreen) pushHash(S);
    render();
  }

  // Identifie la vue affichée : tant qu'elle ne change pas, un rendu garde le défilement.
  function viewKey() {
    var key = [S.screen];
    if (S.screen === 'journee') key.push(S.phase, S.journeeN, S.journeeView, S.activeTeamI);
    if (S.screen === 'player')  key.push(S.playerId, S.playerEdit);
    if (S.screen === 'squads')  key.push(S.phase, S.squadPickerTeam);
    return key.join('|');
  }

  var scrolls = {};         // dernier défilement connu de chaque vue
  var returning = false;    // le prochain rendu suit un retour arrière

  function render() {
    if (!root) return;
    var shown = {};
    root.querySelectorAll('[data-scroll]').forEach(function (z) {
      shown[z.dataset.scroll] = true;
      scrolls[z.dataset.scroll] = z.scrollTop;
    });
    var active = document.activeElement && root.contains(document.activeElement) ? document.activeElement : null;
    var prevInput = active ? active.dataset.input : null;
    var prevStart = active ? active.selectionStart : null;
    var prevEnd   = active ? active.selectionEnd : null;
    root.innerHTML = renderApp();
    attachEvents();
    restoreFocus(prevInput, prevStart, prevEnd);
    // Après le focus, qui peut faire défiler la page.
    // Même vue ou retour arrière : on retrouve sa place. Sinon, haut de page.
    root.querySelectorAll('[data-scroll]').forEach(function (z) {
      var key = z.dataset.scroll;
      z.scrollTop = (shown[key] || returning) ? (scrolls[key] || 0) : 0;
    });
    returning = false;
  }

  function restoreFocus(prevInput, prevStart, prevEnd) {
    // innerHTML recrée les champs : on rend le focus et le curseur à celui qui les avait.
    // Le choix d'un joueur prend le focus dès son ouverture.
    var focusInput = S.picker ? 'picker-search' : prevInput;
    var el = focusInput ? root.querySelector('[data-input="' + focusInput + '"]') : null;
    if (!el) return;
    el.focus();
    if (focusInput === prevInput && typeof prevStart === 'number') el.setSelectionRange(prevStart, prevEnd);
  }

  function attachEvents() {
    root.addEventListener('click', handleClick);
    // Flèches gauche/droite entre les deux onglets de commentaires.
    var tl = root.querySelector('[role="tablist"]');
    if (tl) tl.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      selectCommentTab(S.commentTab === 'joueur' ? 'commission' : 'joueur');
    });
    var inp = root.querySelector('[data-input="search"]');
    if (inp) inp.addEventListener('input', function (e) { S.searchQ = e.target.value; render(); });
    var ds = root.querySelector('[data-input="dispos-search"]');
    if (ds) ds.addEventListener('input', function (e) { S.disposQ = e.target.value; render(); });
    var pi = root.querySelector('[data-input="picker-search"]');
    if (pi) pi.addEventListener('input', function (e) { S.pickerQ = e.target.value; render(); });
    var sp = root.querySelector('[data-input="squad-picker-search"]');
    if (sp) sp.addEventListener('input', function (e) { S.squadPickerQ = e.target.value; render(); });
    var ep = root.querySelector('[data-input="edit-phone"]');
    if (ep) ep.addEventListener('input', function (e) { S.editPhone = e.target.value; });
    var ee = root.querySelector('[data-input="edit-email"]');
    if (ee) ee.addEventListener('input', function (e) { S.editEmail = e.target.value; });
    var en = root.querySelector('[data-input="edit-notes"]');
    if (en) en.addEventListener('input', function (e) { S.editNotes = e.target.value; });
    var at = root.querySelector('[data-input="audit-team"]');
    if (at) at.addEventListener('change', function (e) { S.auditFilter.team = e.target.value; render(); });
    var am = root.querySelector('[data-input="audit-member"]');
    if (am) am.addEventListener('change', function (e) { S.auditFilter.member = e.target.value; render(); });
    // L'aperçu se met à jour sans re-rendre : la saisie garde le focus.
    // Saisie sans re-rendu : le textarea garde le focus et le curseur.
    var ms = root.querySelector('[data-input="mail-subject"]');
    if (ms) ms.addEventListener('input', function (e) { S.mailCompose.subject = e.target.value; });
    var mm = root.querySelector('[data-input="mail-message"]');
    if (mm) mm.addEventListener('input', function (e) { S.mailCompose.message = e.target.value; });
    var st = root.querySelector('[data-input="sms-text"]');
    if (st) st.addEventListener('input', function (e) {
      S.smsEdit.text = e.target.value;
      var pv = root.querySelector('[data-sms-preview]');
      if (pv) pv.textContent = smsPreview(S.smsEdit.text);
    });
  }

  var squadAdding = 0; // ajouts en attente de réponse

  // Le choix a son entrée d'historique : le retour du téléphone le ferme.
  function squadPickerOpen(teamCode) {
    history.pushState({ squadPicker: true }, '', screenToHash(S));
    setState({ squadPickerTeam: teamCode, squadPickerQ: '' });
  }

  function squadPickerClose() { history.back(); } // applyHash ferme le choix

  // Le choix reste ouvert sur l'équipe, pour enchaîner les ajouts.
  function squadAdd(teamCode, playerId) {
    var season = cfg.season || '';
    var phase  = S.phase + 1;
    // Optimiste
    var next = S.squads.concat([{ team_code: teamCode, phase: phase, season: season, player_id: playerId, position: 999 }]);
    var searched = S.squadPickerQ !== '';
    setState({ squads: next, squadPickerQ: '' });
    // Sans recherche en cours, pas de focus : il ouvrirait le clavier sur mobile.
    if (searched) root.querySelector('[data-input="squad-picker-search"]').focus({ preventScroll: true });
    // Recharger avant la fin des autres ajouts ferait réapparaître leurs joueurs dans le choix.
    var done = function () { if (--squadAdding === 0) loadSquads(); };
    squadAdding++;
    apiFetch('/phase-squads', {
      method: 'POST',
      body: JSON.stringify({ season: season, phase: phase, team_code: teamCode, player_id: playerId })
    }).then(done, done);
  }

  function squadRemove(teamCode, playerId) {
    var season = cfg.season || '';
    var phase  = S.phase + 1;
    // Optimiste
    var next = S.squads.filter(function (s) {
      return !(s.team_code === teamCode && s.phase === phase && String(s.player_id) === String(playerId));
    });
    setState({ squads: next });
    apiFetch('/phase-squads', {
      method: 'DELETE',
      body: JSON.stringify({ season: season, phase: phase, team_code: teamCode, player_id: playerId })
    }).catch(function () { loadSquads(); });
  }

  // playerId = 0 : l'équipe n'a plus de capitaine de phase.
  function squadCaptain(teamCode, playerId) {
    var season = cfg.season || '';
    var phase  = S.phase + 1;
    // Optimiste, comme le serveur : un seul capitaine par équipe et par phase.
    var next = S.squads.map(function (s) {
      if (s.team_code !== teamCode || s.phase !== phase) return s;
      return Object.assign({}, s, { is_captain: String(s.player_id) === String(playerId) });
    });
    setState({ squads: next });
    apiFetch('/phase-squads/captain', {
      method: 'POST',
      body: JSON.stringify({ season: season, phase: phase, team_code: teamCode, player_id: playerId })
    }).catch(function () { loadSquads(); });
  }

  function squadVentilate() {
    setState({ squadLoading: true });
    apiFetch('/phase-squads/ventilate', {
      method: 'POST',
      body: JSON.stringify({ season: cfg.season || '', phase: S.phase + 1, overwrite: false })
    }).then(function (res) {
      setState({ squadLoading: false });
      loadCompositions();
     
      alert('✅ ' + (res.message || 'Ventilation terminée'));
    }).catch(function () {
      setState({ squadLoading: false });
      alert('❌ Erreur lors de la ventilation.');
    });
  }

  // jour : 1 pour la journée (ou son 1er jour), 2 pour le 2e jour du week-end.
  function toggleAvailability(playerId, phase, round, jour) {
    var CYCLE = ['unknown', 'available', 'unavailable', 'uncertain'];
    var field = jour === 2 ? 'status_fin' : 'status';
    var cur = S.availabilities.find(function (a) {
      return String(a.player_id) === String(playerId) && a.phase === phase && a.round === round;
    });
    var curStatus = (cur && cur[field]) || 'unknown';
    var nextStatus = CYCLE[(CYCLE.indexOf(curStatus) + 1) % CYCLE.length];
    var season = cfg.season || '';

    // Optimistic update
    var found = false;
    var updated = S.availabilities.map(function (a) {
      if (String(a.player_id) === String(playerId) && a.phase === phase && a.round === round) {
        found = true;
        var patch = {}; patch[field] = nextStatus;
        return Object.assign({}, a, patch);
      }
      return a;
    });
    if (!found) {
      var row = { player_id: playerId, season: season, phase: phase, round: round, status: 'unknown', status_fin: 'unknown', comment: '' };
      row[field] = nextStatus;
      updated.push(row);
    }
    setState({ availabilities: updated });

    apiFetch('/availability', {
      method: 'POST',
      body: JSON.stringify({ player_id: playerId, season: season, phase: phase, round: round, status: nextStatus, comment: '', jour: jour })
    }).catch(function () {
      // Rollback on error
      setState({ availabilities: S.availabilities.map(function (a) {
        if (String(a.player_id) === String(playerId) && a.phase === phase && a.round === round) {
          var back = {}; back[field] = curStatus;
          return Object.assign({}, a, back);
        }
        return a;
      })});
    });
  }

  function savePlayerEdit() {
    var id = S.playerId;
    setState({ editSaving: true });
    apiFetch('/players/' + id, {
      method: 'PATCH',
      body: JSON.stringify({ phone: S.editPhone, email: S.editEmail, notes: S.editNotes })
    }).then(function (updated) {
      // Mise à jour optimiste dans S.players
      S.players = S.players.map(function (p) {
        return String(p.id) === String(id) ? updated : p;
      });
      setState({ playerEdit: false, editSaving: false });
    }).catch(function () {
      setState({ editSaving: false });
    });
  }

  function deletePlayer(id) {
    apiFetch('/players/' + id, { method: 'DELETE' }).then(function (updated) {
      S.players = S.players.map(function (p) { return String(p.id) === String(id) ? updated : p; });
      setState({ deleteConfirm: null });
      // Le serveur a retiré le joueur des compositions non validées et des
      // effectifs de phase : on recharge pour refléter ce nettoyage côté écran
      // (effectifs de phase, compteurs de compos, et la journée courante si affichée).
      loadAll().then(function () {
        if (S.screen === 'journee') loadCompositions();
      });
    }).catch(function (err) {
      setState({ deleteConfirm: null });
      alert('Erreur : ' + err.message);
    });
  }

  // ── Envoi du mail de dispos : phase ciblée + texte d'introduction ──
  // Dernier jour joué d'une phase (AAAA-MM-JJ), '' sans date saisie. Même
  // règle que JourneeDates::finDePhase côté serveur, qui fait foi.
  function phaseLastDay(phase) {
    var dates = (cfg.journeeDates || [])[phase - 1] || [];
    var fins  = (cfg.journeeDatesFin || [])[phase - 1] || [];
    var last = '';
    dates.forEach(function (d, i) {
      if (!d) return;
      var day = finOf(d, fins[i]) || d;
      if (day > last) last = day;
    });
    return last;
  }

  function phaseSendable(phase) {
    var last = phaseLastDay(phase);
    return !!last && last >= todayISO();
  }

  function openMailCompose() {
    if (!Object.keys(S.bulkSelected).length) return;
    // Phase affichée par défaut, l'autre si celle-ci est terminée.
    var phase = S.phase + 1;
    if (!phaseSendable(phase) && phaseSendable(phase === 1 ? 2 : 1)) phase = phase === 1 ? 2 : 1;
    setState({ mailCompose: { phase: phase, subject: cfg.magicLinkSubject || '', message: cfg.magicLinkMessage || '', error: null } });
  }

  function renderMailCompose() {
    var t = tk(S.dark);
    var mc = S.mailCompose;
    var count = Object.keys(S.bulkSelected).length;
    var btn = 'flex:1;padding:10px;border-radius:8px;font-size:13px;font-weight:700;cursor:pointer';
    var phaseBtn = function (ph) {
      var last = phaseLastDay(ph);
      var ok = phaseSendable(ph);
      var active = mc.phase === ph;
      var sub = !last ? 'Aucune date saisie' : (ok ? 'Lien valable jusqu’au ' + dayLabel(last, '') : 'Phase terminée');
      return '<button data-action="mail-compose-phase" data-value="' + ph + '"' + (ok ? '' : ' disabled') +
        ' style="flex:1;padding:9px 6px;border-radius:8px;text-align:center;cursor:' + (ok ? 'pointer' : 'not-allowed') +
        ';border:' + (active ? '2px solid ' + C.pri : '1px solid ' + t.bord) + ';background:' + (active ? t.priSoft : 'transparent') +
        ';opacity:' + (ok ? '1' : '0.5') + '">' +
        '<div style="font-size:13px;font-weight:700;color:' + (active ? C.pri : t.ink) + '">Phase ' + ph + '</div>' +
        '<div style="font-size:11px;color:' + t.ink2 + ';margin-top:3px">' + esc(sub) + '</div>' +
      '</button>';
    };
    var isDefault = mc.message === (cfg.magicLinkMessage || '') && mc.subject === (cfg.magicLinkSubject || '');
    var canSend = phaseSendable(mc.phase) && !S.bulkSending;
    var field = 'width:100%;box-sizing:border-box;padding:10px;border-radius:8px;border:1px solid ' + t.bord + ';background:' + t.surf2 + ';color:' + t.ink + ';font-size:16px;font-family:inherit;line-height:1.4';
    return '<div style="position:absolute;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:16px">' +
      '<div data-action="mail-compose-close" style="position:absolute;inset:0;background:rgba(0,0,0,0.5)"></div>' +
      '<div style="position:relative;background:' + t.surf + ';border-radius:14px;padding:16px;max-width:420px;width:100%;max-height:90vh;overflow-y:auto;box-shadow:0 10px 40px rgba(0,0,0,0.3)">' +
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:12px">' +
          '<div style="flex:1;font-size:15px;font-weight:700;color:' + t.ink + '">✉️ Demande de dispos · ' + count + ' joueur' + (count > 1 ? 's' : '') + '</div>' +
          '<button data-action="mail-compose-close" style="width:28px;height:28px;border-radius:8px;border:none;background:' + t.surf2 + ';color:' + t.ink2 + ';font-size:14px;cursor:pointer">✕</button>' +
        '</div>' +
        '<div style="font-size:10px;color:' + t.ink2 + ';font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px">Phase</div>' +
        '<div style="display:flex;gap:8px;margin-bottom:6px">' + phaseBtn(1) + phaseBtn(2) + '</div>' +
        '<div style="font-size:11px;color:' + t.ink2 + ';line-height:1.5;margin-bottom:14px">Le mail liste les journées à venir de la phase ; le lien expire à la fin de sa dernière journée.</div>' +
        '<div style="display:flex;align-items:baseline;margin-bottom:6px">' +
          '<label for="ttp-mail-subject" style="flex:1;font-size:10px;color:' + t.ink2 + ';font-weight:600;text-transform:uppercase;letter-spacing:0.5px">Objet du mail</label>' +
          (isDefault ? '' : '<button data-action="mail-compose-reset" style="padding:0;background:none;border:none;color:' + t.ink2 + ';font-size:11px;text-decoration:underline;cursor:pointer">Textes par défaut</button>') +
        '</div>' +
        '<input id="ttp-mail-subject" data-input="mail-subject" type="text" maxlength="' + (cfg.magicLinkSubjectMax || 120) + '" value="' + esc(mc.subject) + '" placeholder="' + esc(cfg.magicLinkSubject || '') + '" style="' + field + '">' +
        '<div style="font-size:11px;color:' + t.ink2 + ';line-height:1.5;margin:6px 0 14px">Précédé de « [' + esc(cfg.clubName || 'nom du club') + '] » dans la boîte du joueur. Vide : objet par défaut.</div>' +
        '<div style="font-size:10px;color:' + t.ink2 + ';font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px">Message</div>' +
        '<textarea data-input="mail-message" rows="5" maxlength="2000" aria-label="Message du mail" style="' + field + ';resize:vertical">' + esc(mc.message) + '</textarea>' +
        '<div style="font-size:11px;color:' + t.ink2 + ';line-height:1.5;margin:6px 0 12px">Affiché après « Salut {prénom} 👋 », avant la liste des journées et le bouton. Vide : texte par défaut.</div>' +
        (mc.error ? '<div style="font-size:12px;color:' + C.err + ';background:' + C.errSoft + ';border-radius:8px;padding:8px 10px;margin-bottom:12px">' + esc(mc.error) + '</div>' : '') +
        '<div style="display:flex;gap:8px">' +
          '<button data-action="mail-compose-close" style="' + btn + ';border:1px solid ' + t.bord + ';background:transparent;color:' + t.ink + '">Annuler</button>' +
          '<button data-action="mail-compose-send"' + (canSend ? '' : ' disabled') + ' style="' + btn + ';border:none;background:' + C.pri + ';color:white;opacity:' + (canSend ? '1' : '0.6') + '">' + (S.bulkSending ? 'Envoi…' : 'Envoyer') + '</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function sendMagicLinks() {
    var mc = S.mailCompose;
    var ids = Object.keys(S.bulkSelected).map(Number).filter(Boolean);
    if (!mc || !ids.length || S.bulkSending) return;
    setState({ bulkSending: true, mailCompose: Object.assign({}, mc, { error: null }) });
    apiFetch('/magic-links/generate', {
      method: 'POST',
      body: JSON.stringify({ player_ids: ids, season: cfg.season || '', phase: mc.phase, subject: mc.subject, message: mc.message })
    }).then(function (res) {
      setState({
        bulkSending: false, bulkMode: false, bulkSelected: {}, mailCompose: null,
        bulkResult: res.results || [], bulkPhase: res.phase || mc.phase, bulkExpiresOn: res.expires_on || ''
      });
    }).catch(function (err) {
      setState({ bulkSending: false, mailCompose: S.mailCompose ? Object.assign({}, S.mailCompose, { error: apiErrorMessage(err) }) : null });
    });
  }

  function wipePlayerPermanently(id) {
    apiFetch('/players/' + id + '/permanent', { method: 'DELETE' }).then(function () {
      S.players = S.players.filter(function (p) { return String(p.id) !== String(id); });
      var patch = { wipeConfirm: null };
      if (S.screen === 'player' && String(S.playerId) === String(id)) {
        patch.screen = 'joueurs';
        patch.tab = 'joueurs';
      }
      setState(patch);
      loadAll().then(function () {
        if (S.screen === 'journee') loadCompositions();
      });
    }).catch(function (err) {
      setState({ wipeConfirm: null });
      alert('Erreur : ' + err.message);
    });
  }

  // ═══════════════════════════════════════════
  // PARTAGE DES COMPOS — image de toutes les équipes de la journée
  // ═══════════════════════════════════════════
  /**
   * Rassemble ce que montre l'image. La vue Journée ne charge le brûlage et la
   * validation que de l'équipe affichée : ici, on les charge pour chacune.
   * Un chargement en échec (hors ligne sans cache) donne null, que l'image
   * signale « non vérifié » plutôt que de l'omettre.
   */
  function loadShareInput(phase, round) {
    var orNull = function (p) { return p.then(null, function () { return null; }); };
    var codes = S.teams.map(function (tm) { return tm.code || tm.id || ''; });
    var compos = apiFetch('/compositions?season=' + encodeURIComponent(cfg.season || '') + '&phase=' + phase + '&round=' + round)
      .catch(function (err) {
        // Pas de réseau ni de cache : les compos à l'écran sont celles de cette journée.
        if (round === S.journeeN && phase === S.phase + 1) return S.compositions;
        throw err;
      });

    return Promise.all([
      compos,
      orNull(fetchForfeits(phase)),
      Promise.all(codes.map(function (code) {
        var key = burnageKey(code, round);
        return Promise.all([
          S.validations[key] !== undefined ? S.validations[key] : orNull(fetchValidation(code, round)),
          S.burnage[key] ? S.burnage[key] : orNull(fetchBurnage(code, round))
        ]);
      }))
    ]).then(function (res) {
      var contexts = {};
      codes.forEach(function (code, i) { contexts[code] = { validated: res[2][i][0], burnage: res[2][i][1] }; });
      var forfeits = null;
      if (res[1]) {
        forfeits = {};
        codes.forEach(function (code) { if (res[1][burnageKey(code, round)]) forfeits[code] = true; });
      }
      var j = S.journees.find(function (x) { return x.n === round; });
      return {
        clubName: cfg.clubName, phase: phase, round: round, date: j ? j.date : '', fin: j ? j.fin : '', hasFin: !!(j && j.fin), generatedAt: new Date(),
        teams: S.teams, compositions: res[0] || [], players: S.players, availabilities: S.availabilities,
        squads: S.squads, contexts: contexts, forfeits: forfeits, burnLabels: BURN_LABELS
      };
    });
  }

  // Incrémenté à chaque ouverture / fermeture : une génération qui revient
  // après qu'on a fermé ou relancé la modale est ignorée.
  var shareSeq = 0;

  function openShare() {
    var lib = w.TTPShareImage;
    if (!lib) return;
    var seq = ++shareSeq;
    var phase = S.phase + 1, round = S.journeeN;
    setState({ share: { loading: true } });

    loadShareInput(phase, round).then(function (input) {
      var canvas = lib.paint(d.createElement('canvas'), lib.buildModel(input), w.devicePixelRatio);
      return new Promise(function (resolve, reject) {
        canvas.toBlob(function (blob) { if (blob) resolve(blob); else reject(new Error('image vide')); }, 'image/png');
      });
    }).then(function (blob) {
      if (seq !== shareSeq) return;
      var name = 'compos-phase' + phase + '-j' + round + '.png';
      var file = new File([blob], name, { type: 'image/png' });
      var canShare = false;
      try { canShare = !!(navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) {}
      // Lien vers la journée, joint au partage : un lien dessiné dans l'image ne serait pas cliquable.
      var link = w.location.href.split('#')[0] + screenToHash({ screen: 'journee', journeeN: round });
      setState({ share: { url: URL.createObjectURL(blob), file: file, name: name, canShare: canShare, title: 'Compos J' + round, link: link } });
    }).catch(function (err) {
      if (seq !== shareSeq) return;
      setState({ share: { error: (err && err.message) || String(err) } });
    });
  }

  // Le partage part d'un second tap, dans la modale : iOS exige un geste
  // utilisateur récent pour navigator.share, et les chargements l'ont consommé.
  function sendShare() {
    var sh = S.share;
    if (!sh || !sh.file) return;
    navigator.share({ files: [sh.file], title: sh.title, text: sh.title + ' : ' + sh.link }).catch(function (err) {
      if (err && err.name === 'AbortError') return; // partage annulé
      alert('Partage impossible : ' + (err && err.message) + '\nUtilisez « Télécharger ».');
    });
  }

  // Sans partage natif (ordinateur, « Télécharger »), le lien suit l'image par
  // copier-coller. Presse-papiers refusé : le lien reste sélectionné à l'écran.
  function copyShareLink() {
    var sh = S.share;
    if (!sh || !sh.link) return;
    var selectLink = function () {
      var input = root.querySelector('[data-share-link]');
      if (input) input.select();
    };
    if (!navigator.clipboard) { selectLink(); return; }
    navigator.clipboard.writeText(sh.link).then(function () {
      if (S.share === sh) setState({ share: Object.assign({}, sh, { copied: true }) });
    }, selectLink);
  }

  function closeShare() {
    shareSeq++;
    if (S.share && S.share.url) URL.revokeObjectURL(S.share.url);
    setState({ share: null });
  }

  function restorePlayer(id) {
    apiFetch('/players/' + id + '/restore', { method: 'POST' }).then(function (updated) {
      S.players = S.players.map(function (p) { return String(p.id) === String(id) ? updated : p; });
      render();
    }).catch(function (err) {
      alert('Erreur : ' + err.message);
    });
  }

  function handleClick(e) {
    var el = e.target.closest('[data-action]');
    if (!el || el.tagName === 'A') return;
    var a = el.dataset.action;
    var v = el.dataset.value;
    switch (a) {
      case 'tab':          goTab(v); break;
      case 'journee':      setState({ journeeN: parseInt(v), screen: 'journee', tab: 'journees' }); loadCompositions(); break;
      case 'goto-phase-journee':
        var targetPhase = parseInt(el.dataset.phase);
        var targetJournee = parseInt(el.dataset.journee);
        S.phase = targetPhase;
        S.journees = buildJournees();
        setState({ journeeN: targetJournee, screen: 'journee', tab: 'journees' });
        loadCompositions();
        break;
      case 'player':       if (!S.picker) setState({ playerId: parseInt(v), screen: 'player' }); break;
      case 'back':         goBack(); break;
      case 'goto':         setState({ screen: el.dataset.screen, tab: el.dataset.tab || el.dataset.screen }); break;
      case 'pwa-install':
        if (S.pwaPrompt) {
          S.pwaPrompt.prompt();
          S.pwaPrompt.userChoice.then(function () { setState({ pwaPrompt: null, pwaDismissed: true }); });
        }
        break;
      case 'pwa-dismiss':
        localStorage.setItem('ttp-pwa-dismissed', '1');
        setState({ pwaDismissed: true });
        break;
      case 'phase':        var newPhase = parseInt(v); setState({ phase: newPhase, journees: buildJournees(newPhase) }); break;
      case 'team-tab':
        setState({ activeTeamI: parseInt(v), journeeView: 'team' });
        loadBurnageContext(currentTeamCode(), S.journeeN);
        break;
      case 'filter':       setState({ playerFilter: v }); break;
      case 'toggle-dark':  setState({ dark: !S.dark }); break;
      case 'sync':         syncPlayers(); break;
      case 'slot-open':    setState({ picker: { teamCode: el.dataset.team, slotNum: parseInt(el.dataset.slot) }, pickerQ: '' }); break;
      case 'slot-assign':  if (S.picker) assignSlot(S.picker.teamCode, S.picker.slotNum, parseInt(el.dataset.playerId)); break;
      case 'slot-remove':  e.stopPropagation(); removeSlot(el.dataset.team, parseInt(el.dataset.slot)); break;
      case 'slot-captain': setRoundCaptain(el.dataset.team, parseInt(el.dataset.playerId)); break;
      case 'round-validate':   validateTeamRound(el.dataset.team, parseInt(el.dataset.round)); break;
      case 'round-unvalidate': unvalidateTeamRound(el.dataset.team, parseInt(el.dataset.round)); break;
      case 'round-forfeit':        setForfeit(el.dataset.team, parseInt(el.dataset.round), true); break;
      case 'round-forfeit-cancel': setForfeit(el.dataset.team, parseInt(el.dataset.round), false); break;
      case 'picker-close': setState({ picker: null, pickerQ: '' }); break;
      case 'picker-clear':      S.pickerQ = ''; render(); break;
      case 'squad-picker-open':
        squadPickerOpen(el.dataset.team); break;
      case 'squad-picker-close':
        squadPickerClose(); break;
      case 'squad-add':
        squadAdd(el.dataset.team, parseInt(el.dataset.playerId)); break;
      case 'squad-remove':
        squadRemove(el.dataset.team, parseInt(el.dataset.playerId)); break;
      case 'squad-captain':
        squadCaptain(el.dataset.team, parseInt(el.dataset.playerId)); break;
      case 'squad-ventilate':
        squadVentilate(); break;
      case 'avail-toggle':
        toggleAvailability(parseInt(el.dataset.playerId), parseInt(el.dataset.phase), parseInt(el.dataset.round), parseInt(el.dataset.jour) === 2 ? 2 : 1);
        break;
      case 'player-edit-open':
        var ep = getPlayer(S.playerId);
        if (ep) setState({ playerEdit: true, editPhone: ep.phone || '', editEmail: ep.email || '', editNotes: ep.notes || '', editSaving: false });
        break;
      case 'comment-tab':        selectCommentTab(v); break;
      case 'player-edit-cancel': setState({ playerEdit: false }); break;
      case 'player-edit-save':   savePlayerEdit(); break;
      case 'player-delete-open':    e.stopPropagation(); setState({ deleteConfirm: parseInt(v) }); break;
      case 'player-delete-cancel':  setState({ deleteConfirm: null }); break;
      case 'player-wipe-open':      e.stopPropagation(); setState({ wipeConfirm: parseInt(v) }); break;
      case 'player-wipe-cancel':    setState({ wipeConfirm: null }); break;
      case 'player-wipe-confirm':   if (S.wipeConfirm) wipePlayerPermanently(S.wipeConfirm); break;
      case 'player-delete-confirm': if (S.deleteConfirm) deletePlayer(S.deleteConfirm); break;
      case 'player-restore':        e.stopPropagation(); restorePlayer(parseInt(v)); break;
      case 'bulk-mode-toggle':
        setState({ bulkMode: !S.bulkMode, bulkSelected: {} });
        break;
      case 'bulk-toggle':
        var bid = String(v);
        var sel = Object.assign({}, S.bulkSelected);
        if (sel[bid]) delete sel[bid]; else sel[bid] = true;
        setState({ bulkSelected: sel });
        break;
      case 'bulk-select-all':
        var visible = filteredPlayers().map(function (p) { return String(p.id); });
        var allSel  = visible.length > 0 && visible.every(function (id) { return S.bulkSelected[id]; });
        if (allSel) {
          setState({ bulkSelected: {} });
        } else {
          var next = {};
          visible.forEach(function (id) { next[id] = true; });
          setState({ bulkSelected: next });
        }
        break;
      case 'bulk-generate':      openMailCompose(); break;
      case 'mail-compose-close': if (!S.bulkSending) setState({ mailCompose: null }); break;
      case 'mail-compose-phase': setState({ mailCompose: Object.assign({}, S.mailCompose, { phase: parseInt(v, 10), error: null }) }); break;
      case 'mail-compose-reset': setState({ mailCompose: Object.assign({}, S.mailCompose, { subject: cfg.magicLinkSubject || '', message: cfg.magicLinkMessage || '' }) }); break;
      case 'mail-compose-send':  sendMagicLinks(); break;
      case 'bulk-result-close':  setState({ bulkResult: null }); break;
      case 'dispos-open':           setState({ journeeView: 'dispos' }); loadBurnageContext(currentTeamCode(), S.journeeN); break;
      case 'overview-open':         setState({ journeeView: 'overview' }); loadBurnageContext(currentTeamCode(), S.journeeN); break;
      case 'dispos-search-clear':   setState({ disposQ: '' }); break;
      case 'dispos-unavail-toggle': setState({ disposUnavailOpen: !S.disposUnavailOpen }); break;
      case 'rules-open':         setState({ rulesOpen: true }); break;
      case 'rules-close':        setState({ rulesOpen: false, rulesDetail: {} }); break;
      case 'rule-detail':
        var rd = Object.assign({}, S.rulesDetail); rd[v] = !rd[v];
        setState({ rulesDetail: rd }); break;
      case 'share-open':         openShare(); break;
      case 'share-send':         sendShare(); break;
      case 'share-copy-link':    copyShareLink(); break;
      case 'share-close':        closeShare(); break;
      case 'sms-edit':           openSmsEdit(v); break;
      case 'audit-open':
        openAudit(el.dataset.round ? { team: el.dataset.team, phase: parseInt(el.dataset.phase), round: parseInt(el.dataset.round) } : null);
        break;
      case 'audit-round-clear':  S.auditFilter.phase = 0; S.auditFilter.round = 0; render(); break;
      case 'sms-edit-save':      saveSmsEdit(); break;
      case 'sms-edit-reset':     resetSmsEdit(); break;
      case 'sms-edit-close':     setState({ smsEdit: null }); break;
    }
  }

  // ═══════════════════════════════════════════
  // ROUTING — hash-based
  // ═══════════════════════════════════════════
  function screenToHash(s) {
    if (s.screen === 'journee')  return '#journee/' + s.journeeN;
    if (s.screen === 'player')   return '#joueur/'  + s.playerId;
    if (s.screen === 'joueurs')  return '#joueurs';
    if (s.screen === 'squads')   return '#squads';
    if (s.screen === 'reglages') return '#reglages';
    if (s.screen === 'historique') return '#historique';
    return '#';
  }

  function hashToState(hash) {
    var h = (hash || '').replace(/^#\/?/, '');
    if (!h || h === 'dashboard') return { screen: 'dashboard', tab: 'dashboard' };
    if (h === 'joueurs')  return { screen: 'joueurs',  tab: 'joueurs' };
    if (h === 'squads')   return { screen: 'squads',   tab: 'squads' };
    if (h === 'reglages') return { screen: 'reglages', tab: 'reglages' };
    if (h === 'historique') return cfg.canViewAuditLog ? { screen: 'historique', tab: 'reglages' } : { screen: 'reglages', tab: 'reglages' };
    var m = h.match(/^journee\/(\d+)$/);
    if (m) return { screen: 'journee', tab: 'journees', journeeN: parseInt(m[1]) };
    m = h.match(/^joueur\/(\d+)$/);
    if (m) return { screen: 'player', tab: 'joueurs', playerId: parseInt(m[1]) };
    return { screen: 'dashboard', tab: 'dashboard' };
  }

  function pushHash(s) {
    var hash = screenToHash(s);
    if (w.location.hash === hash) return;
    // Quitter le choix d'un joueur par un onglet consomme son entrée d'historique.
    if (history.state && history.state.squadPicker) history.replaceState({ from: '#squads' }, '', hash);
    else history.pushState({ from: w.location.hash || '#' }, '', hash);
  }

  function goTab(id) {
    if (id === 'squads' && S.squadPickerTeam) { squadPickerClose(); return; }
    var map = { dashboard: 'dashboard', journees: 'journee', joueurs: 'joueurs', squads: 'squads', reglages: 'reglages' };
    setState({ tab: id, screen: map[id] || id, squadPickerTeam: null, squadPickerQ: '' });
    if (id === 'journees') { loadCompositions(); }
    if (id === 'squads')   { loadSquads(); }
  }

  function goBack() {
    if (S.squadPickerTeam) { squadPickerClose(); return; }
    var target = { screen: 'dashboard', tab: 'dashboard' };
    if (S.screen === 'historique') target = { screen: S.tab === 'journees' ? 'journee' : 'reglages' };
    if (S.screen === 'player')     target = { screen: S.tab === 'joueurs' ? 'joueurs' : 'journee' };
    // Si on en vient, vrai retour : sinon le retour du téléphone ramènerait ici.
    var hash = screenToHash(Object.assign({}, S, target));
    if (history.state && history.state.from === hash) { history.back(); return; }
    returning = true;
    setState(target);
  }

  // ═══════════════════════════════════════════
  // PWA — register service worker
  // ═══════════════════════════════════════════
  function registerSW() {
    if (!('serviceWorker' in navigator) || !cfg.swUrl) return;
    var sw = navigator.serviceWorker;
    var portee = new URL(cfg.swScope || '/', w.location.href).href;
    // Les versions precedentes l'enregistraient sur tout le site (pages
    // d'equipe et jeu de pong compris) : cet enregistrement-la est retire.
    sw.getRegistrations().then(function (regs) {
      regs.forEach(function (r) {
        var worker = r.active || r.waiting || r.installing;
        if (r.scope !== portee && worker && worker.scriptURL.indexOf('ttp_service_worker') !== -1) {
          r.unregister();
        }
      });
    }).catch(function () {}).then(function () {
      return sw.register(cfg.swUrl, { scope: portee });
    }).catch(function () {});
  }

  function initPwa() {
    // Installation desactivee en admin : pas de banniere. La banniere iOS est
    // detectee a l'UA, elle s'afficherait sinon malgre l'absence de manifest.
    if (!cfg.pwaEnabled) return;

    // Android / Chrome : capture beforeinstallprompt
    w.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      setState({ pwaPrompt: e });
    });
    // iOS Safari : pas d'événement natif, on détecte l'UA
    var isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    var isStandalone = w.navigator.standalone === true;
    if (isIos && !isStandalone) {
      setState({ pwaIos: true });
    }
  }

  // ═══════════════════════════════════════════
  // INIT
  // ═══════════════════════════════════════════
  function applyHash() {
    var parsed = hashToState(w.location.hash);
    // Une fiche quittée en cours de modification ne doit pas rouvrir la suivante en saisie.
    Object.assign(S, parsed, { squadPickerTeam: null, squadPickerQ: '', playerEdit: false });
    returning = true;
    if (parsed.screen === 'journee') { loadCompositions(); }
    if (parsed.screen === 'historique' && !S.audit) { loadAudit(); return; }
    render();
  }

  function init() {
    root = d.getElementById('ttp-app');
    if (!root) return;

    w.addEventListener('online',  function () { setState({ offline: false }); });
    w.addEventListener('offline', function () { setState({ offline: true });  });

    // Restore state from URL hash (deep link / browser back-forward)
    w.addEventListener('popstate', applyHash);

    // Apply hash from URL on first load
    var initial = hashToState(w.location.hash);
    Object.assign(S, initial);
    // Ensure the initial URL reflects the canonical hash
    history.replaceState(null, '', screenToHash(S));

    render();          // show loading spinner immediately
    // After data loads, re-apply hash (player detail needs players in S)
    loadAll().then(function () {
      var h = hashToState(w.location.hash);
      if (h.screen !== 'dashboard') { Object.assign(S, h); render(); }
      if (h.screen === 'journee') { loadCompositions(); }
      if (h.screen === 'historique') { loadAudit(); }
    });
    registerSW();
    initPwa();
  }

  if (d.readyState === 'loading') {
    d.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})(window, document);
