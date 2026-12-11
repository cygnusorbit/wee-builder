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
		add_action( 'admin_init', array( self::class, 'legacy_redirect' ), 1 );
		add_action( 'in_admin_header', array( self::class, 'header' ) );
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
	 * Name and logo shown in the menu and header. White-label hook.
	 *
	 * @return array{name:string,logo_url:string}
	 */
	public static function brand(): array {
		$brand = apply_filters(
			'wee_builder_admin_brand',
			array(
				'name'     => 'WeellooW',
				'logo_url' => '',
			)
		);
		$brand = is_array( $brand ) ? $brand : array();

		return array(
			'name'     => isset( $brand['name'] ) && '' !== trim( (string) $brand['name'] ) ? (string) $brand['name'] : 'WeellooW',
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

		$svg  = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path fill="#a7aaad" d="M1.5 4h2.6l2.1 8.2L8.4 6h3.2l2.2 6.2L15.9 4h2.6l-3.4 12h-2.6L10 9.8 7.5 16H4.9z"/></svg>';
		$icon = 'data:image/svg+xml;base64,' . base64_encode( $svg ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.obfuscation_base64_encode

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
			return '';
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

		return '' !== self::current() ? $classes . ' wee-adm-screen' : $classes;
	}

	/**
	 * Style sheet, on shell screens only.
	 */
	public static function assets(): void {
		if ( '' === self::current() || ! defined( 'WEE_BUILDER_FILE' ) ) {
			return;
		}

		$version = defined( 'WEE_BUILDER_VERSION' ) ? WEE_BUILDER_VERSION : '1';
		wp_enqueue_style( 'wee-builder-admin-shell', plugins_url( 'assets/admin-shell.css', WEE_BUILDER_FILE ), array(), $version );
	}

	/**
	 * `in_admin_header`: brand, primary tabs, secondary icon tabs.
	 */
	public static function header(): void {
		$current = self::current();

		if ( '' === $current ) {
			return;
		}

		$pages = self::pages();
		$brand = self::brand();

		echo '<div class="wee-adm-head"><div class="wee-adm-head__top">';
		echo '<a class="wee-adm-head__brand" href="' . esc_url( admin_url( 'admin.php?page=' . self::SLUG ) ) . '">';

		if ( '' !== $brand['logo_url'] ) {
			echo '<img src="' . esc_url( $brand['logo_url'] ) . '" alt="" width="32" height="32">';
		} else {
			echo '<svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#2d81ff"/><path d="M6.5 10.5l3.6 11.5 3.9-8.8 3.9 8.8 3.6-11.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" transform="translate(1.5 0)"/></svg>';
		}

		echo '<span class="wee-adm-head__name">' . esc_html( $brand['name'] ) . '</span>';

		if ( defined( 'WEE_BUILDER_VERSION' ) ) {
			echo '<span class="wee-adm-head__ver">' . esc_html( (string) WEE_BUILDER_VERSION ) . '</span>';
		}

		echo '</a>';

		self::nav( $pages, 'primary', $current, 'wee-adm-head__primary', false );

		echo '</div>';

		self::nav( $pages, 'secondary', $current, 'wee-adm-head__secondary', true );

		echo '</div>';
	}

	/**
	 * One tab list.
	 *
	 * @param array<string,array<string,mixed>> $pages   Screens.
	 * @param string                            $group   primary|secondary.
	 * @param string                            $current Current slug.
	 * @param string                            $class_name CSS class.
	 * @param bool                              $icons   Show icons.
	 */
	private static function nav( array $pages, string $group, string $current, string $class_name, bool $icons ): void {
		$items = array_filter(
			$pages,
			static function ( array $page ) use ( $group ): bool {
				return $group === $page['group'] && current_user_can( (string) $page['capability'] );
			}
		);

		if ( ! $items ) {
			return;
		}

		echo '<nav class="' . esc_attr( $class_name ) . '" aria-label="' . esc_attr( ucfirst( $group ) ) . '"><ul>';

		foreach ( $items as $page ) {
			$active = $current === $page['slug'];

			echo '<li><a href="' . esc_url( admin_url( 'admin.php?page=' . $page['slug'] ) ) . '" class="' . ( $active ? 'is-active' : '' ) . '"' . ( $active ? ' aria-current="page"' : '' ) . '>';

			if ( $icons ) {
				echo '<span class="dashicons ' . esc_attr( (string) $page['icon'] ) . '" aria-hidden="true"></span>';
			}

			echo '<span>' . esc_html( (string) $page['menu_title'] ) . '</span></a></li>';
		}

		echo '</ul></nav>';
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
	 * System status screen.
	 */
	public static function render_status(): void {
		global $wpdb;

		$theme = wp_get_theme();
		$rows  = array(
			__( 'Theme', 'wee-builder' )          => $theme->get( 'Name' ) . ' ' . $theme->get( 'Version' ),
			__( 'WordPress', 'wee-builder' )      => get_bloginfo( 'version' ),
			__( 'PHP', 'wee-builder' )            => PHP_VERSION,
			__( 'Database', 'wee-builder' )       => is_object( $wpdb ) ? (string) $wpdb->db_version() : '',
			__( 'Memory limit', 'wee-builder' )   => (string) ini_get( 'memory_limit' ),
			__( 'Max execution', 'wee-builder' )  => (string) ini_get( 'max_execution_time' ) . 's',
			__( 'Upload limit', 'wee-builder' )   => size_format( wp_max_upload_size() ),
			__( 'Debug mode', 'wee-builder' )     => ( defined( 'WP_DEBUG' ) && WP_DEBUG ) ? __( 'On', 'wee-builder' ) : __( 'Off', 'wee-builder' ),
			__( 'Permalinks', 'wee-builder' )     => (string) get_option( 'permalink_structure', '' ) !== '' ? (string) get_option( 'permalink_structure' ) : __( 'Plain', 'wee-builder' ),
			__( 'Site address', 'wee-builder' )   => home_url(),
		);

		foreach ( self::modules() as $label => $state ) {
			$rows[ $label ] = $state['text'];
		}

		$report = '';

		foreach ( $rows as $label => $value ) {
			$report .= $label . ': ' . $value . "\n";
		}

		echo '<div class="wrap wee-adm-wrap"><h1 class="screen-reader-text">' . esc_html__( 'System Status', 'wee-builder' ) . '</h1>';
		echo '<section class="wee-adm-card"><h2>' . esc_html__( 'System Status', 'wee-builder' ) . '</h2><table class="widefat striped wee-adm-table"><tbody>';

		foreach ( $rows as $label => $value ) {
			echo '<tr><th scope="row">' . esc_html( (string) $label ) . '</th><td>' . esc_html( (string) $value ) . '</td></tr>';
		}

		echo '</tbody></table>';
		echo '<p><textarea id="wee-adm-report" class="large-text code" rows="8" readonly>' . esc_textarea( $report ) . '</textarea></p>';
		echo '<p><button type="button" class="button" id="wee-adm-copy">' . esc_html__( 'Copy report', 'wee-builder' ) . '</button></p></section></div>';
		echo '<script>(function(){var b=document.getElementById("wee-adm-copy"),t=document.getElementById("wee-adm-report");if(!b||!t){return;}b.addEventListener("click",function(){t.focus();t.select();try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t.value);}else{document.execCommand("copy");}}catch(e){document.execCommand("copy");}});})();</script>';
	}
}
