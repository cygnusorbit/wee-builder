<?php
/**
 * Document tree: structure rules for the builder's JSON document.
 *
 *     { "version": 1, "root": [ Node, ... ] }
 *     Node = { id, type, content, style, advanced, children }
 *
 * normalize() always returns a clean `['version' => 1, 'root' => [...]]`:
 * - accepts an array or a JSON string; anything else is an empty document;
 * - drops nodes whose type is not registered (with their subtree);
 * - enforces the hierarchy: the root holds only ROOT_TYPES; a node holds only
 *   what its element's allowed_children() lists (Element::ANY = any type
 *   except explicit_parent_only() types, so a column never sits directly in
 *   a column); elements without children lose any children they were given;
 * - wraps instead of dropping when the parent has a child_wrapper(): each run
 *   of consecutive children that the parent does not allow but the wrapper
 *   type does (elements put straight into a container) goes into ONE new
 *   wrapper node with default content (a 1/1 column). The wrapper's id comes
 *   from the position of the run's first child. This keeps P0 documents
 *   (container -> element) lossless;
 * - keeps a node id when it matches `n_<8 hex>` and is not used yet, else
 *   assigns a new one (deterministic, from the node's position);
 * - limits: depth <= MAX_DEPTH (root level is depth 1), at most MAX_NODES
 *   nodes in document order; the rest is dropped;
 * - runs every node's content/style/advanced through Model\Sanitizer.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Model;

use WeeBuilder\Elements\Element;
use WeeBuilder\Elements\Registry;

defined( 'ABSPATH' ) || exit;

final class Tree {

	/**
	 * Document format version.
	 */
	public const VERSION = 1;

	/**
	 * Deepest nesting level.
	 */
	public const MAX_DEPTH = 14;

	/**
	 * Most nodes in one document.
	 */
	public const MAX_NODES = 2000;

	/**
	 * Types allowed at the root (containers; they hold columns).
	 *
	 * @var string[]
	 */
	public const ROOT_TYPES = array( 'container' );

	/**
	 * Valid node id.
	 */
	public const ID_PATTERN = '/\An_[0-9a-f]{8}\z/';

	private Registry $registry;

	private Sanitizer $sanitizer;

	/**
	 * Ids seen in the raw input (reserved, so new ids never collide).
	 *
	 * @var array<string,true>
	 */
	private array $reserved = array();

	/**
	 * Ids used in the output so far.
	 *
	 * @var array<string,true>
	 */
	private array $used = array();

	private int $count = 0;

	/**
	 * Seed mixed into generated ids so two documents (a page and a header
	 * template) never share the same position-based ids / CSS classes.
	 */
	private string $seed = '';

	/**
	 * @param Registry|null  $registry  Element registry (default: shared one).
	 * @param Sanitizer|null $sanitizer Sanitizer.
	 */
	public function __construct( ?Registry $registry = null, ?Sanitizer $sanitizer = null ) {
		$this->registry  = $registry ?? Registry::instance();
		$this->sanitizer = $sanitizer ?? new Sanitizer();
	}

	/**
	 * Seed generated ids (for example `p42` for post 42). Explicit valid ids
	 * are always kept; an empty seed keeps the old position-only ids.
	 *
	 * @param string $seed Document key.
	 */
	public function seed( string $seed ): self {
		$this->seed = $seed;

		return $this;
	}

	/**
	 * An empty document.
	 *
	 * @return array{version:int,root:array<int,mixed>}
	 */
	public static function empty(): array {
		return array(
			'version' => self::VERSION,
			'root'    => array(),
		);
	}

	/**
	 * Normalize raw data into a valid document.
	 *
	 * @param mixed $data Array, JSON string or anything.
	 * @return array{version:int,root:array<int,array<string,mixed>>}
	 */
	public function normalize( mixed $data ): array {
		if ( is_string( $data ) ) {
			$data = json_decode( $data, true );
		}

		$tree = self::empty();

		if ( ! is_array( $data ) || ! isset( $data['root'] ) || ! is_array( $data['root'] ) ) {
			return $tree;
		}

		$this->reserved = array();
		$this->used     = array();
		$this->count    = 0;
		$this->collect_ids( $data['root'], 1 );

		$tree['root'] = $this->nodes( $data['root'], self::ROOT_TYPES, 1, 'r', null );

		return $tree;
	}

	/**
	 * Call $callback( $node, $depth, $parent_id ) for every node, depth first.
	 *
	 * @param array<string,mixed> $tree     Normalized tree.
	 * @param callable            $callback Visitor.
	 */
	public static function walk( array $tree, callable $callback ): void {
		$root = isset( $tree['root'] ) && is_array( $tree['root'] ) ? $tree['root'] : array();
		self::walk_nodes( $root, $callback, 1, null );
	}

	/**
	 * The node with this id, or null.
	 *
	 * @param array<string,mixed> $tree Normalized tree.
	 * @param string              $id   Node id.
	 * @return array<string,mixed>|null
	 */
	public static function find( array $tree, string $id ): ?array {
		$found = null;

		self::walk(
			$tree,
			static function ( array $node ) use ( $id, &$found ): void {
				if ( null === $found && ( $node['id'] ?? null ) === $id ) {
					$found = $node;
				}
			}
		);

		return $found;
	}

	/**
	 * Recursive walk helper.
	 *
	 * @param array<int,mixed> $nodes     Nodes.
	 * @param callable         $callback  Visitor.
	 * @param int              $depth     Depth of $nodes.
	 * @param string|null      $parent_id Parent id.
	 */
	private static function walk_nodes( array $nodes, callable $callback, int $depth, ?string $parent_id ): void {
		foreach ( $nodes as $node ) {
			if ( ! is_array( $node ) ) {
				continue;
			}

			$callback( $node, $depth, $parent_id );

			if ( isset( $node['children'] ) && is_array( $node['children'] ) ) {
				self::walk_nodes( $node['children'], $callback, $depth + 1, isset( $node['id'] ) && is_string( $node['id'] ) ? $node['id'] : null );
			}
		}
	}

	/**
	 * Remember every well-formed id in the input (bounded by the limits).
	 *
	 * @param array<mixed> $nodes Raw nodes.
	 * @param int          $depth Depth.
	 */
	private function collect_ids( array $nodes, int $depth ): void {
		if ( $depth > self::MAX_DEPTH ) {
			return;
		}

		foreach ( $nodes as $node ) {
			if ( count( $this->reserved ) >= self::MAX_NODES ) {
				return;
			}

			if ( ! is_array( $node ) ) {
				continue;
			}

			if ( isset( $node['id'] ) && is_string( $node['id'] ) && 1 === preg_match( self::ID_PATTERN, $node['id'] ) ) {
				$this->reserved[ $node['id'] ] = true;
			}

			if ( isset( $node['children'] ) && is_array( $node['children'] ) ) {
				$this->collect_ids( $node['children'], $depth + 1 );
			}
		}
	}

	/**
	 * Normalize a list of raw nodes.
	 *
	 * @param array<mixed>  $raw     Raw nodes.
	 * @param string[]      $allowed Allowed types (or Element::ANY).
	 * @param int           $depth   Depth of these nodes.
	 * @param string        $path    Position path (for new ids).
	 * @param Element|null  $parent  Parent element (null at the root).
	 * @return array<int,array<string,mixed>>
	 */
	private function nodes( array $raw, array $allowed, int $depth, string $path, ?Element $parent ): array {
		$out = array();

		if ( $depth > self::MAX_DEPTH ) {
			return $out;
		}

		$wrapper = $this->wrapper( $parent, $allowed );
		$pending = array();
		$index   = 0;

		foreach ( $raw as $item ) {
			if ( $this->count >= self::MAX_NODES ) {
				break;
			}

			$item_path = $path . '.' . $index;
			++$index;

			if ( null !== $wrapper && $this->needs_wrapper( $item, $allowed, $wrapper ) ) {
				$pending[] = array( $item, $item_path );
				continue;
			}

			$this->flush( $out, $pending, $wrapper, $depth );

			$node = $this->node( $item, $allowed, $depth, $item_path );

			if ( null !== $node ) {
				$out[] = $node;
			}
		}

		$this->flush( $out, $pending, $wrapper, $depth );

		return $out;
	}

	/**
	 * The parent's wrapper element when it may hold it, else null.
	 *
	 * @param Element|null $parent  Parent element.
	 * @param string[]     $allowed Types the parent allows.
	 */
	private function wrapper( ?Element $parent, array $allowed ): ?Element {
		$type = null !== $parent ? $parent->child_wrapper() : null;

		if ( null === $type ) {
			return null;
		}

		$wrapper = $this->registry->get( $type );

		if ( null === $wrapper || null === $wrapper->allowed_children() || ! $this->allows( $allowed, $type ) ) {
			return null;
		}

		return $wrapper;
	}

	/**
	 * Whether a raw item is a registered type the parent refuses but the
	 * wrapper accepts.
	 *
	 * @param mixed    $item    Raw node.
	 * @param string[] $allowed Types the parent allows.
	 * @param Element  $wrapper Wrapper element.
	 */
	private function needs_wrapper( mixed $item, array $allowed, Element $wrapper ): bool {
		if ( ! is_array( $item ) || ! isset( $item['type'] ) || ! is_string( $item['type'] ) || ! $this->registry->has( $item['type'] ) ) {
			return false;
		}

		return ! $this->allows( $allowed, $item['type'] ) && $this->allows( (array) $wrapper->allowed_children(), $item['type'] );
	}

	/**
	 * Put the pending run into one new wrapper node appended to $out, then
	 * clear the run. The wrapper is made only when it and at least one child
	 * fit the depth and node limits; otherwise the run is dropped.
	 *
	 * @param array<int,array<string,mixed>> $out     Output list (appended to).
	 * @param array<int,array{0:mixed,1:string}> $pending Run of raw items with their paths.
	 * @param Element|null                   $wrapper Wrapper element.
	 * @param int                            $depth   Depth of the wrapper.
	 */
	private function flush( array &$out, array &$pending, ?Element $wrapper, int $depth ): void {
		if ( array() === $pending || null === $wrapper ) {
			$pending = array();
			return;
		}

		$run     = $pending;
		$pending = array();

		if ( $depth + 1 > self::MAX_DEPTH || $this->count + 2 > self::MAX_NODES ) {
			return;
		}

		++$this->count;

		$node = array(
			'id'       => $this->id( null, $run[0][1] . 'w' ),
			'type'     => $wrapper->type(),
			'content'  => $this->sanitizer->content( $wrapper, array() ),
			'style'    => array(),
			'advanced' => $this->sanitizer->advanced( array() ),
			'children' => array(),
		);

		$children_allowed = (array) $wrapper->allowed_children();

		foreach ( $run as $entry ) {
			if ( $this->count >= self::MAX_NODES ) {
				break;
			}

			$child = $this->node( $entry[0], $children_allowed, $depth + 1, $entry[1] );

			if ( null !== $child ) {
				$node['children'][] = $child;
			}
		}

		$out[] = $node;
	}

	/**
	 * Normalize one raw node, or null when it is dropped.
	 *
	 * @param mixed    $item    Raw node.
	 * @param string[] $allowed Allowed types here.
	 * @param int      $depth   Depth.
	 * @param string   $path    Position path.
	 * @return array<string,mixed>|null
	 */
	private function node( mixed $item, array $allowed, int $depth, string $path ): ?array {
		if ( ! is_array( $item ) || ! isset( $item['type'] ) || ! is_string( $item['type'] ) ) {
			return null;
		}

		$element = $this->registry->get( $item['type'] );

		if ( null === $element || ! $this->allows( $allowed, $item['type'] ) ) {
			return null;
		}

		++$this->count;

		$node = array(
			'id'       => $this->id( $item['id'] ?? null, $path ),
			'type'     => $element->type(),
			'content'  => $this->sanitizer->content( $element, $item['content'] ?? array() ),
			'style'    => $this->sanitizer->style( $item['style'] ?? array() ),
			'advanced' => $this->sanitizer->advanced( $item['advanced'] ?? array() ),
		);

		$children_allowed = $element->allowed_children();

		if ( null !== $children_allowed ) {
			$children         = isset( $item['children'] ) && is_array( $item['children'] ) ? $item['children'] : array();
			$node['children'] = $this->nodes( $children, $children_allowed, $depth + 1, $path, $element );
		}

		return $node;
	}

	/**
	 * Whether $type is in $allowed, or $allowed has Element::ANY and the type
	 * is not explicit_parent_only().
	 *
	 * @param string[] $allowed Allowed list.
	 * @param string   $type    Type.
	 */
	private function allows( array $allowed, string $type ): bool {
		if ( in_array( $type, $allowed, true ) ) {
			return true;
		}

		if ( ! in_array( Element::ANY, $allowed, true ) ) {
			return false;
		}

		$element = $this->registry->get( $type );

		return null !== $element && ! $element->explicit_parent_only();
	}

	/**
	 * Keep a valid unused id, or make a new unique one.
	 *
	 * @param mixed  $raw  Raw id.
	 * @param string $path Position path.
	 */
	private function id( mixed $raw, string $path ): string {
		if ( is_string( $raw ) && 1 === preg_match( self::ID_PATTERN, $raw ) && ! isset( $this->used[ $raw ] ) ) {
			$this->used[ $raw ] = true;
			return $raw;
		}

		$attempt = 0;

		do {
			$id = 'n_' . substr( md5( ( '' === $this->seed ? 'wee|' : 'wee|' . $this->seed . '|' ) . $path . '|' . $attempt ), 0, 8 );
			++$attempt;
		} while ( isset( $this->used[ $id ] ) || isset( $this->reserved[ $id ] ) );

		$this->used[ $id ] = true;

		return $id;
	}
}
