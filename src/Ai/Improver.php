<?php
/**
 * "Improve" for rich text fields: sends the text to the Anthropic Messages
 * API (key and model from Settings > AI, never sent to the editor) and
 * returns the improved text, filtered through Support\RichText::kses().
 *
 * Another provider can answer instead: the `wee_builder_ai_improve_pre`
 * filter receives ( null, $text ) and may return the improved string.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Ai;

use WeeBuilder\Support\RichText;
use WP_Error;

defined( 'ABSPATH' ) || exit;

final class Improver {

	public const OPTION_KEY   = 'wee_builder_ai_key';
	public const OPTION_MODEL = 'wee_builder_ai_model';
	public const ENDPOINT     = 'https://api.anthropic.com/v1/messages';
	public const DEFAULT_MODEL = 'claude-haiku-5-5';
	public const MAX_CHARS    = 4000;

	public static function key(): string {
		$key = get_option( self::OPTION_KEY, '' );

		return is_string( $key ) ? trim( $key ) : '';
	}

	public static function model(): string {
		$model = get_option( self::OPTION_MODEL, self::DEFAULT_MODEL );
		$model = is_string( $model ) ? trim( $model ) : '';

		return 1 === preg_match( '/^[A-Za-z0-9._-]{3,64}$/', $model ) ? $model : self::DEFAULT_MODEL;
	}

	public static function configured(): bool {
		return '' !== self::key() || has_filter( 'wee_builder_ai_improve_pre' );
	}

	/**
	 * The instruction sent with the text.
	 */
	public static function prompt( string $text ): string {
		return "Improve the text below: fix spelling and grammar and make it clearer and more engaging without changing its meaning or length much.\n"
			. "Keep the same language and keep any inline HTML tags (b, i, u, s, sub, sup, a, br). Reply with the improved text only: no quotes, no explanation, no code fence.\n\n"
			. $text;
	}

	/**
	 * @return string|WP_Error The improved rich text.
	 */
	public static function improve( string $text ) {
		$text = trim( $text );

		if ( '' === $text ) {
			return new WP_Error( 'wee_ai_empty', __( 'Write some text first.', 'wee-builder' ), array( 'status' => 400 ) );
		}

		if ( strlen( $text ) > self::MAX_CHARS ) {
			return new WP_Error( 'wee_ai_too_long', __( 'The text is too long to improve at once.', 'wee-builder' ), array( 'status' => 413 ) );
		}

		$pre = apply_filters( 'wee_builder_ai_improve_pre', null, $text );

		if ( is_string( $pre ) && '' !== trim( $pre ) ) {
			return RichText::kses( trim( $pre ) );
		}

		$key = self::key();

		if ( '' === $key ) {
			return new WP_Error(
				'wee_ai_not_configured',
				__( 'Add an API key in Settings > AI to use Improve.', 'wee-builder' ),
				array(
					'status'      => 503,
					'settingsUrl' => admin_url( 'admin.php?page=weelloow-ai' ),
				)
			);
		}

		$response = wp_remote_post(
			self::ENDPOINT,
			array(
				'timeout' => 30,
				'headers' => array(
					'content-type'      => 'application/json',
					'x-api-key'         => $key,
					'anthropic-version' => '2023-06-01',
				),
				'body'    => wp_json_encode(
					array(
						'model'      => self::model(),
						'max_tokens' => 1024,
						'messages'   => array( array( 'role' => 'user', 'content' => self::prompt( $text ) ) ),
					)
				),
			)
		);

		if ( is_wp_error( $response ) ) {
			return new WP_Error( 'wee_ai_failed', __( 'The AI service could not be reached.', 'wee-builder' ), array( 'status' => 502 ) );
		}

		$code = (int) wp_remote_retrieve_response_code( $response );
		$data = json_decode( (string) wp_remote_retrieve_body( $response ), true );

		if ( 200 !== $code || ! is_array( $data ) ) {
			$msg = 401 === $code || 403 === $code ? __( 'The API key was refused. Check it in Settings > AI.', 'wee-builder' ) : __( 'The AI service returned an error.', 'wee-builder' );

			return new WP_Error( 'wee_ai_failed', $msg, array( 'status' => 502 ) );
		}

		$out = '';

		foreach ( isset( $data['content'] ) && is_array( $data['content'] ) ? $data['content'] : array() as $block ) {
			if ( is_array( $block ) && isset( $block['type'], $block['text'] ) && 'text' === $block['type'] && is_string( $block['text'] ) ) {
				$out .= $block['text'];
			}
		}

		$out = RichText::kses( trim( $out ) );

		return '' === $out ? new WP_Error( 'wee_ai_failed', __( 'The AI service sent no text.', 'wee-builder' ), array( 'status' => 502 ) ) : $out;
	}
}
