<?php
/**
 * The editor canvas: a minimal front-end document shown in the editor's
 * iframe.
 *
 * URL: `home_url( '/?wee-canvas=<post_id>&_wpnonce=<nonce>' )` (see url()),
 * with the same scheme as the current request, so the editor (wp-admin) and
 * the canvas are same-origin on a normal install.
 *
 * On `template_redirect` (priority -100, before the admin bar and canonical
 * redirects) a request with `wee-canvas` is checked (nonce action
 * `wee_canvas_<id>` and Support\EditAccess) and answered with:
 *
 *     <!DOCTYPE html> ... wp_head() (the theme's styles, the
 *     `wee-builder-frontend` stylesheet, assets/canvas.css) ...
 *     <body class="wee-canvas-body ..."><div id="wee-canvas-root" class="wee-builder"></div>
 *     ... wp_footer() (assets/canvas.js) ...
 *
 * then exits. assets/canvas.js exposes `window.weeCanvas` (setContent,
 * setSelection, setHover) and posts click/hover/contextmenu/keydown events
 * to the parent editor (contract in src/editor/canvas/CanvasBridge.js). The
 * admin bar is off, the page is not cached, not indexed, and can only be
 * framed by the same origin. A failed check answers 403 (or 404) and serves
 * nothing of the post.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Canvas;

use WeeBuilder\Assets;
use WeeBuilder\Frontend;
use WeeBuilder\Support\EditAccess;
use WP_Error;

defined( 'ABSPATH' ) || exit;

final class CanvasPage {

	/**
	 * Query argument carrying the post id.
	 */
	public const QUERY_ARG = 'wee-canvas';

	/**
	 * Script and style handle.
	 */
	public const HANDLE = 'wee-builder-canvas';

	/**
	 * Hook into WordPress. Safe to call more than once.
	 */
	public static function hooks(): void {
		if ( false === has_action( 'template_redirect', array( self::class, 'maybe_serve' ) ) ) {
			add_action( 'template_redirect', array( self::class, 'maybe_serve' ), -100 );
		}
	}

	/**
	 * Nonce action for a post's canvas.
	 */
	public static function nonce_action( int $post_id ): string {
		return 'wee_canvas_' . $post_id;
	}

	/**
	 * Canvas URL for a post (includes the nonce for the current user).
	 */
	public static function url( int $post_id ): string {
		// wee-patch-1309, wee-patch-1387: the post's own page, or the page a template is shown on.
		$page = PagePreview::applies( $post_id ) ? PagePreview::args( $post_id ) : PagePreview::host( $post_id );

		return add_query_arg(
			array(
				self::QUERY_ARG => $post_id,
				'_wpnonce'      => wp_create_nonce( self::nonce_action( $post_id ) ),
			) + $page,
			set_url_scheme( home_url( '/' ) )
		);
	}

	/**
	 * Post id requested by the current URL, or 0.
	 */
	public static function requested_id(): int {
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- verified in check().
		return isset( $_GET[ self::QUERY_ARG ] ) && is_scalar( $_GET[ self::QUERY_ARG ] ) ? absint( wp_unslash( $_GET[ self::QUERY_ARG ] ) ) : 0;
	}

	/**
	 * Nonce + access check for the current request.
	 *
	 * @return true|WP_Error
	 */
	public static function check( int $post_id ): bool|WP_Error {
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- this is the verification.
		$nonce = isset( $_GET['_wpnonce'] ) && is_string( $_GET['_wpnonce'] ) ? sanitize_text_field( wp_unslash( $_GET['_wpnonce'] ) ) : '';

		if ( $post_id <= 0 || ! wp_verify_nonce( $nonce, self::nonce_action( $post_id ) ) ) {
			return new WP_Error( 'wee_builder_canvas_nonce', __( 'This preview link has expired. Reload the editor.', 'wee-builder' ), array( 'status' => 403 ) );
		}

		return EditAccess::check( $post_id );
	}

	/**
	 * `template_redirect` (-100): serve the canvas and exit when requested.
	 */
	public static function maybe_serve(): void {
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- presence check only.
		if ( ! isset( $_GET[ self::QUERY_ARG ] ) ) {
			return;
		}

		$post_id = self::requested_id();
		$check   = self::check( $post_id );

		if ( $check instanceof WP_Error ) {
			$data = $check->get_error_data();
			wp_die(
				esc_html( $check->get_error_message() ),
				esc_html__( 'Wee-Builder', 'wee-builder' ),
				array( 'response' => is_array( $data ) && isset( $data['status'] ) ? (int) $data['status'] : 403 )
			);
		}

		self::prepare();

		if ( ! headers_sent() ) {
			nocache_headers();
			send_frame_options_header();
			header( 'X-Robots-Tag: noindex, nofollow' );
			header( 'Content-Type: text/html; charset=' . get_option( 'blog_charset' ) );
		}

		// The post's own page answers, with its content swapped for the canvas root.
		if ( PagePreview::applies( $post_id ) && get_queried_object_id() === $post_id ) {
			PagePreview::start( $post_id );
			return;
		}

		// wee-patch-1387: a template is edited inside a page it is used on.
		if ( ! PagePreview::applies( $post_id ) && PagePreview::host( $post_id ) ) {
			PagePreview::start( $post_id, true );
			return;
		}

		echo self::document(); // phpcs:ignore WordPress.Security.EscapeOutput -- built from escaped parts and core template tags.
		exit;
	}

	/**
	 * Request setup for the canvas: no admin bar, no front-end builder
	 * render of the queried post (the editor sends the content), our assets.
	 */
	public static function prepare(): void {
		add_filter( 'show_admin_bar', '__return_false' );
		add_filter( 'wee_builder_extras_rail', '__return_false' ); // wee-patch-1406.
		remove_action( 'wp_enqueue_scripts', array( Frontend::class, 'enqueue_for_queried' ) );
		add_action( 'wp_enqueue_scripts', array( self::class, 'enqueue' ), 100 );
	}

	/**
	 * Canvas script extensions (handle => file), loaded after assets/canvas.js.
	 *
	 * @var array<string,string>
	 */
	public const EXTENSIONS = array(
		'wee-builder-canvas-overlay' => 'assets/canvas-overlay.js',
		'wee-builder-canvas-inline'  => 'assets/canvas-inline.js',
		'wee-builder-canvas-fonts'   => 'assets/canvas-fonts.js',
		'wee-builder-canvas-drag'    => 'assets/canvas-drag.js',
		'wee-builder-canvas-widgets' => 'assets/canvas-widgets.js',
	);

	/**
	 * Element scripts that also run in the canvas (they are started again by
	 * canvas-widgets.js whenever the canvas content is replaced).
	 *
	 * @var string[]
	 */
	public const ELEMENT_SCRIPTS = array( Assets::TABS, Assets::ACCORDION, Assets::NAV_MENU, Assets::INTERACTIONS, Assets::SITE_UI, Assets::CAROUSEL, Assets::WIDGETS, Assets::COUNTER, Assets::TOC, Assets::OSM ); // wee-patch-1301 // wee-patch-1300: sliders, pricing toggles.

	/**
	 * `wp_enqueue_scripts`: the frontend stylesheet, canvas.css and canvas.js.
	 */
	public static function enqueue(): void {
		Frontend::register_style();
		wp_enqueue_style( Frontend::HANDLE );
		wp_enqueue_style(
			self::HANDLE,
			plugins_url( 'assets/canvas.css', WEE_BUILDER_FILE ),
			array( Frontend::HANDLE ),
			self::asset_version( 'assets/canvas.css' )
		);
		wp_enqueue_script(
			self::HANDLE,
			plugins_url( 'assets/canvas.js', WEE_BUILDER_FILE ),
			array(),
			self::asset_version( 'assets/canvas.js' ),
			true
		);

		// Tabs, Accordion and Nav Menu behave in the canvas as on the page.
		Assets::register();
		foreach ( self::ELEMENT_SCRIPTS as $handle ) {
			wp_enqueue_script( $handle );
		}

		// P3 extensions (toolbars, inline editing, drag and resize), after the core.
		foreach ( self::EXTENSIONS as $handle => $file ) {
			wp_enqueue_script(
				$handle,
				plugins_url( $file, WEE_BUILDER_FILE ),
				array( self::HANDLE ),
				self::asset_version( $file ),
				true
			);
		}
	}

	/**
	 * The canvas HTML document.
	 */
	public static function document(): string {
		ob_start();
		?>
<!DOCTYPE html>
<html <?php language_attributes(); ?> class="wee-canvas-html">
<head>
<meta charset="<?php echo esc_attr( get_option( 'blog_charset' ) ); ?>">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
		<?php wp_head(); ?>
</head>
<body class="<?php echo esc_attr( implode( ' ', array_merge( array( 'wee-canvas-body' ), is_rtl() ? array( 'rtl' ) : array() ) ) ); ?>">
<div id="wee-canvas-root" class="wee-builder"></div>
		<?php wp_footer(); ?>
</body>
</html>
		<?php
		return (string) ob_get_clean();
	}

	/**
	 * Cache-busting version: the plugin version plus the file's mtime.
	 */
	private static function asset_version( string $relative ): string {
		$file = WEE_BUILDER_PATH . $relative;

		return WEE_BUILDER_VERSION . ( is_readable( $file ) ? '.' . (string) filemtime( $file ) : '' );
	}
}
