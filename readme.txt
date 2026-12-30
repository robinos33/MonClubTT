=== Mon Club TT ===
Contributors: robinos33
Tags: table tennis, fftt, club, rankings, results
Requires at least: 6.4
Tested up to: 7.1
Stable tag: 2.24.1
Requires PHP: 8.4
License: GPLv2
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Display your table tennis club's players, teams, and rankings from the official FFTT Smartping API. Not affiliated with or endorsed by the FFTT.

== Description ==

Mon Club TT is an unofficial WordPress plugin that connects to the FFTT (Fédération Française de Tennis de Table) Smartping 2.0 API to display your club's data on your WordPress site.

**Features:**

* **Player list** — sortable table with monthly and annual rating progression badges, filterable by gender
* **Team page** — league standings with your club highlighted, championship results by round
* **Match sheets** — click a result to reveal team composition and set-by-set scores (AJAX, cached 7 days)
* **Top Progression** — animated podium showing the top 3 players by monthly or annual rating gain
* **Manual sync** — synchronise players and teams from the admin panel with real-time API logs
* **Dashboard widget** — quick sync button on the WordPress dashboard
* **Team management** — automatically create or trash WordPress pages per team
* **Club calendar** — season agenda (month or list view, category filters), next date of a series (tournament round, holiday camp…) that moves on by itself, date lists, `.ics` download and calendar subscription. Events are entered in the admin or imported from the season spreadsheet (CSV or JSON)
* **Management committee** — club committee page: the board with each member's role, then the other members with their commissions (photo, name), entered in the admin
* **Shortcode reference** — every shortcode of the plugin listed in the admin, with copy-ready examples and attributes
* **Team management app** — staff web app (installable on phones) for player availability, round-by-round team line-ups, phase squads, FFTT eligibility rules ("brûlage"), pre-written SMS and magic links so players can answer without an account. Imports data from the former TT Team Planner plugin (JSON export or its tables on the same site)
* **Social media** — ready-to-post images (Top Progression, new rating milestones, last championship weekend), turned into a draft post in one click (image as featured image with alt text, caption and data as text), then shared from the editor to Facebook and Instagram (text per network, up to 10 photos, publication history on the post): manual sharing for any account, or automatic publishing through the Meta API for a Facebook Page and an Instagram professional account
* **Developer hooks** — expose cached data to other plugins via `apply_filters`

**Shortcodes:**

* `[monclubtt_joueurs type="MF"]` — display club players (M, F, or MF)
* `[monclubtt_equipe iddiv="198511" idpoule="1140384"]` — display a team's standings and results; on mobile, visitors are invited to add the team to their home screen (club name, logo and colours)
* `[monclubtt_calendrier]` — club calendar for the season, with calendar subscription (Apple, Outlook, Google)
* `[monclubtt_prochain serie="slug"]` — next date of a series; `format="texte"` returns a single field (date, round number, place, link) to use inside your own text
* `[monclubtt_dates serie="slug"]` — dates of a series for the season, the next one highlighted; several series give a table by month
* `[monclubtt_comite]` — management committee: the board (roles), then the other members (commissions); `partie="bureau"` for the board only
* `[monclubtt_pong]` — table tennis pong game: pick a club player, then pick an opponent from the world top 10 (men or women, editable in the settings) or from the club, with touch, mouse or keyboard; high score table and match sharing (Facebook, Instagram, X, WhatsApp) with a generated Open Graph image; can also replace the theme's 404 page (Mon Club TT > Pong)

**Requirements:**

* Valid FFTT API credentials (App ID + password, obtainable from the FFTT)
* Your club number (8 digits, e.g. `10330011`)

This plugin is not affiliated with or endorsed by the FFTT or the Smartping platform.

= Credits =

