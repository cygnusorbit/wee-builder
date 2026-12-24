<?php
/**
 * Global styles: site-wide design tokens (colours, font stacks, sizes).
 *
 * Stored in the option `wee_builder_global_styles`:
 *
 *     { colors: [ { slug, name, value } ], fonts: [ { slug, name, stack } ],
 *       sizes: [ { slug, name, value } ], showThemeColors: bool }
 *
 * Emitted as CSS custom properties on Wee-Builder pages only (Frontend, the
 * editor canvas through POST /render):
 *
 *     :root{--wee-color-<slug>:<value>;--wee-font-<slug>:<stack>;--wee-size-<slug>:<value>}
 *
 * Elements use them through style values such as `var(--wee-color-primary)`
 * (accepted by Style\Compiler and Model\Sanitizer as they are).
 *
 * The active block theme's palette, font families and font sizes
 * (theme.json, read with wp_get_global_settings()) are offered read-only in
 * the editor, labelled "Theme", as `var(--wp--preset--...)` values; WordPress
 * already prints those properties, so they are not emitted here.
 *
 * Sanitizing (mirrored by src/editor/globalStyles/model.js; shared fixture
 * tests/fixtures/model/global-styles-cases.json):
 * - slug: lower-cased, `[a-z0-9-]`, 1-40 characters, no leading/trailing
 *   dash; an item with an invalid slug is dropped; a repeated slug keeps
 *   the first item.
 * - name: plain text (tags removed, whitespace collapsed), at most 60
 *   characters; empty becomes the slug.
 * - colour: #hex (3, 4, 6, 8 digits), rgb()/rgba()/hsl()/hsla() with numbers,
 *   %, deg, commas, spaces and `/` only. Anything else drops the item.
 * - font stack: up to 8 comma-separated families; each is a generic family
 *   from GENERIC_FONTS or a custom name `[A-Za-z0-9][A-Za-z0-9 _-]*` (max 50
 *   characters; surrounding quotes are removed). Invalid families are left
 *   out; a stack with none drops the item.
 * - size: a length (number + px, rem, em, %, vw, vh, vmin, vmax, ch, ex, or
 *   a bare 0) or clamp()/min()/max()/calc() of such lengths, numbers,
 *   `+ - * /`, commas and spaces (max 100 characters).
 * - at most 50 items per list (the rest is cut).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Style;

defined( 'ABSPATH' ) || exit;

final class GlobalStyles {

	/**
	 * Option name.
	 */
	public const OPTION = 'wee_builder_global_styles';

	/**
	 * Earlier saves, newest first (undo steps; HISTORY_LIMIT at most). An older
	 * install stored one value here; it counts as a history of one step.
	 */
	public const OPTION_PREVIOUS = 'wee_builder_global_styles_prev';

	/**
	 * Saves that were undone, newest first (redo steps). Cleared by a save.
	 */
	public const OPTION_NEXT = 'wee_builder_global_styles_next';

	/**
	 * Most undo steps kept.
	 */
	public const HISTORY_LIMIT = 10;

	/**
	 * Largest number of items per list.
	 */
	public const MAX_ITEMS = 50;

	/**
	 * Generic font families allowed in a stack.
	 *
	 * @var string[]
	 */
	public const GENERIC_FONTS = array( 'serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'emoji', 'math', 'fangsong' );

	/**
	 * CSS units allowed in sizes.
	 *
	 * @var string[]
	 */
	private const UNITS = array( 'px', 'rem', 'em', '%', 'vw', 'vh', 'vmin', 'vmax', 'ch', 'ex' );

	/**
	 * Functions allowed in sizes.
	 *
	 * @var string[]
	 */
	private const SIZE_FUNCTIONS = array( 'clamp', 'min', 'max', 'calc' );

	/**
	 * The bundled default tokens.
	 *
	 * @return array{colors:array<int,array<string,string>>,fonts:array<int,array<string,string>>,sizes:array<int,array<string,string>>,showThemeColors:bool}
	 */
	public static function defaults(): array {
		return array(
			'colors'          => array(
				array(
					'slug'  => 'primary',
					'name'  => __( 'Primary', 'wee-builder' ),
					'value' => '#3858e9',
				),
				array(
					'slug'  => 'secondary',
					'name'  => __( 'Secondary', 'wee-builder' ),
					'value' => '#1e1e1e',
				),
				array(
					'slug'  => 'accent',
					'name'  => __( 'Accent', 'wee-builder' ),
					'value' => '#e65054',
				),
				array(
					'slug'  => 'text',
					'name'  => __( 'Text', 'wee-builder' ),
					'value' => '#2c3338',
				),
				array(
					'slug'  => 'light',
					'name'  => __( 'Light', 'wee-builder' ),
					'value' => '#f6f7f7',
				),
			),
			'fonts'           => array(
				array(
					'slug'  => 'body',
					'name'  => __( 'Body', 'wee-builder' ),
					'stack' => 'system-ui, sans-serif',
				),
				array(
					'slug'  => 'heading',
					'name'  => __( 'Heading', 'wee-builder' ),
					'stack' => 'Georgia, serif',
				),
				array(
					'slug'  => 'mono',
					'name'  => __( 'Monospace', 'wee-builder' ),
					'stack' => 'ui-monospace, monospace',
				),
			),
			'sizes'           => array(
				array(
					'slug'  => 's',
					'name'  => __( 'Small', 'wee-builder' ),
					'value' => '0.875rem',
				),
				array(
					'slug'  => 'm',
					'name'  => __( 'Medium', 'wee-builder' ),
					'value' => '1rem',
				),
				array(
					'slug'  => 'l',
					'name'  => __( 'Large', 'wee-builder' ),
					'value' => '1.25rem',
				),
				array(
					'slug'  => 'xl',
					'name'  => __( 'Extra large', 'wee-builder' ),
					'value' => '2rem',
				),
				array(
					'slug'  => 'xxl',
					'name'  => __( 'Huge', 'wee-builder' ),
					'value' => 'clamp(2rem, 1.5rem + 2vw, 3rem)',
				),
			),
			'showThemeColors' => true,
		);
	}

	/**
	 * The saved tokens (sanitized), or the defaults when nothing is saved.
	 *
	 * @return array<string,mixed>
	 */
	public static function get(): array {
		$saved = get_option( self::OPTION, null );

		return is_array( $saved ) ? self::sanitize( $saved ) : self::defaults();
	}

	/**
	 * Save tokens (sanitized). Returns what was stored.
	 *
	 * @param mixed $data Raw tokens.
	 * @return array<string,mixed>
	 */
	public static function save( mixed $data ): array {
		$clean = self::sanitize( $data );
		$saved = get_option( self::OPTION, null );

		// Keep what was saved before as an undo step, unless nothing changes.
		if ( is_array( $saved ) ) {
			$saved = self::sanitize( $saved );

			if ( $saved !== $clean ) {
				update_option( self::OPTION_PREVIOUS, array_slice( array_merge( array( $saved ), self::stack( self::OPTION_PREVIOUS ) ), 0, self::HISTORY_LIMIT ), false );
				delete_option( self::OPTION_NEXT );
			}
		}

		update_option( self::OPTION, $clean, false );

		return $clean;
	}

	/**
	 * A stored list of snapshots, sanitized. Accepts the old single-value form.
	 *
	 * @param string $option Option name.
	 * @return array<int,array<string,mixed>>
	 */
	private static function stack( string $option ): array {
		$stored = get_option( $option, null );

		if ( ! is_array( $stored ) || array() === $stored ) {
			return array();
		}

		if ( array_key_exists( 'colors', $stored ) || array_key_exists( 'fonts', $stored ) || array_key_exists( 'sizes', $stored ) ) {
			$stored = array( $stored );
		}

		$list = array();

		foreach ( array_values( $stored ) as $item ) {
			if ( is_array( $item ) ) {
				$list[] = self::sanitize( $item );
			}
		}

		return array_slice( $list, 0, self::HISTORY_LIMIT );
	}

	/**
	 * Does any colour token have a dark-mode value?
	 */
	public static function has_dark(): bool {
		foreach ( self::dark_values() as $value ) {
			if ( '' !== $value ) {
				return true;
			}
		}

		return false;
	}

	/**
	 * Dark-mode values managed elsewhere (the theme Options page), slug => colour.
	 * An empty string means "no dark value" and wins over a dark value saved with
	 * the tokens; a slug that is absent keeps the saved one. Filter:
	 * `wee_builder_managed_dark`. Invalid values are dropped.
	 *
	 * @return array<string,string>
	 */
	public static function managed_dark(): array {
		$raw = apply_filters( 'wee_builder_managed_dark', array() );
		$out = array();

		foreach ( is_array( $raw ) ? $raw : array() as $slug => $value ) {
			$slug = self::slug( $slug );
			if ( null === $slug ) {
				continue;
			}

			$value        = is_string( $value ) && '' === trim( $value ) ? '' : self::color( $value );
			$out[ $slug ] = $value ?? '';
		}

		return $out;
	}

	/**
	 * Every dark value in effect, slug => colour: the managed ones, then the ones
	 * saved with the tokens for the slugs the managed list does not mention.
	 *
	 * @param array<string,mixed>|null $data Tokens (default: the saved ones).
	 * @return array<string,string>
	 */
	public static function dark_values( ?array $data = null ): array {
		$managed = self::managed_dark();
		$out     = array();

		foreach ( ( $data ?? self::get() )['colors'] as $item ) {
			if ( isset( $item['dark'] ) && ! isset( $managed[ $item['slug'] ] ) ) {
				$out[ $item['slug'] ] = (string) $item['dark'];
			}
		}

		foreach ( $managed as $slug => $value ) {
			if ( '' !== $value ) {
				$out[ $slug ] = $value;
			}
		}

		return $out;
	}

	/**
	 * Whether there is an earlier save to go back to.
	 */
	public static function has_previous(): bool {
		return array() !== self::stack( self::OPTION_PREVIOUS );
	}

	/**
	 * Whether an undone save can be brought back.
	 */
	public static function has_next(): bool {
		return array() !== self::stack( self::OPTION_NEXT );
	}

	/**
	 * Number of undo steps available.
	 */
	public static function previous_count(): int {
		return count( self::stack( self::OPTION_PREVIOUS ) );
	}

	/**
	 * Undo the last save: the newest earlier save becomes the saved value and
	 * the value it replaces becomes a redo step. Returns the restored tokens,
	 * or null when there is no earlier save.
	 *
	 * @return array<string,mixed>|null
	 */
	public static function revert(): ?array {
		return self::step( self::OPTION_PREVIOUS, self::OPTION_NEXT );
	}

	/**
	 * Redo the save that was undone last. Null when nothing was undone.
	 *
	 * @return array<string,mixed>|null
	 */
	public static function redo(): ?array {
		return self::step( self::OPTION_NEXT, self::OPTION_PREVIOUS );
	}

	/**
	 * Move one snapshot from `$from` to the saved value and the saved value onto `$to`.
	 *
	 * @param string $from Option to take the next snapshot from.
	 * @param string $to   Option that receives the replaced value.
	 * @return array<string,mixed>|null
	 */
	private static function step( string $from, string $to ): ?array {
		$source = self::stack( $from );

		if ( array() === $source ) {
			return null;
		}

		$target  = array_shift( $source );
		$current = get_option( self::OPTION, null );

		update_option( self::OPTION, $target, false );

		if ( array() === $source ) {
			delete_option( $from );
		} else {
			update_option( $from, $source, false );
		}

		if ( is_array( $current ) ) {
			update_option( $to, array_slice( array_merge( array( self::sanitize( $current ) ), self::stack( $to ) ), 0, self::HISTORY_LIMIT ), false );
		}

		return $target;
	}

	/**
	 * Clean raw tokens. Missing lists become empty lists.
	 *
	 * @param mixed $data Raw tokens.
	 * @return array{colors:array<int,array<string,string>>,fonts:array<int,array<string,string>>,sizes:array<int,array<string,string>>,showThemeColors:bool}
	 */
	public static function sanitize( mixed $data ): array {
		$data   = is_array( $data ) ? $data : array();
		$custom = self::custom_fonts( $data['customFonts'] ?? null );

		return array(
			'colors'          => self::items( $data['colors'] ?? null, 'value', array( self::class, 'color' ), 'dark' ),
			'fonts'           => self::items( $data['fonts'] ?? null, 'stack', array( self::class, 'font_stack' ), '', self::font_extras() ),
			'sizes'           => self::items( $data['sizes'] ?? null, 'value', array( self::class, 'size' ) ),
			'showThemeColors' => ! array_key_exists( 'showThemeColors', $data ) || true === $data['showThemeColors'],
		) + ( array() === $custom ? array() : array( 'customFonts' => $custom ) );
	}

	/**
	 * Clean one list.
	 *
	 * @param mixed    $list  Raw list.
	 * @param string   $field Value key (value|stack).
	 * @param callable $clean Value cleaner returning ?string.
	 * @return array<int,array<string,string>>
	 */
	private static function items( mixed $list, string $field, callable $clean, string $extra = '', array $more = array() ): array {
		if ( ! is_array( $list ) || ! array_is_list( $list ) ) {
			return array();
		}

		$out   = array();
		$slugs = array();

		foreach ( $list as $item ) {
			if ( count( $out ) >= self::MAX_ITEMS ) {
				break;
			}
			if ( ! is_array( $item ) ) {
				continue;
			}

			$slug  = self::slug( $item['slug'] ?? null );
			$value = $clean( $item[ $field ] ?? null );

			if ( null === $slug || null === $value || isset( $slugs[ $slug ] ) ) {
				continue;
			}

			$slugs[ $slug ] = true;
			$entry          = array(
				'slug'  => $slug,
				'name'  => self::name( $item['name'] ?? null, $slug ),
				$field  => $value,
			);

			// Optional second value (the dark-mode colour), kept only when valid.
			if ( '' !== $extra && isset( $item[ $extra ] ) ) {
				$second = $clean( $item[ $extra ] );

				if ( null !== $second ) {
					$entry[ $extra ] = $second;
				}
			}

			// Optional typography-set fields of a font token, each kept only when valid.
			foreach ( $more as $key => $fn ) {
				if ( isset( $item[ $key ] ) ) {
					$value_more = $fn( $item[ $key ] );

					if ( null !== $value_more ) {
						$entry[ $key ] = $value_more;
					}
				}
			}

			$out[] = $entry;
		}

		return $out;
	}

	/**
	 * Cleaners of the optional typography-set fields (key => callable).
	 *
	 * @return array<string,callable>
	 */
	private static function font_extras(): array {
		return array(
			'backup'        => array( self::class, 'font_stack' ),
			'variant'       => array( self::class, 'font_variant' ),
			'size'          => array( self::class, 'size' ),
			'lineHeight'    => array( self::class, 'font_line_height' ),
			'letterSpacing' => array( self::class, 'font_letter_spacing' ),
			'transform'     => array( self::class, 'font_transform' ),
		);
	}

	/**
	 * Lower-cased, trimmed string or null (PHP \s, like the JS model).
	 *
	 * @param mixed $raw Raw value.
	 */
	private static function plain( mixed $raw ): ?string {
		return is_string( $raw ) ? strtolower( trim( preg_replace( '/[ \t\n\v\f\r]+/', ' ', $raw ) ?? '' ) ) : null;
	}

	/**
	 * Custom font file formats: key => CSS format() name.
	 */
	public const FONT_FORMATS = array(
		'woff2' => 'woff2',
		'woff'  => 'woff',
		'ttf'   => 'truetype',
		'eot'   => 'embedded-opentype',
	);

	/**
	 * A font file URL (http(s) or site-absolute, ASCII, no quotes or brackets) or null.
	 *
	 * @param mixed $raw Raw URL.
	 */
	public static function font_url( mixed $raw ): ?string {
		if ( ! is_string( $raw ) ) {
			return null;
		}

		$v = trim( $raw );

		if ( strlen( $v ) > 500 || 1 !== preg_match( '#\A(?:https?://|/(?!/))[\x21-\x7e]+\z#i', $v ) || 1 === preg_match( '/["\'()\\\\<>;{}\[\]]/', $v ) ) {
			return null;
		}

		return $v;
	}

	/**
	 * A custom font family name (words of letters, digits, _ and -, each
	 * starting with a letter) or null.
	 *
	 * @param mixed $raw Raw name.
	 */
	public static function custom_font_name( mixed $raw ): ?string {
		if ( ! is_string( $raw ) ) {
			return null;
		}

		$v = (string) preg_replace( '/ {2,}/', ' ', trim( $raw ) );

		return strlen( $v ) <= 50 && 1 === preg_match( '/\A[A-Za-z][A-Za-z0-9_-]*(?: [A-Za-z][A-Za-z0-9_-]*)*\z/', $v ) ? $v : null;
	}

	/**
	 * Custom fonts: list of { name, weight, style, woff2?, woff?, ttf?, eot? }.
	 *
	 * @param mixed $list Raw list.
	 * @return array<int,array<string,string>>
	 */
	private static function custom_fonts( mixed $list ): array {
		if ( ! is_array( $list ) || ! array_is_list( $list ) ) {
			return array();
		}

		$out = array();

		foreach ( $list as $item ) {
			if ( count( $out ) >= self::MAX_ITEMS ) {
				break;
			}

			$name = is_array( $item ) ? self::custom_font_name( $item['name'] ?? null ) : null;

			if ( null === $name ) {
				continue;
			}

			$entry = array(
				'name'   => $name,
				// wee-patch-438: a JSON / query-string integer weight (700) counts like '700'.
				'weight' => self::font_variant( isset( $item['weight'] ) && is_int( $item['weight'] ) ? (string) $item['weight'] : ( $item['weight'] ?? null ) ) ?? '400',
				'style'  => 'italic' === ( $item['style'] ?? null ) ? 'italic' : 'normal',
			);
			$files = 0;

			foreach ( array_keys( self::FONT_FORMATS ) as $format ) {
				$url = self::font_url( $item[ $format ] ?? null );

				if ( null !== $url ) {
					$entry[ $format ] = $url;
					++$files;
				}
			}

			if ( $files > 0 ) {
				$out[] = $entry;
			}
		}

		return $out;
	}

	/**
	 * The @font-face rules for the custom fonts ('' when none).
	 *
	 * @param array<int,array<string,string>> $fonts Clean custom fonts.
	 */
	private static function font_faces( array $fonts ): string {
		$css = '';

		foreach ( $fonts as $font ) {
			$src = array();

			foreach ( self::FONT_FORMATS as $key => $format ) {
				if ( isset( $font[ $key ] ) ) {
					$src[] = 'url("' . $font[ $key ] . '") format("' . $format . '")';
				}
			}

			$css .= '@font-face{font-family:"' . $font['name'] . '";font-weight:' . $font['weight'] . ';font-style:' . $font['style'] . ';font-display:' . GoogleFonts::display() . ';src:' . implode( ',', $src ) . '}';
		}

		return $css;
	}

	/**
	 * A font weight 100..900 or null.
	 *
	 * @param mixed $raw Raw value.
	 */
	public static function font_variant( mixed $raw ): ?string {
		$v = self::plain( $raw );

		return null !== $v && 1 === preg_match( '/\A[1-9]00\z/', $v ) ? $v : null;
	}

	/**
	 * A unitless line height or null.
	 *
	 * @param mixed $raw Raw value.
	 */
	public static function font_line_height( mixed $raw ): ?string {
		$v = self::plain( $raw );

		return null !== $v && 1 === preg_match( '/\A(?:\d{1,2}(?:\.\d{1,3})?|\.\d{1,3})\z/', $v ) ? $v : null;
	}

	/**
	 * A letter spacing in px, em or rem, or null.
	 *
	 * @param mixed $raw Raw value.
	 */
	public static function font_letter_spacing( mixed $raw ): ?string {
		$v = self::plain( $raw );

		return null !== $v && 1 === preg_match( '/\A-?(?:\d{1,3}(?:\.\d{1,4})?|\.\d{1,4})(?:px|em|rem)\z/', $v ) ? $v : null;
	}

	/**
	 * A text-transform keyword or null.
	 *
	 * @param mixed $raw Raw value.
	 */
	public static function font_transform( mixed $raw ): ?string {
		$v = self::plain( $raw );

		return null !== $v && in_array( $v, array( 'none', 'uppercase', 'lowercase', 'capitalize' ), true ) ? $v : null;
	}

	/**
	 * A token slug or null.
	 *
	 * @param mixed $raw Raw slug.
	 */
	public static function slug( mixed $raw ): ?string {
		if ( ! is_string( $raw ) ) {
			return null;
		}

		$slug = strtolower( trim( $raw ) );

		return 1 === preg_match( '/\A[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?\z/', $slug ) ? $slug : null;
	}

	/**
	 * Plain-text name (max 60 characters), or the slug when empty.
	 *
	 * @param mixed  $raw  Raw name.
	 * @param string $slug Fallback.
	 */
	public static function name( mixed $raw, string $slug ): string {
		$name = is_string( $raw ) ? sanitize_text_field( $raw ) : '';
		$name = mb_substr( $name, 0, 60, 'UTF-8' );

		return '' === $name ? $slug : $name;
	}

	/**
	 * A colour (#hex, rgb[a](), hsl[a]()) or null.
	 *
	 * @param mixed $raw Raw colour.
	 */
	public static function color( mixed $raw ): ?string {
		if ( ! is_string( $raw ) ) {
			return null;
		}

		$value = trim( $raw );

		if ( 1 === preg_match( '/\A#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\z/', $value ) ) {
			return strtolower( $value );
		}

		if ( 1 === preg_match( '/\A(?:rgb|rgba|hsl|hsla)\([0-9.%,\s\/deg+-]{1,60}\)\z/i', $value ) ) {
			return $value;
		}

		return null;
	}

	/**
	 * A font stack (canonical "A, b, c") or null.
	 *
	 * @param mixed $raw Raw stack.
	 */
	public static function font_stack( mixed $raw ): ?string {
		if ( ! is_string( $raw ) ) {
			return null;
		}

		$out = array();

		foreach ( explode( ',', $raw ) as $part ) {
			$family = trim( $part );

			if ( strlen( $family ) >= 2 && ( '"' === $family[0] || "'" === $family[0] ) && substr( $family, -1 ) === $family[0] ) {
				$family = trim( substr( $family, 1, -1 ) );
			}

			$lower = strtolower( $family );

			if ( in_array( $lower, self::GENERIC_FONTS, true ) ) {
				$family = $lower;
			} elseif ( 1 !== preg_match( '/\A[A-Za-z0-9][A-Za-z0-9 _-]{0,49}\z/', $family ) ) {
				continue;
			}

			$family = (string) preg_replace( '/ {2,}/', ' ', $family );

			if ( ! in_array( $family, $out, true ) ) {
				$out[] = $family;
			}

			if ( count( $out ) >= 8 ) {
				break;
			}
		}

		return array() === $out ? null : implode( ', ', $out );
	}

	/**
	 * A size (length or clamp/min/max/calc of lengths) or null.
	 *
	 * @param mixed $raw Raw size.
	 */
	public static function size( mixed $raw ): ?string {
		if ( ! is_string( $raw ) ) {
			return null;
		}

		$value = strtolower( trim( (string) preg_replace( '/\s+/', ' ', $raw ) ) );

		if ( '' === $value || strlen( $value ) > 100 ) {
			return null;
		}

		if ( self::is_length( $value ) ) {
			return $value;
		}

		if ( 1 !== preg_match( '/\A(?:clamp|min|max|calc)\(/', $value ) || 1 !== preg_match( '/\A[a-z0-9.%+\-*\/ ,()]+\z/', $value ) ) {
			return null;
		}

		$depth = 0;

		foreach ( str_split( $value ) as $char ) {
			if ( '(' === $char ) {
				++$depth;
			} elseif ( ')' === $char && --$depth < 0 ) {
				return null;
			}
		}

		if ( 0 !== $depth || ')' !== substr( $value, -1 ) ) {
			return null;
		}

		// Every token between operators, commas and parentheses must be a
		// length, a plain number or (right before "(") an allowed function.
		$tokens = preg_split( '/([()+*\/,]|\s-\s|\s)/', $value, -1, PREG_SPLIT_DELIM_CAPTURE | PREG_SPLIT_NO_EMPTY );

		foreach ( (array) $tokens as $i => $token ) {
			$token = trim( (string) $token );

			if ( '' === $token || in_array( $token, array( '(', ')', '+', '*', '/', ',', '-' ), true ) ) {
				continue;
			}

			$next = $tokens[ $i + 1 ] ?? '';

			if ( in_array( $token, self::SIZE_FUNCTIONS, true ) && '(' === $next ) {
				continue;
			}

			if ( ! self::is_length( $token ) && 1 !== preg_match( '/\A-?(?:\d+|\d*\.\d+)\z/', $token ) ) {
				return null;
			}
		}

		return $value;
	}

	/**
	 * Whether $value is a single length (number + unit, or 0).
	 */
	private static function is_length( string $value ): bool {
		if ( 1 !== preg_match( '/\A-?(?:\d+|\d*\.\d+)([a-z%]*)\z/', $value, $m ) ) {
			return false;
		}

		return in_array( $m[1], self::UNITS, true ) || ( '' === $m[1] && 1 === preg_match( '/\A-?0*\.?0*\z/', $value ) );
	}

	/**
	 * CSS for a font stack: custom names with a space or a leading digit are
	 * double-quoted (names are already limited to [A-Za-z0-9 _-]).
	 */
	public static function stack_css( string $stack ): string {
		$out = array();

		foreach ( explode( ', ', $stack ) as $family ) {
			$out[] = in_array( $family, self::GENERIC_FONTS, true ) || 1 !== preg_match( '/[ ]|\A[0-9]/', $family )
				? $family
				: '"' . $family . '"';
		}

		return implode( ', ', $out );
	}

	/**
	 * Colours managed elsewhere (the theme Options page), slug => colour.
	 * They override the saved colour of the same slug on output and are locked in
	 * the editor. Filter: `wee_builder_managed_colors`. Invalid values are dropped.
	 *
	 * @return array<string,string>
	 */
	public static function managed(): array {
		$raw = apply_filters( 'wee_builder_managed_colors', array() );
		$out = array();

		foreach ( is_array( $raw ) ? $raw : array() as $slug => $value ) {
			$slug  = self::slug( $slug );
			$value = self::color( $value );
			if ( null !== $slug && null !== $value ) {
				$out[ $slug ] = $value;
			}
		}

		return $out;
	}

	/**
	 * Display names for the managed colours, slug => label. Filter: `wee_builder_managed_labels`.
	 * Only slugs that have a managed colour are kept.
	 *
	 * @return array<string,string>
	 */
	public static function managed_labels(): array {
		$raw     = apply_filters( 'wee_builder_managed_labels', array() );
		$managed = self::managed();
		$out     = array();

		foreach ( is_array( $raw ) ? $raw : array() as $slug => $label ) {
			$slug = self::slug( $slug );

			if ( null !== $slug && isset( $managed[ $slug ] ) && is_string( $label ) && '' !== trim( $label ) ) {
				$out[ $slug ] = mb_substr( sanitize_text_field( $label ), 0, 40 );
			}
		}

		return $out;
	}

	/**
	 * Font tokens managed elsewhere (the theme Options page), slug => set of
	 * { stack, backup, variant, size, lineHeight, letterSpacing, transform }, each
	 * kept only when valid. They override the saved token of the same slug on
	 * output. Filter: `wee_builder_managed_fonts`.
	 *
	 * @return array<string,array<string,string>>
	 */
	public static function managed_fonts(): array {
		$raw = apply_filters( 'wee_builder_managed_fonts', array() );
		$out = array();

		foreach ( is_array( $raw ) ? $raw : array() as $slug => $spec ) {
			$slug = self::slug( $slug );
			if ( null === $slug || ! is_array( $spec ) ) {
				continue;
			}

			$item  = array();
			if ( isset( $spec['name'] ) ) {
				$item['name'] = self::name( $spec['name'], $slug );
			}
			$stack = self::font_stack( $spec['stack'] ?? null );
			if ( null !== $stack ) {
				$item['stack'] = $stack;
			}
			foreach ( self::font_extras() as $key => $clean ) {
				$value = isset( $spec[ $key ] ) ? $clean( $spec[ $key ] ) : null;
				if ( null !== $value ) {
					$item[ $key ] = $value;
				}
			}

			if ( isset( $item['stack'] ) || count( $item ) > ( isset( $item['name'] ) ? 1 : 0 ) ) {
				$out[ $slug ] = $item;
			}
		}

		return $out;
	}

	/**
	 * Size tokens managed elsewhere (the theme Options page), slug => length.
	 * Filter: `wee_builder_managed_sizes`. Invalid values are dropped.
	 *
	 * @return array<string,string>
	 */
	public static function managed_sizes(): array {
		$raw = apply_filters( 'wee_builder_managed_sizes', array() );
		$out = array();

		foreach ( is_array( $raw ) ? $raw : array() as $slug => $value ) {
			$slug  = self::slug( $slug );
			$value = self::size( $value );
			if ( null !== $slug && null !== $value ) {
				$out[ $slug ] = $value;
			}
		}

		return $out;
	}

	/**
	 * Saved tokens with the managed fonts and sizes laid over them, for the
	 * editor (its font picker offers the typography sets set on the Options
	 * page). Colours are left alone; the editor reads those from `managed()`.
	 *
	 * @param array<string,mixed> $data Sanitized tokens.
	 * @return array<string,mixed>
	 */
	public static function with_managed( array $data ): array {
		$data['fonts'] = self::lay_managed( $data['fonts'], self::managed_fonts(), 'stack' );
		$sizes         = array();
		foreach ( self::managed_sizes() as $slug => $value ) {
			$sizes[ $slug ] = array( 'value' => $value );
		}
		$data['sizes'] = self::lay_managed( $data['sizes'], $sizes, 'value' );

		return $data;
	}

	/**
	 * A saved token list with the managed values laid over it (managed wins;
	 * a managed slug that was never saved is appended when it has a main value).
	 *
	 * @param array<int,array<string,string>> $list    Saved items.
	 * @param array<string,array<string,string>> $managed Managed values by slug.
	 * @param string                          $field   The main value key (stack or value).
	 * @return array<int,array<string,string>>
	 */
	private static function lay_managed( array $list, array $managed, string $field ): array {
		foreach ( $list as $i => $item ) {
			if ( isset( $managed[ $item['slug'] ] ) ) {
				$list[ $i ] = array_merge( $item, $managed[ $item['slug'] ] );
				unset( $managed[ $item['slug'] ] );
			}
		}
		foreach ( $managed as $slug => $item ) {
			if ( isset( $item[ $field ] ) ) {
				$list[] = array_merge( array( 'slug' => $slug, 'name' => $slug ), $item );
			}
		}

		return $list;
	}

	/**
	 * The custom properties for the tokens, or '' when there are none.
	 *
	 * @param array<string,mixed>|null $data Tokens (default: the saved ones). Sanitized again.
	 */
	public static function css( ?array $data = null ): string {
		$data  = self::sanitize( $data ?? self::get() );
		$decls = array();

		$data    = self::with_managed( $data );
		$managed = self::managed();
		foreach ( $data['colors'] as $item ) {
			if ( ! isset( $managed[ $item['slug'] ] ) ) {
				$decls[] = '--wee-color-' . $item['slug'] . ':' . $item['value'];
			}
		}
		foreach ( $managed as $slug => $value ) {
			$decls[] = '--wee-color-' . $slug . ':' . $value;
		}
		foreach ( $data['fonts'] as $item ) {
			$stack = self::stack_css( $item['stack'] );
			if ( isset( $item['backup'] ) ) {
				$stack .= ', ' . self::stack_css( $item['backup'] );
			}
			$decls[] = '--wee-font-' . $item['slug'] . ':' . $stack;
			// Typography set: --wee-fontset-<slug>-weight|size|lh|ls|tt (applied by 'Set' consumers).
			foreach ( array( 'variant' => 'weight', 'size' => 'size', 'lineHeight' => 'lh', 'letterSpacing' => 'ls', 'transform' => 'tt' ) as $key => $suffix ) {
				if ( isset( $item[ $key ] ) ) {
					$decls[] = '--wee-fontset-' . $item['slug'] . '-' . $suffix . ':' . $item[ $key ];
				}
			}
		}
		foreach ( $data['sizes'] as $item ) {
			$decls[] = '--wee-size-' . $item['slug'] . ':' . $item['value'];
		}

		$css  = self::font_faces( $data['customFonts'] ?? array() );
		$css .= array() === $decls ? '' : ':root{' . implode( ';', $decls ) . '}';
		$dark = array();

		foreach ( self::dark_values( $data ) as $slug => $value ) {
			$dark[] = '--wee-color-' . $slug . ':' . $value;
		}

		if ( array() !== $dark ) {
			// The visitor's explicit choice wins; with none, the system setting decides.
			$css .= ':root[data-wee-theme="dark"]{' . implode( ';', $dark ) . '}';
			$css .= '@media (prefers-color-scheme:dark){:root:not([data-wee-theme="light"]){' . implode( ';', $dark ) . '}}';
		}

		// Wee content inherits the global text colour; elements leave Text color empty.
		$has_text = isset( $managed['text'] );
		foreach ( $data['colors'] as $item ) {
			$has_text = $has_text || 'text' === $item['slug'];
		}
		if ( $has_text ) {
			$css .= ':where(.wee-container){color:var(--wee-color-text)}';
		}

		return $css;
	}

	/**
	 * The active theme's theme.json tokens (read-only), for the editor:
	 * { colors: [ { slug, name, value, color } ], fonts: [ { slug, name, value } ],
	 *   sizes: [ { slug, name, value } ] }, values as var(--wp--preset--...).
	 * Empty lists without theme.json support.
	 *
	 * @return array{colors:array<int,array<string,string>>,fonts:array<int,array<string,string>>,sizes:array<int,array<string,string>>}
	 */
	public static function theme(): array {
		$out = array(
			'colors' => array(),
			'fonts'  => array(),
			'sizes'  => array(),
		);

		if ( ! function_exists( 'wp_get_global_settings' ) ) {
			return $out;
		}

		$lists = array(
			'colors' => array( array( 'color', 'palette', 'theme' ), 'color', 'color' ),
			'fonts'  => array( array( 'typography', 'fontFamilies', 'theme' ), 'fontFamily', 'font-family' ),
			'sizes'  => array( array( 'typography', 'fontSizes', 'theme' ), 'size', 'font-size' ),
		);

		foreach ( $lists as $key => $spec ) {
			$items = wp_get_global_settings( $spec[0] );

			foreach ( is_array( $items ) ? $items : array() as $item ) {
				if ( count( $out[ $key ] ) >= self::MAX_ITEMS || ! is_array( $item ) || ! isset( $item['slug'] ) || ! is_string( $item['slug'] ) ) {
					continue;
				}
				// WordPress prints --wp--preset--<kind>--<kebab-case slug>.
				$slug = function_exists( '_wp_to_kebab_case' ) ? _wp_to_kebab_case( $item['slug'] ) : strtolower( $item['slug'] );
				if ( 1 !== preg_match( '/\A[a-z0-9-]{1,80}\z/', $slug ) ) {
					continue;
				}
				$entry = array(
					'slug'  => $slug,
					'name'  => self::name( $item['name'] ?? null, $slug ),
					'value' => 'var(--wp--preset--' . $spec[2] . '--' . $slug . ')',
				);
				if ( 'colors' === $key ) {
					$entry['color'] = self::color( $item['color'] ?? null ) ?? '';
				}
				$out[ $key ][] = $entry;
			}
		}

		return $out;
	}
}
