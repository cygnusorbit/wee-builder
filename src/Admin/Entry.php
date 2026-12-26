<?php
/**
 * Entry points into the editor ("Edit with Wee-Builder"):
 *
 * - a row action on the post and page lists (`post_row_actions`,
 *   `page_row_actions`);
 * - an admin-bar node on the front end for the queried singular post, and
 *   on the post edit screen (`admin_bar_menu`, priority 81, after "Edit");
 * - on the post edit screen (post.php only; post-new.php is never touched):
 *   the classic editor gets a button above the title (`edit_form_top`); the
 *   block editor gets a small fixed button printed on `admin_footer`
 *   (plain HTML and CSS, no Gutenberg JS; the block editor hides admin
 *   notices, so a notice would not be seen there).
 *
 * Pages built with Wee-Builder (P3): opening them in the classic or block
 * editor shows a persistent notice that the content is managed by
 * Wee-Builder (an `admin_notices` notice in the classic editor; a fixed
 * banner above the button in the block editor, which hides admin notices),
 * because edits made there are not what the site shows.
 *
 * Every link is shown only when Support\EditAccess::can_edit() allows the
 * post (supported type, not trashed, user can edit it). Wee-Builder pages
 * also get a "Wee-Builder" post state in the lists. Free tier: all of this
 * is part of Core.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Admin;

use WeeBuilder\Document;
use WeeBuilder\Support\EditAccess;
use WP_Admin_Bar;
use WP_Post;

defined( 'ABSPATH' ) || exit;

final class Entry {

	/**
	 * Admin bar node id.
	 */
	public const NODE_ID = 'wee-builder-edit';

	/**
	 * Hook into WordPress. Safe to call more than once.
	 */
	public static function hooks(): void {
		$hooks = array(
			array( 'post_row_actions', 'row_actions', 10, 2 ),
			array( 'page_row_actions', 'row_actions', 10, 2 ),
			array( 'display_post_states', 'post_states', 10, 2 ),
			array( 'admin_bar_menu', 'admin_bar', 81, 1 ),
			array( 'edit_form_top', 'edit_form_top', 10, 1 ),
			array( 'admin_footer', 'block_editor_button', 10, 0 ),
			array( 'admin_notices', 'managed_notice', 10, 0 ),
		);

		foreach ( $hooks as $hook ) {
			if ( false === has_filter( $hook[0], array( self::class, $hook[1] ) ) ) {
				add_filter( $hook[0], array( self::class, $hook[1] ), $hook[2], $hook[3] );
			}
		}
	}

	/**
	 * Translated link text.
	 */
	public static function label(): string {
		return __( 'Edit with Wee-Builder', 'wee-builder' );
	}

	/**
	 * Whether entry links are shown for $post (never for auto-drafts).
	 *
	 * @param mixed $post Post.
	 */
	public static function eligible( mixed $post, bool $allow_auto = false ): bool {
		return $post instanceof WP_Post && ( $allow_auto || 'auto-draft' !== $post->post_status ) && EditAccess::can_edit( $post );
	}

	/**
	 * Row action on the post/page lists.
	 *
	 * @param mixed $actions Actions.
	 * @param mixed $post    Post.
	 * @return mixed
	 */
	public static function row_actions( mixed $actions, mixed $post = null ): mixed {
		if ( ! is_array( $actions ) || ! self::eligible( $post ) ) {
			return $actions;
		}

		$link = sprintf(
			'<a href="%1$s" aria-label="%2$s">%3$s</a>',
			esc_url( self::entry_url( $post ) ),
			/* translators: %s: post title. */
			esc_attr( sprintf( __( 'Edit &#8220;%s&#8221; with Wee-Builder', 'wee-builder' ), wp_strip_all_tags( get_the_title( $post ) ) ) ),
			esc_html( self::label() )
		);

		$out = array();

		foreach ( $actions as $key => $html ) {
			$out[ $key ] = $html;
			if ( 'edit' === $key ) {
				$out['wee_builder'] = $link;
			}
		}

		if ( ! isset( $out['wee_builder'] ) ) {
			$out = array( 'wee_builder' => $link ) + $out;
		}

		return $out;
	}

	/**
	 * "Wee-Builder" post state for builder pages.
	 *
	 * @param mixed $states States.
	 * @param mixed $post   Post.
	 * @return mixed
	 */
	public static function post_states( mixed $states, mixed $post = null ): mixed {
		if ( is_array( $states ) && $post instanceof WP_Post && Document::is_enabled( (int) $post->ID ) ) {
			$states['wee_builder'] = __( 'Wee-Builder', 'wee-builder' );
		}

		return $states;
	}

	/**
	 * `admin_bar_menu`: "Edit with Wee-Builder" for the post being viewed or edited.
	 *
	 * @param mixed $bar Admin bar.
	 */
	public static function admin_bar( mixed $bar ): void {
		if ( ! $bar instanceof WP_Admin_Bar ) {
			return;
		}

		$post = self::current_post();

		if ( ! self::eligible( $post ) ) {
			return;
		}

		$bar->add_node(
			array(
				'id'    => self::NODE_ID,
				'title' => esc_html( self::label() ),
				'href'  => EditorPage::url( $post->ID ),
			)
		);
	}

	/**
	 * `edit_form_top` (classic editor, post.php only): a button above the title.
	 *
	 * @param mixed $post Post.
	 */
	public static function edit_form_top( mixed $post = null ): void {
		if ( ! self::on_edit_screen() || ! self::eligible( $post, true ) ) {
			return;
		}

		if ( 'auto-draft' === $post->post_status ) {
			// wee-patch-1348: grey and without a link until the item has been saved.
			printf(
				'<style>.wp-core-ui .wee-builder-entry .button.wee-is-new{border-color:#c3c4c7;background:#c3c4c7;color:#fff;cursor:default}</style><p class="wee-builder-entry"><a class="button button-large wee-is-new" role="link" aria-disabled="true">%s</a></p>',
				esc_html( self::label() )
			);
			return;
		}

		printf(
			'<style>/* wee-patch-1339 */.wp-core-ui .wee-builder-entry .button.button-primary{border-color:#e66b62;background:#e66b62;color:#fff}.wp-core-ui .wee-builder-entry .button.button-primary:hover,.wp-core-ui .wee-builder-entry .button.button-primary:focus{border-color:#d4574e;background:#d4574e;color:#fff}.wp-core-ui .wee-builder-entry .button.button-primary:focus{box-shadow:0 0 0 1px #fff,0 0 0 3px #d4574e}</style><p class="wee-builder-entry"><a class="button button-primary button-large" href="%1$s">%2$s</a></p>',
			esc_url( self::entry_url( $post ) ),
			esc_html( self::label() )
		);
	}

	/**
	 * `admin_footer` (block editor, post.php only): a fixed button.
	 */
	public static function block_editor_button(): void {
		if ( ! self::on_edit_screen() ) {
			return;
		}

		$post = get_post();

		if ( ! self::eligible( $post, true ) || ! function_exists( 'use_block_editor_for_post' ) || ! use_block_editor_for_post( $post ) ) {
			return;
		}

		if ( Document::is_enabled( (int) $post->ID ) ) {
			printf(
				'<style>.wee-builder-managed{position:fixed;z-index:99;bottom:88px;left:50%%;-webkit-transform:translateX(-50%%);transform:translateX(-50%%);max-width:min(560px,90vw);padding:10px 14px;border-left:4px solid #dba617;border-radius:4px;background:#fff;color:#1e1e1e;font:13px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.2)}</style><div class="wee-builder-managed" role="status">%s</div>',
				esc_html( self::managed_message() )
			);
		}

		if ( 'auto-draft' === $post->post_status ) {
			// wee-patch-1348: the block editor saves without reloading, so the button comes on after the first save.
			printf(
				'<style>.wee-builder-fab{position:fixed;z-index:99;bottom:40px;left:50%%;-webkit-transform:translateX(-50%%);transform:translateX(-50%%);display:inline-block;padding:8px 16px;border-radius:999px;background:#c3c4c7;color:#fff;font:600 13px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.25);cursor:default}.wee-builder-fab[href]{background:#e66b62;cursor:pointer}.wee-builder-fab[href]:hover,.wee-builder-fab[href]:focus{background:#d4574e;color:#fff}</style><a class="wee-builder-fab" role="link" aria-disabled="true" data-href="%1$s">%2$s</a><script>window.addEventListener("load",function(){var a=document.querySelector(".wee-builder-fab[data-href]"),d=window.wp&&window.wp.data;if(!a||!d){return;}var stop=d.subscribe(function(){var e=d.select("core/editor"),s=e&&e.getCurrentPostAttribute("status");if(s&&"auto-draft"!==s&&!e.isSavingPost()){a.href=a.getAttribute("data-href");a.removeAttribute("aria-disabled");stop();}});});</script>',
				esc_url( self::entry_url( $post ) ),
				esc_html( self::label() )
			);
			return;
		}

		printf(
			'<style>.wee-builder-fab{position:fixed;z-index:99;bottom:40px;left:50%%;-webkit-transform:translateX(-50%%);transform:translateX(-50%%);display:inline-block;padding:8px 16px;border-radius:999px;background:#e66b62;color:#fff;font:600 13px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.25)}.wee-builder-fab:hover,.wee-builder-fab:focus{background:#d4574e;color:#fff}.wee-builder-fab:focus{outline:2px solid #d4574e;outline-offset:2px}</style><a class="wee-builder-fab" href="%1$s">%2$s</a>',
			esc_url( self::entry_url( $post ) ),
			esc_html( self::label() )
		);
	}

	/**
	 * Where "Edit with Wee-Builder" goes for a post: its own layout, unless the `wee_builder_entry_url` filter sends it elsewhere
	 * (Wee-Builder Pro opens the template that shows a post with no layout of its own).
	 *
	 * @param mixed $post Post.
	 */
	public static function entry_url( mixed $post ): string {
		return (string) apply_filters( 'wee_builder_entry_url', EditorPage::url( $post->ID ), $post );
	}

	/**
	 * The "managed by Wee-Builder" message.
	 */
	public static function managed_message(): string {
		return __( 'This page is built with Wee-Builder. The site shows the Wee-Builder content, so changes made in this editor are not shown: use "Edit with Wee-Builder".', 'wee-builder' );
	}

	/**
	 * `admin_notices` (classic editor, post.php only): a persistent notice on
	 * Wee-Builder pages. The block editor gets a banner in block_editor_button().
	 */
	public static function managed_notice(): void {
		if ( ! self::on_edit_screen() ) {
			return;
		}

		$post = get_post();

		if ( ! self::eligible( $post ) || ! Document::is_enabled( (int) $post->ID ) ) {
			return;
		}

		if ( function_exists( 'use_block_editor_for_post' ) && use_block_editor_for_post( $post ) ) {
			return;
		}

		printf(
			'<div class="notice notice-warning wee-builder-managed-notice"><p>%1$s <a href="%2$s">%3$s</a></p></div>',
			esc_html( self::managed_message() ),
			esc_url( EditorPage::url( $post->ID ) ),
			esc_html( self::label() )
		);
	}

	/**
	 * Whether this is the post edit screen (post.php, not post-new.php).
	 */
	public static function on_edit_screen(): bool {
		if ( ! is_admin() || ! in_array( $GLOBALS['pagenow'] ?? '', array( 'post.php', 'post-new.php' ), true ) ) {
			return false;
		}

		$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;

		return null === $screen || 'post' === $screen->base;
	}

	/**
	 * The post an admin-bar link is about: the queried singular post on the
	 * front end, the edited post on post.php.
	 */
	private static function current_post(): ?WP_Post {
		if ( is_admin() ) {
			$post = self::on_edit_screen() ? get_post() : null;
		} else {
			$post = is_singular() ? get_queried_object() : null;
		}

		return $post instanceof WP_Post ? $post : null;
	}
}
