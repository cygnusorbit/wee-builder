<?php
/**
 * Per-element extras kept in `advanced.fx`: background media and custom CSS.
 *
 * Sections are declared here and can be extended with the
 * `wee_builder_node_feature_sections` filter (same array shape). The editor
 * builds its Advanced-tab controls from them, `sanitize()` cleans the saved
 * values, and `css()` / `inner()` print them. Add-ons can add output through
 * `wee_builder_node_feature_css` and `wee_builder_node_feature_html`.
 *
 * @package WeeBuilder
 */

declare( strict_types=1 );

namespace WeeBuilder\Model;

use WeeBuilder\Support\SafeUrl;

defined( 'ABSPATH' ) || exit;

/**
 * Node features.
 */
final class NodeFeatures {

	private const MAX_CSS = 8000;

	/**
	 * Section definitions: key => { label, fields: key => { label, type, options?, help?, default? } }.
	 *
	 * @return array<string,array<string,mixed>>
	 */
	public static function sections(): array {
		$sections = array(
			'media' => array(
				'label'  => __( 'Background media', 'wee-builder' ),
				'fields' => array(
					'bgImage'        => array(
						'label' => __( 'Background image', 'wee-builder' ),
						'type'  => 'image',
					),
					'bgSize'         => array(
						'label'   => __( 'Image size', 'wee-builder' ),
						'type'    => 'select',
						'options' => array( 'cover', 'contain', 'auto' ),
						'default' => 'cover',
					),
					'bgPosition'     => array(
						'label' => __( 'Image position', 'wee-builder' ),
						'type'  => 'text',
						'help'  => __( 'For example center, 50% 20%.', 'wee-builder' ),
					),
					'bgRepeat'       => array(
						'label'   => __( 'Image repeat', 'wee-builder' ),
						'type'    => 'select',
						'options' => array( 'no-repeat', 'repeat', 'repeat-x', 'repeat-y' ),
						'default' => 'no-repeat',
					),
					'bgFixed'        => array(
						'label' => __( 'Fixed (parallax look)', 'wee-builder' ),
						'type'  => 'toggle',
					),
					'bgVideo'        => array(
						'label' => __( 'Background video (MP4 or WebM URL)', 'wee-builder' ),
						'type'  => 'url',
						'help'  => __( 'Plays muted and looped. Layout elements only. Hidden when the visitor prefers reduced motion.', 'wee-builder' ),
					),
					'bgVideoPoster'  => array(
						'label' => __( 'Video poster image URL', 'wee-builder' ),
						'type'  => 'url',
					),
					'bgOverlay'      => array(
						'label' => __( 'Overlay color', 'wee-builder' ),
						'type'  => 'color',
						'help'  => __( 'Use rgba() for a see-through overlay. Layout elements only.', 'wee-builder' ),
					),
				),
			),
			'shape' => array(
				'label'  => __( 'Shape dividers', 'wee-builder' ),
				'fields' => array(
					'shapeTop'    => array(
						'label'   => __( 'Top shape', 'wee-builder' ),
						'type'    => 'select',
						'options' => array( 'wave', 'curve', 'tilt', 'triangle' ),
					),
					'shapeBottom' => array(
						'label'   => __( 'Bottom shape', 'wee-builder' ),
						'type'    => 'select',
						'options' => array( 'wave', 'curve', 'tilt', 'triangle' ),
					),
					'shapeColor'  => array(
						'label' => __( 'Shape color', 'wee-builder' ),
						'type'  => 'color',
						'help'  => __( 'Usually the color of the neighbouring section. Layout elements only.', 'wee-builder' ),
					),
					'shapeHeight' => array(
						'label'   => __( 'Shape height (px)', 'wee-builder' ),
						'type'    => 'number',
						'default' => 80,
					),
				),
			),
			'motion' => array(
				'label'  => __( 'Motion', 'wee-builder' ),
				'fields' => array(
					'animIn'       => array(
						'label'   => __( 'Entrance animation', 'wee-builder' ),
						'type'    => 'select',
						'options' => array( 'fade', 'fade-up', 'fade-down', 'fade-left', 'fade-right', 'zoom-in', 'blur-in' ),
						'help'    => __( 'Plays once when the element scrolls into view. Skipped when the visitor prefers reduced motion.', 'wee-builder' ),
					),
					'animDelay'    => array(
						'label'   => __( 'Delay (ms)', 'wee-builder' ),
						'type'    => 'number',
						'min'     => 0,
						'max'     => 3000,
						'default' => 0,
					),
					'animDuration' => array(
						'label'   => __( 'Duration (ms)', 'wee-builder' ),
						'type'    => 'number',
						'min'     => 100,
						'max'     => 3000,
						'default' => 700,
					),
					'animStagger'  => array(
						'label' => __( 'Stagger children (ms, 0 = off)', 'wee-builder' ),
						'type'  => 'number',
						'min'   => 0,
						'max'   => 1000,
						'help'  => __( 'Animates each direct child one after another instead of the whole element.', 'wee-builder' ),
					),
					'animRepeat'   => array(
						'label' => __( 'Replay every time it scrolls into view', 'wee-builder' ),
						'type'  => 'toggle',
					),
					'textReveal'   => array(
						'label'   => __( 'Text reveal', 'wee-builder' ),
						'type'    => 'select',
						'options' => array( 'words', 'chars', 'pull' ),
						'help'    => __( 'Slides each word or letter up. Pull out: the first letter appears alone, then leads one word out from behind it (wordmarks). For headings and text without inner markup.', 'wee-builder' ),
					),
					'hoverFx'      => array(
						'label'   => __( 'Hover effect', 'wee-builder' ),
						'type'    => 'select',
						'options' => array( 'lift', 'grow', 'glow', 'tilt' ),
					),
					'parallax'     => array(
						'label' => __( 'Parallax speed (-60 to 60)', 'wee-builder' ),
						'type'  => 'number',
						'min'   => -60,
						'max'   => 60,
						'help'  => __( 'Moves the element slower or faster than the page while it scrolls. Ignored when an entrance animation is set.', 'wee-builder' ),
					),
					'scrollSlide'  => array(
						'label' => __( 'Slide sideways on scroll (-100 to 100)', 'wee-builder' ),
						'type'  => 'number',
						'min'   => -100,
						'max'   => 100,
						'help'  => __( 'Slides the element to the right while the page scrolls down (a negative number slides it left). The number is how far it travels, as a percent of the screen width, while it crosses the screen. Ignored when an entrance animation is set.', 'wee-builder' ),
					),
				),
			),
			'shape' => array(
				'label'  => __( 'Shape dividers', 'wee-builder' ),
				'fields' => array(
					'shapeTop'    => array(
						'label'   => __( 'Top shape', 'wee-builder' ),
						'type'    => 'select',
						'options' => array( 'wave', 'curve', 'tilt', 'triangle' ),
					),
					'shapeBottom' => array(
						'label'   => __( 'Bottom shape', 'wee-builder' ),
						'type'    => 'select',
						'options' => array( 'wave', 'curve', 'tilt', 'triangle' ),
					),
					'shapeColor'  => array(
						'label' => __( 'Shape color', 'wee-builder' ),
						'type'  => 'color',
						'help'  => __( 'Usually the color of the neighbouring section. Layout elements only.', 'wee-builder' ),
					),
					'shapeHeight' => array(
						'label'   => __( 'Shape height (px)', 'wee-builder' ),
						'type'    => 'number',
						'default' => 80,
					),
				),
			),
			'css'   => array(
				'label'  => __( 'Custom CSS', 'wee-builder' ),
				'fields' => array(
					'customCss' => array(
						'label' => __( 'CSS for this element', 'wee-builder' ),
						'type'  => 'textarea',
						'help'  => __( 'Write selector { ... } to target this element. Only users who may post unfiltered HTML can save CSS.', 'wee-builder' ),
					),
				),
			),
		);

		$filtered = apply_filters( 'wee_builder_node_feature_sections', $sections );

		return is_array( $filtered ) ? $filtered : $sections;
	}

