<?php
/**
 * User Login element (Avada parity, patch 296): the WordPress login, registration or
 * lost-password form on any page. Alignment, field layout, labels, placeholders,
 * "Remember me" and background come from WeellooW Options > Builder Elements > User Login.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

defined( 'ABSPATH' ) || exit;

final class UserLogin extends WidgetBase {

	public function type(): string {
		return 'user-login';
	}

	public function label(): string {
		return __( 'User Login', 'wee-builder' );
	}

	/** wee-patch-1464: compact panel groups, short labels and choices. */
	public function schema(): array {
		return self::panel_apply(
			$this->raw_schema(),
			array(
				__( 'Form', 'wee-builder' ) => array(
					'form' => array( 1, '' ),
					'heading' => array( 1, '' ),
					'redirect' => array( 1, __( 'Redirect to', 'wee-builder' ) ),
					'links' => array( 1, __( 'Account links', 'wee-builder' ) ),
				),
				__( 'Layout', 'wee-builder' ) => array(
					'align' => array( 1, '' ),
					'layout' => array( 1, __( 'Fields', 'wee-builder' ) ),
					'showLabels' => array( 2, __( 'Labels', 'wee-builder' ) ),
					'showPlaceholders' => array( 2, __( 'Placeholder', 'wee-builder' ) ),
					'showRemember' => array( 1, __( 'Remember me', 'wee-builder' ) ),
				),
			),
			array(
				'redirect' => __( 'Address after login.', 'wee-builder' ),
				'links' => __( 'Register and lost password.', 'wee-builder' ),
			),
			array(
				'align' => array(
					'textflow' => __( 'Text flow', 'wee-builder' ),
				),
			),
		);
	}

	protected function raw_schema(): array {
		return array(
			$this->f_select(
				'form',
				__( 'Form', 'wee-builder' ),
				array(
					'login'    => __( 'Login', 'wee-builder' ),
					'register' => __( 'Register', 'wee-builder' ),
					'lost'     => __( 'Lost password', 'wee-builder' ),
				),
				'login'
			),
			$this->f_text( 'heading', __( 'Heading', 'wee-builder' ), '' ),
			$this->f_text( 'redirect', __( 'Redirect after login (address)', 'wee-builder' ), '' ),
			$this->f_toggle( 'links', __( 'Show register / lost password links', 'wee-builder' ), true ),
			$this->f_select( 'align', __( 'Text align', 'wee-builder' ), array( 'center' => __( 'Center', 'wee-builder' ), 'textflow' => __( 'Text Flow', 'wee-builder' ) ), 'center' ),
			$this->f_select( 'layout', __( 'Field layout', 'wee-builder' ), array( 'stacked' => __( 'Stacked', 'wee-builder' ), 'floated' => __( 'Floated', 'wee-builder' ) ), 'stacked' ),
			$this->f_toggle( 'showLabels', __( 'Show labels', 'wee-builder' ), false ),
			$this->f_toggle( 'showPlaceholders', __( 'Show placeholders', 'wee-builder' ), true ),
			$this->f_toggle( 'showRemember', __( 'Show "Remember me"', 'wee-builder' ), false ),
		);
	}

	public function render( array $node, string $children_html ): string {
		$align   = $this->pick( $node, 'align', array( 'center', 'textflow' ) );
		$layout  = $this->pick( $node, 'layout', array( 'stacked', 'floated' ) );
		$class   = 'wee-user-login wee-user-login--' . $align . ' wee-user-login--' . $layout;
		$heading = $this->string( $node, 'heading' );
		$head    = '' !== $heading ? '<h3 class="wee-user-login__heading">' . esc_html( $heading ) . '</h3>' : '';

		if ( is_user_logged_in() ) {
			$user = wp_get_current_user();

			/* translators: %s: display name */
			return '<div class="' . $class . '">' . $head . '<p class="wee-user-login__in">' . esc_html( sprintf( __( 'You are signed in as %s.', 'wee-builder' ), $user->display_name ) ) . ' <a href="' . esc_url( wp_logout_url( get_permalink() ? get_permalink() : home_url( '/' ) ) ) . '">' . esc_html__( 'Log out', 'wee-builder' ) . '</a></p></div>';
		}

		$form     = $this->pick( $node, 'form', array( 'login', 'register', 'lost' ) );
		$labels   = $this->flag( $node, 'showLabels' );
		$holders  = $this->flag( $node, 'showPlaceholders' );
		$id       = 'wee-ul-' . $this->node_id( $node );
		$redirect = wp_validate_redirect( $this->string( $node, 'redirect' ), get_permalink() ? get_permalink() : home_url( '/' ) );
		$field    = static function ( string $name, string $type, string $label, string $auto ) use ( $id, $labels, $holders ): string {
			return '<p class="wee-user-login__field">' . '<label for="' . $id . '-' . $name . '"' . ( $labels ? '' : ' class="wee-sr-only"' ) . '>' . esc_html( $label ) . '</label>'
				. '<input class="wee-user-login__input" type="' . $type . '" name="' . $name . '" id="' . $id . '-' . $name . '" autocomplete="' . $auto . '" required' . ( $holders ? ' placeholder="' . esc_attr( $label ) . '"' : '' ) . '></p>';
		};

		if ( 'register' === $form ) {
			if ( ! get_option( 'users_can_register' ) ) {
				return '<div class="' . $class . '">' . $head . '<p>' . esc_html__( 'Registration is currently closed.', 'wee-builder' ) . '</p></div>';
			}

			$action = site_url( 'wp-login.php?action=register', 'login_post' );
			$fields = $field( 'user_login', 'text', __( 'Username', 'wee-builder' ), 'username' ) . $field( 'user_email', 'email', __( 'Email', 'wee-builder' ), 'email' );
			$submit = __( 'Register', 'wee-builder' );
		} elseif ( 'lost' === $form ) {
			$action = site_url( 'wp-login.php?action=lostpassword', 'login_post' );
			$fields = $field( 'user_login', 'text', __( 'Username or Email', 'wee-builder' ), 'username' );
			$submit = __( 'Get New Password', 'wee-builder' );
		} else {
			$action = site_url( 'wp-login.php', 'login_post' );
			$fields = $field( 'log', 'text', __( 'Username or Email', 'wee-builder' ), 'username' ) . $field( 'pwd', 'password', __( 'Password', 'wee-builder' ), 'current-password' )
				. ( $this->flag( $node, 'showRemember' ) ? '<p class="wee-user-login__remember"><label><input type="checkbox" name="rememberme" value="forever"> ' . esc_html__( 'Remember me', 'wee-builder' ) . '</label></p>' : '' );
			$submit = __( 'Log In', 'wee-builder' );
		}

		$links = '';

		if ( $this->flag( $node, 'links' ) ) {
			$links .= 'login' !== $form ? '<a href="' . esc_url( wp_login_url( $redirect ) ) . '">' . esc_html__( 'Log in', 'wee-builder' ) . '</a>' : '';
			$links .= 'lost' !== $form ? '<a href="' . esc_url( wp_lostpassword_url( $redirect ) ) . '">' . esc_html__( 'Lost your password?', 'wee-builder' ) . '</a>' : '';
			$links .= 'register' !== $form && get_option( 'users_can_register' ) ? '<a href="' . esc_url( wp_registration_url() ) . '">' . esc_html__( 'Register', 'wee-builder' ) . '</a>' : '';
		}

		return '<div class="' . $class . '">' . $head
			. '<form class="wee-user-login__form" method="post" action="' . esc_url( $action ) . '">' . $fields
			. '<input type="hidden" name="redirect_to" value="' . esc_url( $redirect ) . '">'
			. '<p class="wee-user-login__submit"><button type="submit" name="wp-submit" class="wee-button wee-user-login__button">' . esc_html( $submit ) . '</button></p></form>'
			. ( '' !== $links ? '<p class="wee-user-login__links">' . $links . '</p>' : '' ) . '</div>';
	}
}
