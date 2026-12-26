<?php
/**
 * The full-screen editor page: `wp-admin/admin.php?page=wee-editor&post=<id>`.
 *
 * A hidden admin page (no menu entry). On its `load-` hook the request is
 * checked (Support\EditAccess: the post exists, can be built with
 * Wee-Builder, and the user can edit it; otherwise wp_die with 403/404),
 * and then a STANDALONE HTML document is printed and the request exits, so
 * no admin menu, admin bar, footer, admin notices or other plugins'
 * `admin_enqueue_scripts` assets reach the editor. It loads:
 *
 * - `wee-builder-editor` script: build/editor/app.js with the dependencies
 *   of build/editor/app.asset.php plus `wp-api-fetch` (the app calls
 *   `wp.apiFetch`; core's inline middleware on that handle adds the REST
 *   root and the X-WP-Nonce header), and `window.weeEditorConfig`
 *   (Admin\EditorConfig) printed before it;
 * - `wee-builder-editor` style: build/editor/app.css (app-rtl.css on RTL);
 * - wp_enqueue_media() for the image field's "Choose image" button.
 *
 * No block-editor (Gutenberg) script or style is loaded: only wp-element,
 * wp-i18n, react-jsx-runtime, wp-api-fetch and the media library.
 * When the build is missing, the page says to run `npm run build`.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Admin;

use WeeBuilder\Support\EditAccess;
use WP_Error;
use WP_Post;

defined( 'ABSPATH' ) || exit;

final class EditorPage {

	/**
	 * Admin page slug.
	 */
	public const SLUG = 'wee-editor';

	/**
	 * Script and style handle.
	 */
	public const HANDLE = 'wee-builder-editor';

	/**
	 * Handles a Gutenberg-free editor must never load (checked by tests).
	 */
	public const FORBIDDEN_HANDLES = array( 'wp-block-editor', 'wp-blocks', 'wp-editor', 'wp-edit-post', 'wp-edit-site', 'wp-block-library', 'wp-components', 'wp-format-library' );

	/**
	 * Hook into WordPress. Safe to call more than once.
	 */
	public static function hooks(): void {
		if ( false === has_action( 'admin_menu', array( self::class, 'register' ) ) ) {
			add_action( 'admin_menu', array( self::class, 'register' ) );
		}
	}

	/**
	 * `admin_menu`: the hidden page and its load hook.
	 */
	public static function register(): void {
		$hook = add_submenu_page(
			'',
			__( 'Wee-Builder', 'wee-builder' ),
			'',
			'read',
			self::SLUG,
			array( self::class, 'render_fallback' )
		);

		if ( is_string( $hook ) && '' !== $hook && false === has_action( 'load-' . $hook, array( self::class, 'load' ) ) ) {
			add_action( 'load-' . $hook, array( self::class, 'load' ) );
		}
	}

	/**
	 * Editor URL for a post.
	 */
	public static function url( int $post_id ): string {
		return admin_url( 'admin.php?page=' . self::SLUG . '&post=' . $post_id );
	}

	/**
	 * Post id from the current request, or 0.
	 */
	public static function requested_id(): int {
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- read-only page; access is checked by capability.
		return isset( $_GET['post'] ) && is_scalar( $_GET['post'] ) ? absint( wp_unslash( $_GET['post'] ) ) : 0;
	}

	/**
	 * `load-<hook>`: check, print the standalone editor document, exit.
	 */
	public static function load(): void {
		$post  = get_post( self::requested_id() );
		$check = EditAccess::check( $post instanceof WP_Post ? $post : 0 );

		if ( $check instanceof WP_Error ) {
			self::die_with( $check );
		}

		// Take the post lock (or keep the other user's, shown as a banner).
		// After a take over, go to the clean editor URL (P5): the one-time
		// take_over/_wpnonce arguments must not stay in the address bar,
		// where a reload or a bookmark would take the lock over again.
		$clean = PostLock::open( (int) $post->ID );

		if ( '' !== $clean && ! headers_sent() && wp_safe_redirect( $clean, 303, 'Wee-Builder' ) ) {
			exit;
		}

		// wee-patch-1346: an old link to a layout "previewing" a never-saved item opens the item itself.
		$new = isset( $_GET['wee_preview'] ) ? get_post( absint( wp_unslash( (string) $_GET['wee_preview'] ) ) ) : null; // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- read-only; access is checked below and again on arrival.

		if ( $new instanceof WP_Post && (int) $new->ID !== (int) $post->ID && 'auto-draft' === $new->post_status && current_user_can( 'edit_post', $new->ID ) ) {
			wp_safe_redirect( self::url( (int) $new->ID ) );
			exit;
		}

		$post  = self::keep_new_item( $post ); // wee-patch-1341
		$ready = self::enqueue( $post );

		if ( $ready instanceof WP_Error ) {
			self::die_with( $ready );
		}

		if ( ! headers_sent() ) {
			nocache_headers();
			send_frame_options_header();
			header( 'Content-Type: text/html; charset=' . get_option( 'blog_charset' ) );
		}

		echo self::document( $post ); // phpcs:ignore WordPress.Security.EscapeOutput -- built from escaped parts and core printers.
		exit;
	}

	/**
	 * A never-saved item (auto-draft) cannot be viewed, so opening it in the builder saves it as a draft (wee-patch-1341).
	 */
	private static function keep_new_item( WP_Post $post ): WP_Post {
		if ( 'auto-draft' !== $post->post_status ) {
			return $post;
		}

		add_filter( 'wp_insert_post_empty_content', '__return_false' );
		wp_update_post(
			array(
				'ID'          => (int) $post->ID,
				'post_status' => 'draft',
				// wee-patch-1342: never empty, or WordPress refuses to trash the untouched draft.
				'post_title'  => in_array( $post->post_title, array( '', 'AUTO-DRAFT', __( 'Auto Draft' ) ), true ) /* wee-patch-1343 */ ? __( 'Untitled', 'wee-builder' ) : wp_slash( $post->post_title ), // phpcs:ignore WordPress.WP.I18n.MissingArgDomain -- Core's placeholder title.
			)
		);
		remove_filter( 'wp_insert_post_empty_content', '__return_false' );

		$saved = get_post( (int) $post->ID );

		return $saved instanceof WP_Post ? $saved : $post;
	}

	/**
	 * Menu callback; never reached (load() exits first).
	 */
	public static function render_fallback(): void {}

	/**
	 * Register and enqueue the editor assets and config for $post.
	 *
	 * @return true|WP_Error WP_Error when build/editor is missing.
	 */
	public static function enqueue( WP_Post $post ): bool|WP_Error {
		$asset_file = WEE_BUILDER_PATH . 'build/editor/app.asset.php';

		if ( ! is_readable( $asset_file ) || ! is_readable( WEE_BUILDER_PATH . 'build/editor/app.js' ) ) {
			return new WP_Error( 'wee_builder_no_build', __( 'The Wee-Builder editor is not built. Run npm run build in the plugin folder.', 'wee-builder' ), array( 'status' => 500 ) );
		}

		$asset   = require $asset_file;
		$deps    = is_array( $asset ) && isset( $asset['dependencies'] ) && is_array( $asset['dependencies'] ) ? $asset['dependencies'] : array();
		$version = is_array( $asset ) && isset( $asset['version'] ) && is_string( $asset['version'] ) ? $asset['version'] : WEE_BUILDER_VERSION;
		$deps    = array_values( array_unique( array_merge( $deps, array( 'wp-api-fetch' ), self::addon_deps( $post ) ) ) );

		wp_register_script( self::HANDLE, plugins_url( 'build/editor/app.js', WEE_BUILDER_FILE ), $deps, $version, true );
		wp_add_inline_script( self::HANDLE, self::config_script( $post ), 'before' );
		wp_set_script_translations( self::HANDLE, 'wee-builder' );
		wp_enqueue_script( self::HANDLE );

		if ( is_readable( WEE_BUILDER_PATH . 'build/editor/app.css' ) ) {
			wp_register_style( self::HANDLE, plugins_url( 'build/editor/app.css', WEE_BUILDER_FILE ), array(), $version );
			wp_style_add_data( self::HANDLE, 'rtl', 'replace' );
			wp_enqueue_style( self::HANDLE );
		}

		do_action( 'wee_builder_editor_assets' ); // wee-patch-1353.

		wp_enqueue_media( array( 'post' => $post->ID ) );

		// The admin bar is never shown here; drop its assets.
		wp_dequeue_script( 'admin-bar' );
		wp_dequeue_style( 'admin-bar' );

		return true;
	}

	/**
	 * Script handles an add-on wants loaded before the editor (it registers
	 * them here, then returns their handles). The editor mounts add-on field
	 * widgets on its first render, so they must exist by then.
	 *
	 * @param WP_Post $post The post being edited.
	 * @return string[]
	 */
	private static function addon_deps( WP_Post $post ): array {
		/**
		 * Filters the extra script handles the editor depends on. Callbacks
		 * register their script (wp_register_script) and return its handle.
		 * Block editor handles are refused.
		 *
		 * @param string[] $handles Handles.
		 * @param WP_Post  $post    The post being edited.
		 */
		$handles = apply_filters( 'wee_builder_editor_script_deps', array(), $post );
		$out     = array();

		foreach ( is_array( $handles ) ? $handles : array() as $handle ) {
			if ( is_string( $handle ) && ! in_array( $handle, self::FORBIDDEN_HANDLES, true ) && wp_script_is( $handle, 'registered' ) ) {
				$out[] = $handle;
			}
		}

		return $out;
	}

	/**
	 * `window.weeEditorConfig = {...};` for $post.
	 */
	public static function config_script( WP_Post $post ): string {
		$json = wp_json_encode( EditorConfig::build( $post ), JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE );

		return 'window.weeEditorConfig = ' . ( is_string( $json ) ? $json : '{}' ) . ';';
	}

	/**
	 * The standalone editor document (assets must be enqueued first).
	 */
	public static function document( WP_Post $post ): string {
		/* translators: %s: post title. */
		$title = sprintf( __( 'Wee-Builder: %s', 'wee-builder' ), '' !== $post->post_title ? $post->post_title : __( '(no title)', 'wee-builder' ) );

		ob_start();
		?>
<!DOCTYPE html>
<html <?php language_attributes(); ?> class="wee-editor-html">
<head>
<meta charset="<?php echo esc_attr( get_option( 'blog_charset' ) ); ?>">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title><?php echo esc_html( wp_strip_all_tags( $title ) ); ?></title>
		<?php
		// Print the queues directly: no wp_print_styles / admin_print_* actions, so
		// other plugins' admin output (and deprecated core printers) stay out.
		wp_styles()->do_items();
		wp_scripts()->do_head_items();
		?>
</head>
<body class="<?php echo esc_attr( implode( ' ', array_merge( array( 'wee-editor-body', 'wp-core-ui' ), is_rtl() ? array( 'rtl' ) : array() ) ) ); ?>">
<div id="wee-editor-root"></div>
<noscript><p><?php esc_html_e( 'The Wee-Builder editor needs JavaScript.', 'wee-builder' ); ?></p></noscript>
		<?php
		if ( function_exists( 'wp_print_media_templates' ) && did_action( 'wp_enqueue_media' ) ) {
			wp_print_media_templates();
		}
		wp_styles()->do_items();
		wp_scripts()->do_footer_items();
		?>
</body>
</html>
		<?php
		return (string) ob_get_clean();
	}

	/**
	 * wp_die() with the error's message and status.
	 */
	private static function die_with( WP_Error $error ): void {
		$data = $error->get_error_data();

		wp_die(
			esc_html( $error->get_error_message() ),
			esc_html__( 'Wee-Builder', 'wee-builder' ),
			array(
				'response'  => is_array( $data ) && isset( $data['status'] ) ? (int) $data['status'] : 403,
				'back_link' => true,
			)
		);
	}
}
