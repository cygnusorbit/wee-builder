<?php
/**
 * Avada (Fusion Builder) to Wee-Builder: turns page content made of [fusion_*] shortcodes into a document tree.
 *
 * wee-patch-1195. Pure conversion: nothing is stored here (save with the create-page / save-page abilities).
 * Every attribute or element that has no Wee-Builder counterpart is counted in `gaps`; nothing is dropped silently.
 *
 * Options (all optional):
 * - images:  array<int,string>  attachment id => url (used when the attachment is not on this site).
 * - globals: array<int,string>  fusion_global id => its shortcode content (else the post is read from the database).
 * - palette: array<string,string> Avada colour slug (`color1`..) => value, for var(--awb-colorN).
 *
 * @package WeeBuilder
 */

namespace WeeBuilder\Legacy;

use WeeBuilder\Elements\Core\Icon;
use WeeBuilder\Model\Tree;

defined( 'ABSPATH' ) || exit;

final class AvadaConverter {

	public const MARKER = '[fusion_builder_container';

	/**
	 * Tags whose children are parsed (everything else is a leaf with raw inner text).
	 *
	 * @var string[]
	 */
	private const STRUCTURAL = array( 'fusion_builder_container', 'fusion_builder_row', 'fusion_builder_row_inner', 'fusion_builder_column', 'fusion_builder_column_inner', 'fusion_checklist', 'fusion_content_boxes' );

	/**
	 * Attribute suffix => device.
	 *
	 * @var array<string,string>
	 */
	private const DEVICES = array(
		''        => 'desktop',
		'_medium' => 'tablet',
		'_small'  => 'mobile',
	);

	private const SIDES = array( 'top', 'right', 'bottom', 'left' );

	/**
	 * @var array<string,mixed>
	 */
	private array $opts;

	/**
	 * @var array<string,int>
	 */
	private array $gaps = array();

	/**
	 * @var array<string,int>
	 */
	private array $count = array();

	private int $depth = 0;

	/**
	 * @param array<string,mixed> $opts Options.
	 */
	private function __construct( array $opts ) {
		$this->opts = $opts;
	}

	public static function has_avada( string $content ): bool {
		return str_contains( $content, self::MARKER );
	}

	/**
	 * Convert page content.
	 *
	 * @param string              $content Avada shortcode content.
	 * @param array<string,mixed> $opts    Options (see the class comment).
	 * @return array{tree:array<string,mixed>,elements:array<string,int>,gaps:array<int,array{what:string,count:int}>,nodes:int,dropped:int}
	 */
	public static function convert( string $content, array $opts = array() ): array {
		$me  = new self( $opts );
		$pos = 0;
		$ast = $me->parse( $content, $pos, null );
		$out = $me->map_list( $ast );

		$root  = array();
		$loose = array();

		foreach ( $out as $node ) {
			if ( 'container' === $node['type'] ) {
				if ( array() !== $loose ) {
					$root[] = $me->node( 'container', array(), array(), array(), $loose );
					$loose  = array();
				}
				$root[] = $node;
			} else {
				$loose[] = $node;
			}
		}

		if ( array() !== $loose ) {
			$root[] = $me->node( 'container', array(), array(), array(), $loose );
		}

		$tree   = ( new Tree() )->normalize(
			array(
				'version' => Tree::VERSION,
				'root'    => $root,
			)
		);
		$before = self::count_nodes( $root );
		$after  = self::count_nodes( $tree['root'] );
		$gaps   = array();

		arsort( $me->gaps );

		foreach ( $me->gaps as $what => $times ) {
			$gaps[] = array(
				'what'  => (string) $what,
				'count' => $times,
			);
		}

		return array(
			'tree'     => $tree,
			'elements' => $me->count,
			'gaps'     => $gaps,
			'nodes'    => $after,
			'dropped'  => max( 0, $before - $after ),
		);
	}

