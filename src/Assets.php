<?php
/**
 * Front-end scripts that elements ask for (Element::scripts()).
 *
 * Only registered here; Frontend enqueues a handle when a rendered
 * document contains an element that needs it, so pages without such an
 * element load no Wee-Builder JavaScript.
 *
 * - `wee-builder-counter` (assets/counter.js): counts the Counter element up
 *   when it scrolls into view. Plain ES5, footer, deferred.
 * - `wee-builder-tabs` (assets/tabs.js): WAI-ARIA tabs (click, arrow keys,
 *   Home/End) for the Tabs element.
 * - `wee-builder-accordion` (assets/accordion.js): "only one open" for the
 *   Accordion element (its <details> work without it).
 * - `wee-builder-nav-menu` (assets/nav-menu.js): the mobile menu toggle of
 *   the Nav Menu element.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder;

defined( 'ABSPATH' ) || exit;

final class Assets {

	/**
	 * Counter script handle.
	 */
	public const COUNTER = 'wee-builder-counter';

	/**
	 * Tabs script handle.
	 */
	public const TABS = 'wee-builder-tabs';

	/**
	 * Accordion script handle.
	 */
	public const ACCORDION = 'wee-builder-accordion';

	/**
	 * Nav menu script handle.
	 */
	public const NAV_MENU = 'wee-builder-nav-menu';

	/**
	 * Handle => file, relative to the plugin root.
	 *
	 * @var array<string,string>
	 */
	public const SCRIPTS = array(
		self::COUNTER   => 'assets/counter.js',
		self::TABS      => 'assets/tabs.js',
		self::ACCORDION => 'assets/accordion.js',
		self::NAV_MENU  => 'assets/nav-menu.js',
	);

	/**
	 * Register every element script once.
	 */
	public static function register(): void {
		foreach ( self::SCRIPTS as $handle => $file ) {
			if ( wp_script_is( $handle, 'registered' ) ) {
				continue;
			}

			$path = WEE_BUILDER_PATH . $file;

			wp_register_script(
				$handle,
				plugins_url( $file, WEE_BUILDER_FILE ),
				array(),
				WEE_BUILDER_VERSION . ( is_readable( $path ) ? '.' . (string) filemtime( $path ) : '' ),
				array(
					'in_footer' => true,
					'strategy'  => 'defer',
				)
			);
		}
	}
}
