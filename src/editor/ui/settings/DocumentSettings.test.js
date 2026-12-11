import { createElement } from '@wordpress/element';
import { renderEditor, fakeApi, change, act, makeStore, pick } from '../../test-utils/editor-render';
import { normalizeConfig, normalizeDocumentSettings } from '../../support/config';
import { rawConfig } from '../../test-utils/editor-config';
import { DocumentSettings } from './DocumentSettings';
import { SettingsPanel } from '../SettingsPanel';
import { widgetFor } from '../fields/WidgetField';
import { createApi } from '../../support/api';

const RAW_SETTINGS = {
	title: 'Display',
	fields: [
		{ key: 'priority', label: 'Priority', type: 'number', min: 0, max: 99 },
		{ key: 'kind', label: 'Kind', type: 'select', options: [ { value: 'a', label: 'A' }, { value: 'b', label: 'B' } ] },
		{ key: 'rules', label: 'Rules', type: 'widget', widget: 'test-widget' },
		{ key: 'bad key', type: 'text' },
		{ key: 'x', type: 'nope' },
	],
	values: { priority: 5, kind: 'a' },
};

function setup( api ) {
	const config = normalizeConfig( { ...rawConfig(), documentSettings: RAW_SETTINGS } );
	const made = makeStore( { config } );
	return renderEditor( createElement( DocumentSettings, { delay: 0 } ), { ...made, api } );
}

describe( 'config.documentSettings', () => {
	it( 'keeps known field types only, and nothing when there are none', () => {
		const s = normalizeDocumentSettings( RAW_SETTINGS );
		expect( s.fields.map( ( f ) => f.key ) ).toEqual( [ 'priority', 'kind', 'rules' ] );
		expect( s.fields[ 1 ].options ).toEqual( [ { value: 'a', label: 'A' }, { value: 'b', label: 'B' } ] );
		expect( s.values ).toEqual( { priority: 5, kind: 'a' } );
		expect( normalizeDocumentSettings( null ) ).toBeNull();
		expect( normalizeDocumentSettings( { fields: [ { key: 'x', type: 'nope' } ] } ) ).toBeNull();
	} );
} );

describe( 'api.saveDocumentSettings', () => {
	it( 'posts the values to the document-settings route', async () => {
		const fetcher = jest.fn( () => Promise.resolve( {} ) );
		await createApi( fetcher ).saveDocumentSettings( 42, { a: 1 } );
		expect( fetcher ).toHaveBeenCalledWith( { path: '/wee-builder/v1/document-settings/42', method: 'POST', data: { values: { a: 1 } } } );
		await expect( createApi( fetcher ).saveDocumentSettings( 0, {} ) ).rejects.toThrow();
	} );
} );

describe( 'DocumentSettings', () => {
	afterEach( () => {
		delete window.weeBuilder;
	} );

	it( 'renders nothing without settings', () => {
		const r = renderEditor( createElement( DocumentSettings ) );
		expect( r.container.innerHTML ).toBe( '' );
		r.unmount();
	} );

	it( 'shows the fields and saves a change on its own', async () => {
		jest.useFakeTimers();
		const api = fakeApi( { saveDocumentSettings: jest.fn( () => Promise.resolve( {} ) ) } );
		const r = setup( api );
		expect( r.container.querySelector( 'h3' ).textContent ).toBe( 'Display' );
		change( r.container.querySelector( 'input[type="number"]' ), '9' );
		await act( async () => {
			jest.runAllTimers();
		} );
		expect( api.saveDocumentSettings ).toHaveBeenCalledWith( 42, expect.objectContaining( { kind: 'a' } ) );
		expect( api.saveDocumentSettings.mock.calls[ 0 ][ 1 ].priority ).toBeDefined();
		expect( r.container.querySelector( '[role="status"]' ).textContent ).toBe( 'Saved' );
		r.unmount();
		jest.useRealTimers();
	} );

	it( 'reports a failed save', async () => {
		jest.useFakeTimers();
		const api = fakeApi( { saveDocumentSettings: jest.fn( () => Promise.reject( new Error( 'no' ) ) ) } );
		const r = setup( api );
		pick( r.container.querySelector( '.wee-select' ), 'b' );
		await act( async () => {
			jest.runAllTimers();
		} );
		expect( r.container.querySelector( '[role="status"]' ).textContent ).toBe( 'Could not save' );
		r.unmount();
		jest.useRealTimers();
	} );

	it( 'mounts a widget supplied by an add-on and saves what it reports', async () => {
		jest.useFakeTimers();
		let report = null;
		window.weeBuilder = {
			fieldWidgets: {
				'test-widget': ( el, ctx ) => {
					el.innerHTML = '<span class="mine">widget</span>';
					report = ctx.onChange;
					return () => {};
				},
			},
		};
		expect( widgetFor( 'test-widget' ) ).toBeInstanceOf( Function );
		const api = fakeApi( { saveDocumentSettings: jest.fn( () => Promise.resolve( {} ) ) } );
		const r = setup( api );
		expect( r.container.querySelector( '.wee-widget .mine' ) ).not.toBeNull();
		act( () => report( [ { type: 'all' } ] ) );
		await act( async () => {
			jest.runAllTimers();
		} );
		expect( api.saveDocumentSettings.mock.calls[ 0 ][ 1 ].rules ).toEqual( [ { type: 'all' } ] );
		r.unmount();
		jest.useRealTimers();
	} );

	it( 'tells the user when a widget is missing', () => {
		const r = setup( fakeApi() );
		expect( r.container.textContent ).toContain( 'not available' );
		r.unmount();
	} );
} );

describe( 'SettingsPanel without a selection', () => {
	it( 'shows the document settings under the hint', () => {
		const config = normalizeConfig( { ...rawConfig(), documentSettings: RAW_SETTINGS } );
		const made = makeStore( { config } );
		const r = renderEditor( createElement( SettingsPanel ), { ...made, api: fakeApi() } );
		expect( r.container.textContent ).toContain( 'Select an element' );
		expect( r.container.querySelector( '.wee-doc-settings' ) ).not.toBeNull();
		r.unmount();
	} );
} );
