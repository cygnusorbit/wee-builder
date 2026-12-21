/**
 * Left panel: Elements tab (presets, search, click-to-add) and Settings tab
 * (Content / Style per device / Advanced).
 */
import { createElement } from '@wordpress/element';
import { Panel } from './Panel';
import { groupElements } from './ElementsPanel';
import { select, setDevice, setSettingsTab } from '../store/actions';
import { findNode } from '../model/tree';
import { sampleTree } from '../test-utils/editor-config';
import { renderEditor, click, change, byText, byLabel, act, pick } from '../test-utils/editor-render';

const tile = ( c, type ) => c.querySelector( '.wee-element-tile[data-type="' + type + '"]' );

describe( 'Elements panel', () => {
	afterEach( () => ( document.body.innerHTML = '' ) );

	it( 'groups elements by category in layout, basic, media order and searches', () => {
		const r = renderEditor( createElement( Panel ), { tree: sampleTree() } );
		const headings = Array.from( r.container.querySelectorAll( '.wee-elements__section h2' ) ).map( ( h ) => h.textContent );
		expect( headings ).toEqual( [ 'Layout', 'Basic', 'Media', 'WordPress' ] ); // wee-patch-886 wee-patch-890
		change( r.container.querySelector( 'input[type="search"]' ), 'ima' );
		expect( Array.from( r.container.querySelectorAll( '.wee-element-tile' ) ).map( ( b ) => b.dataset.type ) ).toEqual( [ 'image', 'image' ] ); // Media + WordPress
		expect( groupElements( [ { type: 'z', label: 'Z', category: 'zeta' }, { type: 'a', label: 'A', category: 'basic' } ], '' ).map( ( g ) => g.category ) ).toEqual( [ 'basic', 'zeta' ] );
		r.unmount();
	} );

	it( 'the WordPress group also lists Image and Text and they stay in Media and Basic', () => {
		const r = renderEditor( createElement( Panel ), { tree: sampleTree() } );
		const typesIn = ( label ) => {
			const h = Array.from( r.container.querySelectorAll( '.wee-elements__section h2' ) ).find( ( x ) => x.textContent === label );
			return Array.from( h.closest( 'section' ).querySelectorAll( '.wee-element-tile' ) ).map( ( b ) => b.dataset.type );
		};
		expect( typesIn( 'WordPress' ) ).toEqual( expect.arrayContaining( [ 'image', 'text' ] ) );
		expect( typesIn( 'Media' ) ).toContain( 'image' );
		expect( typesIn( 'Basic' ) ).toContain( 'text' );
		expect( groupElements( [ { type: 'text', label: 'Text', category: 'basic' } ], '' ).map( ( g ) => g.category ) ).toEqual( [ 'basic', 'wordpress' ] );
		r.unmount();
	} );

	it( 'click adds to the selected column; with nothing selected a new container is made', () => {
		const r = renderEditor( createElement( Panel ), { tree: sampleTree() } );
		act( () => r.store.dispatch( select( 'n_00000c05' ) ) );
		act( () => r.store.dispatch( { type: 'SET_PANEL_TAB', tab: 'elements' } ) );
		click( tile( r.container, 'button' ) );
		expect( findNode( r.store.getState().tree, 'n_00000c05' ).children.map( ( n ) => n.type ) ).toEqual( [ 'button' ] );
		// Adding selects the new node and opens Settings.
		expect( r.store.getState().panelTab ).toBe( 'settings' );
		act( () => r.store.dispatch( select( null ) ) );
		click( tile( r.container, 'heading' ) );
		const root = r.store.getState().tree.root;
		expect( root ).toHaveLength( 2 );
		expect( root[ 1 ].children[ 0 ].children[ 0 ].type ).toBe( 'heading' );
		r.unmount();
	} );

	it( 'layout presets insert a container after the selected one', () => {
		const r = renderEditor( createElement( Panel ), { tree: sampleTree() } );
		const presets = r.container.querySelectorAll( '.wee-preset' );
		expect( presets ).toHaveLength( 10 );
		click( byLabel( r.container, 'Add layout 1/3 + 1/3 + 1/3' ) );
		const root = r.store.getState().tree.root;
		expect( root ).toHaveLength( 2 );
		expect( root[ 1 ].children.map( ( c ) => c.content.width ) ).toEqual( [ '1_3', '1_3', '1_3' ] );
		r.unmount();
	} );
} );

