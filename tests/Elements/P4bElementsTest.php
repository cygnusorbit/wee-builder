<?php
/**
 * P4b elements: tabs, accordion, nav-menu and posts-grid render escaped,
 * accessible markup through Model\Tree / Render\Renderer; editor mode shows
 * a meaningful placeholder when the server has nothing to show.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Assets;
use WeeBuilder\Elements\Registry;
use WeeBuilder\Render\Renderer;

class P4bElementsTest extends WP_UnitTestCase {

	private static function doc( string $type, array $content = array() ): array {
		return array(
			'version' => 1,
			'root'    => array(
				array(
					'id'       => 'n_0000c001',
					'type'     => 'container',
					'children' => array(
						array(
							'id'       => 'n_0000c002',
							'type'     => 'column',
							'children' => array(
								array(
									'id'      => 'n_0000e001',
									'type'    => $type,
									'content' => $content,
								),
							),
						),
					),
				),
			),
		);
	}

	private static function render( string $type, array $content = array(), bool $editor = false ): string {
		return ( new Renderer( null, $editor ) )->render( self::doc( $type, $content ) );
	}

	public function test_registered_with_categories_and_scripts(): void {
		$expected = array(
			'tabs'       => array( 'basic', array( Assets::TABS ) ),
			'accordion'  => array( 'basic', array( Assets::ACCORDION ) ),
			'nav-menu'   => array( 'site', array( Assets::NAV_MENU ) ),
			'posts-grid' => array( 'site', array() ),
		);

		foreach ( $expected as $type => list( $category, $scripts ) ) {
			$element = Registry::instance()->get( $type );
			$this->assertNotNull( $element, $type );
			$this->assertNull( $element->allowed_children(), $type );
			$this->assertSame( $category, $element->category(), $type );
			$this->assertSame( $scripts, $element->scripts(), $type );
		}

		foreach ( array( Assets::TABS => 'assets/tabs.js', Assets::ACCORDION => 'assets/accordion.js', Assets::NAV_MENU => 'assets/nav-menu.js' ) as $handle => $file ) {
			$this->assertSame( $file, Assets::SCRIPTS[ $handle ] );
			$this->assertFileExists( WEE_BUILDER_PATH . $file );
		}
	}

	public function test_tabs_markup_is_the_aria_pattern(): void {
		$html = self::render(
			'tabs',
			array(
				'items'       => array(
					array( 'title' => 'One <b>x</b>', 'content' => 'First <strong>bold</strong><script>bad()</script>' ),
					array( 'title' => 'Two', 'content' => '<a href="javascript:alert(1)">x</a>' ),
					array( 'title' => '   ', 'content' => 'skipped: no title' ),
				),
				'orientation' => 'vertical',
			)
		);

		$this->assertStringContainsString( '<div class="wee-tabs wee-tabs--vertical wee-n-n_0000e001" data-wee-tabs data-wee-tabs-mobile="accordion" data-wee-tabs-at="1024"><div class="wee-tabs__list" role="tablist" aria-orientation="vertical">', $html );
		$this->assertStringContainsString( '<button type="button" role="tab" class="wee-tabs__tab" id="wee-tab-n_0000e001-0" aria-controls="wee-tabpanel-n_0000e001-0" aria-selected="true" tabindex="0">One x</button>', $html );
		$this->assertStringContainsString( 'id="wee-tab-n_0000e001-1" aria-controls="wee-tabpanel-n_0000e001-1" aria-selected="false" tabindex="-1">Two</button>', $html );
		$this->assertStringContainsString( '<div class="wee-tabs__panel" role="tabpanel" id="wee-tabpanel-n_0000e001-0" aria-labelledby="wee-tab-n_0000e001-0" tabindex="0">First <strong>bold</strong>', $html, 'first panel visible without JS (kses keeps or drops the script text depending on the WordPress version)' );
		$this->assertStringContainsString( 'aria-labelledby="wee-tab-n_0000e001-1" tabindex="0" hidden>', $html );
		$this->assertStringNotContainsString( 'javascript', $html );
		$this->assertStringNotContainsString( '<script', $html );
		$this->assertSame( 2, substr_count( $html, 'role="tab"' ) );

		$this->assertStringContainsString( 'wee-tabs--horizontal', self::render( 'tabs', array( 'orientation' => 'diagonal' ) ), 'bad orientation: default' );
		$this->assertSame( 3, substr_count( self::render( 'tabs' ), 'role="tabpanel"' ), 'three default tabs' );
	}

	public function test_accordion_uses_details_and_options(): void {
		$html = self::render(
			'accordion',
			array(
				'items'      => array(
					array( 'title' => 'Q1 & more', 'content' => 'A1' ),
					array( 'title' => 'Q2', 'content' => 'A2' ),
				),
				'singleOpen' => true,
				'firstOpen'  => true,
				'icon'       => 'plus',
			)
		);

		$this->assertStringContainsString( '<div class="wee-accordion wee-accordion--icon-plus wee-n-n_0000e001" data-wee-accordion data-wee-accordion-single="1">', $html );
		$this->assertStringContainsString( '<details class="wee-accordion__item" name="wee-acc-n_0000e001" open><summary class="wee-accordion__title"><span class="wee-accordion__label">Q1 &amp; more</span><span class="wee-accordion__icon" aria-hidden="true"><svg', $html );
		$this->assertStringContainsString( '<details class="wee-accordion__item" name="wee-acc-n_0000e001"><summary', $html, 'second item closed' );
		$this->assertStringContainsString( '<div class="wee-accordion__content">A2</div></details>', $html );

		$free = self::render( 'accordion', array( 'singleOpen' => false, 'firstOpen' => false, 'icon' => 'none' ) );
		$this->assertStringNotContainsString( 'name=', $free );
		$this->assertStringNotContainsString( ' open>', $free );
		$this->assertStringNotContainsString( 'data-wee-accordion-single', $free );
		$this->assertStringNotContainsString( 'wee-accordion__icon', $free );
	}

	public function test_items_elements_without_items_show_a_placeholder_in_the_editor_only(): void {
		$content = array( 'items' => array( array( 'title' => '', 'content' => 'x' ) ) );

		$this->assertStringNotContainsString( 'wee-tabs', self::render( 'tabs', $content ) );
		$this->assertStringNotContainsString( 'wee-placeholder', self::render( 'tabs', $content ) );
		$this->assertStringContainsString( 'Tabs: add an item with a title in the Content tab.', self::render( 'tabs', $content, true ) );
		$this->assertStringContainsString( 'data-wee-type="accordion"', self::render( 'accordion', $content, true ) );
	}

	public function test_nav_menu_renders_the_chosen_menu(): void {
		$menu_id = wp_create_nav_menu( 'Main "menu"' );
		$page    = self::factory()->post->create( array( 'post_type' => 'page', 'post_title' => 'About & us' ) );
		wp_update_nav_menu_item(
			$menu_id,
			0,
			array(
				'menu-item-object-id' => $page,
				'menu-item-object'    => 'page',
				'menu-item-type'      => 'post_type',
				'menu-item-status'    => 'publish',
			)
		);

		$element = Registry::instance()->get( 'nav-menu' );
		$options = $element->field_schema()[0]['options'];
		$this->assertSame( 'Main "menu"', $options[ (string) $menu_id ] );

		$html = self::render( 'nav-menu', array( 'menu' => (string) $menu_id, 'layout' => 'vertical', 'breakpoint' => 'tablet', 'ariaLabel' => 'Primary "nav"' ) );

		$this->assertStringContainsString( '<nav class="wee-nav-menu wee-nav-menu--vertical wee-nav-menu--bp-tablet wee-n-n_0000e001" aria-label="Primary &quot;nav&quot;" data-wee-nav-menu>', $html );
		$this->assertStringContainsString( '<button type="button" class="wee-nav-menu__toggle" aria-expanded="false" aria-controls="wee-nav-menu-n_0000e001"><svg', $html );
		$this->assertStringContainsString( '<ul id="wee-nav-menu-n_0000e001" class="wee-nav-menu__list">', $html );
		$this->assertStringContainsString( '>About &amp; us</a></li></ul></nav>', $html );

		$never = self::render( 'nav-menu', array( 'menu' => (string) $menu_id, 'breakpoint' => 'none' ) );
		$this->assertStringNotContainsString( 'wee-nav-menu__toggle', $never );
	}

	public function test_nav_menu_without_a_menu(): void {
		$this->assertStringNotContainsString( '<nav', self::render( 'nav-menu' ) );
		$this->assertStringNotContainsString( '<nav', self::render( 'nav-menu', array( 'menu' => '999999' ) ), 'unknown menu id is not an option' );
		$this->assertStringContainsString( 'there are no menus yet', self::render( 'nav-menu', array(), true ) );

		$empty = wp_create_nav_menu( 'Empty' );
		$this->assertStringNotContainsString( '<nav', self::render( 'nav-menu', array( 'menu' => (string) $empty ) ) );
		$this->assertStringContainsString( 'this menu has no items', self::render( 'nav-menu', array( 'menu' => (string) $empty ), true ) );
		$this->assertStringContainsString( 'choose a menu in the Content tab', self::render( 'nav-menu', array(), true ) );
	}

	public function test_posts_grid_lists_only_published_posts(): void {
		$author = self::factory()->user->create( array( 'role' => 'author', 'display_name' => 'Ann Author' ) );
		$public = self::factory()->post->create( array( 'post_title' => 'Public one', 'post_excerpt' => 'Short <em>summary</em>', 'post_author' => $author, 'post_date' => '2026-01-02 10:00:00' ) );
		self::factory()->post->create( array( 'post_title' => 'Body only', 'post_excerpt' => '', 'post_content' => '<p>' . str_repeat( 'word ', 40 ) . '</p>[gallery]', 'post_date' => '2026-01-01 10:00:00' ) );
		self::factory()->post->create( array( 'post_title' => 'Secret private', 'post_status' => 'private' ) );
		self::factory()->post->create( array( 'post_title' => 'Draft one', 'post_status' => 'draft' ) );
		self::factory()->post->create( array( 'post_title' => 'Locked', 'post_password' => 'pw', 'post_excerpt' => 'hidden excerpt', 'post_date' => '2025-12-01 10:00:00' ) );

		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );

		$html = self::render( 'posts-grid', array( 'showAuthor' => true, 'excerptLength' => 5, 'readMore' => 'More' ) );

		$this->assertStringContainsString( '<div class="wee-posts-grid wee-n-n_0000e001"><article class="wee-posts-grid__item">', $html );
		$this->assertStringContainsString( '<h3 class="wee-posts-grid__title"><a href="' . esc_url( get_permalink( $public ) ) . '">Public one</a></h3>', $html );
		$this->assertStringContainsString( '<span class="wee-posts-grid__author">Ann Author</span>', $html );
		$this->assertStringContainsString( '<p class="wee-posts-grid__excerpt">Short summary</p>', $html );
		$this->assertStringContainsString( '<p class="wee-posts-grid__excerpt">word word word word word…</p>', $html, 'trimmed body, no shortcode' );
		$this->assertStringContainsString( '>More<span class="wee-sr-only"> about Public one</span></a>', $html );
		$this->assertStringContainsString( 'datetime="2026-01-02T10:00:00+00:00"', $html );
		$this->assertStringNotContainsString( 'Secret private', $html, 'private posts never appear, even for admins' );
		$this->assertStringNotContainsString( 'Draft one', $html );
		$this->assertStringContainsString( 'Protected: Locked', $html );
		$this->assertStringNotContainsString( 'hidden excerpt', $html, 'no excerpt for protected posts' );
		$this->assertStringNotContainsString( '[gallery]', $html );

		$bare = self::render( 'posts-grid', array( 'showTitle' => false, 'showDate' => false, 'showExcerpt' => false, 'readMore' => '' ) );
		$this->assertStringNotContainsString( 'wee-posts-grid__title', $bare );
		$this->assertStringNotContainsString( '<time', $bare );
		$this->assertStringNotContainsString( 'wee-posts-grid__more', $bare );
	}

	public function test_posts_grid_query_args_are_allow_listed(): void {
		$element = Registry::instance()->get( 'posts-grid' );
		$node    = array(
			'content' => array(
				'postType' => 'page',
				'number'   => 500,
				'orderby'  => 'ID; DROP TABLE',
				'order'    => 'asc',
				'taxonomy' => 'category',
				'terms'    => 'News, <b>Events</b>,,',
			),
		);
		$args    = $element->query_args( $node );

		$this->assertSame( 'page', $args['post_type'] );
		$this->assertSame( 'publish', $args['post_status'] );
		$this->assertSame( 24, $args['posts_per_page'] );
		$this->assertSame( 'date', $args['orderby'] );
		$this->assertSame( 'ASC', $args['order'] );
		$this->assertTrue( $args['no_found_rows'] );
		$this->assertTrue( $args['ignore_sticky_posts'] );
		$this->assertArrayNotHasKey( 'tax_query', $args, 'pages have no categories' );

		$node['content']['postType'] = 'post';
		$args                         = $element->query_args( $node );
		$this->assertSame( array( 'news', 'events' ), $args['tax_query'][0]['terms'] );
		$this->assertSame( 'slug', $args['tax_query'][0]['field'] );

		$node['content']['postType'] = 'attachment';
		$this->assertSame( 'post', $element->query_args( $node )['post_type'], 'attachments are not offered' );
	}

	public function test_posts_grid_term_filter_and_columns_css(): void {
		$news = self::factory()->category->create( array( 'slug' => 'news' ) );
		self::factory()->post->create( array( 'post_title' => 'In news', 'post_category' => array( $news ) ) );
		self::factory()->post->create( array( 'post_title' => 'Elsewhere' ) );

		$html = self::render( 'posts-grid', array( 'taxonomy' => 'category', 'terms' => 'news' ) );
		$this->assertStringContainsString( 'In news', $html );
		$this->assertStringNotContainsString( 'Elsewhere', $html );

		$css = ( new Renderer() )->render_with_css( self::doc( 'posts-grid', array( 'columns' => 4, 'columnsTablet' => 9, 'columnsMobile' => 1 ) ) )['css'];
		$this->assertStringContainsString( '.wee-n-n_0000e001{grid-template-columns:repeat(4,minmax(0,1fr))}@media (max-width:1024px){.wee-n-n_0000e001{grid-template-columns:repeat(6,minmax(0,1fr))}}@media (max-width:767px){.wee-n-n_0000e001{grid-template-columns:repeat(1,minmax(0,1fr))}}', $css, 'tablet clamped to 6 by the sanitizer' );
	}

	public function test_posts_grid_without_posts(): void {
		$this->assertStringNotContainsString( 'wee-posts-grid', self::render( 'posts-grid', array( 'taxonomy' => 'category', 'terms' => 'nothing-here' ) ) );
		$this->assertStringContainsString( 'Posts Grid: no published posts match these settings.', self::render( 'posts-grid', array( 'taxonomy' => 'category', 'terms' => 'nothing-here' ), true ) );
	}

	public function test_posts_grid_never_runs_the_content_filters(): void {
		self::factory()->post->create( array( 'post_title' => 'Plain', 'post_content' => 'Body text here' ) );
		$calls = 0;
		$count = static function ( $content ) use ( &$calls ) {
			++$calls;
			return $content;
		};
		add_filter( 'the_content', $count );

		self::render( 'posts-grid' );

		remove_filter( 'the_content', $count );
		$this->assertSame( 0, $calls );
	}
}
