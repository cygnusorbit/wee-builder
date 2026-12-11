<?php
/**
 * Portfolio element (Avada parity, patch 297): a grid of portfolio items (WeellooW portfolio
 * post type) with pagination, a Load More button or infinite scroll. Image size, columns,
 * spacing, items per page, text layout and display, alignment, padding, pagination type and
 * Load More colours come from WeellooW Options > Builder Elements > Portfolio.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;

defined( 'ABSPATH' ) || exit;

final class Portfolio extends WidgetBase {

	public const POST_TYPE = 'weelloow_portfolio';
	public const TAXONOMY  = 'weelloow_portfolio_cat';

	public function type(): string {
		return 'portfolio';
	}

	public function label(): string {
		return __( 'Portfolio', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_text( 'categories', __( 'Categories (slugs, comma separated; empty = all)', 'wee-builder' ), '' ),
			$this->f_number( 'number', __( 'Items per page (-1 = all, 0 = Settings > Reading)', 'wee-builder' ), 10, -1, 50 ),
			$this->f_number( 'columns', __( 'Columns', 'wee-builder' ), 3, 1, 6 ),
			$this->f_number( 'spacing', __( 'Column spacing', 'wee-builder' ), 30, 0, 300, 'px' ),
			$this->f_select( 'imageSize', __( 'Featured image size', 'wee-builder' ), array( 'cropped' => __( 'Fixed', 'wee-builder' ), 'full' => __( 'Auto', 'wee-builder' ) ), 'full' ),
			$this->f_select( 'textLayout', __( 'Text layout', 'wee-builder' ), array( 'no_text' => __( 'No Text', 'wee-builder' ), 'boxed' => __( 'Boxed', 'wee-builder' ), 'unboxed' => __( 'Unboxed', 'wee-builder' ) ), 'unboxed' ),
			$this->f_select( 'content', __( 'Text display', 'wee-builder' ), array( 'full_content' => __( 'Full Content', 'wee-builder' ), 'excerpt' => __( 'Excerpt', 'wee-builder' ), 'no_text' => __( 'No Text', 'wee-builder' ) ), 'excerpt' ),
			$this->f_number( 'excerptLength', __( 'Excerpt length (words)', 'wee-builder' ), 10, 0, 500 ),
			$this->f_toggle( 'stripHtml', __( 'Strip HTML from excerpt', 'wee-builder' ), true ),
			$this->f_select( 'titleDisplay', __( 'Title display', 'wee-builder' ), array( 'all' => __( 'Title and Categories', 'wee-builder' ), 'title' => __( 'Only Title', 'wee-builder' ), 'cats' => __( 'Only Categories', 'wee-builder' ), 'none' => __( 'None', 'wee-builder' ) ), 'all' ),
			$this->f_select( 'align', __( 'Text alignment', 'wee-builder' ), array( 'left' => __( 'Left', 'wee-builder' ), 'center' => __( 'Center', 'wee-builder' ), 'right' => __( 'Right', 'wee-builder' ) ), 'left' ),
			$this->f_select( 'pagination', __( 'Pagination type', 'wee-builder' ), array( 'pagination' => __( 'Pagination', 'wee-builder' ), 'infinite_scroll' => __( 'Infinite Scroll', 'wee-builder' ), 'load_more_button' => __( 'Load More Button', 'wee-builder' ), 'none' => __( 'None', 'wee-builder' ) ), 'pagination' ),
		);
	}

	public function scripts(): array {
		return array( Assets::PORTFOLIO );
	}

	public function render( array $node, string $children_html ): string {
		if ( ! post_type_exists( self::POST_TYPE ) ) {
			return current_user_can( 'manage_options' ) ? '<p class="wee-portfolio__notice">' . esc_html__( 'Portfolio: turn the portfolio on in WeellooW Options > Portfolio (only administrators see this).', 'wee-builder' ) . '</p>' : '';
		}

		$id     = $this->node_id( $node );
		$var    = 'pf-' . $id;
		$number = $this->int( $node, 'number', 10, -1, 50 );
		$number = 0 === $number ? (int) get_option( 'posts_per_page', 10 ) : $number;
		$paged  = isset( $_GET[ $var ] ) ? max( 1, (int) $_GET[ $var ] ) : 1; // phpcs:ignore WordPress.Security.NonceVerification -- page number only.
		$args   = array(
			'post_type'           => self::POST_TYPE,
			'post_status'         => 'publish',
			'posts_per_page'      => $number,
			'paged'               => $paged,
			'ignore_sticky_posts' => true,
		);
		$cats   = array_filter( array_map( 'sanitize_title', explode( ',', $this->string( $node, 'categories' ) ) ) );

		if ( array() !== $cats ) {
			$args['tax_query'] = array( array( 'taxonomy' => self::TAXONOMY, 'field' => 'slug', 'terms' => $cats ) ); // phpcs:ignore WordPress.DB.SlowDBQuery
		}

		$q = new \WP_Query( $args );

		if ( ! $q->have_posts() ) {
			return '';
		}

		$layout  = $this->pick( $node, 'textLayout', array( 'unboxed', 'boxed', 'no_text' ) );
		$content = $this->pick( $node, 'content', array( 'excerpt', 'full_content', 'no_text' ) );
		$title   = $this->pick( $node, 'titleDisplay', array( 'all', 'title', 'cats', 'none' ) );
		$words   = $this->int( $node, 'excerptLength', 10, 0, 500 );
		$strip   = $this->flag( $node, 'stripHtml' );
		$items   = '';

		foreach ( $q->posts as $post ) {
			$link  = get_permalink( $post );
			$img   = get_the_post_thumbnail( $post, 'large', array( 'class' => 'wee-portfolio__img', 'loading' => 'lazy', 'decoding' => 'async' ) );
			$terms = get_the_terms( $post, self::TAXONOMY );
			$body  = '';

			if ( 'no_text' !== $layout ) {
				if ( in_array( $title, array( 'all', 'title' ), true ) ) {
					$body .= '<h3 class="wee-portfolio__title"><a href="' . esc_url( $link ) . '">' . esc_html( get_the_title( $post ) ) . '</a></h3>';
				}

				if ( in_array( $title, array( 'all', 'cats' ), true ) && is_array( $terms ) && array() !== $terms ) {
					$body .= '<p class="wee-portfolio__cats">' . implode( ', ', array_map( static fn( $t ) => '<a href="' . esc_url( (string) get_term_link( $t ) ) . '">' . esc_html( $t->name ) . '</a>', $terms ) ) . '</p>';
				}

				if ( 'excerpt' === $content && $words > 0 ) {
					$raw   = '' !== $post->post_excerpt ? $post->post_excerpt : strip_shortcodes( $post->post_content );
					$body .= '<div class="wee-portfolio__text">' . ( $strip ? esc_html( wp_trim_words( wp_strip_all_tags( $raw ), $words, '…' ) ) : wp_kses_post( force_balance_tags( wp_trim_words( $raw, $words, '…' ) ) ) ) . '</div>';
				} elseif ( 'full_content' === $content ) {
					$body .= '<div class="wee-portfolio__text">' . wpautop( wp_kses_post( strip_shortcodes( $post->post_content ) ) ) . '</div>';
				}
			}

			$items .= '<article class="wee-portfolio__item">'
				. ( '' !== $img ? '<a class="wee-portfolio__media" href="' . esc_url( $link ) . '">' . $img . '</a>' : '' )
				. ( '' !== $body ? '<div class="wee-portfolio__body">' . $body . '</div>' : '' ) . '</article>';
		}

		$type  = $this->pick( $node, 'pagination', array( 'pagination', 'infinite_scroll', 'load_more_button', 'none' ) );
		$pages = $number > 0 ? (int) $q->max_num_pages : 1;
		$nav   = '';

		if ( $pages > 1 && 'none' !== $type ) {
			if ( 'pagination' === $type ) {
				for ( $i = 1; $i <= $pages; $i++ ) {
					$nav .= $i === $paged ? '<span class="wee-portfolio__page is-current" aria-current="page">' . $i . '</span>' : '<a class="wee-portfolio__page" href="' . esc_url( add_query_arg( $var, $i ) ) . '">' . $i . '</a>';
				}
				$nav = '<nav class="wee-portfolio__pagination" aria-label="' . esc_attr__( 'Portfolio pages', 'wee-builder' ) . '">' . $nav . '</nav>';
			} elseif ( $paged < $pages ) {
				$nav = '<a class="wee-button wee-portfolio__more" href="' . esc_url( add_query_arg( $var, $paged + 1 ) ) . '" data-wee-pf-more="' . esc_attr( $type ) . '" data-wee-pf-pages="' . $pages . '">' . esc_html__( 'Load More Posts', 'wee-builder' ) . '</a>';
			}
		}

		return '<div class="wee-portfolio wee-portfolio--' . $layout . ' wee-portfolio--' . $this->pick( $node, 'imageSize', array( 'full', 'cropped' ) ) . ' wee-portfolio--' . $this->pick( $node, 'align', array( 'left', 'center', 'right' ) ) . '" id="wee-pf-' . esc_attr( $id ) . '" style="--wee-pf-cols:' . $this->int( $node, 'columns', 3, 1, 6 ) . ';--wee-pf-gap:' . $this->int( $node, 'spacing', 30, 0, 300 ) . 'px">'
			. '<div class="wee-portfolio__grid">' . $items . '</div>' . $nav . '</div>';
	}
}