	/**
	 * @param array<int,array<string,mixed>> $nodes Nodes.
	 */
	private static function count_nodes( array $nodes ): int {
		$n = 0;

		foreach ( $nodes as $node ) {
			++$n;
			if ( isset( $node['children'] ) && is_array( $node['children'] ) ) {
				$n += self::count_nodes( $node['children'] );
			}
		}

		return $n;
	}

	/* ---------------------------------------------------------------- parser */

	/**
	 * @param string      $s     Source.
	 * @param int         $pos   Offset (by reference).
	 * @param string|null $until Closing tag that ends this list.
	 * @return array<int,array<string,mixed>>
	 */
	private function parse( string $s, int &$pos, ?string $until ): array {
		$out = array();
		$len = strlen( $s );
		$re  = '~\[(/?)([a-z][a-z0-9_\-]*)((?:[^\]"\']++|"[^"]*+"|\'[^\']*+\')*+)\]~A';

		while ( $pos < $len ) {
			$b = strpos( $s, '[', $pos );

			if ( false === $b ) {
				$this->text_node( $out, substr( $s, $pos ) );
				$pos = $len;
				break;
			}

			if ( $b > $pos ) {
				$this->text_node( $out, substr( $s, $pos, $b - $pos ) );
			}

			$pos = $b;

			if ( 1 !== preg_match( $re, $s, $m, 0, $pos ) ) {
				$this->text_node( $out, '[' );
				++$pos;
				continue;
			}

			$start = $pos;
			$pos  += strlen( $m[0] );
			$tag   = $m[2];

			if ( '/' === $m[1] ) {
				if ( $tag === $until ) {
					return $out;
				}
				continue;
			}

			$rest = rtrim( $m[3] );
			$self = '/' === substr( $rest, -1 );
			$node = array(
				't'   => $tag,
				'a'   => self::atts( $self ? substr( $rest, 0, -1 ) : $rest ),
				'k'   => array(),
				'r'   => '',
				'src' => '',
			);

			if ( ! $self && in_array( $tag, self::STRUCTURAL, true ) ) {
				$node['k'] = $this->parse( $s, $pos, $tag );
			} elseif ( ! $self ) {
				$close = strpos( $s, '[/' . $tag . ']', $pos );

				if ( false !== $close ) {
					$node['r'] = substr( $s, $pos, $close - $pos );
					$pos       = $close + strlen( $tag ) + 3;
				}
			}

			$node['src'] = substr( $s, $start, $pos - $start );
			$out[]       = $node;
		}

		return $out;
	}

	/**
	 * @param array<int,array<string,mixed>> $out  List (by reference).
	 * @param string                         $text Loose text.
	 */
	private function text_node( array &$out, string $text ): void {
		if ( '' !== trim( $text ) ) {
			$out[] = array(
				't'   => '#text',
				'a'   => array(),
				'k'   => array(),
				'r'   => $text,
				'src' => $text,
			);
		}
	}

	/**
	 * @return array<string,string>
	 */
	private static function atts( string $raw ): array {
		$parsed = shortcode_parse_atts( trim( $raw ) );
		$out    = array();

		if ( ! is_array( $parsed ) ) {
			return $out;
		}

		foreach ( $parsed as $key => $value ) {
			if ( is_string( $key ) && is_scalar( $value ) ) {
				$out[ $key ] = (string) $value;
			}
		}

		return $out;
	}

	/* ---------------------------------------------------------------- mapping */

	/**
	 * @param array<int,array<string,mixed>> $list Parsed nodes.
	 * @return array<int,array<string,mixed>>
	 */
	private function map_list( array $list ): array {
		$out = array();

		foreach ( $list as $n ) {
			$out = array_merge( $out, $this->map_node( $n ) );
		}

		return $out;
	}

