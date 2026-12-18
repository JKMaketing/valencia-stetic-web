<?php
if (!defined('ABSPATH')) exit;

/* ───────── Menú ───────── */
add_action('admin_menu', function () {
    add_menu_page('Contenido del sitio', 'Contenido del sitio', 'vs_edit_content', 'vs-contenido', 'vs_page_contenido', 'dashicons-edit-page', 3);
    add_submenu_page('vs-contenido', 'Textos e imágenes', 'Textos e imágenes', 'vs_edit_content', 'vs-contenido', 'vs_page_contenido');
    add_submenu_page('vs-contenido', 'Servicios y precios', 'Servicios y precios', 'vs_edit_content', 'vs-servicios', 'vs_page_servicios');
    add_submenu_page('vs-contenido', 'Ajustes', 'Ajustes', 'vs_edit_content', 'vs-ajustes', 'vs_page_ajustes');
});

// El perfil "Equipo Valencia Stetic" solo ve lo necesario.
add_action('admin_menu', function () {
    if (current_user_can('manage_options')) return;
    global $menu;
    $keep = ['vs-contenido', 'upload.php', 'profile.php'];
    if (is_array($menu)) {
        foreach ($menu as $item) {
            if (isset($item[2]) && !in_array($item[2], $keep, true) && strpos($item[4] ?? '', 'wp-menu-separator') === false) remove_menu_page($item[2]);
        }
    }
}, 9999);

add_action('admin_init', function () {
    if (current_user_can('manage_options') || !current_user_can('vs_edit_content')) return;
    global $pagenow;
    if ($pagenow === 'index.php') { wp_safe_redirect(admin_url('admin.php?page=vs-contenido')); exit; }
});

add_filter('login_redirect', function ($to, $req, $user) {
    if ($user instanceof WP_User && !user_can($user, 'manage_options') && user_can($user, 'vs_edit_content')) return admin_url('admin.php?page=vs-contenido');
    return $to;
}, 10, 3);

add_action('admin_bar_menu', function ($bar) {
    if (current_user_can('manage_options')) return;
    foreach (['wp-logo', 'new-content', 'comments', 'updates', 'customize', 'search'] as $n) $bar->remove_node($n);
}, 999);

