import { createIdFactory, sequenceRng, ID_PATTERN } from './ids';

describe( 'node ids', () => {
	it( 'random ids match n_ + 8 hex', () => {
		const make = createIdFactory();
		for ( let i = 0; i < 50; i++ ) {
			expect( make() ).toMatch( ID_PATTERN );
		}
	} );

	it( 'skips taken and invalid candidates', () => {
		const candidates = [ 'bad', 'n_00000001', 'n_00000002' ];
		const make = createIdFactory( () => candidates.shift(), ( id ) => id === 'n_00000001' );
		expect( make() ).toBe( 'n_00000002' );
	} );

	it( 'sequenceRng is deterministic and gives up when nothing is free', () => {
		const rng = sequenceRng( 255 );
		expect( rng() ).toBe( 'n_000000ff' );
		expect( rng() ).toBe( 'n_00000100' );
		expect( () => createIdFactory( () => 'n_00000001', () => true )() ).toThrow();
	} );
} );
