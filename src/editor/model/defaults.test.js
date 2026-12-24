import { same, baselineOf, snapshotOf, fieldChanged, styleChanged, styleKeyMatcher, advancedChanged, tabModified, isModified } from './defaults';
import { makeNode } from './tree';

const element = {
	type: 'column',
	defaults: { width: '1/1', tag: 'div', gap: 0 },
	schema: [ { key: 'width', tab: 'content' }, { key: 'tag', tab: 'content' } ],
};
const ids = () => 'n_1';

describe( 'saved defaults and modified detection', () => {
	it( 'same ignores empty values and key order', () => {
		expect( same( { a: 1, b: '' }, { b: null, a: 1 } ) ).toBe( true );
		expect( same( undefined, '' ) ).toBe( true );
		expect( same( false, undefined ) ).toBe( true );
		expect( same( true, undefined ) ).toBe( false );
		expect( same( 0, undefined ) ).toBe( false );
	} );

	it( 'a fresh node is not modified; a changed field is', () => {
		const node = makeNode( element, ids );
		expect( isModified( node, element ) ).toBe( false );
		node.content.width = '1/2';
		expect( fieldChanged( node, element, { key: 'width' } ) ).toBe( true );
		expect( tabModified( node, element, 'content' ) ).toBe( true );
		expect( tabModified( node, element, 'style' ) ).toBe( false );
	} );

	it( 'the baseline is the saved default over the built-in defaults', () => {
		const withDefault = { ...element, savedDefault: { content: { width: '1/2' }, style: { desktop: { color: 'red' } }, advanced: {} } };
		expect( baselineOf( withDefault ).content ).toEqual( { width: '1/2', tag: 'div', gap: 0 } );
		const node = makeNode( withDefault, ids );
		expect( node.content.width ).toBe( '1/2' );
		expect( node.style.desktop.color ).toBe( 'red' );
		expect( isModified( node, withDefault ) ).toBe( false );
		node.content.width = '1/1';
		expect( isModified( node, withDefault ) ).toBe( true );
	} );

	it( 'style sections match their keys, including prefixed extras, on every device and state', () => {
		const node = makeNode( element, ids );
		node.style = { tablet: { marginTop: '4px' }, hover: { fontFamily: 'X' } };
		expect( styleChanged( node, element, styleKeyMatcher( [ 'margin' ] ) ) ).toBe( true );
		expect( styleChanged( node, element, styleKeyMatcher( [ 'border' ] ) ) ).toBe( false );
		expect( styleChanged( node, element, styleKeyMatcher( [ 'fontFamily' ] ) ) ).toBe( true );
		expect( tabModified( node, element, 'style' ) ).toBe( true );
	} );

	it( 'the CSS ID is never part of the snapshot or the modified state', () => {
		const node = makeNode( element, ids );
		node.advanced.cssId = 'hero';
		expect( snapshotOf( node, element ).advanced.cssId ).toBeUndefined();
		expect( isModified( node, element ) ).toBe( false );
		node.advanced.cssClass = 'x';
		expect( advancedChanged( node, element, [ 'cssClass', 'hideOn' ] ) ).toBe( true );
	} );

	it( 'a snapshot is a deep copy', () => {
		const node = makeNode( element, ids );
		node.style = { desktop: { color: 'red' } };
		const snap = snapshotOf( node, element );
		node.style.desktop.color = 'blue';
		expect( snap.style.desktop.color ).toBe( 'red' );
	} );
} );
