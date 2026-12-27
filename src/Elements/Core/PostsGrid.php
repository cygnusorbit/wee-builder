<?php
/**
 * Posts Grid element: a grid of the latest published posts of a public
 * post type, optionally limited to terms of one taxonomy.
 *
 * Query (WP_Query): post_status `publish` only (private, draft, pending and
 * future posts never appear, whoever is looking), `no_found_rows`,
 * `ignore_sticky_posts`, 1-24 posts, orderby from an allow-list. The global
 * post is never touched (no the_post()/setup_postdata()), and excerpts are
 * built from post_excerpt or the stripped post_content WITHOUT running the
 * `the_content` filters, so a grid can never render a builder page inside
 * itself. Password-protected posts are listed with WordPress's "Protected:"
 * title but never with an excerpt.
 *
 *     <div class="wee-posts-grid">
 *       <article class="wee-posts-grid__item">
 *         <a class="wee-posts-grid__media" href="..." tabindex="-1" aria-hidden="true"><img ...></a>
 *         <div class="wee-posts-grid__body">
 *           <h3 class="wee-posts-grid__title"><a href="...">Title</a></h3>
 *           <div class="wee-posts-grid__meta"><time datetime="...">Date</time>
 *             <span class="wee-posts-grid__author">Author</span></div>
 *           <p class="wee-posts-grid__excerpt">...</p>
 *           <a class="wee-posts-grid__more" href="...">Read more<span class="wee-sr-only"> about Title</span></a>
 *         </div>
 *       </article>
 *     </div>
 *
 * Columns per device (1-6) are layout CSS on the node (grid-template-columns,
 * tablet <= 1024px, mobile <= 767px).
 *
 * Pagination (toggle `paginate`, off by default; ignored when ordering is
 * random, which has no stable pages): "Number of posts" becomes the page
 * size and a `<nav class="wee-posts-grid__pagination">` closes the grid with
 * Previous, page numbers (a window with `…` for long lists) and Next. The
 * page is read from the query argument `wee_pg_<node id>` (so several grids
 * on one page paginate on their own), never above MAX_PAGES and clamped to
 * the last page. Links keep the other query arguments of the request and use
 * the request path (never the Host header); in REST and admin requests (the
 * editor canvas, the saved fallback copy) they are `#`.
 *
 *       <nav class="wee-posts-grid__pagination" aria-label="Pagination">
 *         <a class="wee-posts-grid__page wee-posts-grid__prev" href="?wee_pg_x=1" rel="prev">Previous</a>
 *         <a class="wee-posts-grid__page" href="?wee_pg_x=1">1</a>
 *         <span class="wee-posts-grid__page is-current" aria-current="page">2</span>
 *         <a class="wee-posts-grid__page wee-posts-grid__next" href="?wee_pg_x=3" rel="next">Next</a>
 *       </nav>
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Elements\Element;
use WeeBuilder\Style\Compiler;
use WP_Post;
use WP_Query;

defined( 'ABSPATH' ) || exit;

final class PostsGrid extends Element {

	/**
	 * Most posts.
	 */
	public const MAX_POSTS = 24;

	/**
	 * Highest page number that is ever queried.
	 */
	public const MAX_PAGES = 50;

	/**
	 * Allowed orderby values.
	 *
	 * @var string[]
	 */
	public const ORDERBY = array( 'date', 'modified', 'title', 'menu_order', 'comment_count', 'rand' );

	public function type(): string {
		return 'posts-grid';
	}

	public function label(): string {
		return __( 'Posts Grid', 'wee-builder' );
	}

	public function category(): string {
		return 'site';
	}

	/**
	 * Public post types (except attachments): name => label.
	 *
	 * @return array<string,string>
	 */
	public static function post_type_options(): array {
		$options = array();

		foreach ( get_post_types( array( 'public' => true ), 'objects' ) as $name => $type ) {
			if ( 'attachment' !== $name && 1 === preg_match( '/\A[a-z0-9_-]{1,20}\z/', (string) $name ) ) {
				$options[ (string) $name ] = isset( $type->labels->name ) ? (string) $type->labels->name : (string) $name;
			}
		}

		return $options;
	}

	/**
	 * Public taxonomies (except post formats): '' (none) plus name => label.
	 *
	 * @return array<string,string>
	 */
	public static function taxonomy_options(): array {
		$options = array( '' => __( 'None', 'wee-builder' ) );

		foreach ( get_taxonomies( array( 'public' => true ), 'objects' ) as $name => $taxonomy ) {
			if ( 'post_format' !== $name && 1 === preg_match( '/\A[a-z0-9_-]{1,32}\z/', (string) $name ) ) {
				$options[ (string) $name ] = isset( $taxonomy->labels->name ) ? (string) $taxonomy->labels->name : (string) $name;
			}
		}

		return $options;
	}

	/**
	 * A 1-6 columns number field.
	 *
	 * @return array<string,mixed>
	 */
	private static function columns_field( string $key, string $label, int $default ): array {
		return array(
			'key'     => $key,
			'label'   => $label,
			'type'    => 'number',
			'min'     => 1,
			'max'     => 6,
			'step'    => 1,
			'default' => $default,
		);
	}

	/**
	 * A slide-toggle field.
	 *
	 * @return array<string,mixed>
	 */
	private static function toggle_field( string $key, string $label, bool $default ): array {
		return array(
			'key'     => $key,
			'label'   => $label,
			'type'    => 'toggle',
			'default' => $default,
		);
	}

	public function schema(): array {
		return self::panel_layout( // wee-patch-1443
			array(
			array(
				'key'     => 'postType',
				'label'   => __( 'Post type', 'wee-builder' ),
				'type'    => 'select',
				'options' => self::post_type_options(),
				'default' => 'post',
			),
			array(
				'key'     => 'number',
				'label'   => __( 'Number of posts', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 1,
				'max'     => self::MAX_POSTS,
				'step'    => 1,
				'default' => 6,
			),
			self::toggle_field( 'paginate', __( 'Show pagination', 'wee-builder' ), false ),
			self::columns_field( 'columns', __( 'Columns', 'wee-builder' ), 3 ),
			self::columns_field( 'columnsTablet', __( 'Columns on tablet', 'wee-builder' ), 2 ),
			self::columns_field( 'columnsMobile', __( 'Columns on mobile', 'wee-builder' ), 1 ),
			array(
				'key'     => 'taxonomy',
				'label'   => __( 'Filter by taxonomy', 'wee-builder' ),
				'type'    => 'select',
				'options' => self::taxonomy_options(),
				'default' => '',
			),
			array(
				'key'     => 'terms',
				'label'   => __( 'Term slugs', 'wee-builder' ),
				'type'    => 'text',
				'default' => '',
				'help'    => __( 'Comma separated, e.g. news, events. Empty: all terms.', 'wee-builder' ),
			),
			array(
				'key'     => 'orderby',
				'label'   => __( 'Order by', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					'date'          => __( 'Date', 'wee-builder' ),
					'modified'      => __( 'Last modified', 'wee-builder' ),
					'title'         => __( 'Title', 'wee-builder' ),
					'menu_order'    => __( 'Page order', 'wee-builder' ),
					'comment_count' => __( 'Comment count', 'wee-builder' ),
					'rand'          => __( 'Random', 'wee-builder' ),
				),
				'default' => 'date',
			),
			array(
				'key'     => 'order',
				'label'   => __( 'Order', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					'desc' => __( 'Descending', 'wee-builder' ),
					'asc'  => __( 'Ascending', 'wee-builder' ),
				),
				'default' => 'desc',
			),
			self::toggle_field( 'showImage', __( 'Show featured image', 'wee-builder' ), true ),
			self::toggle_field( 'showTitle', __( 'Show title', 'wee-builder' ), true ),
			self::toggle_field( 'showExcerpt', __( 'Show excerpt', 'wee-builder' ), true ),
			self::toggle_field( 'showDate', __( 'Show date', 'wee-builder' ), true ),
			self::toggle_field( 'showAuthor', __( 'Show author', 'wee-builder' ), false ),
			self::toggle_field( 'showAvatar', __( 'Show author avatar', 'wee-builder' ), false ),
			self::toggle_field( 'related', __( 'Related to the current post', 'wee-builder' ), false ),
			array(
				'key'     => 'excerptLength',
				'label'   => __( 'Excerpt length', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 5,
				'max'     => 100,
				'step'    => 1,
				'unit'    => __( 'words', 'wee-builder' ),
				'default' => 20,
			),
			array(
				'key'     => 'readMore',
				'label'   => __( 'Read more text', 'wee-builder' ),
				'type'    => 'text',
				'default' => __( 'Read more', 'wee-builder' ),
				'help'    => __( 'Leave empty for no link.', 'wee-builder' ),
			),
			// wee-patch-876: card look as settings.
			array(
				'key'     => 'gridGap',
				'label'   => __( 'Space between cards', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 120,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 0,
			),
			array(
				'key'     => 'cardBg',
				'label'   => __( 'Card background', 'wee-builder' ),
				'type'    => 'color',
				'default' => '',
			),
			array(
				'key'     => 'cardPadding',
				'label'   => __( 'Card padding', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 80,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 0,
			),
			array(
				'key'     => 'cardGap',
				'label'   => __( 'Space inside card', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 60,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 0,
			),
			array(
				'key'     => 'titleSize',
				'label'   => __( 'Title size', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 80,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 0,
			),
			array(
				'key'     => 'titleWeight',
				'label'   => __( 'Title weight', 'wee-builder' ),
				'type'    => 'select',
				'options' => array( '0' => __( 'Default', 'wee-builder' ), '100' => '100', '200' => '200', '300' => '300', '400' => '400', '500' => '500', '600' => '600', '700' => '700', '800' => '800', '900' => '900' ),
				'default' => 0,
			),
			array(
				'key'     => 'excerptSize',
				'label'   => __( 'Excerpt size', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 40,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 0,
			),
			array(
				'key'     => 'metaSize',
				'label'   => __( 'Author line size', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 40,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 0,
			),
			array(
				'key'     => 'textColor',
				'label'   => __( 'Card text colour', 'wee-builder' ),
				'type'    => 'color',
				'default' => '',
			),
			// wee-patch-891: card parts as settings.
			array(
				'key'     => 'bodyPadding',
				'label'   => __( 'Text area padding', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 80,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 0,
			),
			array(
				'key'     => 'bodyPaddingTop',
				'label'   => __( 'Text area top padding (0 = same)', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 80,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 0,
			),
			array(
				'key'     => 'imageRatio',
				'label'   => __( 'Image ratio', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					'' => __( 'Original', 'wee-builder' ),
					'16_9' => __( '16:9', 'wee-builder' ),
					'16_10' => __( '16:10', 'wee-builder' ),
					'3_2' => __( '3:2', 'wee-builder' ),
					'4_3' => __( '4:3', 'wee-builder' ),
					'1_1' => __( '1:1', 'wee-builder' ),
				),
				'default' => '',
			),
			array(
				'key'     => 'imageBorder',
				'label'   => __( 'Image border width', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 20,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 0,
			),
			array(
				'key'     => 'imageBorderColor',
				'label'   => __( 'Image border colour', 'wee-builder' ),
				'type'    => 'color',
				'default' => '',
			),
			array(
				'key'     => 'imageShadow',
				'label'   => __( 'Image shadow offset', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 40,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 0,
			),
			array(
				'key'     => 'imageShadowColor',
				'label'   => __( 'Image shadow colour', 'wee-builder' ),
				'type'    => 'color',
				'default' => '',
			),
			array(
				'key'     => 'titleColor',
				'label'   => __( 'Title colour', 'wee-builder' ),
				'type'    => 'color',
				'default' => '',
			),
			array(
				'key'     => 'titleHoverColor',
				'label'   => __( 'Title hover colour', 'wee-builder' ),
				'type'    => 'color',
				'default' => '',
			),
			array(
				'key'     => 'noUnderline',
				'label'   => __( 'Remove title underline', 'wee-builder' ),
				'type'    => 'toggle',
				'default' => false,
			),
			array(
				'key'     => 'metaColor',
				'label'   => __( 'Author line colour', 'wee-builder' ),
				'type'    => 'color',
				'default' => '',
			),
			array(
				'key'     => 'moreColor',
				'label'   => __( 'Read more colour', 'wee-builder' ),
				'type'    => 'color',
				'default' => '',
			),
			array(
				'key'     => 'moreWeight',
				'label'   => __( 'Read more weight', 'wee-builder' ),
				'type'    => 'select',
				'options' => array( '0' => __( 'Default', 'wee-builder' ), '100' => '100', '200' => '200', '300' => '300', '400' => '400', '500' => '500', '600' => '600', '700' => '700', '800' => '800', '900' => '900' ),
				'default' => 0,
			),
			array(
				'key'     => 'pageColor',
				'label'   => __( 'Pagination text and border colour', 'wee-builder' ),
				'type'    => 'color',
				'default' => '',
			),
			array(
				'key'     => 'pageBg',
				'label'   => __( 'Pagination background', 'wee-builder' ),
				'type'    => 'color',
				'default' => '',
			),
			array(
				'key'     => 'pageBorder',
				'label'   => __( 'Pagination border width', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 8,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 0,
			),
			array(
				'key'     => 'pageRadius',
				'label'   => __( 'Pagination corner radius', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 40,
				'step'    => 1,
				'unit'    => 'px',
				'default' => '',
			),
			array(
				'key'     => 'pageActiveBg',
				'label'   => __( 'Pagination current background', 'wee-builder' ),
				'type'    => 'color',
				'default' => '',
			),
			array(
				'key'     => 'pageActiveColor',
				'label'   => __( 'Pagination current text colour', 'wee-builder' ),
				'type'    => 'color',
				'default' => '',
			),
			// wee-patch-894: pagination weight and padding.
			array(
				'key'     => 'pageWeight',
				'label'   => __( 'Pagination text weight', 'wee-builder' ),
				'type'    => 'select',
				'options' => array( '0' => __( 'Default', 'wee-builder' ), '100' => '100', '200' => '200', '300' => '300', '400' => '400', '500' => '500', '600' => '600', '700' => '700', '800' => '800', '900' => '900' ),
				'default' => 0,
			),
			array(
				'key'     => 'pagePadY',
				'label'   => __( 'Pagination padding top and bottom', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 40,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 0,
			),
			array(
				'key'     => 'pagePadX',
				'label'   => __( 'Pagination padding left and right', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 60,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 0,
			),
			// wee-patch-892: spacing parts.
			array(
				'key'     => 'mediaGap',
				'label'   => __( 'Image space below', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 80,
				'step'    => 1,
				'unit'    => 'px',
				'default' => '',
			),
			array(
				'key'     => 'titleGap',
				'label'   => __( 'Title space below', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 80,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 0,
			),
			array(
				'key'     => 'metaGap',
				'label'   => __( 'Author line space below', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 80,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 0,
			),
			array(
				'key'     => 'excerptGap',
				'label'   => __( 'Excerpt space below', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 80,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 0,
			),
			array(
				'key'     => 'titleLineHeight',
				'label'   => __( 'Title line height', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 0,
				'max'     => 3,
				'step'    => 0.05,
				'unit'    => '',
				'default' => 0,
			),
			),
			array(
				__( 'Posts', 'wee-builder' ) => array( 'postType' => array( 2, '' ), 'number' => array( 2, __( 'How many', 'wee-builder' ) ), 'orderby' => array( 2, '' ), 'order' => array( 2, '' ), 'taxonomy' => array( 1, '' ), 'terms' => array( 1, '' ), 'related' => array( 1, '' ) ),
				__( 'Layout', 'wee-builder' ) => array( 'columns' => array( 3, '' ), 'columnsTablet' => array( 3, __( 'Tablet', 'wee-builder' ) ), 'columnsMobile' => array( 3, __( 'Mobile', 'wee-builder' ) ), 'paginate' => array( 1, __( 'Pagination', 'wee-builder' ) ) ),
				__( 'Show', 'wee-builder' ) => array( 'showImage' => array( 2, __( 'Image', 'wee-builder' ) ), 'showTitle' => array( 2, __( 'Title', 'wee-builder' ) ), 'showExcerpt' => array( 2, __( 'Excerpt', 'wee-builder' ) ), 'showDate' => array( 2, __( 'Date', 'wee-builder' ) ), 'showAuthor' => array( 2, __( 'Author', 'wee-builder' ) ), 'showAvatar' => array( 2, __( 'Avatar', 'wee-builder' ) ) ),
				__( 'Text', 'wee-builder' ) => array( 'excerptLength' => array( 1, '' ), 'readMore' => array( 1, '' ) ),
				__( 'Spacing', 'wee-builder' ) => array( 'gridGap' => array( 2, __( 'Between cards', 'wee-builder' ) ), 'cardPadding' => array( 2, '' ), 'cardGap' => array( 2, __( 'Inside card', 'wee-builder' ) ), 'bodyPadding' => array( 2, __( 'Text padding', 'wee-builder' ) ), 'bodyPaddingTop' => array( 2, __( 'Top (0 = same)', 'wee-builder' ) ), 'mediaGap' => array( 2, __( 'Below image', 'wee-builder' ) ), 'titleGap' => array( 2, __( 'Below title', 'wee-builder' ) ), 'metaGap' => array( 2, __( 'Below author', 'wee-builder' ) ), 'excerptGap' => array( 2, __( 'Below excerpt', 'wee-builder' ) ) ),
				__( 'Card', 'wee-builder' ) => array( 'cardBg' => array( 1, __( 'Background', 'wee-builder' ) ), 'textColor' => array( 1, __( 'Text', 'wee-builder' ) ) ),
				__( 'Image', 'wee-builder' ) => array( 'imageRatio' => array( 1, __( 'Ratio', 'wee-builder' ) ), 'imageBorder' => array( 2, __( 'Border', 'wee-builder' ) ), 'imageShadow' => array( 2, __( 'Shadow', 'wee-builder' ) ), 'imageBorderColor' => array( 1, __( 'Border colour', 'wee-builder' ) ), 'imageShadowColor' => array( 1, __( 'Shadow colour', 'wee-builder' ) ) ),
				__( 'Title', 'wee-builder' ) => array( 'titleSize' => array( 2, __( 'Size', 'wee-builder' ) ), 'titleWeight' => array( 2, __( 'Weight', 'wee-builder' ) ), 'titleLineHeight' => array( 2, __( 'Line height', 'wee-builder' ) ), 'noUnderline' => array( 2, __( 'No underline', 'wee-builder' ) ), 'titleColor' => array( 1, __( 'Colour', 'wee-builder' ) ), 'titleHoverColor' => array( 1, __( 'Hover colour', 'wee-builder' ) ) ),
				__( 'Meta and read more', 'wee-builder' ) => array( 'excerptSize' => array( 2, __( 'Excerpt size', 'wee-builder' ) ), 'metaSize' => array( 2, __( 'Author size', 'wee-builder' ) ), 'metaColor' => array( 1, __( 'Author colour', 'wee-builder' ) ), 'moreColor' => array( 1, __( 'Read more colour', 'wee-builder' ) ), 'moreWeight' => array( 1, __( 'Read more weight', 'wee-builder' ) ) ),
				__( 'Pagination', 'wee-builder' ) => array( 'pageBorder' => array( 2, __( 'Border', 'wee-builder' ) ), 'pageRadius' => array( 2, __( 'Radius', 'wee-builder' ) ), 'pagePadY' => array( 2, __( 'Padding Y', 'wee-builder' ) ), 'pagePadX' => array( 2, __( 'Padding X', 'wee-builder' ) ), 'pageWeight' => array( 1, __( 'Weight', 'wee-builder' ) ), 'pageColor' => array( 1, __( 'Text and border', 'wee-builder' ) ), 'pageBg' => array( 1, __( 'Background', 'wee-builder' ) ), 'pageActiveBg' => array( 1, __( 'Current background', 'wee-builder' ) ), 'pageActiveColor' => array( 1, __( 'Current text', 'wee-builder' ) ) ),
			)
		);
	}

	public function style_groups(): array {
		return array( 'spacing', 'typography', 'color', 'background', 'border' );
	}

	/**
	 * Columns value 1-6.
	 *
	 * @param array<string,mixed> $node Node.
	 */
	private function columns( array $node, string $key, int $fallback ): int {
		$value = $this->content( $node, $key );

		return is_int( $value ) ? max( 1, min( 6, $value ) ) : $fallback;
	}

	public function layout_css( array $node, ?array $parent, string $selector ): string {
		$rule    = static fn( int $n ): string => $selector . '{grid-template-columns:repeat(' . $n . ',minmax(0,1fr))}';
		$desktop = $this->columns( $node, 'columns', 3 );
		$tablet  = $this->columns( $node, 'columnsTablet', $desktop );
		$mobile  = $this->columns( $node, 'columnsMobile', $tablet );

		return $rule( $desktop )
			. '@media (max-width:' . Compiler::BREAKPOINTS['tablet'] . 'px){' . $rule( $tablet ) . '}'
			. '@media (max-width:' . Compiler::BREAKPOINTS['mobile'] . 'px){' . $rule( $mobile ) . '}';
	}

	/**
	 * Whether this node paginates (toggle on, and not a random order).
	 *
	 * @param array<string,mixed> $node Node.
	 */
	public function paginates( array $node ): bool {
		return true === $this->content( $node, 'paginate' ) && 'rand' !== $this->query_args( $node )['orderby'];
	}

	/**
	 * Query argument that carries this node's page number.
	 *
	 * @param array<string,mixed> $node Node.
	 */
	public static function page_param( array $node ): string {
		$id = isset( $node['id'] ) && is_string( $node['id'] ) ? preg_replace( '/[^a-z0-9]/', '', strtolower( $node['id'] ) ) : '';

		return 'wee_pg_' . ( is_string( $id ) && '' !== $id ? substr( $id, 0, 24 ) : '1' );
	}

	/**
	 * The requested page of this node (1 .. MAX_PAGES).
	 *
	 * @param array<string,mixed> $node Node.
	 */
	public static function requested_page( array $node ): int {
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- a public page number, read only.
		$raw = isset( $_GET[ self::page_param( $node ) ] ) ? wp_unslash( $_GET[ self::page_param( $node ) ] ) : '';

		return is_string( $raw ) && ctype_digit( $raw ) ? max( 1, min( self::MAX_PAGES, (int) $raw ) ) : 1;
	}

	/**
	 * Page numbers to show: every page up to 7, else the first, the last
	 * and a window of one page around the current one, with '…' for gaps.
	 *
	 * @return array<int,int|string>
	 */
	public static function page_items( int $current, int $total ): array {
		if ( $total <= 7 ) {
			return $total > 0 ? range( 1, $total ) : array();
		}

		$pages = array_unique( array( 1, $total, $current - 1, $current, $current + 1 ) );
		sort( $pages );
		$out  = array();
		$last = 0;

		foreach ( $pages as $page ) {
			if ( $page < 1 || $page > $total ) {
				continue;
			}
			if ( $last && $page - $last > 1 ) {
				$out[] = '…';
			}
			$out[] = $page;
			$last  = $page;
		}

		return $out;
	}

	/**
	 * Link to a page of this node: `#` in REST and admin requests, else the
	 * request path with the other query arguments and this node's page
	 * (page 1 leaves the argument out).
	 *
	 * @param array<string,mixed> $node Node.
	 */
	private static function page_url( array $node, int $page ): string {
		if ( is_admin() || wp_is_serving_rest_request() || ! isset( $_SERVER['REQUEST_URI'] ) || ! is_string( $_SERVER['REQUEST_URI'] ) ) {
			return '#';
		}

		$param = self::page_param( $node );
		$path  = (string) apply_filters( 'wee_builder_local_url', '/' . ltrim( (string) wp_parse_url( wp_unslash( $_SERVER['REQUEST_URI'] ), PHP_URL_PATH ), '/' ) ); // wee-patch-1185
		$args  = array();

		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- public query arguments, copied into links only.
		foreach ( $_GET as $key => $value ) {
			if ( is_string( $key ) && $key !== $param && is_string( $value ) ) {
				$args[ sanitize_key( $key ) ] = sanitize_text_field( wp_unslash( $value ) );
			}
		}

		if ( $page > 1 ) {
			$args[ $param ] = (string) $page;
		}

		unset( $args[''] );

		return $path . ( array() === $args ? '' : '?' . http_build_query( $args, '', '&', PHP_QUERY_RFC3986 ) );
	}

	/**
	 * The pagination `<nav>`, '' for a single page.
	 *
	 * @param array<string,mixed> $node    Node.
	 * @param int                 $current Current page.
	 * @param int                 $total   Number of pages.
	 */
	private static function pagination( array $node, int $current, int $total ): string {
		if ( $total < 2 ) {
			return '';
		}

		$link = static fn( string $class, int $page, string $label, string $rel = '' ): string => '<a class="' . $class . '" href="' . esc_url( self::page_url( $node, $page ) ) . '"' . ( '' !== $rel ? ' rel="' . $rel . '"' : '' ) . '>' . $label . '</a>';
		$html = '';

		if ( $current > 1 ) {
			$html .= $link( 'wee-posts-grid__page wee-posts-grid__prev', $current - 1, esc_html__( 'Previous', 'wee-builder' ), 'prev' );
		}

		foreach ( self::page_items( $current, $total ) as $item ) {
			if ( '…' === $item ) {
				$html .= '<span class="wee-posts-grid__gap" aria-hidden="true">…</span>';
			} elseif ( $item === $current ) {
				$html .= '<span class="wee-posts-grid__page is-current" aria-current="page">' . (int) $item . '</span>';
			} else {
				/* translators: %d: page number */
				$html .= '<a class="wee-posts-grid__page" href="' . esc_url( self::page_url( $node, (int) $item ) ) . '" aria-label="' . esc_attr( sprintf( __( 'Page %d', 'wee-builder' ), (int) $item ) ) . '">' . (int) $item . '</a>';
			}
		}

		if ( $current < $total ) {
			$html .= $link( 'wee-posts-grid__page wee-posts-grid__next', $current + 1, esc_html__( 'Next', 'wee-builder' ), 'next' );
		}

		return '<nav class="wee-posts-grid__pagination" aria-label="' . esc_attr__( 'Pagination', 'wee-builder' ) . '">' . $html . '</nav>';
	}

	public function placeholder( array $node ): string {
		return __( 'Posts Grid: no published posts match these settings.', 'wee-builder' );
	}

	/**
	 * WP_Query arguments for a node (allow-listed values only).
	 *
	 * @param array<string,mixed> $node Node.
	 * @return array<string,mixed>
	 */
	public function query_args( array $node ): array {
		$post_type = $this->string( $node, 'postType' );
		$post_type = array_key_exists( $post_type, self::post_type_options() ) ? $post_type : 'post';
		$number    = $this->content( $node, 'number' );
		$orderby   = $this->string( $node, 'orderby' );
		$args      = array(
			'post_type'              => $post_type,
			'post_status'            => 'publish',
			'posts_per_page'         => is_int( $number ) ? max( 1, min( self::MAX_POSTS, $number ) ) : 6,
			'orderby'                => in_array( $orderby, self::ORDERBY, true ) ? $orderby : 'date',
			'order'                  => 'asc' === $this->string( $node, 'order' ) ? 'ASC' : 'DESC',
			'no_found_rows'          => true,
			'ignore_sticky_posts'    => true,
			'update_post_term_cache' => false,
		);
		$taxonomy  = $this->string( $node, 'taxonomy' );

		if ( true === $this->content( $node, 'related' ) && is_singular() ) { // wee-patch-868
			$current_id = (int) get_queried_object_id();
			$cats       = $current_id > 0 ? wp_get_post_categories( $current_id ) : array();

			if ( $current_id > 0 ) {
				$args['post__not_in'] = array( $current_id );
			}

			if ( array() !== $cats && 'post' === $post_type ) { // wee-patch-874
				$wanted = (int) $args['posts_per_page'];
				$same   = get_posts(
					array(
						'post_type'      => 'post',
						'post_status'    => 'publish',
						'category__in'   => array_map( 'intval', $cats ),
						'post__not_in'   => array( $current_id ),
						'fields'         => 'ids',
						'numberposts'    => $wanted,
						'no_found_rows'  => true,
					)
				);

				if ( count( $same ) >= $wanted ) {
					$args['category__in'] = array_map( 'intval', $cats );
				}
			}
		}

		$terms     = array_values( array_filter( array_map( 'sanitize_title', explode( ',', $this->string( $node, 'terms' ) ) ) ) );

		if ( '' !== $taxonomy && array_key_exists( $taxonomy, self::taxonomy_options() ) && array() !== $terms && is_object_in_taxonomy( $post_type, $taxonomy ) ) {
			$args['tax_query'] = array( // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query
				array(
					'taxonomy' => $taxonomy,
					'field'    => 'slug',
					'terms'    => array_slice( $terms, 0, 20 ),
				),
			);
		}

		return $args;
	}

	/**
	 * Plain-text excerpt (never runs the_content filters).
	 */
	private static function excerpt( WP_Post $post, int $words ): string {
		if ( '' !== $post->post_password ) {
			return '';
		}

		$text = '' !== trim( $post->post_excerpt ) ? $post->post_excerpt : strip_shortcodes( $post->post_content );

		return wp_trim_words( wp_strip_all_tags( $text, true ), $words, '…' );
	}

	/**
	 * wee-patch-876: card, grid and title settings as a per-node style block.
	 */
	private function card_css( array $node ): string {
		$id = isset( $node['id'] ) ? (string) preg_replace( '/[^A-Za-z0-9_-]/', '', (string) $node['id'] ) : '';

		if ( '' === $id ) {
			return '';
		}

		$num = function ( string $key ) use ( $node ): string {
			$v = $this->content( $node, $key );

			return is_numeric( $v ) && (float) $v > 0 ? (string) ( 0 + $v ) : '';
		};
		// wee-patch-894: a blank means unset; 0 is a real value.
		$numz = function ( string $key ) use ( $node ): string {
			$v = $this->content( $node, $key );

			return is_numeric( $v ) && (float) $v >= 0 ? (string) ( 0 + $v ) : '';
		};
		$col = function ( string $key ) use ( $node ): string {
			$v = $this->content( $node, $key );
			$v = is_string( $v ) ? trim( $v ) : '';

			return 1 === preg_match( '/^(#[0-9a-f]{3,8}|rgba?\([0-9., %]+\)|var\(--[a-z0-9-]+\))$/i', $v ) ? $v : '';
		};
		$s   = '.wee-n-' . $id;
		$css = '';
		$gg  = $num( 'gridGap' );
		$css .= '' !== $gg ? $s . '{gap:' . $gg . 'px}' : '';
		$bg  = $col( 'cardBg' );
		$pad = $num( 'cardPadding' );
		$cg  = $num( 'cardGap' );
		$tc  = $col( 'textColor' );

		if ( '' !== $bg || '' !== $pad || '' !== $cg ) {
			$css .= $s . ' .wee-posts-grid__item{display:flex;flex-direction:column;'
				. ( '' !== $bg ? 'background:' . $bg . ';' : '' )
				. ( '' !== $pad ? 'padding:' . $pad . 'px;' : '' )
				. ( '' !== $cg ? 'gap:' . $cg . 'px;' : '' ) . '}'
				. $s . ' .wee-posts-grid__body{display:flex;flex-direction:column;flex:1;' . ( '' !== $cg ? 'gap:' . $cg . 'px;' : '' ) . '}'
				. $s . ' .wee-posts-grid__meta{margin-top:auto}';
		}

		$ts = $num( 'titleSize' );
		$tw = $num( 'titleWeight' );

		if ( '' !== $ts || '' !== $tw ) {
			$css .= $s . ' .wee-posts-grid__title{margin:0;line-height:1.2;' . ( '' !== $ts ? 'font-size:' . $ts . 'px;' : '' ) . ( '' !== $tw ? 'font-weight:' . $tw . ';' : '' ) . '}';
		}

		$es  = $num( 'excerptSize' );
		$css .= '' !== $es ? $s . ' .wee-posts-grid__excerpt{margin:0;font-size:' . $es . 'px}' : '';
		$ms  = $num( 'metaSize' );
		$css .= '' !== $ms ? $s . ' .wee-posts-grid__meta{font-size:' . $ms . 'px}' : '';

		if ( '' !== $tc ) {
			$css .= $s . ' .wee-posts-grid__item,' . $s . ' .wee-posts-grid__title a,' . $s . ' .wee-posts-grid__excerpt,' . $s . ' .wee-posts-grid__meta{color:' . $tc . '}';
		}


		// wee-patch-891: card parts.
		$bp = $num( 'bodyPadding' );
		$bt = $num( 'bodyPaddingTop' );

		if ( '' !== $bp || '' !== $bt ) {
			$p   = '' !== $bp ? $bp : '0';
			$top = '' !== $bt ? $bt : $p;
			$css .= $s . ' .wee-posts-grid__body{display:flex;flex-direction:column;flex:1;padding:' . $top . 'px ' . $p . 'px ' . $p . 'px}';
		}

		$ratios = array(
			'16_9'  => '16/9',
			'16_10' => '16/10',
			'3_2'   => '3/2',
			'4_3'   => '4/3',
			'1_1'   => '1/1',
		);
		$ir     = $this->content( $node, 'imageRatio' );
		$ib     = $num( 'imageBorder' );
		$ibc    = $col( 'imageBorderColor' );
		$ish    = $num( 'imageShadow' );
		$ishc   = $col( 'imageShadowColor' );
		$img    = ( is_string( $ir ) && isset( $ratios[ $ir ] ) ? 'aspect-ratio:' . $ratios[ $ir ] . ';' : '' )
			. ( '' !== $ib ? 'border:' . $ib . 'px solid ' . ( '' !== $ibc ? $ibc : 'currentColor' ) . ';' : '' )
			. ( '' !== $ish ? 'box-shadow:' . $ish . 'px ' . $ish . 'px 0 ' . ( '' !== $ishc ? $ishc : 'currentColor' ) . ';' : '' );
		$css   .= '' !== $img ? $s . ' .wee-posts-grid__img{' . $img . '}' : '';

		$tcol  = $col( 'titleColor' );
		$thov  = $col( 'titleHoverColor' );
		$nou   = true === $this->content( $node, 'noUnderline' );
		$css  .= '' !== $tcol || $nou ? $s . ' .wee-posts-grid__title a{' . ( '' !== $tcol ? 'color:' . $tcol . ';' : '' ) . ( $nou ? 'text-decoration:none;' : '' ) . '}' : '';
		$css  .= '' !== $thov ? $s . ' .wee-posts-grid__title a:hover{color:' . $thov . '}' : '';
		$mcol  = $col( 'metaColor' );
		$css  .= '' !== $mcol ? $s . ' .wee-posts-grid__meta{opacity:1;color:' . $mcol . '}' : '';
		$mocol = $col( 'moreColor' );
		$mow   = $num( 'moreWeight' );
		$css  .= '' !== $mocol || '' !== $mow ? $s . ' .wee-posts-grid__more{' . ( '' !== $mocol ? 'color:' . $mocol . ';' : '' ) . ( '' !== $mow ? 'font-weight:' . $mow . ';' : '' ) . 'text-decoration:none}' : '';

		$pc  = $col( 'pageColor' );
		$pbg = $col( 'pageBg' );
		$pb  = $num( 'pageBorder' );
		$pr  = $numz( 'pageRadius' );
		$pw  = $num( 'pageWeight' );
		$py  = $num( 'pagePadY' );
		$px  = $num( 'pagePadX' );
		$page = ( '' !== $pc ? 'color:' . $pc . ';' : '' )
			. ( '' !== $pbg ? 'background:' . $pbg . ';' : '' )
			. ( '' !== $pb ? 'border:' . $pb . 'px solid ' . ( '' !== $pc ? $pc : 'currentColor' ) . ';' : '' )
			. ( '' !== $pr ? 'border-radius:' . $pr . 'px;' : '' )
			. ( '' !== $pw ? 'font-weight:' . $pw . ';' : '' )
			. ( '' !== $py || '' !== $px ? 'padding:' . ( '' !== $py ? $py : '0' ) . 'px ' . ( '' !== $px ? $px : '0' ) . 'px;' : '' );
		$css .= '' !== $page ? $s . ' .wee-posts-grid__page{' . $page . '}' : '';
		$pab  = $col( 'pageActiveBg' );
		$pac  = $col( 'pageActiveColor' );
		$cur  = ( '' !== $pab ? 'background:' . $pab . ';border-color:' . $pab . ';' : '' ) . ( '' !== $pac ? 'color:' . $pac . ';' : '' );
		$css .= '' !== $cur ? $s . ' .wee-posts-grid__page.is-current{opacity:1;' . $cur . '}' : '';


		// wee-patch-892: spacing parts.
		$mg  = $numz( 'mediaGap' );
		$tg  = $num( 'titleGap' );
		$mtg = $num( 'metaGap' );
		$eg  = $num( 'excerptGap' );
		$tlh = $num( 'titleLineHeight' );
		$css .= '' !== $mg ? $s . ' .wee-posts-grid__media{margin:0 0 ' . $mg . 'px}' : '';
		$css .= '' !== $tg || '' !== $tlh ? $s . ' .wee-posts-grid__title{' . ( '' !== $tg ? 'margin:0 0 ' . $tg . 'px;' : '' ) . ( '' !== $tlh ? 'line-height:' . $tlh . ';' : '' ) . '}' : '';
		$css .= '' !== $mtg ? $s . ' .wee-posts-grid__meta{margin-bottom:' . $mtg . 'px}' : '';
		$css .= '' !== $eg ? $s . ' .wee-posts-grid__excerpt{margin:0 0 ' . $eg . 'px}' : '';

		return '' !== $css ? '<style>' . $css . '</style>' : '';
	}

	public function render( array $node, string $children_html ): string {
		$args     = $this->query_args( $node );
		$paginate = $this->paginates( $node );
		$page     = 1;

		if ( $paginate ) {
			$page                  = self::requested_page( $node );
			$args['paged']         = $page;
			$args['no_found_rows'] = false;
		}

		$query = new WP_Query( $args );

		// WP_Query only counts pages when the page has posts: past the end, ask page 1 for the count.
		if ( $paginate && $page > 1 && array() === $query->posts ) {
			$probe = new WP_Query( array_merge( $args, array( 'paged' => 1, 'fields' => 'ids' ) ) );
			$last  = min( self::MAX_PAGES, (int) $probe->max_num_pages );

			if ( $last > 0 && $page > $last ) {
				$page          = $last;
				$args['paged'] = $page;
				$query         = new WP_Query( $args );
			}
		}

		$items = '';
		$words = $this->content( $node, 'excerptLength' );
		$words = is_int( $words ) ? max( 5, min( 100, $words ) ) : 20;
		$more  = trim( $this->string( $node, 'readMore' ) );
		$show  = array();

		foreach ( array( 'showImage', 'showTitle', 'showExcerpt', 'showDate', 'showAuthor' ) as $key ) {
			$show[ $key ] = true === $this->content( $node, $key );
		}

		foreach ( $query->posts as $post ) {
			if ( ! $post instanceof WP_Post || 'publish' !== $post->post_status ) {
				continue;
			}

			$url   = (string) get_permalink( $post );
			$title = get_the_title( $post );
			$parts = '';

			if ( $show['showImage'] && has_post_thumbnail( $post ) ) {
				$image = get_the_post_thumbnail( $post, 'medium_large', array( 'class' => 'wee-posts-grid__img', 'loading' => 'lazy', 'alt' => '' ) );
				$parts .= '' !== $image ? '<a class="wee-posts-grid__media" href="' . esc_url( $url ) . '" tabindex="-1" aria-hidden="true">' . $image . '</a>' : '';
			}

			$body = '';

			if ( $show['showTitle'] ) {
				$body .= '<h3 class="wee-posts-grid__title"><a href="' . esc_url( $url ) . '">' . esc_html( wp_strip_all_tags( $title ) ) . '</a></h3>';
			}

			$meta = '';

			if ( true === $this->content( $node, 'showAvatar' ) ) { // wee-patch-868
				$avatar = get_avatar_url( (int) $post->post_author, array( 'size' => 84 ) );
				$meta  .= is_string( $avatar ) && '' !== $avatar ? '<img class="wee-posts-grid__avatar" src="' . esc_url( $avatar ) . '" width="42" height="42" alt="" loading="lazy">' : '';
			}

			if ( $show['showDate'] ) {
				$meta .= '<time class="wee-posts-grid__date" datetime="' . esc_attr( (string) get_the_date( 'c', $post ) ) . '">' . esc_html( (string) get_the_date( '', $post ) ) . '</time>';
			}

			$author = $show['showAuthor'] ? (string) get_the_author_meta( 'display_name', (int) $post->post_author ) : '';

			if ( '' !== $author ) {
				$meta .= '<span class="wee-posts-grid__author">' . esc_html( $author ) . '</span>';
			}

			$body .= '' !== $meta ? '<div class="wee-posts-grid__meta">' . $meta . '</div>' : '';

			if ( $show['showExcerpt'] ) {
				$excerpt = self::excerpt( $post, $words );
				$body   .= '' !== $excerpt ? '<p class="wee-posts-grid__excerpt">' . esc_html( $excerpt ) . '</p>' : '';
			}

			if ( '' !== $more ) {
				/* translators: %s: post title */
				$body .= '<a class="wee-posts-grid__more" href="' . esc_url( $url ) . '">' . esc_html( $more ) . '<span class="wee-sr-only">' . esc_html( sprintf( __( ' about %s', 'wee-builder' ), wp_strip_all_tags( $title ) ) ) . '</span></a>';
			}

			$items .= '<article class="wee-posts-grid__item">' . $parts . ( '' !== $body ? '<div class="wee-posts-grid__body">' . $body . '</div>' : '' ) . '</article>';
		}

		if ( '' === $items ) {
			return '';
		}

		$nav = $paginate ? self::pagination( $node, $page, min( self::MAX_PAGES, (int) $query->max_num_pages ) ) : '';

		return $this->card_css( $node ) . '<div class="wee-posts-grid">' . $items . $nav . '</div>'; // wee-patch-876
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'gridGap', 'cardGap', 'titleSize', 'titleWeight', 'titleLineHeight', 'excerptSize', 'metaSize', 'moreWeight', 'pageRadius', 'pageWeight', 'mediaGap', 'titleGap', 'metaGap', 'excerptGap', 'cardPadding', 'bodyPadding', 'bodyPaddingTop', 'imageRatio', 'imageBorder', 'imageShadow', 'noUnderline', 'pageBorder', 'pagePadY', 'pagePadX' );
	}
}
