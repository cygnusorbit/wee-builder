<?php
/**
 * Who may open a post in the Wee-Builder editor, in one place.
 *
 * A post can be edited with Wee-Builder when:
 * - it exists and is not in the trash;
 * - its post type is public and show_ui, supports `editor`, and is not an
 *   attachment (pages and posts, plus public custom types with an editor);
 * - the current user can `edit_post` it.
 *
 * The editor page, the canvas page, POST /render and the entry points (row
 * action, admin bar, edit screen button) all use this check, so a link is
 * only shown where the editor will open. The `wee_builder_supports_post`
 * filter can narrow (or widen) the type rule per post.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Support;

use WP_Error;
use WP_Post;

defined( 'ABSPATH' ) || exit;

final class EditAccess {

	/**
	 * Whether the post's type and status allow the builder (no user check).
	 *
	 * @param mixed $post Post object or id.
	 */
	public static function supports( mixed $post ): bool {
		$post = is_numeric( $post ) ? get_post( (int) $post ) : $post;

		if ( ! $post instanceof WP_Post || 'trash' === $post->post_status ) {
			return false;
		}

		$type     = get_post_type_object( $post->post_type );
		$supports = $type
			&& $type->public
			&& $type->show_ui
			&& 'attachment' !== $post->post_type
			&& post_type_supports( $post->post_type, 'editor' );

		/**
		 * Filters whether a post can be built with Wee-Builder.
		 *
		 * @param bool    $supports Default decision.
		 * @param WP_Post $post     The post.
		 */
		return (bool) apply_filters( 'wee_builder_supports_post', (bool) $supports, $post );
	}

	/**
	 * Whether the current user may open the post in the editor.
	 *
	 * @param mixed $post Post object or id.
	 */
	public static function can_edit( mixed $post ): bool {
		return true === self::check( $post );
	}

	/**
	 * The full check with a reason: true, or a WP_Error whose data has the
	 * HTTP status (404 unknown post, 403 type not supported or no right,
	 * 401 when logged out).
	 *
	 * @param mixed $post Post object or id.
	 * @return true|WP_Error
	 */
	public static function check( mixed $post ): bool|WP_Error {
		$post = is_numeric( $post ) ? get_post( (int) $post ) : $post;

		if ( ! $post instanceof WP_Post || $post->ID <= 0 ) {
			return new WP_Error( 'wee_builder_invalid_post', __( 'Invalid post ID.', 'wee-builder' ), array( 'status' => 404 ) );
		}

		if ( ! self::supports( $post ) ) {
			return new WP_Error( 'wee_builder_unsupported', __( 'This content cannot be edited with Wee-Builder.', 'wee-builder' ), array( 'status' => 403 ) );
		}

		if ( ! current_user_can( 'edit_post', $post->ID ) ) {
			return new WP_Error(
				'wee_builder_forbidden',
				__( 'Sorry, you are not allowed to edit this item.', 'wee-builder' ),
				array( 'status' => is_user_logged_in() ? 403 : 401 )
			);
		}

		return true;
	}
}
