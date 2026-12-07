/* Réglages › Équipes & journées : un calendrier par journée, qui choisit un
 * jour ou une plage (samedi puis dimanche). Il remplit les deux champs date
 * du formulaire (1er jour, 2e jour), qu'il cache ; sans flatpickr, ces champs
 * restent affichés et se saisissent à la main.
 */
(function (w, d) {
  'use strict';

  if (typeof w.flatpickr !== 'function') return;

  var txt = w.MonClubTTDates || {};
  var fr = w.flatpickr.l10ns && w.flatpickr.l10ns.fr;

  function iso(date) {
    return date.getFullYear() + '-' +
      String(date.getMonth() + 1).padStart(2, '0') + '-' +
      String(date.getDate()).padStart(2, '0');
  }

  // « sam. 19 sept. 2026 », « sam. 19 – dim. 20 sept. 2026 »,
  // « sam. 31 oct. – dim. 1 nov. 2026 ».
  function label(dates) {
    if (!dates.length) return '';
    var full = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' };
    var a = dates[0];
    var b = dates[1];
    if (!b || iso(a) === iso(b)) return a.toLocaleDateString('fr-FR', full);
    var first = a.getFullYear() !== b.getFullYear() ? full
      : a.getMonth() !== b.getMonth() ? { weekday: 'short', day: 'numeric', month: 'short' }
      : { weekday: 'short', day: 'numeric' };
    return a.toLocaleDateString('fr-FR', first) + ' – ' + b.toLocaleDateString('fr-FR', full);
  }

  d.querySelectorAll('.monclubtt-ge-natif').forEach(function (el) { el.style.display = 'none'; });

  d.querySelectorAll('tr.monclubtt-ge-journee').forEach(function (row, i) {
    var debut = row.querySelector('.monclubtt-ge-date-debut');
    var fin = row.querySelector('.monclubtt-ge-date-fin');
    if (!debut || !fin) return;

    var round = (i % 7) + 1;
    var td = d.createElement('td');
    td.style.whiteSpace = 'nowrap';
    var field = d.createElement('input');
    field.type = 'text';
    field.readOnly = true;
    field.className = 'regular-text';
    field.style.width = '260px';
    // En lecture seule, WordPress grise le champ : il doit rester cliquable à l'œil.
    field.style.background = '#fff';
    field.style.cursor = 'pointer';
    field.placeholder = txt.placeholder || '';
    field.setAttribute('aria-label', (txt.libelle || 'J%d').replace('%d', round));
    // Le libellé J1… pointe sur le nouveau champ, plus sur le champ caché.
    var lbl = row.querySelector('label');
    field.id = debut.id + '_plage';
    if (lbl) lbl.setAttribute('for', field.id);

    var clear = d.createElement('button');
    clear.type = 'button';
    clear.className = 'button-link';
    clear.style.marginLeft = '8px';
    clear.textContent = txt.effacer || 'Effacer';

    td.appendChild(field);
    td.appendChild(clear);
    row.appendChild(td);

    function sync(dates) {
      debut.value = dates[0] ? iso(dates[0]) : '';
      fin.value = dates[1] && iso(dates[1]) !== iso(dates[0]) ? iso(dates[1]) : '';
      field.value = label(dates);
      clear.hidden = !dates.length;
    }

    var picker = w.flatpickr(field, {
      mode: 'range',
      locale: fr || 'default',
      dateFormat: 'Y-m-d',
      disableMobile: true,
      defaultDate: [debut.value, fin.value].filter(Boolean),
      onReady: function (sel) { sync(sel); },
      onChange: function (sel) { sync(sel); },
      // Fermé sur un seul jour, flatpickr réécrit le champ après onClose :
      // on remet le libellé ensuite.
      onClose: function (sel) { setTimeout(function () { sync(sel); }, 0); }
    });

    clear.addEventListener('click', function () {
      picker.clear();
      sync([]);
    });
  });
})(window, document);
