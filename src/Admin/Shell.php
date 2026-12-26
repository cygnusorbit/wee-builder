<?php
/**
 * The WeellooW admin shell: one top-level "WeellooW" menu with a shared header.
 *
 * Other modules add their screens with the `wee_builder_admin_pages` filter:
 *
 *     add_filter( 'wee_builder_admin_pages', function ( $pages ) {
 *         $pages['my-slug'] = array(
 *             'title'         => 'My screen',
 *             'capability'    => 'manage_options',
 *             'callback'      => 'my_render_callback',
 *             'group'         => 'primary',   // primary tab or secondary (icon) tab.
 *             'order'         => 40,
 *             'icon'          => 'dashicons-admin-generic',
 *             'legacy_parent' => 'themes.php', // optional: old URL redirects here.
 *         );
 *         return $pages;
 *     } );
 *
 * White label: `wee_builder_admin_brand` ( array( 'name' => ..., 'logo_url' => ... ) ).
 *
 * @package WeeBuilder
 */

declare( strict_types=1 );

namespace WeeBuilder\Admin;

defined( 'ABSPATH' ) || exit;

/**
 * Admin shell.
 */
final class Shell {

	public const SLUG = 'weelloow';

	public const STATUS = 'weelloow-status';

	private static bool $hooked = false;

	/** Menu icon registered for WeellooW (data URI); other WeellooW plugins reuse it. */
	private static string $icon = ''; // wee-patch-1093

	/**
	 * Hook into WordPress. Safe to call more than once.
	 */
	public static function hooks(): void {
		if ( self::$hooked ) {
			return;
		}

		self::$hooked = true;

		add_filter( 'wee_builder_admin_shell_active', '__return_true' );
		add_filter( 'wee_builder_admin_page_url', array( self::class, 'filter_url' ), 10, 2 );
		add_action( 'admin_menu', array( self::class, 'menu' ), 9 );
		add_action( 'admin_menu', array( self::class, 'tidy_menu_gap' ), 10000 );
		add_action( 'admin_head', array( self::class, 'hide_sidebar_items' ), 9999 ); // wee-patch-1092
		add_action( 'admin_init', array( self::class, 'legacy_redirect' ), 1 );
		add_action( 'in_admin_header', array( self::class, 'header' ) );
		add_action( 'all_admin_notices', array( self::class, 'notice_anchor' ), PHP_INT_MAX ); // wee-patch-1335
		add_action( 'admin_enqueue_scripts', array( self::class, 'assets' ) );
		add_filter( 'admin_body_class', array( self::class, 'body_class' ) );
	}

	/**
	 * Registered screens, sorted. The dashboard always exists.
	 *
	 * @return array<string,array<string,mixed>>
	 */
	public static function pages(): array {
		$defaults = array(
			self::SLUG   => array(
				'title'      => __( 'Dashboard', 'wee-builder' ),
				'capability' => 'edit_posts',
				'callback'   => array( self::class, 'render_dashboard' ),
				'group'      => 'primary',
				'order'      => 10,
				'icon'       => 'dashicons-dashboard',
			),
			self::STATUS => array(
				'title'      => __( 'System Status', 'wee-builder' ),
				'capability' => 'manage_options',
				'callback'   => array( self::class, 'render_status' ),
				'group'      => 'primary',
				'order'      => 90,
				'icon'       => 'dashicons-heart',
			),
		);

		$filtered = apply_filters( 'wee_builder_admin_pages', $defaults );
		$filtered = is_array( $filtered ) ? $filtered : $defaults;
		$pages    = array();

		foreach ( $filtered as $key => $page ) {
			$slug = sanitize_key( (string) $key );

			if ( '' === $slug || ! is_array( $page ) || empty( $page['callback'] ) || ! is_callable( $page['callback'] ) ) {
				continue;
			}

			$title = isset( $page['title'] ) ? (string) $page['title'] : $slug;

			$pages[ $slug ] = array(
				'slug'          => $slug,
				'title'         => $title,
				'menu_title'    => isset( $page['menu_title'] ) ? (string) $page['menu_title'] : $title,
				'capability'    => isset( $page['capability'] ) ? (string) $page['capability'] : 'manage_options',
				'callback'      => $page['callback'],
				'group'         => ( isset( $page['group'] ) && 'secondary' === $page['group'] ) ? 'secondary' : 'primary',
				'order'         => isset( $page['order'] ) ? (int) $page['order'] : 50,
				'icon'          => isset( $page['icon'] ) ? sanitize_html_class( (string) $page['icon'] ) : 'dashicons-admin-generic',
				'legacy_parent' => isset( $page['legacy_parent'] ) ? (string) $page['legacy_parent'] : '',
			);
		}

		uasort(
			$pages,
			static function ( array $a, array $b ): int {
				return array( $a['order'], $a['slug'] ) <=> array( $b['order'], $b['slug'] );
			}
		);

		return $pages;
	}

	/**
	 * First header entry: the "Options" menu with the theme, a plain "Extras" link without it.
	 *
	 * @return array<string,mixed>
	 */
	private static function options_entry(): array {
		if ( ! self::theme_active() ) {
			return array( 'items' => array( 'weelloow-extras' => array() ) );
		}

		return array(
			'label' => __( 'Options', 'wee-builder' ),
			'items' => array(
				'weelloow-options' => array( __( 'Global Options', 'wee-builder' ), __( 'Edit the global site options & styles.', 'wee-builder' ) ),
				'weelloow-extras'  => array( '', __( 'Turn theme and builder extras on or off.', 'wee-builder' ) ),
			),
		);
	}

