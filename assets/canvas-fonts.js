/**
 * Typography panel of the canvas text toolbar (wee-patch-1311), as the "A"
 * button of Avada Live's inline toolbar: family, variant, size, line height
 * and letter spacing for the selected text (all of it when nothing is
 * selected). Saved as a span style. Plain ES5, no build step.
 *
 * @package WeeBuilder
 * @license GPL-2.0-or-later
 */
( function ( window, document ) {
	'use strict';

	var core = window.weeCanvasCore;
	var api = core && core.inlineApi;
	var WEIGHTS = [ '100', '200', '300', '400', '500', '600', '700', '800', '900' ];

	if ( ! api ) {
		return;
	}

	function each( list, fn ) {
		var i;
		for ( i = 0; i < list.length; i++ ) {
			fn( list[ i ], i );
		}
	}

	// The text nodes of the range, its two ends split off.
	function textsIn( root, range ) {
		var walker = document.createTreeWalker( root, 4 );
		var start = range.startContainer;
		var end = range.endContainer;
		var so = range.startOffset;
		var eo = range.endOffset;
		var found = [];
		var t;
		var probe;
		while ( ( t = walker.nextNode() ) ) {
			probe = document.createRange();
			probe.selectNodeContents( t );
			if ( range.compareBoundaryPoints( 3, probe ) < 0 && range.compareBoundaryPoints( 1, probe ) > 0 ) {
				found.push( t );
			}
		}
		return found.map( function ( node ) {
			var cut = node;
			if ( node === end && eo < node.nodeValue.length ) {
				node.splitText( eo );
			}
			if ( node === start && so > 0 ) {
				cut = node.splitText( so );
			}
			return cut;
		} ).filter( function ( node ) {
			return node.nodeValue !== '';
		} );
	}

	function declarations( el ) {
		return String( el.getAttribute( 'style' ) || '' ).split( ';' ).map( function ( d ) {
			return d.replace( /^\s+|\s+$/g, '' );
		} ).filter( function ( d ) {
			return d !== '';
		} );
	}

	// Sets (or with '' removes) one property of a span's style, keeping the rest.
	function setStyle( el, prop, value ) {
		var list = declarations( el ).filter( function ( d ) {
			return d.split( ':' )[ 0 ].replace( /\s+$/, '' ).toLowerCase() !== prop;
		} );
		if ( value !== '' ) {
			list.push( prop + ':' + value );
		}
		if ( list.length ) {
			el.setAttribute( 'style', list.join( ';' ) );
		} else {
			el.removeAttribute( 'style' );
		}
	}

	function isSpan( el ) {
		return String( el.nodeName ).toLowerCase() === 'span';
	}

	// Applies one property to the range; returns the range over the same text.
	function applyStyle( root, range, prop, value ) {
		var targets = [];
		var out;
		each( textsIn( root, range ), function ( text ) {
			var parent = text.parentNode;
			var span = parent;
			var up;
			if ( parent === root || ! isSpan( parent ) || parent.childNodes.length !== 1 ) {
				span = document.createElement( 'span' );
				parent.insertBefore( span, text );
				span.appendChild( text );
			}
			setStyle( span, prop, value );
			if ( value === '' ) {
				for ( up = span.parentNode; up && up !== root; up = up.parentNode ) {
					if ( isSpan( up ) ) {
						setStyle( up, prop, '' );
					}
				}
			}
			targets.push( span );
		} );
		if ( ! targets.length ) {
			return range;
		}
		out = document.createRange();
		out.setStart( targets[ 0 ].firstChild, 0 );
		out.setEnd( targets[ targets.length - 1 ].lastChild, targets[ targets.length - 1 ].lastChild.nodeValue.length );
		return out;
	}

	// A typed value in the saved form, or null when it is not one.
	function clean( prop, raw ) {
		var v = String( raw ).replace( /^\s+|\s+$/g, '' ).toLowerCase();
		var m;
		if ( v === '' ) {
			return '';
		}
		m = /^(-?(?:\d+|\d*\.\d+))(px|em|rem|%)?$/.exec( v );
		if ( ! m || ( m[ 1 ].charAt( 0 ) === '-' && prop !== 'letter-spacing' ) ) {
			return null;
		}
		if ( m[ 2 ] ) {
			return m[ 1 ] + m[ 2 ];
		}
		return prop === 'line-height' ? m[ 1 ] : m[ 1 ] + 'px';
	}

	// The preview needs the Google family before the server render brings it.
	function loadFont( name ) {
		var link = document.createElement( 'link' );
		link.rel = 'stylesheet';
		link.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent( name ).replace( /%20/g, '+' ) + ':wght@' + WEIGHTS.join( ';' ) + '&display=swap';
		document.head.appendChild( link );
	}

	function row( panel, label, control ) {
		var wrap = document.createElement( 'label' );
		var text = document.createElement( 'span' );
		wrap.className = 'wee-rtb__row';
		text.appendChild( document.createTextNode( label ) );
		control.setAttribute( 'aria-label', label );
		wrap.appendChild( text );
		wrap.appendChild( control );
		panel.appendChild( wrap );
		return control;
	}

	function option( parent, value, label ) {
		var el = document.createElement( 'option' );
		el.value = value;
		el.appendChild( document.createTextNode( label ) );
		parent.appendChild( el );
	}

	function input( type ) {
		var el = document.createElement( 'input' );
		el.setAttribute( 'type', type );
		el.className = 'wee-rtb__field';
		return el;
	}

	function fillFamilies( select, query ) {
		var groups = {};
		var q = String( query ).toLowerCase();
		var keep = select.value;
		while ( select.firstChild ) {
			select.removeChild( select.firstChild );
		}
		option( select, '', core.t( 'fontDefault', 'Default' ) );
		each( core.config.fonts || [], function ( font ) {
			if ( q && font.label.toLowerCase().indexOf( q ) === -1 ) {
				return;
			}
			if ( ! groups[ font.group ] ) {
				groups[ font.group ] = document.createElement( 'optgroup' );
				groups[ font.group ].setAttribute( 'label', font.group );
				select.appendChild( groups[ font.group ] );
			}
			option( groups[ font.group ], font.value, font.label );
		} );
		select.value = keep;
	}

	function computed( node, range ) {
		var at = range && node.contains( range.startContainer ) ? range.startContainer : node;
		if ( at.nodeType === 1 && at.firstChild ) {
			at = at.childNodes[ range ? range.startOffset : 0 ] || at;
		}
		return window.getComputedStyle( at.nodeType === 1 ? at : at.parentNode );
	}

	function build( node, range ) {
		var panel = document.createElement( 'div' );
		var now = computed( node, range );
		var search = input( 'search' );
		var family = document.createElement( 'select' );
		var variant = document.createElement( 'select' );
		panel.className = 'wee-rtb__font';
		search.setAttribute( 'placeholder', core.t( 'fontSearch', 'Search Font Families' ) );
		search.setAttribute( 'aria-label', core.t( 'fontSearch', 'Search Font Families' ) );
		panel.appendChild( search );
		family.className = variant.className = 'wee-rtb__field';
		row( panel, core.t( 'fontFamily', 'Family' ), family );
		row( panel, core.t( 'fontVariant', 'Variant' ), variant );
		fillFamilies( family, '' );
		option( variant, '', core.t( 'fontDefault', 'Default' ) );
		each( WEIGHTS, function ( w ) {
			option( variant, w, w );
		} );

		function apply( prop, value ) {
			if ( value !== null ) {
				api.apply( function ( target, held ) {
					return applyStyle( target, held, prop, value );
				} );
			}
		}

		search.addEventListener( 'input', function () {
			fillFamilies( family, search.value );
		} );
		family.addEventListener( 'change', function () {
			var chosen = family.value;
			each( core.config.fonts || [], function ( font ) {
				if ( font.value === chosen && font.google ) {
					loadFont( chosen );
				}
			} );
			apply( 'font-family', chosen );
		} );
		variant.addEventListener( 'change', function () {
			apply( 'font-weight', variant.value );
		} );
		each( [
			[ 'font-size', 'fontSizeLabel', 'Font Size', now.fontSize ],
			[ 'line-height', 'lineHeightLabel', 'Line Height', now.lineHeight ],
			[ 'letter-spacing', 'letterSpacingLabel', 'Letter Spacing', now.letterSpacing ],
		], function ( item ) {
			var field = row( panel, core.t( item[ 1 ], item[ 2 ] ), input( 'text' ) );
			field.setAttribute( 'data-prop', item[ 0 ] );
			field.setAttribute( 'placeholder', item[ 3 ] === 'normal' ? '' : item[ 3 ] || '' );
			field.addEventListener( 'change', function () {
				var value = clean( item[ 0 ], field.value );
				apply( item[ 0 ], value );
			} );
		} );
		return panel;
	}

	api.tools.font = build;
	// wee-patch-1314: a click in the editor outside the canvas saves the text.
	if ( window.addEventListener ) {
		window.addEventListener( 'blur', function ( event ) {
			if ( event.target === window ) {
				api.commit();
			}
		} );
	}
	core.typography = { applyStyle: applyStyle, clean: clean };
} )( window, document );