	/**
	 * Sections shaped for the editor config.
	 *
	 * @return array<int,array<string,mixed>>
	 */
	public static function editor_sections(): array {
		$out = array();

		foreach ( self::sections() as $key => $section ) {
			if ( ! is_array( $section ) || empty( $section['fields'] ) || ! is_array( $section['fields'] ) ) {
				continue;
			}

			$fields = array();

			foreach ( $section['fields'] as $field_key => $field ) {
				if ( ! is_array( $field ) || ! isset( $field['type'] ) ) {
					continue;
				}

				$fields[] = array_merge(
					$field,
					array(
						'key'   => (string) $field_key,
						'label' => isset( $field['label'] ) ? (string) $field['label'] : (string) $field_key,
						'tab'   => 'advanced',
					)
				);
			}

			$out[] = array(
				'key'    => (string) $key,
				'label'  => isset( $section['label'] ) ? (string) $section['label'] : (string) $key,
				'fields' => $fields,
			);
		}

		return $out;
	}

	/**
	 * Clean the saved values: only declared keys, each by its type.
	 *
	 * @param mixed     $raw       Raw `advanced.fx`.
	 * @param Sanitizer $sanitizer Sanitizer (URL and color rules).
	 * @return array<string,mixed>
	 */
	public static function sanitize( mixed $raw, Sanitizer $sanitizer ): array {
		if ( ! is_array( $raw ) ) {
			return array();
		}

		$out = array();

		foreach ( self::sections() as $section ) {
			if ( ! is_array( $section ) || empty( $section['fields'] ) || ! is_array( $section['fields'] ) ) {
				continue;
			}

			foreach ( $section['fields'] as $key => $field ) {
				$key = (string) $key;

				if ( ! array_key_exists( $key, $raw ) || ! is_array( $field ) ) {
					continue;
				}

				$value = self::clean_value( $key, $field, $raw[ $key ], $sanitizer );

				if ( null !== $value ) {
					$out[ $key ] = $value;
				}
			}
		}

		return $out;
	}