	/**
	 * The WeellooW theme (or a child of it) is the active theme.
	 */
	public static function theme_active(): bool {
		return 'weelloow' === get_template();
	}

	/**
	 * Name and logo shown in the menu and header. White-label hook.
	 *
	 * @return array{name:string,logo_url:string}
	 */
	public static function brand(): array {
		$default = self::theme_active() ? 'WeellooW' : 'Wee Builder';
		$brand   = apply_filters(
			'wee_builder_admin_brand',
			array(
				'name'     => $default,
				'logo_url' => '',
			)
		);
		$brand = is_array( $brand ) ? $brand : array();

		return array(
			'name'     => isset( $brand['name'] ) && '' !== trim( (string) $brand['name'] ) ? (string) $brand['name'] : $default,
			'logo_url' => isset( $brand['logo_url'] ) ? (string) $brand['logo_url'] : '',
		);
	}

	/**
	 * Address of a registered screen, or the default when the shell does not own it.
	 *
	 * @param string $url  Default address.
	 * @param string $slug Screen slug.
	 */
	public static function filter_url( $url, $slug ): string {
		$slug = sanitize_key( (string) $slug );

		if ( isset( self::pages()[ $slug ] ) ) {
			return admin_url( 'admin.php?page=' . $slug );
		}

		return (string) $url;
	}

	/**
	 * The WeellooW menu icon (data URI), empty before the menu is built.
	 */
	public static function menu_icon(): string {
		return self::$icon;
	}

