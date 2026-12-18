<?php
if (!defined('ABSPATH')) exit;
define('VS_DIR', get_template_directory());
define('VS_URI', get_template_directory_uri());
define('VS_VER', '1.0.4');

add_action('after_setup_theme', function () {
    add_theme_support('title-tag');
    add_theme_support('post-thumbnails');
    add_theme_support('html5', ['search-form', 'comment-form', 'gallery', 'caption', 'style', 'script']);
});

require_once VS_DIR . '/inc/render.php';
require_once VS_DIR . '/inc/admin.php';
require_once VS_DIR . '/inc/setup.php';
require_once VS_DIR . '/inc/agenda.php';
require_once VS_DIR . '/inc/track.php';
