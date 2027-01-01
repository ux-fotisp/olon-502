#!/bin/sh
set -eu

echo "==> [502 Bootstrap] Waiting for WordPress files in /var/www/html..."
ATTEMPTS=0
until [ -f /var/www/html/wp-config.php ] || [ -f /var/www/html/wp-load.php ]; do
  ATTEMPTS=$((ATTEMPTS + 1))
  if [ "$ATTEMPTS" -gt 30 ]; then
    echo "ERROR: Timed out waiting for WordPress core files."
    exit 1
  fi
  sleep 2
done
sleep 3

cd /var/www/html

# 1. Install WordPress Core if not installed yet
if ! wp core is-installed 2>/dev/null; then
  echo "==> [502 Bootstrap] Installing WordPress Core..."
  wp core install \
    --url="${WP_SITE_URL:-http://localhost:8080}" \
    --title="${WP_SITE_TITLE:-502 — Posts & Poems}" \
    --admin_user="${WP_ADMIN_USER:-editor502}" \
    --admin_password="${WP_ADMIN_PASSWORD:-change-me-locally-502!}" \
    --admin_email="${WP_ADMIN_EMAIL:-editor@example.com}" \
    --skip-email
else
  echo "==> [502 Bootstrap] WordPress Core already installed."
fi

# 2. Clean Permalinks & Calm Editorial Defaults
echo "==> [502 Bootstrap] Configuring permalinks and disabling comments..."
wp rewrite structure '/%postname%/' --hard
wp option update blogdescription "A quiet space for posts and poems."
wp option update default_comment_status "closed"
wp option update default_ping_status "closed"

# Remove default Hello Dolly & Akismet noise if present
wp plugin delete hello akismet 2>/dev/null || true

# 3. Install & Activate WPGraphQL (only external plugin needed)
if ! wp plugin is-installed wp-graphql; then
  echo "==> [502 Bootstrap] Installing WPGraphQL..."
  wp plugin install wp-graphql --activate
else
  wp plugin activate wp-graphql
fi

# 4. Activate Headless Theme & CMS 502 Core Plugin
echo "==> [502 Bootstrap] Activating cms-502-headless theme and cms-502-core plugin..."
wp theme activate cms-502-headless
wp plugin activate cms-502-core

# 5. Seed Jamstack 502 Bridge Settings
wp eval '
  $existing = get_option("cms_502_settings", array());
  $env_frontend = getenv("JAMSTACK_FRONTEND_URL");
  $env_dispatch_url = getenv("GITHUB_DISPATCH_URL");
  $env_secret   = getenv("CMS_502_PREVIEW_SECRET");

  if (!empty($env_frontend)) {
    $existing["frontend_url"] = $env_frontend;
  } elseif (empty($existing["frontend_url"])) {
    $existing["frontend_url"] = "http://localhost:4321";
  }

  if (!empty($env_dispatch_url)) {
    $existing["github_dispatch_url"] = $env_dispatch_url;
  }

  if (!empty($env_secret)) {
    $existing["preview_secret"] = $env_secret;
  } elseif (empty($existing["preview_secret"])) {
    $existing["preview_secret"] = wp_generate_password(32, false);
  }
  if (!isset($existing["auto_deploy_on_publish"])) {
    $existing["auto_deploy_on_publish"] = 1;
  }
  if (!isset($existing["deploy_debounce_seconds"])) {
    $existing["deploy_debounce_seconds"] = 15;
  }
  $env_redirect = getenv("REDIRECT_PUBLIC_FRONTEND");
  if ($env_redirect !== false && $env_redirect !== "") {
    $existing["redirect_public_frontend"] = ((string) $env_redirect === "1" || strtolower((string) $env_redirect) === "true") ? 1 : 0;
  } elseif (!isset($existing["redirect_public_frontend"])) {
    $existing["redirect_public_frontend"] = 0;
  }
  update_option("cms_502_settings", $existing);
'

