/**
 * Every field renderer: shows its value and reports changes in the stored
 * shape.
 */
import { createElement } from '@wordpress/element';
import { Field, FIELD_TYPES } from './index';
import { clampNumber } from './NumberField';
import { isRejectedUrl } from './UrlField';
import { toSwatch } from './ColorField';
import { splitLength, joinLength } from './units';
import { cleanBox } from './BoxField';
import { renderPlain, click, change, act, pick } from '../../test-utils/editor-render';

function render( field, value, extra = {} ) {
	const onChange = jest.fn();
	const r = renderPlain( createElement( Field, { field, value, onChange, ...extra } ) );
	return { ...r, onChange, q: ( s ) => r.container.querySelector( s ), qa: ( s ) => r.container.querySelectorAll( s ) };
}

describe( 'fields', () => {
	afterEach( () => {
		document.body.innerHTML = '';
		delete window.wp;
	} );

	it( 'has a renderer for every schema type', () => {
		expect( Object.keys( FIELD_TYPES ).sort() ).toEqual(
			[ 'box', 'choose', 'color', 'dimension', 'font', 'icon', 'image', 'layers', 'link', 'number', 'overlay', 'percent', 'richtext', 'select', 'sides', 'stroke', 'text', 'textarea', 'toggle', 'url', 'widget' ]
		);
	} );

	it( 'text', () => {
		const f = render( { key: 'text', label: 'Text', type: 'text' }, 'Hello' );
		const input = f.q( 'input' );
		expect( input.value ).toBe( 'Hello' );
		expect( f.q( 'label' ).getAttribute( 'for' ) ).toBe( input.id );
		change( input, 'Hi' );
		expect( f.onChange ).toHaveBeenCalledWith( 'Hi' );
	} );

	it( 'unknown types fall back to text', () => {
		const f = render( { key: 'x', label: 'X', type: 'weird' }, 'v' );
		expect( f.q( 'input' ).value ).toBe( 'v' );
	} );

	it( 'textarea and richtext (with the allowed tags hint)', () => {
		const t = render( { key: 'a', label: 'A', type: 'textarea' }, 'x' );
		change( t.q( 'textarea' ), 'y' );
		expect( t.onChange ).toHaveBeenCalledWith( 'y' );
		const r = render( { key: 'html', label: 'Text', type: 'richtext' }, '<strong>x</strong>' );
		const area = r.q( '[role="textbox"]' );
		expect( area.innerHTML ).toBe( '<strong>x</strong>' );
		expect( r.qa( '[role="toolbar"] button' ) ).toHaveLength( 8 );
		expect( r.q( '.wee-richinline__improve' ) ).not.toBeNull();
		area.innerHTML = '<strike>y</strike><script>z</script>';
		act( () => {
			area.dispatchEvent( new Event( 'input', { bubbles: true } ) );
		} );
		expect( r.onChange ).toHaveBeenCalledWith( '<s>y</s>' );
	} );

	it( 'richtext Improve: posts the text, applies the answer, shows the setup note when no key', async () => {
		window.weeEditorConfig = { restRoot: 'http://x/wp-json/', nonce: 'n1' };
		const calls = [];
		window.fetch = jest.fn( ( url, init ) => {
			calls.push( [ url, init ] );
			return Promise.resolve( calls.length === 1
				? { ok: true, json: () => Promise.resolve( { text: 'Better <b>text</b><script>x</script>' } ) }
				: { ok: false, json: () => Promise.resolve( { message: 'Add a key.', data: { settingsUrl: 'http://x/wp-admin/admin.php?page=weelloow-ai' } } ) } );
		} );
		const r = render( { key: 'html', label: 'Text', type: 'richtext' }, 'bad text' );
		const btn = r.q( '.wee-richinline__improve' );
		expect( btn.textContent ).toBe( 'Improve' );
		await act( async () => {
			click( btn );
		} );
		expect( calls[ 0 ][ 0 ] ).toBe( 'http://x/wp-json/wee-builder/v1/ai/improve' );
		expect( calls[ 0 ][ 1 ].headers[ 'X-WP-Nonce' ] ).toBe( 'n1' );
		expect( JSON.parse( calls[ 0 ][ 1 ].body ) ).toEqual( { text: 'bad text' } );
		expect( r.onChange ).toHaveBeenCalledWith( 'Better <b>text</b>' );
		await act( async () => {
			click( btn );
		} );
		expect( r.q( '.wee-richinline__note' ).textContent ).toContain( 'Add a key.' );
		expect( r.q( '.wee-richinline__note a' ).getAttribute( 'href' ) ).toContain( 'weelloow-ai' );
		delete window.fetch;
		delete window.weeEditorConfig;
	} );

	it( 'select keeps option order and reports the value', () => {
		const f = render( { key: 'w', label: 'Width', type: 'select', options: [ { value: '', label: 'Same' }, { value: '1_2', label: '1/2' } ] }, '' );
		click( f.q( '.wee-select' ) );
		expect( Array.from( f.qa( '[role=option]' ) ).map( ( o ) => o.textContent ) ).toEqual( [ 'Same', '1/2' ] );
		pick( f.q( '.wee-select' ), '1_2' );
		expect( f.onChange ).toHaveBeenCalledWith( '1_2' );
	} );

	it( 'toggle is a slide toggle', () => {
		const f = render( { key: 't', label: 'New tab', type: 'toggle' }, true );
		const sw = f.q( '[role="switch"]' );
		expect( sw.getAttribute( 'aria-checked' ) ).toBe( 'true' );
		click( sw );
		expect( f.onChange ).toHaveBeenCalledWith( false );
	} );

	it( 'number clamps to min/max/step and shows the unit', () => {
		const field = { key: 'gap', label: 'Gap', type: 'number', min: 0, max: 120, step: 1, unit: 'px' };
		const f = render( field, 20 );
		expect( f.q( 'input' ).value ).toBe( '20' );
		expect( f.container.textContent ).toContain( 'px' );
		change( f.q( 'input' ), '500' );
		expect( f.onChange ).toHaveBeenLastCalledWith( 120 );
		change( f.q( 'input' ), '' );
		expect( f.onChange ).toHaveBeenCalledTimes( 1 );
		expect( clampNumber( '4.6', field ) ).toBe( 5 );
		expect( clampNumber( '-3', field ) ).toBe( 0 );
		expect( clampNumber( 'x', field ) ).toBeNull();
		expect( clampNumber( '1.25', { step: 0.25 } ) ).toBe( 1.25 );
	} );

	it( 'url warns about links the server will drop', () => {
		const f = render( { key: 'url', label: 'Link', type: 'url' }, 'javascript:alert(1)' );
		expect( f.q( 'input' ).getAttribute( 'aria-invalid' ) ).toBe( 'true' );
		expect( isRejectedUrl( 'https://x.test' ) ).toBe( false );
		expect( isRejectedUrl( '' ) ).toBe( false );
		expect( isRejectedUrl( 'data:text/html,x' ) ).toBe( true );
		change( f.q( 'input' ), 'https://ok.test' );
		expect( f.onChange ).toHaveBeenCalledWith( 'https://ok.test' );
	} );

	it( 'image edits url and alt; uses wp.media when present', () => {
		const field = { key: 'image', label: 'Image', type: 'image' };
		const f = render( field, { id: 7, url: 'https://x.test/a.jpg', alt: 'A' } );
		const inputs = f.qa( 'input' );
		change( inputs[ 0 ], 'https://x.test/b.jpg' );
		expect( f.onChange ).toHaveBeenLastCalledWith( { id: 0, url: 'https://x.test/b.jpg', alt: 'A' } );
		change( inputs[ 1 ], 'B' );
		expect( f.onChange ).toHaveBeenLastCalledWith( { id: 7, url: 'https://x.test/a.jpg', alt: 'B' } );
		expect( f.q( 'button' ) ).toBeNull();

		let onSelect;
		const frame = {
			on: ( ev, cb ) => ( onSelect = cb ),
			open: jest.fn(),
			state: () => ( { get: () => ( { first: () => ( { toJSON: () => ( { id: 9, url: 'https://x.test/c.jpg', alt: 'C' } ) } ) } ) } ),
		};
		window.wp = { media: jest.fn( () => frame ) };
		const g = render( field, undefined );
		click( g.q( 'button' ) );
		expect( frame.open ).toHaveBeenCalled();
		onSelect();
		expect( g.onChange ).toHaveBeenCalledWith( { id: 9, url: 'https://x.test/c.jpg', alt: 'C' } );
	} );

	it( 'icon grid selects a slug and filters by search', () => {
		const f = render( { key: 'slug', label: 'Icon', type: 'icon' }, 'star' );
		const selected = f.q( '[aria-selected="true"]' );
		expect( selected.getAttribute( 'aria-label' ) ).toBe( 'Star' );
		click( f.q( '[aria-label="Heart"]' ) );
		expect( f.onChange ).toHaveBeenCalledWith( 'heart' );
		change( f.q( 'input[type="search"]' ), 'arrow' );
		expect( f.qa( '[role="option"]' ) ).toHaveLength( 4 );
	} );

	it( 'color has a text input and a swatch', () => {
		const f = render( { key: 'color', label: 'Color', type: 'color' }, '#abc' );
		expect( f.q( '.wee-color__fill' ).style.backgroundColor ).toBe( 'rgb(170, 187, 204)' );
		change( f.q( 'input[type="text"]' ), 'var(--wee-accent)' );
		expect( f.onChange ).toHaveBeenLastCalledWith( 'var(--wee-accent)' );
		expect( toSwatch( 'red' ) ).toBe( '#000000' );
		expect( toSwatch( '#A1B2C3' ) ).toBe( '#a1b2c3' );
	} );

	it( 'link: url, new tab and rel as slide toggles', () => {
		const f = render( { key: 'link', label: 'Link', type: 'link' }, { url: 'https://x.test', target: '', rel: 'ugc' } );
		const switches = f.qa( '[role="switch"]' );
		expect( switches ).toHaveLength( 4 );
		click( switches[ 0 ] );
		expect( f.onChange ).toHaveBeenLastCalledWith( { url: 'https://x.test', target: '_blank', rel: 'ugc' } );
		click( switches[ 1 ] );
		expect( f.onChange ).toHaveBeenLastCalledWith( { url: 'https://x.test', target: '', rel: 'nofollow ugc' } );
		click( switches[ 3 ] );
		expect( f.onChange ).toHaveBeenLastCalledWith( { url: 'https://x.test', target: '', rel: '' } );
	} );

	it( 'dimension stores a CSS length string', () => {
		const f = render( { key: 'fontSize', label: 'Font size', type: 'dimension' }, '18px', { placeholder: '16px' } );
		const num = f.q( 'input' );
		expect( num.value ).toBe( '18' );
		change( num, '20' );
		expect( f.onChange ).toHaveBeenLastCalledWith( '20px' );
		pick( f.q( '.wee-select' ), 'rem' );
		expect( f.onChange ).toHaveBeenLastCalledWith( '18rem' );
		change( num, '' );
		expect( f.onChange ).toHaveBeenLastCalledWith( '' );
		expect( splitLength( '1.5' , [ '', 'px' ] ) ).toEqual( { number: '1.5', unit: '' } );
		expect( splitLength( 'auto' ) ).toEqual( { number: '', unit: 'px' } );
		expect( joinLength( 'x', 'px' ) ).toBe( '' );
		expect( joinLength( '-2', 'em' ) ).toBe( '-2em' );
	} );

	it( 'box edits sides, links them with a slide toggle and changes the unit', () => {
		const f = render( { key: 'padding', label: 'Padding', type: 'box' }, { top: '10px' } );
		const sides = f.qa( 'input[type="number"]' );
		expect( sides ).toHaveLength( 4 );
		expect( sides[ 0 ].value ).toBe( '10' );
		change( sides[ 2 ], '5' );
		expect( f.onChange ).toHaveBeenLastCalledWith( { top: '10px', bottom: '5px' } );
		click( f.q( '[role="switch"]' ) );
		change( sides[ 1 ], '8' );
		expect( f.onChange ).toHaveBeenLastCalledWith( { top: '8px', right: '8px', bottom: '8px', left: '8px' } );
		pick( f.q( '.wee-select' ), 'em' );
		expect( f.onChange ).toHaveBeenLastCalledWith( { top: '10em' } );
		expect( cleanBox( { top: '', left: '1px' } ) ).toEqual( { left: '1px' } );
		expect( cleanBox( {} ) ).toBeNull();
	} );
} );