	/**
	 * One value by its field type; null drops it.
	 *
	 * @param string    $key       Field key.
	 * @param array     $field     Field definition.
	 * @param mixed     $value     Raw value.
	 * @param Sanitizer $sanitizer Sanitizer.
	 * @return mixed
	 */
	private static function clean_value( string $key, array $field, mixed $value, Sanitizer $sanitizer ): mixed {
		switch ( (string) $field['type'] ) {
			case 'toggle':
				return true === $value || 1 === $value || '1' === $value || 'true' === $value ? true : null;

			case 'select':
				$options = isset( $field['options'] ) && is_array( $field['options'] ) ? array_map( 'strval', array_values( $field['options'] ) ) : array();

				return is_string( $value ) && in_array( $value, $options, true ) ? $value : null;

			case 'color':
				$color = $sanitizer->color( $value );

				return null === $color || '' === $color ? null : $color;

			case 'number':
				$min = isset( $field['min'] ) && is_numeric( $field['min'] ) ? (float) $field['min'] : 10.0;
				$max = isset( $field['max'] ) && is_numeric( $field['max'] ) ? (float) $field['max'] : 400.0;

				return is_numeric( $value ) && (float) $value >= $min && (float) $value <= $max ? (int) round( (float) $value ) : null;

			case 'number':
				return is_numeric( $value ) && (float) $value >= 10 && (float) $value <= 400 ? (int) round( (float) $value ) : null;

			case 'url':
				$url = is_string( $value ) ? $sanitizer->url( $value ) : '';

				return '' === $url ? null : $url;

			case 'image':
				if ( ! is_array( $value ) ) {
					return null;
				}

				$url = isset( $value['url'] ) && is_string( $value['url'] ) ? $sanitizer->url( $value['url'] ) : '';
				$id  = isset( $value['id'] ) && is_numeric( $value['id'] ) ? max( 0, (int) $value['id'] ) : 0;

				return '' === $url ? null : array(
					'id'  => $id,
					'url' => $url,
					'alt' => '',
				);

			case 'textarea':
				return 'customCss' === $key ? self::clean_css( $value ) : self::clean_text( $value, 2000 );

			default:
				return 'bgPosition' === $key ? self::clean_position( $value ) : self::clean_text( $value, 200 );
		}
	}