	/**
	 * @param array<string,mixed> $n Parsed node.
	 * @return array<int,array<string,mixed>>
	 */
	private function map_node( array $n ): array {
		$t = (string) $n['t'];
		$a = $n['a'];
		$r = (string) $n['r'];

		switch ( $t ) {
			case '#text':
				return array( $this->node( 'text', array( 'html' => $this->rich( $r ) ), array(), array() ) );

			case 'fusion_builder_container':
				return array( $this->container( $n ) );

			case 'fusion_builder_row':
				return $this->map_list( $n['k'] );

			case 'fusion_builder_row_inner':
				return array( $this->node( 'container', array( 'tag' => 'div', 'contentWidth' => 'full' ), array(), array(), $this->map_list( $n['k'] ) ) );

			case 'fusion_builder_column':
			case 'fusion_builder_column_inner':
				return array( $this->column( $n ) );

			case 'fusion_title':
				return array( $this->title( $a, $r ) );

			case 'fusion_text':
				return array( $this->text( $a, $r ) );

			case 'fusion_button':
				return array( $this->button( $a, $r ) );

			case 'fusion_imageframe':
				return array( $this->image( $a, $r ) ); // wee-patch-1196

			case 'fusion_separator':
				return array( $this->divider( $a ) );

			case 'fusion_checklist':
				return array( $this->checklist( $n ) );

			case 'fusion_content_boxes':
				return array( $this->content_boxes( $n ) );

			case 'fusion_global':
				return $this->global_element( (int) ( $a['id'] ?? 0 ) );
		}

		if ( 0 === strpos( $t, 'fusion_' ) ) {
			$this->gap( 'Avada element without a counterpart: ' . $t );

			return array();
		}

		// Any other shortcode (popup, form, language switcher ...) stays as written.
		$this->gap( 'Shortcode kept as text: [' . $t . ']' );

		return array( $this->node( 'text', array( 'html' => (string) $n['src'] ), array(), array() ) );
	}

	/**
	 * @param array<string,mixed> $n Container node.
	 * @return array<string,mixed>
	 */
	private function container( array $n ): array {
		$a     = $n['a'];
		$style = array();

		$this->box( $a, 'padding', $style );
		$this->box( $a, 'margin', $style );

		$bg = $this->color( $a['background_color'] ?? '' );

		if ( '' !== $bg ) {
			$style['desktop']['backgroundColor'] = $bg;
		}

		$img = trim( $a['background_image'] ?? '' );

		if ( '' !== $img ) {
			$style['desktop']['backgroundImage']    = 'url(' . str_replace( ' ', '%20', $img ) . ')';
			$style['desktop']['backgroundSize']     = 'cover';
			$style['desktop']['backgroundPosition'] = '' !== trim( $a['background_position'] ?? '' ) ? trim( $a['background_position'] ) : 'center center';
			$style['desktop']['backgroundRepeat']   = '' !== trim( $a['background_repeat'] ?? '' ) ? trim( $a['background_repeat'] ) : 'no-repeat';
		}

		if ( 'yes' === ( $a['hundred_percent_height'] ?? '' ) ) {
			$style['desktop']['minHeight'] = '100vh';
		}

		foreach ( array( 'flex_align_items' => 'alignItems', 'flex_justify_content' => 'justifyContent' ) as $attr => $prop ) {
			$v = trim( $a[ $attr ] ?? '' );

			if ( '' !== $v && 1 === preg_match( '/^[a-z\-]+$/', $v ) ) {
				$style['desktop'][ $prop ] = $v;
			}
		}

		$tag = trim( $a['container_tag'] ?? '' );

		return $this->node(
			'container',
			array(
				'tag'          => '' !== $tag ? $tag : 'div',
				'contentWidth' => 'yes' === ( $a['hundred_percent'] ?? '' ) ? 'full' : 'boxed',
			),
			$style,
			$this->advanced( $a ),
			$this->map_list( $n['k'] )
		);
	}

