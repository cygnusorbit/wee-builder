<?php
/**
 * The "Extras" screen (next to Theme Builder in the WeellooW header): switch the site-wide
 * animations and effects on and tune each one. Patch 417.
 *
 * @package WeeBuilder
 */

declare( strict_types=1 );

namespace WeeBuilder\Admin;

use WeeBuilder\Extras\Settings;

defined( 'ABSPATH' ) || exit;

final class ExtrasPage {

	public const SLUG = 'weelloow-extras';

	private static bool $hooked = false;

	public static function hooks(): void {
		if ( self::$hooked ) {
			return;
		}

		self::$hooked = true;
		add_filter( 'wee_builder_admin_pages', array( self::class, 'shell_pages' ) );
		add_action( 'admin_post_wee_extras_save', array( self::class, 'handle_save' ) );
		add_action( 'admin_enqueue_scripts', array( self::class, 'assets' ) );
	}

	/**
	 * @param mixed $pages Screens.
	 * @return mixed
	 */
	public static function shell_pages( $pages ) {
		if ( ! is_array( $pages ) ) {
			return $pages;
		}

		$pages[ self::SLUG ] = array(
			'title'      => __( 'Extras', 'wee-builder' ),
			'capability' => 'manage_options',
			'callback'   => array( self::class, 'render' ),
			'group'      => 'secondary',
			'order'      => 40,
			'icon'       => 'dashicons-star-filled',
		);

		return $pages;
	}

	private static function is_page(): bool {
		return isset( $_GET['page'] ) && self::SLUG === $_GET['page']; // phpcs:ignore WordPress.Security.NonceVerification
	}

	public static function assets(): void {
		if ( ! self::is_page() ) {
			return;
		}

		wp_enqueue_style( 'wp-color-picker' );
		wp_enqueue_script( 'wp-color-picker' );
		wp_add_inline_script( 'wp-color-picker', 'jQuery(function($){$(".wee-ex-color").wpColorPicker();});' );
	}

	public static function handle_save(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Sorry, you are not allowed to do that.', 'wee-builder' ), '', array( 'response' => 403 ) );
		}

		check_admin_referer( 'wee_extras_save' );

		if ( isset( $_POST['wee_extras_reset'] ) ) {
			delete_option( Settings::OPTION );
			wp_safe_redirect( add_query_arg( 'wee_notice', 'saved', admin_url( 'admin.php?page=' . self::SLUG ) ) );

			if ( ! defined( 'WEE_BUILDER_TESTING' ) ) {
				exit;
			}

			return;
		}

		$raw = isset( $_POST['ex'] ) && is_array( $_POST['ex'] ) ? wp_unslash( $_POST['ex'] ) : array(); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput -- sanitized by Settings::sanitize().

		update_option( Settings::OPTION, Settings::sanitize( $raw ), false );
		wp_safe_redirect( add_query_arg( 'wee_notice', 'saved', admin_url( 'admin.php?page=' . self::SLUG ) ) );