add_action('admin_head', function () {
    if (!isset($_GET['page']) || strpos($_GET['page'], 'vs-') !== 0) return;
    echo '<style>
    .vs-wrap{max-width:1000px}
    .vs-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0}
    .vs-tabs a{padding:8px 14px;border-radius:999px;background:#fff;border:1px solid #c3c4c7;text-decoration:none;color:#1d2327}
    .vs-tabs a.on{background:#00B7E6;border-color:#00B7E6;color:#06303d;font-weight:600}
    .vs-sec{margin:22px 0 6px;padding:8px 12px;background:#e9f9ff;border-left:4px solid #00B7E6;font-size:15px}
    .vs-row{display:grid;grid-template-columns:230px 1fr;gap:14px;padding:10px 0;border-bottom:1px solid #eee}
    .vs-row label{font-weight:600}
    .vs-row .orig{display:block;color:#757575;font-size:12px;margin-top:4px}
    .vs-row textarea,.vs-row input[type=text],.vs-row input[type=number],.vs-row input[type=url]{width:100%}
    .vs-img img{max-width:240px;height:auto;display:block;margin-bottom:8px;border-radius:8px;border:1px solid #ddd}
    .vs-bar{position:sticky;top:32px;z-index:5;background:#f0f0f1;padding:10px 0;display:flex;gap:10px;align-items:center}
    .vs-help{background:#fff;border:1px solid #c3c4c7;border-radius:8px;padding:12px 16px;margin:12px 0}
    .vs-svc{width:100%;border-collapse:collapse;background:#fff}
    .vs-svc th,.vs-svc td{padding:6px 8px;border-bottom:1px solid #eee;vertical-align:top;text-align:left}
    .vs-svc input[type=text],.vs-svc input[type=number],.vs-svc textarea{width:100%}
    @media(max-width:782px){.vs-row{grid-template-columns:1fr}}
    </style>';
});

function vs_notice() {
    if (!empty($_GET['saved'])) echo '<div class="notice notice-success is-dismissible"><p>Cambios guardados. Ya se ven en el sitio.</p></div>';
}

function vs_purge_cache() {
    wp_cache_flush();
    do_action('litespeed_purge_all');
    do_action('wpfc_clear_all_cache');
    do_action('hostinger_purge_cache');
}

/* ───────── Textos e imágenes ───────── */
function vs_tab_fields($tab) {
    $m = vs_map();
    if ($tab === 'site') return $m['site']['fields'];
    return isset($m['pages'][$tab]) ? $m['pages'][$tab]['fields'] : [];
}

function vs_page_contenido() {
    if (!current_user_can('vs_edit_content')) wp_die('Sin permiso.');
    $m = vs_map();
    $tab = isset($_GET['tab']) ? sanitize_key($_GET['tab']) : 'home';
    if ($tab !== 'site' && !isset($m['pages'][$tab])) $tab = 'home';
    $c = vs_content();
    wp_enqueue_media();
    echo '<div class="wrap vs-wrap"><h1>Contenido del sitio</h1>';
    vs_notice();
    echo '<div class="vs-help"><strong>Cómo se usa:</strong> elige la página, cambia el texto o la imagen y pulsa <em>Guardar cambios</em>. '
        . 'Para <strong>negrita</strong> escribe **así**; para <em>cursiva</em> escribe _así_. Un <strong>salto de línea</strong> es Enter. '
        . 'Para una imagen: pulsa <em>Cambiar imagen</em> y elige o sube una de la biblioteca (mejor en formato horizontal o cuadrado y menor a 500 KB). '
        . '<em>Restaurar</em> vuelve al texto o foto original.</div>';
    echo '<div class="vs-tabs">';
    foreach ($m['pages'] as $id => $p) {
        echo '<a class="' . ($tab === $id ? 'on' : '') . '" href="' . esc_url(admin_url('admin.php?page=vs-contenido&tab=' . $id)) . '">' . esc_html($p['name']) . '</a>';
    }
    echo '<a class="' . ($tab === 'site' ? 'on' : '') . '" href="' . esc_url(admin_url('admin.php?page=vs-contenido&tab=site')) . '">Encabezado y pie</a>';
    echo '</div>';
    $url = $tab === 'site' ? home_url('/') : home_url($m['pages'][$tab]['path']);
    echo '<form method="post" action="' . esc_url(admin_url('admin-post.php')) . '">';
    wp_nonce_field('vs_save_content');
    echo '<input type="hidden" name="action" value="vs_save_content"><input type="hidden" name="tab" value="' . esc_attr($tab) . '">';
    echo '<div class="vs-bar"><button class="button button-primary button-large" type="submit">Guardar cambios</button> <a class="button button-large" target="_blank" href="' . esc_url($url) . '">Ver la página</a></div>';
    $sec = null;
    foreach (vs_tab_fields($tab) as $f) {
        if ($f['sec'] !== $sec) { $sec = $f['sec']; echo '<h2 class="vs-sec">' . esc_html($sec) . '</h2>'; }
        $k = $f['k'];
        $id = 'f_' . md5($k);
        echo '<div class="vs-row"><div><label for="' . esc_attr($id) . '">' . esc_html($f['type']) . '</label>';
        if (!empty($f['hint']) && $f['kind'] === 'img') echo '<span class="orig">' . esc_html($f['hint']) . '</span>';
        echo '</div><div>';
        if ($f['kind'] === 'img') {
            $cur = isset($c[$k]) ? $c[$k] : '';
            $show = $cur !== '' ? $cur : VS_URI . '/assets/' . $f['def'];
            echo '<div class="vs-img" data-def="' . esc_url(VS_URI . '/assets/' . $f['def']) . '"><img src="' . esc_url($show) . '" alt="">'
                . '<input type="hidden" id="' . esc_attr($id) . '" name="f[' . esc_attr($k) . ']" value="' . esc_attr($cur) . '">'
                . '<button type="button" class="button vs-pick">Cambiar imagen</button> <button type="button" class="button-link vs-reset">Restaurar la original</button></div>';
        } else {
            $val = vs_val($k);
            $long = strlen($val) > 90 || strpos($val, "\n") !== false;
            if ($long) echo '<textarea id="' . esc_attr($id) . '" name="f[' . esc_attr($k) . ']" rows="' . min(8, max(3, (int) ceil(strlen($val) / 90) + substr_count($val, "\n"))) . '">' . esc_textarea($val) . '</textarea>';
            else echo '<input type="text" id="' . esc_attr($id) . '" name="f[' . esc_attr($k) . ']" value="' . esc_attr($val) . '">';
            $d = vs_defaults();
            if (isset($c[$k]) && isset($d[$k])) echo '<span class="orig">Original: ' . esc_html(mb_strimwidth($d[$k], 0, 100, '…')) . '</span>';
        }
        echo '</div></div>';
    }
    echo '<div class="vs-bar"><button class="button button-primary button-large" type="submit">Guardar cambios</button></div></form>';
    echo '<script>
    jQuery(function($){
      $(".vs-pick").on("click",function(e){e.preventDefault();var box=$(this).closest(".vs-img");
        var fr=wp.media({title:"Elige una imagen",button:{text:"Usar esta imagen"},multiple:false,library:{type:"image"}});
        fr.on("select",function(){var a=fr.state().get("selection").first().toJSON();var u=(a.sizes&&a.sizes.large)?a.sizes.large.url:a.url;box.find("input").val(u);box.find("img").attr("src",u);});fr.open();});
      $(".vs-reset").on("click",function(e){e.preventDefault();var box=$(this).closest(".vs-img");box.find("input").val("");box.find("img").attr("src",box.data("def"));});
    });</script>';
    echo '</div>';
}

add_action('admin_post_vs_save_content', function () {
    if (!current_user_can('vs_edit_content')) wp_die('Sin permiso.');
    check_admin_referer('vs_save_content');
    $tab = isset($_POST['tab']) ? sanitize_key($_POST['tab']) : 'home';
    $in = isset($_POST['f']) && is_array($_POST['f']) ? wp_unslash($_POST['f']) : [];
    $c = get_option('vs_content', []);
    if (!is_array($c)) $c = [];
    $d = vs_defaults();
    foreach (vs_tab_fields($tab) as $f) {
        $k = $f['k'];
        if (!array_key_exists($k, $in) || !is_string($in[$k])) continue;
        $v = $in[$k];
        if ($f['kind'] === 'img') {
            $v = esc_url_raw(trim($v));
            if ($v === '') unset($c[$k]); else $c[$k] = $v;
            continue;
        }
        $v = str_replace("\r\n", "\n", sanitize_textarea_field($v));
        if (isset($d[$k]) && $v === $d[$k]) unset($c[$k]); else $c[$k] = $v;
    }
    update_option('vs_content', $c, true);
    vs_purge_cache();
    wp_safe_redirect(add_query_arg(['page' => 'vs-contenido', 'tab' => $tab, 'saved' => 1], admin_url('admin.php')));
    exit;
});

/* ───────── Servicios y precios ───────── */
function vs_page_servicios() {
    if (!current_user_can('vs_edit_content')) wp_die('Sin permiso.');
    $base = json_decode(file_get_contents(VS_DIR . '/inc/servicios.json'), true);
    $ov = get_option('vs_servicios', []);
    if (!is_array($ov)) $ov = [];
    wp_enqueue_media();
    echo '<div class="wrap vs-wrap" style="max-width:1300px"><h1>Servicios y precios</h1>';
    vs_notice();
    echo '<div class="vs-help">Edita el nombre, el precio (en pesos, solo números), la duración en minutos, la descripción y la foto de cada servicio. '
        . 'Si un servicio tiene el precio vacío, la web muestra «según valoración». Marca <em>Ocultar</em> para quitarlo de la web sin borrarlo. '
        . 'Los campos que dejes como están usan el valor original.</div>';
    echo '<form method="post" action="' . esc_url(admin_url('admin-post.php')) . '">';
    wp_nonce_field('vs_save_servicios');
    echo '<input type="hidden" name="action" value="vs_save_servicios">';
    echo '<div class="vs-bar"><button class="button button-primary button-large" type="submit">Guardar cambios</button> <input type="search" id="vs-q" placeholder="Buscar servicio…" style="min-width:260px"></div>';
    echo '<table class="vs-svc"><thead><tr><th>Servicio</th><th style="width:120px">Precio (COP)</th><th style="width:90px">Minutos</th><th>Descripción</th><th style="width:150px">Foto</th><th style="width:70px">Ocultar</th></tr></thead><tbody>';
    foreach ($base as $x) {
        $id = $x['id'];
        $o = isset($ov[$id]) && is_array($ov[$id]) ? $ov[$id] : [];
        $n = isset($o['n']) ? $o['n'] : $x['n'];
        $p = isset($o['p']) ? $o['p'] : (isset($x['p']) ? $x['p'] : '');
        $mn = isset($o['m']) ? $o['m'] : (isset($x['m']) ? $x['m'] : '');
        $d = isset($o['d']) ? $o['d'] : (isset($x['d']) ? $x['d'] : '');
        $fo = isset($o['f']) ? $o['f'] : '';
        $img = $fo !== '' ? $fo : VS_URI . '/assets/img/' . $x['f'] . '.webp';
        $nm = 's[' . esc_attr($id) . ']';
        echo '<tr data-n="' . esc_attr(strtolower($x['n'] . ' ' . $x['c'])) . '"><td><input type="text" name="' . $nm . '[n]" value="' . esc_attr($n) . '"><small style="color:#757575">' . esc_html($x['c']) . '</small></td>'
            . '<td><input type="number" min="0" step="1000" name="' . $nm . '[p]" value="' . esc_attr($p) . '"></td>'
            . '<td><input type="number" min="0" step="5" name="' . $nm . '[m]" value="' . esc_attr($mn) . '"></td>'
            . '<td><textarea rows="3" name="' . $nm . '[d]">' . esc_textarea($d) . '</textarea></td>'
            . '<td><div class="vs-img" data-def="' . esc_url(VS_URI . '/assets/img/' . $x['f'] . '.webp') . '"><img src="' . esc_url($img) . '" alt="" style="max-width:130px"><input type="hidden" name="' . $nm . '[f]" value="' . esc_attr($fo) . '">'
            . '<button type="button" class="button vs-pick">Cambiar</button> <button type="button" class="button-link vs-reset">Original</button></div></td>'
            . '<td><input type="checkbox" name="' . $nm . '[hide]" value="1" ' . checked(!empty($o['hide']), true, false) . '></td></tr>';
    }
    echo '</tbody></table><div class="vs-bar"><button class="button button-primary button-large" type="submit">Guardar cambios</button></div></form>';
    echo '<script>
    jQuery(function($){
      $("#vs-q").on("input",function(){var q=this.value.toLowerCase();$(".vs-svc tbody tr").each(function(){$(this).toggle(!q||String($(this).data("n")).indexOf(q)>-1);});});
      $(".vs-pick").on("click",function(e){e.preventDefault();var box=$(this).closest(".vs-img");
        var fr=wp.media({title:"Elige una imagen",button:{text:"Usar esta imagen"},multiple:false,library:{type:"image"}});
        fr.on("select",function(){var a=fr.state().get("selection").first().toJSON();var u=(a.sizes&&a.sizes.medium_large)?a.sizes.medium_large.url:a.url;box.find("input").val(u);box.find("img").attr("src",u);});fr.open();});
      $(".vs-reset").on("click",function(e){e.preventDefault();var box=$(this).closest(".vs-img");box.find("input").val("");box.find("img").attr("src",box.data("def"));});
    });</script></div>';
}

add_action('admin_post_vs_save_servicios', function () {
    if (!current_user_can('vs_edit_content')) wp_die('Sin permiso.');
    check_admin_referer('vs_save_servicios');
    $base = json_decode(file_get_contents(VS_DIR . '/inc/servicios.json'), true);
    $in = isset($_POST['s']) && is_array($_POST['s']) ? wp_unslash($_POST['s']) : [];
    $out = [];
    foreach ($base as $x) {
        $id = $x['id'];
        if (!isset($in[$id]) || !is_array($in[$id])) continue;
        $r = $in[$id];
        $o = [];
        $n = isset($r['n']) ? sanitize_text_field($r['n']) : '';
        if ($n !== '' && $n !== $x['n']) $o['n'] = $n;
        $d = isset($r['d']) ? sanitize_textarea_field($r['d']) : '';
        if ($d !== '' && $d !== (isset($x['d']) ? $x['d'] : '')) $o['d'] = $d;
        $f = isset($r['f']) ? esc_url_raw(trim($r['f'])) : '';
        if ($f !== '') $o['f'] = $f;
        $p = isset($r['p']) ? preg_replace('/\D/', '', $r['p']) : '';
        $po = isset($x['p']) && $x['p'] !== null ? (string) $x['p'] : '';
        if ($p !== '' && $p !== $po) $o['p'] = (int) $p;
        $mn = isset($r['m']) ? preg_replace('/\D/', '', $r['m']) : '';
        $mo = isset($x['m']) ? (string) $x['m'] : '';
        if ($mn !== '' && $mn !== $mo) $o['m'] = (int) $mn;
        if (!empty($r['hide'])) $o['hide'] = 1;
        if ($o) $out[$id] = $o;
    }
    update_option('vs_servicios', $out, true);
    vs_purge_cache();
    wp_safe_redirect(add_query_arg(['page' => 'vs-servicios', 'saved' => 1], admin_url('admin.php')));
    exit;
});

/* ───────── Ajustes ───────── */
function vs_page_ajustes() {
    if (!current_user_can('vs_edit_content')) wp_die('Sin permiso.');
    echo '<div class="wrap vs-wrap"><h1>Ajustes</h1>';
    vs_notice();
    echo '<form method="post" action="' . esc_url(admin_url('admin-post.php')) . '">';
    wp_nonce_field('vs_save_ajustes');
    echo '<input type="hidden" name="action" value="vs_save_ajustes">';
    echo '<div class="vs-row"><div><label for="wa">WhatsApp de atención</label><span class="orig">Con indicativo y sin signos. Ej: 573145301120</span></div><div><input type="text" id="wa" name="wa" value="' . esc_attr(vs_cfg('wa')) . '"></div></div>';
    echo '<div class="vs-row"><div><label for="api">Servidor de agenda en línea</label><span class="orig">Déjalo vacío si aún no está activo. Si lo pones, la página de agendar muestra los horarios libres en tiempo real.</span></div><div><input type="url" id="api" name="api" placeholder="https://agenda.ejemplo.com" value="' . esc_attr(vs_cfg('api')) . '"></div></div>';
    echo '<div class="vs-row"><div><label for="agenda">Enlace de la agenda de Google</label><span class="orig">Hace que la página de agendar muestre solo los horarios libres del Google Calendar de la estética. No confirma citas: la cita siempre se gestiona por WhatsApp. Déjalo vacío para mostrar horarios sugeridos.</span></div><div><input type="url" id="agenda" name="agenda" placeholder="https://script.google.com/macros/s/…/exec" value="' . esc_attr(vs_cfg('agenda')) . '"></div></div>';
    echo '<div class="vs-row"><div><label for="cupos">Clientes que se atienden al mismo tiempo</label><span class="orig">Un horario deja de aparecer cuando ya hay esta cantidad de citas a esa hora en el calendario.</span></div><div><input type="number" min="1" max="20" id="cupos" name="cupos" value="' . esc_attr(vs_cfg('cupos')) . '"></div></div>';
    echo '<h2 style="margin-top:2rem">Medición y anuncios</h2><p class="description">Registra cada acción de la web (agendar, WhatsApp, pre-diagnóstico, mapa) para medir y optimizar campañas. Deja vacío lo que aún no uses; sin datos no se carga ninguna etiqueta. Las visitas de quien está con sesión iniciada en el panel no se cuentan.</p>';
    $f = function ($id, $label, $hint, $ph) {
        echo '<div class="vs-row"><div><label for="' . $id . '">' . $label . '</label><span class="orig">' . $hint . '</span></div><div><input type="text" id="' . $id . '" name="' . $id . '" placeholder="' . esc_attr($ph) . '" value="' . esc_attr(vs_cfg($id)) . '"></div></div>';
    };
    $f('gtm', 'Google Tag Manager (ID del contenedor)', 'Empieza por GTM-. Si se llena, Google Analytics y Ads se cargan desde Tag Manager (el ID G- queda de referencia).', 'GTM-XXXXXXX');
    $f('ga', 'Google Analytics (ID de medición)', 'Empieza por G-. Registra visitas y todas las acciones.', 'G-XXXXXXXXXX');
    $f('aw', 'Google Ads (ID de la cuenta)', 'Empieza por AW-. Solo cuando exista la cuenta de Google Ads.', 'AW-XXXXXXXXXX');
    $f('awl_agenda', 'Google Ads · etiqueta de conversión «Agendar»', 'La parte después de la barra en AW-123/ETIQUETA.', 'ETIQUETA');
    $f('awl_wa', 'Google Ads · etiqueta de conversión «WhatsApp»', 'Se dispara al tocar cualquier botón de WhatsApp.', 'ETIQUETA');
    $f('awl_diag', 'Google Ads · etiqueta de conversión «Pre-diagnóstico»', 'Se dispara cuando la persona termina el pre-diagnóstico.', 'ETIQUETA');
    $f('meta', 'Meta (ID del píxel)', 'Solo números. Registra PageView, Contacto, Agenda y Pre-diagnóstico.', '1234567890');
    echo '<p><button class="button button-primary button-large" type="submit">Guardar ajustes</button></p></form></div>';
}

add_action('admin_post_vs_save_ajustes', function () {
    if (!current_user_can('vs_edit_content')) wp_die('Sin permiso.');
    check_admin_referer('vs_save_ajustes');
    $wa = isset($_POST['wa']) ? preg_replace('/\D/', '', wp_unslash($_POST['wa'])) : '';
    $api = isset($_POST['api']) ? esc_url_raw(trim(wp_unslash($_POST['api']))) : '';
    $agenda = isset($_POST['agenda']) ? esc_url_raw(trim(wp_unslash($_POST['agenda']))) : '';
    if ($agenda !== '' && strpos($agenda, 'https://script.google.com/') !== 0) $agenda = '';
    $cupos = isset($_POST['cupos']) ? max(1, min(20, (int) $_POST['cupos'])) : 3;
    $pick = function ($k, $re) { $v = isset($_POST[$k]) ? trim(wp_unslash($_POST[$k])) : ''; return preg_match($re, $v) ? $v : ''; };
    update_option('vs_ajustes', [
        'wa' => $wa, 'api' => $api, 'agenda' => $agenda, 'cupos' => (string) $cupos,
        'gtm' => $pick('gtm', '/^GTM-[A-Z0-9]{4,12}$/'),
        'ga' => $pick('ga', '/^G-[A-Z0-9]{4,20}$/'),
        'aw' => $pick('aw', '/^AW-\d{6,14}$/'),
        'awl_agenda' => $pick('awl_agenda', '/^[A-Za-z0-9_-]{6,40}$/'),
        'awl_wa' => $pick('awl_wa', '/^[A-Za-z0-9_-]{6,40}$/'),
        'awl_diag' => $pick('awl_diag', '/^[A-Za-z0-9_-]{6,40}$/'),
        'meta' => $pick('meta', '/^\d{6,20}$/'),
    ], true);
    vs_purge_cache();
    wp_safe_redirect(add_query_arg(['page' => 'vs-ajustes', 'saved' => 1], admin_url('admin.php')));
    exit;
});
