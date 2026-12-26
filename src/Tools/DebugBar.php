<?php
/**
 * "WeellooW Debugger": an admin-bar menu listing the templates used on the viewed page. Patch 1352.
 *
 * @package WeeBuilder
 */

declare( strict_types=1 );

namespace WeeBuilder\Tools;

defined( 'ABSPATH' ) || exit;

final class DebugBar {

	public const OPTION = 'wee_builder_debug_bar';

	/** @var array<int,int> */
	private static array $used = array();

	private static string $file = '';

	public static function is_on(): bool {
		return '1' === get_option( self::OPTION, '0' );
	}

	public static function hooks(): void {
		add_action( 'wee_builder_embedded', array( self::class, 'collect' ) );
		add_filter( 'template_include', array( self::class, 'template' ), PHP_INT_MAX );
		add_action( 'admin_bar_menu', array( self::class, 'node' ), 200 );
		add_action( 'wp_footer', array( self::class, 'fill' ), 100000 );
	}

	public static function collect( int $post_id ): void {
		self::$used[ $post_id ] = $post_id;
	}

	/**
	 * @param mixed $template Template file.
	 * @return mixed
	 */
	public static function template( $template ) {
		self::$file = is_string( $template ) ? $template : '';

		return $template;
	}

	private static function visible(): bool {
		return ! is_admin() && self::is_on() && current_user_can( 'manage_options' ) && is_admin_bar_showing();
	}

	/** @param \WP_Admin_Bar $bar Bar. */
	public static function node( $bar ): void {
		if ( ! self::visible() ) {
			return;
		}

		$bar->add_node(
			array(
				'id'    => 'wee-debugger',
				'title' => esc_html__( 'WeellooW Debugger', 'wee-builder' ),
				'href'  => admin_url( 'admin.php?page=' . Tools::SLUG ),
			)
		);
		// Filled in the footer, once every header, footer and template has rendered.
		$bar->add_node(
			array(
				'id'     => 'wee-debugger-wait',
				'parent' => 'wee-debugger',
				'title'  => esc_html__( 'Loading', 'wee-builder' ),
			)
		);
	}

	/** @return array<int,array{label:string,url:string}> */
	private static function items(): array {
		$items = array();

		foreach ( self::$used as $id ) {
			$type = get_post_type( $id );
			$kind = (string) get_post_meta( $id, '_wee_template_kind', true );
			$obj  = $type ? get_post_type_object( $type ) : null;
			$name = '' !== $kind ? ucwords( str_replace( array( '-', '_' ), ' ', $kind ) ) : ( $obj ? (string) $obj->labels->singular_name : __( 'Design', 'wee-builder' ) );
			$title = get_the_title( $id );

			$items[] = array(
				'label' => $name . ': ' . ( '' !== $title ? html_entity_decode( $title, ENT_QUOTES, 'UTF-8' ) : '#' . $id ),
				'url'   => admin_url( 'admin.php?page=wee-editor&post=' . $id ),
			);
		}

		if ( '' !== self::$file ) {
			$items[] = array(
				'label' => __( 'Theme file', 'wee-builder' ) . ': ' . basename( self::$file ),
				'url'   => '',
			);
		}

		return $items;
	}

	public static function fill(): void {
		if ( ! self::visible() ) {
			return;
		}

		$json = wp_json_encode( self::items(), JSON_HEX_TAG | JSON_HEX_AMP );

		// The bar may print after this hook, so wait for the page to finish.
		echo '<script>document.addEventListener("DOMContentLoaded",function(){var w=document.getElementById("wp-admin-bar-wee-debugger-wait");if(!w)return;var u=w.parentNode;u.removeChild(w);' . $json . '.forEach(function(i){var li=document.createElement("li"),a=document.createElement(i.url?"a":"div");a.className="ab-item"+(i.url?"":" ab-empty-item");if(i.url)a.href=i.url;a.textContent=i.label;li.appendChild(a);u.appendChild(li)})});</script>'; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
	}
}
