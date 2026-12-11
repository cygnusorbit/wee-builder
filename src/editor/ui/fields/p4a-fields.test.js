/**
 * P4a fields: repeater (add, duplicate, delete, move, collapse, limits),
 * global colour swatches, global fonts and size presets.
 */
import { googleOptions } from './googleFonts';
import { createElement, useState } from '@wordpress/element';
import { Field, FIELD_TYPES } from './index';
import { itemTitle, listOps } from './RepeaterField';
import { renderPlain, click, change, byLabel, act, pick } from '../../test-utils/editor-render';
import { withGlobalStyles } from '../../test-utils/global-styles';

const REPEATER = {
	key: 'items',
	label: 'Profiles',
	type: 'repeater',
	min: 1,
	max: 3,
	title_key: 'network',
	item_schema: [
		{ key: 'network', label: 'Network', type: 'select', options: [ { value: 'github', label: 'GitHub' }, { value: 'x', label: 'X' } ], default: 'github' },
		{ key: 'url', label: 'Link', type: 'url', default: '' },
		{ key: 'newTab', label: 'New tab', type: 'toggle', default: false },
	],
};

function Harness( { field, initial, onValue } ) {
	const [ value, setValue ] = useState( initial );
	return createElement( Field, {
		field,
		value,
		onChange: ( v ) => {
			setValue( v );
			onValue( v );
		},
	} );
}

function renderRepeater( initial ) {
	const values = [];
	const r = renderPlain( createElement( Harness, { field: REPEATER, initial, onValue: ( v ) => values.push( v ) } ) );
	const last = () => values[ values.length - 1 ];
	return { ...r, values, last };
}

describe( 'repeater field', () => {
	afterEach( () => ( document.body.innerHTML = '' ) );

	it( 'is a field type', () => {
		expect( Object.keys( FIELD_TYPES ) ).toContain( 'font' );
		expect( itemTitle( REPEATER, { network: 'x' }, 0 ) ).toBe( 'X' );
		expect( itemTitle( { ...REPEATER, title_key: 'url' }, { url: '' }, 1 ) ).toBe( 'Item 2' );
		expect( listOps.move( [ 1, 2, 3 ], 0, 2 ) ).toEqual( [ 2, 3, 1 ] );
		expect( listOps.move( [ 1, 2 ], 0, -1 ) ).toEqual( [ 1, 2 ] );
		expect( listOps.duplicate( [ true, false ], 0 ) ).toEqual( [ true, true, false ] );
	} );

	it( 'adds, edits, duplicates, moves and deletes items', () => {
		const r = renderRepeater( [ { network: 'github', url: '', newTab: false } ] );
		const titles = () => Array.from( r.container.querySelectorAll( '.wee-repeater__title' ) ).map( ( n ) => n.textContent );
		expect( titles() ).toEqual( [ 'GitHub' ] );
		expect( r.container.querySelector( '.wee-repeater__body' ) ).toBeNull();
		expect( byLabel( r.container, 'Delete GitHub' ).disabled ).toBe( true );

		// Add: a default item, opened.
		click( r.container.querySelector( '.wee-repeater__add' ) );
		expect( r.last() ).toEqual( [ { network: 'github', url: '', newTab: false }, { network: 'github', url: '', newTab: false } ] );
		const bodies = r.container.querySelectorAll( '.wee-repeater__body' );
		expect( bodies ).toHaveLength( 1 );

		// Edit inside the open item (second): network select and slide toggle.
		pick( bodies[ 0 ].querySelector( '.wee-select' ), 'x' );
		expect( r.last()[ 1 ].network ).toBe( 'x' );
		click( bodies[ 0 ].querySelector( '[role="switch"]' ) );
		expect( r.last()[ 1 ].newTab ).toBe( true );
		expect( titles() ).toEqual( [ 'GitHub', 'X' ] );

		// Move X up: the open state moves with it.
		click( byLabel( r.container, 'Move X up' ) );
		expect( titles() ).toEqual( [ 'X', 'GitHub' ] );
		expect( r.container.querySelectorAll( '.wee-repeater__item' )[ 0 ].classList.contains( 'is-open' ) ).toBe( true );
		expect( byLabel( r.container, 'Move X up' ).disabled ).toBe( true );
		expect( byLabel( r.container, 'Move GitHub down' ).disabled ).toBe( true );

		// Duplicate to the maximum (3): add and duplicate are disabled there.
		click( byLabel( r.container, 'Duplicate X' ) );
		expect( titles() ).toEqual( [ 'X', 'X', 'GitHub' ] );
		expect( r.last()[ 1 ] ).toEqual( r.last()[ 0 ] );
		expect( r.last()[ 1 ] ).not.toBe( r.last()[ 0 ] );
		expect( r.container.querySelector( '.wee-repeater__add' ).disabled ).toBe( true );

		// Delete.
		click( byLabel( r.container, 'Delete GitHub' ) );
		expect( titles() ).toEqual( [ 'X', 'X' ] );

		// Collapse / expand with aria-expanded.
		const toggle = r.container.querySelector( '.wee-repeater__toggle' );
		expect( toggle.getAttribute( 'aria-expanded' ) ).toBe( 'true' );
		click( toggle );
		expect( toggle.getAttribute( 'aria-expanded' ) ).toBe( 'false' );
		r.unmount();
	} );

	it( 'shows the default list for a missing value', () => {
		const r = renderPlain( createElement( Field, { field: { ...REPEATER, default: [ { network: 'x' } ] }, value: undefined, onChange: () => {} } ) );
		expect( r.container.querySelector( '.wee-repeater__title' ).textContent ).toBe( 'X' );
		r.unmount();
	} );
} );

