<?php
/**
 * Every registered element has the metadata the panel, the library and MCP search rely on.
 * wee-patch-426
 *
 * @package WeeBuilder
 */

use WeeBuilder\Elements\Registry;

final class ElementPlacementTest extends WP_UnitTestCase {

	private const CATEGORIES = array( 'layout', 'media', 'site', 'widgets', 'basic', 'extended', 'community', 'shop', 'theme' );

	public function test_every_element_has_valid_metadata(): void {
		$elements = Registry::instance()->all();
		$this->assertNotEmpty( $elements );

		foreach ( $elements as $element ) {
			$type = $element->type();
			$this->assertMatchesRegularExpression( '/^[a-z][a-z0-9-]*$/', $type, 'type slug: ' . $type );
			$this->assertNotSame( '', $element->label(), $type . ' needs a label' );
			$this->assertContains( $element->category(), self::CATEGORIES, $type . ' category' );
			$this->assertNotSame( '', $element->icon(), $type . ' needs an icon' );

			foreach ( $element->field_schema() as $i => $field ) {
				foreach ( array( 'key', 'type', 'label' ) as $k ) {
					if ( 'group' === ( $field['type'] ?? '' ) || 'section' === ( $field['type'] ?? '' ) ) {
						continue;
					}
					$this->assertArrayHasKey( $k, $field, $type . ' field #' . $i . ' needs ' . $k );
				}
			}
		}
	}
}