	/**
	 * Plain text, trimmed and capped; null when empty.
	 *
	 * @param mixed $value Raw.
	 * @param int   $max   Max characters.
	 */
	private static function clean_text( mixed $value, int $max ): ?string {
		if ( ! is_string( $value ) ) {
			return null;
		}

		$text = trim( sanitize_text_field( $value ) );
		$text = function_exists( 'mb_substr' ) ? mb_substr( $text, 0, $max ) : substr( $text, 0, $max );

		return '' === $text ? null : $text;
	}

	/**
	 * A CSS background-position value: letters, digits, %, ., spaces, minus.
	 *
	 * @param mixed $value Raw.
	 */
	private static function clean_position( mixed $value ): ?string {
		if ( ! is_string( $value ) ) {
			return null;
		}

		$value = trim( $value );

		return 1 === preg_match( '/\A[a-zA-Z0-9%.\s-]{1,40}\z/', $value ) ? $value : null;
	}

	/**
	 * Custom CSS: users with unfiltered_html only; balanced braces; no script vectors.
	 *
	 * @param mixed $value Raw.
	 */
	private static function clean_css( mixed $value ): ?string {
		if ( ! is_string( $value ) || ! current_user_can( 'unfiltered_html' ) ) {
			return null;
		}

		$css = trim( str_replace( "\0", '', $value ) );

		if ( '' === $css || strlen( $css ) > self::MAX_CSS || str_contains( $css, '<' ) ) {
			return null;
		}

		if ( 1 === preg_match( '/@import|expression\s*\(|javascript\s*:|behaviou?r\s*:|-moz-binding|url\s*\(\s*[\'"]?\s*(?:data:text|javascript:|vbscript:)/i', $css ) ) {
			return null;
		}

		if ( substr_count( $css, '{' ) !== substr_count( $css, '}' ) ) {
			return null;
		}

		return $css;
	}

	/**
	 * Is the element a layout element (can hold the video / overlay layer)?
	 *
	 * @param array<string,mixed> $fx Cleaned values.
	 */
	private static function has_layer( array $fx ): bool {
		return ! empty( $fx['bgVideo'] ) || ! empty( $fx['bgOverlay'] ) || self::has_shape( $fx );
	}

	/**
	 * Is a shape divider set on either edge?
	 *
	 * @param array<string,mixed> $fx Cleaned values.
	 */
	private static function has_shape( array $fx ): bool {
		return ! empty( $fx['shapeTop'] ) || ! empty( $fx['shapeBottom'] );
	}

	/**
	 * SVG path of a shape on a 1200 x 120 canvas, drawn for the bottom edge.
	 *
	 * @var array<string,string>
	 */
	private const SHAPES = array(
		'wave'     => 'M0,60 C150,100 350,0 600,50 C850,100 1050,10 1200,60 L1200,120 L0,120 Z',
		'curve'    => 'M0,0 C300,120 900,120 1200,0 L1200,120 L0,120 Z',
		'tilt'     => 'M0,120 L1200,0 L1200,120 Z',
		'triangle' => 'M0,120 L600,10 L1200,120 Z',
	);