Admin menu icon: "Ping pong" emoji from [Twemoji](https://github.com/jdecked/twemoji), © Twitter, Inc. and other contributors, licensed under [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/).

== External services ==

This plugin connects to the following third-party services.

= FFTT Smartping API =

Used to fetch the club's players, teams, standings, results and match sheets. Requests are sent to `https://www.fftt.com/mobile/pxml/` with the App ID, a hashed password and the club number entered in the settings, during manual synchronisation and when cached data expires. Service provided by the Fédération Française de Tennis de Table: [terms and legal notice](https://www.fftt.com/site/mentions-legales).

= Meta Graph API (Facebook and Instagram) =

Optional, used only by the automatic publishing mode (the default manual mode sends nothing to Meta: the administrator posts on Facebook or Instagram themselves), to share a post on the club's Facebook page and Instagram professional account. Nothing is sent until an administrator clicks "Test connection" or "Publish to Facebook / Instagram" in the post editor. Requests go to `https://graph.facebook.com/` and contain the page access token, the Facebook page ID and Instagram account ID entered in *Social media › Meta connection*, the text written for the network, the post's link and the public URLs of the chosen images (Meta downloads the images from the site). Service provided by Meta Platforms: [Meta Platform Terms](https://developers.facebook.com/terms/), [Privacy Policy](https://www.facebook.com/privacy/policy/).

== Installation ==

1. Upload the `mon-club-tt` folder to `/wp-content/plugins/`
2. Activate the plugin in *Plugins → Installed Plugins*
3. Go to *Mon Club TT → Settings* and enter your FFTT API credentials and club number
4. Click *Synchronize data* to fetch your club's data for the first time

== Frequently Asked Questions ==

= Where do I get FFTT API credentials? =
Contact the FFTT directly. An App ID and password are provided upon request.

= What is the club number format? =
8 digits, e.g. `10330011`.

= How often is the data updated? =
Player data is refreshed on manual sync only. League standings and results are cached and automatically refreshed at 08:00 and 13:00 each day, and every 30 minutes from Saturday noon to Sunday night, when match sheets are entered. Match sheets are cached for 7 days (past results do not change).

= What happens to my data when I delete the plugin? =
Nothing, by default: reinstalling the plugin finds everything again. To erase all of the plugin's data on deletion (settings and credentials, team management, calendar, committee, pong scores and images), tick *Mon Club TT → Réglages → Suppression du plugin* first. Pages, posts and media library images are always kept.

= Can I use the data in another plugin? =
Yes. The plugin exposes six filters: `monclubtt_get_evenements`, `monclubtt_get_joueurs`, `monclubtt_get_equipes`, `monclubtt_get_classement_poule`, `monclubtt_get_rencontres_poule`, `monclubtt_get_feuille_rencontre`. See the documentation for usage.

== Changelog ==

= 2.24.1 =
* Fixed: team management: players whose FFTT licence type is "A" are no longer flagged as having no valid competition licence

= 2.24.0 =
* Added: team management: players without a valid competition licence are listed last (players, availability, player pickers) with a "Pas de licence compét’ valide" badge, updated by the player sync
* Changed: public players list: back to its display before 2.23.0, without the licence label and ordering

= 2.23.0 =
* Changed: players list: players without a valid competition licence are listed last, whatever the sort order, with a "Pas de licence compét’ valide" label

= 2.22.0 =
* Added: team management: the player page has two comment tabs, "Commission" (the former internal notes, never shown to the player) and "Joueur" (the message the player left, with its date)
* Added: team management: players can leave a message to the team committee below their availability, from their personal link
* Added: team management: the subject of the availability email can be edited before sending, like its message; the club name stays in front

= 2.21.0 =
* Changed: team management: the installed app is named "Gestion équipes" and its icon shows the club logo with a "GESTION ÉQUIPES" band in the club's colour, like the team apps. On iPhone, remove the old icon and add it again
* Fixed: team management: after adding a player to a squad, the picker stays open on the same team (with its player count) so you can add several in a row, and closing it returns to that team instead of the top of the page
* Fixed: team management: the app's back arrow and the phone's back button return to where you were on the page; in the squad player picker, they close it instead of leaving the squads screen
* Fixed: team management: actions that stay on the same screen (removing a player, naming a captain...) no longer scroll back to the top
* Fixed: team management: leaving a player form with the phone's back button no longer opens the next player in edit mode

= 2.20.1 =
* Fixed: team management: typing in the player search fields works again when adding a player to a squad (focus was lost after each letter) and when picking a player for a line-up (letters came out reversed). The cursor also stays in place when correcting the middle of a word, and in the player contact form

= 2.20.0 =
* Added: pong: Christmas decorations from December 1st to 25th: snow behind the table, string lights on the barriers and a Santa hat on the players (photo or avatar). Uses the visitor's device date; `?pong-noel=1` (or `0`) forces them on or off for testing

= 2.19.1 =
* Fixed: team management: the availability link page only shows the phase chosen when the email was sent (it always showed phase 1 then phase 2), and the server rejects answers for another phase. Links sent before 2.19.0 still show both phases

= 2.19.0 =
* Changed: team management: the bulk availability email opens a dialog to pick the phase (1 or 2) and edit the message (a default text is suggested). The link expires at the end of the last round of the chosen phase instead of after 3 months, and the email only lists that phase's upcoming rounds. The automatic reminder keeps the phase and expiry of the first email
* Added: team management: club logo in the availability email header

= 2.18.0 =
* Added: team management: the round view opens on a "Bilan" tab showing every team of the round on one screen. At the top, what is missing: open slots (against available unplaced players), placed players who are unavailable or burned, projected burns, placed players to confirm. A team is "ready" when its 4 players are placed with no unavailable or burned player. An empty slot opens the player picker, a team header opens its line-up. Same verdicts as the share image

= 2.17.2 =
* Changed: team management: round dates are picked in a calendar (flatpickr, in French), one field per round: one click for a single day, two clicks for a weekend ("sam. 19 – dim. 20 déc. 2026"), with a clear link. Replaces the separate first-day / second-day fields, which still show if the script does not load; stored data is unchanged

= 2.17.1 =
* Fixed: team management: critical error on the Teams settings tab, the app and the magic link since 2.17.0; the round dates class was not loaded by the module

= 2.17.0 =
* Added: team management: a live search bar in the Availability tab filters players as you type, ignoring accents and case; empty sections disappear and an unavailable player found shows even if its section is folded
* Added: team management: in the Availability tab, each player limited by the burn rules shows the highest team number they can still play in for the displayed round ("🔥 Éq. 2 max"), under rule 2 or a forfeit in the previous round; the cap that not-yet-validated line-ups of previous rounds would impose is flagged separately ("🔮")
* Added: team management: a round can be played over two days. Next to each date, an optional second day (the Sunday of a championship weekend), shown as "sam. 19 – dim. 20 sept." in the app, on the magic link page and in the e-mail, and in full in SMS and the share image. The round stays the next one until its second day
* Added: team management: on a two-day round, players answer for each day (two rows of buttons on the magic link page, two cells per round in the player sheet). When the answers differ, the app shows them next to the player; counters and squad distribution use an overall availability (available if either day is)
* Changed: team management: round dates show in plain French in the app and on the magic link page ("sam. 19 sept.") instead of YYYY-MM-DD
* Fixed: team management: rule 2 now only counts matches of rounds before the one studied; a match played later no longer burns the player retroactively, and a match in a team without a number no longer burns them everywhere

= 2.16.0 =
* Added: home screen team apps: the icon carries a band in the club's colours with the app's name ("ÉQUIPE 3", "DAMES 1", or the shortcode's nom_court), so installed teams no longer all look alike. Drawn by the server with GD from the club logo or the site icon; without GD, nothing changes
* Added: Pong: the game page becomes an app of its own ("Pong · club name"), installable from the browser menu, instead of a mere shortcut
* Fixed: a team app covered the whole site: the pong game, posts and team management opened inside the team's window, and Android routed shared links of the site to it (pong challenges on WhatsApp, for instance). It now only covers its page's folder; installed apps keep their identifier and get the new scope when the browser reads their manifest again
* Fixed: the home screen icon's announced size is the real one; a site icon smaller than 512 px was announced as both 192 and 512 px
* Fixed: team management: the app's service worker now only controls its own page. Registered on the whole site, it also controlled team pages and the pong game in each committee member's browser; the old registration is removed the next time the app is opened

= 2.15.0 =
* Added: Pong monthly contest: each club player gets a pong rating starting from their official FFTT points at their first ranked match of the month (club player, Classic mode, against a club player or the world top 10); each opponent has its own rating per level (FFTT points, +300 in Expert, 3,000 for the world top 10), updated by everyone's results and kept from one month to the next. After each match both ratings move by the FFTT points scale. The ranking follows each player's progress over the month, from 5 matches; it shows under the player selection with a folded "how it works" explanation and last month's champion. The contest resets on the 1st of each month and its podium goes to the hall of fame
* Added: a ranked match is declared to the server when it starts: if abandoned, it counts as a defeat after 30 minutes or at the same player's next match on the same device; an end of match faster than the points played allow is refused
* Added: 5 ranked matches per player per day, the next ones are unranked, so someone losing on purpose under a club player's name cannot sink their rating
* Added: Mon Club TT > Pong > Monthly contest: number of players, removing a player (back to their FFTT points) and resetting the month (opponents keep their rating)
* Changed: Pong: ranked matches are played at equal strength, like the daily challenge; the ±20% opponent adjustment to the points gap now only applies to visitors, Arcade mode and a shortcode guest

= 2.14.0 =
* Added: Pong: "Show the game on the 404 page" setting, unchecked by default. Checked, a not-found address shows the game under a "Balle dehors !" message, with a link to the home page and the search form, instead of the theme's 404 page (site header and footer kept, 404 status kept). High scores and the daily challenge count; match sharing is not offered there

= 2.13.0 =
* Security: team management: reading players (e-mail, phone, notes), availabilities, squads and line-ups now requires the "Manage teams" capability (Team committee member role, editors, administrators), not just being logged in; other accounts are refused the app
* Security: FFTT API password no longer written in the settings page; left empty, the field keeps the saved password, and the eye button fetches it on demand (administrators)
* Added: Settings: "Erase all plugin data when it is deleted" checkbox, unchecked by default. Unchecked, deleting the plugin keeps everything; checked, it erases settings and credentials, team management, calendar, committee, pong scores and images. Pages, posts and media are kept
* Added: Pong: forbidden names for visitors, set in Mon Club TT > Pong, matched anywhere in the name regardless of case, accents, spaces, punctuation, repeated letters or digits used as letters; adding a term also removes existing entries
* Added: Pong: at most 30 recorded games per hour from one IP address, adjustable (0: no limit)
* Fixed: Pong: the reason a game was not recorded now shows after a defeat and in the daily challenge

= 2.12.0 =
* Added: FFTT data sync runs automatically on Sunday at 8 pm and Monday at 6 am (site time) through WP-Cron; team management players follow. The Connection tab and the dashboard widget show the slots, the next run and the reason of the last failure

= 2.11.0 =
* Security: team management: players (name, phone, e-mail, licence number), availabilities and squads are only readable when logged in
* Added: team management: "Team committee member" role, allowed to manage teams without access to the WordPress dashboard; writes require the new "Manage teams" capability, held by administrators, editors and this role
* Added: team management: phase and match-day captains, shareable line-up image, projected burn status, availabilities tab, regional incomplete-team warning, per-member SMS templates, action log for administrators
* Added: team management export and import include the action log and members' own SMS templates

= 2.10.1 =
* Changed: pong mode picker: a plain Classic button and an arcade-style Arcade button, special shots picked on a matching dark panel
* Changed: pong Arcade mode: each special shot has its icon, on its card, under the scores and in the freeze-frame cut-in

= 2.10.0 =
* Added: pong hit sparks, screen shake on smashes and winning fast serves, slow motion on match point, speed trail; no shake or slow motion with reduced motion
* Added: pong Arcade mode: the player picks one of five special shots (fire ball, zigzag, ghost ball, boomerang, ice freezing the opponent in an ice cube), the opponent has a signature shot, charged mostly by spin and curve shots, also by long rallies and points won, with a freeze-frame cut-in; kept out of the high scores and the daily challenge

= 2.9.0 =
* Added: pong daily challenge: the same opponent for everyone each day, one counted attempt per player and device, daily ranking by point margin then match duration, with yesterday's winner

= 2.8.0 =
* Added: club partners in Settings (logo from the media library, name, optional link, display order), with a preview of each logo in white on navy
* Changed: pong table seen slightly tilted, with depth (table edge, net, shadows); still rectangular, ball physics and controls unchanged
* Added: a row of navy barriers behind the pong opponent, with the club partners' logos in white (club logo or name when there are no partners)
* Changed: the pong pause button moves to the middle of the scoreboard

= 2.7.0 =
* Changed: pong ball speeds up a little faster during a rally (+10% per hit instead of +8%), reaching top speed in about 8 hits

= 2.6.0 =
* Added: management committee (Mon Club TT menu): one entry per member with photo, first and last name, board role, commissions (checkboxes) and display order
* Added: `[monclubtt_comite]` shortcode: the board with each member's role, then the other members with their commissions ("Commission Communication / Équipes"), as cards with photo or initials in the club colours; `partie`, `commission`, titles, `niveau`, `photos`, `classe`, `vide` attributes
* Added: Shortcodes page in the admin, listing every shortcode of the plugin with copy-ready examples, attributes and the slugs available on the site

= 2.5.0 =
* Added: two sharing modes per network in the "Publish to social media" window. Manual sharing (default, works with any account, including a personal Facebook profile or Instagram account): text ready to copy, photos downloaded ready to post (4:5 JPEG for Instagram), phone share button sending the photos to the Facebook or Instagram app, Facebook link sharing, and "Mark as published" to keep the history. Automatic publishing through the Meta API, for a Facebook Page and a linked Instagram professional account, once validated by "Test connection"; back to manual sharing if the token expires
* Added: the Social media settings explain both modes and show the current mode of each network
* Added: Open Graph tags on posts (title, excerpt, featured image) for a proper Facebook link preview, unless an SEO plugin or Jetpack already outputs them (filter `monclubtt_open_graph`)

= 2.4.0 =
* Added: Social media page, "Create a post" turns the image into a draft post: the image goes to the media library as the featured image (with alt text), the caption becomes paragraphs followed by the data as a list, with a suggested title, a category per image type and a closing link (settings). A second click for the same image and period offers to open the existing post
* Added: "Publish to social media" box in the post editor: one tab per network with editable text (Facebook: text + link to the post; Instagram: "link in bio" and 2,200-character counter), choice of up to 10 photos with a 4:5 crop preview, publication history with links on the post and a warning if already published
* Added: Meta connection settings (Facebook page ID, Instagram professional account ID, long-lived page token, not autoloaded), "Test connection" button and an admin notice when the token has expired
* Added: "monclubtt-instagram" image size (JPEG 1080 × 1350); older, smaller or PNG images are cropped and converted on demand

= 2.3.2 =
* Fixed: on Samsung Internet, the team app banner now offers to open the page in Chrome; the app built by Samsung Internet is blocked by Google Play Protect
* Fixed: on narrow screens, the banner button moves below the text instead of squeezing it

= 2.3.1 =
* Added: [monclubtt_dates format="cartes"] shows one card per date (days in large type, month below), the next one highlighted, with a "classe" attribute to reuse the theme's styles

= 2.3.0 =
* Added: on mobile, team pages can be added to the home screen as an app named after the team ("Équipe 3"), with the club's logo and colours; a bottom banner offers it (Install button on Android, instructions on iPhone)
* Added: the installed app opens a stable address that follows the team from one phase to the next
* Added: results that appeared since the visitor's last visit are highlighted
* Changed: league standings and results are refreshed every 30 minutes from Saturday noon to Sunday night
* Fixed: the admin menu icon keeps its colours

= 2.2.0 =
* Fixed: team management pages ([tt_team_planner]) are no longer listed in the WordPress sitemap

= 2.1.0 =
* Added: ping pong paddle icon (Twemoji 🏓) for the Mon Club TT admin menu

= 2.0.0 =
* Breaking: requires PHP 8.4 and WordPress 6.4
* Added: team management (former TT Team Planner plugin): staff web app installable on phones, player availability, round-by-round line-ups, phase squads, eligibility rules, pre-written SMS, magic links and email reminders
* Added: import from TT Team Planner (its JSON export or its tables on the same site) and JSON export of team management data
* Added: "Club name" setting, used by the team management app, its emails and the social media visuals
* Changed: admin menu reorganised: FFTT data (Players, Teams and Connection tabs), Team management, Calendar, Social media, Pong, Settings
* Changed: FFTT API logs are off by default; turn them on in FFTT data › Connection to diagnose a problem
* Changed: each admin page now only saves its own settings
* Changed: team management players are updated after each FFTT data sync

= 1.22.2 =
* Security: the public match-sheet request only accepts played matches from the club's own pools; arbitrary IDs no longer reach the FFTT API or the cache
* Security: importing the calendar now requires editor rights, and each existing event is only changed or trashed if the user may edit or delete it
* Security: the FFTT API is initialised only before a real network call (at most once a day) instead of on every page; visitors no longer write API logs
* Security: dashboard sync widget restricted to administrators; FFTT password masked with a show/hide button; generated team pages only accept numeric IDs
* Added: setting to delete shared pong matches and their images
* Changed: pong rate limit groups IPv6 visitors by /64 prefix

= 1.22.1 =
* Fixed: the Mon Club TT menu lost its settings entry and showed Calendar first; the settings come back first and the calendar entries are grouped together
* Fixed: the import page had a "check only" box ticked by default, so an import could silently be a dry run. It is replaced by two buttons, Import and Check without importing

= 1.22.0 =
* Added: club calendar. Events (dates, time, place, link, note) grouped by series and category, entered in the admin or imported from the season spreadsheet (CSV or legacy JSON); re-importing updates without erasing details added in the admin
* Added: `[monclubtt_calendrier]`, `[monclubtt_prochain]` and `[monclubtt_dates]` shortcodes, so pages show the next round or camp without manual updates
* Added: `.ics` feed for calendar subscription and downloads, and the `monclubtt_get_evenements` filter

= 1.21.1 =
* Changed: on phones, the players table is replaced by one card per player (official ranking, current monthly points rounded down, monthly and season progression), with a "sort by" menu and the men/women filter. The table no longer overflows the page width

= 1.21.0 =
* Added: topspin and backspin in the pong game. A forward gesture at impact (or the up arrow) gives topspin, a backward gesture (or the down arrow) gives backspin; the ball speeds up or slows down by up to 30% after bouncing on the table, with a coloured trail. The opponent uses them too
* Added: timed fast serve. A first tap tosses the ball, which is served automatically at the end of the toss; a second tap at the very end of the toss gives a fast serve, too early gives a soft serve. The opponent sometimes serves fast too

= 1.20.3 =
* Changed: in the pong game, wins by visitors who are not club members now enter the high score table, marked "hors club" (non-member) next to their first name

= 1.20.2 =
* Changed: sharing a pong match on Instagram now copies the text and link to the clipboard (Instagram only keeps the image), with a hint to paste them in the caption or in a story "Link" sticker

= 1.20.1 =
* Changed: pong game balance reviewed; the Normal level is a bit more demanding and the Expert level more accessible (it now misses a few balls, reacts and reads spin less well, slightly slower ball)
* Changed: the spin given by the player is about a third stronger (more pronounced curve); the opponent's is unchanged

= 1.20.0 =
* Added: on mobile (touch screen up to 820 px wide), the pong game switches to full screen when a match starts and leaves it when going back to the opponent choice; not on page load, as browsers only allow it after a visitor gesture. If the visitor leaves full screen, it is no longer forced during the visit

= 1.19.1 =
* Fixed: the pong game gear button is redrawn (6 regular teeth, hollow centre); the previous one was distorted

= 1.19.0 =
* Changed: in the pong game, the bar under the table is replaced by a gear button in the top right corner of the table, opening a "Pause" panel that freezes the match (resume, sound effects, music, full screen, change opponent); P or Escape key too
* Changed: against a club player, the opponent's strength depends on the points gap with the chosen player (the club median for a visitor): 5% per 150 points, ±20% at most, on speed and accuracy; world top 10 and guest keep the base level

= 1.18.0 =
* Added: pong game counters, "games played" (every match started, "Play again" included) and "games finished" (match played to the end), shown in the settings with the share of finished games and the start date, with a reset option

= 1.17.1 =
* Changed: in the pong game, the visitor option now sits at the top of the player choice screen, as a discreet link under the title that unfolds the form ("Play again as …" when a first name is remembered)
* Changed: the Normal level of the pong game is easier: the opponent moves slower, reacts later, reads spin less well and aims less accurately, and the ball is a bit slower; the Expert level is unchanged

= 1.17.0 =
* Added: in the pong game, a visitor who is not a club member can play under their first name (20 characters max) with a drawn player avatar (male or female), remembered on their device; their matches can be shared, but their wins do not enter the high score table, which is kept for club players

= 1.16.0 =
* Added: "Player photos" setting; when unchecked, no faces are shown anywhere on the site (podium, pong game and its share images, social media images) and every player gets a drawn avatar, world top 10 opponents included. The admin Players page still shows the photos, to track missing ones
* Added: "World top 10 in the pong game" setting; when unchecked, the game only offers club players as opponents (plus a shortcode guest)

= 1.15.1 =
* Fixed: an exempt team was shown as a draw (0-0) in the "Team results" image; it now has no result nor score, "EXEMPT" is shown instead of the opponent, and it is left out of the wins / draws / losses count and the post caption tally

= 1.15.0 =
* Changed: social media images now come in a single format, 4:5 portrait (1080 × 1350), shown in full in both the Instagram and Facebook feeds; the square and story formats are removed
* Fixed: the "Team results" image only showed 7 teams; 10 teams now fit in one column, and beyond that the list switches to two columns (16 teams; further teams are summed up in the last cell)

= 1.14.0 =
* Changed: the Top Progression podium (players list) and the social media podium image use the new detailed players, in a victory pose (standing, fist clenched, racket raised)
* Added: on the site podium, the players' heads follow the mouse cursor (or the finger on the podium) and return to rest after 2.5 s; static when reduced motion is requested
* Changed: more oval racket blade, in the pong game too

= 1.13.0 =
* Changed: new pong players, drawn in a match stance with the racket held in the hand (red forehand, black backhand); forehand or backhand pose on each hit, bigger head, ground shadow, opponent behind the table; same hit zone
* Added: "Country" field for each world top 10 opponent (16 national teams, preset for the current ranking): the player wears a kit in the team colors (inspired by the flag); `adversaire_pays` attribute for the imposed opponent

= 1.12.0 =
* Added: full screen button in the pong game (Fullscreen API when available, otherwise the game covers the browser window, iPhone included)
* Added: looping background music for the pong game ("Pong game music" setting: audio file from the media library or direct link to an audio file), can be muted by the player
* Changed: the pong game screen (scoreboard, table, buttons) always fits the visible window height; compact scoreboard on short screens (phone in landscape)

= 1.11.0 =
* Added: `[monclubtt_pong]` shortcode, a table tennis pong game in the club colors (touch, mouse or keyboard): pick a club player, then an opponent from the world top 10 (men and women) or from the club, Normal or Expert level
* Added: paper flip scoreboard, table tennis rules, accelerating ball with side spin, high score table shared by all visitors (can be cleared in the settings)
* Added: match sharing (Facebook, Instagram, X, WhatsApp) with a generated Open Graph image inviting to play; the shared link opens the game on a challenge
* Added: "Pong game opponents" setting (world top 10, photo from the media library, caption used as photo credit)

= 1.10.0 =
* Changed: player photos are tilted randomly between -20° and 20° (players list podium, social media visuals) instead of fixed angles

= 1.9.2 =
* Fixed: all validated licensees are now displayed, including those without monthly points yet (new licensees, club transfers); their progression stays empty until the FFTT provides a comparison base
* Changed: the players page stats band shows the number of licensees

= 1.9.1 =
* Fixed: players who have not renewed their licence for the current season are no longer displayed; only validated licences are kept, as in the FFTT app

= 1.9.0 =
* Added: new `monclubtt_get_feuille_rencontre` filter, so other plugins can read a match sheet (players and games) from the cache without an extra API call

= 1.8.0 =
* Changed: the site tables (teams, matches, match sheets, players) now use the club's primary and secondary colours instead of the default navy blue: headers, captions, striped rows, hover, club team highlight, winners and men / women colours

= 1.7.0 =
* Added: new social media images for the last team championship weekend, read from the same match sheets as the top performances: team results (score, opponent, W/D/L summary, "Leader" pill for a team top of its pool), "clean sweep" (players who won all their singles, shown on two columns so everyone fits) and five-set wins (set-by-set scores, comebacks from 0-2 and deuce deciders first)
* Added: "New milestones" image for the month: players whose monthly points cross a hundred (1600, 1700…) with their new ranking; the 500-point floor is ignored
* Added: pre-filled post caption for each new image
* Changed: lists in the images shrink their rows to fit everyone and show "+ N more" beyond a readable size

= 1.6.5 =
* Removed: the club crest on the podium players' jersey (too small to be readable). The club logo is still shown in the header of the social media images, and the jersey colour is kept

= 1.6.4 =
* Added: "Club logo" setting (media library, falls back to the site icon), shown as a crest on the podium players' jersey (site and social media images) and in the header of the social media images
* Added: "Players' jersey" colour in the club colours, applied to the podium players

= 1.6.3 =
* Changed: primary, secondary and background colours are now plugin settings ("Club colours"), shared by the site and the social media images; colours chosen in 1.6.2 are kept
* Changed: the Top Progression podium on the site uses the club colours (primary for the blocks, secondary for the gain pills, banner and women's first names)

= 1.6.2 =
* Added: choose the primary, secondary and background colours of the social media images, saved for the club; text colours and tints adapt automatically to stay readable on light or dark backgrounds
* Added: Top performances image shows the round number ("J1") and a weekend summary (performances, players, points earned)
* Changed: new image layout — circled logo and club name, bold headline, date pill with a rule, tinted rows with a rank square, footer rule with the club name

= 1.6.1 =
* Added: the Social media page pre-fills a post caption from the current image (Top Progression podium or top performances list), editable and copyable in one click

= 1.6.0 =
* Added: new "Social media" admin page generating ready-to-post images (1080 × 1080 square or 1080 × 1920 story), drawn in the browser with a canvas (no GD / Imagick needed), with a live preview and PNG download
* Added: "Top Progression" image (month or season, All / Men / Women filter) based on the widget podium, with the players' cut-out photos
* Added: "Top performances" image for the last team championship weekend: wins against higher-ranked opponents read from the match sheets, grouped by player, with points earned per the FFTT scale

= 1.5.0 =
* Added: the players page now reads like a club roster: the Top Progression podium as a hero, followed by a club stats band (ranked players, best ranking, average progression, players moving up this month) and the sortable table
* Added: the player's cut-out photo appears as a thumbnail next to their name in the table (initials as a fallback)
* Added: All / Men / Women filter chips on the mixed player list, filtering the table, the stats band and the podium

= 1.4.0 =
* Added: attach a photo to each player from the admin player list (WordPress media library, keyed by license number), reusable by other components via the `monclubtt_get_joueurs` filter
* Added: the "Top Progression" widget places the player's cut-out photo as a sticker (white outline and drop shadow) instead of the drawn avatar, falling back to the drawn avatar when no photo is set

= 1.3.0 =
* Fixed: the season start was computed from September instead of July 1st, the actual start of the FFTT season
* Added: the "Top Progression" widget and the monthly progression columns are hidden in July, August and September — no competition has taken place yet since the season started, so this data would be meaningless
* Added: setting to manually exclude players (by license number) from the player list — the FFTT API has no reliable way to tell that a player has left the club, so it keeps listing them
* Added: "Remove from list" button on each row of the admin Players page, to exclude a player in one click

= 1.2.4 =
* Fixed: "Array" was displayed instead of the missing opponent when a team had a bye on a given round — the round now shows "Exempt"
* Fixed: an empty team name in the standings highlighted every row as the club's own team

= 1.2.3 =
* Fixed: the plugin menu disappeared from the admin in 1.2.2 — the redeclaration guard added in that version was placed before the class declaration, and since PHP binds top-level classes at compile time the guard always matched, returning before the plugin was ever instantiated

= 1.2.2 =
* Fixed: the "last sync" date (and every "last updated" date) was displayed in UTC instead of the site timezone, showing a 1-2 hour offset — dates are now formatted with the WordPress timezone setting
* Fixed: the "x ago" delay shown next to the last sync was inflated by the same offset
* Hardened: all plugin classes and functions are now guarded against redeclaration if a second copy of the plugin is present

= 1.2.1 =
* Fixed: bulk team page creation/deletion from the admin "Teams" screen silently did nothing — team data was mis-sanitized, causing every row to be skipped without any error being reported

= 1.2.0 =
* Fixed: some teams (e.g. 2, 3, 4) no longer appeared in the sync — teams are now de-duplicated per pool instead of per name
* Added: a clear "pool not available" message (with illustration) when the federation removes the pools from its API
* Added: the player listing is now sorted by descending official ranking points by default

= 1.1.0 =
* Players with zero monthly ranking points are now excluded from both the manual sync and the front/admin listings

= 1.0.1 =
* Plugin header now declares Domain Path so the bundled French translation loads
* Shortcode source strings switched to English with French translations in the .po/.mo
* Removed obsolete text-domain mismatch annotations after the slug rename

= 1.0.0 =
* First stable release
* Player list with monthly and annual progression badges
* Team pages with league standings and match results by round
* Match sheets with AJAX lazy loading and 7-day cache
* Top Progression animated podium (monthly / annual toggle)
* Manual sync with real-time API logs
* Automatic team page generation and deletion

== Upgrade Notice ==

= 2.13.0 =
Security fix: team management data is now only readable with the "Manage teams" capability (administrators, editors, Team committee member role). Logged-in accounts without it, such as subscribers, can no longer open the app.

= 2.11.0 =
Security fix: team management players, availabilities and squads are no longer readable without logging in. Writing now requires the "Manage teams" capability (administrators, editors, Team committee member role): give it to contributors or authors who used to edit line-ups.

= 2.2.0 =
The team management page no longer appears in the WordPress sitemap.

= 2.1.0 =
The Mon Club TT admin menu gets a ping pong paddle icon.

= 2.0.0 =
Requires PHP 8.4. Includes the TT Team Planner team management: deactivate TT Team Planner (do not delete it), then import its data in Mon Club TT › Team management › Import / export.

= 1.21.1 =
The players list no longer overflows on phones: it is shown as one card per player.

= 1.21.0 =
Topspin, backspin and a timed fast serve in the pong game.

= 1.20.3 =
Visitors who are not club members can now enter the pong high score table.

= 1.20.2 =
Instagram sharing of a pong match now copies the text and link to the clipboard.

= 1.20.1 =
Rebalanced pong game levels and stronger player spin.

= 1.20.0 =
The pong game now switches to full screen automatically on mobile when a match starts.

= 1.19.1 =
Cleaner gear icon in the pong game.

= 1.19.0 =
Pong game: pause menu behind a gear button on the table, and club opponents' strength now follows their points.

= 1.18.0 =
New counters of pong games played and finished, in the plugin settings.

= 1.17.1 =
Easier Normal level in the pong game, and the visitor option is now shown at the top.

= 1.17.0 =
Visitors who are not club members can now play the pong game under their own first name.

= 1.16.0 =
New settings to hide player photos everywhere and to remove the world top 10 from the pong game.

= 1.15.1 =
Exempt teams are no longer counted as a draw in the team results image.

= 1.15.0 =
Social media images now use a single 4:5 portrait format; the team results image shows all teams (up to 16).

= 1.14.0 =
New detailed players on the Top Progression podium and social media image, with heads following the cursor on the site.

= 1.13.0 =
New pong players in a match stance, with national team kits for the world top 10.

= 1.12.0 =
Full screen mode and background music for the pong game, which now always fits the screen height.

= 1.11.0 =
New table tennis pong game shortcode with high scores and match sharing.

= 1.10.0 =
Player photos now get a random tilt on podiums and social media visuals.

= 1.9.2 =
Shows every validated licensee, including new ones without monthly points yet.

= 1.9.1 =
Hides players who have not renewed their licence for the current season.

= 1.9.0 =
New filter exposing match sheets to other plugins. Required by TT Team Planner 1.6.0 to import played matches.

= 1.8.0 =
The site tables now follow the club's primary and secondary colours.

= 1.7.0 =
New social media images: weekend team results, clean sweeps, five-set wins and monthly points milestones.

= 1.6.5 =
Removes the unreadable crest from the podium players' jersey.

= 1.6.4 =
Put your club logo and jersey colour on the podium players.

= 1.6.3 =
Club colours move to the plugin settings and now also style the Top Progression podium on your site.

= 1.6.2 =
Social media images get your club colours and a new, bolder layout.

= 1.6.1 =
Ready-to-copy post caption generated alongside each social media image.

= 1.6.0 =
New "Social media" admin page: generate Top Progression and Top performances images ready to post on Facebook / Instagram.

= 1.5.0 =
The players page becomes a club roster: podium, club stats band, photo thumbnails in the table and an All / Men / Women filter.

= 1.4.0 =
Attach a photo to each player from the admin; it appears as a cut-out sticker on the Top Progression podium.

= 1.3.0 =
Correct season boundary (July 1st), no more Top Progression / monthly columns during the dead months (Jul-Sep), and a way to manually hide players who left the club.

= 1.2.4 =
Shows "Exempt" instead of "Array" when a team has a bye on a round.

= 1.2.3 =
Fixes the admin menu disappearing in 1.2.2. Upgrade immediately if you installed 1.2.2.

= 1.2.2 =
Displays sync and cache dates in your site timezone instead of UTC.

= 1.2.1 =
Fixes bulk team page creation/deletion from the admin screen, which silently did nothing.

= 1.2.0 =
Restores missing teams in the sync, adds a friendly message when pools are unavailable, and sorts players by points.

= 1.1.0 =
Hides players with no monthly points from sync and listings.

= 1.0.1 =
Loads the bundled French translation and aligns translatable strings with WordPress.org conventions.

= 1.0.0 =
First stable release.
