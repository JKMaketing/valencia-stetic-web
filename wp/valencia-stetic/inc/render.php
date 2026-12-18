<?php
if (!defined('ABSPATH')) exit;

/* ───────── Datos ───────── */
function vs_map() {
    static $m = null;
    if ($m === null) {
        $m = json_decode(file_get_contents(VS_DIR . '/inc/map.json'), true);
        if (!is_array($m)) $m = ['pages' => [], 'site' => ['fields' => []], 'faq' => []];
    }
    return $m;
}

function vs_content() {
    static $c = null;
    if ($c === null) {
        $c = get_option('vs_content', []);
        if (!is_array($c)) $c = [];
    }
    return $c;
}

function vs_defaults() {
    static $d = null;
    if ($d === null) {
        $d = [];
        $m = vs_map();
        foreach ($m['pages'] as $p) foreach ($p['fields'] as $f) $d[$f['k']] = $f['def'];
        foreach ($m['site']['fields'] as $f) $d[$f['k']] = $f['def'];
    }
    return $d;
}

function vs_val($k) {
    $c = vs_content();
    if (isset($c[$k])) return $c[$k];
    $d = vs_defaults();
    return isset($d[$k]) ? $d[$k] : '';
}

function vs_cfg($k) {
    $a = get_option('vs_ajustes', []);
    if (!is_array($a)) $a = [];
    $def = ['wa' => '573145301120', 'api' => '', 'agenda' => '', 'cupos' => '3', 'gtm' => '', 'ga' => '', 'aw' => '', 'awl_agenda' => '', 'awl_wa' => '', 'awl_diag' => '', 'meta' => ''];
    return (isset($a[$k]) && $a[$k] !== '') ? $a[$k] : (isset($def[$k]) ? $def[$k] : '');
}

/* ───────── Formato ligero → HTML ───────── */
function vs_icon($name, $fill) {
    return '<svg class="ico' . ($fill ? ' fill' : '') . '" aria-hidden="true"><use href="#i-' . esc_attr($name) . '"/></svg>';
}

function vs_fmt($s) {
    $s = esc_html($s);
    $s = str_replace('{año}', gmdate('Y'), $s);
    $s = preg_replace('/\*\*(.+?)\*\*/su', '<strong>$1</strong>', $s);
    $s = preg_replace('/(?<![\w*])_(?!\s)(.+?)(?<!\s)_(?![\w*])/su', '<em>$1</em>', $s);
    $s = preg_replace_callback('/\[icono:([a-z0-9-]+)(:fill)?\]/', function ($m) {
        return vs_icon($m[1], !empty($m[2]));
    }, $s);
    $s = preg_replace_callback('/\[([^\]]+)\]\(([^)\s]+)\)/u', function ($m) {
        $u = html_entity_decode($m[2]);
        if ($u !== '' && $u[0] === '/') $u = home_url($u);
        $ext = preg_match('#^https?://#', $u) && strpos($u, home_url()) !== 0;
        return '<a href="' . esc_url($u) . '"' . ($ext ? ' target="_blank" rel="noopener"' : '') . '>' . $m[1] . '</a>';
    }, $s);
    return nl2br($s, false);
}

function vs_plain($s) {
    $s = preg_replace('/\[icono:[^\]]+\]/', '', $s);
    $s = preg_replace('/\[([^\]]+)\]\([^)\s]+\)/u', '$1', $s);
    $s = str_replace(['**'], '', $s);
    $s = preg_replace('/(?<![\w*])_(?!\s)(.+?)(?<!\s)_(?![\w*])/su', '$1', $s);
    $s = str_replace('{año}', gmdate('Y'), $s);
    return trim(preg_replace('/\s+/u', ' ', $s));
}

/* ───────── Página actual ───────── */
function vs_current_page() {
    static $cur = false;
    if ($cur !== false) return $cur;
    $cur = null;
    if (is_admin()) return $cur;
    if (is_front_page()) { $cur = 'home'; return $cur; }
    if (!is_singular('page')) return $cur;
    $slug = get_post_field('post_name', get_queried_object_id());
    $m = vs_map();
    foreach ($m['pages'] as $id => $p) {
        if ($id !== 'home' && $p['slug'] === $slug) { $cur = $id; break; }
    }
    return $cur;
}


