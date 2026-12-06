import { safeHref } from './safeHref';

describe( 'safeHref: allowed URLs come back unchanged', () => {
	const allowed = [
		'http://example.com',
		'https://example.com/path?x=1&y=2#frag',
		'HTTPS://EXAMPLE.COM',
		'mailto:someone@example.com',
		'mailto:someone@example.com?subject=Hi%20there',
		'tel:+1-555-0100',
		'/',
		'/about',
		'/a/b:c',
		'//cdn.example.com/x',
		'#top',
		'#',
		'?page=2',
		'./relative',
		'../up',
		'contact',
		'contact.html',
		'contact/us',
		'a/b:c',
		'page?next=javascript:alert(1)',
		'/search?q=javascript:alert(1)',
		'#javascript:alert(1)',
		'1abc:def',
		'.hidden:thing',
		'https://example.com/?u=%E2%9C%93',
		'https://example.com/a%20b',
	];

	it.each( allowed.map( ( url ) => [ url ] ) )( 'allows %s', ( url ) => {
		expect( safeHref( url ) ).toBe( url );
	} );

	it( 'trims surrounding whitespace and removes control characters from the result', () => {
		expect( safeHref( '  /about  ' ) ).toBe( '/about' );
		expect( safeHref( '\n\t/about\r\n' ) ).toBe( '/about' );
		expect( safeHref( '/ab\u0000out' ) ).toBe( '/about' );
	} );
} );

describe( 'safeHref: dangerous schemes are rejected', () => {
	const rejected = [
		// Plain.
		'javascript:alert(1)',
		'data:text/html,<script>alert(1)</script>',
		'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==',
		'vbscript:msgbox(1)',
		'file:///etc/passwd',
		'blob:https://example.com/uuid',
		'ftp://example.com/file',
		'sms:+15550100',
		'ws://example.com',
		'about:blank',
		'chrome://settings',
		'livescript:alert(1)',
		'mocha:alert(1)',
		// Case.
		'JAVASCRIPT:alert(1)',
		'JaVaScRiPt:alert(1)',
		'DATA:text/html,x',
		'VbScript:x',
		// Leading whitespace and control characters.
		' javascript:alert(1)',
		'\tjavascript:alert(1)',
		'\n\r javascript:alert(1)',
		'\u0000javascript:alert(1)',
		'\u0001\u0002javascript:alert(1)',
		'\u001fjavascript:alert(1)',
		'\u00a0javascript:alert(1)',
		'\u2028javascript:alert(1)',
		'\ufeffjavascript:alert(1)',
		'\u200bjavascript:alert(1)',
		// Whitespace and control characters inside the scheme.
		'java\tscript:alert(1)',
		'java\nscript:alert(1)',
		'java\rscript:alert(1)',
		'java\r\nscript:alert(1)',
		'java\u0000script:alert(1)',
		'jav\u00adascript:alert(1)',
		'java\u200bscript:alert(1)',
		'javascript\t:alert(1)',
		'javascript :alert(1)',
		'java script:alert(1)',
		'd\ta\nt\ra:text/html,x',
		// Numeric entities.
		'&#106;avascript:alert(1)',
		'&#106avascript:alert(1)',
		'&#x6A;avascript:alert(1)',
		'&#x6a;avascript:alert(1)',
		'&#X6A;avascript:alert(1)',
		'&#0000106;avascript:alert(1)',
		'&#106;&#97;&#118;&#97;&#115;&#99;&#114;&#105;&#112;&#116;&#58;alert(1)',
		'&#x6A&#x61&#x76&#x61&#x73&#x63&#x72&#x69&#x70&#x74&#x3A;alert(1)',
		'javascript&#58;alert(1)',
		'javascript&#x3a;alert(1)',
		'java&#9;script:alert(1)',
		'java&#x09;script:alert(1)',
		'java&#10;script:alert(1)',
		'java&#x0A;script:alert(1)',
		'java&#13;script:alert(1)',
		'&#1;javascript:alert(1)',
		'&#32;javascript:alert(1)',
		// Named entities.
		'javascript&colon;alert(1)',
		'javascript&COLON;alert(1)',
		'javascript&colon alert(1)',
		'java&Tab;script:alert(1)',
		'java&NewLine;script:alert(1)',
		'&Tab;javascript:alert(1)',
		// Percent encoding.
		'%6Aavascript:alert(1)',
		'%6aavascript:alert(1)',
		'javascript%3Aalert(1)',
		'javascript%3aalert(1)',
		'java%09script:alert(1)',
		'java%0Ascript:alert(1)',
		'java%0d%0ascript:alert(1)',
		'%20javascript:alert(1)',
		'%00javascript:alert(1)',
		'%64ata:text/html,x',
		'%76bscript:x',
		// Layers of encoding.
		'%2526%2523106;avascript:alert(1)',
		'%26%23106%3Bavascript:alert(1)',
		'%26%23x6A%3Bavascript:alert(1)',
		'&amp;#106;avascript:alert(1)',
		'&amp;amp;#106;avascript:alert(1)',
		'%25252525256Aavascript:alert(1)',
		'&#37;6Aavascript:alert(1)',
		'&#x25;6Aavascript:alert(1)',
		// Compatibility and full-width forms.
		'\uff4aavascript:alert(1)',
		'\uff4a\uff41\uff56\uff41\uff53\uff43\uff52\uff49\uff50\uff54:alert(1)',
		'javascript\uff1aalert(1)',
		'\u212a:x',
	];

	it.each( rejected.map( ( url ) => [ url ] ) )( 'rejects %j', ( url ) => {
		expect( safeHref( url ) ).toBe( '' );
	} );

	it( 'rejects more encoding layers than it will peel', () => {
		let url = 'javascript:alert(1)';
		for ( let i = 0; i < 12; i++ ) {
			url = url.replace( /%/g, '%25' ).replace( /:/g, '%3A' );
		}
		expect( safeHref( url ) ).toBe( '' );
	} );
} );

describe( 'safeHref: not a string, or empty', () => {
	it.each( [ [ undefined ], [ null ], [ 5 ], [ true ], [ {} ], [ [] ], [ [ '/x' ] ], [ () => '/x' ] ] )(
		'returns "" for %p',
		( value ) => {
			expect( safeHref( value ) ).toBe( '' );
		}
	);

	it.each( [ [ '' ], [ ' ' ], [ '\n\t ' ], [ '\u0000' ], [ '\u0001\u0002' ] ] )(
		'returns "" for blank input %j',
		( value ) => {
			expect( safeHref( value ) ).toBe( '' );
		}
	);
} );

describe( 'safeHref: stays usable', () => {
	it( 'does not throw on malformed encodings', () => {
		for ( const url of [ '%', '%zz', '%E0%A4%A', '&#', '&#x', '&#99999999999;', '&;', '&&&' ] ) {
			expect( () => safeHref( url ) ).not.toThrow();
		}
		expect( safeHref( '/a%zz' ) ).toBe( '/a%zz' );
		expect( safeHref( '/q?a=1&b=2' ) ).toBe( '/q?a=1&b=2' );
	} );

	it( 'keeps ordinary entities and percent signs in an allowed URL as typed', () => {
		expect( safeHref( '/a?x=1&amp;y=2' ) ).toBe( '/a?x=1&amp;y=2' );
		expect( safeHref( '/100%25' ) ).toBe( '/100%25' );
	} );
} );