		if ( ! defined( 'WEE_BUILDER_TESTING' ) ) {
			exit;
		}
	}

	private static function toggle( string $key, string $label, bool $on, string $help = '' ): string {
		$id = 'ex-' . $key;

		return '<input type="hidden" name="ex[' . esc_attr( $key ) . ']" id="' . esc_attr( $id ) . '" value="' . ( $on ? '1' : '0' ) . '">'
			. '<div class="wee-ex-row"><button type="button" class="wee-ex-sw" role="switch" aria-checked="' . ( $on ? 'true' : 'false' ) . '" aria-label="' . esc_attr( $label ) . '" onclick="var o=this.getAttribute(\'aria-checked\')!==\'true\';this.setAttribute(\'aria-checked\',o?\'true\':\'false\');document.getElementById(\'' . esc_js( $id ) . '\').value=o?\'1\':\'0\'"><span></span></button><span><strong>' . esc_html( $label ) . '</strong>' . ( '' !== $help ? '<span class="description">' . esc_html( $help ) . '</span>' : '' ) . '</span></div>';
	}

	private static function field( string $key, string $label, string $control, string $help = '' ): string {
		// The color picker wraps its input's parent: give it its own wrapper, and no <label> around it, so clicks don't loop.
		if ( false !== strpos( $control, 'wee-ex-color' ) ) {
			return '<div class="wee-ex-f"><span>' . esc_html( $label ) . '</span><span class="wee-ex-cw">' . $control . '</span>' . ( '' !== $help ? '<span class="description">' . esc_html( $help ) . '</span>' : '' ) . '</div>';
		}

		return '<label class="wee-ex-f"><span>' . esc_html( $label ) . '</span>' . $control . ( '' !== $help ? '<span class="description">' . esc_html( $help ) . '</span>' : '' ) . '</label>';
	}

	private static function card( string $title, string $intro, string $body ): string {
		return '<section class="wee-adm-card wee-ex-card"><h2>' . esc_html( $title ) . '</h2><p>' . esc_html( $intro ) . '</p>' . $body . '</section>';
	}

	public static function render(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Sorry, you are not allowed to access this page.', 'wee-builder' ), '', array( 'response' => 403 ) );
		}

		$s     = Settings::get();
		$saved = isset( $_GET['wee_notice'] ) && 'saved' === $_GET['wee_notice']; // phpcs:ignore WordPress.Security.NonceVerification

		echo '<div class="wrap wee-adm-wrap wee-ex-wrap"><h1>' . esc_html__( 'Extras', 'wee-builder' ) . '</h1>';
		echo '<style>.wee-ex-wrap .wee-ex-card{margin:0 0 16px}.wee-ex-wrap .wee-ex-card h2{margin:0 0 6px}.wee-ex-wrap .wee-ex-card>p{margin:0 0 12px;color:#50575e}.wee-ex-row{display:flex;align-items:flex-start;gap:12px;margin:12px 0}.wee-ex-sw{position:relative;width:40px;height:22px;border:0;border-radius:11px;background:#8c8f94;cursor:pointer;padding:0;flex:none;margin-top:1px}.wee-ex-sw[aria-checked=true]{background:#2271b1}.wee-ex-sw span{position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .15s}.wee-ex-sw[aria-checked=true] span{transform:translateX(18px)}.wee-ex-row .description{display:block;margin:2px 0 0;color:#646970;font-weight:400}.wee-ex-f{display:block;margin:14px 0}.wee-ex-f>span:first-child{display:block;font-weight:600;margin-bottom:4px}.wee-ex-f input[type=text],.wee-ex-f textarea,.wee-ex-f select{width:100%;max-width:520px}.wee-ex-f textarea{min-height:110px;font-family:Menlo,Consolas,monospace}.wee-ex-f .description{display:block;margin-top:2px;color:#646970}.wee-ex-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:0 24px}.wee-ex-sub{border-left:2px solid #dcdcde;padding-left:16px;margin-left:6px}</style>';

		if ( $saved ) {
			echo '<div class="notice notice-success is-dismissible"><p>' . esc_html__( 'Saved.', 'wee-builder' ) . '</p></div>';
		}

		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
		wp_nonce_field( 'wee_extras_save' );
		echo '<input type="hidden" name="action" value="wee_extras_save">';

		// Tabs: one form, one Save button, panels switched in the browser.
		echo '<style>.wee-ex-panel[hidden],.wee-ex-card[hidden]{display:none}.wee-ex-subtabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px}.wee-ex-tabs{margin:12px 0 16px}.wee-ex-wrap h2.wee-ex-tabs{margin:0 0 20px!important}.wee-ex-wrap .wee-ex-subtabs{margin:0 0 20px}.wee-ex-wrap .wee-ex-card{padding:20px 24px}.wee-ex-wrap .wee-ex-card>h2{padding:0;background:none;border-radius:0;margin:0 0 6px;font-size:18px;line-height:1.3}.wee-ex-wrap .wee-ex-card>p{margin:0 0 16px}.wee-ex-wrap .wee-ex-subtabs .button{margin:0}</style>';
		echo '<h2 class="nav-tab-wrapper wee-ex-tabs" role="tablist">';
		echo '<a href="#section-rail" class="nav-tab nav-tab-active" role="tab" data-wee-ex-tab="rail">' . esc_html__( 'Section rail', 'wee-builder' ) . '</a>';
		echo '<a href="#intro-loader" class="nav-tab" role="tab" data-wee-ex-tab="intro">' . esc_html__( 'Intro Loader', 'wee-builder' ) . '</a>';
		echo '<a href="#counter" class="nav-tab" role="tab" data-wee-ex-tab="counter">' . esc_html__( 'Counter', 'wee-builder' ) . '</a>';
		echo '</h2>';
		echo '<div class="wee-ex-panel" data-wee-ex-panel="rail">';

		// 1. Section rail.
		$rail  = self::toggle( 'rail', __( 'Add the section rail to every page', 'wee-builder' ), true === $s['rail'], __( 'Adds a fixed side rail to pages that have none. Pages with their own Section rail element keep that one, which follows the settings on this screen.', 'wee-builder' ) );
		$rail .= '<div class="wee-ex-sub">';
		$rail .= self::toggle( 'override', __( 'Apply these settings to rails placed on pages', 'wee-builder' ), true === $s['override'], __( 'A Section rail element you added in the builder (for example on the Lattice home page) follows this screen after you save it, even when the switch above is off. Its own section list and colors stay unless you fill them in here. Reset to defaults gives control back to the page.', 'wee-builder' ) );
		$rail .= self::field( 'scope', __( 'Show on', 'wee-builder' ), '<select name="ex[scope]"><option value="all"' . selected( $s['scope'], 'all', false ) . '>' . esc_html__( 'Every page', 'wee-builder' ) . '</option><option value="front"' . selected( $s['scope'], 'front', false ) . '>' . esc_html__( 'Front page only', 'wee-builder' ) . '</option></select>' );
		$rail .= self::field( 'width', __( 'Rail width (px)', 'wee-builder' ), '<input type="number" min="40" max="120" step="1" name="ex[width]" value="' . (int) $s['width'] . '" class="small-text">' );
		$rail .= self::toggle( 'percent', __( 'Show the percent counter', 'wee-builder' ), true === $s['percent'] );
		$rail .= self::toggle( 'title', __( 'Show the current section title', 'wee-builder' ), true === $s['title'] );
		$rail .= self::toggle( 'auto', __( 'Detect the sections from the page', 'wee-builder' ), true === $s['auto'], __( 'Finds strips titled like "02 / Name". Leave off to use the list below.', 'wee-builder' ) );
		$rail .= self::field( 'sections', __( 'Sections (one per line: Label | #anchor)', 'wee-builder' ), '<textarea name="ex[sections]" spellcheck="false" placeholder="Lineup | #lineup">' . esc_textarea( (string) $s['sections'] ) . '</textarea>', __( 'The anchor is the CSS ID of the section on the page.', 'wee-builder' ) );
		$rail .= self::field( 'line_color', __( 'Ruler line color', 'wee-builder' ), '<input type="text" class="wee-ex-color" name="ex[line_color]" value="' . esc_attr( (string) $s['line_color'] ) . '">' );
		$rail .= self::field( 'accent_color', __( 'Marker and percent color', 'wee-builder' ), '<input type="text" class="wee-ex-color" name="ex[accent_color]" value="' . esc_attr( (string) $s['accent_color'] ) . '">' );
		$rail .= self::field( 'active_color', __( 'Hover and active name color', 'wee-builder' ), '<input type="text" class="wee-ex-color" name="ex[active_color]" value="' . esc_attr( (string) $s['active_color'] ) . '">' );
		$rail .= '</div>';
		echo self::card( __( 'Section rail', 'wee-builder' ), __( 'The fixed side rail with the section names. The effects below belong to it.', 'wee-builder' ), $rail ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped

		// Text style: font follows the global typography unless changed here.
		$opts = '';
		foreach ( Settings::fonts() as $val => $name ) {
			$opts .= '<option value="' . esc_attr( $val ) . '"' . selected( $s['font'], $val, false ) . '>' . esc_html( $name ) . '</option>';
		}
		$wopts = '<option value="">' . esc_html__( 'Default', 'wee-builder' ) . '</option>';
		foreach ( array( '300' => 'Light 300', '400' => 'Regular 400', '500' => 'Medium 500', '600' => 'Semibold 600', '700' => 'Bold 700', '800' => 'Extra bold 800' ) as $val => $name ) {
			$wopts .= '<option value="' . esc_attr( $val ) . '"' . selected( $s['font_weight'], (string) $val, false ) . '>' . esc_html( $name ) . '</option>';
		}
		$copts = '';
		foreach ( array( '' => __( 'Default (uppercase)', 'wee-builder' ), 'uppercase' => __( 'Uppercase', 'wee-builder' ), 'none' => __( 'As typed', 'wee-builder' ), 'capitalize' => __( 'Capitalize', 'wee-builder' ) ) as $val => $name ) {
			$copts .= '<option value="' . esc_attr( $val ) . '"' . selected( $s['text_case'], $val, false ) . '>' . esc_html( $name ) . '</option>';
		}
		$text  = self::field( 'font', __( 'Font', 'wee-builder' ), '<select name="ex[font]">' . $opts . '</select>', __( 'These are your global fonts. Change them in Options > Typography.', 'wee-builder' ) );
		$text .= self::field( 'font_size', __( 'Font size (px)', 'wee-builder' ), '<input type="number" min="8" max="40" step="1" name="ex[font_size]" value="' . esc_attr( (string) $s['font_size'] ) . '" class="small-text" placeholder="13">', __( 'Empty = default (13). The ruler numbers and flying letters scale from it.', 'wee-builder' ) );
		$text .= self::field( 'font_weight', __( 'Font weight', 'wee-builder' ), '<select name="ex[font_weight]">' . $wopts . '</select>' );
		$text .= self::field( 'letter_spacing', __( 'Letter spacing (hundredths of an em)', 'wee-builder' ), '<input type="number" min="-5" max="50" step="1" name="ex[letter_spacing]" value="' . esc_attr( (string) $s['letter_spacing'] ) . '" class="small-text" placeholder="8">', __( 'Empty = default (8 = 0.08em).', 'wee-builder' ) );
		$text .= self::field( 'text_case', __( 'Text case', 'wee-builder' ), '<select name="ex[text_case]">' . $copts . '</select>' );
		echo self::card( __( 'Text style', 'wee-builder' ), __( 'Leave everything on Default to follow the global typography. Applies to the rail names, ruler numbers, percent counter and flying text.', 'wee-builder' ), $text ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped

		// 2. Ruler.
		$ruler  = self::toggle( 'ruler', __( 'Show the ruler', 'wee-builder' ), true === $s['ruler'], __( 'Ticks from 0 to 100 that slide with the page, and a marker for where you are.', 'wee-builder' ) );
		$ruler .= self::field( 'side', __( 'Ruler position', 'wee-builder' ), '<select name="ex[side]"><option value="right"' . selected( $s['side'], 'right', false ) . '>' . esc_html__( 'Right side of the screen', 'wee-builder' ) . '</option><option value="left"' . selected( $s['side'], 'left', false ) . '>' . esc_html__( 'Left side of the screen', 'wee-builder' ) . '</option></select>', __( 'The section names, title and percent counter sit next to the ruler.', 'wee-builder' ) );
		$ruler .= '<div class="wee-ex-sub">';
		$ruler .= self::toggle( 'ruler_zoom', __( 'Zoom to a full-page overview on hover', 'wee-builder' ), true === $s['ruler_zoom'], __( 'Click to jump, drag to scrub through the page.', 'wee-builder' ) );
		$ruler .= self::toggle( 'hide_scrollbar', __( 'Hide the browser scrollbar', 'wee-builder' ), true === $s['hide_scrollbar'], __( 'The ruler replaces it.', 'wee-builder' ) );
		$ruler .= '</div>';
		echo self::card( __( 'Ruler effect', 'wee-builder' ), __( 'Needs the section rail to be on.', 'wee-builder' ), $ruler ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped

		// 3. Flying text.
		$fly = self::toggle( 'fly', __( 'Flying text', 'wee-builder' ), true === $s['fly'], __( 'Section names fly in letter by letter along a curve while you scroll. Off below 1024px and for visitors who prefer reduced motion.', 'wee-builder' ) );
		echo self::card( __( 'Flying text', 'wee-builder' ), __( 'Needs the section rail to be on.', 'wee-builder' ), $fly ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped

		// 4. Hero wordmark.
		$hero  = self::toggle( 'hero', __( 'Hero wordmark flight', 'wee-builder' ), true === $s['hero'], __( 'The big word at the top of the page flies to the top-right as the first rail title. Needs Flying text.', 'wee-builder' ) );
		$hero .= '<div class="wee-ex-sub">' . self::field( 'hero_anchor', __( 'Hero word anchor', 'wee-builder' ), '<input type="text" name="ex[hero_anchor]" value="' . esc_attr( (string) $s['hero_anchor'] ) . '">', __( 'The CSS ID of the big word on the page (for example wordmark).', 'wee-builder' ) ) . '</div>';
		echo self::card( __( 'Hero wordmark', 'wee-builder' ), __( 'Needs the section rail and Flying text to be on.', 'wee-builder' ), $hero ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped

		echo '</div><div class="wee-ex-panel" data-wee-ex-panel="intro" hidden>';

		// 5. Intro loader (moved from Options > Layout).
		$intro  = self::toggle( 'intro_loader', __( 'Show the intro loader', 'wee-builder' ), true === $s['intro_loader'], __( 'A full-screen title that fades in and out when the site opens. It uses the site colors and heading font.', 'wee-builder' ) );
		$intro .= '<div class="wee-ex-sub">';
		$intro .= self::field( 'intro_text', __( 'Intro words', 'wee-builder' ), '<input type="text" name="ex[intro_text]" value="' . esc_attr( (string) $s['intro_text'] ) . '" class="regular-text" placeholder="' . esc_attr( get_bloginfo( 'name' ) ) . '">', __( 'Leave empty to use the site title.', 'wee-builder' ) );
		$intro .= self::field( 'intro_ms', __( 'Time on screen (ms)', 'wee-builder' ), '<input type="number" min="300" max="4000" step="100" name="ex[intro_ms]" value="' . esc_attr( (string) $s['intro_ms'] ) . '" class="small-text">', __( 'From 300 to 4000.', 'wee-builder' ) );
		$intro .= self::field( 'intro_color', __( 'Intro text color', 'wee-builder' ), '<input type="text" class="wee-ex-color" name="ex[intro_color]" value="' . esc_attr( (string) $s['intro_color'] ) . '">', __( 'Color of the intro text. Leave empty to use the site text color.', 'wee-builder' ) );
		$intro .= self::field( 'intro_bg', __( 'Intro background color', 'wee-builder' ), '<input type="text" class="wee-ex-color" name="ex[intro_bg]" value="' . esc_attr( (string) $s['intro_bg'] ) . '">', __( 'Color behind the intro text. Leave empty to use the site background color.', 'wee-builder' ) );
		$intro .= self::toggle( 'intro_once', __( 'Show once per visit', 'wee-builder' ), true === $s['intro_once'], __( 'Skip it when the visitor opens more pages in the same visit.', 'wee-builder' ) );
		$intro .= '</div>';
		echo self::card( __( 'Intro Loader', 'wee-builder' ), __( 'The title that shows for a moment when the website opens.', 'wee-builder' ), $intro ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped

		echo '</div><div class="wee-ex-panel" data-wee-ex-panel="counter" hidden>';

		// 6. Counter (shortcode [weelloow_counter]).
		$ctr  = '<p><code>[weelloow_counter]</code> ' . esc_html__( 'places this counter anywhere in a page or post. Every value below can be overridden in the shortcode, for example', 'wee-builder' ) . ' <code>[weelloow_counter before="Over" after="happy clients" start="5000" rate="2" number_color="#ffffff" number_bg="#8267f6"]</code></p>';
		$ctr .= self::field( 'counter_before', __( 'Text before the counter', 'wee-builder' ), '<input type="text" name="ex[counter_before]" value="' . esc_attr( (string) $s['counter_before'] ) . '" class="regular-text" placeholder="Over">' );
		$ctr .= self::field( 'counter_after', __( 'Text after the counter', 'wee-builder' ), '<input type="text" name="ex[counter_after]" value="' . esc_attr( (string) $s['counter_after'] ) . '" class="regular-text" placeholder="popups served... and counting!">' );
		$ctr .= self::field( 'counter_start', __( 'Number', 'wee-builder' ), '<input type="number" min="0" max="1000000000000" step="1" name="ex[counter_start]" value="' . esc_attr( (string) $s['counter_start'] ) . '" class="regular-text">', __( 'The number the counter shows (and starts ticking from).', 'wee-builder' ) );
		$ctr .= self::field( 'counter_ms', __( 'Count-up time (ms)', 'wee-builder' ), '<input type="number" min="0" max="20000" step="100" name="ex[counter_ms]" value="' . esc_attr( (string) $s['counter_ms'] ) . '" class="small-text">', __( 'How long the number takes to count up from 0 when it scrolls into view. 0 = no count-up.', 'wee-builder' ) );
		$ctr .= self::field( 'counter_rate', __( 'Count speed (numbers added per second)', 'wee-builder' ), '<input type="number" min="0" max="100000" step="1" name="ex[counter_rate]" value="' . esc_attr( (string) $s['counter_rate'] ) . '" class="small-text">', __( 'After the count-up the number keeps growing at this speed. 0 = it stops.', 'wee-builder' ) );
		$ctr .= self::toggle( 'counter_sep', __( 'Thousands separator', 'wee-builder' ), true === $s['counter_sep'], __( 'Shows 35,018,537,135 instead of 35018537135.', 'wee-builder' ) );
		$ctr .= self::field( 'counter_color', __( 'Text color', 'wee-builder' ), '<input type="text" class="wee-ex-color" name="ex[counter_color]" value="' . esc_attr( (string) $s['counter_color'] ) . '">', __( 'Color of the text before and after. Leave empty to use the surrounding text color.', 'wee-builder' ) );
		$ctr .= self::field( 'counter_number_color', __( 'Number color', 'wee-builder' ), '<input type="text" class="wee-ex-color" name="ex[counter_number_color]" value="' . esc_attr( (string) $s['counter_number_color'] ) . '">' );
		$ctr .= self::field( 'counter_number_bg', __( 'Number background color', 'wee-builder' ), '<input type="text" class="wee-ex-color" name="ex[counter_number_bg]" value="' . esc_attr( (string) $s['counter_number_bg'] ) . '">', __( 'Leave empty for no box behind the number.', 'wee-builder' ) );
		echo self::card( __( 'Counter', 'wee-builder' ), __( 'A number that counts up and keeps growing, with your own text before and after it.', 'wee-builder' ), $ctr ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped

		echo '</div>';
		echo '<script>(function(){var T=document.querySelectorAll("[data-wee-ex-tab]"),P=document.querySelectorAll("[data-wee-ex-panel]");var MAP={rail:"section-rail",intro:"intro-loader",counter:"counter"},cur="rail",subs=[],subIdx=0,showSub=null;function slug(t){return t.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"")}function setHash(){var h="#"+MAP[cur];if(cur==="rail"&&subIdx>0&&subs[subIdx])h+="/"+subs[subIdx];if(location.hash!==h){try{history.replaceState(null,"",h)}catch(e){location.hash=h}}}function go(k,keep){cur=k;T.forEach(function(t){var on=t.getAttribute("data-wee-ex-tab")===k;t.classList.toggle("nav-tab-active",on);t.setAttribute("aria-selected",on?"true":"false")});P.forEach(function(p){p.hidden=p.getAttribute("data-wee-ex-panel")!==k});try{sessionStorage.setItem("weeExTab",k)}catch(e){}if(!keep)setHash()}T.forEach(function(t){t.addEventListener("click",function(e){e.preventDefault();go(t.getAttribute("data-wee-ex-tab"))})});(function(){var panel=document.querySelector("[data-wee-ex-panel=rail]"),cards=panel.querySelectorAll(".wee-ex-card");if(cards.length<2)return;var bar=document.createElement("div");bar.className="wee-ex-subtabs";bar.setAttribute("role","tablist");showSub=function(i,keep){subIdx=i;bar.querySelectorAll("button").forEach(function(a,n){a.classList.toggle("button-primary",n===i);a.setAttribute("aria-selected",n===i?"true":"false")});cards.forEach(function(c,n){c.hidden=n!==i});try{sessionStorage.setItem("weeExSub",i)}catch(e){}if(!keep)setHash()};cards.forEach(function(c,i){var name=i===0?"General":c.querySelector("h2").textContent;subs[i]=i===0?"general":slug(name);var a=document.createElement("button");a.type="button";a.className="button";a.setAttribute("role","tab");a.textContent=name;a.addEventListener("click",function(e){e.preventDefault();showSub(i)});bar.appendChild(a)});panel.insertBefore(bar,panel.firstChild)})();function fromHash(){var h=location.hash.replace(/^#/,"").split("/"),k=null,i;for(i in MAP){if(MAP[i]===h[0])k=i}if(!k)return false;go(k,true);if(k==="rail"&&showSub){var n=h[1]?subs.indexOf(h[1]):0;showSub(n<0?0:n,true)}return true}if(!fromHash()){var k="rail",n=0;try{k=sessionStorage.getItem("weeExTab")||"rail";n=parseInt(sessionStorage.getItem("weeExSub"),10)||0}catch(e){}if(!MAP[k])k="rail";go(k,true);if(showSub)showSub(n<subs.length?n:0,true);setHash()}window.addEventListener("hashchange",fromHash);})();</script>';

		echo '<p><button type="submit" class="button button-primary button-large">' . esc_html__( 'Save changes', 'wee-builder' ) . '</button> <button type="submit" name="wee_extras_reset" value="1" class="button" onclick="return confirm(this.getAttribute(\'data-c\'))" data-c="' . esc_attr__( 'Reset every Extras setting to its default?', 'wee-builder' ) . '">' . esc_html__( 'Reset to defaults', 'wee-builder' ) . '</button></p></form></div>';
	}
}
