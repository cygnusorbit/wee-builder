<?php
/**
 * Repeater fields: tests/fixtures/model/repeater-cases.json is read here
 * (Model\Sanitizer::field) and by Jest (src/editor/model/repeater.test.js,
 * sanitizeRepeater), so the editor and the server clean items the same way.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Elements\Registry;
use WeeBuilder\Model\Sanitizer;

class RepeaterParityTest extends WP_UnitTestCase {

	private static function fixture(): array {
		return json_decode( (string) file_get_contents( dirname( __DIR__ ) . '/fixtures/model/repeater-cases.json' ), true );
	}

	public function test_every_case_matches(): void {
		$fixture   = self::fixture();
		$sanitizer = new Sanitizer();

		$this->assertGreaterThanOrEqual( 20, count( $fixture['cases'] ) );

		foreach ( $fixture['cases'] as $case ) {
			$field = $fixture['fields'][ $case['field'] ];
			$this->assertSame( $case['expected'], $sanitizer->field( $field, $case['input'], $field['default'] ?? null ), $case['name'] );
		}
	}

	public function test_limits(): void {
		$this->assertSame( array( 'min' => 0, 'max' => 20 ), Sanitizer::repeater_limits( array() ) );
		$this->assertSame( array( 'min' => 0, 'max' => 100 ), Sanitizer::repeater_limits( array( 'min' => -2, 'max' => 900 ) ) );
		$this->assertSame( array( 'min' => 3, 'max' => 3 ), Sanitizer::repeater_limits( array( 'min' => 9, 'max' => 3 ) ) );
	}

	public function test_social_icons_content_goes_through_the_item_schema(): void {
		$element = Registry::instance()->get( 'social-icons' );
		$clean   = ( new Sanitizer() )->content(
			$element,
			array(
				'items' => array(
					array( 'network' => 'github', 'url' => 'javascript:alert(1)', 'label' => '<b>Code</b>' ),
					array( 'network' => 'myspace', 'url' => 'https://example.com/' ),
					'junk',
				),
			)
		);

		$this->assertSame(
			array(
				array( 'network' => 'github', 'url' => '', 'label' => 'Code' ),
				array( 'network' => 'facebook', 'url' => 'https://example.com/', 'label' => '' ),
			),
			$clean['items']
		);
		$this->assertSame( 24, $clean['size'] );
		$this->assertTrue( $clean['newTab'] );

		$too_many = ( new Sanitizer() )->content( $element, array( 'items' => array_fill( 0, 30, array( 'network' => 'rss' ) ) ) );
		$this->assertCount( 20, $too_many['items'] );
	}
}
