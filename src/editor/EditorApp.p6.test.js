/**
 * A page converted from the old Gutenberg blocks opens unsaved, with a notice.
 */
import { act } from 'react';
import { mountEditor } from './mount';
import { normalizeConfig } from './support/config';
import { sequenceRng } from './support/ids';
import { convertedMessage } from './EditorApp';
import { rawConfig, sampleTree } from './test-utils/editor-config';
import { fakeApi } from './test-utils/editor-render';

const flush = async () => {
	for ( let i = 0; i < 10; i++ ) {
		await act( async () => {} );
	}
};

describe( 'convertedMessage', () => {
	it( 'names the count and mentions simplified blocks only when there are some', () => {
		expect( convertedMessage( { blocks: 8, approximated: 0 } ) ).toContain( '8 converted' );
		expect( convertedMessage( { blocks: 8, approximated: 0 } ) ).not.toContain( 'simplified' );
		expect( convertedMessage( { blocks: 8, approximated: 2 } ) ).toContain( '2 blocks were simplified' );
		expect( convertedMessage( undefined ) ).toContain( '0 converted' );
	} );
} );

describe( 'editor: converted page', () => {
	it( 'loads dirty and shows a notice', async () => {
		const el = document.createElement( 'div' );
		el.id = 'wee-editor-root';
		document.body.appendChild( el );
		const api = fakeApi( {
			getDocument: jest.fn( () => Promise.resolve( { tree: sampleTree(), converted: { blocks: 3, approximated: 1 } } ) ),
		} );
		let handles;
		act( () => {
			let time = 0;
			handles = mountEditor( el, { config: normalizeConfig( rawConfig() ), api, rng: sequenceRng( 0x900 ), now: () => ( time += 1000 ) } );
		} );
		await flush();

		expect( handles.store.getState().dirty ).toBe( true );
		expect( handles.store.getState().toasts.map( ( t ) => t.message ).join( ' ' ) ).toContain( '3 converted' );

		act( () => handles.root.unmount() );
		el.remove();
	} );
} );
