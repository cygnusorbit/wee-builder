<?php
/**
 * Column layout CSS: the per-node CSS of containers (gaps) and columns
 * (widths per device, spacing between children).
 *
 * This class is mirrored byte for byte by `src/editor/style/columnCss.js`.
 * Both are held in lockstep by the shared fixture
 * `tests/fixtures/layout/column-css.json`. Change a rule here and you must
 * change the fixture and the JavaScript mirror in the same commit.
 *
 * CANONICAL RULES (the JavaScript mirror must follow them exactly)
 *
 * 1. css( selector, spec ). The selector must be one class selector:
 *    `.` followed by a letter and then letters, digits, `_` or `-`
 *    (ASCII). Otherwise, or when spec is not an array/object, the result is ''.
 * 2. spec.type is 'container' or 'column' (missing = 'column'); any other
 *    value gives ''.
 * 3. Integers: a value is used only when it is an integer (PHP int; JS
 *    Number.isSafeInteger) with magnitude <= 9007199254740991. It is then
 *    clamped to the field's range. Any other value (string, float, bool,
 *    null) means the default.
 *      container: columnGap 0..120 (default 20), rowGap 0..120 (default 20)
 *      column:    gap 0..120 (default 20; the parent container's columnGap),
 *                 spacing 0..200 (default 0)
 * 4. Widths are fraction keys from WIDTHS (`n_d`, n < d, or `1_1`).
 *    column width: a key from WIDTHS, else '1_1'. widthTablet and
 *    widthMobile: a key from WIDTHS, else '' (unset).
 * 5. Container output: `SEL{column-gap:Gpx;row-gap:Rpx}` (always both).
 * 6. Column flex-basis for n_d with gap G:
 *      n == d          -> `100%`
 *      G == 0          -> `calc(100% * n / d)`
 *      otherwise       -> `calc(100% * n / d - Gpx * (d - n) / d)`
 *    with (d - n) written as its integer value. That is
 *    basis = f * 100% - G * (1 - f), f = n / d, so the bases of columns whose
 *    fractions add up to 1 plus the (count - 1) gaps add up to exactly 100%.
 * 7. Column output, in this order:
 *    a. desktop `SEL{flex:0 0 BASIS}`, with `;row-gap:Spx` appended inside
 *       the rule when spacing S > 0;
 *    b. tablet: effective width = widthTablet, or width when unset. When it
 *       differs from width: `@media (max-width:1024px){SEL{flex:0 0 BASIS}}`;
 *    c. mobile: effective width = widthMobile, or '1_1' when unset (columns
 *       stack). When it differs from the tablet effective width:
 *       `@media (max-width:767px){SEL{flex:0 0 BASIS}}`.
 *    Breakpoints are Style\Compiler::BREAKPOINTS.
 *
 * The output never contains `<`, `>`, quotes or `;}` injection: every value
 * comes from a fixed list or is an integer.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Style;

defined( 'ABSPATH' ) || exit;

final class ColumnCss {

	/**
	 * Column width keys (fraction `n_d`), in panel order.
	 *
	 * @var string[]
	 */
	public const WIDTHS = array( '1_1', '1_2', '1_3', '2_3', '1_4', '3_4', '1_5', '2_5', '3_5', '4_5', '1_6', '5_6' );

	/**
	 * Default gap between columns (px).
	 */
	public const DEFAULT_GAP = 20;

	/**
	 * Largest gap (px).
	 */
	public const MAX_GAP = 120;

	/**
	 * Largest spacing between a column's children (px).
	 */
	public const MAX_SPACING = 200;

	/**
	 * Largest integer magnitude accepted (JavaScript Number.MAX_SAFE_INTEGER).
	 */
	private const MAX_SAFE_INTEGER = 9007199254740991;

	/**
	 * One class selector.
	 */
	private const SELECTOR_PATTERN = '/\A\.[A-Za-z][A-Za-z0-9_-]*\z/';

	/**
	 * CSS for a container or a column.
	 *
	 * @param string $selector One class selector, e.g. `.wee-n-n_1a2b3c4d`.
	 * @param mixed  $spec     See the class comment.
	 */
	public static function css( string $selector, mixed $spec ): string {
		if ( ! is_array( $spec ) || 1 !== preg_match( self::SELECTOR_PATTERN, $selector ) ) {
			return '';
		}

		$type = array_key_exists( 'type', $spec ) ? $spec['type'] : 'column';

		if ( 'container' === $type ) {
			$column_gap = self::int( $spec['columnGap'] ?? null, 0, self::MAX_GAP, self::DEFAULT_GAP );
			$row_gap    = self::int( $spec['rowGap'] ?? null, 0, self::MAX_GAP, self::DEFAULT_GAP );

			return $selector . '{column-gap:' . $column_gap . 'px;row-gap:' . $row_gap . 'px}';
		}

		if ( 'column' !== $type ) {
			return '';
		}

		$width   = self::width( $spec['width'] ?? null, '1_1' );
		$tablet  = self::width( $spec['widthTablet'] ?? null, '' );
		$mobile  = self::width( $spec['widthMobile'] ?? null, '' );
		$gap     = self::int( $spec['gap'] ?? null, 0, self::MAX_GAP, self::DEFAULT_GAP );
		$spacing = self::int( $spec['spacing'] ?? null, 0, self::MAX_SPACING, 0 );

		$css = $selector . '{flex:0 0 ' . self::basis( $width, $gap ) . ( $spacing > 0 ? ';row-gap:' . $spacing . 'px' : '' ) . '}';

		// wee-patch-290: site-wide fallbacks (WeellooW Options > Builder Elements > Column).
		$fb           = function_exists( 'apply_filters' ) ? apply_filters( 'wee_builder_column_fallbacks', array( 'tablet' => '', 'mobile' => '1_1' ) ) : array();
		$fb           = is_array( $fb ) ? $fb : array();
		$tablet_width = '' !== $tablet ? $tablet : ( '1_1' === ( $fb['tablet'] ?? '' ) ? '1_1' : $width );

		if ( $tablet_width !== $width ) {
			$css .= '@media (max-width:' . Compiler::BREAKPOINTS['tablet'] . 'px){' . $selector . '{flex:0 0 ' . self::basis( $tablet_width, $gap ) . '}}';
		}

		$mobile_width = '' !== $mobile ? $mobile : ( '' === ( $fb['mobile'] ?? '1_1' ) ? $tablet_width : '1_1' );

		if ( $mobile_width !== $tablet_width ) {
			$css .= '@media (max-width:' . Compiler::BREAKPOINTS['mobile'] . 'px){' . $selector . '{flex:0 0 ' . self::basis( $mobile_width, $gap ) . '}}';
		}

		return $css;
	}

	/**
	 * A width key from WIDTHS, or $fallback.
	 *
	 * @param mixed  $value    Raw value.
	 * @param string $fallback Fallback.
	 */
	public static function width( mixed $value, string $fallback ): string {
		return is_string( $value ) && in_array( $value, self::WIDTHS, true ) ? $value : $fallback;
	}

	/**
	 * flex-basis for a width key and gap (rule 6).
	 *
	 * @param string $width Width key from WIDTHS.
	 * @param int    $gap   Gap in px.
	 */
	public static function basis( string $width, int $gap ): string {
		list( $n, $d ) = array_map( 'intval', explode( '_', $width ) );

		if ( $n === $d ) {
			return '100%';
		}

		if ( 0 === $gap ) {
			return 'calc(100% * ' . $n . ' / ' . $d . ')';
		}

		return 'calc(100% * ' . $n . ' / ' . $d . ' - ' . $gap . 'px * ' . ( $d - $n ) . ' / ' . $d . ')';
	}

	/**
	 * Integer within [$min, $max], or $default for anything that is not an int.
	 *
	 * @param mixed $value   Raw value.
	 * @param int   $min     Minimum.
	 * @param int   $max     Maximum.
	 * @param int   $default Default.
	 */
	private static function int( mixed $value, int $min, int $max, int $default ): int {
		if ( ! is_int( $value ) || $value > self::MAX_SAFE_INTEGER || $value < -self::MAX_SAFE_INTEGER ) {
			return $default;
		}

		return max( $min, min( $max, $value ) );
	}
}
