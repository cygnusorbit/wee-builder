<?php
/**
 * The editor configuration printed as `window.weeEditorConfig`.
 *
 * Shape (read by src/editor/support/config.js):
 *
 *     { postId, title, status, restRoot, nonce, canvasUrl, exitUrl, viewUrl,
 *       breakpoints: { tablet, mobile }, devices: [ { key, width, minWidth } ],
 *       elements: [ { type, label, category, icon, allowedChildren,
 *                     explicitParentOnly, childWrapper, defaults, schema,
 *                     styleGroups } ],
 *       presets: [ { key, label, columns } ], tier, i18n,
 *       lock: { locked, name, takeOverUrl, interval } (Admin\PostLock),
 *       templates: { canUse } (Rest\TemplatesController capability),
 *       globalStyles: { data, theme, canEdit } (Style\GlobalStyles) }
 *
 * Schema fields pass only the keys the panel reads (key, label, type,
 * default, options, min, max, step, unit, help, tab, and for repeaters
 * item_schema (each item field passed the same way) and title_key). The
 * schema and defaults are the filtered ones (Element::field_schema(),
 * Element::content_defaults()). Select options are sent
 * as an ORDERED list of { value, label } (a JS object would reorder
 * integer-like keys). `defaults` is always a JSON object.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Admin;

use WeeBuilder\Canvas\CanvasPage;
use WeeBuilder\Elements\Element;
use WeeBuilder\Elements\Registry;
use WeeBuilder\Features\Gate;
use WeeBuilder\Model\LayoutPresets;
use WeeBuilder\Model\Sanitizer;
use WeeBuilder\Rest\TemplatesController;
use WeeBuilder\Style\Compiler;
use WeeBuilder\Style\GlobalStyles;
use WP_Post;

defined( 'ABSPATH' ) || exit;

final class EditorConfig {

	/**
	 * Schema keys passed to the editor.
	 */
	private const FIELD_KEYS = array( 'key', 'label', 'type', 'default', 'options', 'min', 'max', 'step', 'unit', 'help', 'tab', 'item_schema', 'title_key', 'bulk_image', 'widget', 'group', 'cols', 'units', 'corners' ); // wee-patch-880, 1434, 1435, 1440

	/**
	 * Canvas device frames (desktop is fluid with a minimum width).
	 */
	public const DEVICES = array(
		array(
			'key'      => 'desktop',
			'width'    => null,
			'minWidth' => 1025,
		),
		array(
			'key'      => 'tablet',
			'width'    => 768,
			'minWidth' => null,
		),
		array(
			'key'      => 'mobile',
			'width'    => 375,
			'minWidth' => null,
		),
	);

	/**
	 * Full config for a post.
	 *
	 * @param WP_Post       $post     The post being edited.
	 * @param Registry|null $registry Element registry (default: shared one).
	 * @return array<string,mixed>
	 */
	public static function build( WP_Post $post, ?Registry $registry = null ): array {
		$published = in_array( $post->post_status, array( 'publish', 'future', 'private' ), true );
		$view_url  = $published ? get_permalink( $post ) : get_preview_post_link( $post );
		$view_url  = apply_filters( 'wee_builder_view_url', $view_url, $post ); // wee-patch-867

		return array(
			'postId'       => (int) $post->ID,
			'title'        => (string) $post->post_title,
			'status'       => (string) $post->post_status,
			'restRoot'     => esc_url_raw( rest_url() ),
			'nonce'        => wp_create_nonce( 'wp_rest' ),
			'canvasUrl'    => CanvasPage::url( (int) $post->ID ),
			'exitUrl'      => self::exit_url( $post ),
			'optionsUrl'   => self::options_url( $post ), // wee-patch-1308
			'dashboardUrl' => '' === self::options_url( $post ) ? esc_url_raw( admin_url() ) : '', // wee-patch-1345
			'brand'        => self::brand(), // wee-patch-1233
			'iconsUrl'     => esc_url_raw( plugins_url( 'assets/icons/', WEE_BUILDER_FILE ) ), // wee-patch-1317
			'customIcons'  => array_values( (array) apply_filters( 'wee_builder_icon_sets', array() ) ), // wee-patch-1318
			'viewUrl'      => is_string( $view_url ) ? $view_url : '',
			'breakpoints'  => array(
				'tablet' => Compiler::BREAKPOINTS['tablet'],
				'mobile' => Compiler::BREAKPOINTS['mobile'],
			),
			'devices'      => self::DEVICES,
			'elements'     => self::elements( $registry ?? Registry::instance() ),
			'presets'      => LayoutPresets::all(),
			'tier'         => Gate::tier(),
			'i18n'        => (object) array(),
			'lock'         => PostLock::state( (int) $post->ID ),
			'templates'    => array( 'canUse' => TemplatesController::can_use() ),
			'dynamicTags'  => self::dynamic_tags(),
			'nodeFeatures' => \WeeBuilder\Model\NodeFeatures::editor_sections(),
			'documentSettings' => DocumentSettings::for_post( $post ),
			'globalStyles' => array(
				'data'        => GlobalStyles::with_managed( GlobalStyles::get() ),
				'theme'       => GlobalStyles::theme(),
				'managed'     => GlobalStyles::managed(),
				'managedLabels' => GlobalStyles::managed_labels(),
				'canEdit'     => current_user_can( 'edit_theme_options' ),
				'hasPrevious' => GlobalStyles::has_previous(),
				'hasNext'     => GlobalStyles::has_next(),
			),
		);
	}

	/**
	 * Dynamic tags an add-on offers for content fields, cleaned for the editor.
	 * Each: `{ slug, label, group, returns: text|url|image, args: [{key,label}] }`.
	 * Empty without an add-on, which hides the binding control.
	 *
	 * @return array<int,array<string,mixed>>
	 */
	public static function dynamic_tags(): array {
		/**
		 * Filters the dynamic tags listed in the editor.
		 *
		 * @param array<int,array<string,mixed>> $tags Tag descriptors.
		 */
		$raw = apply_filters( 'wee_builder_dynamic_tags', array() );
		$out = array();

		foreach ( is_array( $raw ) ? $raw : array() as $tag ) {
			if ( ! is_array( $tag ) || ! isset( $tag['slug'], $tag['label'] ) || ! is_string( $tag['slug'] ) || ! is_string( $tag['label'] ) || 1 !== preg_match( '/\A[a-z0-9_-]{1,40}\z/', $tag['slug'] ) ) {
				continue;
			}

			$args = array();

			foreach ( isset( $tag['args'] ) && is_array( $tag['args'] ) ? $tag['args'] : array() as $arg ) {
				if ( is_array( $arg ) && isset( $arg['key'], $arg['label'] ) && is_string( $arg['key'] ) && is_string( $arg['label'] ) && 1 === preg_match( '/\A[a-z][a-z0-9_]{0,30}\z/', $arg['key'] ) ) {
					$args[] = array(
						'key'         => $arg['key'],
						'label'       => $arg['label'],
						'placeholder' => isset( $arg['placeholder'] ) && is_string( $arg['placeholder'] ) ? $arg['placeholder'] : '',
					);
				}
			}

			$out[] = array(
				'slug'    => $tag['slug'],
				'label'   => $tag['label'],
				'group'   => isset( $tag['group'] ) && is_string( $tag['group'] ) ? $tag['group'] : '',
				'returns' => isset( $tag['returns'] ) && in_array( $tag['returns'], array( 'text', 'url', 'image' ), true ) ? $tag['returns'] : 'text',
				'args'    => $args,
			);
		}

		return $out;
	}

	/**
	 * Logo shown at the start of the top bar. White label replaces it.
	 *
	 * @return array{name:string,logoUrl:string,version:string}
	 */
	private static function brand(): array {
		$brand = Shell::brand();
		$logo  = '' !== $brand['logo_url'] ? $brand['logo_url'] : plugins_url( 'assets/wee-logo-color.png', WEE_BUILDER_FILE );

		return array(
			'name'    => $brand['name'],
			'logoUrl' => esc_url_raw( $logo ),
			'version' => WEE_BUILDER_VERSION,
		);
	}

	/**
	 * wee-patch-1308: the post's Page Options box in WordPress; '' where there is none.
	 */
	public static function options_url( WP_Post $post ): string {
		$type = get_post_type_object( $post->post_type );

		if ( null === $type || ! class_exists( '\\WeeCore\\Options\\PageOptions' ) ) {
			return '';
		}

		// wee-patch-1422: an Off Canvas item has its own settings box.
		if ( 'wee_off_canvas' === $post->post_type ) {
			return admin_url( 'post.php?post=' . (int) $post->ID . '&action=edit#wee-oc-options' );
		}

		if ( ! $type->public ) {
			// wee-patch-1345: a template opened from a page offers that page's options.
			$from = isset( $_GET['wee_preview'] ) ? get_post( absint( wp_unslash( (string) $_GET['wee_preview'] ) ) ) : null; // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- read-only link.

			return $from instanceof WP_Post && (int) $from->ID !== (int) $post->ID && get_post_type_object( $from->post_type )?->public && current_user_can( 'edit_post', $from->ID ) ? self::options_url( $from ) : '';
		}

		return admin_url( 'post.php?post=' . (int) $post->ID . '&action=edit#weelloow_page_options' );
	}

	/**
	 * Where "Exit" goes: the page the editor was opened from, else the post type's list screen.
	 */
	public static function exit_url( WP_Post $post ): string {
		$type = get_post_type_object( $post->post_type );

		if ( 'post' === $post->post_type ) {
			$url = admin_url( 'edit.php' );
		} elseif ( null !== $type && ! $type->show_ui ) {
			// wee-patch-1232: hidden types have no WordPress list screen.
			$url = admin_url( 'admin.php?page=' . Shell::SLUG );
		} else {
			$url = admin_url( 'edit.php?post_type=' . rawurlencode( $post->post_type ) );
		}

		$url = (string) apply_filters( 'wee_builder_exit_url', $url, $post );

		// wee-patch-1386: a header or footer opened from a page exits to that page's editor.
		$back = isset( $_GET['wee_back'] ) ? absint( wp_unslash( (string) $_GET['wee_back'] ) ) : 0; // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- read-only link.

		if ( $back > 0 && $back !== (int) $post->ID && current_user_can( 'edit_post', $back ) ) {
			return EditorPage::url( $back );
		}

		// wee-patch-1295: back to where the visitor came from.
		$from = self::came_from();

		return '' !== $from ? $from : $url;
	}

	/**
	 * Same-site referring page, or '' when there is none worth going back to.
	 */
	private static function came_from(): string {
		$from = wp_validate_redirect( (string) wp_get_referer(), '' );

		// The editor itself, the login screen and "add new" (which would create another post) are not places to return to.
		if ( '' === $from || false !== strpos( $from, 'page=' . EditorPage::SLUG ) || false !== strpos( $from, 'wp-login.php' ) || false !== strpos( $from, 'post-new.php' ) ) {
			return '';
		}

		return $from;
	}

	/**
	 * Every registered element, in registration order.
	 *
	 * @return array<int,array<string,mixed>>
	 */
	public static function elements( Registry $registry ): array {
		$out = array();

		foreach ( $registry->all() as $element ) {
			$out[] = self::element( $element );
		}

		return $out;
	}

	/**
	 * One element entry.
	 *
	 * @return array<string,mixed>
	 */
	public static function element( Element $element ): array {
		$schema = array();

		foreach ( $element->field_schema() as $field ) {
			if ( is_array( $field ) && isset( $field['key'], $field['type'] ) ) {
				$item = self::field( $field );

				// wee-patch-1359: styling goes on the Style tab, not General.
				if ( ! isset( $item['tab'] ) && ( 'color' === $item['type'] || ( 'section-rail' === $element->type() && in_array( $item['key'], array( 'side', 'width' ), true ) ) || in_array( $item['key'], $element->look_fields(), true ) ) ) { // wee-patch-1364: looks on Style.
					$item['tab'] = 'style';
				}

				$schema[] = $item;
			}
		}

		$allowed = $element->allowed_children();

		return array(
			'type'               => $element->type(),
			'label'              => $element->label(),
			'category'           => $element->category(),
			'icon'               => $element->icon(),
			'allowedChildren'    => null === $allowed ? null : array_values( array_map( 'strval', $allowed ) ),
			'explicitParentOnly' => $element->explicit_parent_only(),
			'childWrapper'       => $element->child_wrapper(),
			'defaults'           => (object) $element->content_defaults(),
			'schema'             => $schema,
			'styleGroups'        => self::style_groups_for( $element ),
			'savedDefault'       => self::saved_default( $element->type() ), // wee-patch-1180
		);
	}

	/**
	 * The element's saved default (Save as default), or null.
	 *
	 * @param string $type Element type.
	 * @return array<string,mixed>|null
	 */
	private static function saved_default( string $type ): ?array {
		$saved = \WeeBuilder\Rest\ElementDefaultsController::get( $type );

		return null === $saved ? null : array(
			'content'  => (object) ( is_array( $saved['content'] ?? null ) ? $saved['content'] : array() ),
			'style'    => (object) ( is_array( $saved['style'] ?? null ) ? $saved['style'] : array() ),
			'advanced' => (object) ( is_array( $saved['advanced'] ?? null ) ? $saved['advanced'] : array() ),
		);
	}

	/**
	 * Style groups offered for an element: its own plus the shared design groups.
	 *
	 * @param \WeeBuilder\Elements\Element $element Element.
	 * @return string[]
	 */
	public static function style_groups_for( \WeeBuilder\Elements\Element $element ): array {
		$groups = array_values( array_map( 'strval', $element->style_groups() ) );
		$extra  = array( 'background', 'border', 'size', 'position', 'transform', 'effects', 'shadow' );

		if ( in_array( 'typography', $groups, true ) ) {
			$extra[] = 'textfx';
		}

		if ( in_array( $element->type(), array( 'container', 'column', 'box' ), true ) ) {
			$extra[] = 'grid';
		}

		$groups = array_values( array_unique( array_merge( $groups, $extra ) ) );

		/**
		 * Filters the style groups an element shows in the Style tab.
		 *
		 * @param string[]                      $groups  Group keys.
		 * @param string                        $type    Element type.
		 * @param \WeeBuilder\Elements\Element $element Element.
		 */
		$filtered = apply_filters( 'wee_builder_element_style_groups', $groups, $element->type(), $element );

		return is_array( $filtered ) ? array_values( array_filter( $filtered, 'is_string' ) ) : $groups;
	}

	/**
	 * One schema field with only the keys the editor reads.
	 *
	 * @param array<string,mixed> $field Field.
	 * @return array<string,mixed>
	 */
	public static function field( array $field ): array {
		$out = array();

		foreach ( self::FIELD_KEYS as $key ) {
			if ( array_key_exists( $key, $field ) ) {
				$out[ $key ] = $field[ $key ];
			}
		}

		$out['key']   = (string) $out['key'];
		$out['type']  = (string) $out['type'];
		$out['label'] = isset( $out['label'] ) ? (string) $out['label'] : $out['key'];

		if ( isset( $out['options'] ) ) {
			$out['options'] = self::options( $out['options'] );
		}

		if ( 'repeater' === $out['type'] ) {
			$items = array();
			foreach ( Sanitizer::item_schema( $field ) as $item_field ) {
				$items[] = self::field( $item_field );
			}
			$out['item_schema'] = $items;
		} else {
			unset( $out['item_schema'], $out['title_key'], $out['bulk_image'] );
		}

		return $out;
	}

	/**
	 * Select options as an ordered list of { value, label }. Accepts the
	 * schema's map (value => label, in order) or an already-built list of
	 * { value, label } arrays.
	 *
	 * @param mixed $options Options.
	 * @return array<int,array{value:string,label:string}>
	 */
	public static function options( mixed $options ): array {
		if ( ! is_array( $options ) ) {
			return array();
		}

		$built = array() !== $options && array_is_list( $options );

		foreach ( $options as $item ) {
			$built = $built && is_array( $item ) && array_key_exists( 'value', $item );
		}

		$out = array();

		foreach ( $options as $value => $label ) {
			if ( $built ) {
				$v     = is_scalar( $label['value'] ) ? (string) $label['value'] : '';
				$out[] = array(
					'value' => $v,
					'label' => isset( $label['label'] ) && is_scalar( $label['label'] ) ? (string) $label['label'] : $v,
				);
			} elseif ( is_scalar( $label ) ) {
				$out[] = array(
					'value' => (string) $value,
					'label' => (string) $label,
				);
			}
		}

		return $out;
	}
}
