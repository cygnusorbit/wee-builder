<?php
/**
 * Steps element (wee-patch-458): a numbered process (how it works, onboarding, timeline-lite) in a row or a column, with round, plain or mono numbers and an optional connector line.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;
use WeeBuilder\Support\Markup;

defined( 'ABSPATH' ) || exit;

final class Steps extends WidgetBase {

	public function type(): string {
		return 'steps';
	}

	public function label(): string {
		return __( 'Steps', 'wee-builder' );
	}

	public function category(): string {
		return 'widgets';
	}

	public function icon(): string {
		return 'icon-list';
	}

	public function allowed_children(): ?array {
		return null;
	}

	public function scripts(): array {
		return array(  );
	}

	public function schema(): array {
		return array(
			$this->f_select( 'layout', __( 'Layout', 'wee-builder' ), array( 'horizontal' => __( 'Row', 'wee-builder' ), 'vertical' => __( 'Column', 'wee-builder' ) ), 'horizontal' ),
			$this->f_select( 'numberStyle', __( 'Number style', 'wee-builder' ), array( 'circle' => __( 'Circle', 'wee-builder' ), 'plain' => __( 'Large number', 'wee-builder' ), 'mono' => __( 'Mono 01', 'wee-builder' ) ), 'circle' ),
			$this->f_toggle( 'connector', __( 'Connector line', 'wee-builder' ), true ),
			array( 'key' => 'items', 'label' => __( 'Steps', 'wee-builder' ), 'type' => 'repeater', 'min' => 1, 'max' => 12, 'title_key' => 'title', 'item_schema' => array( $this->f_text( 'title', __( 'Title', 'wee-builder' ), 'Step' ), $this->f_area( 'text', __( 'Text', 'wee-builder' ), '' ) ), 'default' => array( array( 'title' => 'Describe it', 'text' => 'Tell the AI which site you want, or paste its address.' ), array( 'title' => 'Review the draft', 'text' => 'Every section arrives as editable elements in the builder.' ), array( 'title' => 'Publish', 'text' => 'Tune the settings, save it to your library and go live.' ) ) ),
		);
	}

	public function render( array $node, string $children_html ): string {
		$rows = $this->rows( $node, 'items', 12 );

		if ( array() === $rows ) {
			return '';
		}

		$layout = $this->pick( $node, 'layout', array( 'horizontal', 'vertical' ) );
		$number = $this->pick( $node, 'numberStyle', array( 'circle', 'plain', 'mono' ) );
		$class  = 'wee-steps wee-steps--' . $layout . ' wee-steps--' . $number . ( $this->flag( $node, 'connector' ) ? ' wee-steps--line' : '' );
		$items  = '';
		$count  = 0;

		foreach ( $rows as $row ) {
			$title = $this->cell( $row, 'title' );
			$text  = $this->cell( $row, 'text' );

			if ( '' === $title && '' === $text ) {
				continue;
			}

			++$count;
			$label  = 'mono' === $number ? sprintf( '%02d', $count ) : (string) $count;
			$items .= '<li class="wee-steps__item"><span class="wee-steps__num" aria-hidden="true">' . esc_html( $label ) . '</span><div class="wee-steps__body">'
				. ( '' !== $title ? '<h3 class="wee-steps__title">' . esc_html( $title ) . '</h3>' : '' )
				. ( '' !== $text ? '<p class="wee-steps__text">' . esc_html( $text ) . '</p>' : '' )
				. '</div></li>';
		}

		return '' !== $items ? '<ol class="' . esc_attr( $class ) . '">' . $items . '</ol>' : '';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'numberStyle' );
	}
}
