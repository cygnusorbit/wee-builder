<?php
/**
 * Environment requirements. Must remain PHP 7.4 parseable and free of
 * WordPress function calls.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder;

class Requirements {

	const MIN_PHP = '8.1';
	const MIN_WP  = '7.0';

	/**
	 * Check the environment.
	 *
	 * @param string $php_version Running PHP version.
	 * @param string $wp_version  Running WordPress version.
	 * @return string[] Error messages; empty when requirements are met.
	 */
	public static function check( string $php_version, string $wp_version ): array {
		$errors = array();

		// Treat pre-release builds (7.0-RC1, 7.1-beta2, 7.0-alpha-12345) as their release.
		$wp_version = preg_replace( '/-.*$/', '', $wp_version );

		if ( version_compare( $php_version, self::MIN_PHP, '<' ) ) {
			$errors[] = sprintf(
				'Wee-Builder requires PHP %1$s or higher. You are running PHP %2$s.',
				self::MIN_PHP,
				$php_version
			);
		}

		if ( version_compare( $wp_version, self::MIN_WP, '<' ) ) {
			$errors[] = sprintf(
				'Wee-Builder requires WordPress %1$s or higher. You are running WordPress %2$s.',
				self::MIN_WP,
				$wp_version
			);
		}

		return $errors;
	}
}