describe( 'Settings panel', () => {
	afterEach( () => ( document.body.innerHTML = '' ) );

	const open = ( id ) => {
		const r = renderEditor( createElement( Panel ), { tree: sampleTree() } );
		act( () => r.store.dispatch( select( id ) ) );
		return r;
	};

	it( 'asks for a selection when nothing is selected', () => {
		const r = renderEditor( createElement( Panel ), { tree: sampleTree() } );
		click( byText( r.container, '[role="tab"]', 'Settings' ) );
		expect( r.container.textContent ).toContain( 'Select an element' );
		r.unmount();
	} );

	it( 'Content tab edits the selected node', () => {
		const r = open( 'n_00000c03' );
		expect( r.container.querySelector( '.wee-settings__title' ).textContent ).toBe( 'Edit Heading' );
		const input = r.container.querySelector( '.wee-settings__body input' );
		expect( input.value ).toBe( 'Hello' );
		change( input, 'Hello there' );
		expect( findNode( r.store.getState().tree, 'n_00000c03' ).content.text ).toBe( 'Hello there' );
		pick( r.container.querySelector( '.wee-settings__body .wee-select' ), '3' );
		expect( findNode( r.store.getState().tree, 'n_00000c03' ).content.level ).toBe( '3' );
		r.unmount();
	} );

	it( 'Content shows defaults for missing keys', () => {
		const r = open( 'n_00000c01' );
		const gap = r.container.querySelector( 'input[type="number"]' );
		expect( gap.value ).toBe( '20' );
		r.unmount();
	} );

	it( 'Style tab shows the element groups and writes to the current device', () => {
		const r = open( 'n_00000c03' );
		click( byText( r.container, '[role="tab"]', 'Style' ) );
		const groups = Array.from( r.container.querySelectorAll( '.wee-section__title' ) ).map( ( s ) => s.textContent );
		expect( groups ).toEqual( [ 'Layout', 'Spacing', 'Size', 'Position', 'Typography', 'Background', 'Border', 'Effects' ] );
		const color = () => r.container.querySelector( '.wee-color input[type="text"]' );
		change( color(), '#112233' );
		expect( findNode( r.store.getState().tree, 'n_00000c03' ).style ).toEqual( { desktop: { color: '#112233' } } );
		expect( r.container.querySelectorAll( '.wee-value-dot.is-set' ) ).toHaveLength( 1 );

		act( () => r.store.dispatch( setDevice( 'mobile' ) ) );
		expect( color().value ).toBe( '' );
		expect( color().placeholder ).toBe( '#112233' );
		expect( r.container.querySelectorAll( '.wee-value-dot.is-set' ) ).toHaveLength( 0 );
		expect( r.container.querySelectorAll( '.wee-value-dot.is-inherited' ).length ).toBeGreaterThan( 0 );
		change( color(), '#445566' );
		const fontSize = Array.from( r.container.querySelectorAll( '.wee-field' ) ).find( ( f ) => f.textContent.startsWith( 'Font size' ) );
		change( fontSize.querySelector( '.wee-dimension input' ), '30' );
		expect( findNode( r.store.getState().tree, 'n_00000c03' ).style ).toEqual( {
			desktop: { color: '#112233' },
			mobile: { color: '#445566', fontSize: '30px' },
		} );
		change( color(), '' );
		expect( findNode( r.store.getState().tree, 'n_00000c03' ).style.mobile ).toEqual( { fontSize: '30px' } );
		r.unmount();
	} );

	it( 'Style tab never offers gap for containers', () => {
		const r = open( 'n_00000c01' );
		act( () => r.store.dispatch( setSettingsTab( 'style' ) ) );
		expect( r.container.textContent ).not.toMatch( /\bGap\b/ );
		expect( r.container.textContent ).toContain( 'Justify content' );
		r.unmount();
	} );

	it( 'General tab: ID, Attributes and Display Conditions rows', () => {
		const r = open( 'n_00000c04' );
		click( byText( r.container, '[role="tab"]', 'General' ) );
		expect( r.container.querySelectorAll( '.wee-expandrow .wee-crown' ) ).toHaveLength( 2 );
		click( r.container.querySelector( 'button[aria-label="Display Conditions"]' ) );
		const switches = r.container.querySelectorAll( '.wee-expandrow [role="switch"]' );
		expect( switches ).toHaveLength( 3 );
		click( switches[ 2 ] );
		click( r.container.querySelectorAll( '.wee-expandrow [role="switch"]' )[ 0 ] );
		click( r.container.querySelector( 'button[aria-label="Attributes"]' ) );
		const classes = Array.from( r.container.querySelectorAll( '.wee-field' ) ).find( ( f ) => /^CSS classes/.test( f.textContent ) ).querySelector( 'input' );
		change( classes, 'a b' );
		const idInput = Array.from( r.container.querySelectorAll( '.wee-field' ) ).find( ( f ) => /^ID/.test( f.textContent ) ).querySelector( 'input' );
		change( idInput, 'intro' );
		expect( findNode( r.store.getState().tree, 'n_00000c04' ).advanced ).toEqual( { hideOn: [ 'desktop', 'mobile' ], cssId: 'intro', cssClass: 'a b' } );
		click( Array.from( r.container.querySelectorAll( '[role="tab"]' ) ).filter( ( t ) => t.textContent === 'Interactions' ).pop() );
		expect( r.container.querySelector( '.wee-advanced-tab' ).textContent ).not.toContain( 'Hide on desktop' );
		r.unmount();
	} );

	it( 'tabs support arrow keys', () => {
		const r = open( 'n_00000c03' );
		const tab = byText( r.container, '.wee-settings [role="tab"]', 'General' );
		act( () => {
			tab.dispatchEvent( new KeyboardEvent( 'keydown', { key: 'ArrowRight', bubbles: true } ) );
		} );
		expect( r.store.getState().settingsTab ).toBe( 'style' );
		act( () => {
			tab.dispatchEvent( new KeyboardEvent( 'keydown', { key: 'ArrowLeft', bubbles: true } ) );
		} );
		expect( r.store.getState().settingsTab ).toBe( 'content' );
		r.unmount();
	} );
} );
