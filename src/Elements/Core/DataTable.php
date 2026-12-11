<?php
/**
 * Table element: one row per line, cells separated by "|". The first row can
 * be the header; rows can be striped. Wrapped so it scrolls on small screens.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class DataTable extends WidgetBase {

	private const MAX_ROWS = 60;

	public function type(): string {
		return 'data-table';
	}

	public function label(): string {
		return __( 'Table', 'wee-builder' );
	}

	public function schema(): array {
		return array(
			$this->f_area( 'rows', __( 'Rows (one per line, cells split by |)', 'wee-builder' ), "Feature | Free | Pro\nTemplates | 10 | 200\nSupport | Forum | Priority" ),
			$this->f_toggle( 'header', __( 'First row is the header', 'wee-builder' ), true ),
			$this->f_toggle( 'striped', __( 'Striped rows', 'wee-builder' ), true ),
		);
	}

	public function render( array $node, string $children_html ): string {
		$lines  = preg_split( '/\r\n|\r|\n/', $this->string( $node, 'rows' ) );
		$header = $this->flag( $node, 'header' );
		$head   = '';
		$body   = '';
		$count  = 0;

		foreach ( is_array( $lines ) ? $lines : array() as $line ) {
			if ( '' === trim( $line ) || $count >= self::MAX_ROWS ) {
				continue;
			}

			$cells = '';
			$tag   = $header && 0 === $count ? 'th' : 'td';

			foreach ( array_slice( explode( '|', $line ), 0, 12 ) as $cell ) {
				$cells .= '<' . $tag . ( 'th' === $tag ? ' scope="col"' : '' ) . '>' . esc_html( trim( $cell ) ) . '</' . $tag . '>';
			}

			if ( 'th' === $tag ) {
				$head = '<thead><tr>' . $cells . '</tr></thead>';
			} else {
				$body .= '<tr>' . $cells . '</tr>';
			}

			++$count;
		}

		if ( '' === $head . $body ) {
			return '';
		}

		return '<div class="wee-table' . ( $this->flag( $node, 'striped' ) ? ' wee-table--striped' : '' ) . '"><table class="wee-table__t">' . $head . '<tbody>' . $body . '</tbody></table></div>';
	}
}