describe( 'global style fields', () => {
	afterEach( () => ( document.body.innerHTML = '' ) );

	it( 'colour fields show global and theme swatches that apply tokens', () => {
		const onChange = jest.fn();
		const { element, store } = withGlobalStyles( createElement( Field, { field: { key: 'color', label: 'Text color', type: 'color' }, value: 'var(--wee-color-accent)', onChange } ) );
		const r = renderPlain( element );
		click( r.container.querySelector( '.wee-color__swatch' ) );
		const swatches = r.container.querySelectorAll( '.wee-swatch-button' );
		expect( Array.from( swatches ).map( ( b ) => b.getAttribute( 'aria-label' ) ) ).toEqual( [ 'Primary', 'Accent', 'Base (Theme)' ] );
		expect( byLabel( r.container, 'Accent' ).getAttribute( 'aria-pressed' ) ).toBe( 'true' );
		expect( r.container.querySelector( '.wee-color__fill' ).style.backgroundColor ).toBe( 'rgb(230, 80, 84)' );
		click( byLabel( r.container, 'Primary' ) );
		expect( onChange ).toHaveBeenCalledWith( 'var(--wee-color-primary)' );
		click( byLabel( r.container, 'Base (Theme)' ) );
		expect( onChange ).toHaveBeenCalledWith( 'var(--wp--preset--color--base)' );

		act( () => store.update( { showThemeColors: false } ) );
		expect( byLabel( r.container, 'Base (Theme)' ) ).toBeNull();
		r.unmount();
	} );

	it( 'colour fields work without global styles', () => {
		const r = renderPlain( createElement( Field, { field: { key: 'color', label: 'C', type: 'color' }, value: '#fff', onChange: () => {} } ) );
		expect( r.container.querySelector( '.wee-swatches' ) ).toBeNull();
		r.unmount();
	} );

	it( 'font field lists global and theme fonts', () => {
		const onChange = jest.fn();
		const { element } = withGlobalStyles( createElement( Field, { field: { key: 'fontFamily', label: 'Font family', type: 'font' }, value: '', onChange } ) );
		const r = renderPlain( element );
		const select = r.container.querySelector( '.wee-select' );
		click( select );
		const labels = Array.from( r.container.querySelectorAll( '[role=option]' ) ).map( ( o ) => o.textContent );
		expect( labels.slice( 0, 3 ) ).toEqual( [ 'Default', 'Body', 'Serif (Theme)' ] );
		expect( labels ).toHaveLength( 23 + googleOptions().length );
		expect( labels ).toContain( 'Open Sans' );
		expect( labels ).not.toContain( 'Baloo 2' );
		expect( labels[ 3 ] ).toContain( 'apple-system' );
		click( r.container.querySelector( '[data-value="var(--wee-font-body)"]' ) );
		expect( onChange ).toHaveBeenCalledWith( 'var(--wee-font-body)' );
		r.unmount();
	} );

	it( 'font field searches and stores a standard stack without quotes', () => {
		const onChange = jest.fn();
		const { element } = withGlobalStyles( createElement( Field, { field: { key: 'fontFamily', label: 'Font family', type: 'font' }, value: '', onChange } ) );
		const r = renderPlain( element );
		click( r.container.querySelector( '.wee-select' ) );
		const search = document.querySelector( '.wee-dd__search-input' ) || r.container.querySelector( '.wee-dd__search-input' );
		expect( search ).not.toBeNull();
		const set = Object.getOwnPropertyDescriptor( window.HTMLInputElement.prototype, 'value' ).set;
		act( () => {
			set.call( search, 'palatino' );
			search.dispatchEvent( new Event( 'input', { bubbles: true } ) );
		} );
		const items = Array.from( r.container.querySelectorAll( '[role=option]' ) );
		expect( items ).toHaveLength( 1 );
		click( items[ 0 ] );
		expect( onChange ).toHaveBeenCalledWith( 'Palatino Linotype, Book Antiqua, Palatino, serif' );
		r.unmount();
	} );

	it( 'font size offers the size presets', () => {
		const onChange = jest.fn();
		const field = { key: 'fontSize', label: 'Font size', type: 'dimension', presets: 'sizes' };
		const { element } = withGlobalStyles( createElement( Field, { field, value: 'var(--wee-size-m)', onChange } ) );
		const r = renderPlain( element );
		const chips = Array.from( r.container.querySelectorAll( '.wee-chip' ) );
		expect( chips.map( ( c ) => c.textContent ) ).toEqual( [ 'Medium', 'Extra large', 'Small' ] );
		expect( chips[ 0 ].getAttribute( 'aria-pressed' ) ).toBe( 'true' );
		expect( r.container.querySelector( 'input[type="number"]' ).value ).toBe( '' );
		click( chips[ 1 ] );
		expect( onChange ).toHaveBeenCalledWith( 'var(--wee-size-xl)' );
		click( chips[ 0 ] );
		expect( onChange ).toHaveBeenLastCalledWith( '' );
		r.unmount();
	} );
} );

// wee-patch-209-tests
describe( 'typography set applied from the font field', () => {
	const { setPatches } = require( './FontField' );
	const gs = { state: { data: { fonts: [
		{ slug: 'h', name: 'H', stack: 'Inter', variant: '600', size: '48px' },
		{ slug: 'b', name: 'B', stack: 'Inter' },
	] } } };
	it( 'references only the fields the set defines', () => {
		expect( setPatches( gs, 'var(--wee-font-h)', {} ) ).toEqual( [
			[ 'fontWeight', 'var(--wee-fontset-h-weight)' ],
			[ 'fontSize', 'var(--wee-fontset-h-size)' ],
		] );
	} );
	it( 'clears references of the previous set and leaves manual values', () => {
		const own = { fontWeight: 'var(--wee-fontset-h-weight)', fontSize: '20px' };
		expect( setPatches( gs, 'var(--wee-font-b)', own ) ).toEqual( [ [ 'fontWeight', '' ] ] );
		expect( setPatches( gs, '', own ) ).toEqual( [ [ 'fontWeight', '' ] ] );
	} );
} );