	/**
	 * @param array<string,mixed> $n Column node.
	 * @return array<string,mixed>
	 */
	private function column( array $n ): array {
		$a       = $n['a'];
		$widths  = array( '1_1', '1_2', '1_3', '2_3', '1_4', '3_4', '1_5', '2_5', '3_5', '4_5', '1_6', '5_6' );
		$pick    = static fn( string $v, string $fallback ): string => in_array( $v, $widths, true ) ? $v : $fallback;
		$style   = array();
		$content = array(
			'width'       => $pick( trim( $a['type'] ?? '' ), '1_1' ),
			'widthTablet' => $pick( trim( $a['type_medium'] ?? '' ), '' ),
			'widthMobile' => $pick( trim( $a['type_small'] ?? '' ), '' ),
		);

		$this->box( $a, 'padding', $style );
		$this->box( $a, 'margin', $style );

		$bg = $this->color( $a['background_color'] ?? '' );

		if ( '' !== $bg ) {
			$style['desktop']['backgroundColor'] = $bg;
		}

		$min = self::len( $a['min_height'] ?? '' );

		if ( '' !== $min ) {
			$style['desktop']['minHeight'] = $min;
		}

		$align = array(
			'flex-start' => 'start',
			'center'     => 'center',
			'flex-end'   => 'end',
			'stretch'    => 'stretch',
		);

		if ( 'yes' === ( $a['center_content'] ?? '' ) ) {
			$content['verticalAlign'] = 'center';
		} elseif ( isset( $align[ $a['align_self'] ?? '' ] ) ) {
			$content['verticalAlign'] = $align[ $a['align_self'] ];
		}

		$link = trim( $a['link'] ?? '' );

		if ( '' !== $link ) {
			$content['link'] = array(
				'url'    => $link,
				'target' => '_blank' === ( $a['target'] ?? '' ) ? '_blank' : '',
				'rel'    => '',
			);
		}

		if ( '' !== trim( $a['spacing_left'] ?? '' ) || '' !== trim( $a['spacing_right'] ?? '' ) ) {
			$this->gap( 'Column side spacing (Avada gutter percent) not carried over' );
		}

		return $this->node( 'column', $content, $style, $this->advanced( $a ), $this->map_list( $n['k'] ) );
	}

	/**
	 * @param array<string,string> $a Attributes.
	 * @return array<string,mixed>
	 */
	private function title( array $a, string $raw ): array {
		$style = array();

		$this->resp( $a, 'content_align', 'textAlign', $style );
		$this->resp( $a, 'font_size', 'fontSize', $style, true );
		$this->resp( $a, 'line_height', 'lineHeight', $style );
		$this->resp( $a, 'letter_spacing', 'letterSpacing', $style );
		$this->box( $a, 'margin', $style );

		$c = $this->color( $a['text_color'] ?? '' );

		if ( '' !== $c ) {
			$style['desktop']['color'] = $c;
		}

		if ( 'text' !== ( $a['title_type'] ?? 'text' ) ) {
			$this->gap( 'Title effect (' . $a['title_type'] . ') shown as a plain heading' );
		}

		$level = max( 1, min( 6, (int) ( $a['size'] ?? 2 ) ) );

		return $this->node(
			'heading',
			array(
				'text'  => self::plain( preg_replace( '~<br\s*/?>~i', ' ', $raw ) ?? $raw ),
				'level' => (string) $level,
			),
			$style,
			$this->advanced( $a )
		);
	}

	/**
	 * @param array<string,string> $a Attributes.
	 * @return array<string,mixed>
	 */
	private function text( array $a, string $raw ): array {
		$style = array();

		$this->resp( $a, 'content_alignment', 'textAlign', $style );
		$this->resp( $a, 'font_size', 'fontSize', $style, true );
		$this->resp( $a, 'line_height', 'lineHeight', $style );
		$this->resp( $a, 'letter_spacing', 'letterSpacing', $style );
		$this->box( $a, 'margin', $style );

		$c = $this->color( $a['text_color'] ?? '' );

		if ( '' !== $c ) {
			$style['desktop']['color'] = $c;
		}

		if ( (int) ( $a['columns'] ?? 0 ) > 1 ) {
			$this->gap( 'Text in several columns shown in one column' );
		}

		return $this->node( 'text', array( 'html' => $this->rich( $raw ) ), $style, $this->advanced( $a ) );
	}

