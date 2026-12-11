import { listInteractions } from './InteractionsPanel';

describe( 'listInteractions (wee-patch-213-tests)', () => {
	it( 'lists motion in document order, one row per interaction', () => {
		const tree = [
			{ id: 'a', type: 'container', advanced: { fx: { animIn: 'fade-up', animDelay: 200 } }, children: [
				{ id: 'b', type: 'heading', advanced: { fx: { hoverFx: 'lift', parallax: 0 } } },
				{ id: 'c', type: 'text', advanced: {} },
			] },
			{ id: 'd', type: 'text', advanced: { fx: { parallax: 20, textReveal: 'words' } } },
		];
		expect( listInteractions( tree ).map( ( r ) => r.id + ':' + r.text ) ).toEqual( [
			'a:On scroll into view: Fade up',
			'b:On hover: Lift',
			'd:Text reveal: Words',
			'd:On scroll: Parallax 20',
		] );
	} );

	it( 'clearing the entrance animation clears its timing too', () => {
		const row = listInteractions( [ { id: 'a', type: 'text', advanced: { fx: { animIn: 'zoom-in' } } } ] )[ 0 ];
		expect( row.clear ).toEqual( [ 'animIn', 'animDelay', 'animDuration', 'animStagger', 'animRepeat' ] );
	} );

	it( 'ignores nodes without motion', () => {
		expect( listInteractions( [ { id: 'a', type: 'text' }, { id: 'b', type: 'text', advanced: { fx: { animIn: '' } } } ] ) ).toEqual( [] );
	} );
} );

describe( 'listInteractions: interactions list (wee-patch-217)', () => {
	it( 'lists the new interactions before the older motion fields of a node', () => {
		const rows = listInteractions( [ { id: 'a', type: 'text', advanced: { interactions: [ { trigger: 'hover', effect: 'scale' }, { trigger: 'view', type: 'out' } ], fx: { hoverFx: 'lift' } } } ] );
		expect( rows.map( ( r ) => r.text ) ).toEqual( [ 'On hover: Scale in', 'On scroll into view: Fade out', 'On hover: Lift' ] );
		expect( rows[ 1 ].ixIndex ).toBe( 1 );
		expect( rows[ 2 ].ixIndex ).toBeUndefined();
	} );
} );
