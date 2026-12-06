/**
 * @jest-environment jsdom
 */
jest.mock( '@wordpress/components', () => require( '../../test-utils/wp-components' ), {
	virtual: true,
} );
jest.mock( '@wordpress/block-editor', () => require( '../../test-utils/wp-block-editor' ), {
	virtual: true,
} );

import ColorControl, { flattenPalette } from './ColorControl';
import { __setSettings } from '../../test-utils/wp-block-editor';
import { render, cleanup, click, type, byLabel } from '../../test-utils/dom';

const PALETTE = [
	{ name: 'Primary', slug: 'primary', color: '#111111' },
	{ name: 'Secondary', slug: 'secondary', color: '#222222' },
];

function makeStyle( own = {}, inherited = {} ) {
	return {
		get: jest.fn( ( prop ) => own[ prop ] ),
		inherited: jest.fn( ( prop ) => inherited[ prop ] ?? own[ prop ] ),
		set: jest.fn(),
		clear: jest.fn(),
	};
}

beforeEach( () => __setSettings( { 'color.palette': PALETTE } ) );
afterEach( cleanup );

describe( 'ColorControl', () => {
	it( 'writes a palette colour as a preset variable', () => {
		const style = makeStyle();
		const { container } = render(
			<ColorControl style={ style } prop="color" label="Text color" />
		);
		click( byLabel( container, 'Primary' ) );
		expect( style.set ).toHaveBeenCalledWith(
			'color',
			'var(--wp--preset--color--primary)'
		);
	} );

	it( 'writes a custom value as typed', () => {
		const style = makeStyle();
		const { container } = render(
			<ColorControl style={ style } prop="color" label="Text color" />
		);
		type( byLabel( container, 'Text color custom value' ), '#ff0000' );
		expect( style.set ).toHaveBeenCalledWith( 'color', '#ff0000' );
	} );

	it( 'strips characters the compiler rejects from the custom value', () => {
		const style = makeStyle();
		const { container } = render(
			<ColorControl style={ style } prop="color" label="Text color" />
		);
		type( byLabel( container, 'Text color custom value' ), 'red;} body{x:"y"}<[\\' );
		expect( style.set ).toHaveBeenCalledWith( 'color', 'red bodyx:y' );
	} );

	it( 'shows the inherited value as placeholder and no Reset when unset', () => {
		const style = makeStyle( {}, { color: '#abcdef' } );
		const { container } = render(
			<ColorControl style={ style } prop="color" label="Text color" />
		);
		expect( byLabel( container, 'Text color custom value' ).placeholder ).toBe( '#abcdef' );
		expect( byLabel( container, 'Reset Text color' ) ).toBeNull();
	} );

	it( 'Reset clears the property', () => {
		const style = makeStyle( { color: 'var(--wp--preset--color--primary)' } );
		const { container } = render(
			<ColorControl style={ style } prop="color" label="Text color" />
		);
		click( byLabel( container, 'Reset Text color' ) );
		expect( style.clear ).toHaveBeenCalledWith( 'color' );
	} );
} );

describe( 'flattenPalette', () => {
	it( 'accepts flat lists, origin groups and origin objects', () => {
		expect( flattenPalette( PALETTE ) ).toHaveLength( 2 );
		expect( flattenPalette( [ { name: 'Theme', colors: PALETTE } ] ) ).toHaveLength( 2 );
		expect( flattenPalette( { theme: PALETTE, default: [ PALETTE[ 0 ] ] } ) ).toHaveLength( 2 );
	} );

	it( 'drops unsafe slugs, duplicates and junk', () => {
		const out = flattenPalette( [
			{ name: 'Bad', slug: 'a);x', color: '#000' },
			{ name: 'Dup', slug: 'primary', color: '#333' },
			...PALETTE,
			null,
			'x',
		] );
		expect( out.map( ( entry ) => entry.slug ) ).toEqual( [ 'primary', 'secondary' ] );
		expect( flattenPalette( undefined ) ).toEqual( [] );
	} );
} );