	/**
	 * @param array<string,string> $a Attributes.
	 * @return array<string,mixed>
	 */
	private function button( array $a, string $raw ): array {
		$style = array();
		$bgc   = $this->color( $a['button_gradient_top_color'] ?? '' );
		$fg    = $this->color( $a['accent_color'] ?? '' );
		$bc    = $this->color( $a['border_color'] ?? '' );

		if ( '' !== $bgc ) {
			$style['desktop']['backgroundColor'] = $bgc;
		}

		if ( '' !== $fg ) {
			$style['desktop']['color'] = $fg;
		}

		$sides = array();

		foreach ( self::SIDES as $side ) {
			$sides[] = self::len( $a[ 'border_' . $side ] ?? '' );
		}

		if ( array() !== array_filter( $sides ) ) {
			$style['desktop']['borderWidth'] = implode( ' ', array_map( static fn( string $v ): string => '' !== $v ? $v : '0', $sides ) );
			$style['desktop']['borderStyle'] = 'solid';
		}

		if ( '' !== $bc ) {
			$style['desktop']['borderColor'] = $bc;
		}

		$radius = self::len( $a['border_radius'] ?? '' );

		if ( '' !== $radius ) {
			$style['desktop']['borderRadius'] = $radius;
		}

		if ( 'yes' === ( $a['stretch'] ?? '' ) ) {
			$style['desktop']['width'] = '100%';
		}

		$this->resp( $a, 'alignment', 'textAlign', $style );
		$this->box( $a, 'margin', $style );

		$content = array(
			'text'   => self::plain( $raw ),
			'url'    => trim( $a['link'] ?? '' ),
			'target' => '_blank' === ( $a['target'] ?? '' ),
			'rel'    => '',
		);

		if ( '' !== trim( $a['icon'] ?? '' ) ) {
			$content['icon'] = $this->icon( $a['icon'], '' );
			$this->gap( 'Button icon position and divider not carried over' );
		}

		return $this->node( 'button', $content, $style, $this->advanced( $a ) );
	}

	/**
	 * @param array<string,string> $a Attributes.
	 * @return array<string,mixed>
	 */
	private function image( array $a, string $raw = '' ): array {
		$id  = (int) explode( '|', (string) ( $a['image_id'] ?? '' ) )[0];
		$url = trim( $a['image'] ?? '' );
		$in  = trim( $raw );

		if ( '' === $url && 1 === preg_match( '~^https?://\S+$~', $in ) ) { // wee-patch-1196: Avada keeps the url as the element's text.
			$url = $in;
		}

		if ( '' === $url && $id > 0 ) {
			$map = isset( $this->opts['images'] ) && is_array( $this->opts['images'] ) ? $this->opts['images'] : array();
			$url = isset( $map[ $id ] ) && is_string( $map[ $id ] ) ? $map[ $id ] : '';

			if ( '' === $url && function_exists( 'wp_get_attachment_url' ) ) {
				$found = wp_get_attachment_url( $id );
				$url   = is_string( $found ) ? $found : '';
			}
		}

		if ( '' === $url ) {
			$this->gap( 'Image without a url (attachment not found)' );
		}

		$alt = trim( $a['alt'] ?? '' );

		if ( '' === $alt && $id > 0 && function_exists( 'get_post_meta' ) ) {
			$meta = get_post_meta( $id, '_wp_attachment_image_alt', true );
			$alt  = is_string( $meta ) ? $meta : '';
		}

		$here    = $id > 0 && function_exists( 'get_post_type' ) && 'attachment' === get_post_type( $id );
		$content = array(
			'image' => array(
				'id'  => $here ? $id : 0,
				'url' => $url,
				'alt' => $alt,
			),
		);
		$link    = trim( $a['link'] ?? '' );

		if ( '' !== $link ) {
			$content['link'] = array(
				'url'    => $link,
				'target' => '_blank' === ( $a['linktarget'] ?? '' ) ? '_blank' : '',
				'rel'    => '',
			);
		}

		$style = array();
		$max   = self::len( $a['max_width'] ?? '' );

		if ( '' !== $max ) {
			$style['desktop']['maxWidth'] = $max;
		}

		$radius = self::len( $a['borderradius'] ?? '' );

		if ( '' !== $radius ) {
			$style['desktop']['borderRadius'] = $radius;
		}

		$this->box( $a, 'margin', $style );

		return $this->node( 'image', $content, $style, $this->advanced( $a ) );
	}

