<?php
/**
 * Nav Menu element: a WordPress navigation menu (Appearance > Menus).
 *
 * The menu is chosen from a select whose options are built on the server
 * from wp_get_nav_menus() (term id => name); a menu that no longer exists
 * falls back to "none" in Model\Sanitizer. Output (wp_nav_menu with
 * echo => false and an empty fallback, so nothing is ever printed
 * directly):
 *
 *     <nav class="wee-nav-menu wee-nav-menu--horizontal wee-nav-menu--bp-mobile"
 *       aria-label="Main" data-wee-nav-menu>
 *       <button type="button" class="wee-nav-menu__toggle" aria-expanded="false"
 *         aria-controls="wee-nav-menu-<id>"><svg ...><span class="wee-sr-only">Menu</span></button>
 *       <ul id="wee-nav-menu-<id>" class="wee-nav-menu__list">...</ul>
 *     </nav>
 *
 * Mobile toggle: below the chosen breakpoint (tablet <= 1024px or mobile
 * <= 767px, or never) assets/nav-menu.js (enqueued only on pages with a nav
 * menu) adds `wee-nav-menu--js`; only then does the CSS hide the list
 * behind the "hamburger" button, so without JavaScript the full menu stays
 * visible. Sub-menus open on hover and on keyboard focus (:focus-within).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;
use WeeBuilder\Elements\Element;

defined( 'ABSPATH' ) || exit;

final class NavMenu extends Element {

	/**
	 * Allowed layouts.
	 *
	 * @var string[]
	 */
	public const LAYOUTS = array( 'horizontal', 'vertical' );

	/**
	 * Allowed toggle breakpoints.
	 *
	 * @var string[]
	 */
	public const BREAKPOINTS = array( 'tablet', 'mobile', 'none' );

	public function type(): string {
		return 'nav-menu';
	}

	public function label(): string {
		return __( 'Nav Menu', 'wee-builder' );
	}

	public function category(): string {
		return 'site';
	}

	/**
	 * Menu options: '' (none) plus every navigation menu (term id => name).
	 *
	 * @return array<string,string>
	 */
	public static function menu_options(): array {
		$options = array( '' => __( '— Select a menu —', 'wee-builder' ) );
		$menus   = function_exists( 'wp_get_nav_menus' ) ? wp_get_nav_menus() : array();

		foreach ( is_array( $menus ) ? $menus : array() as $menu ) {
			if ( isset( $menu->term_id, $menu->name ) ) {
				$options[ (string) (int) $menu->term_id ] = wp_strip_all_tags( (string) $menu->name );
			}
		}

		/**
		 * Filters the menus the Nav Menu element accepts (Studio previews add not-yet-created ones).
		 *
		 * @param array<string,string> $options Menu id => name.
		 */
		$filtered = apply_filters( 'wee_builder_nav_menu_options', $options );

		return is_array( $filtered ) ? $filtered : $options;
	}

	public function schema(): array {
		return array(
			array(
				'key'     => 'menu',
				'label'   => __( 'Menu', 'wee-builder' ),
				'type'    => 'select',
				'options' => self::menu_options(),
				'default' => '',
				'help'    => __( 'Menus are managed under Appearance > Menus.', 'wee-builder' ),
			),
			array(
				'key'     => 'layout',
				'label'   => __( 'Layout', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					'horizontal' => __( 'Horizontal', 'wee-builder' ),
					'vertical'   => __( 'Vertical', 'wee-builder' ),
				),
				'default' => 'horizontal',
			),
			array(
				'key'     => 'itemStyle',
				'label'   => __( 'Link style', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					'plain'     => __( 'Plain', 'wee-builder' ),
					'chips'     => __( 'Chips (bordered, highlight current)', 'wee-builder' ),
					'underline' => __( 'Underline current', 'wee-builder' ),
					'bar'       => __( 'Bar (full-height cells, muted until current)', 'wee-builder' ),
				),
				'default' => 'plain',
			),
			array(
				'key'     => 'carets',
				'label'   => __( 'Arrows on items with a sub-menu', 'wee-builder' ),
				'type'    => 'toggle',
				'default' => false,
			),
			array(
				'key'     => 'breakpoint',
				'label'   => __( 'Show the menu button on', 'wee-builder' ),
				'type'    => 'select',
				'options' => array(
					'tablet' => __( 'Tablet and mobile', 'wee-builder' ),
					'mobile' => __( 'Mobile only', 'wee-builder' ),
					'none'   => __( 'Never', 'wee-builder' ),
				),
				'default' => 'mobile',
			),
			array(
				'key'     => 'depth',
				'label'   => __( 'Levels', 'wee-builder' ),
				'type'    => 'number',
				'min'     => 1,
				'max'     => 4,
				'step'    => 1,
				'default' => 3,
			),
			array(
				'key'     => 'ariaLabel',
				'label'   => __( 'Accessible name', 'wee-builder' ),
				'type'    => 'text',
				'default' => __( 'Menu', 'wee-builder' ),
			),
		);
	}

	public function style_groups(): array {
		return array( 'spacing', 'typography', 'color', 'background', 'align', 'navmenu' );
	}

	public function scripts(): array {
		return array( Assets::NAV_MENU );
	}

	public function placeholder( array $node ): string {
		if ( count( self::menu_options() ) < 2 ) {
			return __( 'Nav Menu: there are no menus yet. Create one under Appearance > Menus.', 'wee-builder' );
		}

		return '' === $this->string( $node, 'menu' )
			? __( 'Nav Menu: choose a menu in the Content tab.', 'wee-builder' )
			: __( 'Nav Menu: this menu has no items.', 'wee-builder' );
	}

	public function render( array $node, string $children_html ): string {
		$menu = $this->string( $node, 'menu' );

		$id      = 'wee-nav-menu-' . ( isset( $node['id'] ) && is_string( $node['id'] ) ? $node['id'] : 'x' );
		$preview = '';

		if ( '' !== $menu && ( ! ctype_digit( $menu ) || ! is_nav_menu( (int) $menu ) ) ) {
			/**
			 * Markup of a not-yet-created menu (kit previews in Studio).
			 *
			 * @param string $html Markup.
			 * @param string $menu The menu value, e.g. "kit:main".
			 * @param string $id   List id.
			 * @param bool   $bar  Bar item style.
			 */
			$preview = (string) apply_filters( 'wee_builder_nav_menu_preview', '', $menu, $id, 'bar' === $this->string( $node, 'itemStyle' ) );
		}

		if ( '' === $preview && ( '' === $menu || ! ctype_digit( $menu ) || ! is_nav_menu( (int) $menu ) ) ) {
			return '';
		}

		$depth  = $this->content( $node, 'depth' );
		$depth  = is_int( $depth ) ? max( 1, min( 4, $depth ) ) : 3;
		$layout = $this->string( $node, 'layout' );
		$layout = in_array( $layout, self::LAYOUTS, true ) ? $layout : 'horizontal';
		$bp     = $this->string( $node, 'breakpoint' );
		$bp     = in_array( $bp, self::BREAKPOINTS, true ) ? $bp : 'mobile';
		$label  = trim( $this->string( $node, 'ariaLabel' ) );
		$bar    = 'bar' === $this->string( $node, 'itemStyle' );
		$label_cb = static function ( $title ) {
			return '<span class="wee-nav-menu__label">' . $title . '</span>';
		};

		if ( $bar ) {
			add_filter( 'nav_menu_item_title', $label_cb, 99 );
		}

		$list   = '' !== $preview ? $preview : wp_nav_menu(
			array(
				'menu'            => (int) $menu,
				'echo'            => false,
				'container'       => false,
				'fallback_cb'     => '__return_empty_string',
				'depth'           => $depth,
				'menu_id'         => $id,
				'menu_class'      => 'wee-nav-menu__list',
				'items_wrap'      => '<ul id="%1$s" class="%2$s">%3$s</ul>',
				'theme_location'  => '',
				'item_spacing'    => 'discard',
			)
		);

		if ( $bar ) {
			remove_filter( 'nav_menu_item_title', $label_cb, 99 );
		}

		if ( ! is_string( $list ) || '' === trim( $list ) ) {
			return '';
		}

		$item       = $this->string( $node, 'itemStyle' );
		$item_class = in_array( $item, array( 'chips', 'underline', 'bar' ), true ) ? ' wee-nav-menu--items-' . $item : '';
		$item_class .= true === $this->content( $node, 'carets' ) ? ' wee-nav-menu--carets' : '';
		$toggle     = 'none' === $bp ? '' : '<button type="button" class="wee-nav-menu__toggle" aria-expanded="false" aria-controls="' . esc_attr( $id ) . '">'
			. Icon::svg( 'menu' ) . '<span class="wee-sr-only">' . esc_html__( 'Menu', 'wee-builder' ) . '</span></button>';

		return '<nav class="wee-nav-menu wee-nav-menu--' . $layout . ' wee-nav-menu--bp-' . $bp . $item_class . '" aria-label="' . esc_attr( '' !== $label ? $label : __( 'Menu', 'wee-builder' ) ) . '" data-wee-nav-menu>'
			. $toggle . $list . '</nav>';
	}

	/** wee-patch-1380: these settings are on the Style tab (the split Avada makes). */
	public function look_fields(): array {
		return array( 'itemStyle' );
	}
}
