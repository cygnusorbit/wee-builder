<?php
/**
 * Stripe Button element (Avada parity, patch 297): a button that sends the visitor to a
 * Stripe Checkout page for one product. WeellooW signs the price on the server and creates the
 * Checkout session with the secret key from Options > Builder Elements > Stripe Button.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class StripeButton extends WidgetBase {

	public const CURRENCIES = array( 'usd', 'eur', 'gbp', 'thb', 'aud', 'cad', 'sgd', 'jpy', 'chf', 'sek', 'nzd', 'hkd', 'myr', 'idr', 'inr' );

	public function type(): string {
		return 'stripe-button';
	}

	public function label(): string {
		return __( 'Stripe Button', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_text( 'buttonText', __( 'Button text', 'wee-builder' ), __( 'Buy now', 'wee-builder' ) ),
			$this->f_text( 'product', __( 'Product name', 'wee-builder' ), __( 'My product', 'wee-builder' ) ),
			$this->f_text( 'amount', __( 'Price (for example 19.99)', 'wee-builder' ), '10' ),
			$this->f_select( 'currency', __( 'Currency', 'wee-builder' ), array_combine( self::CURRENCIES, array_map( 'strtoupper', self::CURRENCIES ) ), 'usd' ),
			$this->f_number( 'quantity', __( 'Quantity', 'wee-builder' ), 1, 1, 100 ),
			$this->f_text( 'successUrl', __( 'Page after payment (address)', 'wee-builder' ), '' ),
			$this->f_text( 'cancelUrl', __( 'Page if cancelled (address)', 'wee-builder' ), '' ),
		);
	}

	public function render( array $node, string $children_html ): string {
		/**
		 * Signed Stripe Checkout form (WeellooW).
		 *
		 * @param string              $html Empty.
		 * @param array<string,mixed> $args text, product, amount, currency, quantity, success, cancel.
		 */
		$html = (string) apply_filters(
			'wee_builder_stripe_button',
			'',
			array(
				'text'     => $this->string( $node, 'buttonText' ),
				'product'  => $this->string( $node, 'product' ),
				'amount'   => $this->string( $node, 'amount' ),
				'currency' => $this->pick( $node, 'currency', self::CURRENCIES ),
				'quantity' => $this->int( $node, 'quantity', 1, 1, 100 ),
				'success'  => $this->string( $node, 'successUrl' ),
				'cancel'   => $this->string( $node, 'cancelUrl' ),
			)
		);

		if ( '' === $html ) {
			return current_user_can( 'manage_options' ) ? '<p class="wee-stripe__notice">' . esc_html__( 'Stripe Button: add your secret key in WeellooW Options > Builder Elements > Stripe Button (only administrators see this).', 'wee-builder' ) . '</p>' : '';
		}

		return '<div class="wee-stripe">' . $html . '</div>';
	}
}
