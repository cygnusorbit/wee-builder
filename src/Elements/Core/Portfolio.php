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
	public const SKILL     = 'weelloow_portfolio_skill';
	public const TAG       = 'weelloow_portfolio_tag';

	public function type(): string {
		return 'portfolio';
	}

	public function label(): string {
		return __( 'Portfolio', 'wee-builder' );
	}

	public function schema(): array {
		$panel = array(
			$this->f_text( 'categories', __( 'Categories', 'wee-builder' ), '' ),
			$this->f_text( 'skills', __( 'Skills', 'wee-builder' ), '' ),
			$this->f_text( 'tags', __( 'Tags', 'wee-builder' ), '' ),
			$this->f_number( 'number', __( 'Per page', 'wee-builder' ), 10, -1, 50 ),
			$this->f_select( 'orderby', __( 'Order by', 'wee-builder' ), array( 'date' => __( 'Date', 'wee-builder' ), 'title' => __( 'Title', 'wee-builder' ), 'menu_order' => __( 'Order', 'wee-builder' ), 'rand' => __( 'Random', 'wee-builder' ) ), 'date' ),
			$this->f_select( 'order', __( 'Order', 'wee-builder' ), array( 'DESC' => __( 'Descending', 'wee-builder' ), 'ASC' => __( 'Ascending', 'wee-builder' ) ), 'DESC' ),
			$this->f_number( 'columns', __( 'Columns', 'wee-builder' ), 3, 1, 6 ),
			$this->f_number( 'spacing', __( 'Column spacing', 'wee-builder' ), 30, 0, 300, 'px' ),
			$this->f_select( 'imageSize', __( 'Featured image size', 'wee-builder' ), array( 'cropped' => __( 'Fixed', 'wee-builder' ), 'full' => __( 'Auto', 'wee-builder' ) ), 'full' ),
			$this->f_select( 'textLayout', __( 'Text layout', 'wee-builder' ), array( 'no_text' => __( 'No Text', 'wee-builder' ), 'boxed' => __( 'Boxed', 'wee-builder' ), 'unboxed' => __( 'Unboxed', 'wee-builder' ) ), 'unboxed' ),
			$this->f_select( 'content', __( 'Text display', 'wee-builder' ), array( 'full_content' => __( 'Full Content', 'wee-builder' ), 'excerpt' => __( 'Excerpt', 'wee-builder' ), 'no_text' => __( 'No Text', 'wee-builder' ) ), 'excerpt' ),
			$this->f_number( 'excerptLength', __( 'Excerpt length (words)', 'wee-builder' ), 10, 0, 500 ),
			$this->f_toggle( 'stripHtml', __( 'Strip HTML from excerpt', 'wee-builder' ), true ),
			$this->f_select( 'titleDisplay', __( 'Title display', 'wee-builder' ), array( 'all' => __( 'Both', 'wee-builder' ), 'title' => __( 'Title only', 'wee-builder' ), 'cats' => __( 'Categories', 'wee-builder' ), 'none' => __( 'None', 'wee-builder' ) ), 'all' ),
			$this->f_select( 'align', __( 'Text alignment', 'wee-builder' ), array( 'left' => __( 'Left', 'wee-builder' ), 'center' => __( 'Center', 'wee-builder' ), 'right' => __( 'Right', 'wee-builder' ) ), 'left' ),
			$this->f_select( 'pagination', __( 'Pagination type', 'wee-builder' ), array( 'pagination' => __( 'Pagination', 'wee-builder' ), 'infinite_scroll' => __( 'Infinite Scroll', 'wee-builder' ), 'load_more_button' => __( 'Load more', 'wee-builder' ), 'none' => __( 'None', 'wee-builder' ) ), 'pagination' ),
			$this->f_select( 'filters', __( 'Filters', 'wee-builder' ), array( 'no' => __( 'No filters', 'wee-builder' ), 'yes' => __( 'With All', 'wee-builder' ), 'yes_no_all' => __( 'Without All', 'wee-builder' ) ), 'no' ),
			$this->f_select( 'filterBy', __( 'Filter by', 'wee-builder' ), array( 'cat' => __( 'Categories', 'wee-builder' ), 'skill' => __( 'Skills', 'wee-builder' ), 'tag' => __( 'Tags', 'wee-builder' ) ), 'cat' ),
			$this->f_select( 'layout', __( 'Layout', 'wee-builder' ), array( 'grid' => __( 'Grid', 'wee-builder' ), 'masonry' => __( 'Masonry', 'wee-builder' ), 'carousel' => __( 'Carousel', 'wee-builder' ) ), 'grid' ),
			$this->f_select( 'hover', __( 'Image hover', 'wee-builder' ), array( 'zoom' => __( 'Zoom', 'wee-builder' ), 'overlay' => __( 'Text overlay', 'wee-builder' ), 'lift' => __( 'Lift', 'wee-builder' ), 'none' => __( 'None', 'wee-builder' ) ), 'zoom' ),
			$this->f_select( 'card', __( 'Card style', 'wee-builder' ), array( 'default' => __( 'Image + text', 'wee-builder' ), 'app' => __( 'App card', 'wee-builder' ) ), 'default' ),
		);

		$help = array(
			'categories' => __( 'Slugs, comma separated. Empty = all.', 'wee-builder' ),
			'skills' => __( 'Slugs, comma separated. Empty = all.', 'wee-builder' ),
			'tags' => __( 'Slugs, comma separated. Empty = all.', 'wee-builder' ),
			'number' => __( '-1 = all, 0 = Settings > Reading.', 'wee-builder' ),
			'card' => __( 'App card shows a number, initial, chips and a link.', 'wee-builder' ),
		);
		foreach ( $panel as $i => $field ) {
			if ( isset( $help[ $field['key'] ] ) ) {
				$panel[ $i ]['help'] = $help[ $field['key'] ];
			}
		}

		return self::panel_layout( // wee-patch-1447
			$panel,
			array(
				__( 'Layout', 'wee-builder' ) => array(
					'layout' => array( 2, '' ),
					'imageSize' => array( 2, __( 'Picture size', 'wee-builder' ) ),
					'textLayout' => array( 2, '' ),
					'columns' => array( 2, '' ),
					'card' => array( 1, '' ),
					'titleDisplay' => array( 1, '' ),
				),
				__( 'Text', 'wee-builder' ) => array(
					'content' => array( 2, '' ),
					'excerptLength' => array( 2, __( 'Excerpt words', 'wee-builder' ) ),
					'stripHtml' => array( 1, __( 'Strip HTML', 'wee-builder' ) ),
				),
				__( 'Posts', 'wee-builder' ) => array(
					'number' => array( 1, __( 'Per page', 'wee-builder' ) ),
					'pagination' => array( 1, __( 'Pagination', 'wee-builder' ) ),
					'orderby' => array( 2, '' ),
					'order' => array( 2, '' ),
					'categories' => array( 1, __( 'Categories', 'wee-builder' ) ),
					'skills' => array( 1, __( 'Skills', 'wee-builder' ) ),
					'tags' => array( 1, __( 'Tags', 'wee-builder' ) ),
				),
				__( 'Filters', 'wee-builder' ) => array(
					'filters' => array( 2, '' ),
					'filterBy' => array( 2, '' ),
				),
				__( 'Design', 'wee-builder' ) => array(
					'spacing' => array( 2, __( 'Spacing', 'wee-builder' ) ),
					'align' => array( 2, __( 'Alignment', 'wee-builder' ) ),
					'hover' => array( 2, '' ),
				),
			)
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
		$fvar = $var . '-f';
		$tax  = array();

		foreach ( array( array( self::TAXONOMY, $this->slugs( $node, 'categories' ) ), array( self::SKILL, $this->slugs( $node, 'skills' ) ), array( self::TAG, $this->slugs( $node, 'tags' ) ) ) as $set ) {
			if ( array() !== $set[1] ) {
				$tax[] = array( 'taxonomy' => $set[0], 'field' => 'slug', 'terms' => $set[1] );
			}
		}

		$orderby = $this->pick( $node, 'orderby', array( 'date', 'title', 'menu_order', 'rand' ) );
		$base    = array(
			'post_type'           => self::POST_TYPE,
			'post_status'         => 'publish',
			'ignore_sticky_posts' => true,
			'orderby'             => 'menu_order' === $orderby ? 'menu_order date' : $orderby,
			'order'               => $this->pick( $node, 'order', array( 'DESC', 'ASC' ) ),
		);

		if ( array() !== $tax ) {
			$base['tax_query'] = $tax; // phpcs:ignore WordPress.DB.SlowDBQuery
		}

		// Filter tabs: everything on one page is filtered in the browser; with more pages the tab is a link and the server filters.
		$fmode  = $this->pick( $node, 'filters', array( 'no', 'yes', 'yes_no_all' ) );
		$by     = array( 'cat' => self::TAXONOMY, 'skill' => self::SKILL, 'tag' => self::TAG );
		$ftax   = $by[ $this->pick( $node, 'filterBy', array( 'cat', 'skill', 'tag' ) ) ];
		$fterms = array();
		$active = '';
		$client = false;

		if ( 'no' !== $fmode && taxonomy_exists( $ftax ) ) {
			$ids    = get_posts( array_merge( $base, array( 'fields' => 'ids', 'posts_per_page' => -1, 'no_found_rows' => true ) ) );
			$found  = array() !== $ids ? wp_get_object_terms( $ids, $ftax, array( 'orderby' => 'name' ) ) : array();
			$fterms = is_array( $found ) ? $found : array();
			$slugs  = wp_list_pluck( $fterms, 'slug' );
			$want   = isset( $_GET[ $fvar ] ) ? sanitize_title( wp_unslash( $_GET[ $fvar ] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification -- a filter name only.
			$active = in_array( $want, $slugs, true ) ? $want : '';
			$active = '' === $active && 'yes_no_all' === $fmode && array() !== $slugs ? (string) $slugs[0] : $active;
			$client = $number <= 0 || count( $ids ) <= $number;
		}

		$args = array_merge( $base, array( 'posts_per_page' => $number, 'paged' => $paged ) );

		if ( '' !== $active && ! $client ) {
			$args['tax_query'][] = array( 'taxonomy' => $ftax, 'field' => 'slug', 'terms' => array( $active ) ); // phpcs:ignore WordPress.DB.SlowDBQuery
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
		$mode    = $this->pick( $node, 'layout', array( 'grid', 'masonry', 'carousel' ) );
		$hover   = $this->pick( $node, 'hover', array( 'zoom', 'overlay', 'lift', 'none' ) );
		$card    = $this->pick( $node, 'card', array( 'default', 'app' ) );
		$offset  = $number > 0 ? ( $paged - 1 ) * $number : 0;
		$n       = 0;

		foreach ( $q->posts as $post ) {
			$link  = get_permalink( $post );
			$img   = get_the_post_thumbnail( $post, 'large', array( 'class' => 'wee-portfolio__img', 'loading' => 'lazy', 'decoding' => 'async' ) );
			$terms = get_the_terms( $post, self::TAXONOMY );
			$body  = '';

			if ( 'app' === $card ) {
				$body = $this->app_body( $post, $offset + $n + 1, $words, $strip );
			} elseif ( 'no_text' !== $layout ) {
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

			$item_attr = '';

			if ( array() !== $fterms ) {
				$own       = get_the_terms( $post, $ftax );
				$own       = is_array( $own ) ? wp_list_pluck( $own, 'slug' ) : array();
				$item_attr = ' data-wee-pf-terms="' . esc_attr( implode( ' ', $own ) ) . '"' . ( $client && '' !== $active && ! in_array( $active, $own, true ) ? ' hidden' : '' );
			}

			$accent = (string) get_post_meta( $post->ID, 'accent', true );
			$style  = 'app' === $card && 1 === preg_match( '/\A(#[0-9a-f]{3,8}|[a-z]+\([0-9a-z .,%\/-]+\))\z/i', $accent ) ? ' style="--wee-pf-accent:' . esc_attr( $accent ) . '"' : '';
			++$n;

			$items .= '<article class="wee-portfolio__item"' . $item_attr . $style . '>'
				. ( '' !== $img && 'app' !== $card ? '<a class="wee-portfolio__media" href="' . esc_url( $link ) . '">' . $img . '</a>' : '' )
				. ( '' !== $body ? '<div class="wee-portfolio__body">' . $body . '</div>' : '' ) . '</article>';
		}

		$tabs = '';

		if ( array() !== $fterms ) {
			$entries = array();

			if ( 'yes' === $fmode ) {
				$entries[] = array( '', __( 'All', 'wee-builder' ), esc_url( remove_query_arg( array( $var, $fvar ) ) ) );
			}

			foreach ( $fterms as $t ) {
				$entries[] = array( $t->slug, $t->name, esc_url( add_query_arg( $fvar, $t->slug, remove_query_arg( $var ) ) ) );
			}

			foreach ( $entries as $e ) {
				$on    = $e[0] === $active;
				$tabs .= '<a class="wee-portfolio__filter' . ( $on ? ' is-active' : '' ) . '" href="' . $e[2] . '#wee-pf-' . esc_attr( $id ) . '" data-wee-pf-filter="' . esc_attr( $e[0] ) . '"' . ( $on ? ' aria-current="true"' : '' ) . '>' . esc_html( $e[1] ) . '</a>';
			}

			$tabs = '<nav class="wee-portfolio__filters" aria-label="' . esc_attr__( 'Portfolio filters', 'wee-builder' ) . '">' . $tabs . '</nav>';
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

		$arrows = 'carousel' === $mode ? '<div class="wee-portfolio__arrows"><button type="button" class="wee-portfolio__arrow" data-wee-pf-dir="-1" aria-label="' . esc_attr__( 'Previous', 'wee-builder' ) . '">&#8592;</button><button type="button" class="wee-portfolio__arrow" data-wee-pf-dir="1" aria-label="' . esc_attr__( 'Next', 'wee-builder' ) . '">&#8594;</button></div>' : '';

		return '<div class="wee-portfolio wee-portfolio--' . $layout . ' wee-portfolio--' . $mode . ' wee-portfolio--hover-' . $hover . ' wee-portfolio--card-' . $card . ' wee-portfolio--' . $this->pick( $node, 'imageSize', array( 'full', 'cropped' ) ) . ' wee-portfolio--' . $this->pick( $node, 'align', array( 'left', 'center', 'right' ) ) . '" id="wee-pf-' . esc_attr( $id ) . '"' . ( $client ? ' data-wee-pf-client="1"' : '' ) . ' style="--wee-pf-cols:' . $this->int( $node, 'columns', 3, 1, 6 ) . ';--wee-pf-gap:' . $this->int( $node, 'spacing', 30, 0, 300 ) . 'px">'
			. $tabs . $arrows . '<div class="wee-portfolio__grid">' . $items . '</div>' . $nav . '</div>';
	}

	/**
	 * The "app" card body: number, category, big initial, title, text, tag and skill chips, link.
	 *
	 * @param \WP_Post $post  Project.
	 * @param int       $index 1-based position.
	 * @param int       $words Excerpt length.
	 * @param bool      $strip Strip HTML.
	 */
	private function app_body( \WP_Post $post, int $index, int $words, bool $strip ): string {
		$names = static function ( string $tax ) use ( $post ): array {
			$t = get_the_terms( $post, $tax );

			return is_array( $t ) ? array_values( wp_list_pluck( $t, 'name' ) ) : array();
		};
		$cat   = $names( self::TAXONOMY );
		$title = get_the_title( $post );
		$link  = esc_url( get_permalink( $post ) );
		$first = function_exists( 'mb_substr' ) ? mb_strtoupper( mb_substr( $title, 0, 1 ) ) : strtoupper( substr( $title, 0, 1 ) );
		$raw   = '' !== $post->post_excerpt ? $post->post_excerpt : strip_shortcodes( $post->post_content );
		$chips = '';

		foreach ( array_merge( $names( self::TAG ), $names( self::SKILL ) ) as $chip ) {
			$chips .= '<span class="wee-portfolio__chip">' . esc_html( $chip ) . '</span>';
		}

		return '<div class="wee-portfolio__top"><span class="wee-portfolio__num">' . esc_html( sprintf( '%02d', $index ) ) . '</span><span class="wee-portfolio__group">' . esc_html( $cat[0] ?? '' ) . '</span></div>'
			. '<span class="wee-portfolio__initial" aria-hidden="true">' . esc_html( $first ) . '</span>'
			. '<h3 class="wee-portfolio__title"><a href="' . $link . '">' . esc_html( $title ) . '</a></h3>'
			. ( $words > 0 ? '<div class="wee-portfolio__text">' . ( $strip ? esc_html( wp_trim_words( wp_strip_all_tags( $raw ), $words, '…' ) ) : wp_kses_post( force_balance_tags( wp_trim_words( $raw, $words, '…' ) ) ) ) . '</div>' : '' )
			. ( '' !== $chips ? '<p class="wee-portfolio__chips">' . $chips . '</p>' : '' )
			. '<a class="wee-portfolio__go" href="' . $link . '">' . esc_html( sprintf( /* translators: %s: project title. */ __( 'Explore %s', 'wee-builder' ), $title ) ) . ' <span aria-hidden="true">&#8594;</span></a>';
	}

	/**
	 * A comma separated list of slugs.
	 *
	 * @param array<string,mixed> $node Element node.
	 * @return array<int,string>
	 */
	private function slugs( array $node, string $key ): array {
		return array_values( array_filter( array_map( 'sanitize_title', explode( ',', $this->string( $node, $key ) ) ) ) );
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'spacing', 'align', 'hover' );
	}
}
