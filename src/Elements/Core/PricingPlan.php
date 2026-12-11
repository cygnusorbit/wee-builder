<?php
/**
 * Pricing plan element: one card with a monthly and an optional yearly price,
 * a feature list and a button. A "Pricing toggle" element next to it flips
 * every plan in the same container between the two periods (CSS reads
 * data-wee-period, so the page also works without JavaScript: monthly shows).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class PricingPlan extends WidgetBase {

	public function type(): string {
		return 'pricing-plan';
	}

	public function label(): string {
		return __( 'Pricing plan', 'wee-builder' );
	}

	public function schema(): array {
		$features = array();

		foreach ( array( '1 site', 'Email support', 'Updates for 1 year' ) as $text ) {
			$features[] = array( 'text' => $text );
		}

		return array(
			$this->f_text( 'name', __( 'Plan name', 'wee-builder' ), __( 'Starter', 'wee-builder' ) ),
			$this->f_text( 'currency', __( 'Currency symbol', 'wee-builder' ), '$' ),
			$this->f_text( 'monthly', __( 'Price per month', 'wee-builder' ), '19' ),
			$this->f_text( 'yearly', __( 'Price per year (empty = same as monthly)', 'wee-builder' ), '190' ),
			$this->f_text( 'badge', __( 'Badge', 'wee-builder' ), '' ),
			$this->f_toggle( 'featured', __( 'Highlight this plan', 'wee-builder' ), false ),
			array(
				'key'         => 'features',
				'label'       => __( 'Features', 'wee-builder' ),
				'type'        => 'repeater',
				'min'         => 0,
				'max'         => 30,
				'title_key'   => 'text',
				'item_schema' => array( $this->f_text( 'text', __( 'Feature', 'wee-builder' ), __( 'Feature', 'wee-builder' ) ) ),
				'default'     => $features,
			),
			$this->f_text( 'buttonText', __( 'Button text', 'wee-builder' ), __( 'Get started', 'wee-builder' ) ),
			array(
				'key'     => 'buttonLink',
				'label'   => __( 'Button link', 'wee-builder' ),
				'type'    => 'link',
				'default' => array(
					'url'    => '',
					'target' => '',
					'rel'    => '',
				),
			),
		);
	}

	public function render( array $node, string $children_html ): string {
		$cur     = esc_html( $this->string( $node, 'currency' ) );
		$monthly = esc_html( $this->string( $node, 'monthly' ) );
		$yearly  = esc_html( '' !== $this->string( $node, 'yearly' ) ? $this->string( $node, 'yearly' ) : $this->string( $node, 'monthly' ) );
		$badge   = $this->string( $node, 'badge' );
		$list    = '';

		foreach ( $this->rows( $node, 'features', 30 ) as $row ) {
			$text = trim( $this->cell( $row, 'text' ) );

			if ( '' !== $text ) {
				$list .= '<li>' . $this->icon_svg( 'check' ) . esc_html( $text ) . '</li>';
			}
		}

		$button = $this->string( $node, 'buttonText' );
		$attrs  = $this->link_attrs( $this->content( $node, 'buttonLink' ) );

		return '<div class="wee-pricing' . ( $this->flag( $node, 'featured' ) ? ' wee-pricing--featured' : '' ) . '">'
			. ( '' !== $badge ? '<span class="wee-pricing__badge">' . esc_html( $badge ) . '</span>' : '' )
			. '<h3 class="wee-pricing__name">' . esc_html( $this->string( $node, 'name' ) ) . '</h3>'
			. '<div class="wee-pricing__price wee-pricing__price--monthly"><span class="wee-pricing__cur">' . $cur . '</span><span class="wee-pricing__amount">' . $monthly . '</span><span class="wee-pricing__per">/' . esc_html__( 'mo', 'wee-builder' ) . '</span></div>'
			. '<div class="wee-pricing__price wee-pricing__price--yearly"><span class="wee-pricing__cur">' . $cur . '</span><span class="wee-pricing__amount">' . $yearly . '</span><span class="wee-pricing__per">/' . esc_html__( 'yr', 'wee-builder' ) . '</span></div>'
			. ( '' !== $list ? '<ul class="wee-pricing__features">' . $list . '</ul>' : '' )
			. ( '' !== $button ? '<a class="wee-button wee-pricing__button"' . ( '' !== $attrs ? $attrs : '' ) . '>' . esc_html( $button ) . '</a>' : '' )
			. '</div>';
	}
}
