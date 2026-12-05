<?php
/**
 * Feature registry: every known feature and the tier that unlocks it.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Features;

defined( 'ABSPATH' ) || exit;

final class Registry {

	/**
	 * Feature slug => minimum tier ('free' or 'pro').
	 *
	 * @var array<string,string>
	 */
	public const FEATURES = array(
		'engine'             => 'free',
		'core_elements'      => 'free',
		'global_styles'      => 'free',
		'basic_templates'    => 'free',
		'theme_builder'      => 'pro',
		'dynamic_content'    => 'pro',
		'code_layer'         => 'pro',
		'module_woocommerce' => 'pro',
		'module_buddypress'  => 'pro',
		'module_edd'         => 'pro',
		'module_mycred'      => 'pro',
		'extended_elements'  => 'pro',
	);
}