	/**
	 * @param array<string,string> $a Attributes.
	 * @return array<string,mixed>
	 */
	private function divider( array $a ): array {
		$style = array();
		$top   = self::len( $a['top_margin'] ?? '' );
		$bot   = self::len( $a['bottom_margin'] ?? '' );

		if ( '' !== $top ) {
			$style['desktop']['margin']['top'] = $top;
		}

		if ( '' !== $bot ) {
			$style['desktop']['margin']['bottom'] = $bot;
		}

		$c = $this->color( $a['sep_color'] ?? '' );

		if ( '' !== $c ) {
			$style['desktop']['borderColor'] = $c;
		}

		return $this->node( 'divider', array(), $style, $this->advanced( $a ) );
	}

	/**
	 * @param array<string,mixed> $n Checklist node.
	 * @return array<string,mixed>
	 */
	private function checklist( array $n ): array {
		$a       = $n['a'];
		$default = $this->icon( $a['icon'] ?? '', 'check' );
		$items   = array();

		foreach ( $n['k'] as $kid ) {
			if ( 'fusion_li_item' !== $kid['t'] ) {
				continue;
			}

			if ( str_contains( (string) $kid['r'], 'style=' ) ) { // wee-patch-1196
				$this->gap( 'Checklist item text style (font, size, weight) not carried over' );
			}

			$items[] = array(
				'icon' => $this->icon( $kid['a']['icon'] ?? '', $default ),
				'text' => self::plain( (string) $kid['r'] ),
			);
		}

		if ( array() === $items ) {
			$items[] = array(
				'icon' => $default,
				'text' => '',
			);
		}

		if ( '' !== trim( $a['circlecolor'] ?? '' ) || '' !== trim( $a['iconcolor'] ?? '' ) ) {
			$this->gap( 'Checklist icon and circle colours not carried over' );
		}

		$style = array();
		$size  = self::len( $a['size'] ?? '' );

		if ( '' !== $size ) {
			$style['desktop']['fontSize'] = $size;
		}

		$this->box( $a, 'margin', $style );

		return $this->node(
			'checklist',
			array(
				'items' => $items,
				'icon'  => $default,
			),
			$style,
			$this->advanced( $a )
		);
	}

