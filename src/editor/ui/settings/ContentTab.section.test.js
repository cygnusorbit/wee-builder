/**
 * Content vs Settings split for Wee-only widgets (Elementor's rule).
 */
import { sectionOf, CONTENT_FIELDS } from './ContentTab';

describe( 'sectionOf', () => {
	it( 'shown numbers are Content, behaviour is Settings', () => {
		expect( sectionOf( { key: 'start', type: 'number' }, 'counter' ) ).toBe( 'content' );
		expect( sectionOf( { key: 'value', type: 'number' }, 'progress-bar' ) ).toBe( 'content' );
		expect( sectionOf( { key: 'rating', type: 'number' }, 'testimonial' ) ).toBe( 'content' );
		expect( sectionOf( { key: 'count', type: 'number' }, 'posts-grid' ) ).toBe( 'settings' );
		expect( sectionOf( { key: 'start', type: 'number' } ) ).toBe( 'settings' );
		expect( sectionOf( { key: 'label', type: 'text' }, 'counter' ) ).toBe( 'content' );
		expect( sectionOf( { key: 'x', type: 'toggle' }, 'counter' ) ).toBe( 'settings' );
		expect( sectionOf( { key: 'x', type: 'number', section: 'settings' }, 'counter' ) ).toBe( 'settings' );
		expect( Object.keys( CONTENT_FIELDS ) ).toEqual( [ 'counter', 'progress-bar', 'testimonial' ] );
	} );
} );
