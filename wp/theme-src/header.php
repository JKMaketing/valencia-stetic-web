<!doctype html>
<html lang="es-CO" class="no-js" data-root="<?php echo esc_url(trailingslashit(home_url('/'))); ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<?php wp_head(); ?>
<script>document.documentElement.className='js'</script>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<?php echo vs_render_tpl('header.html'); // plantilla propia del tema ?>
<main id="main">
