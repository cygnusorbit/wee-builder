<?php
/**
 * @package WeeBuilder
 */

use WeeBuilder\Abilities\WriteAbilities;

final class AbilitiesWriteAbilitiesTest extends WP_UnitTestCase {

	private function tree(): array {
		return array(
			'root' => array(
				array(
					'type'     => 'container',
					'children' => array( array( 'type' => 'heading', 'content' => array( 'text' => 'Hi' ) ) ),
				),
			),
		);
	}

	public function set_up(): void {
		parent::set_up();
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'administrator' ) ) );
	}

	public function test_create_page_is_always_a_draft(): void {
		$out = WriteAbilities::create_page( array( 'title' => 'T', 'tree' => $this->tree() ) );
		$this->assertSame( 'draft', $out['status'] );
	}

	public function test_dry_run_stores_nothing(): void {
		$before = wp_count_posts( 'page' )->draft;
		$out    = WriteAbilities::create_page( array( 'title' => 'T', 'tree' => $this->tree(), 'dry_run' => true ) );
		$this->assertTrue( $out['dry_run'] );
		$this->assertSame( $before, wp_count_posts( 'page' )->draft );
	}

	public function test_live_page_needs_confirmation(): void {
		$id = self::factory()->post->create( array( 'post_type' => 'page', 'post_status' => 'publish' ) );
		$this->assertWPError( WriteAbilities::save_page( array( 'id' => $id, 'tree' => $this->tree() ) ) );
		$ok = WriteAbilities::save_page( array( 'id' => $id, 'tree' => $this->tree(), 'confirm_live' => true ) );
		$this->assertSame( 'publish', $ok['status'] );
	}

	public function test_restore_undoes_last_save(): void {
		$id = self::factory()->post->create( array( 'post_type' => 'page', 'post_status' => 'draft' ) );
		WriteAbilities::save_page( array( 'id' => $id, 'tree' => $this->tree() ) );
		$second = $this->tree();
		$second['root'][0]['children'][0]['content']['text'] = 'Changed';
		WriteAbilities::save_page( array( 'id' => $id, 'tree' => $second ) );
		WriteAbilities::restore_page( array( 'id' => $id ) );
		$this->assertStringContainsString( 'Hi', (string) get_post_meta( $id, '_wee_data', true ) );
	}

	public function test_unknown_types_warn_and_empty_trees_fail(): void {
		$bad = array( 'root' => array( array( 'type' => 'nope' ) ) );
		$this->assertWPError( WriteAbilities::check_tree( $bad, 'x' ) );
		$mixed = $this->tree();
		$mixed['root'][] = array( 'type' => 'nope' );
		$out = WriteAbilities::check_tree( $mixed, 'x' );
		$this->assertNotEmpty( $out['warnings'] );
	}

	public function test_subscriber_cannot_create(): void {
		wp_set_current_user( self::factory()->user->create( array( 'role' => 'subscriber' ) ) );
		$this->assertWPError( WriteAbilities::create_page( array( 'title' => 'T', 'tree' => $this->tree() ) ) );
	}
}
