<?php
/**
 * Posts Grid pagination: page size, page argument per node, links, limits.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Elements\Core\PostsGrid;
use WeeBuilder\Render\Renderer;

class PostsGridPaginationTest extends WP_UnitTestCase {

	private const PARAM = 'wee_pg_n0000e001';

	public function set_up(): void {
		parent::set_up();

		for ( $i = 1; $i <= 7; $i++ ) {
			self::factory()->post->create( array( 'post_title' => 'Post ' . $i, 'post_date' => sprintf( '2026-01-%02d 10:00:00', $i ) ) );
		}
	}

	public function tear_down(): void {
		unset( $_GET[ self::PARAM ], $_GET['other'], $_GET['wee_pg_n0000e002'], $_SERVER['REQUEST_URI'] );
		parent::tear_down();
	}

	private static function render( array $content, string $id = 'n_0000e001' ): string {
		$doc = array(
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
									'id'      => $id,
									'type'    => 'posts-grid',
									'content' => $content,
								),
							),
						),
					),
				),
			),
		);

		return ( new Renderer() )->render( $doc );
	}

	public function test_off_by_default_no_nav_and_everything_in_one_page(): void {
		$html = self::render( array( 'number' => 3 ) );

		$this->assertStringNotContainsString( 'wee-posts-grid__pagination', $html );
		$this->assertSame( 3, substr_count( $html, '<article' ) );
	}

	public function test_first_page_has_page_size_posts_and_next_but_no_previous(): void {
		$html = self::render( array( 'number' => 3, 'paginate' => true ) );

		$this->assertSame( 3, substr_count( $html, '<article' ) );
		$this->assertStringContainsString( 'Post 7', $html );
		$this->assertStringNotContainsString( 'Post 4<', $html );
		$this->assertStringContainsString( 'wee-posts-grid__pagination', $html );
		$this->assertStringContainsString( '<span class="wee-posts-grid__page is-current" aria-current="page">1</span>', $html );
		$this->assertStringContainsString( 'wee-posts-grid__next', $html );
		$this->assertStringNotContainsString( 'wee-posts-grid__prev', $html );
		$this->assertStringContainsString( '</nav></div>', $html, 'the nav closes the grid' );
	}

	public function test_page_argument_selects_the_page_and_links_keep_other_arguments(): void {
		$_SERVER['REQUEST_URI'] = '/blog/?other=x&' . self::PARAM . '=2';
		$_GET['other']          = 'x';
		$_GET[ self::PARAM ]    = '2';
		$html                   = self::render( array( 'number' => 3, 'paginate' => true ) );

		$this->assertStringContainsString( 'Post 4', $html );
		$this->assertStringNotContainsString( 'Post 7', $html );
		$this->assertStringContainsString( '<span class="wee-posts-grid__page is-current" aria-current="page">2</span>', $html );
		$this->assertStringContainsString( 'href="/blog/?other=x" rel="prev"', $html, 'page 1 drops the argument' );
		$this->assertStringContainsString( 'href="/blog/?other=x&#038;' . self::PARAM . '=3" rel="next"', $html );
	}

	public function test_page_beyond_the_last_shows_the_last_page(): void {
		$_GET[ self::PARAM ] = '40';
		$html                = self::render( array( 'number' => 3, 'paginate' => true ) );

		$this->assertSame( 1, substr_count( $html, '<article' ) );
		$this->assertStringContainsString( 'aria-current="page">3</span>', $html );
	}

	public function test_junk_page_argument_means_page_one(): void {
		foreach ( array( 'abc', '-2', '0', '1.5', '' ) as $junk ) {
			$_GET[ self::PARAM ] = $junk;
			$this->assertStringContainsString( 'aria-current="page">1</span>', self::render( array( 'number' => 3, 'paginate' => true ) ), $junk );
		}

		$_GET[ self::PARAM ] = array( '2' );
		$this->assertStringContainsString( 'aria-current="page">1</span>', self::render( array( 'number' => 3, 'paginate' => true ) ) );
	}

	public function test_grids_paginate_independently(): void {
		$_GET['wee_pg_n0000e002'] = '3';
		$html                     = self::render( array( 'number' => 3, 'paginate' => true ) );

		$this->assertStringContainsString( 'aria-current="page">1</span>', $html, 'another grid\'s argument is ignored' );
	}

	public function test_single_page_has_no_nav(): void {
		$this->assertStringNotContainsString( 'wee-posts-grid__pagination', self::render( array( 'number' => 24, 'paginate' => true ) ) );
	}

	public function test_random_order_never_paginates(): void {
		$html = self::render( array( 'number' => 3, 'paginate' => true, 'orderby' => 'rand' ) );

		$this->assertStringNotContainsString( 'wee-posts-grid__pagination', $html );
		$this->assertSame( 3, substr_count( $html, '<article' ) );
	}

	public function test_links_are_hash_in_admin_requests(): void {
		set_current_screen( 'dashboard' );

		try {
			$this->assertStringContainsString( 'href="#" rel="next"', self::render( array( 'number' => 3, 'paginate' => true ) ) );
		} finally {
			set_current_screen( 'front' );
		}
	}

	public function test_request_uri_cannot_turn_the_link_into_another_host(): void {
		$_SERVER['REQUEST_URI'] = '//evil.example/path?x=1';
		$html                   = self::render( array( 'number' => 3, 'paginate' => true ) );

		$this->assertStringNotContainsString( 'href="//', $html );
		$this->assertStringNotContainsString( 'evil.example', $html );
		$this->assertStringContainsString( 'href="/path?', $html, 'only the path of the request is kept' );
	}

	public function test_page_items_window(): void {
		$this->assertSame( array(), PostsGrid::page_items( 1, 0 ) );
		$this->assertSame( array( 1, 2, 3 ), PostsGrid::page_items( 2, 3 ) );
		$this->assertSame( array( 1, 2, 3, 4, 5, 6, 7 ), PostsGrid::page_items( 4, 7 ) );
		$this->assertSame( array( 1, 2, '…', 20 ), PostsGrid::page_items( 1, 20 ) );
		$this->assertSame( array( 1, '…', 9, 10, 11, '…', 20 ), PostsGrid::page_items( 10, 20 ) );
		$this->assertSame( array( 1, '…', 19, 20 ), PostsGrid::page_items( 20, 20 ) );
	}

	public function test_page_param_is_safe_and_per_node(): void {
		$this->assertSame( 'wee_pg_n0000e001', PostsGrid::page_param( array( 'id' => 'n_0000e001' ) ) );
		$this->assertSame( 'wee_pg_1', PostsGrid::page_param( array() ) );
		$this->assertSame( 'wee_pg_scriptabc', PostsGrid::page_param( array( 'id' => '"><script>abc' ) ) );
	}
}
