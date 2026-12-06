import { record, undo, redo, emptyHistory, HISTORY_LIMIT, COALESCE_MS } from './history';

const t = ( n ) => ( { version: 1, root: [], n } );

describe( 'history', () => {
	it( 'records, undoes and redoes', () => {
		let h = record( emptyHistory(), t( 0 ), null, 0 );
		h = record( h, t( 1 ), null, 10 );
		expect( h.past ).toEqual( [ t( 0 ), t( 1 ) ] );
		const u = undo( h, t( 2 ) );
		expect( u.tree ).toEqual( t( 1 ) );
		expect( u.history.future ).toEqual( [ t( 2 ) ] );
		const r = redo( u.history, u.tree );
		expect( r.tree ).toEqual( t( 2 ) );
		expect( r.history.past ).toEqual( [ t( 0 ), t( 1 ) ] );
		expect( undo( emptyHistory(), t( 0 ) ) ).toBeNull();
		expect( redo( emptyHistory(), t( 0 ) ) ).toBeNull();
	} );

	it( 'coalesces the same key inside the window only', () => {
		let h = record( emptyHistory(), t( 0 ), 'k', 1000 );
		h = record( h, t( 1 ), 'k', 1000 + COALESCE_MS - 1 );
		expect( h.past ).toHaveLength( 1 );
		h = record( h, t( 2 ), 'k', 1000 + 2 * COALESCE_MS );
		expect( h.past ).toHaveLength( 2 );
		h = record( h, t( 3 ), 'other', 1000 + 2 * COALESCE_MS + 1 );
		expect( h.past ).toHaveLength( 3 );
		h = record( h, t( 4 ), null, 1000 + 2 * COALESCE_MS + 2 );
		h = record( h, t( 5 ), null, 1000 + 2 * COALESCE_MS + 3 );
		expect( h.past ).toHaveLength( 5 );
	} );

	it( 'a new change clears redo', () => {
		let h = record( emptyHistory(), t( 0 ), null, 0 );
		h = undo( h, t( 1 ) ).history;
		expect( h.future ).toHaveLength( 1 );
		h = record( h, t( 0 ), null, 1 );
		expect( h.future ).toHaveLength( 0 );
	} );

	it( 'caps the history at 100 entries', () => {
		let h = emptyHistory();
		for ( let i = 0; i < HISTORY_LIMIT + 20; i++ ) {
			h = record( h, t( i ), null, i * 1000 );
		}
		expect( HISTORY_LIMIT ).toBe( 100 );
		expect( h.past ).toHaveLength( 100 );
		expect( h.past[ 0 ] ).toEqual( t( 20 ) );
	} );
} );
