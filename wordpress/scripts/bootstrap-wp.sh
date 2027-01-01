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

# 7. Seed Thematic Categories + Starter Sample Post & Poem (Idempotent)
echo "==> [502 Bootstrap] Ensuring starter Categories, sample Post, and sample Poem exist..."
wp eval '
  $themes = array(
    "origins"     => array("name" => "Origins",     "desc" => "Beginnings, memories, and first drafts.", "accent" => "terracotta"),
    "reflections" => array("name" => "Reflections", "desc" => "Quiet essays and observations.",          "accent" => "sage"),
    "night-notes" => array("name" => "Night Notes", "desc" => "Late-hour stanzas and fragments.",        "accent" => "slate"),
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

  // Starter Prose Post
  if (!get_page_by_path("on-keeping-a-small-notebook", OBJECT, "post")) {
    $post_id = wp_insert_post(array(
      "post_type"    => "post",
      "post_name"    => "on-keeping-a-small-notebook",
      "post_title"   => "On Keeping a Small Notebook",
      "post_status"  => "publish",
      "post_excerpt" => "Why the smallest pages often rescue the thoughts we would otherwise edit away.",
      "post_content" => "<!-- wp:paragraph --><p>A large blank page asks for a thesis. A pocket notebook asks only for three honest sentences while waiting for the train.</p><!-- /wp:paragraph -->\n<!-- wp:paragraph --><p>Most of what eventually becomes an essay or a poem begins as an overheard phrase or the specific color of winter light against wet pavement. Keeping the container modest lowers the threshold to begin.</p><!-- /wp:paragraph -->",
      "post_category" => isset($cat_ids["reflections"]) ? array($cat_ids["reflections"]) : array(),
    ));
    if ($post_id && !is_wp_error($post_id)) {
      update_post_meta($post_id, "_cms502_is_featured", "1");
      update_post_meta($post_id, "_cms502_reading_time_mins", 1);
    }
  }

  // Starter Poem
  if (!get_page_by_path("room-502-after-rain", OBJECT, "poem")) {
    $poem_id = wp_insert_post(array(
      "post_type"    => "poem",
      "post_name"    => "room-502-after-rain",
      "post_title"   => "Room 502, After Rain",
      "post_status"  => "publish",
      "post_content" => "<!-- wp:verse --><pre class=\"wp-block-verse\">The radiator clicks twice before speaking.\nOutside, streetlamps rinse their amber\nin the shallow mirror of the avenue.\n\nWe left the window cracked an inch\nfor the smell of wet limestone\nand a train too distant to name.</pre><!-- /wp:verse -->",
    ));
    if ($poem_id && !is_wp_error($poem_id)) {
      if (isset($cat_ids["night-notes"])) {
        wp_set_post_categories($poem_id, array($cat_ids["night-notes"]));
      }
      update_post_meta($poem_id, "_cms502_epigraph", "For the quiet hour before midnight");
      update_post_meta($poem_id, "_cms502_composition_note", "Winter 2026");
      update_post_meta($poem_id, "_cms502_preserve_whitespace", "1");
      update_post_meta($poem_id, "_cms502_is_featured", "1");
    }
  }
'

wp rewrite flush --hard

echo "==> [502 Bootstrap] Complete!"
echo "    WP Admin: ${WP_SITE_URL:-http://localhost:8080}/wp-admin"
echo "    GraphQL:  ${WP_SITE_URL:-http://localhost:8080}/graphql"
