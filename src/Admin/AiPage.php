<?php
/**
 * Settings > AI: the API key and model used by the "Improve" button.
 * The key is write-only: it is never printed back (a blank field keeps it).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Admin;

use WeeBuilder\Ai\Improver;

defined( 'ABSPATH' ) || exit;

final class AiPage {

	public const SLUG = 'weelloow-ai';

	private static bool $hooked = false;

	public static function hooks(): void {
		if ( self::$hooked ) {
			return;
		}

		self::$hooked = true;
		add_filter( 'wee_builder_admin_pages', array( self::class, 'shell_pages' ) );
		add_action( 'admin_post_wee_ai_save', array( self::class, 'handle_save' ) );
		// wee-patch-333: one-click connection for AI assistants.
		add_action( 'admin_post_wee_ai_connect', array( self::class, 'handle_connect' ) );
		add_action( 'admin_post_wee_ai_revoke', array( self::class, 'handle_revoke' ) );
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
			'title'      => __( 'AI & MCP', 'wee-builder' ),
			'capability' => 'manage_options',
			'callback'   => array( self::class, 'render' ),
			'group'      => 'primary',
			'order'      => 40,
			'icon'       => 'dashicons-lightbulb',
		);

		return $pages;
	}

	public static function handle_save(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Sorry, you are not allowed to do that.', 'wee-builder' ), '', array( 'response' => 403 ) );
		}

		check_admin_referer( 'wee_ai_save' );

		// wee-patch-335: AI settings and MCP settings are separate tabs.
		$tab   = isset( $_POST['wee_ai_tab'] ) && 'mcp' === $_POST['wee_ai_tab'] ? 'mcp' : 'ai';
		$key   = isset( $_POST['wee_ai_key'] ) && is_string( $_POST['wee_ai_key'] ) ? trim( sanitize_text_field( wp_unslash( $_POST['wee_ai_key'] ) ) ) : '';
		$model = isset( $_POST['wee_ai_model'] ) && is_string( $_POST['wee_ai_model'] ) ? trim( sanitize_text_field( wp_unslash( $_POST['wee_ai_model'] ) ) ) : '';
		$clear = isset( $_POST['wee_ai_clear'] ) && '1' === $_POST['wee_ai_clear'];

		if ( 'ai' === $tab && $clear ) {
			delete_option( Improver::OPTION_KEY );
		} elseif ( 'ai' === $tab && '' !== $key ) {
			update_option( Improver::OPTION_KEY, $key, false );
		}

		// wee-patch-332: the AI access switch (MCP abilities).
		if ( 'mcp' === $tab && isset( $_POST['wee_ai_access'] ) ) {
			update_option( \WeeBuilder\Abilities\Guard::OPTION, '1' === $_POST['wee_ai_access'] ? '1' : '0', false );
		}

		if ( 'ai' === $tab ) {
			update_option( Improver::OPTION_MODEL, 1 === preg_match( '/^[A-Za-z0-9._-]{3,64}$/', $model ) ? $model : Improver::DEFAULT_MODEL, false );
		}

		wp_safe_redirect( add_query_arg( 'wee_notice', 'saved', admin_url( 'admin.php?page=' . self::SLUG . '&tab=' . $tab ) ) );

		if ( ! defined( 'WEE_BUILDER_TESTING' ) ) {
			exit;
		}
	}

	public const CONNECT_USER = 'claude-mcp';

	/**
	 * Create (or reuse) the dedicated AI user and issue a new application
	 * password. The password is shown once, on the next screen.
	 */
	public static function handle_connect(): void {
		if ( ! current_user_can( 'manage_options' ) || ! current_user_can( 'create_users' ) ) {
			wp_die( esc_html__( 'Sorry, you are not allowed to do that.', 'wee-builder' ), '', array( 'response' => 403 ) );
		}

		check_admin_referer( 'wee_ai_connect' );

		$back = admin_url( 'admin.php?page=' . self::SLUG . '&tab=mcp' );

		if ( ! class_exists( 'WP_Application_Passwords' ) || ! wp_is_application_passwords_available() ) {
			wp_safe_redirect( add_query_arg( 'wee_notice', 'noapppw', $back ) );
			self::maybe_exit();
			return;
		}

		$admin = isset( $_POST['wee_ai_admin'] ) && '1' === $_POST['wee_ai_admin'];
		$role  = $admin ? 'administrator' : 'editor';
		$user  = get_user_by( 'login', self::CONNECT_USER );

		if ( $user ) {
			// Keep the role in step with the switch.
			if ( ! in_array( $role, (array) $user->roles, true ) ) {
				$user->set_role( $role );
			}
			$user_id = (int) $user->ID;
		} else {
			$host    = (string) wp_parse_url( home_url(), PHP_URL_HOST );
			$user_id = wp_insert_user(
				array(
					'user_login'   => self::CONNECT_USER,
					'user_pass'    => wp_generate_password( 32, true, true ),
					'user_email'   => self::CONNECT_USER . '@' . ( false !== strpos( $host, '.' ) ? $host : 'localhost.invalid' ),
					'display_name' => 'Claude MCP',
					'role'         => $role,
				)
			);
		}

		if ( is_wp_error( $user_id ) || ! is_int( $user_id ) || $user_id < 1 ) {
			wp_safe_redirect( add_query_arg( 'wee_notice', 'nouser', $back ) );
			self::maybe_exit();
			return;
		}

		$created = \WP_Application_Passwords::create_new_application_password(
			$user_id,
			array( 'name' => 'Claude MCP ' . wp_date( 'Y-m-d H:i' ) )
		);

		if ( is_wp_error( $created ) ) {
			wp_safe_redirect( add_query_arg( 'wee_notice', 'noapppw', $back ) );
			self::maybe_exit();
			return;
		}

		set_transient( 'wee_ai_conn_' . get_current_user_id(), array( 'login' => self::CONNECT_USER, 'pw' => (string) $created[0] ), 120 );
		wp_safe_redirect( add_query_arg( 'wee_notice', 'connected', $back ) );
		self::maybe_exit();
	}

	/**
	 * Remove every application password of the AI user.
	 */
	public static function handle_revoke(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Sorry, you are not allowed to do that.', 'wee-builder' ), '', array( 'response' => 403 ) );
		}

		check_admin_referer( 'wee_ai_revoke' );

		$user = get_user_by( 'login', self::CONNECT_USER );
		if ( $user && class_exists( 'WP_Application_Passwords' ) ) {
			\WP_Application_Passwords::delete_all_application_passwords( (int) $user->ID );
		}

		wp_safe_redirect( add_query_arg( 'wee_notice', 'revoked', admin_url( 'admin.php?page=' . self::SLUG . '&tab=mcp' ) ) );
		self::maybe_exit();
	}

	private static function maybe_exit(): void {
		if ( ! defined( 'WEE_BUILDER_TESTING' ) ) {
			exit;
		}
	}

	/**
	 * The "Connect an AI assistant" card.
	 */
	private static function render_connect(): void {
		$endpoint = rest_url( 'mcp/mcp-adapter-default-server' );
		$user     = get_user_by( 'login', self::CONNECT_USER );
		$shown    = get_transient( 'wee_ai_conn_' . get_current_user_id() );
		$notice   = isset( $_GET['wee_notice'] ) && is_string( $_GET['wee_notice'] ) ? sanitize_key( wp_unslash( $_GET['wee_notice'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
		$ready    = class_exists( 'WP_Application_Passwords' ) && function_exists( 'wp_is_application_passwords_available' ) && wp_is_application_passwords_available();

		echo '<section class="wee-adm-card"><h2>' . esc_html__( 'Connect an AI assistant', 'wee-builder' ) . '</h2>';

		if ( ! function_exists( 'wp_register_ability' ) || ! class_exists( '\WP\MCP\Core\McpAdapter' ) ) {
			echo '<div class="notice notice-warning inline"><p>' . esc_html__( 'The MCP Adapter plugin is not active. Install and activate "MCP Adapter" (Plugins > Add Plugin) first.', 'wee-builder' ) . '</p></div>';
		}

		if ( 'noapppw' === $notice || ! $ready ) {
			echo '<div class="notice notice-error inline"><p>' . esc_html__( 'Application passwords are switched off on this site (an option, a security plugin, or a site without HTTPS). Turn them on first.', 'wee-builder' ) . '</p></div>';
		} elseif ( 'nouser' === $notice ) {
			echo '<div class="notice notice-error inline"><p>' . esc_html__( 'The assistant user could not be created.', 'wee-builder' ) . '</p></div>';
		} elseif ( 'revoked' === $notice ) {
			echo '<div class="notice notice-success inline"><p>' . esc_html__( 'Connection removed. The assistant can no longer sign in.', 'wee-builder' ) . '</p></div>';
		}

		echo '<p>' . esc_html__( 'Creates a separate user for the assistant (so you can always see and stop what it does) and a password only for that user. The password is shown once.', 'wee-builder' ) . '</p>';
		echo '<p><label>' . esc_html__( 'Endpoint', 'wee-builder' ) . '<br><input type="text" readonly class="large-text code" value="' . esc_attr( $endpoint ) . '" onfocus="this.select()"></label></p>';

		if ( is_array( $shown ) && ! empty( $shown['pw'] ) ) {
			delete_transient( 'wee_ai_conn_' . get_current_user_id() );
			$basic   = base64_encode( $shown['login'] . ':' . $shown['pw'] ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions
			$cli     = 'claude mcp add --transport http weelloow ' . $endpoint . ' --header "Authorization: Basic ' . $basic . '"';
			$desktop = wp_json_encode(
				array(
					'mcpServers' => array(
						'weelloow' => array(
							'command' => 'npx',
							'args'    => array( '-y', 'mcp-remote', $endpoint, '--header', 'Authorization: Basic ' . $basic ),
						),
					),
				),
				JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES
			);

			$gemini_cli  = 'gemini mcp add --transport http --header "Authorization: Basic ' . $basic . '" weelloow ' . $endpoint;
			$gemini_json = wp_json_encode(
				array(
					'mcpServers' => array(
						'weelloow' => array(
							'httpUrl' => $endpoint,
							'headers' => array( 'Authorization' => 'Basic ' . $basic ),
						),
					),
				),
				JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES
			);

			echo '<div class="notice notice-success inline"><p><strong>' . esc_html__( 'Connection created. Copy it now: it is not shown again.', 'wee-builder' ) . '</strong></p></div>';
			$panels = array(
				'claude-code'    => array( __( 'Claude Code', 'wee-builder' ), array( array( __( 'Run in a terminal', 'wee-builder' ), $cli, 3 ) ) ),
				'claude-desktop' => array( __( 'Claude Desktop', 'wee-builder' ), array( array( __( 'Paste into claude_desktop_config.json', 'wee-builder' ), (string) $desktop, 10 ) ) ),
				'gemini'         => array(
					__( 'Gemini CLI', 'wee-builder' ),
					array(
						array( __( 'Run in a terminal', 'wee-builder' ), $gemini_cli, 3 ),
						array( __( 'Or paste into ~/.gemini/settings.json', 'wee-builder' ), (string) $gemini_json, 9 ),
					),
				),
			);

			echo '<style>.wee-ai-ct{display:flex;gap:4px;border-bottom:1px solid #dcdcde;margin:0 0 12px}.wee-ai-ct button{background:none;border:0;border-bottom:2px solid transparent;padding:8px 14px;font-size:14px;cursor:pointer;color:#3c434a}.wee-ai-ct button[aria-selected=true]{color:#2271b1;border-bottom-color:#2271b1;font-weight:600}.wee-ai-cp[hidden]{display:none}</style>';
			echo '<div class="wee-ai-ct" role="tablist">';
			$first = true;
			foreach ( $panels as $key => $panel ) {
				echo '<button type="button" role="tab" aria-selected="' . ( $first ? 'true' : 'false' ) . '" data-t="' . esc_attr( $key ) . '" onclick="var w=this.closest(\'.wee-adm-card\');w.querySelectorAll(\'.wee-ai-ct button\').forEach(function(b){b.setAttribute(\'aria-selected\',b===this?\'true\':\'false\')},this);w.querySelectorAll(\'.wee-ai-cp\').forEach(function(p){p.hidden=p.getAttribute(\'data-p\')!==\'' . esc_js( $key ) . '\'})">' . esc_html( $panel[0] ) . '</button>';
				$first = false;
			}
			echo '</div>';
			$first = true;
			foreach ( $panels as $key => $panel ) {
				echo '<div class="wee-ai-cp" data-p="' . esc_attr( $key ) . '"' . ( $first ? '' : ' hidden' ) . '>';
				foreach ( $panel[1] as $box ) {
					echo '<p><strong>' . esc_html( $box[0] ) . '</strong><br><textarea readonly rows="' . (int) $box[2] . '" class="large-text code" onfocus="this.select()">' . esc_textarea( $box[1] ) . '</textarea></p>';
				}
				echo '</div>';
				$first = false;
			}
		}

		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
		wp_nonce_field( 'wee_ai_connect' );
		echo '<input type="hidden" name="action" value="wee_ai_connect">';
		$is_admin = $user && in_array( 'administrator', (array) $user->roles, true );
		echo '<p><input type="hidden" name="wee_ai_admin" id="wee_ai_admin" value="' . ( $is_admin ? '1' : '0' ) . '"><button type="button" class="wee-ai-sw" role="switch" aria-checked="' . ( $is_admin ? 'true' : 'false' ) . '" aria-label="' . esc_attr__( 'Allow theme options and Theme Builder', 'wee-builder' ) . '" onclick="var o=this.getAttribute(\'aria-checked\')!==\'true\';this.setAttribute(\'aria-checked\',o?\'true\':\'false\');document.getElementById(\'wee_ai_admin\').value=o?\'1\':\'0\'"><span></span></button> ' . esc_html__( 'Allow theme options and Theme Builder (gives the assistant the Administrator role). Off = Editor: pages, templates, menus and design tokens only.', 'wee-builder' ) . '</p>';
		echo '<p><button type="submit" class="button button-primary"' . ( $ready ? '' : ' disabled' ) . '>' . esc_html( $user ? __( 'Create a new password', 'wee-builder' ) : __( 'Create connection', 'wee-builder' ) ) . '</button></p></form>';

		if ( $user ) {
			$count = class_exists( 'WP_Application_Passwords' ) ? count( \WP_Application_Passwords::get_user_application_passwords( (int) $user->ID ) ) : 0;
			echo '<p>' . esc_html( sprintf( /* translators: 1: user, 2: role, 3: count */ __( 'Assistant user: %1$s (%2$s). Passwords: %3$d.', 'wee-builder' ), $user->user_login, implode( ', ', (array) $user->roles ), $count ) ) . '</p>';
			if ( $count > 0 ) {
				echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '">';
				wp_nonce_field( 'wee_ai_revoke' );
				echo '<input type="hidden" name="action" value="wee_ai_revoke"><button type="submit" class="button">' . esc_html__( 'Remove all passwords (disconnect)', 'wee-builder' ) . '</button></form>';
			}
		}

		echo '</section>';
	}

	public static function render(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'Sorry, you are not allowed to access this page.', 'wee-builder' ), '', array( 'response' => 403 ) );
		}

		$saved = isset( $_GET['wee_notice'] ) && 'saved' === $_GET['wee_notice']; // phpcs:ignore WordPress.Security.NonceVerification

		echo '<div class="wrap wee-adm-wrap wee-ai-wrap"><h1>' . esc_html__( 'AI & MCP', 'wee-builder' ) . '</h1>';

		if ( $saved ) {
			echo '<div class="notice notice-success is-dismissible"><p>' . esc_html__( 'Saved.', 'wee-builder' ) . '</p></div>';
		}

		$tab  = isset( $_GET['tab'] ) && 'mcp' === $_GET['tab'] ? 'mcp' : 'ai'; // phpcs:ignore WordPress.Security.NonceVerification
		$base = admin_url( 'admin.php?page=' . self::SLUG );
		echo '<nav class="nav-tab-wrapper" aria-label="' . esc_attr__( 'AI and MCP settings', 'wee-builder' ) . '">';
		echo '<a class="nav-tab' . ( 'ai' === $tab ? ' nav-tab-active' : '' ) . '" href="' . esc_url( $base . '&tab=ai' ) . '">' . esc_html__( 'AI Settings', 'wee-builder' ) . '</a>';
		echo '<a class="nav-tab' . ( 'mcp' === $tab ? ' nav-tab-active' : '' ) . '" href="' . esc_url( $base . '&tab=mcp' ) . '">' . esc_html__( 'MCP Settings', 'wee-builder' ) . '</a></nav>';
		echo '<style>.wee-ai-sw{position:relative;width:40px;height:22px;border:0;border-radius:11px;background:#8c8f94;cursor:pointer;padding:0;vertical-align:middle}.wee-ai-sw[aria-checked=true]{background:#2271b1}.wee-ai-sw span{position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .15s}.wee-ai-sw[aria-checked=true] span{transform:translateX(18px)}.wee-ai-wrap .nav-tab-wrapper{margin:0 0 16px}.wee-ai-wrap .wee-adm-card{margin:0 0 16px}.wee-ai-wrap .wee-adm-card h2{margin:0 0 8px}.wee-ai-wrap .wee-adm-card p{margin:0 0 12px}.wee-ai-wrap .wee-adm-card p:last-child{margin-bottom:0}.wee-ai-wrap .wee-adm-card .notice.inline{margin:0 0 12px}.wee-ai-wrap .wee-adm-card textarea.code{margin-top:4px}.wee-ai-wrap .wee-adm-card table{margin-top:4px}.wee-ai-wrap .wee-adm-card form+p{margin-top:12px}.wee-ai-sw{margin-right:10px;flex:none}</style>'; // wee-patch-336: spacing

		if ( 'ai' === $tab ) {
		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '"><section class="wee-adm-card">';
		wp_nonce_field( 'wee_ai_save' );
		echo '<input type="hidden" name="action" value="wee_ai_save"><input type="hidden" name="wee_ai_tab" value="ai">';
		echo '<h2>' . esc_html__( 'Improve button', 'wee-builder' ) . '</h2><p>' . esc_html__( 'The Improve button in the editor sends the text of that field to the Anthropic API to fix and polish it. The key stays on this server.', 'wee-builder' ) . '</p>';
		echo '<p><label>' . esc_html__( 'Anthropic API key', 'wee-builder' ) . '<br><input type="password" name="wee_ai_key" class="regular-text" autocomplete="off" placeholder="' . esc_attr( '' !== Improver::key() ? __( 'A key is saved. Leave blank to keep it.', 'wee-builder' ) : 'sk-ant-...' ) . '"></label></p>';
		echo '<p><label>' . esc_html__( 'Model', 'wee-builder' ) . '<br><input type="text" name="wee_ai_model" class="regular-text" value="' . esc_attr( Improver::model() ) . '"></label></p>';
		// wee-patch-153: slide toggle instead of a checkbox.
		echo '<p><input type="hidden" name="wee_ai_clear" id="wee_ai_clear" value="0"><button type="button" class="wee-ai-sw" role="switch" aria-checked="false" aria-label="' . esc_attr__( 'Remove the saved key', 'wee-builder' ) . '" onclick="var o=this.getAttribute(\'aria-checked\')!==\'true\';this.setAttribute(\'aria-checked\',o?\'true\':\'false\');document.getElementById(\'wee_ai_clear\').value=o?\'1\':\'0\'"><span></span></button> ' . esc_html__( 'Remove the saved key', 'wee-builder' ) . '</p>';
		echo '<p><button type="submit" class="button button-primary">' . esc_html__( 'Save', 'wee-builder' ) . '</button></p>';
		echo '</section></form>';
		} else {
		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '"><section class="wee-adm-card">';
		wp_nonce_field( 'wee_ai_save' );
		echo '<input type="hidden" name="action" value="wee_ai_save"><input type="hidden" name="wee_ai_tab" value="mcp">';
		// wee-patch-332: let AI assistants (MCP) use this site, with an activity log.
		$weeb_on = \WeeBuilder\Abilities\Guard::enabled();
		echo '<h2>' . esc_html__( 'AI assistants (MCP)', 'wee-builder' ) . '</h2><p>' . esc_html__( 'Lets an AI assistant that you connect (through the MCP Adapter plugin) read and change pages, templates, styles and options. It can only do what its WordPress user is allowed to do. It cannot publish pages, edit code, or touch plugins or users. Turn this off to hide all abilities.', 'wee-builder' ) . '</p>';
		echo '<p><input type="hidden" name="wee_ai_access" id="wee_ai_access" value="' . ( $weeb_on ? '1' : '0' ) . '"><button type="button" class="wee-ai-sw" role="switch" aria-checked="' . ( $weeb_on ? 'true' : 'false' ) . '" aria-label="' . esc_attr__( 'Let AI assistants use this site', 'wee-builder' ) . '" onclick="var o=this.getAttribute(\'aria-checked\')!==\'true\';this.setAttribute(\'aria-checked\',o?\'true\':\'false\');document.getElementById(\'wee_ai_access\').value=o?\'1\':\'0\'"><span></span></button> ' . esc_html__( 'Let AI assistants use this site', 'wee-builder' ) . '</p>';
		echo '<p><button type="submit" class="button button-primary">' . esc_html__( 'Save', 'wee-builder' ) . '</button></p>';
		echo '</section></form>';

		self::render_connect();

		$weeb_log = \WeeBuilder\Abilities\Guard::entries( 20 );
		echo '<section class="wee-adm-card"><h2>' . esc_html__( 'Recent AI activity', 'wee-builder' ) . '</h2>';
		if ( array() === $weeb_log ) {
			echo '<p>' . esc_html__( 'No changes made by an AI assistant yet.', 'wee-builder' ) . '</p>';
		} else {
			echo '<table class="widefat striped"><thead><tr><th>' . esc_html__( 'When', 'wee-builder' ) . '</th><th>' . esc_html__( 'User', 'wee-builder' ) . '</th><th>' . esc_html__( 'Ability', 'wee-builder' ) . '</th><th>' . esc_html__( 'Result', 'wee-builder' ) . '</th><th>' . esc_html__( 'Details', 'wee-builder' ) . '</th></tr></thead><tbody>';
			foreach ( $weeb_log as $weeb_row ) {
				$weeb_user = get_userdata( (int) ( $weeb_row['user'] ?? 0 ) );
				echo '<tr><td>' . esc_html( wp_date( 'Y-m-d H:i', (int) ( $weeb_row['t'] ?? 0 ) ) ) . '</td><td>' . esc_html( $weeb_user ? $weeb_user->user_login : '-' ) . '</td><td>' . esc_html( (string) ( $weeb_row['ability'] ?? '' ) ) . '</td><td>' . esc_html( ! empty( $weeb_row['ok'] ) ? __( 'Done', 'wee-builder' ) : (string) ( $weeb_row['error'] ?? __( 'Refused', 'wee-builder' ) ) ) . '</td><td>' . esc_html( (string) ( $weeb_row['summary'] ?? '' ) ) . '</td></tr>';
			}
			echo '</tbody></table>';
		}
		echo '</section>';
		}
		echo '</div>';
	}
}