/* Imágenes subidas: usa un tamaño razonable en vez del original pesado */
function vs_img_small($url, $size = 'medium_large') {
    if (!is_string($url) || $url === '' || strpos($url, '/wp-content/uploads/') === false) return $url;
    $map = get_transient('vs_imgmap');
    if (!is_array($map)) $map = [];
    $k = $size . '|' . $url;
    if (!isset($map[$k])) {
        $clean = preg_replace('/-scaled(\.[a-z]+)$/i', '$1', $url);
        $id = attachment_url_to_postid($url);
        if (!$id && $clean !== $url) $id = attachment_url_to_postid($clean);
        $small = $id ? wp_get_attachment_image_url($id, $size) : '';
        $map[$k] = $small ? $small : $url;
        set_transient('vs_imgmap', $map, 12 * HOUR_IN_SECONDS);
    }
    return $map[$k];
}

/* ───────── Servicios ───────── */
function vs_services() {
    static $s = null;
    if ($s !== null) return $s;
    $base = json_decode(file_get_contents(VS_DIR . '/inc/servicios.json'), true);
    if (!is_array($base)) $base = [];
    $ov = get_option('vs_servicios', []);
    if (!is_array($ov)) $ov = [];
    $s = [];
    foreach ($base as $x) {
        $id = $x['id'];
        if (isset($ov[$id]) && is_array($ov[$id])) {
            $o = $ov[$id];
            if (!empty($o['hide'])) continue;
            foreach (['n', 'd', 'f'] as $k) if (isset($o[$k]) && $o[$k] !== '') $x[$k] = $o[$k];
            if (isset($x['f']) && strpos($x['f'], 'http') === 0) $x['f'] = vs_img_small($x['f'], 'medium_large');
            foreach (['p', 'm'] as $k) if (isset($o[$k]) && $o[$k] !== '') $x[$k] = (int) $o[$k];
        }
        $s[] = $x;
    }
    return $s;
}

function vs_cop($n) {
    return '$' . number_format((float) $n, 0, ',', '.');
}

function vs_catalog() {
    $g = [];
    foreach (vs_services() as $x) {
        if (!empty($x['vig'])) continue;
        $g[$x['c']][] = $x;
    }
    $out = '';
    foreach ($g as $c => $list) {
        $out .= '<section style="grid-column:1/-1"><h2 style="font-size:1.4rem">' . esc_html($c) . '</h2><ul>';
        foreach ($list as $x) {
            $precio = isset($x['p']) && $x['p'] !== null ? vs_cop($x['p']) : 'según valoración';
            $out .= '<li><strong>' . esc_html($x['n']) . '</strong> — ' . esc_html($precio) . '. ' . esc_html(isset($x['d']) ? $x['d'] : '') . '</li>';
        }
        $out .= '</ul></section>';
    }
    return $out;
}

/* ───────── Plantillas ───────── */
function vs_cur_map($k) {
    $m = ['serv' => 'servicios', 'diag' => 'diagnostico', 'res' => 'reservar'];
    return isset($m[$k]) ? $m[$k] : '';
}

function vs_token($m) {
    $t = $m[1];
    $a = isset($m[2]) ? $m[2] : '';
    $b = isset($m[3]) ? $m[3] : '';
    switch ($t) {
        case 'T': return vs_fmt(vs_val($a));
        case 'X': return esc_attr(vs_val($a));
        case 'I':
            $c = vs_content();
            return esc_url(!empty($c[$a]) ? vs_img_small($c[$a], 'large') : VS_URI . '/assets/' . $b);
        case 'U': return esc_url(home_url($a));
        case 'A': return esc_url(VS_URI . '/assets/' . $a);
        case 'WA': return esc_attr(vs_cfg('wa'));
        case 'SITE': return untrailingslashit(home_url());
        case 'CUR': return vs_current_page() === vs_cur_map($a) ? 'aria-current="page"' : '';
        case 'CATALOG': return vs_catalog();
    }
    return $m[0];
}

function vs_render_tpl($file) {
    $html = file_get_contents(VS_DIR . '/templates/' . $file);
    return preg_replace_callback('/\[\[([A-Z]+)(?::([^\]|]*))?(?:\|([^\]]*))?\]\]/', 'vs_token', $html);
}

/* ───────── <head>: título, descripción, Open Graph, JSON-LD ───────── */
add_filter('pre_get_document_title', function ($t) {
    $p = vs_current_page();
    return $p ? vs_plain(vs_val($p . '.__title')) : $t;
});

