<?php
/**
 * Icon element: an inline SVG from a fixed icon set,
 * `<span class="wee-icon"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" ...>...</svg></span>`.
 *
 * The SVG shapes come from the constant ICONS map below, never from user
 * input; an unknown slug renders an empty span. ICONS mirrors
 * src/editor/icons/lucide.js (the Jest test lucide.test.js keeps both in step).
 * Shapes are from Lucide (https://lucide.dev), ISC licence, see
 * LICENSE-lucide.txt in the plugin root.
 *
 * The size (px) becomes the node's font-size; the SVG is 1em square
 * (assets/frontend.css).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Elements\Element;

defined( 'ABSPATH' ) || exit;

final class Icon extends Element {

	/**
	 * Slug => inner SVG markup (geometry only).
	 *
	 * @var array<string,string>
	 */
	public const ICONS = array(
		'arrow-down'    => '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
		'arrow-down-to-line' => '<path d="M12 17V3"/><path d="m6 11 6 6 6-6"/><path d="M19 21H5"/>',
		'arrow-left'    => '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
		'arrow-right'   => '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
		'arrow-up'      => '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
		'calendar'      => '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
		'check'         => '<path d="M20 6 9 17l-5-5"/>',
		'chevron-down'  => '<path d="m6 9 6 6 6-6"/>',
		'chevron-left'  => '<path d="m15 18-6-6 6-6"/>',
		'book-open' => '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
		'chevron-right' => '<path d="m9 18 6-6-6-6"/>',
		'chevron-up'    => '<path d="m18 15-6-6-6 6"/>',
		'circle'        => '<circle cx="12" cy="12" r="10"/>',
		'clock'         => '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
		'code' => '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
		'copy' => '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
		'cpu' => '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/>',
		'discord' => '<path fill="currentColor" stroke="none" d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>',
		'download'      => '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
		'external-link' => '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
		'github' => '<path fill="currentColor" stroke="none" d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>',
		'globe' => '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
		'hard-drive' => '<line x1="22" x2="2" y1="12" y2="12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><line x1="6" x2="6.01" y1="16" y2="16"/><line x1="10" x2="10.01" y1="16" y2="16"/>',
		'heart'         => '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
		'home'          => '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
		'info'          => '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
		'layout-dashboard' => '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
		'layout-grid' => '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
		'mail'          => '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
		'map-pin'       => '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
		'menu'          => '<path d="M4 12h16"/><path d="M4 6h16"/><path d="M4 18h16"/>',
		'minus'         => '<path d="M5 12h14"/>',
		'plus'          => '<path d="M5 12h14"/><path d="M12 5v14"/>',
		'search'        => '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
		'square'        => '<rect width="18" height="18" x="3" y="3" rx="2"/>',
		'lattice'       => '<path d="M8 2.5v19M16 2.5v19M2.5 8h19M2.5 16h19"/><circle cx="12" cy="12" r="2.2"/>',
		'star'          => '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
		'terminal' => '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
		'user'          => '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
		'x'             => '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
	);

	/**
	 * Opening SVG tag shared by every icon.
	 */
	private const SVG_OPEN = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';

	public function type(): string {
		return 'icon';
	}

	public function label(): string {
		return __( 'Icon', 'wee-builder' );
	}

	public function category(): string {
		return 'media';
	}

	public function schema(): array {
		return array(
			array(
				'key'     => 'slug',
				'label'   => __( 'Icon', 'wee-builder' ),
				'type'    => 'icon',
				'default' => 'star',
			),
			array(
				'key'     => 'variant',
				'label'   => __( 'Style', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					'outline' => __( 'Outline', 'wee-builder' ),
					'solid'   => __( 'Solid', 'wee-builder' ),
					'duotone' => __( 'Duotone', 'wee-builder' ),
				),
				'default' => 'outline',
			),
			array(
				'key'     => 'size',
				'label'   => __( 'Size', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 8,
				'max'     => 512,
				'step'    => 1,
				'unit'    => 'px',
				'default' => 24,
			),
			array(
				'key'     => 'link',
				'label'   => __( 'Link', 'wee-builder' ),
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
		return array( 'spacing', 'color', 'align', 'icon' );
	}

	public function computed_style( array $node ): array {
		$size = $this->content( $node, 'size' );

		if ( ! is_int( $size ) || $size < 8 || $size > 512 ) {
			return array();
		}

		return array( 'desktop' => array( 'fontSize' => $size . 'px' ) );
	}

	public function render( array $node, string $children_html ): string {
		/* wee-patch-149 */
		$svg   = self::svg( $this->string( $node, 'slug' ) );
		$attrs = $this->link_attrs( $this->content( $node, 'link' ) );

		$variant = $this->string( $node, 'variant' );
		$class   = in_array( $variant, array( 'solid', 'duotone' ), true ) ? 'wee-icon wee-icon--' . $variant : 'wee-icon';

		return '<span class="' . $class . '">' . ( '' !== $attrs ? '<a' . $attrs . '>' . $svg . '</a>' : $svg ) . '</span>';
	}

	/**
	 * The full SVG for a slug ('' for an unknown slug). Shared by other
	 * elements (icon box, social icons).
	 */
	public static function svg( string $slug ): string {
		if ( isset( self::ICONS[ $slug ] ) ) {
			return self::SVG_OPEN . self::ICONS[ $slug ] . '</svg>';
		}

		if ( 0 === strpos( $slug, 'custom-' ) ) {
			return self::custom_svg( $slug ); // wee-patch-1318.
		}

		$d = self::fa_path( $slug );

		return null === $d ? '' : self::SVG_OPEN . '<path fill="currentColor" stroke="none" d="' . $d . '"/></svg>';
	}

	/**
	 * Known slug: the built-in set or a Font Awesome Free icon.
	 */
	public static function has( string $slug ): bool {
		// wee-patch-1318: a custom choice is kept even while its set is unavailable.
		return isset( self::ICONS[ $slug ] ) || 1 === preg_match( '/^custom-\d+-[a-z0-9_-]+$/', $slug ) || null !== self::fa_path( $slug );
	}

	/**
	 * An icon of an uploaded set (custom-<set>-<name>), fitted into the 24 x 24 box; '' when unknown.
	 */
	private static function custom_svg( string $slug ): string {
		if ( 1 !== preg_match( '/^custom-(\d+)-([a-z0-9_-]+)$/', $slug, $m ) ) {
			return '';
		}

		$icon = apply_filters( 'wee_builder_custom_icon', null, (int) $m[1], $m[2] );

		if ( ! is_array( $icon ) || empty( $icon['paths'] ) ) {
			return '';
		}

		$width = max( 1, (int) ( $icon['width'] ?? 1024 ) );
		$scale = 24 / max( $width, 1024 );
		$paths = '';

		foreach ( $icon['paths'] as $path ) {
			$paths .= '<path d="' . esc_attr( (string) $path ) . '"/>';
		}

		$move = sprintf( 'translate(%F %F) scale(%F)', ( 24 - $width * $scale ) / 2, ( 24 - 1024 * $scale ) / 2, $scale );

		return self::SVG_OPEN . '<g fill="currentColor" stroke="none" transform="' . $move . '">' . $paths . '</g></svg>';
	}

	/**
	 * Path data of a Font Awesome Free icon (fa-solid-heart), 24 x 24 box; null when unknown.
	 * Each style file is read once, on first use.
	 *
	 * @var array<string,array<string,string>>
	 */
	private static array $fa = array();

	private static function fa_path( string $slug ): ?string {
		if ( 1 !== preg_match( '/^fa-(solid|regular|brands)-([a-z0-9-]+)$/', $slug, $m ) ) {
			return null;
		}

		if ( ! isset( self::$fa[ $m[1] ] ) ) {
			$file = WEE_BUILDER_PATH . 'assets/icons/fontawesome-free-' . $m[1] . '.json';
			$raw  = is_readable( $file ) ? file_get_contents( $file ) : false; // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
			$json = false === $raw ? null : json_decode( $raw, true );
			self::$fa[ $m[1] ] = is_array( $json ) ? $json : array();
		}

		$d = self::$fa[ $m[1] ][ $m[2] ] ?? null;

		return is_string( $d ) && 1 === preg_match( '/^[MmLlHhVvCcSsQqTtAaZz0-9eE\s.\-]+$/', $d ) ? $d : null;
	}

	/**
	 * Wrap inner SVG geometry in the shared SVG tag.
	 *
	 * @param string $geometry Trusted inner markup (constant maps only).
	 */
	public static function wrap_svg( string $geometry ): string {
		return self::SVG_OPEN . $geometry . '</svg>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'variant' );
	}
}