	/**
	 * CSS for one node.
	 *
	 * @param string              $selector Node selector.
	 * @param array<string,mixed> $fx       Cleaned values.
	 * @param bool                $layout   True when the element can hold children.
	 */
	public static function css( string $selector, array $fx, bool $layout ): string {
		if ( array() === $fx ) {
			return '';
		}

		$css  = '';
		$rule = array();

		if ( isset( $fx['bgImage']['url'] ) && '' !== $fx['bgImage']['url'] ) {
			$url    = str_replace( array( '\\', '"', "\n", "\r" ), array( '%5C', '%22', '', '' ), (string) $fx['bgImage']['url'] );
			$rule[] = 'background-image:url("' . $url . '")';
			$rule[] = 'background-size:' . ( $fx['bgSize'] ?? 'cover' );
			$rule[] = 'background-position:' . ( $fx['bgPosition'] ?? 'center' );
			$rule[] = 'background-repeat:' . ( $fx['bgRepeat'] ?? 'no-repeat' );

			if ( ! empty( $fx['bgFixed'] ) ) {
				$rule[] = 'background-attachment:fixed';
			}
		}

		if ( array() !== $rule ) {
			$css .= $selector . '{' . implode( ';', $rule ) . '}';
		}

		if ( $layout && self::has_layer( $fx ) ) {
			// Zero specificity: a position set in the Style tab still wins.
			$css .= ':where(' . $selector . '){position:relative;isolation:isolate}';
			$css .= $selector . '>.wee-bg{position:absolute;top:0;right:0;bottom:0;left:0;z-index:-1;overflow:hidden;pointer-events:none}';
			$css .= $selector . '>.wee-bg video{width:100%;height:100%;object-fit:cover}';

			if ( ! empty( $fx['bgOverlay'] ) ) {
				$css .= $selector . '>.wee-bg .wee-bg__ov{position:absolute;top:0;right:0;bottom:0;left:0;background:' . $fx['bgOverlay'] . '}';
			}

			if ( ! empty( $fx['bgVideo'] ) ) {
				$css .= '@media (prefers-reduced-motion:reduce){' . $selector . '>.wee-bg video{display:none}}';
			}
		}

		if ( $layout && self::has_shape( $fx ) ) {
			$height = isset( $fx['shapeHeight'] ) ? (int) $fx['shapeHeight'] : 80;
			$css   .= $selector . '>.wee-shape{position:absolute;left:0;width:100%;line-height:0;overflow:hidden;pointer-events:none;z-index:0;height:' . $height . 'px}';
			$css   .= $selector . '>.wee-shape svg{display:block;width:100%;height:100%}';
			$css   .= $selector . '>.wee-shape--top{top:0;transform:scaleY(-1)}';
			$css   .= $selector . '>.wee-shape--bottom{bottom:0}';
		}

		if ( ! empty( $fx['customCss'] ) && is_string( $fx['customCss'] ) ) {
			$css .= (string) preg_replace( '/\bselector\b/', $selector, $fx['customCss'] );
		}

		$filtered = apply_filters( 'wee_builder_node_feature_css', $css, $selector, $fx );

		return is_string( $filtered ) ? $filtered : $css;
	}

	/**
	 * Does the element have any motion setting?
	 *
	 * @param array<string,mixed> $fx Cleaned values.
	 */
	private static function has_motion( array $fx ): bool {
		return ! empty( $fx['animIn'] ) || ! empty( $fx['textReveal'] ) || ! empty( $fx['hoverFx'] ) || ! empty( $fx['parallax'] ) || ! empty( $fx['scrollSlide'] );
	}

	/**
	 * Front-end script handles a node's features need.
	 *
	 * @param array<string,mixed> $fx Cleaned values.
	 * @return array<int,string>
	 */
	public static function scripts( array $fx ): array {
		return self::has_motion( $fx ) ? array( \WeeBuilder\Assets::MOTION ) : array();
	}

