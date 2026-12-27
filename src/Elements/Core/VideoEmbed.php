<?php
/**
 * Video element: YouTube / Vimeo (click-to-load, nothing from the video site
 * loads until the visitor clicks) or a direct video file.
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Elements\Core;

use WeeBuilder\Assets;

defined( 'ABSPATH' ) || exit;

final class VideoEmbed extends WidgetBase {

	public function type(): string {
		return 'video';
	}

	public function label(): string {
		return __( 'Video', 'wee-builder' );
	}

	/** wee-patch-1464: compact panel groups, short labels and choices. wee-patch-1467: help rows full width. */
	public function schema(): array {
		return self::panel_apply(
			$this->raw_schema(),
			array(
				__( 'Video', 'wee-builder' ) => array(
					'url' => array( 1, '' ),
					'poster' => array( 1, '' ),
					'ratio' => array( 1, '' ),
				),
				__( 'Playback', 'wee-builder' ) => array(
					'autoplay' => array( 1, __( 'Autoplay', 'wee-builder' ) ),
					'loop' => array( 1, __( 'Loop', 'wee-builder' ) ),
					'mute' => array( 2, '' ),
					'controls' => array( 2, __( 'Controls', 'wee-builder' ) ),
					'start' => array( 1, __( 'Start (s)', 'wee-builder' ) ),
					'end' => array( 1, __( 'End (s)', 'wee-builder' ) ),
				),
			),
			array(
				'url' => __( 'YouTube, Vimeo or .mp4.', 'wee-builder' ),
				'autoplay' => __( 'File only.', 'wee-builder' ),
				'loop' => __( 'File only.', 'wee-builder' ),
				'end' => __( '0: to the end.', 'wee-builder' ),
			),
			array(),
		);
	}

	protected function raw_schema(): array {
		return array(
			$this->f_text( 'url', __( 'Video URL (YouTube, Vimeo or .mp4)', 'wee-builder' ), '' ),
			array(
				'key'     => 'poster',
				'label'   => __( 'Cover image', 'wee-builder' ),
				'type'    => 'image',
				'default' => array(
					'id'  => 0,
					'url' => '',
					'alt' => '',
				),
			),
			$this->f_select(
				'ratio',
				__( 'Shape', 'wee-builder' ),
				array(
					'16-9' => '16:9',
					'4-3'  => '4:3',
					'1-1'  => '1:1',
					'9-16' => '9:16',
				),
				'16-9'
			),
			$this->f_toggle( 'loop', __( 'Loop (file only)', 'wee-builder' ), false ),
			$this->f_number( 'start', __( 'Start time (seconds)', 'wee-builder' ), 0, 0, 86400, 's' ),
			$this->f_number( 'end', __( 'End time (seconds, 0 = end)', 'wee-builder' ), 0, 0, 86400, 's' ),
			$this->f_toggle( 'autoplay', __( 'Autoplay (file only, muted)', 'wee-builder' ), false ),
			$this->f_toggle( 'mute', __( 'Mute', 'wee-builder' ), false ),
			$this->f_toggle( 'controls', __( 'Show player controls', 'wee-builder' ), true ),
		);
	}

	public function scripts(): array {
		return array( Assets::WIDGETS );
	}

	/**
	 * Provider and embed URL for a video address; null when it is not usable.
	 *
	 * @return array{0:string,1:string}|null
	 */
	private function source( string $url, int $start = 0, int $end = 0, bool $mute = false, bool $controls = true ): ?array {
		/* wee-patch-149 */
		$yt = ( $start > 0 ? '&start=' . $start : '' ) . ( $end > $start && $end > 0 ? '&end=' . $end : '' ) . ( $mute ? '&mute=1' : '' ) . ( $controls ? '' : '&controls=0' );
		$vm = ( $mute ? '&muted=1' : '' ) . ( $controls ? '' : '&controls=0' ) . ( $start > 0 ? '#t=' . $start . 's' : '' );
		$fr = $start > 0 || $end > 0 ? '#t=' . $start . ( $end > $start ? ',' . $end : '' ) : '';

		if ( 1 === preg_match( '#^https?://(?:www\.)?(?:youtube\.com/watch\?(?:[^\#]*&)?v=|youtu\.be/|youtube\.com/embed/|youtube\.com/shorts/)([A-Za-z0-9_-]{6,15})#i', $url, $m ) ) {
			return array( 'youtube', 'https://www.youtube-nocookie.com/embed/' . $m[1] . '?autoplay=1&rel=0' . $yt );
		}

		if ( 1 === preg_match( '#^https?://(?:www\.)?(?:player\.)?vimeo\.com/(?:video/)?([0-9]{4,12})#i', $url, $m ) ) {
			return array( 'vimeo', 'https://player.vimeo.com/video/' . $m[1] . '?autoplay=1' . $vm );
		}

		if ( 1 === preg_match( '#\.(mp4|webm|ogv)(\?.*)?$#i', $url ) ) {
			return array( 'file', $url . $fr );
		}

		return null;
	}

	public function render( array $node, string $children_html ): string {
		$url = esc_url_raw( $this->string( $node, 'url' ) );
		$start = $this->content( $node, 'start' );
		$end   = $this->content( $node, 'end' );
		$start = is_int( $start ) && $start > 0 ? $start : 0;
		$end   = is_int( $end ) && $end > 0 ? $end : 0;
		$mute  = $this->flag( $node, 'mute' );
		$ctrl  = false !== $this->content( $node, 'controls' );
		$src   = '' !== $url ? $this->source( $url, $start, $end, $mute, $ctrl ) : null;

		if ( null === $src ) {
			return '';
		}

		$ratio             = $this->pick( $node, 'ratio', array( '16-9', '4-3', '1-1', '9-16' ) );
		list( $poster, $alt ) = $this->image_of( $node, 'poster' );
		$class             = 'wee-video wee-video--' . $ratio;

		if ( 'file' === $src[0] ) {
			return '<div class="' . $class . '"><video class="wee-video__file" src="' . esc_url( $src[1] ) . '" ' . ( $ctrl ? 'controls ' : '' ) . 'playsinline preload="' . esc_attr( (string) ( function_exists( 'apply_filters' ) ? apply_filters( 'wee_builder_video_preload', 'metadata' ) : 'metadata' ) ) . '"' /* wee-patch-290 */ . ( '' !== $poster ? ' poster="' . $poster . '"' : '' ) . ( $this->flag( $node, 'loop' ) ? ' loop' : '' ) . ( $mute || $this->flag( $node, 'autoplay' ) ? ' muted' : '' ) . ( $this->flag( $node, 'autoplay' ) ? ' autoplay' : '' ) . '></video></div>';
		}

		return '<div class="' . $class . '" data-wee-video="' . esc_url( $src[1] ) . '">'
			. ( '' !== $poster ? '<img class="wee-video__poster" src="' . $poster . '" alt="' . esc_attr( $alt ) . '" loading="lazy" decoding="async">' : '' )
			. '<button type="button" class="wee-video__play" aria-label="' . esc_attr__( 'Play video', 'wee-builder' ) . '"><span aria-hidden="true">&#9654;</span></button></div>';
	}
}