	/**
	 * @param array<string,mixed> $n Content boxes node.
	 * @return array<string,mixed>
	 */
	private function content_boxes( array $n ): array {
		$a       = $n['a'];
		$default = $this->icon( $a['icon'] ?? '', 'star' );
		$boxes   = array();

		foreach ( $n['k'] as $kid ) {
			if ( 'fusion_content_box' !== $kid['t'] ) {
				continue;
			}

			$link    = trim( $kid['a']['link'] ?? '' );
			$boxes[] = array(
				'icon'  => $this->icon( $kid['a']['icon'] ?? '', $default ),
				'title' => self::plain( (string) ( $kid['a']['title'] ?? '' ) ),
				'text'  => self::plain( (string) $kid['r'] ), // wee-patch-1197: the element prints box text escaped.
				'link'  => array(
					'url'    => $link,
					'target' => '_blank' === ( $kid['a']['linktarget'] ?? '' ) ? '_blank' : '',
					'rel'    => '',
				),
				'linkText' => '' !== $link ? self::plain( (string) ( $kid['a']['linktext'] ?? '' ) ) : '',
			);
		}

		if ( array() === $boxes ) {
			$boxes[] = array(
				'icon'  => $default,
				'title' => '',
				'text'  => '',
				'link'  => array(
					'url'    => '',
					'target' => '',
					'rel'    => '',
				),
			);
		}

		if ( (int) ( $a['columns'] ?? 1 ) > 1 ) {
			$this->gap( 'Content boxes in several columns' );
		}

		$layout = (string) ( $a['layout'] ?? 'icon-on-top' ); // wee-patch-1197

		if ( ! in_array( $layout, array( 'icon-on-top', 'icon-on-side', 'icon-with-title', 'icon-boxed', 'clean-vertical', 'clean-horizontal' ), true ) ) {
			$this->gap( 'Content boxes layout without a counterpart: ' . $layout );
			$layout = 'icon-on-top';
		}

		$content = array(
			'layout'   => $layout,
			'columns'  => max( 1, min( 6, (int) ( $a['columns'] ?? 1 ) ) ),
			'circle'   => in_array( (string) ( $a['icon_circle'] ?? 'yes' ), array( 'yes', 'on', '1', 'true' ), true ) && '' !== trim( (string) ( $a['circlecolor'] ?? '' ) ) && 0 !== strpos( preg_replace( '~\s+~', '', (string) ( $a['circlecolor'] ?? '' ) ), 'rgba(0,0,0,0)' ),
			'iconSize' => max( 12, min( 96, (int) ( $a['icon_size'] ?? 32 ) ) ),
			'boxes'    => $boxes,
		);

		return $this->node( 'content-boxes', $content, array(), $this->advanced( $a ) );
	}

	/**
	 * A saved global element: its content is converted in place.
	 *
	 * @return array<int,array<string,mixed>>
	 */
	private function global_element( int $id ): array {
		$globals = isset( $this->opts['globals'] ) && is_array( $this->opts['globals'] ) ? $this->opts['globals'] : array();
		$src     = isset( $globals[ $id ] ) && is_string( $globals[ $id ] ) ? $globals[ $id ] : '';

		if ( '' === $src && $id > 0 && function_exists( 'get_post' ) ) {
			$post = get_post( $id );
			$src  = $post && in_array( $post->post_type, array( 'fusion_element', 'fusion_template' ), true ) ? (string) $post->post_content : '';
		}

		if ( '' === $src || $this->depth >= 4 ) {
			$this->gap( 'Global element not found or nested too deep (id ' . $id . ')' );

			return array();
		}

		++$this->depth;
		$pos = 0;
		$out = $this->map_list( $this->parse( $src, $pos, null ) );
		--$this->depth;

		return $out;
	}

	/* ---------------------------------------------------------------- helpers */

	/**
	 * @param array<string,mixed> $content  Content.
	 * @param array<string,mixed> $style    Style.
	 * @param array<string,mixed> $advanced Advanced.
	 * @param array<int,mixed>    $children Children.
	 * @return array<string,mixed>
	 */
	private function node( string $type, array $content, array $style, array $advanced, array $children = array() ): array {
		$this->count[ $type ] = ( $this->count[ $type ] ?? 0 ) + 1;

		return array(
			'type'     => $type,
			'content'  => $content,
			'style'    => $style,
			'advanced' => $advanced,
			'children' => $children,
		);
	}

	private function gap( string $what ): void {
		$this->gaps[ $what ] = ( $this->gaps[ $what ] ?? 0 ) + 1;
	}

