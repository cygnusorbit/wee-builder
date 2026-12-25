<?php
/**
 * Style compiler: turns a block's `weeStyle` attribute into minified CSS.
 *
 * This class is mirrored byte for byte by `src/editor/style/compile.js`
 * (Task 8). Both are held in lockstep by the shared fixtures in
 * `tests/fixtures/style/*.json` (see the README there). Change a rule here
 * and you must change the fixtures and the JavaScript mirror in the same commit.
 *
 * CANONICAL RULES (the JavaScript mirror must follow them exactly)
 *
 * Input shape: `{ desktop: {prop: value}, tablet: {...}, mobile: {...} }`.
 *
 * 1. Non-array input compiles to ''. Device keys are exactly `desktop`,
 *    `tablet`, `mobile` (case-sensitive). Other keys are ignored, and a device
 *    whose value is not an array is ignored.
 * 2. Output order: desktop, tablet, mobile, regardless of input key order.
 *    Desktop is plain; tablet is wrapped as `@media (max-width:1024px){...}`
 *    and mobile as `@media (max-width:767px){...}`. A device that yields no
 *    declarations yields no output (no empty rule, no empty media query).
 * 3. Rule: `SELECTOR{decl;decl}`. Declarations are `property:value`, joined by
 *    `;`, no trailing `;`, no spaces after `:`, no newlines.
 * 4. Property order inside a rule follows the PROPERTIES whitelist order, not
 *    the input order. Only whitelisted camelCase keys are read (exact match);
 *    kebab-case keys and unknown keys are ignored. The camelCase to kebab-case
 *    map is the explicit PROPERTIES array, never a regex.
 * 5. Scalar values: ONLY strings and integers are accepted. An integer is
 *    accepted when it lies within +/-9007199254740991 (the JavaScript safe
 *    integer range) and is cast with (string); unit-less integers are emitted
 *    as-is (`padding:10`, `margin-top:0`). Floats (including -0.0, 1.5 and any
 *    float with an integral value), out-of-range integers, booleans, null,
 *    arrays (for non-box properties) and every other type are dropped. Accepted
 *    values are trimmed of ASCII whitespace (space, tab, CR, LF, FF, VT); a value
 *    that is empty after trimming is dropped. "0" is a valid value. (A JS mirror
 *    cannot tell 5.0 from 5, so fixtures never contain integral float literals,
 *    except -0.0, which JS drops with Object.is.)
 * 6. Injection rule: a value is dropped when it contains any of
 *    `;` `{` `}` `<` `>` `\` `/*`, or `url(` `expression(` `@import`
 *    (one exception, patch 164: `backgroundImage` may hold url(X) where X is an
 *    unquoted http(s), protocol-relative or site-absolute path of ASCII URL
 *    characters, 2000 or fewer, with no `/*`; see SAFE_BG_URL)
 *    (those last three compared ASCII case-insensitively, A-Z only). Hardening beyond
 *    the plan, also part of the shared rules: a value is dropped when it
 *    contains a quote (`"` or `'`), a square bracket (`[` or `]`), an ASCII
 *    control character (0x00-0x1F, 0x7F) after trimming, or unbalanced
 *    parentheses (depth below zero at any point, or non-zero at the end), since
 *    an open string, bracket or paren can swallow the rest of the stylesheet.
 * 7. BOX VALUES (`padding`, `margin`):
 *    - A string (or number) value emits the shorthand: `padding:10px 20px`.
 *    - An object value `{top,right,bottom,left}` is read side by side. Each side
 *      is validated like any scalar value (rules 5 and 6); an invalid, empty or
 *      missing side counts as unset. Unknown side keys are ignored.
 *      - All four sides set: shorthand with all four values in the fixed order
 *        top right bottom left, never collapsed: `padding:1px 2px 3px 4px`,
 *        `margin:0 0 0 0`.
 *      - Fewer than four sides set: per-side longhand declarations, in the
 *        fixed side order top, right, bottom, left, only for the sides that are
 *        set: `margin-top:10px;margin-bottom:20px`.
 *      - No side set: nothing.
 *    The shorthand or longhands sit at that property's whitelist position.
 *    Any other property given an object value is dropped.
 * 8. Selector: must be non-blank (not only spaces) and consist only of
 *    `[A-Za-z0-9_\-.#:>,[]="'()*+~]` and the plain space character (ASCII
 *    only). Newline, carriage return, tab and form feed are rejected, as is a
 *    selector whose `(` `)` or `[` `]` are unbalanced (depth below zero at any
 *    point, or non-zero at the end), or that has an odd number of `"` or of `'`.
 *    Otherwise compile() and hide() return ''. The selector is emitted exactly
 *    as given.
 * 9. hide(): `display:none` per requested device, in the fixed order desktop,
 *    tablet, mobile, each at most once; unknown or non-string device names are
 *    ignored: desktop `@media (min-width:1025px)`, tablet
 *    `@media (min-width:768px) and (max-width:1024px)`, mobile
 *    `@media (max-width:767px)`.
 *
 * 10. Global style tokens (P4a) need no special case: `var(--wee-color-x)`,
 *    `var(--wee-font-x)`, `var(--wee-size-x)` and `var(--wp--preset--...)`
 *    pass rule 6 as they are (fixture `global-vars.json`). `fontFamily`
 *    follows the same value rules, so quoted family names are dropped: use
 *    unquoted names or a `var(--wee-font-*)` token.
 *
 * Output is CSS only. Nothing here is HTML-escaped; callers that print the
 * result inside a `<style>` element must still guard against `</style>`
 * (compile() never emits `<` or `>` from a value, and selectors may contain
 * `>` only as a child combinator).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Style;

defined( 'ABSPATH' ) || exit;

final class Compiler {

	/**
	 * Max-width breakpoints in pixels.
	 *
	 * @var array<string,int>
	 */
	public const BREAKPOINTS = array(
		'tablet' => 1024,
		'mobile' => 767,
	);

	/**
	 * Device keys in output order.
	 *
	 * @var string[]
	 */
	private const DEVICES = array( 'desktop', 'tablet', 'mobile' );

	/**
	 * Interaction states: style key => selector suffix. Applied at every width, after the devices.
	 *
	 * @var array<string,string>
	 */
	private const STATES = array(
		'hover'  => ':hover',
		'focus'  => ':focus-visible',
		'active' => ':active',
	);

	/**
	 * Whitelist: camelCase key => CSS property. The order is the output order.
	 *
	 * @var array<string,string>
	 */
	private const PROPERTIES = array(
		'padding'         => 'padding',
		'margin'          => 'margin',
		'gap'             => 'gap',
		'color'           => 'color',
		'backgroundColor' => 'background-color',
		'fontFamily'      => 'font-family',
		'fontSize'        => 'font-size',
		'fontWeight'      => 'font-weight',
		'lineHeight'      => 'line-height',
		'letterSpacing'   => 'letter-spacing',
		'textAlign'       => 'text-align',
		'borderWidth'     => 'border-width',
		'borderStyle'     => 'border-style',
		'borderColor'     => 'border-color',
		'borderRadius'    => 'border-radius',
		'width'           => 'width',
		'maxWidth'        => 'max-width',
		'minHeight'       => 'min-height',
		'display'         => 'display',
		'flexDirection'   => 'flex-direction',
		'flexWrap'        => 'flex-wrap',
		'justifyContent'  => 'justify-content',
		'alignItems'      => 'align-items',
		'position' => 'position',
		'top' => 'top',
		'right' => 'right',
		'bottom' => 'bottom',
		'left' => 'left',
		'zIndex' => 'z-index',
		'anchorOffset' => 'scroll-margin-top',
		'height' => 'height',
		'minWidth' => 'min-width',
		'maxHeight' => 'max-height',
		'aspectRatio' => 'aspect-ratio',
		'overflow' => 'overflow',
		'objectFit' => 'object-fit',
		'objectPosition' => 'object-position',
		'gridTemplateColumns' => 'grid-template-columns',
		'gridTemplateRows' => 'grid-template-rows',
		'gridAutoRows' => 'grid-auto-rows',
		'gridAutoFlow' => 'grid-auto-flow',
		'gridColumn' => 'grid-column',
		'gridRow' => 'grid-row',
		'rowGap' => 'row-gap',
		'columnGap' => 'column-gap',
		'placeItems' => 'place-items',
		'alignContent' => 'align-content',
		'alignSelf' => 'align-self',
		'justifySelf' => 'justify-self',
		'justifyItems' => 'justify-items',
		'flexGrow' => 'flex-grow',
		'flexShrink' => 'flex-shrink',
		'flexBasis' => 'flex-basis',
		'order' => 'order',
		'opacity' => 'opacity',
		'boxShadow' => 'box-shadow',
		'textShadow' => 'text-shadow',
		'filter' => 'filter',
		'backdropFilter' => 'backdrop-filter',
		'mixBlendMode' => 'mix-blend-mode',
		'transform' => 'transform',
		'transformOrigin' => 'transform-origin',
		'perspective' => 'perspective',
		'perspectiveOrigin' => 'perspective-origin',
		'transition' => 'transition',
		'weeHover' => '--wee-hover',
		'weeNavGap' => '--wee-nav-gap',
		'weeNavCaret' => '--wee-nav-caret',
		'weeNavPad' => '--wee-nav-pad',
		'weeNavJustify' => '--wee-nav-justify',
		'weeNavLabelPad' => '--wee-nav-label-pad',
		'weeNavCaretGap' => '--wee-nav-caret-gap',
		'weeNavHover' => '--wee-nav-hover',
		'weeNavSubColor' => '--wee-nav-sub-color',
		'weeNavActive' => '--wee-nav-active',
		'weeNavSubPad' => '--wee-nav-sub-pad',
		'weeCounterWeight' => '--wee-counter-weight',
		'weeIconTone' => '--wee-icon-tone',
		'cursor' => 'cursor',
		'pointerEvents' => 'pointer-events',
		'clipPath' => 'clip-path',
		'backgroundImage' => 'background-image',
		'backgroundSize' => 'background-size',
		'backgroundPosition' => 'background-position',
		'backgroundRepeat' => 'background-repeat',
		'backgroundAttachment' => 'background-attachment',
		'backgroundClip' => 'background-clip',
		'borderTop' => 'border-top',
		'borderRight' => 'border-right',
		'borderBottom' => 'border-bottom',
		'borderLeft' => 'border-left',
		'borderTopLeftRadius' => 'border-top-left-radius',
		'borderTopRightRadius' => 'border-top-right-radius',
		'borderBottomRightRadius' => 'border-bottom-right-radius',
		'borderBottomLeftRadius' => 'border-bottom-left-radius',
		'outline' => 'outline',
		'outlineOffset' => 'outline-offset',
		'textTransform' => 'text-transform',
		'textDecoration' => 'text-decoration',
		'wordSpacing' => 'word-spacing',
		'columns' => 'column-count',
		'direction' => 'direction',
		'fontStyle' => 'font-style',
		'fontStretch' => 'font-stretch',
		'whiteSpace' => 'white-space',
		'textWrap' => 'text-wrap',
		'overflowWrap' => 'overflow-wrap',
		'listStyle' => 'list-style',
		'writingMode' => 'writing-mode',
		'webkitTextFillColor' => '-webkit-text-fill-color',
		'webkitTextStroke' => '-webkit-text-stroke',
	);

	/**
	 * Properties that accept a {top,right,bottom,left} object.
	 *
	 * @var string[]
	 */
	private const BOX_PROPERTIES = array( 'padding', 'margin' );

	/**
	 * Properties that also need a vendor-prefixed twin (Safari): key => prefixed CSS property.
	 *
	 * @var array<string,string>
	 */
	private const PREFIXED = array(
		'backdropFilter' => '-webkit-backdrop-filter',
		'backgroundClip' => '-webkit-background-clip',
	);

	/**
	 * Box sides in output order.
	 *
	 * @var string[]
	 */
	private const SIDES = array( 'top', 'right', 'bottom', 'left' );

	/**
	 * What a `style` object may hold. wee-patch-440.
	 *
	 * @return array{devices:string[],states:string[],box:string[],sides:string[],properties:array<string,string>}
	 */
	public static function catalog(): array {
		return array(
			'devices'    => self::DEVICES,
			'states'     => array_merge( array_keys( self::STATES ), array( 'slide' ) ),
			'box'        => self::BOX_PROPERTIES,
			'sides'      => self::SIDES,
			'properties' => self::PROPERTIES,
		);
	}

	/**
	 * Substrings that make a value unsafe (matched exactly).
	 *
	 * @var string[]
	 */
	private const FORBIDDEN_CHARS = array( ';', '{', '}', '<', '>', '\\', '/*', '"', "'", '[', ']' );

	/**
	 * Substrings that make a value unsafe (matched ASCII case-insensitively).
	 *
	 * @var string[]
	 */
	private const FORBIDDEN_WORDS = array( 'url(', 'expression(', '@import' );

	/**
	 * The only url() allowed, and only inside backgroundImage: an unquoted
	 * http(s) / protocol-relative URL or a site-absolute path, ASCII only, with no
	 * whitespace, quote or parenthesis (the editor percent-encodes those).
	 */
	public const SAFE_BG_URL = '#\A(?:(?:https?:)?//[A-Za-z0-9]|/(?!/))[A-Za-z0-9._~:/?\#@!$&*+,=%-]*\z#';

	/**
	 * Longest url() content accepted.
	 */
	public const MAX_BG_URL = 2000;

	/**
	 * Characters a selector may contain (ASCII only, plain space, no PCRE \s).
	 */
	private const SELECTOR_PATTERN = '/\A[A-Za-z0-9_\-.#:>, \[\]="\'()*+~]+\z/';

	/**
	 * Largest integer magnitude accepted (JavaScript Number.MAX_SAFE_INTEGER).
	 */
	private const MAX_SAFE_INTEGER = 9007199254740991;

	/**
	 * Compile a weeStyle attribute value to CSS for one selector.
	 *
	 * @param string $selector CSS selector.
	 * @param mixed  $weeStyle Raw `weeStyle` attribute value.
	 */
	public static function compile( string $selector, mixed $weeStyle ): string {
		if ( ! is_array( $weeStyle ) || ! self::is_safe_selector( $selector ) ) {
			return '';
		}

		$css = '';

		foreach ( self::DEVICES as $device ) {
			if ( ! isset( $weeStyle[ $device ] ) || ! is_array( $weeStyle[ $device ] ) ) {
				continue;
			}

			$declarations = self::declarations( $weeStyle[ $device ] );

			if ( array() === $declarations ) {
				continue;
			}

			$css .= self::wrap( $device, $selector . '{' . implode( ';', $declarations ) . '}' );
		}

		foreach ( self::STATES as $state => $suffix ) {
			if ( ! isset( $weeStyle[ $state ] ) || ! is_array( $weeStyle[ $state ] ) ) {
				continue;
			}

			$declarations = self::declarations( $weeStyle[ $state ] );

			if ( array() !== $declarations ) {
				$css .= $selector . $suffix . '{' . implode( ';', $declarations ) . '}';
			}
		}

		// wee-patch-920: "Active slide" state - the node itself or anything inside the current slider card.
		if ( isset( $weeStyle['slide'] ) && is_array( $weeStyle['slide'] ) ) {
			$declarations = self::declarations( $weeStyle['slide'] );

			if ( array() !== $declarations ) {
				$css .= $selector . '.is-slide-active,.is-slide-active ' . $selector . '{' . implode( ';', $declarations ) . '}';
			}
		}

		return $css;
	}

	/**
	 * CSS that hides a selector on the given devices.
	 *
	 * @param string   $selector CSS selector.
	 * @param string[] $devices  Device names; unknown names are ignored.
	 */
	public static function hide( string $selector, array $devices ): string {
		if ( ! self::is_safe_selector( $selector ) ) {
			return '';
		}

		$tablet_min  = self::BREAKPOINTS['mobile'] + 1;
		$desktop_min = self::BREAKPOINTS['tablet'] + 1;
		$rule        = $selector . '{display:none}';
		$queries     = array(
			'desktop' => '(min-width:' . $desktop_min . 'px)',
			'tablet'  => '(min-width:' . $tablet_min . 'px) and (max-width:' . self::BREAKPOINTS['tablet'] . 'px)',
			'mobile'  => '(max-width:' . self::BREAKPOINTS['mobile'] . 'px)',
		);

		$css = '';

		foreach ( self::DEVICES as $device ) {
			if ( in_array( $device, $devices, true ) ) {
				$css .= '@media ' . $queries[ $device ] . '{' . $rule . '}';
			}
		}

		return $css;
	}

	/**
	 * Wrap a rule in the media query for its device.
	 */
	private static function wrap( string $device, string $rule ): string {
		if ( 'desktop' === $device ) {
			return $rule;
		}

		return '@media (max-width:' . self::BREAKPOINTS[ $device ] . 'px){' . $rule . '}';
	}

	/**
	 * Declarations for one device, in whitelist order.
	 *
	 * @param array<mixed> $props Properties for one device.
	 * @return string[]
	 */
	private static function declarations( array $props ): array {
		$out = array();

		foreach ( self::PROPERTIES as $key => $css_property ) {
			if ( ! array_key_exists( $key, $props ) ) {
				continue;
			}

			$raw = $props[ $key ];

			if ( is_array( $raw ) ) {
				if ( in_array( $key, self::BOX_PROPERTIES, true ) ) {
					array_push( $out, ...self::box_declarations( $css_property, $raw ) );
				}
				continue;
			}

			$value = self::clean_value( $raw, $key );

			if ( null !== $value ) {
				$out[] = $css_property . ':' . $value;

				if ( isset( self::PREFIXED[ $key ] ) ) {
					$out[] = self::PREFIXED[ $key ] . ':' . $value;
				}
			}
		}

		return $out;
	}

	/**
	 * Declarations for a {top,right,bottom,left} box value.
	 *
	 * @param string       $css_property 'padding' or 'margin'.
	 * @param array<mixed> $box          Box value.
	 * @return string[]
	 */
	private static function box_declarations( string $css_property, array $box ): array {
		$sides = array();

		foreach ( self::SIDES as $side ) {
			if ( ! array_key_exists( $side, $box ) || is_array( $box[ $side ] ) ) {
				continue;
			}

			$value = self::clean_value( $box[ $side ] );

			if ( null !== $value ) {
				$sides[ $side ] = $value;
			}
		}

		if ( count( self::SIDES ) === count( $sides ) ) {
			return array( $css_property . ':' . implode( ' ', $sides ) );
		}

		$out = array();

		foreach ( $sides as $side => $value ) {
			$out[] = $css_property . '-' . $side . ':' . $value;
		}

		return $out;
	}

	/**
	 * Cast a scalar to a trimmed string and validate it, or return null.
	 *
	 * @param mixed $raw Raw value.
	 */
	private static function clean_value( mixed $raw, string $key = '' ): ?string {
		if ( is_int( $raw ) ) {
			if ( $raw > self::MAX_SAFE_INTEGER || $raw < -self::MAX_SAFE_INTEGER ) {
				return null;
			}
			$value = (string) $raw;
		} elseif ( is_string( $raw ) ) {
			$value = $raw;
		} else {
			return null;
		}

		$value = trim( $value, " \t\n\r\f\v" );

		if ( '' === $value || 1 === preg_match( '/[\x00-\x1F\x7F]/', $value ) ) {
			return null;
		}

		$urls = array();

		if ( 'backgroundImage' === $key ) {
			$value = self::protect_urls( $value, $urls );

			if ( null === $value ) {
				return null;
			}
		}

		foreach ( self::FORBIDDEN_CHARS as $needle ) {
			if ( false !== strpos( $value, $needle ) ) {
				return null;
			}
		}

		$lower = strtr( $value, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz' );

		foreach ( self::FORBIDDEN_WORDS as $needle ) {
			if ( str_contains( $lower, $needle ) ) {
				return null;
			}
		}

		if ( ! self::is_balanced( $value, '(', ')' ) ) {
			return null;
		}

		return array() === $urls ? $value : strtr( $value, $urls );
	}

	/**
	 * Swap every vetted url() for a placeholder so the injection checks never see it;
	 * clean_value() puts them back afterwards. A url() that is not vetted stays in the
	 * text and is rejected by the `url(` rule.
	 *
	 * @param string               $value Trimmed value.
	 * @param array<string,string> $urls  Receives placeholder => url(...).
	 * @return string|null Value with placeholders, or null when it already holds one.
	 */
	private static function protect_urls( string $value, array &$urls ): ?string {
		if ( false !== stripos( $value, 'wee-url-' ) ) {
			return null;
		}

		$out = preg_replace_callback(
			'/url\(([^()]*)\)/i',
			static function ( array $m ) use ( &$urls ): string {
				$inner = trim( $m[1], " \t" );

				if ( strlen( $inner ) > self::MAX_BG_URL || false !== strpos( $inner, '/*' ) || 1 !== preg_match( self::SAFE_BG_URL, $inner ) ) {
					return $m[0];
				}

				$token          = 'wee-url-' . count( $urls ) . 'x';
				$urls[ $token ] = 'url(' . $inner . ')';

				return $token;
			},
			$value
		);

		return null === $out ? null : $out;
	}

	/**
	 * True when every opener has a closer and none closes before it opens.
	 */
	private static function is_balanced( string $value, string $open, string $close ): bool {
		$depth = 0;

		foreach ( str_split( $value ) as $char ) {
			if ( $open === $char ) {
				++$depth;
			} elseif ( $close === $char ) {
				--$depth;
				if ( $depth < 0 ) {
					return false;
				}
			}
		}

		return 0 === $depth;
	}

	/**
	 * True when the selector is non-blank, uses only allowed characters and has
	 * balanced () and [] and an even number of each quote character.
	 */
	private static function is_safe_selector( string $selector ): bool {
		return '' !== trim( $selector, ' ' )
			&& 1 === preg_match( self::SELECTOR_PATTERN, $selector )
			&& 0 === substr_count( $selector, '"' ) % 2
			&& 0 === substr_count( $selector, "'" ) % 2
			&& self::is_balanced( $selector, '(', ')' )
			&& self::is_balanced( $selector, '[', ']' );
	}
}
