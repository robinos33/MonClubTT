/* TT Team Planner — page joueur "lien magique"
 * Vanilla JS, isolé de app.js (la vraie app coach) : ce script ne connaît
 * que le token du lien, jamais la liste des joueurs.
 */
(function (w, d) {
  'use strict';

  var cfg   = w.TTPMagicConfig || {};
  var API   = cfg.apiBase || '/wp-json/monclubtt-equipes/v1';
  var TOKEN = cfg.token || '';
  var ROOT  = d.getElementById('ttp-magic-app');

  var STATUSES = [
    ['available',   '✅', 'Dispo',     '#16a34a'],
    ['unavailable', '🚫', 'Indispo',   '#dc2626'],
    ['uncertain',   '❓', 'Incertain', '#d97706']
  ];
  var ROUNDS_PER_PHASE = 7;

  var state = { player: null, club: '', season: '', phase: 0, dates: [[], []], fins: [[], []], avail: {}, saving: {}, error: null,
    message: '', messageSaved: '', messageMax: 1000, messageSaving: false, messageNote: '' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // jour 2 : le 2e jour d'une journée sur le week-end.
  function key(phase, round, jour) { return phase + '_' + round + (jour === 2 ? '_2' : ''); }

  // « sam. 19 sept. », « sam. 19 – dim. 20 sept. » pour une journée sur le week-end.
  function dayLabel(date, fin) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || '');
    if (!m) return date || '';
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    var full = { weekday: 'short', day: 'numeric', month: 'short' };
    var f = fin && fin > date ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(fin) : null;
    if (!f) return d.toLocaleDateString('fr-FR', full);
    var e = new Date(+f[1], +f[2] - 1, +f[3]);
    var first = d.getMonth() === e.getMonth()
      ? d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })
      : d.toLocaleDateString('fr-FR', full);
    return first + '\u00a0– ' + e.toLocaleDateString('fr-FR', full);
  }

  function apiFetch(path, opts) {
    return fetch(API + path, Object.assign({ headers: { 'Content-Type': 'application/json' } }, opts || {}))
      .then(function (r) {
        if (!r.ok) return r.text().then(function (t) { throw new Error(t); });
        return r.json();
      });
  }

  function load() {
    apiFetch('/magic-links/' + TOKEN).then(function (data) {
      state.player = data.player;
      state.club   = data.club_name || '';
      state.season = data.season || '';
      state.phase  = data.phase === 1 || data.phase === 2 ? data.phase : 0;
      state.dates  = data.journee_dates || [[], []];
      state.fins   = data.journee_dates_fin || [[], []];
      state.message = state.messageSaved = data.player_message || '';
      state.messageMax = data.message_max_length || state.messageMax;
      (data.availabilities || []).forEach(function (a) {
        state.avail[key(a.phase, a.round)] = a.status;
        state.avail[key(a.phase, a.round, 2)] = a.status_fin || 'unknown';
      });
      render();
    }).catch(function () {
      state.error = 'Ce lien est invalide ou a expiré.';
      render();
    });
  }

  function setStatus(phase, round, status, jour) {
    var k = key(phase, round, jour);
    if (state.saving[k]) return;
    state.saving[k] = true;
    render();

    apiFetch('/magic-links/' + TOKEN + '/availability', {
      method: 'POST',
      body: JSON.stringify({ phase: phase, round: round, status: status, comment: '', jour: jour })
    }).then(function () {
      state.avail[k] = status;
      state.saving[k] = false;
      render();
    }).catch(function () {
      state.saving[k] = false;
      state.error = 'Enregistrement impossible, réessaie.';
      render();
    });
  }

  function saveMessage() {
    if (state.messageSaving) return;
    var sent = state.message;
    state.messageSaving = true;
    state.messageNote = '';
    render();

    apiFetch('/magic-links/' + TOKEN + '/message', {
      method: 'POST',
      body: JSON.stringify({ message: sent })
    }).then(function (res) {
      state.messageSaved = res.player_message || '';
      // Texte repris pendant l'envoi : on garde la saisie, encore à envoyer.
      if (state.message === sent) state.message = state.messageSaved;
      state.messageSaving = false;
      state.messageNote = state.messageSaved ? 'Message envoyé ✓' : 'Message effacé ✓';
      render();
    }).catch(function () {
      state.messageSaving = false;
      state.messageNote = 'Envoi impossible, réessaie.';
      render();
    });
  }

  function messageDirty() { return state.message.trim() !== state.messageSaved.trim(); }

  function messageLabel() {
    if (state.messageSaving) return 'Envoi…';
    if (state.messageSaved && !state.message.trim()) return 'Effacer mon message';
    return state.messageSaved ? 'Mettre à jour mon message' : 'Envoyer mon message';
  }

  function renderMessage() {
    var off = state.messageSaving || !messageDirty();
    return '<div style="margin-bottom:22px">' +
      '<label for="ttp-message" style="display:block;font-size:14px;font-weight:700;color:#1e293b;margin-bottom:4px">Message à la commission équipes</label>' +
      '<div id="ttp-message-help" style="font-size:12px;color:#64748b;line-height:1.5;margin-bottom:8px">Facultatif : une contrainte, une préférence, une date de retour… Seule la commission équipes le lit.</div>' +
      '<textarea id="ttp-message" rows="4" maxlength="' + state.messageMax + '" aria-describedby="ttp-message-help" style="width:100%;padding:10px 12px;border:1px solid #94a3b8;border-radius:8px;background:#fff;color:#1e293b;font-family:inherit;font-size:16px;line-height:1.4;resize:vertical">' + esc(state.message) + '</textarea>' +
      '<button data-message-save' + (off ? ' disabled' : '') + ' style="width:100%;margin-top:8px;padding:12px;border:none;border-radius:8px;background:#2563eb;color:#fff;font-size:14px;font-weight:700;opacity:' + (off ? '0.5' : '1') + ';cursor:' + (off ? 'default' : 'pointer') + '">' + messageLabel() + '</button>' +
      '<div data-message-note role="status" style="font-size:12px;color:#475569;margin-top:8px;min-height:18px;text-align:center">' + esc(state.messageNote) + '</div>' +
    '</div>';
  }

  function buttons(phase, round, jour, label) {
    var k       = key(phase, round, jour);
    var current = state.avail[k] || 'unknown';
    var saving  = !!state.saving[k];

    var btns = STATUSES.map(function (s) {
      var active = current === s[0];
      return '<button data-phase="' + phase + '" data-round="' + round + '" data-jour="' + jour + '" data-status="' + s[0] + '"' +
        (saving ? ' disabled' : '') +
        (label ? ' aria-label="' + esc(label + ' : ' + s[2]) + '"' : '') +
        ' style="flex:1;padding:10px 4px;border-radius:8px;border:' + (active ? '2px solid ' + s[3] : '1px solid #e2e8f0') +
        ';background:' + (active ? s[3] + '1a' : '#fff') + ';color:' + (active ? s[3] : '#64748b') +
        ';font-size:12px;font-weight:600;cursor:' + (saving ? 'default' : 'pointer') + '">' + s[1] + ' ' + s[2] + '</button>';
    }).join('');

    return (label ? '<div style="font-size:11px;color:#94a3b8;margin-bottom:4px">' + esc(label) + '</div>' : '') +
      '<div style="display:flex;gap:6px">' + btns + '</div>';
  }

  function renderPhase(phase) {
    var dates = state.dates[phase - 1] || [];
    var fins  = state.fins[phase - 1] || [];
    var rows  = '';

    for (var r = 1; r <= ROUNDS_PER_PHASE; r++) {
      var date = dates[r - 1] || '';
      var fin  = date && fins[r - 1] && fins[r - 1] > date ? fins[r - 1] : '';

      rows += '<div style="margin-bottom:' + (fin ? '14px' : '10px') + '">' +
        '<div style="font-size:12px;color:#64748b;margin-bottom:6px;font-weight:600">J' + r + (date ? ' · ' + esc(dayLabel(date, fin)) : '') + '</div>';
      if (fin) {
        // Journée sur le week-end : une réponse par jour.
        rows += buttons(phase, r, 1, dayLabel(date, '')) + '<div style="height:6px"></div>' + buttons(phase, r, 2, dayLabel(fin, ''));
      } else {
        rows += buttons(phase, r, 1, '');
      }
      rows += '</div>';
    }

    return '<div style="margin-bottom:22px">' +
      '<div style="font-size:12px;font-weight:700;color:#1e293b;margin-bottom:10px;text-transform:uppercase;letter-spacing:0.5px">Phase ' + phase + '</div>' +
      rows +
    '</div>';
  }

  function render() {
    if (!state.player) {
      ROOT.innerHTML = '<div style="max-width:420px;margin:15vh auto 0;padding:24px;text-align:center;font-size:13px;color:' +
        (state.error ? '#b91c1c' : '#94a3b8') + '">' + esc(state.error || 'Chargement…') + '</div>';
      return;
    }

    var h = '<div style="max-width:480px;margin:0 auto;padding:24px 16px 60px">';
    h += '<div style="font-size:20px;font-weight:800;color:#1e293b;margin-bottom:2px">Bonjour ' + esc(state.player.first_name) + ' 👋</div>';
    h += '<div style="font-size:13px;color:#64748b;margin-bottom:22px;line-height:1.5">' +
      esc(state.club) + ' · saison ' + esc(state.season) + (state.phase ? ' · phase ' + state.phase : '') + '<br>Indique tes disponibilités pour chaque journée.</div>';

    if (state.error) {
      h += '<div style="background:#fee2e2;color:#b91c1c;padding:10px 12px;border-radius:8px;font-size:12px;margin-bottom:18px">' + esc(state.error) + '</div>';
    }

    // Lien envoyé pour une phase : elle seule. Ancien lien (phase 0) : les deux.
    h += state.phase ? renderPhase(state.phase) : renderPhase(1) + renderPhase(2);
    h += renderMessage();
    h += '</div>';

    // innerHTML recrée le champ : une dispo enregistrée pendant la saisie ne doit pas la couper.
    var prev = d.activeElement && d.activeElement.id === 'ttp-message' ? d.activeElement : null;
    var from = prev ? prev.selectionStart : 0;
    var to   = prev ? prev.selectionEnd : 0;
    ROOT.innerHTML = h;
    if (prev) {
      var field = d.getElementById('ttp-message');
      field.focus({ preventScroll: true });
      field.setSelectionRange(from, to);
    }
  }

  // Saisie sans re-rendu : seul le bouton suit.
  ROOT.addEventListener('input', function (e) {
    if (e.target.id !== 'ttp-message') return;
    state.message = e.target.value;
    state.messageNote = '';
    ROOT.querySelector('[data-message-note]').textContent = '';
    var btn = ROOT.querySelector('[data-message-save]');
    var off = state.messageSaving || !messageDirty();
    btn.disabled = off;
    btn.style.opacity = off ? '0.5' : '1';
    btn.style.cursor = off ? 'default' : 'pointer';
    btn.textContent = messageLabel();
  });

  ROOT.addEventListener('click', function (e) {
    if (e.target.closest('[data-message-save]')) { saveMessage(); return; }
    var el = e.target.closest('button[data-status]');
    if (!el) return;
    setStatus(parseInt(el.dataset.phase, 10), parseInt(el.dataset.round, 10), el.dataset.status, el.dataset.jour === '2' ? 2 : 1);
  });

  load();
})(window, document);
