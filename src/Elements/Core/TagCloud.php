<?php
/**
 * Tag Cloud element (Avada parity, patch 292): links to the tags or categories in use.
 * Colours come from WeellooW Options > Builder Elements > Tag Cloud.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class TagCloud extends WidgetBase {

	public function type(): string {
		return 'tag-cloud';
	}

	public function label(): string {
		return __( 'Tag Cloud', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_select(
				'taxonomy',
				__( 'Taxonomy', 'wee-builder' ),
				array(
					'post_tag' => __( 'Tags', 'wee-builder' ),
					'category' => __( 'Categories', 'wee-builder' ),
				),
				'post_tag'
			),
			$this->f_number( 'number', __( 'Number of tags', 'wee-builder' ), 20, 1, 100 ),
			$this->f_select(
				'orderby',
				__( 'Order by', 'wee-builder' ),
				array(
					'count' => __( 'Most used', 'wee-builder' ),
					'name'  => __( 'Name', 'wee-builder' ),
				),
				'count'
			),
			$this->f_toggle( 'showCount', __( 'Show post count', 'wee-builder' ), false ),
		);
	}

	public function render( array $node, string $children_html ): string {
		$taxonomy = $this->pick( $node, 'taxonomy', array( 'post_tag', 'category' ) );
		$orderby  = $this->pick( $node, 'orderby', array( 'count', 'name' ) );
		$terms    = get_terms(
			array(
				'taxonomy'   => $taxonomy,
				'number'     => $this->int( $node, 'number', 20, 1, 100 ),
				'orderby'    => $orderby,
				'order'      => 'count' === $orderby ? 'DESC' : 'ASC',
				'hide_empty' => true,
			)
		);

		if ( ! is_array( $terms ) || array() === $terms ) {
			return '';
		}

		$count = $this->flag( $node, 'showCount' );
		$html  = '';

		foreach ( $terms as $term ) {
			$link = get_term_link( $term );

			if ( is_string( $link ) ) {
				$html .= '<a class="wee-tag-cloud__tag" href="' . esc_url( $link ) . '">' . esc_html( $term->name ) . ( $count ? ' <span class="wee-tag-cloud__count">(' . (int) $term->count . ')</span>' : '' ) . '</a>';
			}
		}

		return '' === $html ? '' : '<div class="wee-tag-cloud">' . $html . '</div>';
	}
}
