<?php
if (!defined('ABSPATH')) exit;

/*
 * Disponibilidad desde Google Calendar (solo lectura).
 * La agenda se consulta mediante un enlace de Google Apps Script propiedad de la estética que
 * devuelve únicamente tramos ocupados (sin nombres ni datos de clientes).
 * Esta ruta nunca crea ni confirma citas: la reserva sigue siendo un mensaje de WhatsApp.
 */
add_action('rest_api_init', function () {
    register_rest_route('vs/v1', '/disponibilidad', [
        'methods'             => 'GET',
        'permission_callback' => '__return_true',
        'callback'            => 'vs_rest_disponibilidad',
    ]);
});

function vs_rest_disponibilidad() {
    $url = trim((string) vs_cfg('agenda'));
    $cap = max(1, (int) vs_cfg('cupos'));
    if ($url === '' || strpos($url, 'https://script.google.com/') !== 0) {
        return new WP_REST_Response(['ok' => false, 'error' => 'sin_agenda'], 200);
    }
    $key = 'vs_agenda_' . md5($url);
    $data = get_transient($key);
    if ($data === false) {
        $res = wp_remote_get($url, ['timeout' => 12, 'redirection' => 5, 'headers' => ['Accept' => 'application/json']]);
        $body = is_wp_error($res) ? '' : wp_remote_retrieve_body($res);
        $json = json_decode($body, true);
        if (!is_array($json) || !isset($json['dias']) || !is_array($json['dias'])) {
            $stale = get_option($key . '_last');
            if (is_array($stale)) { $data = $stale; }
            else return new WP_REST_Response(['ok' => false, 'error' => 'agenda_no_disponible'], 200);
        } else {
            $dias = [];
            foreach ($json['dias'] as $fecha => $tramos) {
                if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $fecha) || !is_array($tramos)) continue;
                foreach ($tramos as $t) {
                    if (!is_array($t) || count($t) < 2) continue;
                    $dias[$fecha][] = [max(0, (int) $t[0]), min(1440, (int) $t[1]), !empty($t[2]) ? 1 : 0];
                }
            }
            $data = ['dias' => $dias, 'gen' => time()];
            set_transient($key, $data, 120);
            update_option($key . '_last', $data, false);
        }
    }
    $r = new WP_REST_Response(['ok' => true, 'cap' => $cap, 'dias' => (object) $data['dias']], 200);
    $r->header('Cache-Control', 'no-store');
    return $r;
}
