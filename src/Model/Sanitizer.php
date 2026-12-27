<?php
/**
 * Sanitizer: cleans one node's `content`, `style` and `advanced` on input.
 *
 * - content: only the element's schema keys survive; every value is checked
 *   by its field type (text, textarea, richtext, select, toggle, number, url,
 *   image, icon, color, link); an invalid value falls back to the field's
 *   default. Missing keys get the default, so stored content is complete.
 *   A repeater value is a list of items, each cleaned through the field's
 *   `item_schema` the same way (unknown keys dropped, missing keys
 *   defaulted); at most `max` items (default 20, never above 100), padded
 *   with default items up to `min`. Repeaters do not nest.
 * - style: `{desktop|tablet|mobile: {prop: value}}`. A property is kept only
 *   when Style\Compiler accepts it on its own (same whitelist and value
 *   rules; the Compiler itself is not changed). Box values keep only the
 *   sides the Compiler accepts.
 * - advanced: hideOn is a subset of desktop/tablet/mobile (in that order),
 *   cssId keeps [A-Za-z0-9_-] (max 64), cssClass is sanitize_html_class()
 *   tokens (max 20).
 *
 * Output is escaped again when rendered; this class is the input side.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Model;

use WeeBuilder\Elements\Core\Icon;
use WeeBuilder\Elements\Element;
use WeeBuilder\Style\Compiler;
use WeeBuilder\Support\RichText;
use WeeBuilder\Support\SafeUrl;

defined( 'ABSPATH' ) || exit;

final class Sanitizer {

	/**
	 * Inline tags allowed in richtext (wp_kses allow-list).
	 *
	 * @var array<string,array<string,bool>>
	 */
	public const RICHTEXT_TAGS = array(
		'a'      => array(
			'href'   => true,
			'target' => true,
			'rel'    => true,
		),
		'strong' => array(),
		'em'     => array(),
		'b'      => array(),
		'i'      => array(),
		'u'      => array(),
		's'      => array(),
		'sub'    => array(),
		'sup'    => array(),
		'br'     => array(),
		'span'   => array(
			'class' => true,
			'style' => true, // wee-patch-1304: reduced to a hex text colour (Support\RichText).
		),
	);

	/**
	 * Devices, in output order.
	 *
	 * @var string[]
	 */
	public const DEVICES = array( 'desktop', 'tablet', 'mobile' );

	/**
	 * Interaction states kept in `style` next to the devices.
	 *
	 * @var string[]
	 */
	public const STATES = array( 'hover', 'focus', 'active', 'slide' );

	/**
	 * Allowed link rel tokens.
	 *
	 * @var string[]
	 */
	private const REL_TOKENS = array( 'nofollow', 'noopener', 'noreferrer', 'sponsored', 'ugc' );

	/**
	 * Longest stored string (bytes) for text-like fields.
	 */
	private const MAX_TEXT = 20000;

	/**
	 * Longest URL (bytes).
	 */
	private const MAX_URL = 2048;

	/**
	 * Selector used only to ask the Compiler whether a value is accepted.
	 */
	private const PROBE = '.wee-probe';

	/**
	 * Clean content against an element schema.
	 *
	 * @param Element $element Element.
	 * @param mixed   $content Raw content.
	 * @return array<string,mixed>
	 */
	public function content( Element $element, mixed $content ): array {
		$content  = is_array( $content ) ? $content : array();
		$out      = array();
		$defaults = $element->content_defaults();

		foreach ( $element->field_schema() as $field ) {
			if ( ! isset( $field['key'], $field['type'] ) || ! is_string( $field['key'] ) ) {
				continue;
			}

			$key     = $field['key'];
			$default = array_key_exists( $key, $defaults ) ? $defaults[ $key ] : ( $field['default'] ?? null );

			$out[ $key ] = array_key_exists( $key, $content )
				? $this->field( $field, $content[ $key ], $default )
				: $default;
		}

		return $out;
	}

	/**
	 * Clean one value by field type; invalid values become $default.
	 *
	 * @param array<string,mixed> $field   Schema field.
	 * @param mixed               $value   Raw value.
	 * @param mixed               $default Default.
	 * @return mixed
	 */
	public function field( array $field, mixed $value, mixed $default = null ): mixed {
		switch ( $field['type'] ) {
			case 'text':
				return is_string( $value ) ? sanitize_text_field( $this->cap( $value ) ) : $default;

			case 'textarea':
				return is_string( $value ) ? sanitize_textarea_field( $this->cap( $value ) ) : $default;

			case 'richtext':
				return is_string( $value ) ? $this->richtext( $value ) : $default;

			case 'select':
				$options = isset( $field['options'] ) && is_array( $field['options'] ) ? $field['options'] : array();
				if ( ( is_string( $value ) || is_int( $value ) ) && array_key_exists( (string) $value, $options ) ) {
					return (string) $value;
				}
				return $default;

			case 'toggle':
				return $this->toggle( $value, $default );

			case 'number':
				return $this->number( $field, $value, $default );

			case 'url':
				return is_string( $value ) ? $this->url( $value ) : $default;

			case 'image':
				return $this->image( $value, $default );

			case 'icon':
				return is_string( $value ) && Icon::has( $value ) ? $value : $default;

			case 'color':
				return $this->color( $value ) ?? $default;

			case 'dimension': // wee-patch-1440: CSS text inside a repeater; the element whitelists it on output.
			case 'sides':
			case 'font':
				return is_string( $value ) ? sanitize_text_field( $this->cap( $value ) ) : $default;

			case 'link':
				return $this->link( $value, $default );

			case 'repeater':
				return $this->repeater( $field, $value, $default );

			case 'widget': // wee-patch-880: an add-on field widget keeps its value as a string (for example JSON).
				return is_string( $value ) ? sanitize_textarea_field( $this->cap( $value ) ) : $default;
		}

		return $default;
	}

	/**
	 * Default largest number of repeater items.
	 */
	public const REPEATER_MAX = 20;

	/**
	 * Hard cap on repeater items, whatever the schema says.
	 */
	private const REPEATER_HARD_MAX = 100;

	/**
	 * A repeater value: a list of items cleaned through `item_schema`.
	 *
	 * A non-list value gives the default (cleaned the same way). Items that
	 * are not objects are dropped; the list is cut at `max` and padded with
	 * default items up to `min`.
	 *
	 * @param array<string,mixed> $field   Repeater field.
	 * @param mixed               $value   Raw value.
	 * @param mixed               $default Default.
	 * @return array<int,array<string,mixed>>
	 */
	public function repeater( array $field, mixed $value, mixed $default = null ): array {
		$schema = self::item_schema( $field );
		$limits = self::repeater_limits( $field );

		if ( ! is_array( $value ) || ! array_is_list( $value ) ) {
			$value = is_array( $default ) && array_is_list( $default ) ? $default : array();
		}

		$out = array();

		foreach ( $value as $item ) {
			if ( count( $out ) >= $limits['max'] ) {
				break;
			}
			if ( is_array( $item ) && ( array() === $item || ! array_is_list( $item ) ) ) {
				$out[] = $this->item( $schema, $item );
			}
		}

		while ( count( $out ) < $limits['min'] ) {
			$out[] = $this->item( $schema, array() );
		}

		return $out;
	}

	/**
	 * A repeater's item fields (nested repeaters and malformed fields removed).
	 *
	 * @param array<string,mixed> $field Repeater field.
	 * @return array<int,array<string,mixed>>
	 */
	public static function item_schema( array $field ): array {
		$out = array();

		foreach ( isset( $field['item_schema'] ) && is_array( $field['item_schema'] ) ? $field['item_schema'] : array() as $item_field ) {
			if ( is_array( $item_field ) && isset( $item_field['key'], $item_field['type'] ) && is_string( $item_field['key'] ) && 'repeater' !== $item_field['type'] ) {
				$out[] = $item_field;
			}
		}

		return $out;
	}

	/**
	 * `{min, max}` of a repeater: 0 <= min <= max <= 100, max defaults to 20.
	 *
	 * @param array<string,mixed> $field Repeater field.
	 * @return array{min:int,max:int}
	 */
	public static function repeater_limits( array $field ): array {
		$max = isset( $field['max'] ) && is_int( $field['max'] ) ? $field['max'] : self::REPEATER_MAX;
		$max = max( 0, min( self::REPEATER_HARD_MAX, $max ) );
		$min = isset( $field['min'] ) && is_int( $field['min'] ) ? max( 0, $field['min'] ) : 0;

		return array(
			'min' => min( $min, $max ),
			'max' => $max,
		);
	}

	/**
	 * One repeater item through its fields.
	 *
	 * @param array<int,array<string,mixed>> $schema Item fields.
	 * @param array<mixed>                   $item   Raw item.
	 * @return array<string,mixed>
	 */
	private function item( array $schema, array $item ): array {
		$out = array();

		foreach ( $schema as $item_field ) {
			$key         = $item_field['key'];
			$default     = $item_field['default'] ?? null;
			$out[ $key ] = array_key_exists( $key, $item ) ? $this->field( $item_field, $item[ $key ], $default ) : $default;
		}

		return $out;
	}

	/**
	 * Rich text through wp_kses with the inline allow-list and safe schemes;
	 * a rejected href is removed, never kept as a cut-down remainder
	 * (Support\RichText).
	 */
	public function richtext( string $html ): string {
		return RichText::kses( $this->cap( $html ) );
	}

	/**
	 * A safe URL or ''.
	 */
	public function url( string $url ): string {
		if ( strlen( $url ) > self::MAX_URL ) {
			return '';
		}

		return SafeUrl::clean( $url );
	}

	/**
	 * A CSS color: #hex (3, 4, 6, 8 digits), rgb()/rgba()/hsl()/hsla() with
	 * numbers only, var(--wee-*) or var(--wp--preset--*), or a named color
	 * (letters only). Null when invalid.
	 *
	 * @param mixed $value Raw value.
	 */
	public function color( mixed $value ): ?string {
		if ( ! is_string( $value ) ) {
			return null;
		}

		$value    = trim( $value );
		$patterns = array(
			'/\A#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\z/',
			'/\A(?:rgb|rgba|hsl|hsla)\(\s*[0-9.%,\s\/deg+-]{1,60}\)\z/i',
			'/\Avar\(--wee-[a-z0-9-]{1,60}\)\z/',
			'/\Avar\(--wp--preset--[a-z0-9-]{1,80}\)\z/',
			'/\A[a-zA-Z]{3,30}\z/',
		);

		foreach ( $patterns as $pattern ) {
			if ( 1 === preg_match( $pattern, $value ) ) {
				return $value;
			}
		}

		return null;
	}

	/**
	 * Clean a style value: keep what the Compiler accepts, per property.
	 *
	 * @param mixed $style Raw style.
	 * @return array<string,array<string,mixed>>
	 */
	public function style( mixed $style ): array {
		if ( ! is_array( $style ) ) {
			return array();
		}

		$out = array();

		foreach ( array_merge( self::DEVICES, self::STATES ) as $device ) {
			if ( ! isset( $style[ $device ] ) || ! is_array( $style[ $device ] ) ) {
				continue;
			}

			$props = array();

			foreach ( $style[ $device ] as $key => $value ) {
				if ( ! is_string( $key ) ) {
					continue;
				}

				if ( is_array( $value ) ) {
					$box = $this->box( $key, $value );
					if ( array() !== $box ) {
						$props[ $key ] = $box;
					}
					continue;
				}

				if ( $this->accepted( $key, $value ) ) {
					$props[ $key ] = is_string( $value ) ? trim( $value, " \t\n\r\f\v" ) : $value;
				}
			}

			if ( array() !== $props ) {
				$out[ $device ] = $props;
			}
		}

		return $out;
	}

	/**
	 * Clean the advanced settings.
	 *
	 * @param mixed $advanced Raw value.
	 * @return array{hideOn:string[],cssId:string,cssClass:string,dynamic?:array}
	 */
	public function advanced( mixed $advanced ): array {
		$advanced = is_array( $advanced ) ? $advanced : array();
		$hide     = isset( $advanced['hideOn'] ) && is_array( $advanced['hideOn'] ) ? $advanced['hideOn'] : array();
		$hide_on  = array();

		foreach ( self::DEVICES as $device ) {
			if ( in_array( $device, $hide, true ) ) {
				$hide_on[] = $device;
			}
		}

		$out = array(
			'hideOn'   => $hide_on,
			'cssId'    => self::css_id( $advanced['cssId'] ?? '' ),
			'cssClass' => implode( ' ', self::css_classes( $advanced['cssClass'] ?? '' ) ),
		);

		// wee-patch-1361: the element's own line in the section rail.
		if ( ! empty( $advanced['railShow'] ) ) {
			$out['railShow'] = true;
		}

		$label = is_string( $advanced['railLabel'] ?? null ) ? sanitize_text_field( $advanced['railLabel'] ) : '';

		if ( '' !== $label ) {
			$out['railLabel'] = mb_substr( $label, 0, 40 );
		}

		$dynamic = self::dynamic( $advanced['dynamic'] ?? array() );

		if ( array() !== $dynamic ) {
			$out['dynamic'] = $dynamic;
		}

		$layers_off = self::layers_off( $advanced['layersOff'] ?? array() );

		if ( array() !== $layers_off ) {
			$out['layersOff'] = $layers_off;
		}

		$fx = NodeFeatures::sanitize( $advanced['fx'] ?? array(), $this );

		if ( array() !== $fx ) {
			$out['fx'] = $fx;
		}

		$fx_off = Interactions::sanitize_fx_off( $advanced['fxOff'] ?? array() ); // wee-patch-314.

		if ( array() !== $fx_off ) {
			$out['fxOff'] = $fx_off;
		}

		$interactions = Interactions::sanitize( $advanced['interactions'] ?? array() );

		if ( array() !== $interactions ) {
			$out['interactions'] = $interactions;
		}

		return $out;
	}

	/**
	 * Swaps each vetted `url(...)` (same rule as Compiler::SAFE_BG_URL) for a plain token so
	 * the character checks can run; an unvetted url() stays and is rejected by them.
	 *
	 * @param string               $value Trimmed layer.
	 * @param array<string,string> $urls  Receives token => url(...).
	 * @return string
	 */
	private static function protect_bg_urls( string $value, array &$urls ): string {
		$out = preg_replace_callback(
			'/url\(([^()]*)\)/i',
			static function ( array $m ) use ( &$urls ): string {
				$inner = trim( $m[1], " \t" );

				if ( strlen( $inner ) > Compiler::MAX_BG_URL || false !== strpos( $inner, '/*' ) || 1 !== preg_match( Compiler::SAFE_BG_URL, $inner ) ) {
					return $m[0];
				}

				$token          = 'weeurl' . count( $urls ) . 'x';
				$urls[ $token ] = 'url(' . $inner . ')';

				return $token;
			},
			$value
		);

		return null === $out ? $value : $out;
	}

	/**
	 * Hidden style layers: `{ "<device>:<prop>": [ { i, v } ] }`. Editor state only: the
	 * CSS value holds the visible layers, and these are put back into it by the editor
	 * when a layer is shown again (and then pass the compiler's own value checks).
	 * Up to 24 keys, 12 layers each, 200 characters per layer; a layer with a forbidden
	 * character or word, or unbalanced parentheses, is dropped.
	 *
	 * @param mixed $raw Raw value.
	 * @return array<string,array<int,array{i:int,v:string}>>
	 */
	public static function layers_off( mixed $raw ): array {
		if ( ! is_array( $raw ) ) {
			return array();
		}

		$out = array();

		foreach ( $raw as $key => $items ) {
			if ( count( $out ) >= 24 ) {
				break;
			}

			if ( ! is_string( $key ) || 1 !== preg_match( '/\A[a-z]{3,7}:[A-Za-z]{1,30}\z/', $key ) || ! is_array( $items ) ) {
				continue;
			}

			$clean = array();

			foreach ( $items as $item ) {
				if ( count( $clean ) >= 12 ) {
					break;
				}

				if ( ! is_array( $item ) || ! isset( $item['i'], $item['v'] ) || ! is_int( $item['i'] ) || ! is_string( $item['v'] ) ) {
					continue;
				}

				$value = trim( $item['v'] );

				// A hidden background overlay may be an image: vetted url() only, same rule as the compiler.
				$is_bg = '' !== $key && substr( $key, -16 ) === ':backgroundImage';
				$max   = $is_bg ? 2100 : 200;

				if ( $item['i'] < 0 || $item['i'] > 50 || '' === $value || strlen( $value ) > $max ) {
					continue;
				}

				$urls = array();

				if ( $is_bg ) {
					$value = self::protect_bg_urls( $value, $urls );
				}

				if ( 1 === preg_match( '/[\x00-\x1F\x7F;{}<>\\\\"\'\[\]]|\/\*|url\(|expression\(|@import/i', $value ) ) {
					continue;
				}

				if ( substr_count( $value, '(' ) !== substr_count( $value, ')' ) ) {
					continue;
				}

				if ( array() !== $urls ) {
					$value = strtr( $value, $urls );
				}

				$clean[] = array(
					'i' => $item['i'],
					'v' => $value,
				);
			}

			if ( array() !== $clean ) {
				$out[ $key ] = $clean;
			}
		}

		return $out;
	}

	/**
	 * Dynamic bindings: `{ fieldKey: { tag, args } }`, at most 12 fields. The
	 * tag is a lowercase slug, args are up to 6 short text values. Whether a
	 * tag exists is decided at render time (an add-on registers the tags), so
	 * a binding survives the add-on being switched off.
	 *
	 * @param mixed $raw Raw value.
	 * @return array<string,array{tag:string,args:array<string,string>}>
	 */
	public static function dynamic( mixed $raw ): array {
		if ( ! is_array( $raw ) ) {
			return array();
		}

		$out = array();

		foreach ( $raw as $key => $binding ) {
			if ( count( $out ) >= 12 ) {
				break;
			}

			if ( ! is_string( $key ) || 1 !== preg_match( '/\A[A-Za-z][A-Za-z0-9_]{0,40}\z/', $key ) || ! is_array( $binding ) ) {
				continue;
			}

			$tag = $binding['tag'] ?? '';

			if ( ! is_string( $tag ) || 1 !== preg_match( '/\A[a-z0-9_-]{1,40}\z/', $tag ) ) {
				continue;
			}

			$args = array();

			if ( isset( $binding['args'] ) && is_array( $binding['args'] ) ) {
				foreach ( $binding['args'] as $name => $value ) {
					if ( count( $args ) >= 6 ) {
						break;
					}

					if ( is_string( $name ) && 1 === preg_match( '/\A[a-z][a-z0-9_]{0,30}\z/', $name ) && ( is_string( $value ) || is_int( $value ) ) ) {
						$text          = (string) $value;
						$args[ $name ] = substr( sanitize_text_field( $text ), 0, 200 );

						// A prefix, suffix or separator may start or end with a space ("Explore ", " · "): sanitize_text_field trims it, so put one back.
						if ( in_array( $name, array( 'before', 'after', 'separator' ), true ) && '' !== $text ) {
							$args[ $name ] = '' === $args[ $name ] ? ' ' : ( 1 === preg_match( '/\A\s/', $text ) ? ' ' : '' ) . $args[ $name ] . ( 1 === preg_match( '/\s\z/', $text ) ? ' ' : '' );
						}
					}
				}
			}

			$out[ $key ] = array(
				'tag'  => $tag,
				'args' => $args,
			);
		}

		return $out;
	}

	/**
	 * Keep [A-Za-z0-9_-], at most 64 characters.
	 *
	 * @param mixed $raw Raw id.
	 */
	public static function css_id( mixed $raw ): string {
		if ( ! is_string( $raw ) ) {
			return '';
		}

		return substr( (string) preg_replace( '/[^A-Za-z0-9_-]/', '', $raw ), 0, 64 );
	}

	/**
	 * Class tokens through sanitize_html_class, unique, at most 20.
	 *
	 * @param mixed $raw Space-separated classes.
	 * @return string[]
	 */
	public static function css_classes( mixed $raw ): array {
		if ( ! is_string( $raw ) ) {
			return array();
		}

		$out = array();

		foreach ( (array) preg_split( '/\s+/', trim( $raw ), -1, PREG_SPLIT_NO_EMPTY ) as $token ) {
			$clean = sanitize_html_class( (string) $token );

			if ( '' !== $clean && ! in_array( $clean, $out, true ) ) {
				$out[] = $clean;
			}

			if ( count( $out ) >= 20 ) {
				break;
			}
		}

		return $out;
	}

	/**
	 * Whether the Compiler emits a declaration for this single property.
	 *
	 * @param string $key   camelCase property.
	 * @param mixed  $value Scalar value.
	 */
	private function accepted( string $key, mixed $value ): bool {
		return '' !== Compiler::compile( self::PROBE, array( 'desktop' => array( $key => $value ) ) );
	}

	/**
	 * Box value sides the Compiler accepts (only for properties that take a box).
	 *
	 * @param string       $key Property.
	 * @param array<mixed> $box Raw box.
	 * @return array<string,mixed>
	 */
	private function box( string $key, array $box ): array {
		$out = array();

		foreach ( array( 'top', 'right', 'bottom', 'left' ) as $side ) {
			if ( ! array_key_exists( $side, $box ) || is_array( $box[ $side ] ) ) {
				continue;
			}

			if ( '' !== Compiler::compile( self::PROBE, array( 'desktop' => array( $key => array( $side => $box[ $side ] ) ) ) ) ) {
				$out[ $side ] = is_string( $box[ $side ] ) ? trim( $box[ $side ], " \t\n\r\f\v" ) : $box[ $side ];
			}
		}

		return $out;
	}

	/**
	 * Boolean from bool, 0/1 or '0'/'1'/'true'/'false'.
	 *
	 * @param mixed $value   Raw.
	 * @param mixed $default Default.
	 * @return mixed
	 */
	private function toggle( mixed $value, mixed $default ): mixed {
		if ( is_bool( $value ) ) {
			return $value;
		}

		if ( 1 === $value || '1' === $value || 'true' === $value ) {
			return true;
		}

		if ( 0 === $value || '0' === $value || 'false' === $value ) {
			return false;
		}

		return is_bool( $default ) ? $default : false;
	}

	/**
	 * Number within min/max (int unless step is fractional).
	 *
	 * @param array<string,mixed> $field   Field.
	 * @param mixed               $value   Raw.
	 * @param mixed               $default Default.
	 * @return mixed
	 */
	private function number( array $field, mixed $value, mixed $default ): mixed {
		if ( is_string( $value ) && is_numeric( trim( $value ) ) ) {
			$value = 0 + trim( $value );
		}

		if ( ! is_int( $value ) && ! ( is_float( $value ) && is_finite( $value ) ) ) {
			return $default;
		}

		$step = $field['step'] ?? 1;

		if ( is_int( $step ) ) {
			$value = (int) round( $value );
		}

		if ( isset( $field['min'] ) && is_numeric( $field['min'] ) && $value < $field['min'] ) {
			$value = $field['min'];
		}

		if ( isset( $field['max'] ) && is_numeric( $field['max'] ) && $value > $field['max'] ) {
			$value = $field['max'];
		}

		return $value;
	}

	/**
	 * `{id, url, alt}`; invalid parts are emptied.
	 *
	 * @param mixed $value   Raw.
	 * @param mixed $default Default.
	 * @return mixed
	 */
	private function image( mixed $value, mixed $default ): mixed {
		if ( ! is_array( $value ) ) {
			return $default;
		}

		$id = $value['id'] ?? 0;

		return array(
			'id'  => is_int( $id ) && $id > 0 ? $id : ( is_string( $id ) && ctype_digit( $id ) ? (int) $id : 0 ),
			'url' => isset( $value['url'] ) && is_string( $value['url'] ) ? $this->url( $value['url'] ) : '',
			'alt' => isset( $value['alt'] ) && is_string( $value['alt'] ) ? sanitize_text_field( $this->cap( $value['alt'] ) ) : '',
		);
	}

	/**
	 * `{url, target, rel}`; target is '' or '_blank', rel tokens from an allow-list.
	 *
	 * @param mixed $value   Raw.
	 * @param mixed $default Default.
	 * @return mixed
	 */
	private function link( mixed $value, mixed $default ): mixed {
		if ( ! is_array( $value ) ) {
			return $default;
		}

		$rel    = isset( $value['rel'] ) && is_string( $value['rel'] ) ? $value['rel'] : '';
		$tokens = array_values( array_unique( array_intersect( (array) preg_split( '/\s+/', strtolower( trim( $rel ) ), -1, PREG_SPLIT_NO_EMPTY ), self::REL_TOKENS ) ) );

		return array(
			'url'    => isset( $value['url'] ) && is_string( $value['url'] ) ? $this->url( $value['url'] ) : '',
			'target' => isset( $value['target'] ) && '_blank' === $value['target'] ? '_blank' : '',
			'rel'    => implode( ' ', $tokens ),
		);
	}

	/**
	 * Cap a string at MAX_TEXT bytes without splitting a UTF-8 character.
	 */
	private function cap( string $value ): string {
		if ( strlen( $value ) <= self::MAX_TEXT ) {
			return $value;
		}

		return mb_strcut( $value, 0, self::MAX_TEXT, 'UTF-8' );
	}
}
