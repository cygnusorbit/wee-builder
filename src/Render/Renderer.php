<?php
/**
 * Renderer: turns a normalized document tree into HTML and per-node CSS.
 *
 * For each node it asks the element for its HTML (children first), then adds
 * to the FIRST tag of that HTML: the class `wee-n-<id>` (always), the node's
 * sanitized extra classes, and its CSS id when the tag has no id yet. If the
 * element's HTML does not start with a tag, it is wrapped in a `<div>` that
 * carries them. Elements that return '' render nothing (and get no CSS).
 *
 * CSS per node, in this order: the element's layout_css() (container gaps,
 * column widths from Style\ColumnCss; it gets the parent node so a column
 * knows its container's gap), then Style\Compiler::compile( '.wee-n-<id>',
 * computed + style ), then Style\Compiler::hide( '.wee-n-<id>', hideOn ).
 * The node's own style comes after its layout CSS, so it wins. The CSS never contains
 * `<` (asserted), so it is safe inside a `<style>` element.
 *
 * The tree is normalized again on entry (cheap, and it means a raw or stale
 * tree can never reach the page unvalidated).
 *
 * Editor mode (constructor flag, used ONLY by POST /render for the editor
 * canvas, never on the front end): the first tag of every node also gets
 * `data-wee-id` and `data-wee-type`; containers and columns without children
 * get the class `wee-is-empty`; an element that renders nothing shows a
 * `wee-placeholder` box with Element::placeholder() (its label unless the
 * element explains why it is empty), so it can still be selected; and
 * hideOn adds `wee-hidden-<device>` classes (the canvas CSS dims them)
 * instead of the display:none rules.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Render;

use WeeBuilder\Elements\Registry;
use WeeBuilder\Model\Interactions;
use WeeBuilder\Model\NodeFeatures;
use WeeBuilder\Model\Sanitizer;
use WeeBuilder\Model\Tree;
use WeeBuilder\Style\Compiler;

defined( 'ABSPATH' ) || exit;

final class Renderer {

	/**
	 * Per-node class prefix.
	 */
	public const NODE_CLASS_PREFIX = 'wee-n-';

	/**
	 * First tag of an HTML string, quote-aware.
	 */
	private const FIRST_TAG = '/\A<([A-Za-z][A-Za-z0-9-]*)((?:\s+[^\s"\'>\/=]+(?:\s*=\s*(?:"[^"]*"|\'[^\']*\'|[^\s"\'=<>`]+))?)*)\s*(\/?)>/';

	/**
	 * One attribute inside a tag (leading whitespace included).
	 */
	private const ATTRIBUTE = '/\s+([^\s"\'>\/=]+)(?:\s*=\s*("[^"]*"|\'[^\']*\'|[^\s"\'=<>`]+))?/';

	private Registry $registry;

	private Tree $tree;

	/**
	 * Editor (canvas) markup instead of front-end markup.
	 */
	private bool $editor_mode;

	/**
	 * CSS collected during the current render.
	 */
	private string $css = '';

	/**
	 * Front-end script handles (Element::scripts()) of the last render.
	 *
	 * @var array<string,true>
	 */
	private array $scripts = array();

	/**
	 * @param Registry|null $registry    Element registry (default: shared one).
	 * @param bool          $editor_mode Editor canvas markup (see the class comment).
	 */
	public function __construct( ?Registry $registry = null, bool $editor_mode = false ) {
		$this->registry    = $registry ?? Registry::instance();
		$this->tree        = new Tree( $this->registry );
		$this->editor_mode = $editor_mode;
	}

	/**
	 * HTML for a tree.
	 *
	 * @param mixed $tree Document tree.
	 */
	public function render( mixed $tree ): string {
		return $this->render_with_css( $tree )['html'];
	}

	/**
	 * HTML and CSS for a tree.
	 *
	 * @param mixed $tree Document tree.
	 * @return array{html:string,css:string}
	 */
	public function render_with_css( mixed $tree ): array {
		$normalized = $this->tree->normalize( $tree );
		$this->css     = '';
		$this->scripts = array();
		$html          = $this->nodes( $normalized['root'], null );
		$css        = str_contains( $this->css, '<' ) ? '' : $this->css;

		return array(
			'html' => $html,
			'css'  => $css,
		);
	}

	/**
	 * Script handles the elements of the last render need (each once, in
	 * first-use order). Elements that rendered nothing add none.
	 *
	 * @return string[]
	 */
	public function scripts(): array {
		return array_keys( $this->scripts );
	}

	/**
	 * Selector for a node id.
	 */
	public static function selector( string $id ): string {
		return '.' . self::NODE_CLASS_PREFIX . $id;
	}

	/**
	 * Render a list of nodes.
	 *
	 * @param array<int,array<string,mixed>> $nodes  Nodes.
	 * @param array<string,mixed>|null       $parent Parent node (null at the root).
	 */
	private function nodes( array $nodes, ?array $parent ): string {
		$html = '';

		foreach ( $nodes as $node ) {
			$html .= $this->node( $node, $parent );
		}

		return $html;
	}

	/**
	 * Render one node.
	 *
	 * @param array<string,mixed>      $node   Normalized node.
	 * @param array<string,mixed>|null $parent Parent node (null at the root).
	 */
	private function node( array $node, ?array $parent ): string {
		$element = $this->registry->get( $node['type'] );

		if ( null === $element ) {
			return '';
		}

		$kids = isset( $node['children'] ) && is_array( $node['children'] ) ? $node['children'] : null;

		if ( null !== $kids && array() !== $kids ) {
			/**
			 * Filters a node's children before they render (their order, or
			 * which of them render). The stored document is never changed.
			 *
			 * @param array<int,array<string,mixed>> $kids        Child nodes.
			 * @param array<string,mixed>            $node        The parent node.
			 * @param bool                           $editor_mode True in the editor canvas.
			 */
			$filtered = apply_filters( 'wee_builder_render_children', $kids, $node, $this->editor_mode );
			$kids     = is_array( $filtered ) ? array_values( $filtered ) : $kids;
		}

		$children = null !== $kids ? $this->nodes( $kids, $node ) : '';
		$render   = $node;

		if ( ! empty( $node['advanced']['dynamic'] ) ) {
			/**
			 * Filters the node an element renders, when it has dynamic
			 * bindings (`advanced.dynamic`). The Pro add-on swaps bound
			 * content values for the current post, user or site data. Only
			 * the HTML is affected; the stored document is never changed.
			 *
			 * @param array<string,mixed> $render      Normalized node.
			 * @param bool                $editor_mode True in the editor canvas.
			 * @param Element             $element     The element.
			 */
			$filtered = apply_filters( 'wee_builder_render_node', $node, $this->editor_mode, $element );
			$render   = is_array( $filtered ) ? $filtered : $node;
		}

		$html = $element->render( $render, $children );

		if ( '' === $html ) {
			if ( ! $this->editor_mode ) {
				return '';
			}
			$html = '<div class="wee-placeholder">' . esc_html( $element->placeholder( $node ) ) . '</div>';
		}

		foreach ( $element->scripts() as $handle ) {
			if ( is_string( $handle ) && '' !== $handle ) {
				$this->scripts[ $handle ] = true;
			}
		}

		$advanced = $node['advanced'];
		$hide_on  = is_array( $advanced['hideOn'] ?? null ) ? $advanced['hideOn'] : array();
		$classes  = array_merge( array( self::NODE_CLASS_PREFIX . $node['id'] ), Sanitizer::css_classes( $advanced['cssClass'] ?? '' ) );
		$css_id   = Sanitizer::css_id( $advanced['cssId'] ?? '' );
		if ( in_array( 'wee-slider', $classes, true ) || ( 'container' === $node['type'] && ! empty( $node['content']['slider'] ) ) ) { // wee-patch-814, 920.
			$this->scripts[ \WeeBuilder\Assets::CAROUSEL ] = true;
		}
		if ( in_array( 'wee-toc', $classes, true ) ) { // wee-patch-860.
			$this->scripts[ \WeeBuilder\Assets::TOC ] = true;
		}
		$selector = self::selector( $node['id'] );
		$style    = $this->merge_style( $element->computed_style( $node ), $node['style'] );

		/**
		 * Default style for an element type, in the Compiler shape
		 * (`array( 'desktop' => array( 'color' => '#111' ) )`). A style set on
		 * the node itself, or computed from its content, wins over it.
		 *
		 * @param array<string,array<string,mixed>> $defaults Empty by default.
		 * @param string                            $type     Element type.
		 */
		$defaults = apply_filters( 'wee_builder_default_style', array(), $node['type'] );
		$style    = is_array( $defaults ) && array() !== $defaults ? $this->merge_style( $defaults, $style ) : $style;
		$data     = array();

		$fx     = isset( $advanced['fx'] ) && is_array( $advanced['fx'] ) ? $advanced['fx'] : array();
		$fx     = Interactions::fx_without( $fx, Interactions::sanitize_fx_off( $advanced['fxOff'] ?? array() ) ); // wee-patch-314.
		$layout = null !== $element->allowed_children();

		foreach ( NodeFeatures::scripts( $fx ) as $handle ) {
			$this->scripts[ $handle ] = true;
		}

		$this->css .= $element->layout_css( $node, $parent, $selector ) . Compiler::compile( $selector, $style ) . NodeFeatures::css( $selector, $fx, $layout );
		// wee-patch-290: an own background colour (no own image) hides a site-wide gradient.
		foreach ( array( 'desktop' => '', 'hover' => ':hover' ) as $part => $pseudo ) {
			if ( isset( $style[ $part ] ) && is_array( $style[ $part ] ) && isset( $style[ $part ]['backgroundColor'] ) && '' !== $style[ $part ]['backgroundColor'] && empty( $style[ $part ]['backgroundImage'] ) ) {
				$this->css .= $selector . $pseudo . '{background-image:none}';
			}
		}

		if ( $this->editor_mode ) {
			$data = array(
				'data-wee-id'   => $node['id'],
				'data-wee-type' => $node['type'],
			);
			// wee-patch-1350: the canvas does not allow typing on a field that dynamic content fills.
			if ( ! empty( $advanced['dynamic'] ) && is_array( $advanced['dynamic'] ) ) {
				$data['data-wee-dynamic'] = implode( ' ', array_keys( $advanced['dynamic'] ) );
			}
			if ( null !== $element->allowed_children() && empty( $node['children'] ) ) {
				$classes[] = 'wee-is-empty';
			}
			foreach ( array( 'desktop', 'tablet', 'mobile' ) as $device ) {
				if ( in_array( $device, $hide_on, true ) ) {
					$classes[] = 'wee-hidden-' . $device;
				}
			}
		} else {
			$this->css .= Compiler::hide( $selector, $hide_on );
		}

		$interactions = Interactions::active( Interactions::sanitize( $advanced['interactions'] ?? array() ) );

		if ( array() !== $interactions ) {
			$this->scripts[ \WeeBuilder\Assets::INTERACTIONS ] = true;
			$data['data-wee-ix']                               = (string) wp_json_encode( $interactions );
		}

		if ( ! empty( $advanced['railShow'] ) ) { // wee-patch-1361.
			$this->scripts[ \WeeBuilder\Assets::MOTION ] = true;
			$data['data-wee-rail-label']                  = (string) ( $advanced['railLabel'] ?? '' );
		}

		return NodeFeatures::inject( $this->augment( $html, $classes, $css_id, $data ), $fx, $layout );
	}

	/**
	 * Computed style overridden by the node's own style, per device and property.
	 *
	 * @param array<string,mixed> $computed Element computed style.
	 * @param array<string,mixed> $style    Node style.
	 * @return array<string,mixed>
	 */
	private function merge_style( array $computed, array $style ): array {
		foreach ( $computed as $device => $props ) {
			if ( ! is_array( $props ) ) {
				continue;
			}
			$own               = isset( $style[ $device ] ) && is_array( $style[ $device ] ) ? $style[ $device ] : array();
			$style[ $device ] = $own + $props;
		}

		return $style;
	}

	/**
	 * Add classes (and an id when missing) to the first tag of $html.
	 *
	 * @param string   $html    Element HTML.
	 * @param string[]              $classes Sanitized classes.
	 * @param string                $css_id  Sanitized id or ''.
	 * @param array<string,string>  $data    Editor data attributes (name => value); they replace same-named ones.
	 */
	private function augment( string $html, array $classes, string $css_id, array $data = array() ): string {
		// wee-patch-864: keep one-time leading <style> blocks out of the "first tag" search.
		$lead = '';
		while ( 1 === preg_match( '/^\s*<style\b[^>]*>.*?<\/style>/is', $html, $style_match ) ) {
			$lead .= $style_match[0];
			$html  = substr( $html, strlen( $style_match[0] ) );
		}

		if ( '' !== $lead ) {
			return $lead . $this->augment( $html, $classes, $css_id, $data );
		}

		$class_list = implode( ' ', $classes );
		$data_attrs = '';

		foreach ( $data as $data_name => $data_value ) {
			$data_attrs .= ' ' . $data_name . '="' . esc_attr( $data_value ) . '"';
		}

		if ( 1 !== preg_match( self::FIRST_TAG, $html, $m ) ) {
			$id_attr = '' !== $css_id ? ' id="' . esc_attr( $css_id ) . '"' : '';
			return '<div class="' . esc_attr( $class_list ) . '"' . $id_attr . $data_attrs . '>' . $html . '</div>';
		}

		$attrs     = '';
		$has_class = false;
		$has_id    = false;

		preg_match_all( self::ATTRIBUTE, $m[2], $found, PREG_SET_ORDER );

		foreach ( $found as $attribute ) {
			$name = strtolower( $attribute[1] );

			if ( 'class' === $name && ! $has_class ) {
				$has_class = true;
				$current   = $attribute[2] ?? '';
				if ( '' !== $current && ( '"' === $current[0] || "'" === $current[0] ) ) {
					$current = substr( $current, 1, -1 );
				}
				$attrs    .= ' class="' . esc_attr( trim( $current . ' ' . $class_list ) ) . '"';
				continue;
			}

			if ( isset( $data[ $name ] ) ) {
				continue;
			}

			if ( 'id' === $name ) {
				$has_id = true;
			}

			$attrs .= $attribute[0];
		}

		if ( ! $has_class ) {
			$attrs .= ' class="' . esc_attr( $class_list ) . '"';
		}

		if ( '' !== $css_id && ! $has_id ) {
			$attrs .= ' id="' . esc_attr( $css_id ) . '"';
		}

		$attrs .= $data_attrs;

		return '<' . $m[1] . $attrs . ( '' !== $m[3] ? ' /' : '' ) . '>' . substr( $html, strlen( $m[0] ) );
	}
}
