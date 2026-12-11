<?php
/**
 * Lets users who can edit the theme upload font files (WOFF2, WOFF, TTF, OTF,
 * EOT) to the media library, for the Custom Fonts of the global styles. SVG
 * fonts are not allowed (obsolete, and SVG uploads are a risk).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Support;

/**
 * Upload mime types for font files.
 */
final class FontMimes {

	private const TYPES = array(
		'woff2' => 'font/woff2',
		'woff'  => 'font/woff',
		'ttf'   => 'font/ttf',
		'otf'   => 'font/otf',
		'eot'   => 'application/vnd.ms-fontobject',
	);

	/**
	 * Register the filters.
	 */
	public static function hooks(): void {
		add_filter( 'upload_mimes', array( self::class, 'mimes' ) );
		add_filter( 'wp_check_filetype_and_ext', array( self::class, 'check' ), 10, 3 );
	}

	/**
	 * Add the font types for users who can edit the theme.
	 *
	 * @param mixed $mimes Allowed types.
	 * @return mixed
	 */
	public static function mimes( mixed $mimes ): mixed {
		if ( ! is_array( $mimes ) || ! current_user_can( 'edit_theme_options' ) ) {
			return $mimes;
		}

		return $mimes + self::TYPES;
	}

	/**
	 * Fonts have no reliable magic bytes for fileinfo: trust the extension.
	 *
	 * @param mixed  $data     { ext, type, proper_filename }.
	 * @param string $file     Path (unused).
	 * @param string $filename Original name.
	 * @return mixed
	 */
	public static function check( mixed $data, $file, $filename ): mixed {
		unset( $file );

		if ( ! is_array( $data ) || ! empty( $data['ext'] ) || ! is_string( $filename ) || ! current_user_can( 'edit_theme_options' ) ) {
			return $data;
		}

		$ext = strtolower( pathinfo( $filename, PATHINFO_EXTENSION ) );

		if ( isset( self::TYPES[ $ext ] ) ) {
			$data['ext']             = $ext;
			$data['type']            = self::TYPES[ $ext ];
			$data['proper_filename'] = false;
		}

		return $data;
	}
}
