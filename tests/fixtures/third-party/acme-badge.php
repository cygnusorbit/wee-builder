<?php
/**
 * A sample third-party element, as a plugin would ship it (used by
 * tests/RegistryApiTest.php and shown in docs/developer-api.md).
 *
 * @package AcmeBadge
 */

defined( 'ABSPATH' ) || exit;

/**
 * "Acme Badge": a short label with a colour and an optional link.
 */
final class Acme_Badge_Element extends \WeeBuilder\Elements\Element {

	public function type(): string {
		return 'acme-badge';
	}

	public function label(): string {
		return __( 'Badge', 'acme-badge' );
	}

	public function category(): string {
		return 'basic';
	}

	public function icon(): string {
		return 'icon';
	}

	public function schema(): array {
		return array(
			array(
				'key'     => 'label',
				'label'   => __( 'Label', 'acme-badge' ),
				'type'    => 'text',
				'default' => __( 'New', 'acme-badge' ),
			),
			array(
				'key'     => 'tone',
				'label'   => __( 'Tone', 'acme-badge' ),
				'type'    => 'select',
				'options' => array(
					'info'    => __( 'Info', 'acme-badge' ),
					'success' => __( 'Success', 'acme-badge' ),
				),
				'default' => 'info',
			),
			array(
				'key'     => 'color',
				'label'   => __( 'Colour', 'acme-badge' ),
				'type'    => 'color',
				'default' => 'var(--wee-color-primary)',
			),
			array(
				'key'     => 'link',
				'label'   => __( 'Link', 'acme-badge' ),
				'type'    => 'link',
				'default' => array(
					'url'    => '',
					'target' => '',
					'rel'    => '',
				),
			),
		);
	}

	public function style_groups(): array {
		return array( 'spacing', 'typography', 'border' );
	}

	public function computed_style( array $node ): array {
		$color = $this->string( $node, 'color' );

		return '' !== $color ? array( 'desktop' => array( 'backgroundColor' => $color ) ) : array();
	}

	public function render( array $node, string $children_html ): string {
		$tone  = 'success' === $this->string( $node, 'tone' ) ? 'success' : 'info';
		$label = esc_html( $this->string( $node, 'label' ) );
		$link  = \WeeBuilder\Support\Markup::link_attributes( $this->content( $node, 'link' ) );

		if ( '' !== $link ) {
			$label = '<a' . $link . '>' . $label . '</a>';
		}

		return '<span class="acme-badge acme-badge--' . $tone . '">' . $label . '</span>';
	}
}

wee_builder_register_element( Acme_Badge_Element::class );
