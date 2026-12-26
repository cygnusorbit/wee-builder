/**
 * Wee-Builder motion: scroll entrance animations (+ stagger and text reveal),
 * parallax, hover tilt, the scroll progress bar and the custom cursor.
 * Plain ES5, no dependencies, no GSAP. Everything is skipped (content simply
 * shows) when the visitor prefers reduced motion or the browser lacks
 * IntersectionObserver.
 *
 * Markup contract (written by src/Model/NodeFeatures.php):
 *   data-wee-anim="fade-up" data-wee-delay="200" data-wee-dur="700"
 *   data-wee-stagger="80" data-wee-repeat="1" data-wee-parallax="20"
 *   data-wee-reveal="words|chars"  class="wee-hover-tilt"
 *
 * @package WeeBuilder
 * @license GPL-2.0-or-later
 */
( function ( window, document ) {
	'use strict';

	var reduced = !! ( window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches );
	var canObserve = 'IntersectionObserver' in window;
	// wee-patch-292: WeellooW Options > Builder Elements > Animations.
	var weeCfg = window.weeBuilderMotion || {};
	if ( 'off' === weeCfg.status || ( 'desktop' === weeCfg.status && window.matchMedia && window.matchMedia( '(max-width: 767px)' ).matches ) ) {
		reduced = true;
	}
	var weeIo = 'top-mid-of-view' === weeCfg.offset ? { threshold: 0, rootMargin: '0px 0px -50% 0px' } : ( 'bottom-in-view' === weeCfg.offset ? { threshold: 1, rootMargin: '0px' } : { threshold: 0.15, rootMargin: '0px 0px -5% 0px' } );

	function each( selector, fn, root ) {
		var list = ( root || document ).querySelectorAll( selector );
		for ( var i = 0; i < list.length; i++ ) {
			fn( list[ i ] );
		}
	}

	function num( el, name, fallback ) {
		var v = parseInt( el.getAttribute( 'data-wee-' + name ), 10 );
		return isFinite( v ) ? v : fallback;
	}

	function show( el ) {
		el.classList.add( 'is-in' );
	}

	/* --- text reveal: wrap each word / character in a masked span --- */
	function splitText( el ) {
		if ( el.getAttribute( 'data-wee-split' ) || el.children.length > 0 ) {
			return;
		}
		var text = el.textContent;
		if ( ! text || ! text.replace( /\s+/g, '' ) ) {
			return;
		}
		var mode = el.getAttribute( 'data-wee-reveal' ) === 'chars' ? 'chars' : 'words';
		var parts = text.split( /(\s+)/ );
		var html = '';
		var n = 0;
		var esc = function ( t ) {
			return t.replace( /&/g, '&amp;' ).replace( /</g, '&lt;' );
		};
		for ( var i = 0; i < parts.length; i++ ) {
			var p = parts[ i ];
			if ( /^\s+$/.test( p ) ) {
				html += ' ';
				continue;
			}
			if ( mode === 'chars' ) {
				// Characters of one word stay together so a line never breaks mid-word.
				var chars = p.split( '' );
				html += '<span class="wee-wd" style="display:inline-block;white-space:nowrap">';
				for ( var c = 0; c < chars.length; c++ ) {
					html += '<span class="wee-w" aria-hidden="true"><span style="--i:' + n + '">' + esc( chars[ c ] ) + '</span></span>';
					n++;
				}
				html += '</span>';
				continue;
			}
			html += '<span class="wee-w" aria-hidden="true"><span style="--i:' + n + '">' + esc( p ) + '</span></span>';
			n++;
		}
		el.setAttribute( 'aria-label', text );
		el.setAttribute( 'data-wee-split', '1' );
		el.innerHTML = html;
	}

	/* --- entrance animations --- */
	function prepare( el ) {
		var delay = num( el, 'delay', 0 );
		var dur = num( el, 'dur', 700 );
		el.style.setProperty( '--wee-delay', delay + 'ms' );
		el.style.setProperty( '--wee-dur', dur + 'ms' );
		var stagger = num( el, 'stagger', 0 );
		if ( stagger > 0 ) {
			for ( var i = 0; i < el.children.length; i++ ) {
				el.children[ i ].style.setProperty( '--wee-delay', delay + i * stagger + 'ms' );
				el.children[ i ].classList.add( 'wee-stagger-child' );
			}
		}
	}

	function initReveal( root ) {
		var targets = [];
		each( '[data-wee-anim],[data-wee-reveal]', function ( el ) {
			if ( el.getAttribute( 'data-wee-motion-ready' ) ) {
				return;
			}
			el.setAttribute( 'data-wee-motion-ready', '1' );
			if ( el.getAttribute( 'data-wee-reveal' ) && 'pull' !== el.getAttribute( 'data-wee-reveal' ) && ! reduced ) {
				splitText( el );
			}
			prepare( el );
			targets.push( el );
		}, root );

		if ( reduced || ! canObserve ) {
			targets.forEach( show );
			return;
		}

		var io = new window.IntersectionObserver( function ( entries ) {
			entries.forEach( function ( entry ) {
				var el = entry.target;
				if ( entry.isIntersecting ) {
					show( el );
					if ( ! el.getAttribute( 'data-wee-repeat' ) ) {
						io.unobserve( el );
					}
				} else if ( el.getAttribute( 'data-wee-repeat' ) ) {
					el.classList.remove( 'is-in' );
				}
			} );
		}, weeIo );

		targets.forEach( function ( el ) {
			io.observe( el );
		} );
	}

	/* --- parallax: vertical offset from the element's distance to the viewport centre --- */
	var parallaxEls = [];
	var ticking = false;

	function updateParallax() {
		ticking = false;
		var vh = window.innerHeight || 1;
		for ( var i = 0; i < parallaxEls.length; i++ ) {
			var el = parallaxEls[ i ];
			var r = el.getBoundingClientRect();
			if ( r.bottom < -200 || r.top > vh + 200 ) {
				continue;
			}
			var offset = ( r.top + r.height / 2 - vh / 2 ) / vh;
			if ( el.hasAttribute( 'data-wee-parallax' ) ) {
				el.style.setProperty( '--wee-py', ( -offset * num( el, 'parallax', 0 ) * 2 ).toFixed( 1 ) + 'px' );
			}
			// Sideways slide: a positive number moves right while scrolling down.
			if ( el.hasAttribute( 'data-wee-slide' ) ) {
				el.style.setProperty( '--wee-px', ( -offset * num( el, 'slide', 0 ) * ( window.innerWidth || 1 ) / 100 ).toFixed( 1 ) + 'px' );
			}
		}
	}

	function onScroll() {
		if ( ! ticking ) {
			ticking = true;
			window.requestAnimationFrame( updateParallax );
		}
	}

	function initParallax( root ) {
		if ( reduced ) {
			return;
		}
		each( '[data-wee-parallax],[data-wee-slide]', function ( el ) {
			if ( el.getAttribute( 'data-wee-px-ready' ) ) {
				return;
			}
			el.setAttribute( 'data-wee-px-ready', '1' );
			parallaxEls.push( el );
		}, root );
		if ( parallaxEls.length ) {
			window.addEventListener( 'scroll', onScroll, { passive: true } );
			window.addEventListener( 'resize', onScroll );
			updateParallax();
		}
	}

	/* --- hover tilt --- */
	function initTilt( root ) {
		if ( reduced ) {
			return;
		}
		each( '.wee-hover-tilt', function ( el ) {
			if ( el.getAttribute( 'data-wee-tilt-ready' ) ) {
				return;
			}
			el.setAttribute( 'data-wee-tilt-ready', '1' );
			el.addEventListener( 'pointermove', function ( e ) {
				if ( e.pointerType === 'touch' ) {
					return;
				}
				var r = el.getBoundingClientRect();
				var x = ( e.clientX - r.left ) / r.width - 0.5;
				var y = ( e.clientY - r.top ) / r.height - 0.5;
				el.style.transform = 'perspective(800px) rotateX(' + ( -y * 8 ).toFixed( 2 ) + 'deg) rotateY(' + ( x * 8 ).toFixed( 2 ) + 'deg)';
			} );
			el.addEventListener( 'pointerleave', function () {
				el.style.transform = '';
			} );
		}, root );
	}

	/* --- scroll progress bar --- */
	function initProgress( root ) {
		each( '[data-wee-scroll-progress]', function ( bar ) {
			if ( bar.getAttribute( 'data-wee-ready' ) ) {
				return;
			}
			bar.setAttribute( 'data-wee-ready', '1' );
			var fill = bar.querySelector( '.wee-scroll-progress__fill' );
			function update() {
				var h = document.documentElement;
				var max = h.scrollHeight - h.clientHeight;
				var p = max > 0 ? Math.min( 1, Math.max( 0, ( window.pageYOffset || h.scrollTop ) / max ) ) : 0;
				if ( fill ) {
					fill.style.transform = 'scaleX(' + p.toFixed( 4 ) + ')';
				}
				bar.setAttribute( 'aria-valuenow', String( Math.round( p * 100 ) ) );
			}
			window.addEventListener( 'scroll', update, { passive: true } );
			window.addEventListener( 'resize', update );
			update();
		}, root );
	}

	/* --- custom cursor (fine pointers only) --- */
	function initCursor( root ) {
		if ( reduced || ! window.matchMedia || ! window.matchMedia( '(hover: hover) and (pointer: fine)' ).matches ) {
			return;
		}
		each( '[data-wee-cursor]', function ( dot ) {
			if ( dot.getAttribute( 'data-wee-ready' ) ) {
				return;
			}
			dot.setAttribute( 'data-wee-ready', '1' );
			document.documentElement.classList.add( 'wee-has-cursor' );
			var x = 0;
			var y = 0;
			var cx = 0;
			var cy = 0;
			var raf = 0;
			function loop() {
				cx += ( x - cx ) * 0.2;
				cy += ( y - cy ) * 0.2;
				dot.style.transform = 'translate3d(' + cx.toFixed( 1 ) + 'px,' + cy.toFixed( 1 ) + 'px,0)';
				raf = window.requestAnimationFrame( loop );
			}
			document.addEventListener( 'pointermove', function ( e ) {
				x = e.clientX;
				y = e.clientY;
				dot.classList.add( 'is-on' );
				if ( ! raf ) {
					cx = x;
					cy = y;
					raf = window.requestAnimationFrame( loop );
				}
				var t = e.target;
				dot.classList.toggle( 'is-link', !! ( t && t.closest && t.closest( 'a,button,[role="button"],input,select,textarea,label' ) ) );
			} );
			document.addEventListener( 'pointerleave', function () {
				dot.classList.remove( 'is-on' );
			} );
		}, root );
	}


	/* --- section rail: names fly letter by letter (patch 367) --- */
	function easeIO( t ) {
		return t < 0.5 ? 4 * t * t * t : 1 - Math.pow( -2 * t + 2, 3 ) / 2;
	}

	function clamp01( v ) {
		return v < 0 ? 0 : ( v > 1 ? 1 : v );
	}

	function initRailFly( rail, items, heroEl ) {
		var FS = 13;
		var layer = document.createElement( 'div' );
		layer.className = 'wee-rail__fly';
		layer.setAttribute( 'aria-hidden', 'true' );
		rail.appendChild( layer );
		var side = rail.classList.contains( 'wee-rail--left' ) ? -1 : 1;

		function hitFor( el ) {
			var hit = document.createElement( 'a' );
			hit.className = 'wee-rail__hit';
			hit.href = '#' + ( el.id || '' );
			hit.tabIndex = -1;
			hit.setAttribute( 'aria-hidden', 'true' );
			layer.appendChild( hit );
			return hit;
		}

		// The big hero word: its own letters are split in place and flown to the rail.
		var hero = null;
		if ( heroEl && heroEl.textContent.replace( /\s+/g, '' ) ) {
			var htext = heroEl.textContent.replace( /\s+/g, ' ' ).trim();
			heroEl.setAttribute( 'aria-label', htext );
			heroEl.textContent = '';
			var hs = [];
			for ( var hi = 0; hi < htext.length; hi++ ) {
				var hsp = document.createElement( 'span' );
				hsp.className = 'wee-rail__hl';
				hsp.setAttribute( 'aria-hidden', 'true' );
				hsp.textContent = htext.charAt( hi ) === ' ' ? ' ' : htext.charAt( hi );
				heroEl.appendChild( hsp );
				hs.push( hsp );
			}
			var hcs = getComputedStyle( heroEl );
			var clones = hs.map( function ( o ) {
				var c = document.createElement( 'span' );
				c.className = 'wee-rail__glyph wee-rail__glyph--hero';
				c.textContent = o.textContent;
				c.style.fontFamily = hcs.fontFamily;
				c.style.fontWeight = hcs.fontWeight;
				c.style.fontStretch = hcs.fontStretch;
				c.style.letterSpacing = 'normal';
				c.style.opacity = '0';
				layer.appendChild( c );
				return c;
			} );
			hero = { el: heroEl, hero: true, text: htext.toUpperCase(), spans: hs, clones: clones, hit: hitFor( heroEl ), adv: [], cum: [], total: 0, cur: 0, u: FS, bx: [], by: [], col: '', docTop: 0 };
		}

		var list = items.map( function ( it ) {
			var text = it.label.toUpperCase();
			var spans = [];
			var chars = text.split( '' );
			for ( var i = 0; i < chars.length; i++ ) {
				var s = document.createElement( 'span' );
				s.className = 'wee-rail__glyph';
				s.textContent = chars[ i ] === ' ' ? ' ' : chars[ i ];
				layer.appendChild( s );
				spans.push( s );
			}
			return { el: it.el, text: text, spans: spans, hit: hitFor( it.el ), adv: [], cum: [], total: 0, cur: 0, u: FS };
		} );
		if ( hero ) {
			list.unshift( hero );
		}

		function measure() {
			list.forEach( function ( w ) {
				var o = 0;
				var i;
				if ( w.hero ) {
					w.u = parseFloat( getComputedStyle( w.el ).fontSize ) || 100;
					w.col = getComputedStyle( w.el ).color;
					for ( i = 0; i < w.clones.length; i++ ) {
						w.clones[ i ].style.fontSize = w.u + 'px';
					}
					w.bx = [];
					w.by = [];
				}
				w.adv = [];
				w.cum = [];
				for ( i = 0; i < w.spans.length; i++ ) {
					var r = w.spans[ i ].getBoundingClientRect();
					var a = r.width || FS * 0.62;
					w.cum.push( o );
					w.adv.push( a );
					o += a;
					if ( w.hero ) {
						w.bx.push( r.left + r.width / 2 );
						w.by.push( r.top + r.height / 2 + ( window.pageYOffset || 0 ) );
					}
				}
				w.total = o;
				if ( w.hero ) {
					w.docTop = Math.min.apply( null, w.by ) - w.u * 0.5;
				}
			} );
		}

		function railWidth() {
			var r = rail.querySelector( '.wee-rail__ruler' );
			return r ? r.getBoundingClientRect().width : parseInt( getComputedStyle( rail ).width, 10 ) || 60;
		}

		var RS = 0.8; // size of a name in the list and on the edge, relative to the title
		var STAG = 0.07;
		var ARC = 36;

		function frame() {
			if ( rail.offsetWidth === 0 ) {
				return false;
			}
			var moving = false;
			var vh = window.innerHeight || 1;
			var vw = document.documentElement.clientWidth || window.innerWidth;
			var sy = window.pageYOffset || 0;
			var rw = railWidth();
			var top = rail.getBoundingClientRect().top;
			var hdr = document.querySelector( '.wee-theme-header, header.wee-theme-part' );
			if ( hdr ) {
				top = Math.max( top, hdr.getBoundingClientRect().bottom );
			}
			top += 16;
			/* patch 418: fly when blue needle touches label */
			var rulerEl = rail.querySelector( '.wee-rail__ruler' );
			var needleY = vh * 0.35;
			if ( rulerEl ) {
				var rRect = rulerEl.getBoundingClientRect();
				var hDoc = document.documentElement;
				var maxScroll = Math.max( 1, hDoc.scrollHeight - vh );
				var fScroll = clamp01( sy / maxScroll );
				var nPad = rail.classList.contains( 'wee-rail--zoom' ) ? 12 : 0;
				needleY = rRect.top + nPad + fScroll * Math.max( 1, ( rulerEl.clientHeight || rRect.height ) - nPad * 2 );
			}
			var zone = vh * 0.2;
			var dz = vh * 0.3;
			var slot = 18;
			var qBottom = vh - 56;
			var n = list.length;
			var st = [];
			var i;
			for ( i = 0; i < n; i++ ) {
				var w1 = list[ i ];
				if ( w1.hero ) {
					var start = Math.max( 0, w1.docTop - vh * 0.45 );
					st.push( { V: 0, flip: clamp01( ( sy - start ) / Math.max( 240, Math.min( vh * 0.55, 480 ) ) ), yq: 0, det: 1 } );
					continue;
				}
				var V = w1.el.getBoundingClientRect().top;
				var fl1 = clamp01( ( needleY - V ) / zone );
				if ( i === 0 && V <= top + 16 ) {
					fl1 = 1; // first section at the top of the page is the current one
				}
				st.push( { V: V, flip: fl1, yq: 0, det: 0 } );
			}
			var e = 0;
			for ( i = n - 1; i >= 0; i-- ) {
				var w0 = list[ i ];
				if ( w0.hero ) {
					continue;
				}
				var len = w0.total * ( FS * RS / w0.u );
				st[ i ].yq = qBottom - slot * e;
				st[ i ].det = clamp01( ( st[ i ].yq + dz - ( st[ i ].V + len ) ) / dz );
				e += 1 - st[ i ].det;
			}
			var lastFlipped = -1;
			var stack = [];
			for ( i = 0; i < n; i++ ) {
				if ( st[ i ].flip > 0.02 ) {
					stack[ i ] = lastFlipped < 0 ? 0 : stack[ lastFlipped ] + 1;
					lastFlipped = i;
				}
			}
			var X0 = side > 0 ? vw - rw - 16 : rw + 16;
			var edgeX = side > 0 ? vw - rw / 2 : rw / 2;
			for ( i = 0; i < n; i++ ) {
				var w = list[ i ];
				var s = st[ i ];
				var N = w.spans.length;
				var cur = i === lastFlipped ? 1 : 0;
				w.cur += ( cur - w.cur ) * 0.18;
				if ( Math.abs( cur - w.cur ) > 0.004 ) {
					moving = true;
				}
				var sc = RS + ( 1.1 - RS ) * w.cur;
				var fQ = FS * RS / w.u;
				var fT = FS * sc / w.u;
				var tAlpha = 0.45 + 0.55 * w.cur;
				var tY = top + ( stack[ i ] || 0 ) * 20 + w.cur * 10;
				var bx = 1e9, bX = -1e9, by = 1e9, bY = -1e9;
				var live = null;
				if ( w.hero ) {
					live = w.spans.map( function ( o ) {
						var q = o.getBoundingClientRect();
						return { x: q.left + q.width / 2, y: q.top + q.height / 2 };
					} );
				}
				for ( var k = 0; k < N; k++ ) {
					var c = w.adv[ k ] * 0.5 + w.cum[ k ];
					var fromEnd = w.total - c;
					var Q = { x: side > 0 ? X0 - fromEnd * fQ : X0 + c * fQ, y: s.yq, r: 0, sc: fQ, a: 0.6 };
					var R = w.hero ? { x: live[ k ].x, y: live[ k ].y, r: 0, sc: 1, a: 1 } : { x: edgeX, y: s.V + ( side > 0 ? fromEnd : c ) * fQ, r: -90 * side, sc: fQ, a: 0.9 };
					var T = { x: side > 0 ? X0 - fromEnd * fT : X0 + c * fT, y: tY, r: 0, sc: fT, a: tAlpha };
					var from, to, p;
					if ( s.flip > 0 ) {
						from = R; to = T; p = s.flip;
					} else if ( s.det < 1 ) {
						from = Q; to = R; p = s.det;
					} else {
						from = R; to = R; p = 1;
					}
					var o = s.flip > 0 ? N - 1 - k : k;
					var O = 1 + ( N - 1 ) * STAG;
					var t = easeIO( clamp01( p * O - o * STAG ) );
					var mx = ( from.x + to.x ) / 2 - side * ARC;
					var my = ( from.y + to.y ) / 2;
					var u = 1 - t;
					var x = u * u * from.x + 2 * u * t * mx + t * t * to.x;
					var y = u * u * from.y + 2 * u * t * my + t * t * to.y;
					var rot = from.r + ( to.r - from.r ) * t;
					var scl = from.sc + ( to.sc - from.sc ) * t;
					var al = from.a + ( to.a - from.a ) * t;
					var sp = w.spans[ k ];
					if ( w.hero ) {
						var cl = w.clones[ k ];
						var fl = s.flip > 0.001;
						sp.style.opacity = fl ? '0' : '';
						cl.style.opacity = fl ? ( 1 - ( 1 - tAlpha ) * t ).toFixed( 2 ) : '0';
						cl.style.color = 'color-mix(in srgb, var(--wee-color-text, #f2f1ee) ' + ( t * 100 ).toFixed( 0 ) + '%, ' + w.col + ')';
						cl.style.transform = 'translate3d(' + x.toFixed( 1 ) + 'px,' + y.toFixed( 1 ) + 'px,0) translate(-50%,-50%) rotate(' + rot.toFixed( 1 ) + 'deg) scale(' + scl.toFixed( 3 ) + ')';
					} else {
						sp.style.transform = 'translate3d(' + x.toFixed( 1 ) + 'px,' + y.toFixed( 1 ) + 'px,0) translate(-50%,-50%) rotate(' + rot.toFixed( 1 ) + 'deg) scale(' + scl.toFixed( 3 ) + ')';
						sp.style.opacity = al.toFixed( 2 );
					}
					if ( x - 8 < bx ) { bx = x - 8; }
					if ( x + 8 > bX ) { bX = x + 8; }
					if ( y - 8 < by ) { by = y - 8; }
					if ( y + 8 > bY ) { bY = y + 8; }
				}
				var h = w.hit.style;
				h.left = bx.toFixed( 0 ) + 'px';
				h.top = by.toFixed( 0 ) + 'px';
				h.width = ( bX - bx ).toFixed( 0 ) + 'px';
				h.height = ( bY - by ).toFixed( 0 ) + 'px';
				h.pointerEvents = by < vh && bY > 0 && ( ! w.hero || s.flip > 0.6 ) ? 'auto' : 'none';
			}
			return moving;
		}

		var ticking = false;
		function queue() {
			if ( ! ticking ) {
				ticking = true;
				window.requestAnimationFrame( function () {
					ticking = false;
					if ( frame() ) {
						queue();
					}
				} );
			}
		}
		function remeasure() {
			measure();
			frame();
		}
		window.addEventListener( 'scroll', queue, { passive: true } );
		window.addEventListener( 'resize', remeasure );
		if ( document.fonts && document.fonts.ready ) {
			document.fonts.ready.then( remeasure );
		}
		remeasure();
		window.setTimeout( remeasure, 600 );
	}

	/* --- section rail (patch 339) --- */

	/* --- section rail ruler: page-scale ticks that zoom to an overview on hover (patch 417: ArtCraft style) --- */
	function initRulerZoom( rail ) {
		var ruler = rail.querySelector( '.wee-rail__ruler' );
		if ( ! ruler || ! rail.hasAttribute( 'data-wee-ruler-zoom' ) || ! window.requestAnimationFrame ) {
			return;
		}
		rail.classList.add( 'wee-rail--zoom' );
		var layer = document.createElement( 'div' );
		layer.className = 'wee-rail__scale';
		var ticks = [];
		var tickAlpha = [];
		var i;
		for ( i = 0; i <= 100; i++ ) {
			var isMajor = i % 5 === 0;
			var t = document.createElement( 'span' );
			t.className = 'wee-rail__tk' + ( isMajor ? ' is-major' : '' );
			if ( isMajor ) {
				t.setAttribute( 'data-n', String( i ) );
			}
			layer.appendChild( t );
			ticks.push( t );
			tickAlpha.push( isMajor ? 0.8 : 0.4 );
		}
		var bracket = document.createElement( 'div' );
		bracket.className = 'wee-rail__bracket';
		var ghost = document.createElement( 'div' );
		ghost.className = 'wee-rail__ghost';
		var needle = document.createElement( 'div' );
		needle.className = 'wee-rail__needle';
		ruler.appendChild( layer );
		ruler.appendChild( bracket );
		ruler.appendChild( ghost );
		ruler.appendChild( needle );
		var digitCols = [];
		var ntag = null;
		var prevDigits = [ -1, -1, -1 ];
		var prevPct = -1;
		if ( rail.querySelector( '[data-wee-rail-pct]' ) ) {
			ntag = document.createElement( 'span' );
			ntag.className = 'wee-rail__tag';
			ntag.setAttribute( 'data-wee-rail-tag-odo', '' );
			var dwrap = document.createElement( 'span' );
			dwrap.className = 'wee-rail__digits';
			for ( var c = 0; c < 3; c++ ) {
				var col = document.createElement( 'span' );
				col.className = 'wee-rail__dcol';
				for ( var d = 0; d < 10; d++ ) {
					var sp = document.createElement( 'span' );
					sp.textContent = String( d );
					col.appendChild( sp );
				}
				dwrap.appendChild( col );
				digitCols.push( col );
			}
			var psym = document.createElement( 'span' );
			psym.className = 'wee-rail__pctsym';
			psym.textContent = '%';
			ntag.appendChild( dwrap );
			ntag.appendChild( psym );
			needle.appendChild( ntag );
		}
		var hover = false;
		var drag = false;
		var moved = 0;
		var startY = 0;
		var p = 0;
		var pend = false;
		var gy = -1;
		var PAD = 12;
		var lastSy = window.pageYOffset || document.documentElement.scrollTop || 0;
		var lastTime = performance.now();
		var vel = 0;
		function geom() {
			var h = document.documentElement;
			var H = ruler.clientHeight || 1;
			return { docH: Math.max( h.scrollHeight, 1 ), vh: window.innerHeight || 1, H: H, base: PAD, span: Math.max( 1, H - PAD * 2 ), sy: window.pageYOffset || h.scrollTop };
		}
		function draw() {
			pend = false;
			var now = performance.now();
			var dt = Math.min( ( now - lastTime ) / 1000, 0.1 ) || 0.016;
			lastTime = now;
			var g = geom();
			var max = Math.max( 1, g.docH - g.vh );
			var f = Math.min( 1, Math.max( 0, g.sy / max ) );
			var instVel = ( g.sy - lastSy ) / dt;
			lastSy = g.sy;
			vel += ( instVel - vel ) * ( 1 - Math.exp( -6 * dt ) );
			var velT = reduced ? 0 : Math.min( 1, Math.abs( vel ) / 3000 );
			var target = hover || drag ? 1 : 0;
			p += ( target - p ) * 0.2;
			if ( Math.abs( target - p ) < 0.002 ) {
				p = target;
			}
			var ny = g.base + f * g.span;
			var focusDocY = f * g.docH;
			var VEL_RADIUS = 180;
			var VEL_MAX = 0.6;
			for ( var k = 0; k < ticks.length; k++ ) {
				var docY = ( k / 100 ) * g.docH;
				var yDoc = ny + ( k / 100 - f ) * g.docH;
				var yOv = g.base + ( k / 100 ) * g.span;
				var y = yDoc + ( yOv - yDoc ) * p;
				var dist = Math.abs( docY - focusDocY );
				var sx = 1;
				var al = tickAlpha[ k ];
				if ( dist < VEL_RADIUS && velT > 0.01 ) {
					var r = 1 - dist / VEL_RADIUS;
					var flare = velT * r * r;
					sx = 1 + VEL_MAX * flare;
					al = Math.min( 1, al + 0.6 * flare );
				}
				ticks[ k ].style.transform = 'translate3d(0,' + y.toFixed( 1 ) + 'px,0) scaleX(' + sx.toFixed( 3 ) + ')';
				ticks[ k ].style.opacity = al.toFixed( 3 );
				ticks[ k ].style.visibility = y < -12 || y > g.H + 12 ? 'hidden' : '';
			}
			needle.style.transform = 'translate3d(0,' + ny.toFixed( 1 ) + 'px,0)';
			needle.style.opacity = Math.min( 1, Math.max( 0, f / 0.03 ) ).toFixed( 3 );
			if ( ntag ) {
				ntag.classList.toggle( 'is-flip', ny > g.H - 26 );
				var pctInt = Math.round( f * 100 );
				if ( pctInt !== prevPct ) {
					prevPct = pctInt;
					var s = String( pctInt );
					while ( s.length < 3 ) {
						s = '0' + s;
					}
					for ( var d = 0; d < 3; d++ ) {
						var dv = s.charCodeAt( d ) - 48;
						if ( dv !== prevDigits[ d ] ) {
							prevDigits[ d ] = dv;
							digitCols[ d ].style.transform = 'translateY(' + ( -dv ) + 'em)';
						}
					}
				}
			}
			bracket.style.transform = 'translate3d(0,' + ( g.base + ( g.sy / g.docH ) * g.span ).toFixed( 1 ) + 'px,0)';
			bracket.style.height = ( ( g.vh / g.docH ) * g.span ).toFixed( 1 ) + 'px';
			bracket.style.opacity = p.toFixed( 3 );
			ghost.style.opacity = gy >= 0 ? ( 0.2 + 0.8 * p ).toFixed( 3 ) : '0';
			if ( gy >= 0 ) {
				ghost.style.transform = 'translate3d(0,' + gy.toFixed( 1 ) + 'px,0)';
			}
			if ( p !== target || Math.abs( vel ) > 5 ) {
				queue();
			}
		}
		function queue() {
			if ( ! pend ) {
				pend = true;
				window.requestAnimationFrame( draw );
			}
		}
		function toScroll( clientY ) {
			var g = geom();
			var r = ruler.getBoundingClientRect();
			var y = Math.min( g.base + g.span, Math.max( g.base, clientY - r.top ) );
			gy = y;
			return ( ( y - g.base ) / g.span ) * Math.max( 1, g.docH - g.vh );
		}
		ruler.addEventListener( 'pointerenter', function () {
			hover = true;
			queue();
		} );
		ruler.addEventListener( 'pointerleave', function () {
			hover = false;
			gy = -1;
			queue();
		} );
		ruler.addEventListener( 'pointermove', function ( ev ) {
			var top = toScroll( ev.clientY );
			if ( drag ) {
				moved = Math.max( moved, Math.abs( ev.clientY - startY ) );
				window.scrollTo( 0, top );
			}
			queue();
		} );
		ruler.addEventListener( 'pointerdown', function ( ev ) {
			drag = true;
			moved = 0;
			startY = ev.clientY;
			if ( ruler.setPointerCapture ) {
				try {
					ruler.setPointerCapture( ev.pointerId );
				} catch ( e ) {}
			}
			ev.preventDefault();
			queue();
		} );
		function up( ev ) {
			if ( ! drag ) {
				return;
			}
			drag = false;
			if ( moved <= 4 ) {
				var top = toScroll( ev.clientY );
				window.scrollTo( { top: top, behavior: reduced ? 'auto' : 'smooth' } );
			}
			queue();
		}
		ruler.addEventListener( 'pointerup', up );
		ruler.addEventListener( 'pointercancel', up );
		window.addEventListener( 'scroll', queue, { passive: true } );
		window.addEventListener( 'resize', queue );
		queue();
	}

	/* wee-patch-1364: the rail's lines, the same on the live page and in the builder */
	function railLines( rail ) {
			each( '[data-wee-found]', function ( old ) {
				old.parentNode.removeChild( old );
			}, rail );
			if ( rail.hasAttribute( 'data-wee-auto' ) ) {
				var nav = rail.querySelector( '.wee-rail__nav' );
				if ( ! nav ) {
					nav = document.createElement( 'nav' );
					nav.className = 'wee-rail__nav';
					rail.appendChild( nav );
				}
				if ( ! nav.querySelector( '[data-wee-rail-link]' ) ) {
					var seen = {};
					var cands = [];
					[].slice.call( document.querySelectorAll( '[id]' ) ).forEach( function ( el ) {
						if ( el.closest( '.wee-rail' ) ) {
							return;
						}
						var first = el.querySelector( '.wee-text, p' ) || el;
						var m = ( first.textContent || '' ).trim().match( /^\d{1,2}\s*\/\s*(.{2,40})$/ );
						if ( m ) {
							cands.push( { el: el, label: m[ 1 ].trim() } );
						}
					} );
					/* the innermost element that carries the strip (not <main id="...">) */
					cands.filter( function ( c ) {
						return ! cands.some( function ( o ) {
							return o !== c && c.el.contains( o.el );
						} );
					} ).slice( 0, 12 ).forEach( function ( c ) {
						if ( seen[ c.label.toLowerCase() ] ) {
							return;
						}
						seen[ c.label.toLowerCase() ] = 1;
						var a = document.createElement( 'a' );
						a.className = 'wee-rail__link';
						a.href = '#' + c.el.id;
						a.setAttribute( 'data-wee-rail-link', '' );
						a.setAttribute( 'data-wee-found', '' );
						a.textContent = c.label;
						nav.appendChild( a );
					} );
				}
			}
			/* wee-patch-1361: elements marked "Show in section rail" name the rail's lines */
			var marked = [].slice.call( document.querySelectorAll( '[data-wee-rail-label]' ) ).filter( function ( el ) {
				return el.getClientRects().length > 0;
			} );
			if ( marked.length && ! rail.hasAttribute( 'data-wee-typed' ) ) {
				var list = rail.querySelector( '.wee-rail__nav' );
				if ( ! list ) {
					list = document.createElement( 'nav' );
					list.className = 'wee-rail__nav';
					rail.appendChild( list );
				}
				list.textContent = '';
				marked.slice( 0, 12 ).forEach( function ( el, i ) {
					var head = el.querySelector( 'h1, h2, h3, h4, h5, h6' );
					var name = el.getAttribute( 'data-wee-rail-label' ) || ( head && head.textContent.trim() ) || el.id || 'Section ' + ( i + 1 );
					if ( ! el.id ) {
						el.id = 'wee-sec-' + ( i + 1 );
					}
					var link = document.createElement( 'a' );
					link.className = 'wee-rail__link';
					link.href = '#' + el.id;
					link.setAttribute( 'data-wee-rail-link', '' );
					link.textContent = name.slice( 0, 40 );
					list.appendChild( link );
				} );
			}
	}

	function editorRails( root ) {
		each( '[data-wee-rail][data-wee-id]', railLines, root );
	}

	function initRail( root ) {
		each( '[data-wee-rail]', function ( rail ) {
			if ( rail.getAttribute( 'data-wee-ready' ) || rail.hasAttribute( 'data-wee-id' ) ) {
				return;
			}
			rail.setAttribute( 'data-wee-ready', '1' );
			if ( rail.hasAttribute( 'data-wee-hide-sb' ) ) {
				document.documentElement.setAttribute( 'data-wee-ruler', 'on' );
			}
			/* wee-patch-398: a page-level rail (Page settings > Section rail) gives way to a rail placed as an element */
			if ( rail.closest( '[data-wee-global-rail]' ) && document.querySelector( '[data-wee-rail]:not([data-wee-ready])' ) === null && document.querySelectorAll( '[data-wee-rail]' ).length > 1 ) {
				var own = [].slice.call( document.querySelectorAll( '[data-wee-rail]' ) ).some( function ( r ) {
					return r !== rail && ! r.closest( '[data-wee-global-rail]' );
				} );
				if ( own ) {
					var box = rail.closest( '[data-wee-global-rail]' );
					box.parentNode.removeChild( box );
					return;
				}
			}
			railLines( rail );
			var links = [].slice.call( rail.querySelectorAll( '[data-wee-rail-link]' ) );
			var thumb = rail.querySelector( '[data-wee-rail-thumb]' );
			var pct = rail.querySelector( '[data-wee-rail-pct]' );
			/* wee-patch-401: the percent rides with the scroller (e.g. "008 %") instead of sitting at the bottom */
			if ( pct && thumb ) {
				var tg = document.createElement( 'span' );
				tg.className = 'wee-rail__tag';
				tg.setAttribute( 'data-wee-rail-tag', '' );
				thumb.appendChild( tg );
				pct.style.display = 'none';
			}
			var title = rail.querySelector( '[data-wee-rail-title]' );
			var items = links.map( function ( a ) {
				var id = ( a.getAttribute( 'href' ) || '' ).slice( 1 );
				return { a: a, el: id ? document.getElementById( id ) : null, label: a.textContent };
			} ).filter( function ( i ) {
				return i.el;
			} );
			if ( ! reduced && rail.hasAttribute( 'data-wee-fly' ) && items.length ) {
				var heroId = rail.getAttribute( 'data-wee-hero' );
				initRailFly( rail, items, heroId ? document.getElementById( heroId ) : null );
			}
			var ticking = false;
			function update() {
				ticking = false;
				var h = document.documentElement;
				var max = h.scrollHeight - h.clientHeight;
				var y = window.pageYOffset || h.scrollTop;
				var p = max > 0 ? Math.min( 1, Math.max( 0, y / max ) ) : 0;
				var line = window.innerHeight * 0.4;
				var active = null;
				items.forEach( function ( i ) {
					if ( i.el.getBoundingClientRect().top <= line ) {
						active = i;
					}
				} );
				if ( thumb ) {
					thumb.style.top = ( p * 100 ).toFixed( 2 ) + '%';
				}
				if ( pct ) {
					pct.textContent = String( Math.round( p * 100 ) );
					var txt = ( '00' + Math.round( p * 100 ) ).slice( -3 ) + ' %';
					[].slice.call( rail.querySelectorAll( '[data-wee-rail-tag]' ) ).forEach( function ( t ) {
						t.textContent = txt;
						t.classList.toggle( 'is-flip', p > 0.94 );
					} );
				}
				if ( title ) {
					title.textContent = active ? active.label : '';
				}
				items.forEach( function ( i ) {
					var on = i === active;
					i.a.classList.toggle( 'is-active', on );
					if ( on ) {
						i.a.setAttribute( 'aria-current', 'location' );
					} else {
						i.a.removeAttribute( 'aria-current' );
					}
				} );
			}
			function queue() {
				if ( ! ticking ) {
					ticking = true;
					window.requestAnimationFrame( update );
				}
			}
			window.addEventListener( 'scroll', queue, { passive: true } );
			window.addEventListener( 'resize', queue );
			update();
			initRulerZoom( rail );
		}, root );
	}

	/* --- floating objects (patch 352) --- */
	function initFloat( root ) {
		each( '[data-wee-float]', function ( el ) {
			if ( el.getAttribute( 'data-wee-ready' ) ) {
				return;
			}
			el.setAttribute( 'data-wee-ready', '1' );
			var cv = el.querySelector( 'canvas' );
			if ( ! cv || ! cv.getContext ) {
				return;
			}
			var ctx = cv.getContext( '2d' );
			var num = function ( k, d ) {
				var n = parseFloat( el.getAttribute( k ) );
				return isNaN( n ) ? d : n;
			};
			var count = num( 'data-count', 18 ), minS = num( 'data-min', 24 ), maxS = Math.max( minS, num( 'data-max', 64 ) ), speed = num( 'data-speed', 3 );
			var repel = el.getAttribute( 'data-repel' ) === '1';
			var colors = ( el.getAttribute( 'data-colors' ) || '' ).split( ',' ).filter( Boolean );
			if ( ! colors.length ) {
				colors = [ '#7fb0ff' ];
			}
			/* wee-612 orbit rings */
			var orbit = el.getAttribute( 'data-orbit' ) === '1';
			var ringCols = ( el.getAttribute( 'data-rings' ) || '#3a56ff,#9d4cff,#00a873,#d4473a' ).split( ',' ).filter( Boolean );
			var rings = [];
			var kind = el.getAttribute( 'data-shapes' ) || 'mixed';
			var kinds = kind === 'mixed' ? [ 'circle', 'square', 'ring', 'triangle', 'plus' ] : [ kind ];
			var still = el.hasAttribute( 'data-wee-id' ) || ( window.matchMedia && window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches );
			var host = el;
			if ( el.getAttribute( 'data-bg' ) === '1' && ! el.hasAttribute( 'data-wee-id' ) ) {
				host = el.closest( 'section' ) || el.parentElement || el;
				if ( window.getComputedStyle( host ).position === 'static' ) {
					host.style.position = 'relative';
				}
				host.style.isolation = 'isolate';
				el.style.zIndex = '-1';
			}
			var w = 0, h = 0, dpr = 1, objs = [], mx = -9999, my = -9999, visible = true, raf = 0;
			function rnd( a, b ) {
				return a + Math.random() * ( b - a );
			}
			function makeRings() {
				var defs = [ [ 0.46, 0.62, -0.35, 1 ], [ 0.58, 0.5, 0.5, -1 ], [ 0.38, 0.72, 0.15, 1 ], [ 0.64, 0.58, -0.8, -1 ] ];
				rings = defs.map( function ( d, i ) {
					return { rx: d[ 0 ] * w, ry: d[ 1 ] * h, rot: d[ 2 ], dir: d[ 3 ], col: ringCols[ i % ringCols.length ], a: rnd( 0, 6.2832 ) };
				} );
			}
			function ringPoint( rg, a ) {
				var ex = rg.rx * Math.cos( a ), ey = rg.ry * Math.sin( a ), cr = Math.cos( rg.rot ), sr = Math.sin( rg.rot );
				return { x: w / 2 + ex * cr - ey * sr, y: h / 2 + ex * sr + ey * cr };
			}
			function make() {
				objs = [];
				for ( var i = 0; i < count; i++ ) {
					var ang = rnd( 0, 6.2832 ), v = rnd( 0.15, 0.5 ) * speed;
					objs.push( {
						x: rnd( 0, w ), y: rnd( 0, h ), bx: Math.cos( ang ) * v, by: Math.sin( ang ) * v, vx: 0, vy: 0,
						r: rnd( minS, maxS ) / 2, rot: rnd( 0, 6.2832 ), spin: rnd( -0.01, 0.01 ) * speed / 3,
						c: colors[ i % colors.length ], k: kinds[ i % kinds.length ]
					} );
					objs[ i ].vx = objs[ i ].bx;
					objs[ i ].vy = objs[ i ].by;
				}
				if ( orbit ) {
					makeRings();
					objs.forEach( function ( o, i ) {
						o.ri = i % rings.length;
						o.a = rnd( 0, 6.2832 );
						o.w = rnd( 0.7, 1.3 ) * 0.00016 * speed * rings[ o.ri ].dir;
						o.spin = 0;
						o.rot = 0;
						var p = ringPoint( rings[ o.ri ], o.a );
						o.x = p.x;
						o.y = p.y;
					} );
				}
			}
			function shape( o ) {
				var r = o.r;
				ctx.beginPath();
				if ( o.k === 'circle' ) {
					ctx.arc( 0, 0, r, 0, 6.2832 );
					ctx.fill();
				} else if ( o.k === 'ring' ) {
					ctx.lineWidth = Math.max( 2, r * 0.28 );
					ctx.arc( 0, 0, r - ctx.lineWidth / 2, 0, 6.2832 );
					ctx.stroke();
				} else if ( o.k === 'tile' ) {
					// Rounded app-icon tile: a soft gradient of the colour with a light inner mark.
					var s = r * 1.7, x0 = -s / 2, rad = s * 0.24;
					var g = ctx.createLinearGradient( x0, x0, -x0, -x0 );
					g.addColorStop( 0, o.c );
					g.addColorStop( 1, 'rgba(0,0,0,0.55)' );
					ctx.fillStyle = g;
					ctx.moveTo( x0 + rad, x0 );
					ctx.arcTo( -x0, x0, -x0, -x0, rad );
					ctx.arcTo( -x0, -x0, x0, -x0, rad );
					ctx.arcTo( x0, -x0, x0, x0, rad );
					ctx.arcTo( x0, x0, -x0, x0, rad );
					ctx.closePath();
					ctx.fill();
					ctx.fillStyle = 'rgba(255,255,255,0.85)';
					ctx.beginPath();
					ctx.arc( 0, 0, s * 0.16, 0, 6.2832 );
					ctx.fill();
				} else if ( o.k === 'square' ) {
					ctx.rect( -r * 0.85, -r * 0.85, r * 1.7, r * 1.7 );
					ctx.fill();
				} else if ( o.k === 'triangle' ) {
					ctx.moveTo( 0, -r );
					ctx.lineTo( r * 0.9, r * 0.7 );
					ctx.lineTo( -r * 0.9, r * 0.7 );
					ctx.closePath();
					ctx.fill();
				} else {
					var t = r * 0.3;
					ctx.rect( -r, -t, r * 2, t * 2 );
					ctx.rect( -t, -r, t * 2, r * 2 );
					ctx.fill();
				}
			}
			function draw() {
				ctx.clearRect( 0, 0, w, h );
				if ( orbit ) {
					rings.forEach( function ( rg ) {
						var span = 2.6, segs = 64, head = rg.a * rg.dir;
						ctx.lineWidth = 2.5;
						ctx.strokeStyle = rg.col;
						ctx.lineCap = 'butt';
						for ( var sIdx = 0; sIdx < segs; sIdx++ ) {
							var t0 = head - span + ( span * sIdx ) / segs, t1 = head - span + ( span * ( sIdx + 1 ) ) / segs;
							ctx.globalAlpha = Math.pow( ( sIdx + 1 ) / segs, 1.2 );
							ctx.beginPath();
							ctx.ellipse( w / 2, h / 2, rg.rx, rg.ry, rg.rot, t0, t1 );
							ctx.stroke();
						}
					} );
					ctx.globalAlpha = 1;
				}
				objs.forEach( function ( o ) {
					ctx.save();
					ctx.translate( o.x, o.y );
					ctx.rotate( o.rot );
					ctx.fillStyle = o.c;
					ctx.strokeStyle = o.c;
					ctx.globalAlpha = 0.9;
					if ( orbit ) {
						ctx.shadowColor = o.c;
						ctx.shadowBlur = o.r * 0.5;
					}
					shape( o );
					ctx.restore();
				} );
			}
			function step() {
				var reach = 150;
				if ( orbit ) {
					rings.forEach( function ( rg ) {
						rg.a += 0.0009 * speed * 0.33;
					} );
					objs.forEach( function ( o ) {
						o.a += o.w * 16;
						var p = ringPoint( rings[ o.ri ], o.a );
						o.x = p.x;
						o.y = p.y;
					} );
					return;
				}
				objs.forEach( function ( o ) {
					if ( repel ) {
						var dx = o.x - mx, dy = o.y - my, d = Math.sqrt( dx * dx + dy * dy ), lim = reach + o.r;
						if ( d < lim && d > 0.01 ) {
							var f = ( 1 - d / lim ) * 1.4;
							o.vx += ( dx / d ) * f;
							o.vy += ( dy / d ) * f;
						}
					}
					o.vx += ( o.bx - o.vx ) * 0.02;
					o.vy += ( o.by - o.vy ) * 0.02;
					o.x += o.vx;
					o.y += o.vy;
					o.rot += o.spin;
					if ( o.x < -o.r ) { o.x = w + o.r; } else if ( o.x > w + o.r ) { o.x = -o.r; }
					if ( o.y < -o.r ) { o.y = h + o.r; } else if ( o.y > h + o.r ) { o.y = -o.r; }
				} );
			}
			function frame() {
				raf = 0;
				if ( ! visible || document.hidden ) {
					return;
				}
				step();
				draw();
				raf = window.requestAnimationFrame( frame );
			}
			function start() {
				if ( ! still && ! raf && visible ) {
					raf = window.requestAnimationFrame( frame );
				}
			}
			function place() {
				if ( host === el ) {
					return;
				}
				var p = el.offsetParent || host, pr = p.getBoundingClientRect(), hr = host.getBoundingClientRect();
				var full = el.getAttribute( 'data-full' ) === '1';
				var left = full ? 0 : hr.left, width = full ? document.documentElement.clientWidth : hr.width;
				el.style.left = ( left - pr.left ) + 'px';
				el.style.top = ( hr.top - pr.top ) + 'px';
				el.style.width = width + 'px';
				el.style.height = hr.height + 'px';
				el.style.right = 'auto';
				el.style.bottom = 'auto';
			}
			function size() {
				place();
				var r = cv.getBoundingClientRect();
				var nw = Math.max( 1, Math.round( r.width ) ), nh = Math.max( 1, Math.round( r.height ) );
				if ( nw === w && nh === h ) {
					return;
				}
				var sx = w ? nw / w : 1, sy = h ? nh / h : 1;
				w = nw;
				h = nh;
				dpr = Math.min( 2, window.devicePixelRatio || 1 );
				cv.width = Math.round( w * dpr );
				cv.height = Math.round( h * dpr );
				ctx.setTransform( dpr, 0, 0, dpr, 0, 0 );
				if ( ! objs.length ) {
					make();
				} else {
					objs.forEach( function ( o ) {
						o.x *= sx;
						o.y *= sy;
					} );
				}
				draw();
			}
			size();
			if ( window.ResizeObserver ) {
				var ro = new window.ResizeObserver( size );
				ro.observe( cv );
				if ( host !== el ) {
					ro.observe( host );
					ro.observe( document.documentElement );
				}
			} else {
				window.addEventListener( 'resize', size );
			}
			if ( ! still ) {
				if ( repel ) {
					host.addEventListener( 'pointermove', function ( e ) {
						var r = cv.getBoundingClientRect();
						mx = e.clientX - r.left;
						my = e.clientY - r.top;
					} );
					host.addEventListener( 'pointerleave', function () {
						mx = -9999;
						my = -9999;
					} );
				}
				if ( window.IntersectionObserver ) {
					new window.IntersectionObserver( function ( entries ) {
						visible = entries[ 0 ].isIntersecting;
						start();
					} ).observe( el );
				}
				document.addEventListener( 'visibilitychange', start );
				start();
			}
		}, root );
	}

	/* --- download button (patch 352) --- */
	function initDownload( root ) {
		each( '[data-wee-dl]', function ( a ) {
			if ( a.getAttribute( 'data-wee-ready' ) || a.hasAttribute( 'data-wee-id' ) ) {
				return;
			}
			a.setAttribute( 'data-wee-ready', '1' );
			var ua = ( navigator.userAgent || '' ).toLowerCase();
			var plat = ( ( navigator.userAgentData && navigator.userAgentData.platform ) || navigator.platform || '' ).toLowerCase();
			var os = '';
			if ( /android|iphone|ipad|ipod/.test( ua ) || ( /mac/.test( plat ) && navigator.maxTouchPoints > 1 ) ) {
				os = '';
			} else if ( /win/.test( plat ) || /windows/.test( ua ) ) {
				os = 'win';
			} else if ( /mac/.test( plat ) || /mac os/.test( ua ) ) {
				os = 'mac';
			} else if ( /linux|x11|cros/.test( plat + ' ' + ua ) ) {
				os = 'linux';
			}
			var url = os ? a.getAttribute( 'data-' + os ) : '';
			if ( ! os || ! url ) {
				return;
			}
			var names = { mac: 'macOS', win: 'Windows', linux: 'Linux' };
			a.setAttribute( 'href', url );
			var lab = a.querySelector( '.wee-dl__t' ) || a;
			lab.textContent = ( a.getAttribute( 'data-label' ) || 'Download for {os}' ).replace( '{os}', names[ os ] );
			a.setAttribute( 'data-os', os );
		}, root );
	}

	/* --- pull out (patch 971): the first glyph fades in alone, then leads the rest of the word out from behind it --- */
	function easeOutPow( t, p ) {
		return 1 - Math.pow( 1 - t, p );
	}

	function pullSpans( el ) {
		var hl = el.querySelectorAll( '.wee-rail__hl,.wee-pl' );
		if ( hl.length ) {
			return [].slice.call( hl );
		}
		if ( el.getAttribute( 'data-wee-split' ) || el.children.length > 0 ) {
			return [];
		}
		var text = el.textContent;
		if ( ! text || ! text.replace( /\s+/g, '' ) ) {
			return [];
		}
		var html = '';
		for ( var i = 0; i < text.length; i++ ) {
			html += '<span class="wee-pl" aria-hidden="true">' + text.charAt( i ).replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ) + '</span>';
		}
		el.setAttribute( 'aria-label', text );
		el.setAttribute( 'data-wee-split', '1' );
		el.innerHTML = html;
		return [].slice.call( el.querySelectorAll( '.wee-pl' ) );
	}

	function runPull( el ) {
		var spans = pullSpans( el );
		if ( spans.length < 2 ) {
			el.setAttribute( 'data-wee-pull', 'done' );
			return;
		}
		var lead = spans[ 0 ];
		var tail = spans.slice( 1 );
		var fs = parseFloat( window.getComputedStyle( el ).fontSize ) || 16;
		var box = el.getBoundingClientRect();
		var lr = lead.getBoundingClientRect();
		var first = tail[ 0 ].getBoundingClientRect();
		var last = tail[ tail.length - 1 ].getBoundingClientRect();
		var leadDx = box.left + box.width / 2 - ( lr.left + lr.width / 2 );
		var tailDx = -( last.right - first.left ) - fs * 0.16;
		var leadRight = lr.right;
		var rects = tail.map( function ( s ) {
			var r = s.getBoundingClientRect();
			return { l: r.left, w: r.width };
		} );
		var delay = num( el, 'delay', 0 );
		var start = null;

		function paint( t ) {
			var fade = clamp01( t / 270 );
			var tailP = easeOutPow( clamp01( ( t - 280 ) / 800 ), 2.5 );
			var leadP = easeIO( clamp01( ( t - 350 ) / 800 ) );
			var lx = leadDx * ( 1 - leadP );
			var tx = tailDx * ( 1 - tailP );
			var edge = leadRight + lx;
			lead.style.transform = 'translate3d(' + lx.toFixed( 1 ) + 'px,0,0)';
			lead.style.filter = 'opacity(' + fade.toFixed( 3 ) + ')';
			for ( var i = 0; i < tail.length; i++ ) {
				var cut = Math.min( rects[ i ].w + 2, Math.max( 0, edge - ( rects[ i ].l + tx ) ) );
				tail[ i ].style.transform = 'translate3d(' + tx.toFixed( 1 ) + 'px,0,0)';
				tail[ i ].style.clipPath = cut > 0 ? 'inset(-1em 0 -1em ' + cut.toFixed( 1 ) + 'px)' : '';
			}
		}

		function clean() {
			spans.forEach( function ( s ) {
				s.style.transform = '';
				s.style.filter = '';
				s.style.clipPath = '';
			} );
			el.setAttribute( 'data-wee-pull', 'done' );
		}

		function step( now ) {
			if ( start === null ) {
				start = now;
			}
			var t = now - start - delay;
			if ( t >= 1150 ) {
				clean();
				return;
			}
			paint( t );
			window.requestAnimationFrame( step );
		}

		paint( -1 );
		el.setAttribute( 'data-wee-pull', 'run' );
		window.requestAnimationFrame( step );
	}

	function initPull( root ) {
		each( '[data-wee-reveal="pull"]', function ( el ) {
			if ( el.getAttribute( 'data-wee-pull-ready' ) || el.hasAttribute( 'data-wee-id' ) ) {
				return;
			}
			el.setAttribute( 'data-wee-pull-ready', '1' );
			if ( reduced || ! canObserve ) {
				el.setAttribute( 'data-wee-pull', 'done' );
				return;
			}
			var io = new window.IntersectionObserver( function ( entries ) {
				entries.forEach( function ( entry ) {
					if ( ! entry.isIntersecting ) {
						return;
					}
					io.unobserve( el );
					var fired = false;
					var go = function () {
						if ( ! fired ) {
							fired = true;
							runPull( el );
						}
					};
					// Measure only once the web font is in, or the letter widths are wrong.
					if ( document.fonts && document.fonts.ready ) {
						document.fonts.ready.then( go );
						window.setTimeout( go, 1500 );
					} else {
						go();
					}
				} );
			}, { threshold: 0 } );
			io.observe( el );
		}, root );
	}

	function init( root ) {
		initReveal( root );
		initParallax( root );
		initTilt( root );
		initProgress( root );
		initCursor( root );
		initRail( root );
		initPull( root );
		initFloat( root );
		initDownload( root );
	}

	window.WeeMotion = { init: init, rails: editorRails };

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', function () {
			init( document );
		} );
	} else {
		init( document );
	}
}( window, document ) );
