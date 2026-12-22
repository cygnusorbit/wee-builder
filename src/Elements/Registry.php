<?php
/**
 * Element registry: every node type the builder knows.
 *
 * Registry::instance() builds the shared registry on first use and fires
 * `wee_builder_register_elements` with it, so Core, the Pro add-on and third
 * parties add their elements in one place:
 *
 *     add_action( 'wee_builder_register_elements', function ( $registry ) {
 *         $registry->register( new My_Element() );
 *     } );
 *
 * or, simpler, with the public function (src/functions.php):
 *
 *     wee_builder_register_element( My_Element::class );
 *
 * Unknown types are dropped by Model\Tree, so only registered elements ever
 * reach storage or the page. Developer guide: docs/developer-api.md.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements;

defined( 'ABSPATH' ) || exit;

final class Registry {

	/**
	 * Shared instance.
	 */
	private static ?Registry $instance = null;

	/**
	 * Elements given to add() before the shared registry existed.
	 *
	 * @var Element[]
	 */
	private static array $pending = array();

	/**
	 * Elements by type, in registration order.
	 *
	 * @var array<string,Element>
	 */
	private array $elements = array();

	/**
	 * The shared registry; fires `wee_builder_register_elements` once.
	 */
	public static function instance(): Registry {
		if ( null === self::$instance ) {
			self::$instance = new self();

			/**
			 * Register builder elements.
			 *
			 * @param Registry $registry The element registry.
			 */
			do_action( 'wee_builder_register_elements', self::$instance );

			foreach ( self::$pending as $element ) {
				self::$instance->register( $element );
			}
		}

		return self::$instance;
	}

	/**
	 * Register an element in the shared registry: at once when it exists,
	 * otherwise when it is built (after the `wee_builder_register_elements`
	 * callbacks, so Core types win). Behind wee_builder_register_element().
	 *
	 * @return bool False when the type is malformed or already taken.
	 */
	public static function add( Element $element ): bool {
		if ( null !== self::$instance ) {
			return self::$instance->register( $element );
		}

		if ( 1 !== preg_match( '/\A[a-z][a-z0-9-]{0,39}\z/', $element->type() ) ) {
			return false;
		}

		foreach ( self::$pending as $queued ) {
			if ( $queued->type() === $element->type() ) {
				return false;
			}
		}

		self::$pending[] = $element;

		return true;
	}

	/**
	 * Forget the shared instance (tests).
	 */
	public static function reset( bool $pending = false ): void {
		self::$instance = null;

		if ( $pending ) {
			self::$pending = array();
		}
	}

	/**
	 * `wee_builder_register_elements` callback: the Core elements.
	 *
	 * @param mixed $registry Registry passed by the action.
	 */
	public static function register_core( mixed $registry ): void {
		if ( ! $registry instanceof self ) {
			return;
		}

		$registry->register( new Core\Container() );
		$registry->register( new Core\Column() );
		$registry->register( new Core\Heading() );
		$registry->register( new Core\Text() );
		$registry->register( new Core\Button() );
		$registry->register( new Core\Image() );
		$registry->register( new Core\Icon() );
		$registry->register( new Core\Spacer() );
		$registry->register( new Core\Divider() );
		// P4a.
		$registry->register( new Core\ImageBox() );
		$registry->register( new Core\IconBox() );
		$registry->register( new Core\Counter() );
		$registry->register( new Core\SocialIcons() );
		$registry->register( new Core\SiteLogo() );
		$registry->register( new Core\Search() );
		// P4b.
		$registry->register( new Core\Tabs() );
		$registry->register( new Core\Accordion() );
		$registry->register( new Core\NavMenu() );
		$registry->register( new Core\PostsGrid() );
		// Widgets pack (patch 068): a broken class is skipped, it never takes the site down.
		foreach ( array( 'Badge', 'ProgressBar', 'IconList', 'CodeBlock', 'Countdown', 'Testimonial', 'PricingPlan', 'PricingToggle', 'PricingTable', 'PricingList', 'DataTable', 'ShareButtons', 'BrowserFrame', 'Marquee', 'BeforeAfter', 'VideoEmbed', 'AnnouncementBar', 'Timeline', 'ScrollProgress', 'CustomCursor', 'ColorSchemeToggle', 'Alert', 'Audio', 'Dropcap', 'Person', 'Popover', 'SectionSeparator', 'TagCloud', 'TaglineBox', 'CounterCircle', 'Faq', 'FlipBox', 'Gallery', 'Modal', 'Carousel', 'Chart', 'UserLogin', 'OpenStreetMap', 'GoogleMap', 'Instagram', 'Portfolio', 'StripeButton', 'SectionRail', 'FloatingObjects', 'DownloadButton', 'MegaMenu', 'LanguageSwitcher', 'StickyBar', 'BackToTop', 'LinkList', 'NewsletterForm', 'RotatingText', 'ScrollDown', 'LogoCloud', 'Steps', 'Checklist', 'ContentBoxes' ) as $name ) { // + wee-patch-292, 294, 296, 297
			try {
				$class = __NAMESPACE__ . '\\Core\\' . $name;
				$registry->register( new $class() );
			} catch ( \Throwable $e ) {
				continue;
			}
		}
	}

	/**
	 * Add an element. A type is registered once; later duplicates and
	 * malformed type names are ignored.
	 *
	 * @return bool True when added.
	 */
	public function register( Element $element ): bool {
		$type = $element->type();

		if ( 1 !== preg_match( '/\A[a-z][a-z0-9-]{0,39}\z/', $type ) || isset( $this->elements[ $type ] ) ) {
			return false;
		}

		/**
		 * Whether an element type is available. Return false to leave it out.
		 *
		 * @param bool   $enabled True by default.
		 * @param string $type    Element type.
		 */
		if ( ! apply_filters( 'wee_builder_element_enabled', true, $type ) ) {
			return false;
		}

		$this->elements[ $type ] = $element;

		return true;
	}

	/**
	 * Element for a type, or null.
	 */
	public function get( string $type ): ?Element {
		return $this->elements[ $type ] ?? null;
	}

	/**
	 * Whether a type is registered.
	 */
	public function has( string $type ): bool {
		return isset( $this->elements[ $type ] );
	}

	/**
	 * All elements by type.
	 *
	 * @return array<string,Element>
	 */
	public function all(): array {
		return $this->elements;
	}

	/**
	 * Registered type names.
	 *
	 * @return string[]
	 */
	public function types(): array {
		return array_keys( $this->elements );
	}
}
