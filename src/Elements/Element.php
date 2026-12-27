<?php
/**
 * Base class for every Wee-Builder element (heading, button, container, ...).
 *
 * An element describes one node type of the document tree: its label, panel
 * schema, content defaults, which children it may hold, and how it renders.
 *
 * Contract for render(): return the element's own HTML with every dynamic
 * value escaped. Do NOT add the per-node class (`wee-n-<id>`), the CSS id,
 * the extra CSS classes or any hide logic: Render\Renderer adds those to the
 * first tag of the returned HTML. Return '' to render nothing.
 *
 * Third parties register their own subclasses on the
 * `wee_builder_register_elements` action (see Elements\Registry).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements;

use WeeBuilder\Support\SafeUrl;

defined( 'ABSPATH' ) || exit;

abstract class Element {

	/**
	 * Value of allowed_children() meaning "any registered type" (except types
	 * whose explicit_parent_only() is true).
	 */
	public const ANY = '*';

	/**
	 * Node type, e.g. `heading`. Lowercase letters, digits and dashes.
	 */
	abstract public function type(): string;

	/**
	 * Translated label for the element panel.
	 */
	abstract public function label(): string;

	/**
	 * Category: layout, basic, media, ...
	 */
	public function category(): string {
		return 'basic';
	}

	/**
	 * Key into the editor icon map (src/editor/icons/element-icons.js).
	 */
	public function icon(): string {
		return $this->type();
	}

	/**
	 * Content defaults, keyed like schema() fields. Defaults to each field's
	 * `default` value.
	 *
	 * @return array<string,mixed>
	 */
	public function defaults(): array {
		$out = array();

		foreach ( $this->schema() as $field ) {
			if ( isset( $field['key'] ) && array_key_exists( 'default', $field ) ) {
				$out[ $field['key'] ] = $field['default'];
			}
		}

		return $out;
	}

	/**
	 * Ordered panel fields: each `['key','label','type', ...]`.
	 * Types: text, textarea, richtext, select, toggle, number, url, image,
	 * icon, color, link, repeater. See Model\Sanitizer for each type's rules.
	 * A repeater field has `item_schema` (a list of fields of the other
	 * types), `min`, `max` (default 20) and `title_key` (the item field shown
	 * in the item header); its value is a list of item objects.
	 *
	 * @return array<int,array<string,mixed>>
	 */
	public function schema(): array {
		return array();
	}

	/**
	 * Types this element may hold: null = no children, array( self::ANY ) =
	 * any registered type (except explicit_parent_only() types), otherwise a
	 * list of types.
	 *
	 * @return string[]|null
	 */
	public function allowed_children(): ?array {
		return null;
	}

	/**
	 * True when this type may only sit where a parent lists it by name: a
	 * parent's Element::ANY does not include it (a column belongs in a
	 * container, never directly in another column or element).
	 */
	public function explicit_parent_only(): bool {
		return false;
	}

	/**
	 * Type that Model\Tree wraps children in when a child is not allowed here
	 * but is allowed inside that type (a container wraps stray elements in a
	 * column), or null for no wrapping (such children are dropped).
	 */
	public function child_wrapper(): ?string {
		return null;
	}

	/**
	 * Layout CSS for this node (for example a column's width), added by
	 * Render\Renderer BEFORE the node's own style CSS, so the user's style
	 * wins on equal properties. Must return CSS only for $selector.
	 *
	 * @param array<string,mixed>      $node     Normalized node.
	 * @param array<string,mixed>|null $parent   Normalized parent node, null at the root.
	 * @param string                   $selector The node's selector (`.wee-n-<id>`).
	 */
	public function layout_css( array $node, ?array $parent, string $selector ): string {
		return '';
	}

	/**
	 * Style groups the panel shows (spacing, typography, color, background,
	 * border, size, flex, align).
	 *
	 * @return string[]
	 */
	public function style_groups(): array {
		return array( 'spacing' );
	}

	/**
	 * Style derived from content (for example an icon's size), in the
	 * Compiler shape. The node's own style wins over it per property.
	 *
	 * @param array<string,mixed> $node Normalized node.
	 * @return array<string,array<string,mixed>>
	 */
	public function computed_style( array $node ): array {
		return array();
	}

	/**
	 * The element's HTML. Must escape everything.
	 *
	 * @param array<string,mixed> $node          Normalized node.
	 * @param string              $children_html Rendered children (already safe).
	 */
	abstract public function render( array $node, string $children_html ): string;

	/**
	 * Editor canvas text shown when render() returns '' (for example a menu
	 * element without a menu, or a posts grid that finds no posts), so the
	 * node stays visible and selectable. Plain text, escaped by the
	 * Renderer. Never used on the front end. Defaults to the label.
	 *
	 * @param array<string,mixed> $node Normalized node.
	 */
	public function placeholder( array $node ): string {
		return $this->label();
	}

	/**
	 * Panel schema after the `wee_builder_element_schema` filter. Use this,
	 * not schema(), wherever the schema is consumed (Model\Sanitizer, the
	 * editor config): it is how site code adjusts any element's fields.
	 *
	 * @return array<int,array<string,mixed>>
	 */
	final public function field_schema(): array {
		/**
		 * Filter an element's panel schema (ordered list of fields).
		 *
		 * @param array<int,array<string,mixed>> $schema  Fields.
		 * @param string                         $type    Element type.
		 * @param Element                        $element The element.
		 */
		$schema = apply_filters( 'wee_builder_element_schema', $this->schema(), $this->type(), $this );

		return is_array( $schema ) ? array_values( array_filter( $schema, 'is_array' ) ) : $this->schema();
	}

	/**
	 * Content defaults after the `wee_builder_element_defaults` filter:
	 * defaults(), plus the default of any field a schema filter added.
	 *
	 * @return array<string,mixed>
	 */
	final public function content_defaults(): array {
		$defaults = $this->defaults();

		foreach ( $this->field_schema() as $field ) {
			if ( isset( $field['key'] ) && is_string( $field['key'] ) && array_key_exists( 'default', $field ) && ! array_key_exists( $field['key'], $defaults ) ) {
				$defaults[ $field['key'] ] = $field['default'];
			}
		}

		/**
		 * Filter an element's content defaults (new nodes and missing keys).
		 *
		 * @param array<string,mixed> $defaults Defaults keyed by field key.
		 * @param string              $type     Element type.
		 * @param Element             $element  The element.
		 */
		$filtered = apply_filters( 'wee_builder_element_defaults', $defaults, $this->type(), $this );

		return is_array( $filtered ) ? $filtered : $defaults;
	}

	/**
	 * Front-end script handles this element needs when it is on the page
	 * (registered by WeeBuilder\Assets). Frontend enqueues them only for
	 * documents that render this element.
	 *
	 * @return string[]
	 */
	public function scripts(): array {
		return array();
	}

	/**
	 * Content value for $key, falling back to the default.
	 *
	 * @param array<string,mixed> $node Node.
	 * @param string              $key  Content key.
	 * @return mixed
	 */
	protected function content( array $node, string $key ): mixed {
		$content = isset( $node['content'] ) && is_array( $node['content'] ) ? $node['content'] : array();

		if ( array_key_exists( $key, $content ) ) {
			return $content[ $key ];
		}

		$defaults = $this->content_defaults();

		return $defaults[ $key ] ?? null;
	}

	/**
	 * Content value as a string ('' for anything else).
	 *
	 * @param array<string,mixed> $node Node.
	 * @param string              $key  Content key.
	 */
	protected function string( array $node, string $key ): string {
		$value = $this->content( $node, $key );

		return is_string( $value ) ? $value : '';
	}

	/**
	 * Attributes for an <a> (wee-patch-149) from a link field ({url,target,rel}); '' when empty.
	 */
	protected function link_attrs( mixed $value ): string {
		if ( ! is_array( $value ) || ! isset( $value['url'] ) || ! is_string( $value['url'] ) ) {
			return '';
		}

		$url = SafeUrl::clean( $value['url'] );

		if ( '' === $url ) {
			return '';
		}

		$out = ' href="' . esc_url( $url ) . '"';

		if ( isset( $value['target'] ) && '_blank' === $value['target'] ) {
			$out .= ' target="_blank" rel="noopener noreferrer"';
		}

		return $out;
	}

	/** wee-patch-1380: field keys shown on the Style tab instead of General. */
	public function look_fields(): array {
		return array();
	}

	/**
	 * wee-patch-1464: add help lines and shorter choice labels, then order into panel groups.
	 */
	protected static function panel_apply( array $fields, array $groups, array $help, array $choices ): array {
		foreach ( $fields as $i => $field ) {
			$key = $field['key'];
			if ( isset( $help[ $key ] ) ) {
				$fields[ $i ]['help'] = $help[ $key ];
			}
			if ( isset( $choices[ $key ], $field['options'] ) ) {
				$fields[ $i ]['options'] = array_replace( $field['options'], $choices[ $key ] );
			}
		}

		return self::panel_layout( $fields, $groups );
	}

	/**
	 * wee-patch-1443: order a schema into panel groups. $groups is group title => array( key => array( cols, label or '' ) ).
	 * Fields not listed keep their place after the grouped ones.
	 */
	protected static function panel_layout( array $fields, array $groups ): array {
		$by  = array_column( $fields, null, 'key' );
		$out = array();

		foreach ( $groups as $group => $keys ) {
			foreach ( $keys as $key => $spec ) {
				if ( ! isset( $by[ $key ] ) ) {
					continue;
				}
				$field          = $by[ $key ];
				$field['group'] = $group;
				if ( $spec[0] > 1 ) {
					$field['cols'] = $spec[0];
				}
				if ( '' !== $spec[1] ) {
					$field['label'] = $spec[1];
				}
				$out[] = $field;
				unset( $by[ $key ] );
			}
		}

		return array_merge( $out, array_values( $by ) );
	}
}
