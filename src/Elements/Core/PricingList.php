<?php
/**
 * Pricing List element: a plan-comparison table. One column per plan (name, old and new price, optional
 * button, highlight), one row per feature (or a group heading). A cell value is typed once per column,
 * split by "|": yes / no marks, a dash, infinity, "yes: Advanced" (mark plus text) or plain text.
 * Every colour, line width, radius and label is a field, so a kit can restyle it without code.
 * The table scrolls sideways on small screens and can keep the feature column in view.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class PricingList extends WidgetBase {

	private const MAX_COLUMNS = 6;
	private const MAX_ROWS    = 100;

	private const COLORS = array(
		'headBg'       => '--wee-pl-head-bg',
		'headColor'    => '--wee-pl-head-color',
		'lineColor'    => '--wee-pl-line',
		'frameColor'   => '--wee-pl-frame',
		'tableBg'      => '--wee-pl-table-bg',
		'groupBg'      => '--wee-pl-group-bg',
		'groupColor'   => '--wee-pl-group-color',
		'rowBg'        => '--wee-pl-row-bg',
		'stripeBg'     => '--wee-pl-stripe-bg',
		'highlightBg'  => '--wee-pl-hl-bg',
		'stickerBg'    => '--wee-pl-sticker-bg',
		'yesColor'     => '--wee-pl-yes',
		'noColor'      => '--wee-pl-no',
		'buttonBg'     => '--wee-pl-btn-bg',
		'buttonColor'  => '--wee-pl-btn-color',
		'buttonBorder' => '--wee-pl-btn-border',
		'outlineBg'    => '--wee-pl-outline-bg',
		'outlineColor' => '--wee-pl-outline-color',
	);

	public function type(): string {
		return 'pricing-list';
	}

	public function label(): string {
		return __( 'Pricing List', 'wee-builder' );
	}

	public function schema(): array {
		$column = array(
			$this->f_text( 'name', __( 'Plan name', 'wee-builder' ), __( 'Plan', 'wee-builder' ) ) + array( 'cols' => 2 ),
			$this->f_text( 'wasPrice', __( 'Old price', 'wee-builder' ), '' ) + array( 'cols' => 2 ),
			$this->f_text( 'subtitle', __( 'Line under name', 'wee-builder' ), '' ) + array( 'help' => __( 'For example the price.', 'wee-builder' ) ),
			$this->f_text( 'buttonText', __( 'Button text', 'wee-builder' ), '' ) + array( 'help' => __( 'Leave empty for no button.', 'wee-builder' ) ),
			array( 'key' => 'buttonLink', 'label' => __( 'Button link', 'wee-builder' ), 'type' => 'link', 'default' => array( 'url' => '', 'target' => '', 'rel' => '' ) ),
			$this->f_select( 'buttonStyle', __( 'Button style', 'wee-builder' ), array( 'filled' => __( 'Filled', 'wee-builder' ), 'outline' => __( 'Outline', 'wee-builder' ) ), 'filled' ) + array( 'cols' => 2 ),
			$this->f_toggle( 'highlight', __( 'Highlight', 'wee-builder' ), false ) + array( 'cols' => 2 ),
		);

		$row = array(
			$this->f_select( 'kind', __( 'Row type', 'wee-builder' ), array( 'row' => __( 'Feature row', 'wee-builder' ), 'group' => __( 'Group heading', 'wee-builder' ) ), 'row' ),
			$this->f_text( 'label', __( 'Name', 'wee-builder' ), '' ),
			$this->f_text( 'note', __( 'Note under name', 'wee-builder' ), '' ),
			array( 'key' => 'link', 'label' => __( 'Link on the name', 'wee-builder' ), 'type' => 'link', 'default' => array( 'url' => '', 'target' => '', 'rel' => '' ) ),
			$this->f_text( 'values', __( 'Values', 'wee-builder' ), 'yes | yes | yes' ) + array( 'help' => __( 'One per plan, split by | : yes, no, dash, inf, yes: text, or any text.', 'wee-builder' ) ),
		);

		$columns = array(
			array( 'name' => 'Free', 'highlight' => false ),
			array( 'name' => 'Pro', 'highlight' => false ),
			array( 'name' => 'Pro+', 'highlight' => false ),
		);

		$rows = array(
			array( 'kind' => 'group', 'label' => 'Core Features', 'values' => '' ),
			array( 'kind' => 'row', 'label' => 'Unlimited popups & views', 'values' => 'yes | yes | yes' ),
			array( 'kind' => 'row', 'label' => 'Basic triggers (click, auto)', 'values' => 'yes | yes | yes' ),
			array( 'kind' => 'row', 'label' => 'Form plugin integrations', 'values' => 'yes | yes | yes' ),
			array( 'kind' => 'row', 'label' => 'Basic targeting', 'values' => 'yes | yes | yes' ),
			array( 'kind' => 'group', 'label' => 'Analytics & Reporting', 'values' => '' ),
			array( 'kind' => 'row', 'label' => 'View & basic conversion counts', 'values' => 'yes | yes | yes' ),
			array( 'kind' => 'row', 'label' => 'Event-based analytics', 'values' => 'no | yes | yes' ),
			array( 'kind' => 'row', 'label' => 'Performance dashboards', 'values' => 'no | yes | yes' ),
			array( 'kind' => 'row', 'label' => 'Full conversion tracking', 'values' => 'no | yes | yes' ),
		);

		$panel = array(
			$this->f_text( 'title', __( 'Title (empty = none)', 'wee-builder' ), __( 'Complete Feature Comparison', 'wee-builder' ) ),
			$this->f_select( 'titleTag', __( 'Title tag', 'wee-builder' ), array( 'h2' => 'h2', 'h3' => 'h3', 'h4' => 'h4', 'p' => 'p' ), 'h2' ),
			$this->f_text( 'featureLabel', __( 'First column heading', 'wee-builder' ), __( 'Feature', 'wee-builder' ) ),
			$this->f_select( 'featureStyle', __( 'First column heading style', 'wee-builder' ), array( 'plain' => __( 'Plain text', 'wee-builder' ), 'sticker' => __( 'Tilted sticker', 'wee-builder' ) ), 'plain' ),
			$this->f_text( 'ctaLabel', __( 'Text before the buttons row (empty = none)', 'wee-builder' ), '' ),
			array(
				'key'         => 'columns',
				'label'       => __( 'Plans (columns)', 'wee-builder' ),
				'type'        => 'repeater',
				'min'         => 1,
				'max'         => self::MAX_COLUMNS,
				'title_key'   => 'name',
				'item_schema' => $column,
				'default'     => $columns,
			),
			array(
				'key'         => 'rows',
				'label'       => __( 'Rows', 'wee-builder' ),
				'type'        => 'repeater',
				'min'         => 0,
				'max'         => self::MAX_ROWS,
				'title_key'   => 'label',
				'item_schema' => $row,
				'default'     => $rows,
			),
			$this->f_select( 'iconStyle', __( 'Yes / no marks', 'wee-builder' ), array( 'emoji' => __( 'Emoji', 'wee-builder' ), 'mark' => __( 'Tick and cross', 'wee-builder' ), 'circle' => __( 'Round badge', 'wee-builder' ) ), 'emoji' ),
			$this->f_text( 'yesLabel', __( 'Spoken label for yes', 'wee-builder' ), __( 'Included', 'wee-builder' ) ),
			$this->f_text( 'noLabel', __( 'Spoken label for no', 'wee-builder' ), __( 'Not included', 'wee-builder' ) ),
			$this->f_select( 'cellAlign', __( 'Value alignment', 'wee-builder' ), array( 'center' => __( 'Centre', 'wee-builder' ), 'left' => __( 'Left', 'wee-builder' ) ), 'center' ),
			$this->f_select( 'groupLayout', __( 'Group headings', 'wee-builder' ), array( 'cells' => __( 'First cell', 'wee-builder' ), 'bar' => __( 'Full bar', 'wee-builder' ) ), 'cells' ),
			$this->f_toggle( 'boldLabels', __( 'Bold feature names', 'wee-builder' ), false ),
			$this->f_toggle( 'grid', __( 'Lines around every cell', 'wee-builder' ), true ),
			$this->f_toggle( 'striped', __( 'Striped rows', 'wee-builder' ), false ),
			$this->f_toggle( 'stickyFirst', __( 'Keep the feature column in view when scrolling sideways', 'wee-builder' ), true ),
			$this->f_number( 'minWidth', __( 'Smallest table width before it scrolls sideways', 'wee-builder' ), 560, 280, 1400, 'px' ),
			$this->f_number( 'lineWidth', __( 'Line width', 'wee-builder' ), 1, 0, 8, 'px' ),
			$this->f_number( 'headLine', __( 'Line under the heading row', 'wee-builder' ), 3, 0, 10, 'px' ),
			$this->f_number( 'radius', __( 'Corner radius', 'wee-builder' ), 6, 0, 40, 'px' ),
			$this->f_number( 'buttonRadius', __( 'Button corner radius', 'wee-builder' ), 0, 0, 40, 'px' ),
			$this->f_number( 'buttonBorderWidth', __( 'Button border width', 'wee-builder' ), 2, 0, 8, 'px' ),
			array( 'key' => 'headBg', 'label' => __( 'Heading row background', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'headColor', 'label' => __( 'Heading row text', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'lineColor', 'label' => __( 'Line colour', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'frameColor', 'label' => __( 'Outer frame colour', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'tableBg', 'label' => __( 'Table background', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'groupBg', 'label' => __( 'Group heading background', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'groupColor', 'label' => __( 'Group heading text', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'rowBg', 'label' => __( 'Row background', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'stripeBg', 'label' => __( 'Striped row background', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'highlightBg', 'label' => __( 'Highlighted column background', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'stickerBg', 'label' => __( 'Sticker background', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'yesColor', 'label' => __( 'Tick colour (drawn marks)', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'noColor', 'label' => __( 'Cross colour (drawn marks)', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'buttonBg', 'label' => __( 'Filled button background', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'buttonColor', 'label' => __( 'Filled button text', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'buttonBorder', 'label' => __( 'Button border colour', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'outlineBg', 'label' => __( 'Outline button background', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
			array( 'key' => 'outlineColor', 'label' => __( 'Outline button text', 'wee-builder' ), 'type' => 'color', 'default' => '' ),
		);

		$help = array(
			'title' => __( 'Leave empty to hide the title.', 'wee-builder' ),
			'ctaLabel' => __( 'Leave empty for none.', 'wee-builder' ),
		);
		foreach ( $panel as $i => $field ) {
			if ( isset( $help[ $field['key'] ] ) ) {
				$panel[ $i ]['help'] = $help[ $field['key'] ];
			}
		}

		return self::panel_layout( // wee-patch-1445
			$panel,
			array(
				__( 'Table', 'wee-builder' ) => array(
					'title' => array( 1, __( 'Title', 'wee-builder' ) ),
					'titleTag' => array( 2, '' ),
					'featureLabel' => array( 2, __( 'First column', 'wee-builder' ) ),
					'ctaLabel' => array( 1, __( 'Text before buttons', 'wee-builder' ) ),
				),
				__( 'Plans and rows', 'wee-builder' ) => array(
					'columns' => array( 1, __( 'Plans', 'wee-builder' ) ),
					'rows' => array( 1, '' ),
				),
				__( 'Behaviour', 'wee-builder' ) => array(
					'yesLabel' => array( 2, __( 'Spoken: yes', 'wee-builder' ) ),
					'noLabel' => array( 2, __( 'Spoken: no', 'wee-builder' ) ),
					'stickyFirst' => array( 1, __( 'Keep feature column in view', 'wee-builder' ) ),
				),
				__( 'Design', 'wee-builder' ) => array(
					'featureStyle' => array( 1, __( 'First heading style', 'wee-builder' ) ),
					'iconStyle' => array( 1, '' ),
					'cellAlign' => array( 2, __( 'Alignment', 'wee-builder' ) ),
					'minWidth' => array( 2, __( 'Min width', 'wee-builder' ) ),
					'groupLayout' => array( 1, '' ),
					'boldLabels' => array( 1, '' ),
				),
				__( 'Lines and corners', 'wee-builder' ) => array(
					'grid' => array( 2, __( 'Cell lines', 'wee-builder' ) ),
					'striped' => array( 2, '' ),
					'lineWidth' => array( 2, '' ),
					'headLine' => array( 2, __( 'Heading line', 'wee-builder' ) ),
					'radius' => array( 2, __( 'Corners', 'wee-builder' ) ),
					'lineColor' => array( 1, '' ),
					'frameColor' => array( 1, __( 'Frame colour', 'wee-builder' ) ),
				),
				__( 'Heading row', 'wee-builder' ) => array(
					'headBg' => array( 1, __( 'Background', 'wee-builder' ) ),
					'headColor' => array( 1, __( 'Text', 'wee-builder' ) ),
				),
				__( 'Rows', 'wee-builder' ) => array(
					'tableBg' => array( 1, __( 'Table background', 'wee-builder' ) ),
					'rowBg' => array( 1, '' ),
					'stripeBg' => array( 1, __( 'Striped row', 'wee-builder' ) ),
					'highlightBg' => array( 1, __( 'Highlighted column', 'wee-builder' ) ),
					'stickerBg' => array( 1, '' ),
				),
				__( 'Group headings', 'wee-builder' ) => array(
					'groupBg' => array( 1, __( 'Background', 'wee-builder' ) ),
					'groupColor' => array( 1, __( 'Text', 'wee-builder' ) ),
				),
				__( 'Yes / no colours', 'wee-builder' ) => array(
					'yesColor' => array( 1, __( 'Tick', 'wee-builder' ) ),
					'noColor' => array( 1, __( 'Cross', 'wee-builder' ) ),
				),
				__( 'Buttons', 'wee-builder' ) => array(
					'buttonRadius' => array( 2, __( 'Corners', 'wee-builder' ) ),
					'buttonBorderWidth' => array( 2, __( 'Border', 'wee-builder' ) ),
					'buttonBg' => array( 1, __( 'Filled background', 'wee-builder' ) ),
					'buttonColor' => array( 1, __( 'Filled text', 'wee-builder' ) ),
					'buttonBorder' => array( 1, __( 'Border colour', 'wee-builder' ) ),
					'outlineBg' => array( 1, __( 'Outline background', 'wee-builder' ) ),
					'outlineColor' => array( 1, __( 'Outline text', 'wee-builder' ) ),
				),
			)
		);
	}

	public function render( array $node, string $children_html ): string {
		$cols = $this->rows( $node, 'columns', self::MAX_COLUMNS );

		if ( array() === $cols ) {
			return '';
		}

		$count   = count( $cols );
		$style   = $this->pick( $node, 'iconStyle', array( 'emoji', 'mark', 'circle' ) );
		$yes     = $this->yes_html( $style, $this->string( $node, 'yesLabel' ) );
		$no      = $this->no_html( $style, $this->string( $node, 'noLabel' ) );
		$title   = trim( $this->string( $node, 'title' ) );
		$tag     = $this->pick( $node, 'titleTag', array( 'h2', 'h3', 'h4', 'p' ) );
		$feature = esc_html( $this->string( $node, 'featureLabel' ) );
		$sticker = 'sticker' === $this->pick( $node, 'featureStyle', array( 'plain', 'sticker' ) );
		$cta_txt = trim( $this->string( $node, 'ctaLabel' ) );
		$head    = '<th scope="col" class="wee-plist__feature' . ( $sticker ? ' wee-plist__feature--sticker' : '' ) . '">' . ( $sticker && '' !== $feature ? '<span class="wee-plist__sticker">' . $feature . '</span>' : $feature ) . '</th>';
		$cta     = '';
		$has_cta = '' !== $cta_txt;

		foreach ( $cols as $col ) {
			$hl   = true === ( $col['highlight'] ?? false ) ? ' is-hl' : '';
			$sub  = trim( $this->cell( $col, 'subtitle' ) );
			$was  = trim( $this->cell( $col, 'wasPrice' ) );
			$bt   = trim( $this->cell( $col, 'buttonText' ) );
			$head .= '<th scope="col" class="wee-plist__plan' . $hl . '"><span class="wee-plist__name">' . esc_html( $this->cell( $col, 'name' ) ) . '</span>'
				. ( '' !== $was ? '<s class="wee-plist__was">' . esc_html( $was ) . '</s>' : '' )
				. ( '' !== $sub ? '<span class="wee-plist__sub">' . esc_html( $sub ) . '</span>' : '' ) . '</th>';

			if ( '' !== $bt ) {
				$has_cta = true;
				$kind    = 'outline' === $this->cell( $col, 'buttonStyle' ) ? ' wee-plist__btn--outline' : '';
				$link    = isset( $col['buttonLink'] ) ? $col['buttonLink'] : array();
				$cta    .= '<td class="wee-plist__cta-cell' . $hl . '"><a class="wee-button wee-plist__btn' . $kind . '"' . $this->link_attrs( $link ) . '><span>' . esc_html( $bt ) . '</span></a></td>';
			} else {
				$cta .= '<td class="wee-plist__cta-cell' . $hl . '"></td>';
			}
		}

		$thead = '<thead><tr>' . $head . '</tr>' . ( $has_cta ? '<tr class="wee-plist__cta"><td class="wee-plist__cta-label">' . esc_html( $cta_txt ) . '</td>' . $cta . '</tr>' : '' ) . '</thead>';
		$body  = '';
		$bar   = 'bar' === $this->pick( $node, 'groupLayout', array( 'cells', 'bar' ) );
		$seq   = 0;

		foreach ( $this->rows( $node, 'rows', self::MAX_ROWS ) as $row ) {
			$label = $this->cell( $row, 'label' );
			$note  = trim( $this->cell( $row, 'note' ) );

			if ( 'group' === $this->cell( $row, 'kind' ) ) {
				$seq = 0;
				if ( $bar ) {
					$body .= '<tr class="wee-plist__group wee-plist__group--bar"><th scope="rowgroup" colspan="' . (int) ( $count + 1 ) . '">' . esc_html( $label ) . '</th></tr>';
					continue;
				}

				$cells = '';
				foreach ( $cols as $col ) {
					$cells .= '<td class="wee-plist__cell' . ( true === ( $col['highlight'] ?? false ) ? ' is-hl' : '' ) . '"></td>';
				}
				$body .= '<tr class="wee-plist__group"><th scope="rowgroup" class="wee-plist__label">' . esc_html( $label ) . '</th>' . $cells . '</tr>';
				continue;
			}

			$values = array_map( 'trim', explode( '|', $this->cell( $row, 'values' ) ) );
			$cells  = '';
			$attrs  = isset( $row['link'] ) ? $this->link_attrs( $row['link'] ) : '';
			$name   = '' !== $attrs ? '<a class="wee-plist__lnk"' . $attrs . '>' . esc_html( $label ) . '</a>' : esc_html( $label );

			foreach ( $cols as $i => $col ) {
				$cells .= '<td class="wee-plist__cell' . ( true === ( $col['highlight'] ?? false ) ? ' is-hl' : '' ) . '">' . $this->value_html( $values[ $i ] ?? '', $yes, $no ) . '</td>';
			}

			++$seq;
			$body .= '<tr' . ( 0 === $seq % 2 ? ' class="wee-plist__alt"' : '' ) . '><th scope="row" class="wee-plist__label">' . $name . ( '' !== $note ? '<small class="wee-plist__note">' . esc_html( $note ) . '</small>' : '' ) . '</th>' . $cells . '</tr>';
		}

		$classes = 'wee-plist' . ( $this->flag( $node, 'grid' ) ? ' wee-plist--grid' : '' ) . ( $this->flag( $node, 'striped' ) ? ' wee-plist--striped' : '' ) . ( $this->flag( $node, 'stickyFirst' ) ? ' wee-plist--sticky' : '' ) . ( $this->flag( $node, 'boldLabels' ) ? ' wee-plist--bold' : '' ) . ( 'left' === $this->pick( $node, 'cellAlign', array( 'center', 'left' ) ) ? ' wee-plist--left' : '' );
		$label   = '' !== $title ? $title : __( 'Pricing List', 'wee-builder' );

		return '<div class="' . esc_attr( $classes ) . '" style="' . esc_attr( $this->vars( $node ) ) . '">'
			. ( '' !== $title ? '<' . $tag . ' class="wee-plist__title">' . esc_html( $title ) . '</' . $tag . '>' : '' )
			. '<div class="wee-plist__scroll" role="region" tabindex="0" aria-label="' . esc_attr( $label ) . '"><table class="wee-plist__t" data-cols="' . (int) $count . '">' . $thead . '<tbody>' . $body . '</tbody></table></div></div>';
	}

	/**
	 * Inline custom properties: numbers and the colours that are set (a colour must be a hex value or a theme variable).
	 */
	private function vars( array $node ): string {
		$css = '--wee-pl-min:' . $this->int( $node, 'minWidth', 560, 280, 1400 ) . 'px;'
			. '--wee-pl-lw:' . $this->int( $node, 'lineWidth', 1, 0, 8 ) . 'px;'
			. '--wee-pl-hw:' . $this->int( $node, 'headLine', 3, 0, 10 ) . 'px;'
			. '--wee-pl-radius:' . $this->int( $node, 'radius', 6, 0, 40 ) . 'px;'
			. '--wee-pl-btn-radius:' . $this->int( $node, 'buttonRadius', 0, 0, 40 ) . 'px;'
			. '--wee-pl-btn-bw:' . $this->int( $node, 'buttonBorderWidth', 2, 0, 8 ) . 'px;';

		foreach ( self::COLORS as $key => $var ) {
			$value = trim( $this->string( $node, $key ) );

			if ( 1 === preg_match( '/\A(#[0-9a-fA-F]{3,8}|var\(--wee-color-[a-z0-9-]{1,24}\))\z/', $value ) ) {
				$css .= $var . ':' . $value . ';';
			}
		}

		return $css;
	}

	/**
	 * One cell: a mark, a dash, infinity, a mark with text ("yes: Advanced") or plain text.
	 */
	private function value_html( string $raw, string $yes, string $no ): string {
		$key = strtolower( $raw );

		if ( in_array( $key, array( 'yes', 'y', 'true', 'check', '✓', '✔', '✅' ), true ) ) {
			return $yes;
		}

		if ( in_array( $key, array( 'no', 'n', 'false', 'x', '✗', '✕', '❌' ), true ) ) {
			return $no;
		}

		if ( in_array( $key, array( 'dash', '-', '–', '—' ), true ) ) {
			return '<span class="wee-plist__dash" role="img" aria-label="' . esc_attr__( 'Not included', 'wee-builder' ) . '">&mdash;</span>';
		}

		if ( in_array( $key, array( 'inf', 'infinite', 'unlimited', '∞' ), true ) ) {
			return '<span class="wee-plist__inf" role="img" aria-label="' . esc_attr__( 'Unlimited', 'wee-builder' ) . '">&infin;</span>';
		}

		if ( 1 === preg_match( '/\A(?:yes|✓|✔)\s*:\s*(.+)\z/iu', $raw, $m ) ) {
			return '<span class="wee-plist__val">' . $yes . '<span class="wee-plist__txt">' . esc_html( trim( $m[1] ) ) . '</span></span>';
		}

		return esc_html( $raw );
	}

	private function yes_html( string $style, string $label ): string {
		$label = '' !== trim( $label ) ? $label : __( 'Included', 'wee-builder' );
		$aria  = ' role="img" aria-label="' . esc_attr( $label ) . '"';

		if ( 'circle' === $style ) {
			return '<span class="wee-plist__yes wee-plist__badge"' . $aria . '><svg viewBox="0 0 24 24" width="1.35em" height="1.35em" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M7 12.5l3.5 3.5L17 9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
		}

		if ( 'mark' === $style ) {
			return '<span class="wee-plist__yes wee-plist__mark"' . $aria . '><svg viewBox="0 0 24 24" width="1.25em" height="1.25em" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';
		}

		return '<span class="wee-plist__yes"' . $aria . '>&#x2705;</span>';
	}

	private function no_html( string $style, string $label ): string {
		$label = '' !== trim( $label ) ? $label : __( 'Not included', 'wee-builder' );
		$aria  = ' role="img" aria-label="' . esc_attr( $label ) . '"';

		if ( 'circle' === $style ) {
			return '<span class="wee-plist__no wee-plist__badge"' . $aria . '><svg viewBox="0 0 24 24" width="1.35em" height="1.35em" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M8 8l8 8M16 8l-8 8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg></span>';
		}

		if ( 'mark' === $style ) {
			return '<span class="wee-plist__no wee-plist__mark"' . $aria . '><svg viewBox="0 0 24 24" width="1.25em" height="1.25em" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg></span>';
		}

		return '<span class="wee-plist__no"' . $aria . '>&#x274C;</span>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'featureStyle', 'iconStyle', 'cellAlign', 'minWidth', 'lineWidth', 'radius', 'buttonBorderWidth', 'groupLayout', 'boldLabels', 'grid', 'striped', 'headLine', 'buttonRadius' );
	}
}