# 6. Create & Configure Home Page (Static Front Page) and About Page
echo "==> [502 Bootstrap] Ensuring Home (Origin Story) and About pages exist..."
wp eval '
  // Remove default Sample Page if present
  $sample = get_page_by_path("sample-page");
  if ($sample) {
    wp_delete_post($sample->ID, true);
  }

  // Delete default Hello World post if still untouched
  $hello = get_page_by_path("hello-world", OBJECT, "post");
  if ($hello) {
    wp_delete_post($hello->ID, true);
  }

  // Home Page
  $home = get_page_by_path("home");
  if (!$home) {
    $home_id = wp_insert_post(array(
      "post_type"    => "page",
      "post_name"    => "home",
      "post_title"   => "Home",
      "post_status"  => "publish",
      "post_content" => "<!-- wp:paragraph --><p>Welcome to 502 — a calm archive of prose posts and poems.</p><!-- /wp:paragraph -->",
    ));
    update_post_meta($home_id, "_cms502_hero_headline", "502 — Words kept quiet until they are ready.");
    update_post_meta($home_id, "_cms502_hero_subheadline", "An intimate journal of short essays, reflections, and poetry.");
    update_post_meta($home_id, "_cms502_what_this_is", "502 is a minimalist publication stripped down to two essentials: prose posts and poems. No noise, no feeds fighting for attention — just deliberate writing given room to breathe.");
    update_post_meta($home_id, "_cms502_how_it_started", "It started with scattered notes, margins in notebooks, and late-evening lines that needed a permanent, unhurried home on the web.");
    update_post_meta($home_id, "_cms502_primary_cta_label", "Explore the Poems");
    update_post_meta($home_id, "_cms502_primary_cta_path", "/poems");
  } else {
    $home_id = $home->ID;
  }

  update_option("show_on_front", "page");
  update_option("page_on_front", $home_id);

  // About Page (Placeholder ready for future visual design)
  $about = get_page_by_path("about");
  if (!$about) {
    $about_id = wp_insert_post(array(
      "post_type"    => "page",
      "post_name"    => "about",
      "post_title"   => "About",
      "post_status"  => "publish",
      "post_content" => "<!-- wp:paragraph --><p>This page holds the fuller story behind 502 and its voices. Ready to be styled in our upcoming About page design phase.</p><!-- /wp:paragraph -->",
    ));
    update_post_meta($about_id, "_cms502_lead_statement", "A small room on the internet dedicated to honest prose and unhurried verse.");
    update_post_meta($about_id, "_cms502_colophon_note", "Published headlessly with WordPress & Jamstack.");
  }
'