	/**
	 * Visibility: Avada lists the devices an element is shown on.
	 *
	 * @param array<string,string> $a Attributes.
	 * @return array<string,mixed>
	 */
	private function advanced( array $a ): array {
		$list = trim( $a['hide_on_mobile'] ?? '' );

		if ( '' === $list ) {
			return array();
		}

		$shown = array_map( 'trim', explode( ',', $list ) );
		$hide  = array();

		foreach ( array( 'large-visibility' => 'desktop', 'medium-visibility' => 'tablet', 'small-visibility' => 'mobile' ) as $class => $device ) {
			if ( ! in_array( $class, $shown, true ) ) {
				$hide[] = $device;
			}
		}

		return array() === $hide ? array() : array( 'hideOn' => $hide );
	}

	/**
	 * Padding or margin sides, per device (`padding_top`, `padding_top_medium`, `padding_top_small`).
	 *
	 * @param array<string,string>       $a     Attributes.
	 * @param array<string,mixed>        $style Style (by reference).
	 */
	private function box( array $a, string $prop, array &$style ): void {
		foreach ( self::DEVICES as $suffix => $device ) {
			foreach ( self::SIDES as $side ) {
				$v = self::len( $a[ $prop . '_' . $side . $suffix ] ?? '' );

				if ( '' !== $v ) {
					$style[ $device ][ $prop ][ $side ] = $v;
				}
			}
		}
	}

	/**
	 * One attribute per device (`content_align`, `content_align_medium`, `content_align_small`).
	 *
	 * @param array<string,string> $a     Attributes.
	 * @param array<string,mixed>  $style Style (by reference).
	 */
	private function resp( array $a, string $attr, string $prop, array &$style, bool $length = false ): void {
		foreach ( self::DEVICES as $suffix => $device ) {
			$v = trim( $a[ $attr . $suffix ] ?? '' );

			if ( '' !== $v ) {
				$style[ $device ][ $prop ] = $length ? self::len( $v ) : $v;
			}
		}
	}

	private static function len( string $v ): string {
		$v = trim( $v );

		return is_numeric( $v ) ? $v . 'px' : $v;
	}

	private function color( string $v ): string {
		$v = trim( $v );

		if ( 1 === preg_match( '~^var\(--awb-(color\d+)\)$~', $v, $m ) ) {
			$palette = isset( $this->opts['palette'] ) && is_array( $this->opts['palette'] ) ? $this->opts['palette'] : array();
			$hex     = isset( $palette[ $m[1] ] ) && is_string( $palette[ $m[1] ] ) ? $palette[ $m[1] ] : '';

			if ( '' !== $hex ) {
				return $hex;
			}

			$this->gap( 'Avada palette colour ' . $m[1] . ' (no value given)' );
		}

		return $v;
	}

	/**
	 * Avada icon class (`fa-check-circle fas`) to a Wee-Builder slug (`fa-solid-check-circle`).
	 */
	private function icon( string $v, string $fallback ): string {
		$v = trim( $v );

		if ( '' === $v ) {
			return $fallback;
		}

		if ( 1 === preg_match( '~(?:^|\s)fa-([a-z0-9\-]+)~', $v, $m ) ) {
			$set = 'solid';

			if ( 1 === preg_match( '~(?:^|\s)(far|fa-regular)(?:\s|$)~', $v ) ) {
				$set = 'regular';
			} elseif ( 1 === preg_match( '~(?:^|\s)(fab|fa-brands)(?:\s|$)~', $v ) ) {
				$set = 'brands';
			}

			$slug = 'fa-' . $set . '-' . $m[1];

			if ( Icon::has( $slug ) ) {
				return $slug;
			}
		}

		$this->gap( 'Icon without a counterpart: ' . $v );

		return $fallback;
	}

	private static function plain( string $html ): string {
		return trim( html_entity_decode( wp_strip_all_tags( $html ), ENT_QUOTES | ENT_HTML5, 'UTF-8' ) );
	}

	/**
	 * Rich text: Avada paragraphs come from wpautop at render time, so do the same once.
	 */
	private function rich( string $html ): string {
		$html = trim( $html );

		return 1 === preg_match( '~<(p|div|ul|ol|h[1-6]|table|blockquote)\b~i', $html ) ? $html : trim( wpautop( $html ) );
	}
}
