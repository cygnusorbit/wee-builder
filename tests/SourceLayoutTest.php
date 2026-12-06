<?php
/**
 * Guards the source layout against case-insensitive filesystem collisions.
 *
 * PHP classes live in src/Blocks (PSR-4: WeeBuilder\Blocks), JavaScript
 * elements in src/elements. A JS folder named src/blocks would be the same
 * directory as src/Blocks on macOS and Windows.
 *
 * @package WeeBuilder
 */

class SourceLayoutTest extends WP_UnitTestCase {

	/**
	 * Names in each directory under $dir that differ only by case.
	 *
	 * @param string $dir Directory to scan.
	 * @return string[] Collisions, as paths.
	 */
	private function collisions( string $dir ): array {
		$found = array();
		$names = array();

		foreach ( scandir( $dir ) as $entry ) {
			if ( '.' === $entry || '..' === $entry ) {
				continue;
			}

			$key = strtolower( $entry );

			if ( isset( $names[ $key ] ) ) {
				$found[] = $dir . '/' . $names[ $key ] . ' <-> ' . $entry;
			}

			$names[ $key ] = $entry;

			if ( is_dir( $dir . '/' . $entry ) ) {
				$found = array_merge( $found, $this->collisions( $dir . '/' . $entry ) );
			}
		}

		return $found;
	}

	public function test_no_directory_under_src_differs_only_by_case(): void {
		$this->assertSame( array(), $this->collisions( WEE_BUILDER_PATH . 'src' ) );
	}

	public function test_registry_reads_built_elements_not_blocks(): void {
		$source = (string) file_get_contents( WEE_BUILDER_PATH . 'src/Blocks/Registry.php' );

		$this->assertStringContainsString( "'build/elements/*/block.json'", $source );
		$this->assertStringNotContainsString( 'build/blocks', $source );
	}

	public function test_javascript_elements_do_not_live_in_src_blocks(): void {
		$this->assertDirectoryDoesNotExist( WEE_BUILDER_PATH . 'src/blocks/container' );
		$this->assertDirectoryDoesNotExist( WEE_BUILDER_PATH . 'src/Blocks/container' );
	}
}
