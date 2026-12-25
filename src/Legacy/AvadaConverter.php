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
	private const STRUCTURAL = array( 'fusion_builder_container', 'fusion_builder_row', 'fusion_builder_row_inner', 'fusion_builder_column', 'fusion_builder_column_inner', 'fusion_checklist', 'fusion_content_boxes', 'fusion_accordion', 'fusion_pricing_table', 'fusion_pricing_column', 'fusion_images' ); // wee-patch-1253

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

		// Seeded by the source, so two documents never share ids. wee-patch-1257.
		$tree   = ( new Tree() )->seed( md5( $content ) )->normalize(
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
		$out     = array();
		$toggles = array(); // wee-patch-1253

		foreach ( $list as $n ) {
			if ( 'fusion_toggle' === $n['t'] ) {
				$toggles[] = $n;
				continue;
			}

			if ( array() !== $toggles ) {
				$out[]   = $this->accordion( $toggles, array() );
				$toggles = array();
			}

			$out = array_merge( $out, $this->map_node( $n ) );
		}

		if ( array() !== $toggles ) {
			$out[] = $this->accordion( $toggles, array() );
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
				// wee-patch-1267: the selector shortcode typed into a text block.
				if ( '[wpml_language_selector_widget]' === trim( wp_strip_all_tags( $r ) ) ) {
					return array( $this->node( 'language-switcher', array(), array(), array() ) );
				}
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
				$notes = $this->footnotes( $n ); // wee-patch-1277.
				return array() !== $notes ? $notes : array( $this->content_boxes( $n ) );

			case 'fusion_accordion':
				return array( $this->accordion( $n['k'], $a ) );

			case 'fusion_fontawesome':
				return array( $this->font_icon( $a ) );

			case 'fusion_pricing_table':
				return $this->pricing( $n );

			case 'fusion_blog':
				return array( $this->node( 'posts-grid', array( 'postType' => 'post', 'number' => max( 1, (int) ( $a['number_posts'] ?? 6 ) ), 'columns' => max( 1, (int) ( $a['blog_grid_columns'] ?? 3 ) ) ), array(), $this->advanced( $a ) ) );

			case 'fusion_portfolio':
				return array( $this->node( 'portfolio', array( 'number' => (int) ( $a['number_posts'] ?? 6 ), 'columns' => max( 1, (int) ( $a['columns'] ?? 0 ) ?: 3 ), 'pagination' => 'none', 'titleDisplay' => 'title' ), array(), $this->advanced( $a ) ) );

			case 'fusion_faq':
				return $this->faq( $a );

			case 'fusion_search':
				$found = array();
				$this->box( $a, 'margin', $found );

				return array( $this->node( 'search', array( 'placeholder' => '' !== trim( $a['placeholder'] ?? '' ) ? $a['placeholder'] : 'Search...' ), $found, $this->advanced( $a ) ) );

			case 'fusion_menu': // wee-patch-1255
				return array( $this->menu( $a ) );

			case 'fusion_social_links':
				return $this->social( $a );

			case 'wpml_language_selector_widget':
				return array( $this->node( 'language-switcher', array(), array(), array() ) );

			case 'fusion_images':
				return array( $this->images( $n ) );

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

		// A gradient section with no picture. wee-patch-1274.
		$start = trim( $a['gradient_start_color'] ?? '' );
		$end   = trim( $a['gradient_end_color'] ?? '' );
		if ( '' === $img && 1 === preg_match( '/^(#[0-9a-fA-F]{3,8}|rgba?\([0-9.,\s]+\))$/', $start ) && 1 === preg_match( '/^(#[0-9a-fA-F]{3,8}|rgba?\([0-9.,\s]+\))$/', $end ) ) {
			$style['desktop']['backgroundImage'] = 'linear-gradient(180deg, ' . $start . ' ' . (int) ( $a['gradient_start_position'] ?? 0 ) . '%, ' . $end . ' ' . (int) ( $a['gradient_end_position'] ?? 100 ) . '%)';
		}

		// Avada lays a gradient over the section picture. wee-patch-1260.
		$from = trim( $a['gradient_start_color'] ?? '' );
		$to   = trim( $a['gradient_end_color'] ?? '' );
		$rgb  = '/^(#[0-9a-fA-F]{3,8}|rgba?\([0-9.,\s]+\))$/';
		if ( '' !== $img && 1 === preg_match( $rgb, $from ) && 1 === preg_match( $rgb, $to ) ) {
			$style['desktop']['backgroundImage']    = 'linear-gradient(' . $from . ' ' . (int) ( $a['gradient_start_position'] ?? 0 ) . '%, ' . $to . ' ' . (int) ( $a['gradient_end_position'] ?? 100 ) . '%), ' . $style['desktop']['backgroundImage'];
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

		// Avada still insets the columns when side padding is zero. wee-patch-1267.
		if ( 'yes' !== ( $a['hundred_percent'] ?? '' ) ) {
			foreach ( self::DEVICES as $device ) {
				foreach ( array( 'left', 'right' ) as $side ) {
					if ( in_array( $style[ $device ]['padding'][ $side ] ?? '', array( '0px', '0%', '0' ), true ) ) {
						unset( $style[ $device ]['padding'][ $side ] );
					}
				}
			}
		}

		$tag = trim( $a['container_tag'] ?? '' );

				return $this->node(
			'container',
			array(
				'tag'          => '' !== $tag ? $tag : 'div',
				// Avada paints a section background across the page. wee-patch-1259.
				'contentWidth' => 'yes' === ( $a['hundred_percent'] ?? '' ) ? 'full' : 'bleed', // wee-patch-1266: side space at every width.
			),
			$style,
			$this->advanced( $a ),
			$this->side_spacing( $this->fill_row( $this->map_list( $n['k'] ), $n['k'] ) )
		);
	}

	/**
	 * Rounding must not leave a full row short: the last column takes the rest. wee-patch-1275.
	 *
	 * @param array<int,array<string,mixed>> $nodes Converted columns.
	 * @param array<int,array<string,mixed>> $kids  Source columns.
	 * @return array<int,array<string,mixed>>
	 */
	private function fill_row( array $nodes, array $kids ): array {
		if ( 1 === count( $kids ) && 'fusion_builder_row' === ( $kids[0]['t'] ?? '' ) ) { // wee-patch-1276.
			$kids = $kids[0]['k'];
		}
		$kids = array_values( array_filter( $kids, static fn( array $k ): bool => 0 === strpos( (string) ( $k['t'] ?? '' ), 'fusion_builder_column' ) ) );

		if ( count( $nodes ) < 2 || count( $nodes ) !== count( $kids ) ) {
			return $nodes;
		}

		$source = 0.0;
		$used   = 0.0;
		$last   = count( $nodes ) - 1;

		foreach ( $nodes as $i => $node ) {
			$type = (string) ( $kids[ $i ]['a']['type'] ?? '' );
			if ( ! is_numeric( $type ) || 'column' !== ( $node['type'] ?? '' ) ) {
				return $nodes;
			}
			$source += (float) $type;
			if ( $i < $last ) {
				list( $num, $den ) = array_map( 'intval', explode( '_', $node['content']['width'] ) );
				$used             += $num / $den;
			}
		}

		if ( abs( $source - 100 ) > 1 ) {
			return $nodes;
		}

		foreach ( array( '1_2', '1_3', '2_3', '1_4', '3_4', '1_5', '2_5', '3_5', '4_5', '1_6', '5_6' ) as $w ) {
			list( $num, $den ) = array_map( 'intval', explode( '_', $w ) );
			if ( abs( $num / $den - ( 1 - $used ) ) < 0.001 ) {
				$nodes[ $last ]['content']['width'] = $w;
			}
		}

		return $nodes;
	}

	/**
	 * @param array<string,mixed> $n Column node.
	 * @return array<string,mixed>
	 */
	private function column( array $n ): array {
		$a       = $n['a'];
		$widths  = array( '1_1', '1_2', '1_3', '2_3', '1_4', '3_4', '1_5', '2_5', '3_5', '4_5', '1_6', '5_6' );
		// A percentage ("62", "20.00") takes the nearest width. wee-patch-1256.
		$pick    = static function ( string $v, string $fallback ) use ( $widths ): string {
			if ( is_numeric( $v ) && (float) $v > 0 ) {
				$best = '1_1';
				$diff = 101.0;
				foreach ( $widths as $w ) {
					list( $n, $d ) = array_map( 'intval', explode( '_', $w ) );
					$off           = abs( 100 * $n / $d - (float) $v );
					if ( $off < $diff ) {
						$diff = $off;
						$best = $w;
					}
				}
				return $best;
			}

			return in_array( $v, $widths, true ) ? $v : $fallback;
		};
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

		// A column drawn as a card keeps its box and its width inside the side spacing. wee-patch-1261.
		$boxed = '' !== $bg || 'yes' === ( $a['box_shadow'] ?? '' ) || '' !== trim( $a['border_sizes_top'] ?? $a['border_sizes_right'] ?? '' );

		if ( $boxed ) {
			$this->card( $a, $style );
		}

		$left  = (float) ( $a['spacing_left'] ?? 0 );
		$right = (float) ( $a['spacing_right'] ?? 0 );

		if ( $boxed && ( $left > 0 || $right > 0 ) && is_numeric( $a['type'] ?? '' ) ) {
			$style['desktop']['maxWidth']        = 'calc(' . (float) $a['type'] . '% - ' . ( $left + $right ) . '%)';
			// Margins, not auto, so the row's own centring still works. wee-patch-1263.
			foreach ( array( 'desktop' => '', 'tablet' => '_medium', 'mobile' => '_small' ) as $device => $suffix ) {
				$l = (float) ( $a[ 'spacing_left' . $suffix ] ?? $left );
				$r = (float) ( $a[ 'spacing_right' . $suffix ] ?? $right );

				$style[ $device ]['margin']['left']  = $l . '%';
				$style[ $device ]['margin']['right'] = $r . '%';
				$width = (float) ( $a[ 'type' . $suffix ] ?? ( 'mobile' === $device ? 100 : $a['type'] ) );
				$width = $width > 0 ? $width : ( 'mobile' === $device ? 100 : (float) $a['type'] );
				if ( 'desktop' !== $device && ! is_numeric( $a[ 'type' . $suffix ] ?? '' ) && 'mobile' !== $device ) {
					$width = 50.0;
				}
				$style[ $device ]['maxWidth'] = 'calc(' . $width . '% - ' . ( $l + $r ) . '%)';
			}
		} elseif ( ( $left > 0 || $right > 0 ) && is_numeric( $a['type'] ?? '' ) ) {
			$content['_spacing'] = array( $left, $right, (float) $a['type'] );
		} elseif ( $left > 0 || $right > 0 ) {
			// A fraction type such as 1_2.
			$parts = array_map( 'floatval', explode( '_', (string) ( $a['type'] ?? '1_1' ) ) );
			$content['_spacing'] = array( $left, $right, 100 * $parts[0] / max( 1, $parts[1] ?? 1 ) );
		}

		// Avada gives a column the site's Column Margins unless it sets its own. wee-patch-1272.
		$avada = function_exists( 'get_option' ) ? get_option( 'fusion_options' ) : null;
		foreach ( array( 'top', 'bottom' ) as $side ) {
			$default = is_array( $avada ) ? (string) ( $avada['col_margin'][ $side ] ?? '' ) : '';
			if ( '' !== $default && '' === (string) ( $style['desktop']['margin'][ $side ] ?? '' ) ) {
				$style['desktop']['margin'][ $side ] = $default;
			}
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
		$avada = function_exists( 'get_option' ) ? get_option( 'fusion_options' ) : null;
		if ( is_array( $avada ) ) { // Avada's Title Margins. wee-patch-1273.
			$this->default_margin( $style, (string) ( $avada['title_margin']['top'] ?? '' ), (string) ( $avada['title_margin']['bottom'] ?? '' ) );
		}

		$c = $this->color( $a['text_color'] ?? '' );

		if ( '' !== $c ) {
			$style['desktop']['color'] = $c;
		}

		if ( 'text' !== ( $a['title_type'] ?? 'text' ) ) {
			$this->gap( 'Title effect (' . $a['title_type'] . ') shown as a plain heading' );
		}

		// Dynamic post title: Avada ignores the stored text. wee-patch-1282.
		$dynamic = json_decode( (string) base64_decode( (string) ( $a['dynamic_params'] ?? '' ), true ), true );
		if ( 'post_title' === ( $dynamic['element_content']['data'] ?? '' ) && '' !== (string) ( $this->opts['title'] ?? '' ) ) {
			$raw = esc_html( (string) $this->opts['title'] );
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
		$this->default_margin( $style, '0px', '20px' ); // Avada paragraph spacing. wee-patch-1273.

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
		// Avada ignores a button's own colours and border unless its colour is "custom". wee-patch-1258.
		if ( 'custom' !== ( $a['color'] ?? '' ) ) {
			unset( $a['button_gradient_top_color'], $a['accent_color'], $a['border_color'], $a['border_top'], $a['border_right'], $a['border_bottom'], $a['border_left'] );
		}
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
			if ( 'yes' === ( $a['icon_divider'] ?? '' ) ) {
				$this->gap( 'Button icon divider not carried over' );
			}
		}

		// wee-patch-1262.
		if ( 'right' === ( $a['icon_position'] ?? '' ) ) {
			$content['iconPosition'] = 'after';
		}

		$family = function_exists( 'get_option' ) ? (string) ( ( (array) get_option( 'fusion_options', array() ) )['button_typography']['font-family'] ?? '' ) : ''; // wee-patch-1278.
		// An element font set to an Avada variable has no meaning here. wee-patch-1283.
		if ( '' !== $family ) {
			$style['desktop']['fontFamily'] = $family;
			$style['desktop']['fontWeight'] = $style['desktop']['fontWeight'] ?? '500';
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
				'iconColor' => $this->color( $a['circlecolor'] ?? ( $a['iconcolor'] ?? '' ) ),
				'items' => $items,
				'icon'  => $default,
			),
			$style,
			$this->advanced( $a )
		);
	}

	/**
	 * Boxes that only hold styled small print become one Text element each. wee-patch-1277.
	 *
	 * @param array<string,mixed> $n Content boxes node.
	 * @return array<int,array<string,mixed>>
	 */
	private function footnotes( array $n ): array {
		$out = array();

		foreach ( $n['k'] as $kid ) {
			$a   = $kid['a'] ?? array();
			$raw = (string) ( $kid['r'] ?? '' );

			if ( '' !== trim( ( $a['icon'] ?? '' ) . ( $a['title'] ?? '' ) . ( $a['link'] ?? '' ) . ( $a['image'] ?? '' ) ) ) {
				return array();
			}
			if ( 1 !== preg_match( '~font-size:\s*(\d+px);\s*color:\s*(#[0-9a-fA-F]{3,8});~', $raw, $m ) ) {
				return array();
			}

			$out[] = $this->node(
				'text',
				array( 'html' => esc_html( self::plain( $raw ) ) ),
				array(
					'desktop' => array(
						'fontSize' => $m[1],
						'color'    => $m[2],
					),
				),
				$this->advanced( $n['a'] )
			);
		}

		return $out;
	}

	/**
	 * @param array<string,mixed> $n Content boxes node.
	 * @return array<string,mixed>
	 */
	private function content_boxes( array $n ): array {
		$a       = $n['a'];
		$default = $this->icon( $a['icon'] ?? '', '' ); // wee-patch-1268: no invented star.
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

		// Only text: a Text element, so the boxes' default icon is not added. wee-patch-1269.
		$extra = array_filter( $boxes, static fn( array $b ): bool => '' !== $b['icon'] || '' !== $b['title'] || '' !== $b['link']['url'] );

		if ( array() === $extra ) {
			$html = implode( '<br><br>', array_filter( array_map( static fn( array $b ): string => esc_html( $b['text'] ), $boxes ) ) );

			// The source often greys this footnote with an inline style. wee-patch-1274.
			$look = array();
			$raw  = implode( '', array_map( static fn( array $kid ): string => (string) ( $kid['r'] ?? '' ), $n['k'] ) );
			if ( 1 === preg_match( '~font-size:\s*(\d+px);\s*color:\s*(#[0-9a-fA-F]{3,8});~', $raw, $m ) ) {
				$look['desktop'] = array(
					'fontSize' => $m[1],
					'color'    => $m[2],
				);
			}

			return $this->node( 'text', array( 'html' => $html ), $look, $this->advanced( $a ) );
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
			'iconColor' => $this->color( $a['iconcolor'] ?? '' ),
				'outline'   => (int) ( $a['outercirclebordersize'] ?? 0 ) > 0,
				'boxes'    => $boxes,
		);

		return $this->node( 'content-boxes', $content, array(), $this->advanced( $a ) );
	}

	/**
	 * Neighbouring toggles become one accordion. wee-patch-1253.
	 *
	 * @param array<int,array<string,mixed>> $kids Toggle nodes.
	 * @param array<string,string>           $a    Accordion attributes.
	 * @return array<string,mixed>
	 */
	private function accordion( array $kids, array $a ): array {
		$items = array();
		$open  = 0;

		foreach ( $kids as $kid ) {
			if ( 'fusion_toggle' !== $kid['t'] ) {
				continue;
			}

			$raw = (string) $kid['r'];

			if ( 1 === preg_match( '~\[fusion_~', $raw ) ) {
				$this->gap( 'Elements nested inside a toggle are kept as text' );
			}

			$items[] = array(
				'title'   => self::plain( (string) ( $kid['a']['title'] ?? '' ) ),
				'content' => $this->inline_paragraphs( $raw ),
			);

			if ( 0 === $open && 'yes' === ( $kid['a']['open'] ?? '' ) ) {
				$open = count( $items );
			}
		}

		$content = array(
			'items'      => $items,
			'singleOpen' => false,
			'firstOpen'  => false,
			'openItem'   => $open,
			'icon'       => 'plus',
			'variant'    => 'lines', // wee-patch-1286.
			'titleFont'  => 'heading',
		);
		$style   = array();

		$this->box( $a, 'margin', $style );

		return $this->node( 'accordion', $content, $style, $this->advanced( $a ) );
	}

	/** Accordion rich text has no <p>: paragraphs become a blank line. wee-patch-1253. */
	private function inline_paragraphs( string $html ): string {
		$html = $this->rich( $html );
		$html = preg_replace( '~</p>\s*~i', '<br><br>', $html ) ?? $html;
		$html = preg_replace( '~<p\b[^>]*>~i', '', $html ) ?? $html;

		return trim( preg_replace( '~(?:<br\s*/?>\s*)+$~i', '', $html ) ?? $html );
	}

	/**
	 * @param array<string,string> $a Attributes.
	 * @return array<string,mixed>
	 */
	private function font_icon( array $a ): array {
		$style = array();
		$c     = $this->color( $a['iconcolor'] ?? '' );

		if ( '' !== $c ) {
			$style['desktop']['color'] = $c;
		}

		$this->resp( $a, 'alignment', 'textAlign', $style );
		$this->box( $a, 'margin', $style );

		if ( 'yes' === ( $a['spin'] ?? '' ) || 'yes' === ( $a['circle'] ?? '' ) ) {
			$this->gap( 'Icon spin or circle not carried over' );
		}

		$content = array(
			'slug' => $this->icon( $a['icon'] ?? '', 'star' ),
			'size' => max( 8, min( 512, (int) ( $a['size'] ?? 24 ) ) ),
		);
		$link    = trim( $a['link'] ?? '' );

		if ( '' !== $link ) {
			$content['link'] = array(
				'url'    => $link,
				'target' => '_blank' === ( $a['linktarget'] ?? '' ) ? '_blank' : '',
				'rel'    => '',
			);
		}

		return $this->node( 'icon', $content, $style, $this->advanced( $a ) );
	}

	/**
	 * @param array<string,mixed> $n Pricing table node.
	 * @return array<int,array<string,mixed>>
	 */
	private function pricing( array $n ): array {
		$plans = array();
		$extra = array();

		foreach ( $n['k'] as $col ) {
			if ( 'fusion_pricing_column' !== $col['t'] ) {
				continue;
			}

			$plan  = array(
				'name'          => self::plain( (string) ( $col['a']['title'] ?? '' ) ),
				'topLabel'      => '',
				'tagline'       => '',
				'monthly'       => '',
				'yearly'        => '',
				'featured'      => 'yes' === ( $col['a']['standout'] ?? '' ),
				'featuresLabel' => '',
				'buttonText'    => '',
				'buttonIcon'    => '',
			);
			$lines = array();

			foreach ( $col['k'] as $kid ) {
				if ( 'fusion_pricing_price' === $kid['t'] ) {
					$cur   = (string) ( $kid['a']['currency'] ?? '' );
					$price = (string) ( $kid['a']['price'] ?? '' );

					$plan['monthly'] = 'right' === ( $kid['a']['currency_position'] ?? '' ) ? $price . $cur : $cur . $price;
					$plan['perText'] = self::plain( (string) ( $kid['a']['time'] ?? '' ) );
				} elseif ( 'fusion_pricing_row' === $kid['t'] ) {
					$lines[] = self::plain( (string) $kid['r'] );
				} elseif ( 'fusion_pricing_footer' === $kid['t'] ) {
					$pos = 0;
					foreach ( $this->parse( (string) $kid['r'], $pos, null ) as $f ) {
						if ( 'fusion_button' === $f['t'] && '' === $plan['buttonText'] ) {
							$plan['buttonText'] = self::plain( (string) $f['r'] );
							$plan['buttonLink'] = array(
								'url'    => trim( $f['a']['link'] ?? '' ),
								'target' => '',
								'rel'    => '',
							);
						} else {
							$extra = array_merge( $extra, $this->map_node( $f ) );
						}
					}
				}
			}

			$plan['features'] = implode( "\n", $lines );
			$plans[]          = $plan;
		}

		if ( array() === $plans ) {
			return $extra;
		}

		$table = $this->node(
			'pricing-table',
			array(
				'plans'         => $plans,
				'showSwitch'    => false,
				'defaultPeriod' => 'monthly',
				'currency'      => '',
				'noteRight'     => '',
			),
			array(),
			$this->advanced( $n['a'] )
		);

		return array_merge( array( $table ), $extra );
	}

	/**
	 * Avada FAQ element: the questions are posts, given in the `faqs` option. wee-patch-1253.
	 *
	 * @param array<string,string> $a Attributes.
	 * @return array<int,array<string,mixed>>
	 */
	private function faq( array $a ): array {
		$items = array();

		foreach ( (array) ( $this->opts['faqs'] ?? array() ) as $faq ) {
			if ( ! is_array( $faq ) ) {
				continue;
			}

			$items[] = array(
				'question' => self::plain( (string) ( $faq['question'] ?? '' ) ),
				'answer'   => $this->inline_paragraphs( (string) ( $faq['answer'] ?? '' ) ),
				'category' => (string) ( $faq['category'] ?? '' ),
			);
		}

		if ( array() === $items ) {
			$this->gap( 'FAQ list: no questions given' );

			return array();
		}

		return array( $this->node( 'faq', array( 'items' => $items, 'filters' => 'no' ), array(), $this->advanced( $a ) ) );
	}

	/**
	 * @param array<string,mixed> $n Images node.
	 * @return array<string,mixed>
	 */
	private function images( array $n ): array {
		$items = array();

		foreach ( $n['k'] as $kid ) {
			if ( 'fusion_image' !== $kid['t'] ) {
				continue;
			}

			$url = trim( $kid['a']['image'] ?? '' );
			$id  = (int) explode( '|', (string) ( $kid['a']['image_id'] ?? '' ) )[0];

			if ( '' === $url && $id > 0 ) {
				$url = (string) ( $this->opts['images'][ $id ] ?? '' );
			}

			if ( '' !== $url ) {
				$items[] = array(
					'image'   => array(
						'id'  => 0,
						'url' => $url,
						'alt' => (string) ( $kid['a']['alt'] ?? '' ),
					),
					'title'   => '',
					'caption' => '',
				);
			}
		}

		return $this->node( 'gallery', array( 'items' => $items, 'columns' => max( 1, min( 6, count( $items ) ) ) ), array(), $this->advanced( $n['a'] ) );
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
	/**
	 * Avada column spacing is a percent of the row, less half its 4% column gutter on the row edge. wee-patch-1273.
	 *
	 * @param array<int,array<string,mixed>> $nodes Columns of one section.
	 * @return array<int,array<string,mixed>>
	 */
	private function side_spacing( array $nodes ): array {
		$used = 0.0;
		foreach ( $nodes as $i => $node ) {
			$sp = $node['content']['_spacing'] ?? null;
			unset( $nodes[ $i ]['content']['_spacing'] );
			$width = is_array( $sp ) ? $sp[2] : 0.0;
			$first = $used < 1.0;
			$used += $width > 0 ? $width : 100.0;
			$last  = $used > 99.0;
			if ( $last ) {
				$used = 0.0;
			}
			if ( ! is_array( $sp ) ) {
				continue;
			}
			foreach ( array( 'left' => array( $sp[0], $first ), 'right' => array( $sp[1], $last ) ) as $side => $v ) {
				if ( '' !== (string) ( $nodes[ $i ]['style']['desktop']['padding'][ $side ] ?? '' ) ) {
					continue;
				}
				$value = $v[1] ? max( 0.0, $v[0] - 2 ) . '%' : 'calc(' . $v[0] . '% - 10px)';
				$nodes[ $i ]['style']['desktop']['padding'][ $side ] = $value;
				$nodes[ $i ]['style']['tablet']['padding'][ $side ]  = '0px';
				$nodes[ $i ]['style']['mobile']['padding'][ $side ]  = '0px';
			}
		}

		return $nodes;
	}

	/**
	 * @param array<string,mixed> $style Node style.
	 */
	private function default_margin( array &$style, string $top, string $bottom ): void {
		foreach ( array( 'top' => $top, 'bottom' => $bottom ) as $side => $value ) {
			if ( '' !== $value && '' === (string) ( $style['desktop']['margin'][ $side ] ?? '' ) ) {
				$style['desktop']['margin'][ $side ] = $value;
			}
		}
	}

	private function node( string $type, array $content, array $style, array $advanced, array $children = array() ): array {
		$this->count[ $type ] = ( $this->count[ $type ] ?? 0 ) + 1;

		// A flex item only moves with align-self. wee-patch-1283.
		if ( in_array( $type, array( 'button', 'icon' ), true ) ) {
			foreach ( $style as $device => $set ) {
				$to = array( 'center' => 'center', 'right' => 'flex-end', 'left' => 'flex-start' )[ $set['textAlign'] ?? '' ] ?? '';
				if ( '' !== $to ) {
					$style[ $device ]['alignSelf'] = $to;
				}
			}
		}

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
	 * Avada menu: the WordPress menu of the same slug or name. wee-patch-1255.
	 *
	 * @param array<string,string> $a Attributes.
	 * @return array<string,mixed>
	 */
	private function menu( array $a ): array {
		$want = (string) ( $a['menu'] ?? '' );
		$term = '' !== $want && function_exists( 'wp_get_nav_menu_object' ) ? wp_get_nav_menu_object( $want ) : false;

		if ( ! $term ) {
			$this->gap( 'Menu not found on this site: ' . $want );
		}

		$column  = 'column' === ( $a['direction'] ?? '' );
		$content = array(
			'menu'       => $term ? (string) $term->term_id : '',
			'layout'     => $column ? 'vertical' : 'horizontal',
			'breakpoint' => $column ? 'none' : 'tablet',
		);

		$style = array();
		if ( 'center' === ( $a['justify_content'] ?? '' ) ) {
			$style['desktop']['textAlign']     = 'center';
			$style['desktop']['weeNavJustify'] = 'center'; // wee-patch-1275.
			if ( 'column' !== ( $a['direction'] ?? '' ) ) {
				$style['desktop']['minHeight'] = '72px'; // Measured Avada menu row. wee-patch-1277.
			}
		}
		$family = trim( $a['fusion_font_family_typography'] ?? '' );
		if ( '' !== $family ) {
			$style['desktop']['fontFamily'] = $family;
		}
		$active = trim( $a['active_color'] ?? '' );
		if ( '' !== $active && ! $column ) { // wee-patch-1281.
			$content['itemStyle']              = 'underline';
			$style['desktop']['weeNavActive'] = $active;
			$style['desktop']['weeNavHover']  = $active;
			$style['desktop']['weeNavSubPad'] = '14px 10px';
		}
		if ( 'yes' === ( $a['dropdown_carets'] ?? '' ) ) {
			$content['carets'] = true;
		}
		$size = self::len( $a['font_size'] ?? '' );
		if ( '' !== $size ) {
			$style['desktop']['fontSize'] = $size;
		}
		if ( '' !== trim( $a['fusion_font_variant_typography'] ?? '' ) ) {
			$style['desktop']['fontWeight'] = trim( $a['fusion_font_variant_typography'] );
		}
		if ( '' !== trim( $a['active_border_bottom'] ?? '' ) && '0px' !== $a['active_border_bottom'] ) {
			$content['itemStyle'] = 'underline';
		}

		return $this->node( 'nav-menu', $content, $style, $this->advanced( $a ) );
	}

	/**
	 * Avada social links to Social Icons.
	 *
	 * @param array<string,string> $a Attributes.
	 * @return array<int,array<string,mixed>>
	 */
	private function social( array $a ): array {
		$keys  = array( 'facebook' => 'facebook', 'twitter' => 'x', 'instagram' => 'instagram', 'linkedin' => 'linkedin', 'youtube' => 'youtube', 'tiktok' => 'tiktok', 'github' => 'github', 'pinterest' => 'pinterest', 'whatsapp' => 'whatsapp', 'telegram' => 'telegram', 'email' => 'email', 'rss' => 'rss' );
		$items = array();

		foreach ( $keys as $attr => $network ) {
			$url = trim( (string) ( $a[ $attr ] ?? '' ) );
			if ( '' === $url ) {
				continue;
			}
			if ( 'email' === $network && false === strpos( $url, ':' ) ) {
				$url = 'mailto:' . $url;
			}
			if ( 'whatsapp' === $network && 0 !== strpos( $url, 'http' ) && '#' !== $url ) {
				$url = 'https://wa.me/' . preg_replace( '/\D/', '', $url );
			}
			$items[] = array( 'network' => $network, 'url' => $url, 'label' => '' );
		}

		if ( '' !== trim( (string) ( $a['phone'] ?? '' ) ) ) {
			$this->gap( 'Social links phone icon has no counterpart' );
		}

		return array() === $items ? array() : array( $this->node( 'social-icons', array( 'items' => $items ), array(), $this->advanced( $a ) ) );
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
	 * Border, corner radius and shadow of a card column. wee-patch-1261.
	 *
	 * @param array<string,string> $a     Attributes.
	 * @param array<string,mixed>  $style Style (by reference).
	 */
	private function card( array $a, array &$style ): void {
		$width = self::len( $a['border_sizes_right'] ?? $a['border_sizes_top'] ?? '' );
		$color = $this->color( $a['border_color'] ?? '' );

		if ( '' !== $width && '0px' !== $width && '' !== $color ) {
			$style['desktop']['borderWidth'] = $width;
			$style['desktop']['borderStyle'] = '' !== ( $a['border_style'] ?? '' ) ? $a['border_style'] : 'solid';
			$style['desktop']['borderColor'] = $color;
		}

		$radius = self::len( $a['border_radius_top_left'] ?? '' );

		if ( '' !== $radius ) {
			$style['desktop']['borderRadius'] = $radius;
		}

		if ( 'yes' === ( $a['box_shadow'] ?? '' ) ) {
			$shadow = $this->color( $a['box_shadow_color'] ?? '' );
			$style['desktop']['boxShadow'] = implode( ' ', array(
				self::len( $a['box_shadow_horizontal'] ?? '' ) ?: '0px',
				self::len( $a['box_shadow_vertical'] ?? '' ) ?: '0px',
				self::len( $a['box_shadow_blur'] ?? '' ) ?: '0px',
				self::len( $a['box_shadow_spread'] ?? '' ) ?: '0px',
				'' !== $shadow ? $shadow : 'rgba(0,0,0,0.1)',
			) );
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

		// The Text element is inline only: keep blocks as line breaks. wee-patch-1284.
		$html = (string) preg_replace_callback(
			'~\[[a-z][^\]]*\]~i',
			// Unquoted values: the rich text filter turns quotes into entities. wee-patch-1285.
			static fn( array $m ): string => (string) preg_replace( '~="([\w-]+)"~', '=$1', str_replace( array( '&quot;', '&#8221;', '&#8220;', '&#8243;', '”', '“', '″' ), '"', $m[0] ) ),
			$html
		);
		$html = wpautop( $html );
		$html = (string) preg_replace( '~<h[1-6]\b[^>]*>(.*?)</h[1-6]>~is', '<strong>$1</strong><br><br>', $html );
		$html = (string) preg_replace( '~<li\b[^>]*>~i', '• ', $html );
		$html = (string) preg_replace( array( '~</li>~i', '~</p>|<hr\b[^>]*>~i' ), array( '<br>', '<br><br>' ), $html );
		$html = (string) preg_replace( '~</?(p|div|ul|ol|blockquote)\b[^>]*>~i', '', $html );
		$html = (string) preg_replace( array( '~<br\s*/?>\s*~i', '~(<br>){3,}~' ), array( '<br>', '<br><br>' ), $html );

		return trim( (string) preg_replace( '~^(<br>)+|(<br>)+$~', '', trim( $html ) ) );
	}
}
