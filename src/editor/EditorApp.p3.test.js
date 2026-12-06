/**
 * The whole app (P3): post lock banner and refresh, node copy/paste through
 * the document's clipboard events.
 */
import { act } from 'react';
import { mountEditor } from './mount';
import { normalizeConfig } from './support/config';
import { sequenceRng } from './support/ids';
import { select } from './store/actions';
import { locate } from './model/tree';
import { rawConfig, sampleTree } from './test-utils/editor-config';
import { fakeApi } from './test-utils/editor-render';

const flush = async () => {
	for ( let i = 0; i < 10; i++ ) {
		await act( async () => {} );
	}
};

const mounted = [];
async function mount( api, overrides = {} ) {
	const el = document.createElement( 'div' );
	document.body.appendChild( el );
	let handles;
	act( () => {
		handles = mountEditor( el, { config: normalizeConfig( { ...rawConfig(), ...overrides } ), api, rng: sequenceRng( 0x300 ), now: () => 0 } );
	} );
	await flush();
	mounted.push( handles );
	return { el, ...handles };
}

describe( 'App (P3)', () => {
	afterEach( () => {
		mounted.splice( 0 ).forEach( ( h ) => act( () => h.root.unmount() ) );
		document.body.innerHTML = '';
		jest.useRealTimers();
	} );

	it( 'shows the lock banner from the config and refreshes the lock on an interval', async () => {
		jest.useFakeTimers();
		const refreshLock = jest.fn( () => Promise.resolve( { locked: false, name: '', takeOverUrl: '', interval: 15 } ) );
		const api = fakeApi( { refreshLock, getDocument: jest.fn( () => Promise.resolve( { tree: sampleTree() } ) ) } );
		const app = await mount( api, { lock: { locked: true, name: 'Alice', takeOverUrl: 'http://x/take', interval: 15 } } );
		expect( app.el.querySelector( '.wee-lock-banner' ).textContent ).toContain( 'Alice' );
		act( () => jest.advanceTimersByTime( 15000 ) );
		await flush();
		expect( refreshLock ).toHaveBeenCalledWith( 42 );
		expect( app.el.querySelector( '.wee-lock-banner' ) ).toBeNull();
	} );

	it( 'copies and pastes nodes through the document clipboard events', async () => {
		const api = fakeApi( { getDocument: jest.fn( () => Promise.resolve( { tree: sampleTree() } ) ) } );
		const app = await mount( api );
		act( () => app.store.dispatch( select( 'n_00000c03' ) ) );
		const data = {};
		const clip = ( type ) => {
			const e = new Event( type, { bubbles: true, cancelable: true } );
			e.clipboardData = { setData: ( k, v ) => ( data[ k ] = v ), getData: ( k ) => data[ k ] || '' };
			act( () => document.body.dispatchEvent( e ) );
			return e;
		};
		expect( clip( 'copy' ).defaultPrevented ).toBe( true );
		expect( data[ 'text/plain' ] ).toContain( '"weeBuilder":1' );
		clip( 'paste' );
		const children = locate( app.store.getState().tree, 'n_00000c02' ).node.children;
		expect( children.map( ( c ) => c.type ) ).toEqual( [ 'heading', 'heading', 'text' ] );
	} );
} );
