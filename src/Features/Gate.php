<?php
/**
 * Feature gate: answers whether a feature is available in the current tier.
 *
 * The separate Pro add-on plugin unlocks Pro features by filtering
 * `wee_builder_tier` to return 'pro'. It should add that filter after the
 * `wee_builder_loaded` action fires. Core contains no Pro code; any other
 * filter result (wrong string, int, array, null, bool) is treated as 'free'.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Features;

defined( 'ABSPATH' ) || exit;

final class Gate {

	/**
	 * Current tier: 'free' or 'pro'.
	 */
	public static function tier(): string {
		/**
		 * Filters the active Wee-Builder tier.
		 *
		 * @param string $tier Either 'free' or 'pro'.
		 */
		$tier = apply_filters( 'wee_builder_tier', 'free' );

		return 'pro' === $tier ? 'pro' : 'free';
	}

	/**
	 * Whether a feature is available. Unknown features are never allowed.
	 */
	public static function allows( string $feature ): bool {
		if ( ! array_key_exists( $feature, Registry::FEATURES ) ) {
			return false;
		}

		if ( 'free' === Registry::FEATURES[ $feature ] ) {
			return true;
		}

		return 'pro' === self::tier();
	}
}
