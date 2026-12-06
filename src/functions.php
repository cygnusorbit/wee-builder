<?php
/**
 * Public PHP API of Wee-Builder (documented in docs/developer-api.md).
 *
 * Loaded by wee-builder.php on PHP 8.1+ only, so the functions exist as
 * soon as the plugin file is loaded. Guard calls from other plugins with
 * function_exists( 'wee_builder_register_element' ).
 *
 * @package WeeBuilder
 */

defined( 'ABSPATH' ) || exit;

if ( ! function_exists( 'wee_builder_register_element' ) ) {
	/**
	 * Register a builder element.
	 *
	 * Accepts an instance of a \WeeBuilder\Elements\Element subclass or the
	 * name of such a class (instantiated without arguments). Safe to call at
	 * any time: before the element registry exists the element is queued and
	 * added when the registry is built (after the
	 * `wee_builder_register_elements` callbacks, so Core types cannot be
	 * replaced); afterwards it is added at once.
	 *
	 * @param \WeeBuilder\Elements\Element|string $element Element or class name.
	 * @return bool True when added or queued; false (with a _doing_it_wrong
	 *              notice) for a bad argument, a malformed or taken type.
	 */
	function wee_builder_register_element( \WeeBuilder\Elements\Element|string $element ): bool {
		if ( is_string( $element ) ) {
			if ( ! class_exists( $element ) || ! is_subclass_of( $element, \WeeBuilder\Elements\Element::class ) || ! ( new ReflectionClass( $element ) )->isInstantiable() ) {
				_doing_it_wrong( __FUNCTION__, esc_html__( 'Pass an instance or the class name of a WeeBuilder\Elements\Element subclass.', 'wee-builder' ), '0.1.0' );
				return false;
			}

			$element = new $element();
		}

		$added = \WeeBuilder\Elements\Registry::add( $element );

		if ( ! $added ) {
			_doing_it_wrong(
				__FUNCTION__,
				esc_html(
					sprintf(
						/* translators: %s: element type */
						__( 'The element type "%s" is malformed or already registered.', 'wee-builder' ),
						$element->type()
					)
				),
				'0.1.0'
			);
		}

		return $added;
	}
}