# 7. Seed Canonical WLON Year Categories + Sample Publication & Poem (Idempotent)
echo "==> [502 Bootstrap] Ensuring canonical WLON Categories, Publication, and Poem exist..."
wp eval '
  $themes = array(
    "y2026" => array("name" => "2026", "desc" => "Ποιήματα της περιόδου 2026.", "accent" => "ink"),
    "y2017" => array("name" => "2017", "desc" => "Ποιήματα και δημοσιεύσεις της περιόδου 2017.", "accent" => "slate"),
  );

  $cat_ids = array();
  foreach ($themes as $slug => $data) {
    $term = get_term_by("slug", $slug, "category");
    if (!$term) {
      $created = wp_insert_term($data["name"], "category", array(
        "slug"        => $slug,
        "description" => $data["desc"],
      ));
      if (!is_wp_error($created)) {
        $term_id = (int) $created["term_id"];
        update_term_meta($term_id, "_cms502_accent_token", $data["accent"]);
        $cat_ids[$slug] = $term_id;
      }
    } else {
      $cat_ids[$slug] = (int) $term->term_id;
    }
  }

  // Canonical WLON Publication (fota-kamera-pame)
  if (!get_page_by_path("fota-kamera-pame", OBJECT, "post")) {
    $post_id = wp_insert_post(array(
      "post_type"    => "post",
      "post_name"    => "fota-kamera-pame",
      "post_title"   => "Φώτα, κάμερα, πάμε!",
      "post_status"  => "publish",
      "post_excerpt" => "Δημοσίευση του Φωτίου Παστράκη (2017): ένα αμοντάριστο μονόπλανο ζωής ανάμεσα στο μέτρο, τον λυρισμό και τη ρεαλιστική σκηνοθεσία.",
      "post_content" => "<!-- wp:paragraph --><p>Το πρώτο φως που συναντάς όταν ανοίγεις τα μάτια σου και κλαις για να ζωντανέψουν τα πνευμόνια σου, μία κάμερα που σε ακολουθεί και παράλληλα αποτελείς το σκηνοθέτη που με το εγωιστικότερο μονόπλανο, συνθέτει το σενάριο. Το πάμε και το cut, είναι απότομο, βίαιο και χειμαρρώδες. Ο,τι κόβεται, πεθαίνει. Οι δεσμοί, οι καταστάσεις, τα πιο αλλοπρόσαλλα. Διακόπτες από χρήμα, χρόνο και προσωπική ζωή εναλλάσσονται συνεχώς για να παίξουν το πιο ύπουλο soundtrack στο σενάριο σου.</p><!-- /wp:paragraph -->\n<!-- wp:paragraph --><p>Τα κουστούμια διαφοροποιούνται σαν τους χαρακτήρες που θα συναντήσεις. Από τις μεγαλομανείς γραβάτες στα ανέμελα σαλβάρια. Διαλείμματα βρώσης, πόσης και ύπνου. Εθισμοί γεμίζουν με βλαβερούς τρόπους τα μεσοδιαστήματα πριν αλλάξουν ξανά οι διακόπτες καθώς πλανάσαι πως όλα θα ισορροπήσουν. Η ισορροπία ανήκει στη φύση, εμείς βρισκόμαστε μέσα και έξω από αυτή. Το αλκόολ λαδώνει το χέρι να γράψει, τα τσιγάρα γυρνούν μαζί με ανόητα γέλια του κενού, εκκενώνοντας τις εγκεφαλικές λειτουργίες. Αποκλίνεις από το σενάριο και το χαίρεσαι. Βγαίνεις εκτός του σεναρίου και χάνεσαι, κόβεσαι. Εκεί σταματάει να αποτελεί χαρούμενη εκδοχή.</p><!-- /wp:paragraph -->",
      "post_category" => isset($cat_ids["y2017"]) ? array($cat_ids["y2017"]) : array(),
    ));
    if ($post_id && !is_wp_error($post_id)) {
      update_post_meta($post_id, "_cms502_is_featured", "1");
      update_post_meta($post_id, "_cms502_reading_time_mins", 4);
    }
  }

  // Canonical WLON Poem (eterofotoi-ilioi)
  if (!get_page_by_path("eterofotoi-ilioi", OBJECT, "poem")) {
    $poem_id = wp_insert_post(array(
      "post_type"    => "poem",
      "post_name"    => "eterofotoi-ilioi",
      "post_title"   => "Ετερόφωτοι ήλιοι",
      "post_status"  => "publish",
      "post_content" => "<!-- wp:verse --><pre class=\"wp-block-verse\">Μηχανή μηχανεύεται ήλιους σε ανθρώπινες μπόρες,\nταξινομεί λεπτά εκχωρώντας ώρες\n\nΜηχανευόμαστε φίλους να αγαλλιάσουμε τα 21 μας γραμμάρια\nΠροσγείωση τυφλά στο ζόφος με κόστη και γραμμάτια\n\nΕνα πυρ, ομόγλωσσο, εξώτερο και ομοιόμορφο\nΉλιος επιτηδευμένος μακριά απ'\'' το αυτόφωτο\n\nΛάμπει με λύσεις, μα μπερδεύει, θωρεί, θεριεύει\nΕμφανίζεται με νοημοσύνη, ανόητα μας κοροϊδεύει\n\nΕνας ήλιος βγαλμένος από το πλευρό μας\nΈνας φίλος που μοχλευεται κάποιο καλό δικό μας\n\nΠοια αξία φωτίζεται όταν αξία δεν κατέχει\nΩς είδωλο εξυμνείται μα είδωλο δεν έχει\n\nΣυλλέγει μνήμες, απορίες, πληροφορίες\nΤα μυστικά μας σε άλλους; Αρρυθμίες\n\nΠοιοι ανθρωποι φταινε για τους ήλιους που πιστέψαμε;\nΠοιες μηχανές ειπαν αλήθεια, ποιες μας διαψεύσανε;\n\nΠοιοι φωτίσαν τις σκιές που αναλώσαμε;\nΑνθρώποι που αγάπησαν μηχανες\nμας κατανάλωσαν ή τις καταναλώσαμε;</pre><!-- /wp:verse -->",
    ));
    if ($poem_id && !is_wp_error($poem_id)) {
      if (isset($cat_ids["y2026"])) {
        wp_set_post_categories($poem_id, array($cat_ids["y2026"]));
      }
      update_post_meta($poem_id, "_cms502_epigraph", "Poetry Expo 27 · Πρωτότυπο soundtrack: Foggy Morning");
      update_post_meta($poem_id, "_cms502_composition_note", "2026 · Φώτιος Παστράκης");
      update_post_meta($poem_id, "_cms502_preserve_whitespace", "1");
      update_post_meta($poem_id, "_cms502_is_featured", "1");
    }
  }
'

wp rewrite flush --hard

echo "==> [502 Bootstrap] Complete!"
echo "    WP Admin: ${WP_SITE_URL:-http://localhost:8080}/wp-admin"
echo "    GraphQL:  ${WP_SITE_URL:-http://localhost:8080}/graphql"
