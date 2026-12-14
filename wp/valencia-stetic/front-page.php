<?php
if (!defined('ABSPATH')) exit;
get_header();
$vs_p = vs_current_page();
if ($vs_p) {
    echo vs_render_tpl($vs_p . '.html'); // plantilla propia del tema
} else {
    echo '<section class="sec"><div class="wrap">';
    if (have_posts()) {
        while (have_posts()) {
            the_post();
            echo '<h1>' . esc_html(get_the_title()) . '</h1>';
            the_content();
        }
    } else {
        echo '<h1>No encontramos esa página</h1><p><a class="btn" href="' . esc_url(home_url('/')) . '">Volver al inicio</a></p>';
    }
    echo '</div></section>';
}
get_footer();
