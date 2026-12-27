<?php
/**
 * Gallery element (Avada parity, patch 294): pictures in a grid or masonry layout that open in
 * the WeellooW lightbox, with a "Load More" button. Number of items, layout, columns, spacing,
 * picture size, hover, lightbox text and borders come from
 * WeellooW Options > Builder Elements > Gallery (and can be set per element).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;

defined( 'ABSPATH' ) || exit;

final class Gallery extends WidgetBase {

	/** Infinite scrolling uses the widgets script. */
	public function scripts(): array {
		return array( Assets::WIDGETS );
	}

	public function type(): string {
		return 'gallery';
	}

	public function label(): string {
		return __( 'Gallery', 'wee-builder' );
	}

	public function schema(): array {
		$panel = array(
			array(
				'key'         => 'items',
				'label'       => __( 'Pictures', 'wee-builder' ),
				'type'        => 'repeater',
				'min'         => 0,
				'max'         => 100,
				'title_key'   => 'caption',
				'bulk_image'  => 'image',
				'item_schema' => array(
					array(
						'key'     => 'image',
						'label'   => __( 'Picture', 'wee-builder' ),
						'type'    => 'image',
						'default' => array(
							'id'  => 0,
							'url' => '',
							'alt' => '',
						),
					),
					array(
						'key'     => 'title',
						'cols'    => 2,
						'label'   => __( 'Title', 'wee-builder' ),
						'type'    => 'text',
						'default' => '',
					),
					array(
						'key'     => 'caption',
						'cols'    => 2,
						'label'   => __( 'Caption', 'wee-builder' ),
						'type'    => 'text',
						'default' => '',
					),
				),
				'default'     => array(),
			),
			$this->f_number( 'limit', __( 'Number of items', 'wee-builder' ), -1, -1, 100 ),
			$this->f_text( 'moreText', __( 'Button text', 'wee-builder' ), __( 'Load More', 'wee-builder' ) ),
			$this->f_select(
				'pagination',
				__( 'Pagination type', 'wee-builder' ),
				array(
					'button'   => __( 'Button', 'wee-builder' ),
					'infinite' => __( 'Infinite', 'wee-builder' ),
				),
				'button'
			),
			$this->f_select(
				'layout',
				__( 'Layout', 'wee-builder' ),
				array(
					'grid'    => __( 'Grid', 'wee-builder' ),
					'masonry' => __( 'Masonry', 'wee-builder' ),
				),
				'grid'
			),
			$this->f_number( 'columns', __( 'Columns', 'wee-builder' ), 3, 1, 6 ),
			$this->f_number( 'spacing', __( 'Column spacing', 'wee-builder' ), 10, 0, 300, 'px' ),
			$this->f_select(
				'pictureSize',
				__( 'Picture size', 'wee-builder' ),
				array(
					'auto'  => __( 'Auto', 'wee-builder' ),
					'fixed' => __( 'Fixed', 'wee-builder' ),
				),
				'auto'
			),
			$this->f_select(
				'hover',
				__( 'Hover effect', 'wee-builder' ),
				array(
					'none'    => __( 'None', 'wee-builder' ),
					'zoomin'  => __( 'Zoom In', 'wee-builder' ),
					'zoomout' => __( 'Zoom Out', 'wee-builder' ),
					'liftup'  => __( 'Lift Up', 'wee-builder' ),
				),
				'none'
			),
			$this->f_select(
				'lightboxText',
				__( 'Lightbox text', 'wee-builder' ),
				array(
					'inherit'           => __( 'Site default', 'wee-builder' ),
					'none'              => __( 'None', 'wee-builder' ),
					'titles'            => __( 'Titles', 'wee-builder' ),
					'captions'          => __( 'Captions', 'wee-builder' ),
					'title_and_caption' => __( 'Both', 'wee-builder' ),
				),
				'none'
			),
		);

		foreach ( $panel as $i => $field ) {
			if ( 'limit' === $field['key'] ) {
				$panel[ $i ]['help'] = __( '-1 shows all.', 'wee-builder' );
			}
		}

		return self::panel_layout( // wee-patch-1458
			$panel,
			array(
				__( 'Pictures', 'wee-builder' ) => array(
					'items' => array( 1, '' ),
				),
				__( 'Paging', 'wee-builder' ) => array(
					'limit' => array( 1, '' ),
					'pagination' => array( 1, '' ),
					'moreText' => array( 1, '' ),
				),
				__( 'Layout', 'wee-builder' ) => array(
					'layout' => array( 1, '' ),
					'pictureSize' => array( 1, '' ),
					'lightboxText' => array( 1, '' ),
				),
				__( 'Design', 'wee-builder' ) => array(
					'columns' => array( 1, '' ),
					'spacing' => array( 1, '' ),
					'hover' => array( 1, '' ),
				),
			)
		);
	}

	/**
	 * Patch 831: load the WeellooW lightbox for this page even when Options > Lightbox is off.
	 * Returns a <style> with the lightbox variables (empty when the global lightbox is on or WeeCore is missing).
	 */
	private static function lightbox(): string {
		static $done = false;

		if ( $done || isset( $_GET['wee-canvas'] ) || ! class_exists( '\\WeeCore\\Options\\Parity\\Lightbox' ) || ! class_exists( '\\WeeCore\\Options\\Store' ) || ! defined( 'WEE_CORE_FILE' ) ) {
			return '';
		}

		$done = true;
		$all  = \WeeCore\Options\Store::values();
		$v    = isset( $all['lightbox'] ) && is_array( $all['lightbox'] ) ? $all['lightbox'] : array();

		if ( isset( $v['enabled'] ) && '1' === (string) $v['enabled'] ) {
			return '';
		}

		$v['enabled']     = '1';
		$v['post_images'] = '0';
		$opts             = \WeeCore\Options\Parity\Lightbox::js( $v );

		wp_enqueue_script(
			'weelloow-lightbox',
			plugins_url( 'assets/lightbox.js', WEE_CORE_FILE ),
			array( 'weelloow-frontend' ),
			WEE_CORE_VERSION . '.' . (int) filemtime( WEE_CORE_PATH . 'assets/lightbox.js' ),
			array(
				'in_footer' => true,
				'strategy'  => 'defer',
			)
		);

		// Print late in the footer: the frontend script assigns window.weelloowOpts wholesale before that. lightbox.js is deferred, so it still sees this.
		$js = 'window.weelloowOpts=window.weelloowOpts||{};if(!window.weelloowOpts.lightbox||!window.weelloowOpts.lightbox.v3){window.weelloowOpts.lightbox=' . wp_json_encode( $opts ) . ';}';
		add_action(
			'wp_footer',
			static function () use ( $js ): void {
				echo '<script id="wee-gallery-lightbox-opts">' . $js . '</script>'; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
			},
			99
		);

		return '<style>' . \WeeCore\Options\Parity\Lightbox::css( $v ) . '</style>';
	}

	public function render( array $node, string $children_html ): string {
		$rows = $this->rows( $node, 'items', 100 );

		if ( array() === $rows ) {
			return '';
		}

		$limit = $this->int( $node, 'limit', -1, -1, 100 );
		$limit = 0 === $limit ? (int) get_option( 'posts_per_page', 10 ) : $limit;
		$text  = $this->pick( $node, 'lightboxText', array( 'inherit', 'none', 'titles', 'captions', 'title_and_caption' ) );
		$html  = '';
		$i     = 0;

		foreach ( $rows as $row ) {
			$image = isset( $row['image'] ) && is_array( $row['image'] ) ? $row['image'] : array();
			$id    = isset( $image['id'] ) && is_int( $image['id'] ) ? $image['id'] : 0;

			list( $src, $alt ) = $this->image_of( array( 'content' => array( 'i' => $image ) ), 'i', 'large' );

			if ( '' === $src ) {
				continue;
			}

			$full    = $id > 0 ? wp_get_attachment_image_url( $id, 'full' ) : '';
			$full    = is_string( $full ) && '' !== $full ? esc_url( $full ) : $src;
			$title   = in_array( $text, array( 'titles', 'title_and_caption' ), true ) ? $this->cell( $row, 'title' ) : '';
			$caption = in_array( $text, array( 'captions', 'title_and_caption' ), true ) ? $this->cell( $row, 'caption' ) : '';

			$html .= '<figure class="wee-gallery__item"' . ( $limit > 0 && $i >= $limit ? ' hidden' : '' ) . '>'
				. '<a class="wee-gallery__link" href="' . $full . '"' . ( '' !== $title ? ' title="' . esc_attr( $title ) . '"' : '' ) . '>'
				. '<img class="wee-gallery__img" src="' . $src . '" alt="' . esc_attr( '' !== $alt ? $alt : $this->cell( $row, 'title' ) ) . '" data-title="' . esc_attr( $this->cell( $row, 'title' ) ) . '" data-caption="' . esc_attr( $this->cell( $row, 'caption' ) ) . '" loading="lazy" decoding="async"></a>'
				. ( '' !== $caption ? '<figcaption class="wee-gallery__caption wee-sr-only">' . esc_html( $caption ) . '</figcaption>' : '' )
				. '</figure>';
			++$i;
		}

		if ( '' === $html ) {
			return '';
		}

		$lbx  = self::lightbox();
		$auto = 'infinite' === $this->string( $node, 'pagination' ) ? ' data-wee-infinite' : '';
		$more = $limit > 0 && $i > $limit
			? '<button type="button" class="wee-button wee-gallery__more"' . $auto . ' onclick="var g=this.previousElementSibling,h=g.querySelectorAll(\'.wee-gallery__item[hidden]\');for(var k=0;k<h.length&&k<' . $limit . ';k++){h[k].hidden=false}if(!g.querySelector(\'.wee-gallery__item[hidden]\')){this.remove()}">' . esc_html( $this->string( $node, 'moreText' ) ) . '</button>'
			: '';

		return '<div class="wee-gallery-wrap"><div class="wee-gallery gallery wee-gallery--' . $this->pick( $node, 'layout', array( 'grid', 'masonry' ) ) . ' wee-gallery--' . $this->pick( $node, 'pictureSize', array( 'auto', 'fixed' ) ) . ' wee-gallery--hover-' . $this->pick( $node, 'hover', array( 'none', 'zoomin', 'zoomout', 'liftup' ) ) . '" data-lb-text="' . $text . '" style="--wee-gal-cols:' . $this->int( $node, 'columns', 3, 1, 6 ) . ';--wee-gal-gap:' . $this->int( $node, 'spacing', 10, 0, 300 ) . 'px">'
			. $html . '</div>' . $more . '</div>' . $lbx;
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'columns', 'spacing', 'hover' );
	}
}
