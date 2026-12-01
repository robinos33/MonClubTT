#!/bin/sh
# Captures d'écran du README (docs/captures/) : WordPress jetable sous Docker, FFTT fictive
# (mu-plugins/fftt-fictif.php), scènes jouées par mu-plugins/capture.php, Chrome headless.
# Prérequis : Docker, Google Chrome, ImageMagick (magick).
#   ./demo/captures/captures.sh          monte le site, capture, détruit le site
#   GARDER=1 ./demo/captures/captures.sh garde le site sur http://localhost:8089 (admin / admin)
set -e
cd "$(dirname "$0")"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
URL=http://localhost:8089
OUT=../../docs/captures

if ! curl -s -o /dev/null "$URL/joueurs/"; then
  docker compose up -d
  until curl -s -o /dev/null "$URL/wp-admin/install.php"; do sleep 2; done
  docker compose run --rm cli wp core install --url="$URL" --title="US Pongistes" \
    --admin_user=admin --admin_password=admin --admin_email=demo@example.org --skip-email
  docker compose run --rm cli sh -c 'wp plugin activate mon-club-tt && wp rewrite structure "/%postname%/" \
    && wp eval-file wp-content/plugins/mon-club-tt/demo/captures/seed.php'
fi

PROFIL=$(mktemp -d)
# capture <fichier> <scène> <chemin> [hauteur max] : bloc isolé par mu-plugins/capture.php,
# image rognée autour, coupée à la hauteur max (px de l'image, rendue en x2).
capture() {
  case "$3" in *\?*) SEP='&' ;; *) SEP='?' ;; esac
  # Passage de chauffe : remplit les caches (FFTT fictive, feuilles de match) avant la vraie capture.
  "$CHROME" --headless=new --user-data-dir="$PROFIL" --virtual-time-budget=30000 --window-size=1400,2400 \
    --dump-dom "$URL$3${SEP}capture=$2" >/dev/null 2>&1
  "$CHROME" --headless=new --user-data-dir="$PROFIL" --hide-scrollbars --force-device-scale-factor=2 \
    --virtual-time-budget=30000 --window-size=1400,2400 \
    --screenshot="$PWD/$OUT/$1" "$URL$3${SEP}capture=$2" 2>/dev/null
  magick "$OUT/$1" -fuzz 2% -trim +repage ${4:+-crop x$4+0+0 +repage} -bordercolor '#f3f6fc' -border 40 "$OUT/$1"
  echo "$OUT/$1"
}

mkdir -p "$OUT"
capture equipe.png           feuille          /equipe-1/   1900
capture pong.png             pong-match       /jeu-de-pong/
capture pong-defi.png        pong-defi        /jeu-de-pong/ 1706
capture joueurs.png          joueurs          /joueurs/    2110
capture social-resultats.png social-resultats "/wp-admin/admin.php?page=monclubtt_reseaux_sociaux"
capture social-perfs.png     social-perfs     "/wp-admin/admin.php?page=monclubtt_reseaux_sociaux"
capture social-prog.png      social-prog-mens "/wp-admin/admin.php?page=monclubtt_reseaux_sociaux"
rm -rf "$PROFIL"

[ -n "$GARDER" ] || docker compose down -v
