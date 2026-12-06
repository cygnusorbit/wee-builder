<?php
/**
 * Theme-support API: lets any theme tell Wee-Builder that it integrates.
 *
 * A theme opts in with `add_theme_support( 'wee-builder', array( ... ) )`.
 * Recognised keys: `global_styles` (bool), `templates` (bool). The plugin
 * never requires a particular theme; with no theme support, callers get
 * their own defaults.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder;

defined( 'ABSPATH' ) || exit;

final class ThemeSupport {

	/**
	 * Theme-support feature name.
	 */
	private const FEATURE = 'wee-builder';

	/**
	 * Whether the active theme declared support for Wee-Builder.
	 */
	public static function is_active(): bool {
		return (bool) current_theme_supports( self::FEATURE );
	}

	/**
	 * Value the theme passed for $key, or $default when absent.
	 *
	 * @param string $key     Argument name, e.g. 'global_styles'.
	 * @param mixed  $default Returned when the theme did not pass the key.
	 * @return mixed
	 */
	public static function get( string $key, mixed $default = null ): mixed {
		$args = self::args();

		return array_key_exists( $key, $args ) ? $args[ $key ] : $default;
	}

	/**
	 * Normalised theme-support arguments.
	 *
	 * The stored value is true (no args), array( $args ) (args passed), or
	 * missing/false. Anything unexpected yields an empty array.
	 *
	 * @return array<int|string, mixed>
	 */
	private static function args(): array {
		if ( ! self::is_active() ) {
			return array();
		}

		$support = get_theme_support( self::FEATURE );

		if ( ! is_array( $support ) || ! isset( $support[0] ) || ! is_array( $support[0] ) ) {
			return array();
		}

		return $support[0];
	}
}
