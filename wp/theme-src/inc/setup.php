<?php
if (!defined('ABSPATH')) exit;

/* Rol del equipo y permisos */
function vs_ensure_roles() {
    $admin = get_role('administrator');
    if ($admin && !$admin->has_cap('vs_edit_content')) $admin->add_cap('vs_edit_content');
    if (!get_role('equipo_vs')) {
        add_role('equipo_vs', 'Equipo Valencia Stetic', [
            'read' => true,
            'upload_files' => true,
            'vs_edit_content' => true,
        ]);
    }
}

/* Crea las páginas del sitio la primera vez que se activa el tema */
function vs_ensure_pages() {
    $m = vs_map();
    $front = 0;
    foreach ($m['pages'] as $id => $p) {
        $existing = get_page_by_path($p['slug'], OBJECT, 'page');
        if ($existing) { $pid = $existing->ID; }
        else {
            $pid = wp_insert_post([
                'post_title' => $p['name'],
                'post_name' => $p['slug'],
                'post_status' => 'publish',
                'post_type' => 'page',
                'post_content' => '',
            ]);
        }
        if ($id === 'home') $front = (int) $pid;
    }
    if ($front) {
        update_option('show_on_front', 'page');
        update_option('page_on_front', $front);
    }
}

add_action('after_switch_theme', function () {
    vs_ensure_roles();
    vs_ensure_pages();
    update_option('permalink_structure', '/%postname%/');
    update_option('blogname', 'Valencia Stetic');
    update_option('blogdescription', 'Centro de Estética y Cuidado Facial y Corporal en Pereira');
    update_option('timezone_string', 'America/Bogota');
    // Contenido de ejemplo de WordPress: se envía a la papelera (recuperable)
    $hello = get_page_by_path('hello-world', OBJECT, 'post');
    if ($hello) wp_trash_post($hello->ID);
    $sample = get_page_by_path('sample-page', OBJECT, 'page');
    if ($sample) wp_trash_post($sample->ID);
    flush_rewrite_rules();
});

add_action('admin_init', 'vs_ensure_roles');

/* Páginas nuevas del tema (legales): se crean una sola vez al actualizar */
add_action('admin_init', function () {
    if (get_option('vs_pages_v') !== '2') {
        vs_ensure_pages();
        update_option('vs_pages_v', '2');
        flush_rewrite_rules();
    }
});
