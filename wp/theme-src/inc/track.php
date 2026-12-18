<?php
/* Medición: etiqueta de Google (GA4 + Ads) y píxel de Meta. Solo se cargan si hay IDs en Ajustes.
   No se cuentan las visitas de quien tiene sesión iniciada en el panel (equipo y administración). */
if (!defined('ABSPATH')) exit;

function vs_track_ids() {
    return [
        'gtm' => vs_cfg('gtm'),
        'ga' => vs_cfg('ga'),
        'aw' => vs_cfg('aw'),
        'meta' => vs_cfg('meta'),
        'awl' => array_filter(['agenda' => vs_cfg('awl_agenda'), 'whatsapp' => vs_cfg('awl_wa'), 'diagnostico' => vs_cfg('awl_diag')]),
    ];
}

function vs_track_active() {
    if (is_admin() || is_user_logged_in()) return false;
    $t = vs_track_ids();
    return $t['gtm'] !== '' || $t['ga'] !== '' || $t['aw'] !== '' || $t['meta'] !== '';
}

add_action('wp_head', function () {
    if (!vs_track_active()) return;
    $t = vs_track_ids();
    $first = $t['ga'] !== '' ? $t['ga'] : $t['aw'];
    if ($t['gtm'] !== '') {
        /* Modo consentimiento por defecto "denegado" y luego Tag Manager (carga GA4 y Ads desde el contenedor) */
        echo '<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}'
            . 'gtag("consent","default",{ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:"denied",wait_for_update:500});'
            . 'try{if(localStorage.getItem("vs_consent")==="granted")gtag("consent","update",{ad_storage:"granted",ad_user_data:"granted",ad_personalization:"granted",analytics_storage:"granted"})}catch(e){}'
            . '(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({"gtm.start":new Date().getTime(),event:"gtm.js"});var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.async=true;j.src="https://www.googletagmanager.com/gtm.js?id="+i;f.parentNode.insertBefore(j,f)})(window,document,"script","dataLayer",' . wp_json_encode($t['gtm']) . ');</script>' . "\n";
    } elseif ($first !== '') {
        echo '<script async src="https://www.googletagmanager.com/gtag/js?id=' . esc_attr($first) . '"></script>' . "\n";
        echo '<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}'
            . 'gtag("consent","default",{ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:"denied",wait_for_update:500});'
            . 'try{if(localStorage.getItem("vs_consent")==="granted")gtag("consent","update",{ad_storage:"granted",ad_user_data:"granted",ad_personalization:"granted",analytics_storage:"granted"})}catch(e){}'
            . 'gtag("js",new Date());';
        if ($t['ga'] !== '') echo 'gtag("config",' . wp_json_encode($t['ga']) . ');';
        if ($t['aw'] !== '') echo 'gtag("config",' . wp_json_encode($t['aw']) . ');';
        echo "</script>\n";
    }
    if ($t['meta'] !== '') {
        echo '<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,"script","https://connect.facebook.net/en_US/fbevents.js");var c="revoke";try{if(localStorage.getItem("vs_consent")==="granted")c="grant"}catch(e){}fbq("consent",c);fbq("init",' . wp_json_encode($t['meta']) . ');fbq("track","PageView");</script>' . "\n";
    }
}, 4);

add_action('wp_enqueue_scripts', function () {
    if (!vs_track_active()) return;
    $t = vs_track_ids();
    wp_enqueue_script('vs-track', VS_URI . '/assets/js/track.js', [], VS_VER, true);
    wp_add_inline_script('vs-track', 'window.VS_TRACK=' . wp_json_encode(['gtm' => $t['gtm'], 'ga' => $t['ga'], 'aw' => $t['aw'], 'meta' => $t['meta'], 'awl' => (object) $t['awl']]) . ';', 'before');
}, 101);

/* Verificación de propiedad en Google Search Console (etiqueta meta pública) */
add_action('wp_head', function () {
    echo '<meta name="google-site-verification" content="P8bR30oOwBHjyzyQk1wsHscsPxhrRhStV6glD549yVI">' . "\n";
}, 3);
