import { createRenderScheduler, RENDER_MS } from './renderScheduler';

const flush = async () => {
	for ( let i = 0; i < 10; i++ ) {
		await Promise.resolve();
	}
};

describe( 'render scheduler', () => {
	beforeEach( () => jest.useFakeTimers() );
	afterEach( () => jest.useRealTimers() );

	it( 'debounces renders by 150 ms and applies the result', async () => {
		const render = jest.fn( ( tree ) => Promise.resolve( { html: 'h' + tree.n, css: 'c' } ) );
		const apply = jest.fn();
		const busy = [];
		const s = createRenderScheduler( { render, apply, onBusy: ( b ) => busy.push( b ) } );
		expect( RENDER_MS ).toBe( 150 );
		s.schedule( { n: 1 } );
		jest.advanceTimersByTime( 100 );
		s.schedule( { n: 2 } );
		jest.advanceTimersByTime( 149 );
		expect( render ).not.toHaveBeenCalled();
		jest.advanceTimersByTime( 1 );
		expect( render ).toHaveBeenCalledTimes( 1 );
		expect( render ).toHaveBeenCalledWith( { n: 2 } );
		await flush();
		expect( apply ).toHaveBeenCalledWith( { html: 'h2', css: 'c' } );
		expect( busy ).toEqual( [ true, false ] );
	} );

	it( 'drops answers that arrive after a newer request', async () => {
		const resolvers = [];
		const render = jest.fn( () => new Promise( ( r ) => resolvers.push( r ) ) );
		const apply = jest.fn();
		const s = createRenderScheduler( { render, apply } );
		s.schedule( { n: 1 } );
		jest.advanceTimersByTime( 150 );
		s.schedule( { n: 2 } );
		jest.advanceTimersByTime( 150 );
		await flush();
		resolvers[ 1 ]( { html: 'new', css: '' } );
		await flush();
		resolvers[ 0 ]( { html: 'old', css: '' } );
		await flush();
		expect( apply.mock.calls ).toEqual( [ [ { html: 'new', css: '' } ] ] );
	} );

	it( 'reports errors and coerces bad answers; cancel stops everything', async () => {
		const onError = jest.fn();
		const apply = jest.fn();
		const s = createRenderScheduler( { render: () => Promise.reject( new Error( 'x' ) ), apply, onError } );
		s.schedule( {} );
		jest.advanceTimersByTime( 150 );
		await flush();
		expect( onError ).toHaveBeenCalledTimes( 1 );

		const s2 = createRenderScheduler( { render: () => Promise.resolve( { html: 5 } ), apply } );
		s2.schedule( {} );
		jest.advanceTimersByTime( 150 );
		await flush();
		expect( apply ).toHaveBeenCalledWith( { html: '', css: '' } );

		const render = jest.fn( () => Promise.resolve( {} ) );
		const s3 = createRenderScheduler( { render, apply } );
		s3.schedule( {} );
		s3.cancel();
		jest.advanceTimersByTime( 1000 );
		expect( render ).not.toHaveBeenCalled();
	} );
} );
