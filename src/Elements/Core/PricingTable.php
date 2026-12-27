<?php
/**
 * Pricing table element: every plan in one widget. General settings (period switch, labels, columns, style,
 * discount chip, bill-text templates) sit on the element; each plan is a row of the "Plans" repeater.
 * The Yearly / Monthly switch lives inside the widget (assets/widgets.js) and the page also works without
 * JavaScript (the default period shows). Prices are typed once as numbers: the widget works out the yearly
 * total, the saving and the discount percentage itself.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;

defined( 'ABSPATH' ) || exit;

final class PricingTable extends WidgetBase {

	private const MAX_PLANS = 8;

	public function type(): string {
		return 'pricing-table';
	}

	public function label(): string {
		return __( 'Pricing table', 'wee-builder' );
	}

	public function schema(): array {
		$plan = array(
			$this->f_text( 'name', __( 'Plan name', 'wee-builder' ), __( 'Plan', 'wee-builder' ) ),
			$this->f_text( 'topLabel', __( 'Top label', 'wee-builder' ), '' ),
			$this->f_text( 'tagline', __( 'Tagline', 'wee-builder' ), '' ),
			$this->f_text( 'monthly', __( 'Monthly', 'wee-builder' ), '10' ),
			$this->f_text( 'yearly', __( 'Yearly', 'wee-builder' ), '' ),
			$this->f_text( 'customPrice', __( 'Custom price', 'wee-builder' ), '' ),
			$this->f_text( 'customNote', __( 'Custom note', 'wee-builder' ), '' ),
			array( 'key' => 'accent', 'label' => __( 'Accent', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			$this->f_toggle( 'featured', __( 'Highlight this plan', 'wee-builder' ), false ),
			$this->f_text( 'buttonText', __( 'Button text', 'wee-builder' ), __( 'Get started', 'wee-builder' ) ),
			array( 'key' => 'buttonLink', 'label' => __( 'Button link', 'wee-builder' ), 'type' => 'link', 'default' => array( 'url' => '', 'target' => '', 'rel' => '' ) ),
			array( 'key' => 'buttonIcon', 'label' => __( 'Button icon', 'wee-builder' ), 'type' => 'icon', 'default' => '' ),
			$this->f_text( 'featuresLabel', __( 'Features heading', 'wee-builder' ), __( 'What you get', 'wee-builder' ) ),
			$this->f_text( 'ribbon', __( 'Ribbon', 'wee-builder' ), '' ),
			$this->f_text( 'nameMonthly', __( 'Plan name (empty = same)', 'wee-builder' ), '' ),
			$this->f_area( 'noteMonthlyText', __( 'Note (empty = same)', 'wee-builder' ), '' ),
			$this->f_text( 'perText', __( 'Suffix', 'wee-builder' ), '' ),
			$this->f_area( 'noteText', __( 'Note under price (one line per row)', 'wee-builder' ), '' ),
			$this->f_area( 'perfectFor', __( 'Footer lines (one per line)', 'wee-builder' ), '' ),
			$this->f_text( 'guarantee', __( 'Line under the button (e.g. guarantee)', 'wee-builder' ), '' ),
			$this->f_area( 'features', __( 'Features (one per line, **bold** allowed)', 'wee-builder' ), "Feature one\nFeature two\nFeature three" ),
		);

		$plan = self::arrange( $plan, array(
			array( '', array( 'name' => 2, 'topLabel' => 2, 'tagline' => 1 ) ),
			array( __( 'Price', 'wee-builder' ), array( 'monthly' => 3, 'yearly' => 3, 'perText' => 3, 'customPrice' => 2, 'customNote' => 2, 'noteText' => 1 ) ),
			array( __( 'Button', 'wee-builder' ), array( 'buttonText' => 1, 'buttonIcon' => 1, 'buttonLink' => 1, 'guarantee' => 1 ) ),
			array( __( 'Highlight', 'wee-builder' ), array( 'featured' => 1, 'accent' => 2, 'ribbon' => 2 ) ),
			array( __( 'Monthly period', 'wee-builder' ), array( 'nameMonthly' => 1, 'noteMonthlyText' => 1 ) ),
			array( __( 'Features', 'wee-builder' ), array( 'featuresLabel' => 1, 'features' => 1, 'perfectFor' => 1 ) ),
		) ); // wee-patch-1435

		$plans = array(
			array( 'name' => 'Basic', 'topLabel' => 'Plan', 'tagline' => 'For getting started', 'monthly' => '10', 'yearly' => '8', 'buttonText' => 'Get Basic', 'buttonIcon' => 'arrow-right', 'featuresLabel' => 'What you get', 'features' => "1,000 credits / month\nEmail support\nYou own it forever" ),
			array( 'name' => 'Pro', 'topLabel' => 'Most popular', 'tagline' => 'For serious creators', 'monthly' => '35', 'yearly' => '28', 'buttonText' => 'Get Pro', 'buttonIcon' => 'arrow-right', 'featuresLabel' => 'What you get', 'features' => "3,750 credits / month\nPriority support\nYou own it forever" ),
			array( 'name' => 'Enterprise', 'topLabel' => 'For teams', 'tagline' => 'For studios and power users', 'customPrice' => 'Custom', 'customNote' => 'Bespoke volume & terms', 'buttonText' => 'Contact us', 'buttonIcon' => 'arrow-right', 'featuresLabel' => 'Everything in Pro, plus', 'features' => "Bespoke credit allocation\nSupport SLAs" ),
		);

		$main = array(
			array(
				'key'         => 'plans',
				'label'       => __( 'Plans', 'wee-builder' ),
				'type'        => 'repeater',
				'min'         => 1,
				'max'         => self::MAX_PLANS,
				'title_key'   => 'name',
				'item_schema' => $plan,
				'default'     => $plans,
			),
			array(
				'key'         => 'partStyles',
				'label'       => __( 'Part styles (restyle any part of the table)', 'wee-builder' ),
				'type'        => 'repeater',
				'min'         => 0,
				'max'         => 40,
				'title_key'   => 'part',
				'item_schema' => $this->part_schema(),
				'default'     => array(),
			),
			$this->f_toggle( 'showSwitch', __( 'Show the Yearly / Monthly switch', 'wee-builder' ), true ),
			$this->f_select( 'defaultPeriod', __( 'Default period', 'wee-builder' ), array( 'yearly' => __( 'Yearly', 'wee-builder' ), 'monthly' => __( 'Monthly', 'wee-builder' ) ), 'yearly' ),
			$this->f_toggle( 'remember', __( 'Remember the visitor\'s choice', 'wee-builder' ), true ),
			$this->f_select( 'switchStyle', __( 'Switch style', 'wee-builder' ), array( 'segmented' => __( 'Two buttons', 'wee-builder' ), 'slide' => __( 'Slide switch', 'wee-builder' ) ), 'segmented' ),
			$this->f_text( 'yearlyLabel', __( 'Yearly label', 'wee-builder' ), __( 'Yearly', 'wee-builder' ) ),
			$this->f_text( 'monthlyLabel', __( 'Monthly label', 'wee-builder' ), __( 'Monthly', 'wee-builder' ) ),
			$this->f_text( 'noteYearly', __( 'Note, yearly ({percent} = discount)', 'wee-builder' ), '{percent}% off · ends soon' ),
			$this->f_text( 'noteMonthly', __( 'Note, monthly', 'wee-builder' ), 'Switch to yearly · save {percent}%' ),
			$this->f_text( 'noteRight', __( 'Right-hand note', 'wee-builder' ), __( 'Prices in USD', 'wee-builder' ) ),
			$this->f_text( 'currency', __( 'Currency', 'wee-builder' ), '$' ),
			$this->f_text( 'perMonth', __( 'Suffix', 'wee-builder' ), ' /mo' ),
			$this->f_number( 'billMonths', __( 'Months billed', 'wee-builder' ), 12, 1, 12 ),
			$this->f_text( 'wasLabel', __( 'Text before struck price', 'wee-builder' ), '' ),
			$this->f_toggle( 'showStrike', __( 'Strike the monthly price', 'wee-builder' ), true ),
			$this->f_toggle( 'showChip', __( 'Show the discount chip', 'wee-builder' ), true ),
			$this->f_text( 'chipYearly', __( 'Yearly {percent}', 'wee-builder' ), '{percent}% off' ),
			$this->f_text( 'chipMonthly', __( 'Monthly', 'wee-builder' ), __( 'Monthly', 'wee-builder' ) ),
			$this->f_text( 'billYearly', __( 'Yearly {total}', 'wee-builder' ), '{total} billed yearly' ),
			$this->f_text( 'saveText', __( 'Saving {save}', 'wee-builder' ), 'Save {save}' ),
			$this->f_text( 'billMonthly', __( 'Monthly', 'wee-builder' ), __( 'Billed monthly · no lock-in', 'wee-builder' ) ),
			$this->f_toggle( 'showTop', __( 'Show the top label row', 'wee-builder' ), true ),
			$this->f_toggle( 'showNumbers', __( 'Number the plans (01, 02...)', 'wee-builder' ), true ),
			$this->f_select( 'columns', __( 'Columns', 'wee-builder' ), array( '0' => __( 'One per plan', 'wee-builder' ), '2' => '2', '3' => '3', '4' => '4' ), '0' ),
			$this->f_select( 'layout', __( 'Style', 'wee-builder' ), array( 'grid' => __( 'Lattice: joined hairline grid', 'wee-builder' ), 'cards' => __( 'Clean cards', 'wee-builder' ), 'pop' => __( 'Pop: bold borders, hard shadow', 'wee-builder' ), 'bloom' => __( 'Bloom: soft and rounded', 'wee-builder' ), 'minimal' => __( 'Minimal: lines only', 'wee-builder' ) ), 'grid' ),
			$this->f_number( 'maxWidth', __( 'Max width', 'wee-builder' ), 1278, 480, 2000, 'px' ),
			array( 'key' => 'cardBg', 'label' => __( 'Card background', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'lineColor', 'label' => __( 'Line colour', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
		);

		return self::arrange( $main, array(
			array( '', array( 'plans' => 1 ) ),
			array( __( 'Switch', 'wee-builder' ), array( 'showSwitch' => 1, 'remember' => 1, 'yearlyLabel' => 2, 'monthlyLabel' => 2, 'defaultPeriod' => 1, 'noteYearly' => 1, 'noteMonthly' => 1, 'noteRight' => 1 ) ),
			array( __( 'Price', 'wee-builder' ), array( 'currency' => 3, 'perMonth' => 3, 'billMonths' => 3, 'wasLabel' => 1, 'showStrike' => 1 ) ),
			array( __( 'Discount chip', 'wee-builder' ), array( 'showChip' => 1, 'chipYearly' => 2, 'chipMonthly' => 2 ) ),
			array( __( 'Billing lines', 'wee-builder' ), array( 'billYearly' => 2, 'saveText' => 2, 'billMonthly' => 1 ) ),
			array( __( 'Layout', 'wee-builder' ), array( 'layout' => 1, 'columns' => 2, 'maxWidth' => 2, 'showTop' => 1, 'showNumbers' => 1 ) ),
			array( '', array( 'partStyles' => 1 ) ),
		) ); // wee-patch-1435
	}

	private const PARTS = array(
		'card'          => '.wee-ptable__plan',
		'featured'      => '.wee-ptable__plan--featured',
		'top'           => '.wee-ptable__top',
		'body'          => '.wee-ptable__body',
		'name'          => '.wee-ptable__name',
		'tagline'       => '.wee-ptable__tag',
		'price'         => '.wee-ptable__price',
		'amount'        => '.wee-ptable__amount',
		'was'           => '.wee-ptable__was',
		'per'           => '.wee-ptable__per',
		'bill'          => '.wee-ptable__bill',
		'save'          => '.wee-ptable__save',
		'chip'          => '.wee-ptable__chip',
		'button'        => '.wee-ptable__btn',
		'featuresLabel' => '.wee-ptable__fl',
		'features'      => '.wee-ptable__features',
		'feature'       => '.wee-ptable__features li',
		'featureStrong' => '.wee-ptable__features strong',
		'ribbon'        => '.wee-ptable__ribbon',
		'currency'      => '.wee-ptable__cur',
		'grid'          => '.wee-ptable__grid',
		'featureIcon'   => '.wee-ptable__features .wee-w-icon',
		'bar'           => '.wee-ptable__bar',
		'perfectFor'    => '.wee-ptable__perfect',
		'perfectNext'   => '.wee-ptable__perfect + .wee-ptable__perfect',
		'guarantee'     => '.wee-ptable__guar',
		'switch'        => '.wee-ptable__sw',
		'segment'       => '.wee-ptable__seg',
		'segmentOn'     => '.wee-ptable__seg[aria-pressed="true"]',
		'note'          => '.wee-ptable__note',
	);

	/**
	 * wee-patch-1435: orders the fields by block and marks each with its group and how many share a row.
	 * Fields no block lists stay at the end, unchanged.
	 *
	 * @param array<int,array<string,mixed>>                  $fields Fields.
	 * @param array<int,array{0:string,1:array<string,int>}> $blocks Group title and key => fields per row.
	 * @return array<int,array<string,mixed>>
	 */
	private static function arrange( array $fields, array $blocks ): array {
		$by_key = array_column( $fields, null, 'key' );
		$out    = array();

		foreach ( $blocks as list( $group, $keys ) ) {
			foreach ( $keys as $key => $cols ) {
				if ( ! isset( $by_key[ $key ] ) ) {
					continue;
				}

				$out[] = $by_key[ $key ] + array_filter( array( 'group' => $group, 'cols' => $cols > 1 ? $cols : 0 ) );
				unset( $by_key[ $key ] );
			}
		}

		return array_merge( $out, array_values( $by_key ) );
	}

	/**
	 * Item schema of one part-style row.
	 *
	 * @return array<int,array<string,mixed>>
	 */
	private function part_schema(): array {
		$parts = array();

		foreach ( array_keys( self::PARTS ) as $k ) {
			$parts[ $k ] = ucfirst( (string) preg_replace( '/([A-Z])/', ' $1', $k ) );
		}

		$rows = array(
			$this->f_select( 'part', __( 'Part', 'wee-builder' ), $parts, 'card' ),
			$this->f_select( 'device', __( 'Applies on', 'wee-builder' ), array( '' => __( 'All screens', 'wee-builder' ), 'tablet' => __( 'Tablet and smaller (up to 1024px)', 'wee-builder' ), 'mobile' => __( 'Mobile (up to 700px)', 'wee-builder' ) ), '' ),
			array( 'key' => 'color', 'label' => __( 'Text', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'bg', 'label' => __( 'Background', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'font', 'label' => __( 'Font family', 'wee-builder' ), 'type' => 'font', 'default' => '' ),
			array( 'key' => 'size', 'label' => __( 'Size', 'wee-builder' ), 'type' => 'dimension', 'default' => '' ),
			$this->f_select( 'weight', __( 'Weight', 'wee-builder' ), array( '' => __( 'Default', 'wee-builder' ), 'normal' => 'Normal', 'bold' => 'Bold', '100' => '100', '200' => '200', '300' => '300', '400' => '400', '500' => '500', '600' => '600', '700' => '700', '800' => '800', '900' => '900' ), '' ), // wee-patch-1440
			array( 'key' => 'lineHeight', 'label' => __( 'Line height', 'wee-builder' ), 'type' => 'dimension', 'default' => '', 'units' => array( '', 'px', 'em', 'rem' ) ),
			array( 'key' => 'letterSpacing', 'label' => __( 'Spacing', 'wee-builder' ), 'type' => 'dimension', 'default' => '', 'units' => array( 'px', 'em', 'rem' ) ),
			$this->f_select( 'transform', __( 'Case', 'wee-builder' ), array( '' => __( 'Default', 'wee-builder' ), 'none' => 'Normal', 'uppercase' => 'UPPERCASE', 'capitalize' => 'Capitalize' ), '' ),
			array( 'key' => 'padding', 'label' => __( 'Padding', 'wee-builder' ), 'type' => 'sides', 'default' => '' ),
			array( 'key' => 'margin', 'label' => __( 'Margin', 'wee-builder' ), 'type' => 'sides', 'default' => '' ),
			array( 'key' => 'gap', 'label' => __( 'Gap', 'wee-builder' ), 'type' => 'dimension', 'default' => '' ),
			array( 'key' => 'borderWidth', 'label' => __( 'Border width', 'wee-builder' ), 'type' => 'sides', 'default' => '', 'units' => array( 'px', 'em', 'rem' ) ),
			array( 'key' => 'borderColor', 'label' => __( 'Border', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'radius', 'label' => __( 'Radius', 'wee-builder' ), 'type' => 'sides', 'default' => '', 'corners' => true, 'units' => array( 'px', '%', 'em', 'rem' ) ),
			$this->f_text( 'shadow', __( 'Shadow (e.g. 6px 6px 0 #000)', 'wee-builder' ), '' ),
			array( 'key' => 'width', 'label' => __( 'Width', 'wee-builder' ), 'type' => 'dimension', 'default' => '' ),
			$this->f_select( 'flow', __( 'Direction', 'wee-builder' ), array( '' => __( 'Default', 'wee-builder' ), 'column' => __( 'Vertical (lets Order re-sequence them)', 'wee-builder' ), 'row' => __( 'Horizontal', 'wee-builder' ), 'wrap' => __( 'Horizontal, wrapping', 'wee-builder' ), 'rowrev' => __( 'Horizontal, reversed', 'wee-builder' ) ), '' ),
			$this->f_select( 'align', __( 'Align', 'wee-builder' ), array( '' => __( 'Default', 'wee-builder' ), 'flex-start' => __( 'Start', 'wee-builder' ), 'center' => __( 'Centre', 'wee-builder' ), 'flex-end' => __( 'End', 'wee-builder' ), 'stretch' => __( 'Stretch', 'wee-builder' ) ), '' ),
			$this->f_select( 'display', __( 'Display', 'wee-builder' ), array( '' => __( 'Default', 'wee-builder' ), 'none' => __( 'Hidden', 'wee-builder' ), 'block' => 'Block', 'inline-block' => 'Inline block', 'flex' => 'Flex' ), '' ),
			$this->f_select( 'decoration', __( 'Decoration', 'wee-builder' ), array( '' => __( 'Default', 'wee-builder' ), 'none' => __( 'None', 'wee-builder' ), 'line-through' => __( 'Strike-through', 'wee-builder' ), 'underline' => __( 'Underline', 'wee-builder' ) ), '' ),
			$this->f_select( 'justify', __( 'Justify', 'wee-builder' ), array( '' => __( 'Default', 'wee-builder' ), 'flex-start' => __( 'Start', 'wee-builder' ), 'center' => __( 'Centre', 'wee-builder' ), 'flex-end' => __( 'End', 'wee-builder' ), 'space-between' => __( 'Space between', 'wee-builder' ) ), '' ),
			$this->f_select( 'textAlign', __( 'Text align', 'wee-builder' ), array( '' => __( 'Default', 'wee-builder' ), 'left' => __( 'Left', 'wee-builder' ), 'center' => __( 'Centre', 'wee-builder' ), 'right' => __( 'Right', 'wee-builder' ) ), '' ),
			$this->f_select( 'valign', __( 'Vertical', 'wee-builder' ), array( '' => __( 'Default', 'wee-builder' ), 'baseline' => __( 'Baseline', 'wee-builder' ), 'top' => __( 'Top', 'wee-builder' ), 'middle' => __( 'Middle', 'wee-builder' ), 'super' => __( 'Superscript', 'wee-builder' ) ), '' ),
			array( 'key' => 'height', 'label' => __( 'Height', 'wee-builder' ), 'type' => 'dimension', 'default' => '' ),
			$this->f_text( 'inset', __( 'Position offsets: top right bottom left (e.g. -34px 0 auto auto)', 'wee-builder' ), '' ),
			$this->f_text( 'rotate', __( 'Rotate (deg)', 'wee-builder' ), '' ),
			$this->f_text( 'origin', __( 'Rotate origin', 'wee-builder' ), '' ),
			$this->f_text( 'grow', __( 'Grow', 'wee-builder' ), '' ),
			$this->f_text( 'order', __( 'Order', 'wee-builder' ), '' ),
			array( 'key' => 'flexBasis', 'label' => __( 'Basis', 'wee-builder' ), 'type' => 'dimension', 'default' => '' ),
			array( 'key' => 'minHeight', 'label' => __( 'Min height', 'wee-builder' ), 'type' => 'dimension', 'default' => '' ),
		);

		return self::arrange( $rows, array(
			array( '', array( 'part' => 2, 'device' => 2 ) ),
			array( __( 'Colours', 'wee-builder' ), array( 'color' => 1, 'bg' => 1, 'borderColor' => 1 ) ),
			array( __( 'Text', 'wee-builder' ), array( 'font' => 1, 'size' => 2, 'weight' => 2, 'lineHeight' => 2, 'letterSpacing' => 2, 'transform' => 2, 'decoration' => 2, 'textAlign' => 2, 'valign' => 2 ) ),
			array( __( 'Spacing and size', 'wee-builder' ), array( 'padding' => 1, 'margin' => 1, 'width' => 2, 'height' => 2, 'minHeight' => 2 ) ),
			array( __( 'Border and shadow', 'wee-builder' ), array( 'borderWidth' => 1, 'radius' => 1, 'shadow' => 1 ) ),
			array( __( 'Arrange', 'wee-builder' ), array( 'display' => 2, 'flow' => 2, 'align' => 2, 'justify' => 2, 'gap' => 2, 'order' => 2, 'grow' => 2, 'flexBasis' => 2 ) ),
			array( __( 'Position', 'wee-builder' ), array( 'inset' => 1, 'rotate' => 2, 'origin' => 2 ) ),
		) ); // wee-patch-1435
	}

	/**
	 * Scoped CSS from the part-style rows; every value is whitelisted.
	 */
	private function part_css( array $rows, string $scope ): string {
		$len  = '-?\d+(?:\.\d+)?(?:px|em|rem|%|vh|vw)?|auto';
		$css  = '';
		$maps = array(
			'size'          => array( 'font-size', '/\A(?:' . $len . ')\z/' ),
			'weight'        => array( 'font-weight', '/\A(?:[1-9]00|normal|bold)\z/' ),
			'lineHeight'    => array( 'line-height', '/\A(?:\d+(?:\.\d+)?(?:px|em|rem|%)?|normal)\z/' ),
			'letterSpacing' => array( 'letter-spacing', '/\A(?:' . $len . ')\z/' ),
			'padding'       => array( 'padding', '/\A(?:(?:' . $len . ')\s?){1,4}\z/' ),
			'margin'        => array( 'margin', '/\A(?:(?:' . $len . ')\s?){1,4}\z/' ),
			'gap'           => array( 'gap', '/\A(?:(?:' . $len . ')\s?){1,2}\z/' ),
			'borderWidth'   => array( 'border-width', '/\A(?:(?:' . $len . ')\s?){1,4}\z/' ),
			'radius'        => array( 'border-radius', '/\A(?:(?:' . $len . ')\s?){1,4}\z/' ),
			'width'         => array( 'width', '/\A(?:' . $len . '|auto|fit-content)\z/' ),
			'height'        => array( 'height', '/\A(?:' . $len . '|auto)\z/' ),
			'inset'         => array( 'inset', '/\A(?:(?:' . $len . '|auto)\s?){1,4}\z/' ),
			'origin'        => array( 'transform-origin', '/\A(?:left|right|center|top|bottom)(?: (?:left|right|center|top|bottom))?\z/' ),
			'grow'          => array( 'flex-grow', '/\A\d{1,2}\z/' ),
			'order'         => array( 'order', '/\A-?\d{1,2}\z/' ),
			'flexBasis'     => array( 'flex-basis', '/\A(?:' . $len . ')\z/' ),
			'minHeight'     => array( 'min-height', '/\A(?:' . $len . ')\z/' ),
			'shadow'        => array( 'box-shadow', '/\A(?:none|[0-9a-zA-Z#(),.\s%-]{1,120})\z/' ),
			'font'          => array( 'font-family', '/\A(?:var\(--(?:wee-font|wp--preset--font-family)--?[a-z0-9-]{1,60}\)|[A-Za-z0-9 ,\x27"_-]{1,90})\z/' ),
		);

		foreach ( $rows as $row ) {
			$part = $this->cell( $row, 'part' );

			if ( ! isset( self::PARTS[ $part ] ) ) {
				continue;
			}

			$d = '';

			foreach ( array( 'color' => 'color', 'bg' => 'background', 'borderColor' => 'border-color' ) as $k => $prop ) {
				$c  = $this->color( $this->cell( $row, $k ) );
				$d .= '' !== $c ? $prop . ':' . $c . ';' : '';
			}

			foreach ( $maps as $k => $def ) {
				$v = trim( $this->cell( $row, $k ) );

				if ( '' !== $v && 1 === preg_match( $def[1], $v ) ) {
					$d .= $def[0] . ':' . $v . ';';
				}
			}

			$rt = trim( $this->cell( $row, 'rotate' ) );
			$d .= 1 === preg_match( '/\A-?\d{1,3}\z/', $rt ) ? 'transform:rotate(' . $rt . 'deg);' : '';
			$fl = $this->cell( $row, 'flow' );
			$flows = array( 'column' => 'display:flex;flex-direction:column;', 'row' => 'display:flex;flex-direction:row;', 'wrap' => 'display:flex;flex-flow:row wrap;', 'rowrev' => 'display:flex;flex-direction:row-reverse;' );
			$d .= $flows[ $fl ] ?? '';
			$al = $this->cell( $row, 'align' );
			$d .= in_array( $al, array( 'flex-start', 'center', 'flex-end', 'stretch' ), true ) ? 'align-items:' . $al . ';' : '';
			$jc = $this->cell( $row, 'justify' );
			$d .= in_array( $jc, array( 'flex-start', 'center', 'flex-end', 'space-between' ), true ) ? 'justify-content:' . $jc . ';' : '';
			$ta = $this->cell( $row, 'textAlign' );
			$d .= in_array( $ta, array( 'left', 'center', 'right' ), true ) ? 'text-align:' . $ta . ';' : '';
			$va = $this->cell( $row, 'valign' );
			$d .= in_array( $va, array( 'baseline', 'top', 'middle', 'super' ), true ) ? 'vertical-align:' . $va . ';' : '';
			$dp = $this->cell( $row, 'display' );
			$d .= in_array( $dp, array( 'none', 'block', 'inline-block', 'flex' ), true ) ? 'display:' . $dp . ';' : '';
			$dc = $this->cell( $row, 'decoration' );
			$dec = in_array( $dc, array( 'none', 'line-through', 'underline' ), true ) ? $dc : '';
			$d  .= '' !== $dec ? 'text-decoration:' . $dec . ';' : '';
			$tf = $this->cell( $row, 'transform' );
			$d .= in_array( $tf, array( 'none', 'uppercase', 'capitalize' ), true ) ? 'text-transform:' . $tf . ';' : '';

			if ( '' !== $d ) {
				if ( '' !== trim( $this->cell( $row, 'borderWidth' ) ) ) {
					$d .= 'border-style:solid;';
				}

				$rule = $scope . ' ' . self::PARTS[ $part ] . '{' . $d . '}';
				$dv   = $this->cell( $row, 'device' );
				$css .= 'tablet' === $dv ? '@media(max-width:1024px){' . $rule . '}' : ( 'mobile' === $dv ? '@media(max-width:700px){' . $rule . '}' : $rule );
				$css .= '' !== $dec ? ( 'mobile' === $dv ? '@media(max-width:700px){' : ( 'tablet' === $dv ? '@media(max-width:1024px){' : '' ) ) . $scope . ' ' . self::PARTS[ $part ] . ' s{text-decoration:' . $dec . ';}' . ( '' !== $dv ? '}' : '' ) : '';
			}
		}

		return $css;
	}

	public function scripts(): array {
		return array( Assets::WIDGETS );
	}

	private function color( string $v ): string {
		return 1 === preg_match( '/\A(#[0-9a-fA-F]{3,8}|var\(--wee-(?:color|pt)-[a-z0-9-]{1,24}\))\z/', trim( $v ) ) ? trim( $v ) : '';
	}

	private function num( string $v ): ?float {
		$v = str_replace( array( ',', ' ' ), '', $v );

		return '' !== $v && is_numeric( $v ) ? (float) $v : null;
	}

	/**
	 * The struck price; a label may hold {price} to place it, else the price is the whole text.
	 */
	private function was_html( string $label, string $price ): string {
		if ( '' === $label ) {
			return esc_html( $price );
		}

		$parts = explode( '{price}', $label, 2 );

		return 2 === count( $parts )
			? esc_html( $parts[0] ) . '<s>' . esc_html( $price ) . '</s>' . esc_html( $parts[1] )
			: esc_html( $label ) . ' <s>' . esc_html( $price ) . '</s>';
	}

	/**
	 * Amount with the currency symbol in its own span so it can be styled apart.
	 */
	private function amount_html( string $cur, float $n ): string {
		$full = $this->money( $cur, $n );

		return '' !== $cur && 0 === strpos( $full, $cur ) ? '<span class="wee-ptable__cur">' . esc_html( $cur ) . '</span>' . esc_html( substr( $full, strlen( $cur ) ) ) : esc_html( $full );
	}

	/**
	 * One paragraph per non-empty line of the footer text.
	 */
	private function perfect_html( string $text ): string {
		$out = '';

		foreach ( array_slice( preg_split( '/\r\n|\r|\n/', $text ) ?: array(), 0, 6 ) as $line ) {
			if ( '' !== trim( $line ) ) {
				$out .= '<p class="wee-ptable__perfect">' . preg_replace( '/\*\*(.+?)\*\*/', '<strong>$1</strong>', esc_html( trim( $line ) ) ) . '</p>';
			}
		}

		return $out;
	}

	private function money( string $cur, float $n ): string {
		return $cur . number_format( $n, floor( $n ) === $n ? 0 : 2, '.', ',' );
	}

	private function tpl( string $t, array $vars ): string {
		return esc_html( strtr( $t, $vars ) );
	}

	public function render( array $node, string $children_html ): string {
		$plans = $this->rows( $node, 'plans', self::MAX_PLANS );

		if ( ! $plans ) {
			return '';
		}

		$cur      = mb_substr( $this->string( $node, 'currency' ), 0, 4 );
		$per      = esc_html( mb_substr( $this->string( $node, 'perMonth' ), 0, 16 ) );
		$default  = 'monthly' === $this->string( $node, 'defaultPeriod' ) ? 'monthly' : 'yearly';
		$cols     = (int) $this->string( $node, 'columns' );
		$cols     = $cols >= 2 && $cols <= 4 ? $cols : count( $plans );
		$max      = 0;
		$cards    = '';
		$show_top = $this->flag( $node, 'showTop' );
		$nums     = $this->flag( $node, 'showNumbers' );
		$chip_on  = $this->flag( $node, 'showChip' );
		$strike   = $this->flag( $node, 'showStrike' );
		$i        = 0;

		foreach ( $plans as $row ) {
			$m = $this->num( $this->cell( $row, 'monthly' ) );
			$y = $this->num( $this->cell( $row, 'yearly' ) );
			$y = null === $y ? $m : $y;

			if ( null !== $m && null !== $y && $m > 0 && $y < $m ) {
				$max = max( $max, (int) round( ( 1 - $y / $m ) * 100 ) );
			}
		}

		foreach ( $plans as $row ) {
			++$i;
			$custom = trim( $this->cell( $row, 'customPrice' ) );
			$m      = $this->num( $this->cell( $row, 'monthly' ) );
			$y      = $this->num( $this->cell( $row, 'yearly' ) );
			$y      = null === $y ? $m : $y;
			$accent = $this->color( $this->cell( $row, 'accent' ) );
			$disc   = null !== $m && null !== $y && $m > 0 && $y < $m;
			$pct    = $disc ? (int) round( ( 1 - $y / $m ) * 100 ) : 0;
			$price  = '';
			$bill   = '';
			$chip   = '';

			if ( '' !== $custom ) {
				$price = '<span class="wee-ptable__amount">' . esc_html( $custom ) . '</span>';
				$note  = trim( $this->cell( $row, 'customNote' ) );
				$bill  = '' !== $note ? '<p class="wee-ptable__bill">' . esc_html( $note ) . '</p>' : '';
			} elseif ( null !== $m ) {
				$bm    = $this->int( $node, 'billMonths', 12, 1, 12 );
				$total = ( $y ?? $m ) * $bm;
				$save  = $m * $bm - $total;
				$vars  = array( '{total}' => $this->money( $cur, $total ), '{save}' => $this->money( $cur, max( 0, $save ) ), '{percent}' => (string) $pct );
				$sv    = trim( $this->string( $node, 'saveText' ) );

				$ptx   = trim( $this->cell( $row, 'perText' ) );
				$per_h = '' !== $ptx ? esc_html( mb_substr( $ptx, 0, 24 ) ) : $per;
				$price = '<span data-p="yearly">' . ( $disc && $strike ? '<span class="wee-ptable__was">' . $this->was_html( trim( $this->string( $node, 'wasLabel' ) ), $this->money( $cur, $m ) ) . '</span>' : '' ) . '<span class="wee-ptable__amount">' . $this->amount_html( $cur, (float) $y ) . '</span></span>'
					. '<span data-p="monthly"><span class="wee-ptable__amount">' . $this->amount_html( $cur, $m ) . '</span></span>'
					. '<span class="wee-ptable__per">' . $per_h . '</span>';
				$bill  = '' === trim( $this->string( $node, 'billYearly' ) . $this->string( $node, 'billMonthly' ) ) ? '' : '<p class="wee-ptable__bill"><span data-p="yearly">' . $this->tpl( $this->string( $node, 'billYearly' ), $vars )
					. ( $disc && '' !== $sv ? ' &middot; <span class="wee-ptable__save">' . $this->tpl( $sv, $vars ) . '</span>' : '' ) . '</span>'
					. '<span data-p="monthly">' . esc_html( $this->string( $node, 'billMonthly' ) ) . '</span></p>';

				if ( $chip_on ) {
					$cm   = trim( $this->string( $node, 'chipMonthly' ) );
					$chip = ( $disc ? '<span data-p="yearly">' . $this->tpl( $this->string( $node, 'chipYearly' ), $vars ) . '</span>' : '' )
						. ( '' !== $cm ? '<span data-p="monthly">' . esc_html( $cm ) . '</span>' : '' );
					$chip = '' !== $chip ? '<span class="wee-ptable__chip">' . $chip . '</span>' : '';
				}
			}

			$nt = trim( $this->cell( $row, 'noteText' ) );

			if ( '' !== $nt ) {
				$bill = '<p class="wee-ptable__bill">' . nl2br( esc_html( $nt ), false ) . '</p>';
				$nmn = trim( $this->cell( $row, 'noteMonthlyText' ) );

				if ( '' !== $nmn ) {
					$bill = '<p class="wee-ptable__bill"><span data-p="yearly">' . nl2br( esc_html( $nt ), false ) . '</span><span data-p="monthly">' . nl2br( esc_html( $nmn ), false ) . '</span></p>';
				}
			}

			$btn_text = trim( $this->cell( $row, 'buttonText' ) );
			$link     = isset( $row['buttonLink'] ) ? $row['buttonLink'] : array();
			$icon     = $this->icon_svg( $this->cell( $row, 'buttonIcon' ) );
			$button   = '' !== $btn_text ? '<a class="wee-button wee-ptable__btn"' . $this->link_attrs( $link ) . '><span>' . esc_html( $btn_text ) . '</span>' . $icon . '</a>' : '';
			$list     = '';

			foreach ( array_slice( preg_split( '/\r\n|\r|\n/', $this->cell( $row, 'features' ) ) ?: array(), 0, 40 ) as $line ) {
				if ( '' !== trim( $line ) ) {
					$list .= '<li>' . $this->icon_svg( 'check' ) . '<span>' . preg_replace( '/\*\*(.+?)\*\*/', '<strong>$1</strong>', esc_html( trim( $line ) ) ) . '</span></li>';
				}
			}

			$rb   = trim( $this->cell( $row, 'ribbon' ) );
			$pf   = trim( $this->cell( $row, 'perfectFor' ) );
			$gu   = trim( $this->cell( $row, 'guarantee' ) );
			$gu_i = '';

			if ( 1 === preg_match( '/\A\[([a-z0-9-]{1,40})\]\s*(.+)\z/su', $gu, $gm ) ) {
				$gu_i = '<span class="wee-ptable__guar-i">' . $this->icon_svg( $gm[1] ) . '</span>';
				$gu   = trim( $gm[2] );
			}
			$tag  = trim( $this->cell( $row, 'tagline' ) );
			$fl   = trim( $this->cell( $row, 'featuresLabel' ) );
			$top  = trim( $this->cell( $row, 'topLabel' ) );
			$nm     = trim( $this->cell( $row, 'nameMonthly' ) );
			$name_h = '' !== $nm ? '<span data-p="yearly">' . esc_html( $this->cell( $row, 'name' ) ) . '</span><span data-p="monthly">' . esc_html( $nm ) . '</span>' : esc_html( $this->cell( $row, 'name' ) );
			$head = '<div class="wee-ptable__head"><h3 class="wee-ptable__name">' . $name_h . '</h3>' . $chip . '</div>';

			$cards .= '<article class="wee-ptable__plan' . ( true === ( $row['featured'] ?? false ) ? ' wee-ptable__plan--featured' : '' ) . '"' . ( '' !== $accent ? ' style="--wee-pt-accent:' . esc_attr( $accent ) . '"' : '' ) . '>'
				. ( '' !== $rb ? '<span class="wee-ptable__ribbon">' . esc_html( $rb ) . '</span>' : '' )
				. ( $show_top ? '<header class="wee-ptable__top"><span>' . esc_html( $top ) . '</span>' . ( $nums ? '<span>' . esc_html( sprintf( '%02d', $i ) ) . '</span>' : '' ) . '</header>' : '' )
				. '<div class="wee-ptable__body">' . $head
				. ( '' !== $tag ? '<p class="wee-ptable__tag">' . esc_html( $tag ) . '</p>' : '' )
				. '<div class="wee-ptable__price">' . $price . '</div>' . $bill . $button
				. ( '' !== $gu ? '<p class="wee-ptable__guar">' . $gu_i . esc_html( $gu ) . '</p>' : '' )
				. ( '' !== $list ? ( '' !== $fl ? '<p class="wee-ptable__fl">' . esc_html( $fl ) . '</p>' : '' ) . '<ul class="wee-ptable__features">' . $list . '</ul>' : '' )
				. $this->perfect_html( $this->cell( $row, 'perfectFor' ) )
				. '</div></article>';
		}

		$vars_n = array( '{percent}' => (string) $max );
		$bar    = '';

		if ( $this->flag( $node, 'showSwitch' ) ) {
			$yl = esc_html( $this->string( $node, 'yearlyLabel' ) );
			$ml = esc_html( $this->string( $node, 'monthlyLabel' ) );

			if ( 'slide' === $this->string( $node, 'switchStyle' ) ) {
				$sw = '<div class="wee-ptable__sw wee-ptable__sw--slide"><span class="wee-ptable__lab" data-for="monthly">' . $ml . '</span><button type="button" class="wee-ptable__switch" role="switch" aria-checked="' . ( 'yearly' === $default ? 'true' : 'false' ) . '" aria-label="' . esc_attr__( 'Bill yearly', 'wee-builder' ) . '"><span class="wee-ptable__knob"></span></button><span class="wee-ptable__lab" data-for="yearly">' . $yl . '</span></div>';
			} else {
				$sw = '<div class="wee-ptable__sw wee-ptable__sw--seg" role="group"><button type="button" class="wee-ptable__seg" data-set="yearly" aria-pressed="' . ( 'yearly' === $default ? 'true' : 'false' ) . '">' . $yl . '</button><button type="button" class="wee-ptable__seg" data-set="monthly" aria-pressed="' . ( 'monthly' === $default ? 'true' : 'false' ) . '">' . $ml . '</button></div>';
			}

			$ny = trim( $this->string( $node, 'noteYearly' ) );
			$nm = trim( $this->string( $node, 'noteMonthly' ) );
			$nr = trim( $this->string( $node, 'noteRight' ) );

			$bar = '<div class="wee-ptable__bar">' . $sw
				. '<p class="wee-ptable__note">' . ( '' !== $ny ? '<span data-p="yearly">' . $this->tpl( $ny, $vars_n ) . '</span>' : '' ) . ( '' !== $nm ? '<span data-p="monthly">' . $this->tpl( $nm, $vars_n ) . '</span>' : '' ) . '</p>'
				. ( '' !== $nr ? '<p class="wee-ptable__note wee-ptable__note--r">' . esc_html( $nr ) . '</p>' : '' ) . '</div>';
		}

		$style = '--wee-pt-cols:' . $cols . ';--wee-pt-colst:' . ( 3 === $cols ? 3 : 2 ) . ';max-width:' . $this->int( $node, 'maxWidth', 1278, 480, 2000 ) . 'px;';

		foreach ( array( 'cardBg' => '--wee-pt-card', 'lineColor' => '--wee-pt-line' ) as $key => $var ) {
			$c = $this->color( $this->string( $node, $key ) );
			$style .= '' !== $c ? $var . ':' . $c . ';' : '';
		}

		$prows = $this->rows( $node, 'partStyles', 40 );
		$scope = 'wpts' . substr( md5( wp_json_encode( $prows ) ), 0, 8 );
		$pcss  = $prows ? $this->part_css( $prows, '.wee-ptable[data-wee-pts="' . $scope . '"]' ) : '';

		return '<div class="wee-ptable wee-ptable--' . $this->pick( $node, 'layout', array( 'grid', 'cards', 'pop', 'bloom', 'minimal' ) ) . '" data-wee-ptable' . ( '' !== $pcss ? ' data-wee-pts="' . $scope . '"' : '' ) . ' data-wee-period="' . $default . '" data-default="' . $default . '"' . ( $this->flag( $node, 'remember' ) ? ' data-remember="1"' : '' ) . ' style="' . esc_attr( $style ) . '">'
			. ( '' !== $pcss ? '<style>' . \WeeBuilder\Style\GoogleFonts::import( $pcss ) . $pcss . '</style>' : '' ) . $bar . '<div class="wee-ptable__grid">' . $cards . '</div></div>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'switchStyle' );
	}
}
