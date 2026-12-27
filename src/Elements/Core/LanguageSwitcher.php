<?php
/**
 * Language Switcher element (wee-patch-450): a trigger showing the current language and a list of
 * language links. Plugin-agnostic: each language is a row (code, name, link), so it works with any
 * translation plugin or with separate sites. Reuses the Mega Menu markup, styles and script.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;
use WeeBuilder\Support\Markup;

defined( 'ABSPATH' ) || exit;

final class LanguageSwitcher extends WidgetBase {

	public function type(): string {
		return 'language-switcher';
	}

	public function label(): string {
		return __( 'Language Switcher', 'wee-builder' );
	}

	public function category(): string {
		return 'site';
	}

	public function icon(): string {
		return 'nav-menu';
	}

	public function scripts(): array {
		return array( Assets::NAV_MENU );
	}

	/** wee-patch-1464: compact panel groups, short labels and choices. */
	public function schema(): array {
		return self::panel_apply(
			$this->raw_schema(),
			array(
				__( 'Languages', 'wee-builder' ) => array(
					'items' => array( 1, '' ),
					'current' => array( 1, __( 'Current code', 'wee-builder' ) ),
				),
				__( 'Trigger', 'wee-builder' ) => array(
					'show' => array( 1, __( 'Shows', 'wee-builder' ) ),
					'globe' => array( 2, __( 'Globe', 'wee-builder' ) ),
					'caret' => array( 2, __( 'Arrow', 'wee-builder' ) ),
				),
				__( 'List', 'wee-builder' ) => array(
					'panelAlign' => array( 1, __( 'List align', 'wee-builder' ) ),
				),
			),
			array(
				'current' => __( 'Empty: site language.', 'wee-builder' ),
			),
			array(
				'show' => array(
					'name' => __( 'Name', 'wee-builder' ),
					'code' => __( 'Code (EN)', 'wee-builder' ),
				),
				'panelAlign' => array(
					'left' => __( 'Left edge', 'wee-builder' ),
					'right' => __( 'Right edge', 'wee-builder' ),
				),
			),
		);
	}

	protected function raw_schema(): array {
		$link = static function ( string $url ): array {
			return array(
				'url'    => $url,
				'target' => '',
				'rel'    => '',
			);
		};
		$rows = array();

		foreach ( array( array( 'en', 'English' ), array( 'es', 'Español' ), array( 'th', 'ไทย' ) ) as $row ) {
			$rows[] = array(
				'code' => $row[0],
				'text' => $row[1],
				'link' => $link( '#' ),
			);
		}

		return array(
			array(
				'key'         => 'items',
				'label'       => __( 'Languages', 'wee-builder' ),
				'type'        => 'repeater',
				'min'         => 1,
				'max'         => 40,
				'title_key'   => 'text',
				'item_schema' => array(
					$this->f_text( 'code', __( 'Language code', 'wee-builder' ), 'en' ),
					$this->f_text( 'text', __( 'Name', 'wee-builder' ), __( 'Language', 'wee-builder' ) ),
					array(
						'key'     => 'link',
						'label'   => __( 'Link', 'wee-builder' ),
						'type'    => 'link',
						'default' => $link( '' ),
					),
				),
				'default'     => $rows,
			),
			$this->f_text( 'current', __( 'Current language code (empty = site language)', 'wee-builder' ), '' ),
			$this->f_select(
				'show',
				__( 'Trigger shows', 'wee-builder' ),
				array(
					'name' => __( 'Language name', 'wee-builder' ),
					'code' => __( 'Language code (EN)', 'wee-builder' ),
				),
				'name'
			),
			$this->f_select(
				'panelAlign',
				__( 'List alignment', 'wee-builder' ),
				array(
					'left'  => __( 'Left edge of the trigger', 'wee-builder' ),
					'right' => __( 'Right edge of the trigger', 'wee-builder' ),
				),
				'left'
			),
			$this->f_toggle( 'globe', __( 'Globe icon', 'wee-builder' ), true ),
			$this->f_toggle( 'caret', __( 'Arrow on the trigger', 'wee-builder' ), true ),
		);
	}

	public function render( array $node, string $children_html ): string {
		$rows = $this->rows( $node, 'items', 40 );

		if ( array() === $rows ) {
			return '';
		}

		$id      = 'wee-lang-' . $this->node_id( $node );
		$current = strtolower( trim( $this->string( $node, 'current' ) ) );
		$current = '' !== $current ? $current : strtolower( substr( (string) get_locale(), 0, 2 ) );
		$show    = $this->pick( $node, 'show', array( 'name', 'code' ) );
		$align   = $this->pick( $node, 'panelAlign', array( 'left', 'right' ) );
		$active  = $rows[0];

		foreach ( $rows as $row ) {
			if ( strtolower( $this->cell( $row, 'code' ) ) === $current ) {
				$active = $row;
				break;
			}
		}

		$list = '';

		foreach ( $rows as $row ) {
			$is_current = $row === $active;
			$attrs      = Markup::link_attributes( $row['link'] ?? null );
			$attrs      = '' !== $attrs ? $attrs : ' href="#"';
			$code       = preg_replace( '/[^A-Za-z0-9_-]/', '', $this->cell( $row, 'code' ) );
			$list      .= '<li class="wee-lang__item' . ( $is_current ? ' is-current' : '' ) . '"><a class="wee-lang__link"' . $attrs . ( '' !== $code ? ' lang="' . esc_attr( $code ) . '" hreflang="' . esc_attr( $code ) . '"' : '' ) . ( $is_current ? ' aria-current="true"' : '' ) . '>' . esc_html( $this->cell( $row, 'text' ) ) . '</a></li>';
		}

		$label = 'code' === $show ? strtoupper( $this->cell( $active, 'code' ) ) : $this->cell( $active, 'text' );
		$globe = $this->flag( $node, 'globe' ) ? '<svg class="wee-lang__globe" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg>' : '';
		$class = 'wee-mega wee-lang wee-mega--w-auto wee-mega--a-' . $align . ' wee-mega--on-click wee-mega--t-plain' . ( $this->flag( $node, 'caret' ) ? ' wee-mega--caret' : '' );

		return '<div class="' . esc_attr( $class ) . '" data-wee-mega>'
			. '<button type="button" class="wee-mega__trigger" aria-haspopup="true" aria-expanded="false" aria-controls="' . esc_attr( $id ) . '">' . $globe . '<span class="wee-mega__label">' . esc_html( $label ) . '</span></button>'
			. '<div class="wee-mega__panel wee-lang__panel" id="' . esc_attr( $id ) . '"><ul class="wee-lang__list">' . $list . '</ul></div></div>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'panelAlign' );
	}
}
