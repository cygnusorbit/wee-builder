<?php
/**
 * Search element: a site search form (our own markup, GET to the home URL
 * with `s`), with a placeholder, a button text and an optional post type
 * filter (a hidden `post_type` field; only public, searchable types).
 *
 *     <form class="wee-search" role="search" method="get" action="https://site/">
 *       <label class="wee-sr-only" for="wee-search-n_1a2b3c4d">Search for:</label>
 *       <input class="wee-search__input" type="search" id="..." name="s" placeholder="Search …">
 *       <button class="wee-search__button" type="submit">Search</button>
 *     </form>
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Elements\Element;

defined( 'ABSPATH' ) || exit;

final class Search extends Element {

	public function type(): string {
		return 'search';
	}

	public function label(): string {
		return __( 'Search', 'wee-builder' );
	}

	public function category(): string {
		return 'site';
	}

	public function icon(): string {
		return 'search';
	}

	/**
	 * Post types a search can be limited to: '' (all) plus public,
	 * searchable types except attachments.
	 *
	 * @return array<string,string>
	 */
	public static function post_type_options(): array {
		$options = array( '' => __( 'All content', 'wee-builder' ) );

		foreach ( get_post_types(
			array(
				'public'              => true,
				'exclude_from_search' => false,
			),
			'objects'
		) as $name => $type ) {
			if ( 'attachment' !== $name && 1 === preg_match( '/\A[a-z0-9_-]{1,20}\z/', (string) $name ) ) {
				$options[ (string) $name ] = isset( $type->labels->name ) ? (string) $type->labels->name : (string) $name;
			}
		}

		return $options;
	}

	public function schema(): array {
		return array(
			array(
				'key'     => 'placeholder',
				'label'   => __( 'Placeholder', 'wee-builder' ),
				'type'    => 'text',
				'default' => __( 'Search …', 'wee-builder' ),
			),
			array(
				'key'     => 'buttonText',
				'label'   => __( 'Button text', 'wee-builder' ),
				'type'    => 'text',
				'default' => __( 'Search', 'wee-builder' ),
			),
			array(
				'key'     => 'postType',
				'label'   => __( 'Search in', 'wee-builder' ),
				'type'    => 'select',
				'options' => self::post_type_options(),
				'default' => '',
			),
		);
	}

	public function style_groups(): array {
		return array( 'spacing', 'typography', 'size', 'align' );
	}

	public function render( array $node, string $children_html ): string {
		$id        = 'wee-search-' . ( isset( $node['id'] ) && is_string( $node['id'] ) ? $node['id'] : 'form' );
		$button    = $this->string( $node, 'buttonText' );
		$post_type = $this->string( $node, 'postType' );
		$hidden    = '' !== $post_type && array_key_exists( $post_type, self::post_type_options() )
			? '<input type="hidden" name="post_type" value="' . esc_attr( $post_type ) . '">'
			: '';

		return '<form class="wee-search" role="search" method="get" action="' . esc_url( home_url( '/' ) ) . '">'
			. '<label class="wee-sr-only" for="' . esc_attr( $id ) . '">' . esc_html__( 'Search for:', 'wee-builder' ) . '</label>'
			. '<input class="wee-search__input" type="search" id="' . esc_attr( $id ) . '" name="s" value="' . esc_attr( get_search_query() ) . '" placeholder="' . esc_attr( $this->string( $node, 'placeholder' ) ) . '">'
			. $hidden
			. '<button class="wee-search__button" type="submit">' . esc_html( '' !== $button ? $button : __( 'Search', 'wee-builder' ) ) . '</button>'
			. '</form>';
	}
}
