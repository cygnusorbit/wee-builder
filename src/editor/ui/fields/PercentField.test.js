import { createElement, useState } from '@wordpress/element';
import { Field } from './index';
import { toPercent, fromPercent } from './PercentField';
import { renderPlain, change } from '../../test-utils/editor-render';

describe( 'PercentField', () => {
	it( 'converts between CSS number and percent', () => {
		expect( toPercent( '0.5' ) ).toBe( 50 );
		expect( toPercent( '' ) ).toBe( '' );
		expect( toPercent( 'var(--x)' ) ).toBe( '' );
		expect( fromPercent( '30' ) ).toBe( '0.3' );
		expect( fromPercent( '150' ) ).toBe( '1' );
		expect( fromPercent( '-5' ) ).toBe( '0' );
		expect( fromPercent( '' ) ).toBe( '' );
	} );

	it( 'shows percent, stores a CSS number and shows the inherited value as placeholder', () => {
		const seen = [];
		function H() {
			const [ v, setV ] = useState( '0.25' );
			return createElement( Field, { field: { key: 'opacity', label: 'Opacity', type: 'percent' }, value: v, placeholder: '0.9', onChange: ( n ) => { seen.push( n ); setV( n ); } } );
		}
		const r = renderPlain( createElement( H ) );
		const input = r.container.querySelector( 'input' );
		expect( input.value ).toBe( '25' );
		change( input, '60' );
		expect( seen[ seen.length - 1 ] ).toBe( '0.6' );
		change( input, '' );
		expect( seen[ seen.length - 1 ] ).toBe( '' );
		expect( input.getAttribute( 'placeholder' ) ).toBe( '90' );
	} );
} );
