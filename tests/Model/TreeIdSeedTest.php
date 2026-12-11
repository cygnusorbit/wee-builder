<?php
/**
 * Generated node ids are seeded per document, so a page and a template with
 * id-less nodes never share ids (and therefore CSS classes).
 *
 * @package WeeBuilder
 */

use WeeBuilder\Document;
use WeeBuilder\Model\Tree;

class TreeIdSeedTest extends WP_UnitTestCase {

	private const RAW = array(
		'version' => 1,
		'root'    => array( array( 'type' => 'container' ) ),
	);

	private static function first_id( array $doc ): string {
		return $doc['root'][0]['id'];
	}

	public function test_same_position_gets_the_same_id_without_a_seed(): void {
		$this->assertSame( self::first_id( ( new Tree() )->normalize( self::RAW ) ), self::first_id( ( new Tree() )->normalize( self::RAW ) ) );
	}

	public function test_different_seeds_give_different_ids(): void {
		$a = self::first_id( ( new Tree() )->seed( 'p1' )->normalize( self::RAW ) );
		$b = self::first_id( ( new Tree() )->seed( 'p2' )->normalize( self::RAW ) );

		$this->assertNotSame( $a, $b );
		$this->assertMatchesRegularExpression( Tree::ID_PATTERN, $a );
		$this->assertSame( $a, self::first_id( ( new Tree() )->seed( 'p1' )->normalize( self::RAW ) ), 'stable per seed' );
	}

	public function test_explicit_ids_are_kept_whatever_the_seed(): void {
		$raw                     = self::RAW;
		$raw['root'][0]['id']    = 'n_0000beef';

		$this->assertSame( 'n_0000beef', self::first_id( ( new Tree() )->seed( 'p9' )->normalize( $raw ) ) );
	}

	public function test_two_saved_posts_do_not_share_ids(): void {
		$one = self::factory()->post->create();
		$two = self::factory()->post->create();

		Document::save( $one, self::RAW );
		Document::save( $two, self::RAW );

		$this->assertNotSame( self::first_id( Document::load( $one ) ), self::first_id( Document::load( $two ) ) );
	}
}