	/**
	 * Add the motion data attributes and hover class to the node's opening tag.
	 *
	 * @param string              $html Node HTML.
	 * @param array<string,mixed> $fx   Cleaned values.
	 */
	private static function apply_motion( string $html, array $fx ): string {
		if ( ! self::has_motion( $fx ) || 1 !== preg_match( '/\A<[a-zA-Z][^>]*>/', $html, $m ) ) {
			return $html;
		}

		$attrs = '';
		$class = '';

		if ( ! empty( $fx['animIn'] ) ) {
			$attrs .= ' data-wee-anim="' . esc_attr( (string) $fx['animIn'] ) . '"';
			$attrs .= ' data-wee-delay="' . (int) ( $fx['animDelay'] ?? 0 ) . '"';
			$attrs .= ' data-wee-dur="' . (int) ( $fx['animDuration'] ?? 700 ) . '"';

			if ( ! empty( $fx['animStagger'] ) ) {
				$attrs .= ' data-wee-stagger="' . (int) $fx['animStagger'] . '"';
			}

			if ( ! empty( $fx['animRepeat'] ) ) {
				$attrs .= ' data-wee-repeat="1"';
			}
		}

		if ( ! empty( $fx['textReveal'] ) ) {
			$attrs .= ' data-wee-reveal="' . esc_attr( (string) $fx['textReveal'] ) . '"';
			$attrs .= empty( $fx['animIn'] ) ? ' data-wee-delay="' . (int) ( $fx['animDelay'] ?? 0 ) . '"' : '';
		}

		if ( ! empty( $fx['hoverFx'] ) ) {
			$class = ' wee-hover-' . preg_replace( '/[^a-z]/', '', (string) $fx['hoverFx'] );
		}

		if ( ! empty( $fx['parallax'] ) ) {
			$attrs .= ' data-wee-parallax="' . (int) $fx['parallax'] . '"';
		}

		if ( ! empty( $fx['scrollSlide'] ) ) {
			$attrs .= ' data-wee-slide="' . max( -100, min( 100, (int) $fx['scrollSlide'] ) ) . '"';
		}

		$tag = $m[0];

		if ( '' !== $class ) {
			$tag = 1 === preg_match( '/ class="/', $tag ) ? preg_replace( '/ class="/', ' class="' . ltrim( $class ) . ' ', $tag, 1 ) : preg_replace( '/>\z/', ' class="' . ltrim( $class ) . '">', $tag, 1 );
		}

		$tag = (string) preg_replace( '/(\/?)>\z/', $attrs . '$1>', (string) $tag, 1 );

		return $tag . substr( $html, strlen( $m[0] ) );
	}

	/**
	 * Put the video / overlay layer right after the node's opening tag.
	 *
	 * @param string              $html   Node HTML (already augmented).
	 * @param array<string,mixed> $fx     Cleaned values.
	 * @param bool                $layout True when the element can hold children.
	 */
	public static function inject( string $html, array $fx, bool $layout ): string {
		$html = self::apply_motion( $html, $fx );

		if ( ! $layout || ! self::has_layer( $fx ) || 1 !== preg_match( '/\A<[a-zA-Z][^>]*>/', $html, $m ) ) {
			return $html;
		}

		$layer = '<div class="wee-bg" aria-hidden="true">';

		if ( ! empty( $fx['bgVideo'] ) ) {
			$poster = ! empty( $fx['bgVideoPoster'] ) ? ' poster="' . esc_url( (string) $fx['bgVideoPoster'] ) . '"' : '';
			$layer .= '<video muted autoplay loop playsinline preload="metadata"' . $poster . ' src="' . esc_url( (string) $fx['bgVideo'] ) . '"></video>';
		}

		if ( ! empty( $fx['bgOverlay'] ) ) {
			$layer .= '<span class="wee-bg__ov"></span>';
		}

		$layer .= '</div>';

		foreach ( array( 'top' => 'shapeTop', 'bottom' => 'shapeBottom' ) as $edge => $key ) {
			if ( empty( $fx[ $key ] ) || ! isset( self::SHAPES[ $fx[ $key ] ] ) ) {
				continue;
			}

			$fill   = ! empty( $fx['shapeColor'] ) ? (string) $fx['shapeColor'] : '#ffffff';
			$layer .= '<div class="wee-shape wee-shape--' . $edge . '" aria-hidden="true"><svg viewBox="0 0 1200 120" preserveAspectRatio="none" focusable="false"><path d="' . self::SHAPES[ $fx[ $key ] ] . '" fill="' . esc_attr( $fill ) . '"/></svg></div>';
		}

		$filtered = apply_filters( 'wee_builder_node_feature_html', $layer, $fx );
		$layer    = is_string( $filtered ) ? $filtered : $layer;

		return $m[0] . $layer . substr( $html, strlen( $m[0] ) );
	}
}
