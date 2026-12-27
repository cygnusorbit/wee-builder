<?php
/**
 * Newsletter Form element (wee-patch-454): an email sign-up form for footers and sections. Point it at any mailing service (Mailchimp, ConvertKit, Brevo, a webhook) with the form address; with no address it shows the thank-you message so the layout can be designed.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;
use WeeBuilder\Support\Markup;

defined( 'ABSPATH' ) || exit;

final class NewsletterForm extends WidgetBase {

	public function type(): string {
		return 'newsletter-form';
	}

	public function label(): string {
		return __( 'Newsletter Form', 'wee-builder' );
	}

	public function category(): string {
		return 'widgets';
	}

	public function icon(): string {
		return 'text';
	}

	public function allowed_children(): ?array {
		return null;
	}

	public function scripts(): array {
		return array( Assets::SITE_UI );
	}

	/** wee-patch-1464: compact panel groups, short labels and choices. */
	public function schema(): array {
		return self::panel_apply(
			$this->raw_schema(),
			array(
				__( 'Fields', 'wee-builder' ) => array(
					'placeholder' => array( 1, '' ),
					'button' => array( 1, __( 'Button text', 'wee-builder' ) ),
					'layout' => array( 1, '' ),
					'note' => array( 1, __( 'Small print', 'wee-builder' ) ),
				),
				__( 'Form', 'wee-builder' ) => array(
					'action' => array( 1, '' ),
					'method' => array( 1, '' ),
					'fieldName' => array( 1, __( 'Field name', 'wee-builder' ) ),
					'hiddenFields' => array( 1, __( 'Hidden fields', 'wee-builder' ) ),
					'newTab' => array( 1, __( 'New tab', 'wee-builder' ) ),
				),
				__( 'After sending', 'wee-builder' ) => array(
					'success' => array( 1, __( 'Thank you', 'wee-builder' ) ),
				),
			),
			array(
				'action' => __( 'Empty: demo only.', 'wee-builder' ),
				'hiddenFields' => __( 'name=value, one per line.', 'wee-builder' ),
				'note' => __( 'Optional.', 'wee-builder' ),
			),
			array(
				'layout' => array(
					'inline' => __( 'One row', 'wee-builder' ),
				),
			),
		);
	}

	protected function raw_schema(): array {
		return array(
			$this->f_text( 'placeholder', __( 'Placeholder', 'wee-builder' ), 'you@example.com' ),
			$this->f_text( 'button', __( 'Button text', 'wee-builder' ), 'Subscribe' ),
			$this->f_text( 'action', __( 'Form address (empty = demo)', 'wee-builder' ), '' ),
			$this->f_select( 'method', __( 'Method', 'wee-builder' ), array( 'post' => __( 'POST', 'wee-builder' ), 'get' => __( 'GET', 'wee-builder' ) ), 'post' ),
			$this->f_text( 'fieldName', __( 'Email field name', 'wee-builder' ), 'email' ),
			$this->f_area( 'hiddenFields', __( 'Hidden fields (name=value, one per line)', 'wee-builder' ), '' ),
			$this->f_toggle( 'newTab', __( 'Open the result in a new tab', 'wee-builder' ), false ),
			$this->f_select( 'layout', __( 'Layout', 'wee-builder' ), array( 'inline' => __( 'Field and button in a row', 'wee-builder' ), 'stacked' => __( 'Stacked', 'wee-builder' ) ), 'inline' ),
			$this->f_text( 'success', __( 'Thank-you message', 'wee-builder' ), 'Thanks! You are on the list.' ),
			$this->f_text( 'note', __( 'Small print (optional)', 'wee-builder' ), '' ),
		);
	}

	public function render( array $node, string $children_html ): string {
		$id      = 'wee-news-' . $this->node_id( $node );
		$action  = esc_url( $this->string( $node, 'action' ) );
		$demo    = '' === $action;
		$method  = $this->pick( $node, 'method', array( 'post', 'get' ) );
		$layout  = $this->pick( $node, 'layout', array( 'inline', 'stacked' ) );
		$name    = preg_replace( '/[^A-Za-z0-9_\-\[\]]/', '', $this->string( $node, 'fieldName' ) );
		$name    = '' !== $name ? $name : 'email';
		$hidden  = '';
		$extra   = preg_split( '/\r\n|\r|\n/', $this->string( $node, 'hiddenFields' ) );
		$message = $this->string( $node, 'success' );
		$note    = $this->string( $node, 'note' );

		foreach ( is_array( $extra ) ? array_slice( $extra, 0, 12 ) : array() as $line ) {
			$pair = explode( '=', (string) $line, 2 );
			$key  = preg_replace( '/[^A-Za-z0-9_\-\[\]]/', '', trim( $pair[0] ) );

			if ( '' !== $key && isset( $pair[1] ) ) {
				$hidden .= '<input type="hidden" name="' . esc_attr( $key ) . '" value="' . esc_attr( trim( $pair[1] ) ) . '">';
			}
		}

		$attrs  = $demo ? ' action="#" data-wee-news-demo' : ' action="' . $action . '"' . ( $this->flag( $node, 'newTab' ) ? ' target="_blank" rel="noopener"' : '' );
		$button = $this->string( $node, 'button' );

		return '<form class="wee-news wee-news--' . esc_attr( $layout ) . '" method="' . esc_attr( $method ) . '"' . $attrs . '>'
			. '<div class="wee-news__row">'
			. '<label class="screen-reader-text" for="' . esc_attr( $id ) . '">' . esc_html__( 'Email address', 'wee-builder' ) . '</label>'
			. '<input class="wee-news__input" type="email" id="' . esc_attr( $id ) . '" name="' . esc_attr( $name ) . '" placeholder="' . esc_attr( $this->string( $node, 'placeholder' ) ) . '" required autocomplete="email">'
			. $hidden
			. '<button class="wee-news__button" type="submit">' . esc_html( '' !== $button ? $button : __( 'Subscribe', 'wee-builder' ) ) . '</button>'
			. '</div>'
			. '<p class="wee-news__msg" role="status" hidden>' . esc_html( $message ) . '</p>'
			. ( '' !== $note ? '<p class="wee-news__note">' . esc_html( $note ) . '</p>' : '' )
			. '</form>';
	}
}
