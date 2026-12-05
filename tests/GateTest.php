<?php
/**
 * @package WeeBuilder
 */

use WeeBuilder\Features\Gate;
use WeeBuilder\Features\Registry;

class GateTest extends WP_UnitTestCase {

	public function test_default_tier_is_free(): void {
		$this->assertSame( 'free', Gate::tier() );
		$this->assertTrue( Gate::allows( 'core_elements' ) );
		$this->assertFalse( Gate::allows( 'theme_builder' ) );
	}

	public function test_pro_tier_unlocks_pro_features(): void {
		add_filter(
			'wee_builder_tier',
			static function () {
				return 'pro';
			}
		);

		$this->assertSame( 'pro', Gate::tier() );
		$this->assertTrue( Gate::allows( 'theme_builder' ) );
		$this->assertTrue( Gate::allows( 'core_elements' ) );
	}

	public function test_invalid_tier_values_fall_back_to_free(): void {
		$values = array( 'gold', 5, null, array(), true );

		foreach ( $values as $value ) {
			add_filter(
				'wee_builder_tier',
				static function () use ( $value ) {
					return $value;
				},
				10,
				0
			);

			$this->assertSame( 'free', Gate::tier() );
			$this->assertFalse( Gate::allows( 'theme_builder' ) );

			remove_all_filters( 'wee_builder_tier' );
		}
	}

	public function test_unknown_feature_is_never_allowed(): void {
		$this->assertFalse( Gate::allows( 'no_such_feature' ) );

		add_filter(
			'wee_builder_tier',
			static function () {
				return 'pro';
			}
		);

		$this->assertFalse( Gate::allows( 'no_such_feature' ) );
	}

	public function test_core_ships_no_pro_code(): void {
		$this->assertFalse( file_exists( WEE_BUILDER_PATH . 'src/Pro' ) );
	}

	public function test_registry_maps_every_feature_to_a_known_tier(): void {
		$free = array();

		foreach ( Registry::FEATURES as $feature => $tier ) {
			$this->assertContains( $tier, array( 'free', 'pro' ), $feature );
			if ( 'free' === $tier ) {
				$free[] = $feature;
			}
		}

		sort( $free );
		$expected = array( 'basic_templates', 'core_elements', 'engine', 'global_styles' );
		$this->assertSame( $expected, $free );
	}
}