	/**
	 * `admin_menu`: top-level menu and its sub-menu.
	 */
	public static function menu(): void {
		// Before WordPress checks access to the old themes.php?page=... address.
		self::legacy_redirect();

		$pages = self::pages();
		$brand = self::brand();

		if ( ! isset( $pages[ self::SLUG ] ) ) {
			return;
		}

		$svg  = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -151.46 598.91 598.91"><path fill="#a7aaad" d="M.16,62.58C5.05,3.43,59.99-2.35,107.5.74c32.66,2.12,57.97,27.04,69.31,56.29l-30.43,65.34c-10.44-15.34-17.78-33.39-28.03-48.73-3.36-5.03-5.03-8.29-10.71-11.23-12.96-6.71-45.03-6.51-43.53,14.49,16.8,46.45,34.7,92.93,54.27,138.23,1.86,2.4,4.54,2.76,6.62.52L209.58,35C228.38.95,273.43-10.37,305.88,11.94c25.45,17.49,34.95,57.12,51.35,82.25.63.96-.11,1.78,2.23,1.29,15.21-44.86,47.45-84.82,96.59-93.42,123.31-21.57,165.81,132.67,55.65,175.17-26.8,10.34-55.94,11.1-84.37,9.46l-12.89-24.93,13.01-29.28c22.52-.7,48,2.4,68.42-8.92,31.45-17.44,24.13-61.04-12.27-64.83-54.78-5.7-70.23,64.56-89.79,101.54-.6,1.06-.22,1.92.02,2.97,1.36,5.88,11.24,24.27,14.73,30.23,19.2,32.69,49.28,49.48,87.65,41.07,24.05-5.27,42-21.29,56.48-40.31l46.22,32.32c-35.07,56.35-101.93,83.34-166.1,61.32-29.18-10.02-53.64-30.56-70.85-55.81-11.62,26.01-21.75,50.83-51.44,60.24-62.56,19.82-84.85-44.06-107.23-87.19l-4.5-6.95c-9.08,19.1-16.68,39.24-26.1,58.16-7.86,15.79-15.83,28.83-33.27,35.55-31.33,12.07-57.36-5.39-70.25-33.55C44.69,204.78,27.98,144.2,4.12,90.03c-1.29-5.7-3.49-12.77-3.96-18.47-.21-2.61-.22-6.36,0-8.97ZM264.38,70.79c-5.11.95-9.08,5.12-11.53,9.41-8.21,14.39-13.13,32.69-21.73,47.17l-.23,2.24,46.31,87.39c8.45,10.54,20.82,9.36,27.59-2.22,5.93-10.15,16.14-33.3,20.23-44.57.73-2.01,1.87-3.93,1.35-6.21l-44.31-86.4c-4.61-6.01-10.03-8.23-17.67-6.81Z"/></svg>'; // Wee logo (white original; WordPress recolours menu icons).
		$icon = 'data:image/svg+xml;base64,' . base64_encode( $svg ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode

		self::$icon = $icon; // wee-patch-1093

		add_menu_page(
			$brand['name'],
			$brand['name'],
			(string) $pages[ self::SLUG ]['capability'],
			self::SLUG,
			$pages[ self::SLUG ]['callback'],
			$icon,
			3
		);

		foreach ( $pages as $page ) {
			add_submenu_page(
				self::SLUG,
				$page['title'] . ' ‹ ' . $brand['name'],
				$page['menu_title'],
				$page['capability'],
				$page['slug'],
				$page['callback']
			);
		}

		do_action( 'wee_builder_admin_shell_ready' );
	}

	/**
	 * `admin_menu` (late): no empty gap under the WeellooW item.
	 *
	 * Our item sits at position 3, so WordPress's first divider (position 4)
	 * would follow it and show as a blank gap. Only a divider that directly
	 * follows our item is removed; every other divider stays.
	 */
	public static function tidy_menu_gap(): void {
		global $menu;

		if ( ! is_array( $menu ) ) {
			return;
		}

		$menu = self::without_gap_after( $menu, self::SLUG ); // phpcs:ignore WordPress.WP.GlobalVariablesOverride.Prohibited -- the admin menu is meant to be filtered here.
	}

	/**
	 * `admin_head`: the sidebar lists fewer screens than exist.
	 *
	 * The header of every shell screen already links the screens below, so the sidebar keeps the
	 * main ones. They are taken out of the menu after WordPress has checked access to the page
	 * (that check runs earlier), so each screen still opens from the header and by address.
	 * Filter `wee_builder_admin_sidebar_hidden` changes the list.
	 */
	public static function hide_sidebar_items(): void {
		global $submenu;

		if ( ! isset( $submenu[ self::SLUG ] ) || ! is_array( $submenu[ self::SLUG ] ) ) {
			return;
		}

		$hidden = apply_filters(
			'wee_builder_admin_sidebar_hidden',
			array(
				'wee-demos',
				'wee-off-canvas',
				'wee-clone-engine',
				'wee-icons',
				'wee-forms',
				'wee-form-entries',
				'wee-sliders',
				'wee-slides',
				'wee-slider-export',
				'wee-library',
				'weelloow-ai',
				'weelloow-extras',
				'wee-performance-wizard',
				'wee-setup-wizard',
			)
		);

		foreach ( (array) $submenu[ self::SLUG ] as $position => $item ) {
			if ( is_array( $item ) && isset( $item[2] ) && in_array( $item[2], (array) $hidden, true ) ) {
				unset( $submenu[ self::SLUG ][ $position ] ); // phpcs:ignore WordPress.WP.GlobalVariablesOverride.Prohibited -- the admin menu is meant to be filtered here.
			}
		}
	}

	/**
	 * The menu without the divider that directly follows the item `$slug`.
	 *
	 * @param array<int|string,mixed> $items Admin menu, as in the `$menu` global.
	 * @param string                  $slug  Menu slug of the item to look after.
	 * @return array<int|string,mixed>
	 */
	public static function without_gap_after( array $items, string $slug ): array {
		ksort( $items, SORT_NUMERIC );

		$found = false;

		foreach ( $items as $position => $item ) {
			if ( ! is_array( $item ) ) {
				continue;
			}

			if ( $found ) {
				if ( isset( $item[4] ) && false !== strpos( (string) $item[4], 'wp-menu-separator' ) ) {
					unset( $items[ $position ] );
				}
				break;
			}

			if ( isset( $item[2] ) && $slug === $item[2] ) {
				$found = true;
			}
		}

		return $items;
	}

	/**
	 * Old Appearance addresses (themes.php?page=...) forward to the shell.
	 */
	public static function legacy_redirect(): void {
		global $pagenow;

		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- read-only routing.
		if ( empty( $_GET['page'] ) || ! is_string( $_GET['page'] ) ) {
			return;
		}

		$slug = sanitize_key( wp_unslash( $_GET['page'] ) ); // phpcs:ignore WordPress.Security.NonceVerification.Recommended
		$all  = self::pages();

		if ( isset( $all[ $slug ] ) && '' !== $all[ $slug ]['legacy_parent'] && $pagenow === $all[ $slug ]['legacy_parent'] ) {
			wp_safe_redirect( admin_url( 'admin.php?page=' . $slug ) );
			exit;
		}
	}

	/**
	 * Slug of the shell screen being shown, or ''.
	 */
	public static function current(): string {
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- read-only.
		if ( empty( $_GET['page'] ) || ! is_string( $_GET['page'] ) ) {
			// wee-patch-1235: edit screens that belong to a shell screen.
			$slug = (string) apply_filters( 'wee_builder_admin_screen', '' );
			return isset( self::pages()[ $slug ] ) ? $slug : '';
		}

		$slug = sanitize_key( wp_unslash( $_GET['page'] ) ); // phpcs:ignore WordPress.Security.NonceVerification.Recommended

		return isset( self::pages()[ $slug ] ) ? $slug : '';
	}

	/**
	 * Body class on shell screens.
	 *
	 * @param mixed $classes Classes.
	 */
	public static function body_class( $classes ): string {
		$classes = is_string( $classes ) ? $classes : '';

		$slug = self::current();

		return '' !== $slug ? $classes . ' wee-adm-screen wee-adm-on-' . $slug : $classes; // 1172: per-screen class.
	}

	/**
	 * Style sheet, on shell screens only.
	 */
	public static function assets(): void {
		if ( '' === self::current() || ! defined( 'WEE_BUILDER_FILE' ) ) {
			return;
		}

		$version = defined( 'WEE_BUILDER_VERSION' ) ? WEE_BUILDER_VERSION : '1';
		wp_enqueue_style( 'wee-builder-admin-font', 'https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;700&display=swap', array(), null ); // phpcs:ignore WordPress.WP.EnqueuedResourceParameters.MissingVersion -- 1174: the Avada dashboard font.
		wp_enqueue_style( 'wee-builder-admin-shell', plugins_url( 'assets/admin-shell.css', WEE_BUILDER_FILE ), array(), $version . '.' . (int) @filemtime( dirname( WEE_BUILDER_FILE ) . '/assets/admin-shell.css' ) ); // phpcs:ignore WordPress.PHP.NoSilencedErrors
		wp_enqueue_style( 'wee-builder-admin-theme', plugins_url( 'assets/admin-theme.css', WEE_BUILDER_FILE ), array( 'wee-builder-admin-shell' ), $version . '.' . (int) @filemtime( dirname( WEE_BUILDER_FILE ) . '/assets/admin-theme.css' ) ); // phpcs:ignore WordPress.PHP.NoSilencedErrors -- wee-patch-1322.
		wp_enqueue_script( 'wee-builder-admin-theme', plugins_url( 'assets/admin-theme.js', WEE_BUILDER_FILE ), array(), $version . '.' . (int) @filemtime( dirname( WEE_BUILDER_FILE ) . '/assets/admin-theme.js' ), true ); // phpcs:ignore WordPress.PHP.NoSilencedErrors
	}

	/**
	 * Where each screen sits in the header, like the Avada header: a few top items, dropdowns for
	 * related screens, and a thin bar of content screens. A screen not listed falls into the entry
	 * marked `rest` (Maintenance). Filter `wee_builder_admin_menu` changes it.
	 *
	 * @return array{top:array<int,array<string,mixed>>,sub:array<int,array<string,mixed>>}
	 */
	public static function layout(): array {
		$layout = array(
			'top' => array(
				self::options_entry(),
				array( 'items' => array( 'wee-demo-import' => array() ) ),
				array( 'items' => array( 'wee-studio' => array() ) ),
				array(
					'label' => __( 'Maintenance', 'wee-builder' ),
					'rest'  => true,
					'items' => array(
						'wee-setup-wizard'       => array( '', __( 'Set up the theme step by step.', 'wee-builder' ) ),
						'wee-performance-wizard' => array( '', __( 'Optimize your website performance.', 'wee-builder' ) ),
						'weelloow-ai'            => array( '', __( 'Connect AI tools through MCP.', 'wee-builder' ) ),
						'wee-clone-engine'       => array( '', __( 'Capture a site and rebuild it.', 'wee-builder' ) ),
						'wee-demos'              => array( '', __( 'Choose what each demo includes.', 'wee-builder' ) ),
						'wee-license'            => array( '', __( 'Activate or check your licence.', 'wee-builder' ) ),
						'weelloow-tools'         => array( '', __( 'Clear cache, Safe Mode, Debug Bar and Replace URL.', 'wee-builder' ) ),
						'weelloow-status'        => array( '', __( 'View the system status of your install.', 'wee-builder' ) ),
					),
				),
			),
			'sub' => array(
				array( // wee-patch-1214
					'label' => __( 'Layouts', 'wee-builder' ),
					'items' => array(
						'wee-theme-builder'   => array( __( 'Layout Builder', 'wee-builder' ), __( 'Edit your site layouts.', 'wee-builder' ) ),
						'wee-layout-sections' => array( __( 'Layout Section Builder', 'wee-builder' ), __( 'Edit specific sections of a layout.', 'wee-builder' ) ),
					),
				),
				array( 'items' => array( 'wee-off-canvas' => array() ) ),
				array( 'items' => array( 'wee-icons' => array() ) ),
				array(
					'label' => __( 'Forms', 'wee-builder' ),
					'items' => array(
						'wee-forms'        => array( __( 'Form Builder', 'wee-builder' ), __( 'Build / Edit your forms.', 'wee-builder' ) ),
						'wee-form-entries' => array( '', __( 'Manage your form entries.', 'wee-builder' ) ),
					),
				),
				array( // wee-patch-1239
					'label' => __( 'Sliders', 'wee-builder' ),
					'icon'  => 'dashicons-format-gallery',
					'items' => array(
						/* translators: %s: brand name. */
						'wee-sliders'       => array( __( 'Sliders', 'wee-builder' ), sprintf( __( 'Edit your %s Sliders.', 'wee-builder' ), self::brand()['name'] ), 'dashicons-layout' ),
						/* translators: %s: brand name. */
						'wee-slides'        => array( __( 'Slides', 'wee-builder' ), sprintf( __( 'Edit your %s Slides.', 'wee-builder' ), self::brand()['name'] ), 'dashicons-text-page' ),
						/* translators: %s: brand name. */
						'wee-slider-export' => array( __( 'Export / Import Sliders', 'wee-builder' ), sprintf( __( 'Export & import your %s sliders.', 'wee-builder' ), self::brand()['name'] ), 'dashicons-migrate' ),
					),
				),
				array( 'items' => array( 'wee-library' => array() ) ),
			),
		);

		$filtered = apply_filters( 'wee_builder_admin_menu', $layout );

		return is_array( $filtered ) && isset( $filtered['top'], $filtered['sub'] ) ? $filtered : $layout;
	}

	/**
	 * Entries of one bar with the screens that exist and are allowed.
	 *
	 * @param array<int,array<string,mixed>>    $entries Layout entries.
	 * @param array<string,array<string,mixed>> $pages   Screens.
	 * @param array<string,bool>                $placed  Slugs already placed (updated).
	 * @return array<int,array<string,mixed>> label, items[slug => label, desc, icon, url], rest.
	 */
	private static function resolve( array $entries, array $pages, array &$placed ): array {
		$out = array();

		foreach ( $entries as $entry ) {
			$items = array();

			foreach ( (array) ( $entry['items'] ?? array() ) as $slug => $meta ) {
				$slug = (string) $slug;

				if ( ! isset( $pages[ $slug ] ) || ! current_user_can( (string) $pages[ $slug ]['capability'] ) ) {
					continue;
				}

				$placed[ $slug ] = true;
				$meta            = is_array( $meta ) ? $meta : array();
				$items[ $slug ]  = array(
					'label' => isset( $meta[0] ) && '' !== $meta[0] ? (string) $meta[0] : (string) $pages[ $slug ]['menu_title'],
					'desc'  => isset( $meta[1] ) ? (string) $meta[1] : '',
					'icon'  => isset( $meta[2] ) ? (string) $meta[2] : (string) $pages[ $slug ]['icon'],
					'url'   => admin_url( 'admin.php?page=' . $slug ),
				);
			}

			$out[] = array(
				'label' => isset( $entry['label'] ) ? (string) $entry['label'] : '',
				'rest'  => ! empty( $entry['rest'] ),
				'icon'  => isset( $entry['icon'] ) ? (string) $entry['icon'] : '',
				'items' => $items,
			);
		}

		return $out;
	}

	/**
	 * One bar: single screens are links, entries with a label are dropdowns.
	 *
	 * @param array<int,array<string,mixed>> $entries Resolved entries.
	 * @param string                         $current Current slug.
	 * @param string                         $class_name CSS class.
	 * @param bool                           $icons   Show icons on the bar items.
	 */
	private static function bar( array $entries, string $current, string $class_name, bool $icons ): void {
		$entries = array_filter( $entries, static fn( array $e ): bool => array() !== $e['items'] );

		if ( ! $entries ) {
			return;
		}

		echo '<nav class="' . esc_attr( $class_name ) . '" aria-label="' . esc_attr( 'wee-adm-head__primary' === $class_name ? __( 'Primary', 'wee-builder' ) : __( 'Content', 'wee-builder' ) ) . '"><ul class="wee-adm-menu">';

		foreach ( $entries as $entry ) {
			$items  = $entry['items'];
			$first  = reset( $items );
			$drop   = '' !== $entry['label'] && count( $items ) > 0;
			$label  = '' !== $entry['label'] ? $entry['label'] : $first['label'];
			$active = isset( $items[ $current ] );

			echo '<li class="wee-adm-menu__item' . ( $drop ? ' has-sub' : '' ) . ( $active ? ' is-active' : '' ) . '"><a href="' . esc_url( $first['url'] ) . '" class="wee-adm-menu__link' . ( $active ? ' is-active' : '' ) . '"' . ( $active ? ' aria-current="page"' : '' ) . ( $drop ? ' aria-haspopup="true"' : '' ) . '>';

			if ( $icons ) {
				echo '<span class="dashicons ' . esc_attr( ! empty( $entry['icon'] ) ? $entry['icon'] : $first['icon'] ) . '" aria-hidden="true"></span>';
			}

			echo '<span>' . esc_html( $label ) . '</span></a>';

			if ( $drop ) {
				echo '<ul class="wee-adm-sub">';

				foreach ( $items as $slug => $item ) {
					echo '<li><a href="' . esc_url( $item['url'] ) . '"' . ( $current === $slug ? ' class="is-active" aria-current="page"' : '' ) . '><span class="dashicons ' . esc_attr( $item['icon'] ) . '" aria-hidden="true"></span><span class="wee-adm-sub__text"><span class="wee-adm-sub__label">' . esc_html( $item['label'] ) . '</span>';

					if ( '' !== $item['desc'] ) {
						echo '<span class="wee-adm-sub__desc">' . esc_html( $item['desc'] ) . '</span>';
					}

					echo '</span></a></li>';
				}

				echo '</ul>';
			}

			echo '</li>';
		}

		echo '</ul></nav>';
	}

	/**
	 * `in_admin_header`: brand and top items with dropdowns, then the thin bar with version, registration and content screens.
	 */
	public static function notice_anchor(): void { // wee-patch-1335
		// WordPress moves notices to just after this marker; without it they land inside the first box.
		if ( '' !== self::current() ) {
			echo '<hr class="wp-header-end">';
		}
	}

	public static function header(): void {
		$current = self::current();

		if ( '' === $current ) {
			return;
		}

		$pages  = self::pages();
		$brand  = self::brand();
		$layout = self::layout();
		$placed = array( self::SLUG => true );
		$top    = self::resolve( $layout['top'], $pages, $placed );
		$sub    = self::resolve( $layout['sub'], $pages, $placed );

		// Screens nobody placed go into the entry marked `rest`.
		foreach ( $pages as $slug => $page ) {
			if ( isset( $placed[ $slug ] ) || 'wee-layout-sections' === $slug || ! current_user_can( (string) $page['capability'] ) ) {
				continue;
			}

			foreach ( $top as $i => $entry ) {
				if ( $entry['rest'] ) {
					$top[ $i ]['items'][ $slug ] = array(
						'label' => (string) $page['menu_title'],
						'desc'  => '',
						'icon'  => (string) $page['icon'],
						'url'   => admin_url( 'admin.php?page=' . $slug ),
					);
					break;
				}
			}
		}

		// wee-patch-1322: apply the saved dark choice before the screen paints.
		wp_print_inline_script_tag( '(function(){var t;try{t=localStorage.getItem("weeAdminTheme")}catch(e){}if("light"!==t)document.body.classList.add("wee-adm-dark")})()' );

		echo '<div class="wee-adm-head">';
		echo '<button type="button" class="wee-adm-theme" data-wee-theme-toggle aria-pressed="false" aria-label="' . esc_attr__( 'Dark mode', 'wee-builder' ) . '" title="' . esc_attr__( 'Day / dark mode', 'wee-builder' ) . '">';
		echo '<svg class="wee-adm-theme__moon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
		echo '<svg class="wee-adm-theme__sun" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
		echo '</button><div class="wee-adm-head__top">';
		echo '<a class="wee-adm-head__brand" href="' . esc_url( admin_url( 'admin.php?page=' . self::SLUG ) ) . '" aria-label="' . esc_attr( $brand['name'] ) . '">';

		if ( '' !== $brand['logo_url'] ) {
			echo '<img src="' . esc_url( $brand['logo_url'] ) . '" alt="" width="32" height="32">';
		} else {
			echo '<img class="wee-adm-head__logo" src="' . esc_url( plugins_url( 'assets/wee-logo-color.png', WEE_BUILDER_FILE ) ) . '" alt="" width="64" height="32" style="height:32px;width:auto">';
		}

		echo '</a>';

		self::bar( $top, $current, 'wee-adm-head__primary', false );

		echo '</div><div class="wee-adm-head__subbar">';

		if ( defined( 'WEE_BUILDER_VERSION' ) ) {
			echo '<span class="wee-adm-head__ver">V' . esc_html( (string) WEE_BUILDER_VERSION ) . '</span>';
		}

		$reg = apply_filters( 'wee_builder_admin_registration', '' );

		if ( 'registered' === $reg || 'unregistered' === $reg ) {
			echo '<span class="wee-adm-head__reg is-' . esc_attr( $reg ) . '">' . esc_html( 'registered' === $reg ? __( 'Registered', 'wee-builder' ) : __( 'Not registered', 'wee-builder' ) ) . '</span>';
		}

		self::bar( $sub, $current, 'wee-adm-head__secondary', true );

		echo '</div></div>';
	}

	/**
	 * Dashboard screen.
	 */
	public static function render_dashboard(): void {
		$user  = wp_get_current_user();
		$name  = $user->exists() ? $user->display_name : __( 'there', 'wee-builder' );
		$brand = self::brand();
		$pages = self::pages();

		echo '<div class="wrap wee-adm-wrap">';
		echo '<div class="wee-adm-hero"><div>';
		/* translators: %s: user name. */
		echo '<h1>' . esc_html( sprintf( __( 'Hello %s!', 'wee-builder' ), $name ) ) . '</h1>';
		/* translators: %s: product name. */
		echo '<p>' . esc_html( sprintf( __( 'Welcome to %s. Build pages, headers, footers and whole websites with one builder.', 'wee-builder' ), $brand['name'] ) ) . '</p>';
		echo '<p class="wee-adm-actions"><a class="button button-primary" href="' . esc_url( admin_url( 'post-new.php?post_type=page' ) ) . '">' . esc_html__( 'Add a new page', 'wee-builder' ) . '</a> ';
		echo '<a class="button" href="' . esc_url( admin_url( 'edit.php?post_type=page' ) ) . '">' . esc_html__( 'All pages', 'wee-builder' ) . '</a></p>';
		echo '</div></div>';

		do_action( 'wee_builder_dashboard_after_hero', $brand ); // wee-patch-1331

		echo '<div class="wee-adm-grid">';

		// Pages built with the builder.
		$query = new \WP_Query(
			array(
				'post_type'      => array( 'page', 'post' ),
				'post_status'    => array( 'publish', 'draft', 'pending', 'private' ),
				'meta_key'       => \WeeBuilder\Document::META_DATA, // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key
				'posts_per_page' => 6,
				'orderby'        => 'modified',
				'order'          => 'DESC',
			)
		);

		echo '<section class="wee-adm-card"><h2>' . esc_html__( 'Recently built', 'wee-builder' ) . '</h2>';

		if ( $query->have_posts() ) {
			echo '<ul class="wee-adm-list">';

			foreach ( $query->posts as $post ) {
				$title = get_the_title( $post );
				$title = '' !== $title ? $title : __( '(no title)', 'wee-builder' );

				echo '<li><span>' . esc_html( $title ) . '</span>';
				echo '<a href="' . esc_url( EditorPage::url( (int) $post->ID ) ) . '">' . esc_html__( 'Edit', 'wee-builder' ) . '</a></li>';
			}

			echo '</ul>';
		} else {
			echo '<p class="description">' . esc_html__( 'Nothing built yet. Add a page, then choose Edit with the builder.', 'wee-builder' ) . '</p>';
		}

		echo '</section>';

		// Quick links to the other screens.
		echo '<section class="wee-adm-card"><h2>' . esc_html__( 'Quick links', 'wee-builder' ) . '</h2><ul class="wee-adm-list">';

		foreach ( $pages as $page ) {
			if ( self::SLUG === $page['slug'] || ! current_user_can( (string) $page['capability'] ) ) {
				continue;
			}

			echo '<li><span>' . esc_html( (string) $page['menu_title'] ) . '</span><a href="' . esc_url( admin_url( 'admin.php?page=' . $page['slug'] ) ) . '">' . esc_html__( 'Open', 'wee-builder' ) . '</a></li>';
		}

		echo '<li><span>' . esc_html__( 'Customize', 'wee-builder' ) . '</span><a href="' . esc_url( admin_url( 'customize.php' ) ) . '">' . esc_html__( 'Open', 'wee-builder' ) . '</a></li>';
		echo '</ul></section>';

		// Modules.
		echo '<section class="wee-adm-card"><h2>' . esc_html__( 'Modules', 'wee-builder' ) . '</h2><ul class="wee-adm-list">';

		foreach ( self::modules() as $label => $state ) {
			echo '<li><span>' . esc_html( $label ) . '</span><b class="wee-adm-chip ' . ( $state['on'] ? 'is-on' : 'is-off' ) . '">' . esc_html( $state['text'] ) . '</b></li>';
		}

		echo '</ul></section>';

		echo '</div></div>';
	}

	/**
	 * Add-on modules and their state.
	 *
	 * @return array<string,array{on:bool,text:string}>
	 */
	public static function modules(): array {
		$pro = defined( 'WEE_BUILDER_PRO_VERSION' );

		$rows = array(
			__( 'Wee-Builder Core', 'wee-builder' ) => array(
				'on'   => defined( 'WEE_BUILDER_VERSION' ),
				'text' => defined( 'WEE_BUILDER_VERSION' ) ? (string) WEE_BUILDER_VERSION : __( 'Not installed', 'wee-builder' ),
			),
			__( 'Wee-Builder Pro', 'wee-builder' )  => array(
				'on'   => $pro,
				'text' => $pro ? (string) WEE_BUILDER_PRO_VERSION : __( 'Not installed', 'wee-builder' ),
			),
			'WooCommerce'                           => self::chip( class_exists( 'WooCommerce' ) ),
			'Easy Digital Downloads'                => self::chip( class_exists( 'Easy_Digital_Downloads' ) ),
			'BuddyPress'                            => self::chip( function_exists( 'buddypress' ) ),
			'myCRED'                                => self::chip( function_exists( 'mycred' ) || class_exists( 'myCRED_Core' ) ),
		);

		return $rows;
	}

	/**
	 * Chip state for an optional integration.
	 *
	 * @param bool $on Active.
	 * @return array{on:bool,text:string}
	 */
	private static function chip( bool $on ): array {
		return array(
			'on'   => $on,
			'text' => $on ? __( 'Active', 'wee-builder' ) : __( 'Not installed', 'wee-builder' ),
		);
	}

	/**
	 * System status screen (Avada layout: heading card, version card, environment cards, plugins).
	 */
	public static function render_status(): void { // 1173
		global $wpdb;

		$yes = '<mark class="yes">&#10004;</mark>';
		$no  = '<mark class="error">&#10005;</mark>';
		$dash = '&ndash;';
		$tick = static function ( bool $on ) use ( $yes, $no ) {
			return array( $on ? $yes : $no, $on ? "\u{2714}" : "\u{2715}" );
		};

		$theme    = wp_get_theme();
		$versions = array( __( 'Current Version', 'wee-builder' ) => array( esc_html( (string) $theme->get( 'Version' ) ), (string) $theme->get( 'Version' ) ) );
		$packages = array(
			'WEE_CORE_VERSION'          => __( 'Wee Core', 'wee-builder' ),
			'WEE_BUILDER_VERSION'       => __( 'Wee-Builder Core', 'wee-builder' ),
			'WEE_BUILDER_PRO_VERSION'   => __( 'Wee-Builder Pro', 'wee-builder' ),
			'WEE_WHITE_LABEL_VERSION'   => __( 'Wee White Label', 'wee-builder' ),
		);

		foreach ( $packages as $const => $label ) {
			if ( defined( $const ) ) {
				$versions[ $label ] = array( esc_html( (string) constant( $const ) ), (string) constant( $const ) );
			}
		}

		$memory = (string) ini_get( 'memory_limit' );
		$wp     = array(
			__( 'Home URL', 'wee-builder' )         => array( esc_html( home_url() ), home_url() ),
			__( 'Site URL', 'wee-builder' )         => array( esc_html( site_url() ), site_url() ),
			__( 'WP Content Path', 'wee-builder' )  => array( esc_html( WP_CONTENT_DIR ), WP_CONTENT_DIR ),
			__( 'WP Path', 'wee-builder' )          => array( esc_html( ABSPATH ), ABSPATH ),
			__( 'WP Version', 'wee-builder' )       => array( esc_html( get_bloginfo( 'version' ) ), get_bloginfo( 'version' ) ),
			__( 'WP Multisite', 'wee-builder' )     => is_multisite() ? $tick( true ) : array( $dash, "\u{2013}" ),
			__( 'PHP Memory Limit', 'wee-builder' ) => array( esc_html( size_format( wp_convert_hr_to_bytes( $memory ) ) ), (string) size_format( wp_convert_hr_to_bytes( $memory ) ) ),
			__( 'WP Debug Mode', 'wee-builder' )    => ( defined( 'WP_DEBUG' ) && WP_DEBUG ) ? $tick( true ) : array( $dash, "\u{2013}" ),
			__( 'Language', 'wee-builder' )         => array( esc_html( get_locale() ), get_locale() ),
		);

		$gd     = function_exists( 'gd_info' ) ? gd_info() : array();
		$server = array(
			__( 'Server Info', 'wee-builder' )           => array( esc_html( isset( $_SERVER['SERVER_SOFTWARE'] ) ? sanitize_text_field( wp_unslash( (string) $_SERVER['SERVER_SOFTWARE'] ) ) : '' ), isset( $_SERVER['SERVER_SOFTWARE'] ) ? sanitize_text_field( wp_unslash( (string) $_SERVER['SERVER_SOFTWARE'] ) ) : '' ),
			__( 'PHP Version', 'wee-builder' )           => array( esc_html( PHP_VERSION ), PHP_VERSION ),
			__( 'PHP Post Max Size', 'wee-builder' )     => array( esc_html( size_format( wp_convert_hr_to_bytes( (string) ini_get( 'post_max_size' ) ) ) ), (string) size_format( wp_convert_hr_to_bytes( (string) ini_get( 'post_max_size' ) ) ) ),
			__( 'PHP Time Limit', 'wee-builder' )        => array( esc_html( (string) ini_get( 'max_execution_time' ) ), (string) ini_get( 'max_execution_time' ) ),
			__( 'PHP Max Input Vars', 'wee-builder' )    => array( esc_html( (string) ini_get( 'max_input_vars' ) ), (string) ini_get( 'max_input_vars' ) ),
			__( 'ZipArchive', 'wee-builder' )            => $tick( class_exists( 'ZipArchive' ) ),
			__( 'cURL', 'wee-builder' )                  => $tick( function_exists( 'curl_init' ) ),
			__( 'PHP Mail', 'wee-builder' )              => $tick( function_exists( 'mail' ) ),
			__( 'MySQL Version', 'wee-builder' )         => array( esc_html( is_object( $wpdb ) ? (string) $wpdb->db_version() : '' ), is_object( $wpdb ) ? (string) $wpdb->db_version() : '' ),
			__( 'Max Upload Size', 'wee-builder' )       => array( esc_html( size_format( wp_max_upload_size() ) ), (string) size_format( wp_max_upload_size() ) ),
			__( 'DOMDocument', 'wee-builder' )           => $tick( class_exists( 'DOMDocument' ) ),
			__( 'GD Library', 'wee-builder' )            => array( esc_html( isset( $gd['GD Version'] ) ? (string) $gd['GD Version'] : '' ), isset( $gd['GD Version'] ) ? (string) $gd['GD Version'] : '' ),
		);

		if ( ! function_exists( 'get_plugins' ) ) {
			require_once ABSPATH . 'wp-admin/includes/plugin.php';
		}

		$plugins = array();
		$active  = (array) get_option( 'active_plugins', array() );

		foreach ( get_plugins() as $file => $data ) {
			if ( in_array( $file, $active, true ) ) {
				$author            = (string) wp_strip_all_tags( (string) $data['Author'] );
				$link              = '' !== (string) $data['AuthorURI'] ? '<a href="' . esc_url( (string) $data['AuthorURI'] ) . '" target="_blank" rel="noopener">' . esc_html( $author ) . '</a>' : esc_html( $author );
				$plugins[ (string) $data['Name'] ] = array( 'by ' . $link, 'by ' . $author );
			}
		}

		$sections = array(
			sprintf( /* translators: %s: theme name. */ __( '%s Version History', 'wee-builder' ), $theme->get( 'Name' ) ) => $versions,
			__( 'WordPress Environment', 'wee-builder' ) => $wp,
			__( 'Server Environment', 'wee-builder' )    => $server,
			__( 'Active Plugins', 'wee-builder' )        => $plugins,
		);

		$report = '';

		foreach ( $sections as $title => $rows ) {
			$report .= "\n### " . $title . " ###\n\n";

			foreach ( $rows as $label => $cell ) {
				$report .= $label . ': ' . $cell[1] . "\n";
			}
		}

		echo '<div class="wrap wee-adm-wrap wee-st"><h1 class="screen-reader-text">' . esc_html__( 'System Status', 'wee-builder' ) . '</h1>';
		echo '<section class="wee-adm-card wee-st-card"><h2 class="wee-st-heading">' . esc_html__( 'System Status', 'wee-builder' ) . '</h2>';
		echo '<p class="wee-st-intro">' . esc_html__( 'On this page you can see your version history and details regarding your site environment.', 'wee-builder' ) . '</p>';
		echo '<div class="wee-st-notices"><div class="wee-st-notice"><svg class="wee-st-info" width="16.5" height="16.5" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="7.2" y="7" width="1.6" height="5" fill="currentColor"/><circle cx="8" cy="4.8" r="1" fill="currentColor"/></svg><p>' . esc_html__( 'Click the button below to produce a system status report. Add this information to support tickets if you are experiencing technical issues.', 'wee-builder' ) . '</p></div>';
		echo '<div class="wee-st-notice wee-st-notice--button"><button type="button" class="button button-primary wee-st-btn" id="wee-st-get">' . esc_html__( 'Get System Report', 'wee-builder' ) . '</button></div></div>';
		echo '<div class="wee-st-report" id="wee-st-report" hidden><textarea readonly rows="12" id="wee-st-text">' . esc_textarea( $report ) . '</textarea><p><button type="button" class="button button-primary wee-st-btn" id="wee-st-copy">' . esc_html__( 'Copy For Support', 'wee-builder' ) . '</button></p></div></section>';

		foreach ( $sections as $title => $rows ) {
			echo '<section class="wee-adm-card wee-st-card"><h3>' . esc_html( (string) $title ) . '</h3><table class="widefat"><tbody>';

			foreach ( $rows as $label => $cell ) {
				$is_plugin = 'by ' === substr( $cell[1], 0, 3 ) && __( 'Active Plugins', 'wee-builder' ) === $title;
				$name      = $is_plugin ? esc_html( (string) $label ) : esc_html( (string) $label ) . ':';
				$help      = $is_plugin || __( 'Active Plugins', 'wee-builder' ) === $title || sprintf( /* translators: %s: theme name. */ __( '%s Version History', 'wee-builder' ), $theme->get( 'Name' ) ) === $title ? '' : '<a href="#" class="help_tip">[?]</a>';
				echo '<tr><td>' . $name . '</td><td class="help">' . $help . '</td><td>' . $cell[0] . '</td></tr>'; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped when built.
			}

			echo '</tbody></table></section>';
		}

		echo '</div>';
		echo '<script>(function(){var g=document.getElementById("wee-st-get"),c=document.getElementById("wee-st-copy"),r=document.getElementById("wee-st-report"),t=document.getElementById("wee-st-text");if(!g||!c||!r||!t){return;}document.querySelectorAll(".wee-st .help_tip").forEach(function(a){a.addEventListener("click",function(e){e.preventDefault();});});g.addEventListener("click",function(){r.hidden=false;t.focus();t.select();});c.addEventListener("click",function(){t.focus();t.select();try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t.value);}else{document.execCommand("copy");}}catch(e){document.execCommand("copy");}});})();</script>';
	}
}
