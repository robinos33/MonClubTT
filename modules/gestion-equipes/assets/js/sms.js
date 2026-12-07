/* TT Team Planner — SMS pré-rédigés
 * Vanilla JS · Aucune dépendance · Pur : modèle et valeurs in, texte out
 *
 * Exposé sur window.TTPSms. Utilisé par app.js : relance de dispo (vue
 * Joueurs, fiche joueur), confirmation de compo (vue Journée) et aperçu de
 * la modale d'édition des modèles (Réglages).
 */
(function (w) {
  'use strict';

  var VARIABLES = ['prenom', 'nom', 'equipe', 'journee', 'date'];

  // Repli si l'option est vide : les défauts d'Activator, sans la signature.
  var DEFAULTS = {
    availability: 'Bonjour {prenom}, es-tu disponible pour la J{journee} ({date}) ? Merci de répondre.',
    confirmation: 'Bonjour {prenom}, tu joues en {equipe} pour la J{journee} le {date}. À bientôt !'
  };

  // Chaque occurrence est remplacée : un modèle peut citer deux fois {prenom}.
  // Une variable inconnue reste telle quelle, pour que l'aperçu la montre.
  function body(template, values) {
    values = values || {};
    return String(template || '').replace(/\{(\w+)\}/g, function (match, name) {
      if (VARIABLES.indexOf(name) === -1) return match;
      var v = values[name];
      return v === undefined || v === null ? '' : String(v);
    });
  }

  // « samedi 8 novembre » : la date ISO des réglages se lit mal dans un SMS.
  // Une valeur qui n'est pas une date ISO passe telle quelle.
  // Avec un 2e jour (journée sur le week-end) : « samedi 8 et dimanche
  // 9 novembre », « samedi 31 octobre et dimanche 1 novembre ».
  function formatDate(iso, fin) {
    var d = parse(iso);
    if (!d) return iso || '';
    var long = { weekday: 'long', day: 'numeric', month: 'long' };
    var f = fin && fin > iso ? parse(fin) : null;
    if (!f) return d.toLocaleDateString('fr-FR', long);
    var first = d.getMonth() === f.getMonth()
      ? d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' })
      : d.toLocaleDateString('fr-FR', long);
    return first + ' et ' + f.toLocaleDateString('fr-FR', long);
  }

  function parse(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }

  function href(phone, text) {
    return 'sms:' + String(phone || '').replace(/\s/g, '') + '?body=' + encodeURIComponent(text);
  }

  w.TTPSms = { body: body, href: href, formatDate: formatDate, VARIABLES: VARIABLES, DEFAULTS: DEFAULTS };
})(window);
