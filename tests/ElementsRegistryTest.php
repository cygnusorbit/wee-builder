<?php
/**
 * Elements\Registry and the core elements.
 *
 * @package WeeBuilder
 */

use WeeBuilder\Elements\Element;
use WeeBuilder\Elements\Registry;

class ElementsRegistryTest extends WP_UnitTestCase {

	public function tear_down(): void {
		Registry::reset();
		parent::tear_down();
	}

	public function test_core_elements_are_registered_on_the_action(): void {
		Registry::reset();

		$this->assertSame(
			array( 'container', 'column', 'heading', 'text', 'button', 'image', 'icon', 'spacer', 'divider', 'image-box', 'icon-box', 'counter', 'social-icons', 'site-logo', 'search', 'tabs', 'accordion', 'nav-menu', 'posts-grid', 'badge', 'progress-bar', 'icon-list', 'code-block', 'countdown', 'testimonial', 'pricing-plan', 'pricing-toggle', 'pricing-table', 'pricing-list', 'data-table', 'share-buttons', 'browser-frame', 'marquee', 'before-after', 'video', 'announcement-bar', 'timeline', 'scroll-progress', 'custom-cursor', 'color-scheme-toggle', 'alert', 'audio', 'dropcap', 'person', 'popover', 'section-separator', 'tag-cloud', 'tagline-box', 'counter-circle', 'faq', 'flip-box', 'gallery', 'modal', 'carousel', 'chart', 'user-login', 'openstreetmap', 'google-map', 'instagram', 'portfolio', 'stripe-button', 'section-rail', 'floating-objects', 'download-button', 'mega-menu', 'language-switcher', 'sticky-bar', 'back-to-top', 'link-list', 'newsletter-form', 'rotating-text', 'scroll-down', 'logo-cloud', 'steps', 'checklist', 'content-boxes' ),
			Registry::instance()->types()
		);
		$this->assertSame( Registry::instance(), Registry::instance() );
	}

	public function test_third_party_elements_register_through_the_action(): void {
		$element = new class() extends Element {
			public function type(): string {
				return 'acme-box';
			}
			public function label(): string {
				return 'Acme';
			}
			public function render( array $node, string $children_html ): string {
				return '<div class="acme"></div>';
			}
		};

		$callback = static function ( Registry $registry ) use ( $element ): void {
			$registry->register( $element );
		};

		Registry::reset();
		add_action( 'wee_builder_register_elements', $callback );
		$registry = Registry::instance();
		remove_action( 'wee_builder_register_elements', $callback );

		$this->assertSame( $element, $registry->get( 'acme-box' ) );
		$this->assertTrue( $registry->has( 'heading' ) );
		$this->assertFalse( $registry->register( new WeeBuilder\Elements\Core\Heading() ) );
	}

	public function test_core_elements_describe_themselves(): void {
		foreach ( Registry::instance()->all() as $type => $element ) {
			$this->assertSame( $type, $element->type() );
			$this->assertNotSame( '', $element->label() );
			$this->assertContains( $element->category(), array( 'layout', 'basic', 'media', 'site', 'widgets' ) );
			$this->assertIsArray( $element->style_groups() );

			foreach ( $element->schema() as $field ) {
				$this->assertArrayHasKey( 'key', $field );
				$this->assertArrayHasKey( 'label', $field );
				$this->assertContains( $field['type'], array( 'text', 'textarea', 'richtext', 'select', 'toggle', 'number', 'url', 'image', 'icon', 'color', 'link', 'repeater', 'dimension', 'sides', 'font' ) );
			}
		}

		$this->assertSame( array( 'column' ), Registry::instance()->get( 'container' )->allowed_children() );
		$this->assertSame( array( Element::ANY ), Registry::instance()->get( 'column' )->allowed_children() );
		$this->assertNull( Registry::instance()->get( 'heading' )->allowed_children() );
	}

	public function test_icon_map_matches_the_editor_copy(): void {
		$js = (string) file_get_contents( dirname( __DIR__ ) . '/src/editor/icons/lucide.js' );

		preg_match_all( "/^\t'([a-z0-9-]+)': '([^']*)',$/m", $js, $m );

		$this->assertSame( array_combine( $m[1], $m[2] ), WeeBuilder\Elements\Core\Icon::ICONS );
	}
}
