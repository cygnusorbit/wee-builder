/**
 * @jest-environment jsdom
 */
import { compileStyle } from './compile';
import {
	EditorStyle,
	useEditorStyleClass,
	hiddenClassName,
	HIDDEN_CLASS,
} from './EditorStyle';
import { render, cleanup } from '../test-utils/dom';

afterEach( cleanup );

describe( 'useEditorStyleClass', () => {
	it( 'prefixes and keeps a uuid', () => {
		expect( useEditorStyleClass( 'a1b2-c3_d4' ) ).toBe( 'wee-edit-a1b2-c3_d4' );
	} );

	it( 'strips characters that are unsafe in a selector', () => {
		expect( useEditorStyleClass( 'a b<c>{d};' ) ).toBe( 'wee-edit-abcd' );
	} );

	it( 'tolerates missing or odd ids', () => {
		expect( useEditorStyleClass( undefined ) ).toBe( 'wee-edit-unknown' );
		expect( useEditorStyleClass( 5 ) ).toBe( 'wee-edit-unknown' );
		expect( useEditorStyleClass( '' ) ).toBe( 'wee-edit-unknown' );
	} );
} );

describe( 'hiddenClassName', () => {
	it( 'is set only when the current device is in hideOn', () => {
		const attrs = { weeAdvanced: { hideOn: [ 'tablet' ] } };
		expect( hiddenClassName( attrs, 'tablet' ) ).toBe( HIDDEN_CLASS );
		expect( hiddenClassName( attrs, 'mobile' ) ).toBe( '' );
	} );

	it( 'tolerates missing or odd attributes', () => {
		expect( hiddenClassName( undefined, 'mobile' ) ).toBe( '' );
		expect( hiddenClassName( {}, 'mobile' ) ).toBe( '' );
		expect( hiddenClassName( { weeAdvanced: 'x' }, 'mobile' ) ).toBe( '' );
		expect( hiddenClassName( { weeAdvanced: { hideOn: 'mobile' } }, 'mobile' ) ).toBe(
			''
		);
	} );
} );

describe( 'EditorStyle', () => {
	it( 'renders the compiled css for the block class', () => {
		const weeStyle = { desktop: { color: 'red' }, mobile: { color: 'blue' } };
		const { container } = render(
			<EditorStyle clientId="id1" attributes={ { weeStyle } } />
		);
		const css = container.querySelector( 'style' ).textContent;
		expect( css ).toContain( compileStyle( '.wee-edit-id1', weeStyle ) );
		expect( css ).toContain( '.wee-edit-id1{' );
	} );

	it( 'drops unsafe values like the compiler does', () => {
		const { container } = render(
			<EditorStyle
				clientId="id1"
				attributes={ { weeStyle: { desktop: { color: 'red;} body{display:none' } } } }
			/>
		);
		expect( container.querySelector( 'style' ).textContent ).not.toContain(
			'body'
		);
	} );

	it( 'never applies hideStyle (display:none) in the editor', () => {
		const { container } = render(
			<EditorStyle
				clientId="id1"
				attributes={ { weeStyle: {}, weeAdvanced: { hideOn: [ 'desktop' ] } } }
			/>
		);
		expect( container.querySelector( 'style' ).textContent ).not.toContain(
			'display:none'
		);
	} );

	it( 'puts the base declarations before the compiled styles', () => {
		const { container } = render(
			<EditorStyle
				clientId="id1"
				base="display:flex"
				attributes={ { weeStyle: { desktop: { display: 'block' } } } }
			/>
		);
		const css = container.querySelector( 'style' ).textContent;
		expect( css.indexOf( '.wee-edit-id1{display:flex}' ) ).toBe( 0 );
		expect( css.indexOf( 'display:block' ) ).toBeGreaterThan( 0 );
	} );

	it( 'does not throw without attributes', () => {
		expect( () => render( <EditorStyle clientId="id1" /> ) ).not.toThrow();
	} );
} );
