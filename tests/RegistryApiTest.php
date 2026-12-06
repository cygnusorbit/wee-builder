<?php
/**
 * Public registry API (docs/developer-api.md): wee_builder_register_element(),
 * the wee_builder_register_elements action and the
 * wee_builder_element_schema / wee_builder_element_defaults filters, with a
 * third-party element loaded from tests/fixtures/third-party/acme-badge.php
 * and rendered through Model\Tree, Model\Sanitizer and Render\Renderer.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Admin\EditorConfig;
use WeeBuilder\Elements\Registry;
use WeeBuilder\Model\Sanitizer;
use WeeBuilder\Model\Tree;
use WeeBuilder\Render\Renderer;

class RegistryApiTest extends WP_UnitTestCase {

	public function set_up(): void {
		parent::set_up();
		Registry::reset( true );
	}

	public function tear_down(): void {
		remove_all_filters( 'wee_builder_element_schema' );
		remove_all_filters( 'wee_builder_element_defaults' );
		Registry::reset( true );
		parent::tear_down();
	}

	private static function doc( array $content ): array {
		return array(
			'root' => array(
				array(
					'id'       => 'n_0000a001',
					'type'     => 'container',
					'children' => array(
						array(
							'id'       => 'n_0000a002',
							'type'     => 'column',
							'children' => array(
								array(
									'id'      => 'n_0000a003',
									'type'    => 'acme-badge',
									'content' => $content,
								),
							),
						),
					),
				),
			),
		);
	}

	public function test_function_exists(): void {
		$this->assertTrue( function_exists( 'wee_builder_register_element' ) );
	}

	public function test_third_party_element_from_a_file(): void {
		require_once __DIR__ . '/fixtures/third-party/acme-badge.php';
		if ( ! Registry::instance()->has( 'acme-badge' ) ) {
			// The file was already loaded by an earlier test run in this process.
			wee_builder_register_element( Acme_Badge_Element::class );
		}

		$registry = Registry::instance();
		$this->assertInstanceOf( Acme_Badge_Element::class, $registry->get( 'acme-badge' ) );
		$this->assertTrue( $registry->has( 'heading' ), 'core elements are still there' );

		$tree = ( new Tree() )->normalize(
			self::doc(
				array(
					'label' => '<em>Hot</em> deal',
					'tone'  => 'success',
					'color' => 'red;}',
					'link'  => array( 'url' => 'javascript:alert(1)', 'target' => '_blank' ),
					'extra' => 'dropped',
				)
			)
		);
		$node = $tree['root'][0]['children'][0]['children'][0];

		$this->assertSame( 'acme-badge', $node['type'] );
		$this->assertSame(
			array(
				'label' => 'Hot deal',
				'tone'  => 'success',
				'color' => 'var(--wee-color-primary)',
				'link'  => array( 'url' => '', 'target' => '_blank', 'rel' => '' ),
			),
			$node['content']
		);

		$out = ( new Renderer() )->render_with_css( $tree );
		$this->assertStringContainsString( '<span class="acme-badge acme-badge--success wee-n-n_0000a003">Hot deal</span>', $out['html'] );
		$this->assertStringContainsString( '.wee-n-n_0000a003{background-color:var(--wee-color-primary)}', $out['css'] );

		$linked = ( new Renderer() )->render( self::doc( array( 'link' => array( 'url' => 'https://example.com/' ) ) ) );
		$this->assertStringContainsString( '<a href="https://example.com/">New</a>', $linked );

		$config = array_column( json_decode( (string) wp_json_encode( EditorConfig::elements( $registry ) ), true ), null, 'type' );
		$this->assertSame( 'Badge', $config['acme-badge']['label'] );
		$this->assertSame( array( 'info', 'success' ), array_column( $config['acme-badge']['schema'][1]['options'], 'value' ) );
	}

	public function test_class_strings_instances_and_bad_arguments(): void {
		$element = new class() extends WeeBuilder\Elements\Element {
			public function type(): string {
				return 'acme-late';
			}
			public function label(): string {
				return 'Late';
			}
			public function render( array $node, string $children_html ): string {
				return '<div></div>';
			}
		};

		$registry = Registry::instance();
		$this->assertTrue( wee_builder_register_element( $element ), 'added at once to a built registry' );
		$this->assertSame( $element, $registry->get( 'acme-late' ) );

		$this->setExpectedIncorrectUsage( 'wee_builder_register_element' );
		$this->assertFalse( wee_builder_register_element( 'No_Such_Class' ) );
		$this->assertFalse( wee_builder_register_element( stdClass::class ) );
		$this->assertFalse( wee_builder_register_element( WeeBuilder\Elements\Element::class ), 'abstract' );
		$this->assertFalse( wee_builder_register_element( new WeeBuilder\Elements\Core\Heading() ), 'core types cannot be replaced' );
	}

	public function test_queued_before_the_registry_exists_and_core_wins(): void {
		$heading = new class() extends WeeBuilder\Elements\Element {
			public function type(): string {
				return 'heading';
			}
			public function label(): string {
				return 'Impostor';
			}
			public function render( array $node, string $children_html ): string {
				return '';
			}
		};

		Registry::reset( true );
		$this->assertTrue( wee_builder_register_element( $heading ), 'queued (the registry is not built yet)' );
		$this->assertInstanceOf( WeeBuilder\Elements\Core\Heading::class, Registry::instance()->get( 'heading' ) );
	}

	public function test_schema_and_defaults_filters(): void {
		add_filter(
			'wee_builder_element_schema',
			static function ( array $schema, string $type ): array {
				if ( 'heading' === $type ) {
					$schema[] = array( 'key' => 'kicker', 'label' => 'Kicker', 'type' => 'text', 'default' => 'Hi' );
				}
				return $schema;
			},
			10,
			2
		);
		add_filter(
			'wee_builder_element_defaults',
			static function ( array $defaults, string $type ): array {
				if ( 'heading' === $type ) {
					$defaults['text'] = 'Filtered default';
				}
				return $defaults;
			},
			10,
			2
		);

		$heading = Registry::instance()->get( 'heading' );
		$content = ( new Sanitizer() )->content( $heading, array( 'kicker' => '<b>K</b>' ) );

		$this->assertSame( 'K', $content['kicker'] );
		$this->assertSame( 'Filtered default', $content['text'] );
		$this->assertSame( 'Hi', $heading->content_defaults()['kicker'] );

		$entry = json_decode( (string) wp_json_encode( EditorConfig::element( $heading ) ), true );
		$this->assertSame( 'kicker', end( $entry['schema'] )['key'] );
		$this->assertSame( 'Filtered default', $entry['defaults']['text'] );
	}

	public function test_developer_docs_exist(): void {
		$doc = (string) file_get_contents( dirname( __DIR__ ) . '/docs/developer-api.md' );

		foreach ( array( 'wee_builder_register_element', 'wee_builder_register_elements', 'wee_builder_element_defaults', 'wee_builder_element_schema', 'class Acme_Badge_Element' ) as $needle ) {
			$this->assertStringContainsString( $needle, $doc );
		}
	}
}