add_action('wp_head', function () {
    $p = vs_current_page();
    $site = untrailingslashit(home_url());
    $icon = VS_URI . '/assets/img/favicon.png';
    if (!has_site_icon()) {
        echo '<link rel="icon" href="' . esc_url($icon) . '"><link rel="apple-touch-icon" href="' . esc_url($icon) . '">' . "\n";
    }
    echo '<meta name="theme-color" content="#00B7E6">' . "\n";
    if (!$p) return;
    $m = vs_map();
    $pg = $m['pages'][$p];
    $title = vs_plain(vs_val($p . '.__title'));
    $desc = vs_plain(vs_val($p . '.__desc'));
    $c = vs_content();
    $og = !empty($c[$p . '.og']) ? $c[$p . '.og'] : VS_URI . '/assets/img/' . $pg['og'];
    echo '<meta name="description" content="' . esc_attr($desc) . '">' . "\n";
    echo '<meta name="geo.region" content="CO-RIS"><meta name="geo.placename" content="Pereira"><meta name="geo.position" content="4.8088651;-75.6854501"><meta name="ICBM" content="4.8088651, -75.6854501">' . "\n";
    echo '<meta property="og:type" content="website"><meta property="og:locale" content="es_CO"><meta property="og:site_name" content="Valencia Stetic">' . "\n";
    echo '<meta property="og:title" content="' . esc_attr($title) . '"><meta property="og:description" content="' . esc_attr($desc) . '">' . "\n";
    echo '<meta property="og:url" content="' . esc_url($site . $pg['path']) . '"><meta property="og:image" content="' . esc_url($og) . '">' . "\n";
    echo '<meta name="twitter:card" content="summary_large_image">' . "\n";
    foreach ($pg['ld'] as $raw) {
        $json = str_replace('[[SITE]]', $site, $raw);
        $d = json_decode($json, true);
        if (!is_array($d)) continue;
        if (isset($d['@graph'])) foreach ($d['@graph'] as $gi => $gn) unset($d['@graph'][$gi]['aggregateRating']);
        unset($d['aggregateRating']);
        if ($p === 'home' && isset($d['@graph']) && !empty($m['faq'])) {
            foreach ($d['@graph'] as $i => $node) {
                if (isset($node['@type']) && $node['@type'] === 'FAQPage') {
                    $q = [];
                    foreach ($m['faq'] as $pair) {
                        $q[] = ['@type' => 'Question', 'name' => vs_plain(vs_val($pair[0])), 'acceptedAnswer' => ['@type' => 'Answer', 'text' => vs_plain(vs_val($pair[1]))]];
                    }
                    $d['@graph'][$i]['mainEntity'] = $q;
                }
            }
        }
        echo '<script type="application/ld+json">' . wp_json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) . '</script>' . "\n";
    }
}, 5);

/* ───────── Estilos y scripts ───────── */
add_action('wp_enqueue_scripts', function () {
    wp_dequeue_style('wp-block-library');
    wp_dequeue_style('wp-block-library-theme');
    wp_dequeue_style('global-styles');
    wp_dequeue_style('classic-theme-styles');
    wp_enqueue_style('vs-fonts', 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap', [], null);
    wp_enqueue_style('vs-style', VS_URI . '/assets/css/style.css', ['vs-fonts'], VS_VER);
    wp_enqueue_style('vs-wp', VS_URI . '/assets/css/wp-extra.css', ['vs-style'], VS_VER);

    wp_enqueue_script('vs-app', VS_URI . '/assets/js/app.js', [], VS_VER, true);
    $cfg = [
        'wa' => vs_cfg('wa'),
    ];
    $inline = 'window.VS_ASSETS=' . wp_json_encode(VS_URI . '/assets/') . ';'
        . 'window.VS_API=' . wp_json_encode(untrailingslashit(vs_cfg('api'))) . ';'
        . 'window.VS_AGENDA=' . wp_json_encode(vs_cfg('agenda') !== '' ? rest_url('vs/v1/disponibilidad') : '') . ';'
        . 'window.VS_CFG=' . wp_json_encode($cfg) . ';'
        . 'window.VS_SERVICIOS=' . wp_json_encode(vs_services(), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) . ';';
    wp_add_inline_script('vs-app', $inline, 'before');

    $p = vs_current_page();
    if ($p) {
        $m = vs_map();
        $prev = 'vs-app';
        foreach ($m['pages'][$p]['scripts'] as $f) {
            if ($f === 'data.js' || $f === 'config.js') continue;
            $h = 'vs-' . sanitize_key(basename($f, '.js'));
            wp_enqueue_script($h, VS_URI . '/assets/js/' . $f, [$prev], VS_VER, true);
            $prev = $h;
        }
    }
}, 100);

add_action('init', function () {
    remove_action('wp_head', 'print_emoji_detection_script', 7);
    remove_action('wp_print_styles', 'print_emoji_styles');
});
