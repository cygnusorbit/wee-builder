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
 * Pages built with Wee-Builder get a "Use this" bubble by the button
 * (wee-patch-1472; it replaced the warning notice of P3).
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
	 * Look of the "Use this" bubble; it breathes unless the person asked for less motion. wee-patch-1472, wee-patch-1473, wee-patch-1474, wee-patch-1475.
	 */
	private const BUBBLE_CSS = '.wee-use-bubble{position:relative;display:inline-block;padding:8px 14px;border-radius:8px;background:#828285;color:#fff;font:700 13px/1.3 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;white-space:nowrap;pointer-events:none;-webkit-animation:wee-breathe 2.2s ease-in-out infinite;animation:wee-breathe 2.2s ease-in-out infinite}.wee-use-bubble::before{content:"";position:absolute;width:0;height:0;border:7px solid transparent}@-webkit-keyframes wee-breathe{0%,100%{-webkit-transform:scale(1);box-shadow:0 0 0 0 rgba(130,130,133,.45)}50%{-webkit-transform:scale(1.08);box-shadow:0 0 0 7px rgba(130,130,133,0)}}@keyframes wee-breathe{0%,100%{transform:scale(1);box-shadow:0 0 0 0 rgba(130,130,133,.45)}50%{transform:scale(1.08);box-shadow:0 0 0 7px rgba(130,130,133,0)}}@media (prefers-reduced-motion:reduce){.wee-use-bubble{-webkit-animation:none;animation:none}}';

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
			array( 'edit_form_after_title', 'editor_fold', 20, 1 ),
			array( 'admin_footer', 'block_editor_button', 10, 0 ),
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
			'<style>/* wee-patch-1339 */.wp-core-ui .wee-builder-entry .button.button-primary{border-color:#e66b62;background:#e66b62;color:#fff}.wp-core-ui .wee-builder-entry .button.button-primary:hover,.wp-core-ui .wee-builder-entry .button.button-primary:focus{border-color:#d4574e;background:#d4574e;color:#fff}.wp-core-ui .wee-builder-entry .button.button-primary:focus{box-shadow:0 0 0 1px #fff,0 0 0 3px #d4574e}</style><p class="wee-builder-entry"><a class="button button-primary button-large" href="%1$s">%2$s</a>%3$s</p>',
			esc_url( self::entry_url( $post ) ),
			esc_html( self::label() ),
			Document::is_enabled( (int) $post->ID ) ? '<style>' . self::BUBBLE_CSS . '.wee-builder-entry .wee-use-bubble{margin-left:14px;vertical-align:middle}.wee-builder-entry .wee-use-bubble::before{right:100%;top:50%;margin-top:-7px;border-right-color:#828285}</style><span class="wee-use-bubble">' . esc_html__( 'Use this', 'wee-builder' ) . '</span>' : '' // phpcs:ignore WordPress.Security.EscapeOutput -- fixed markup.
		);
	}

	/**
	 * `edit_form_after_title` (classic editor): a bar that folds the editor
	 * away. wee-patch-1470. Closed by default on Wee-Builder pages, whose
	 * content the site does not take from this editor.
	 *
	 * @param mixed $post Post.
	 */
	public static function editor_fold( mixed $post = null ): void {
		if ( ! self::on_edit_screen() || ! self::eligible( $post, true ) || ! post_type_supports( $post->post_type, 'editor' ) ) {
			return;
		}

		$built = Document::is_enabled( (int) $post->ID );

		// The editor is folded with height 0, not display none, so TinyMCE can still measure itself.
		echo '<style>.wee-fold{display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;-webkit-justify-content:space-between;justify-content:space-between;width:100%;box-sizing:border-box;margin-top:16px;padding:10px 12px;border:1px solid #c3c4c7;background:#fff;color:#1d2327;font-size:14px;font-weight:600;text-align:left;cursor:pointer}.wee-fold:focus{border-color:#2271b1;box-shadow:0 0 0 1px #2271b1;outline:2px solid transparent}.wee-fold .dashicons{color:#787c82}.wee-fold[aria-expanded="false"]~#postdivrich{height:0;min-height:0;margin:0;overflow:hidden;visibility:hidden}</style>';

		printf(
			'<button type="button" class="wee-fold" aria-controls="postdivrich" aria-expanded="%1$s" data-key="%2$s"><span>%3$s</span><span class="dashicons dashicons-arrow-%4$s" aria-hidden="true"></span></button>',
			$built ? 'false' : 'true',
			esc_attr( $built ? 'weeEditorFoldBuilt' : 'weeEditorFold' ),
			esc_html__( 'Content editor', 'wee-builder' ),
			$built ? 'down' : 'up'
		);

		echo '<script>(function(){var b=document.querySelector(".wee-fold");if(!b){return;}var k=b.getAttribute("data-key");function set(open){b.setAttribute("aria-expanded",open?"true":"false");b.querySelector(".dashicons").className="dashicons dashicons-arrow-"+(open?"up":"down");}try{var v=window.localStorage.getItem(k);if("1"===v||"0"===v){set("1"===v);}}catch(e){}b.addEventListener("click",function(){var open="true"!==b.getAttribute("aria-expanded");set(open);try{window.localStorage.setItem(k,open?"1":"0");}catch(e){}if(open){window.dispatchEvent(new Event("resize"));var ed=window.tinymce&&window.tinymce.get("content");if(ed&&!ed.isHidden()){ed.execCommand("wpAutoResize");}}});})();</script>';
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
				'<style>%1$s.wee-use-fab{position:fixed;z-index:99;bottom:92px;left:0;right:0;text-align:center;pointer-events:none}.wee-use-fab .wee-use-bubble::before{left:50%%;top:100%%;margin-left:-7px;border-top-color:#828285}</style><div class="wee-use-fab"><span class="wee-use-bubble">%2$s</span></div>',
				self::BUBBLE_CSS, // phpcs:ignore WordPress.Security.EscapeOutput -- fixed CSS.
				esc_html__( 'Use this', 'wee-builder' )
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
