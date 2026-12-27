/**
 * wee-patch-1379: a section's General tab lists the elements placed in it, each
 * with that element's own General settings. Nothing is listed by name: add,
 * move or remove an element in the builder and this list follows.
 */
import { __, sprintf } from '@wordpress/i18n';
import { useConfig, useDispatch, useSelect } from '../../store/context';
import { updateAdvanced } from '../../store/actions';
import { DEVICES } from '../../model/tree';
import { AccordionSection } from '../AccordionSection';
import { SlideToggle } from '../SlideToggle';
import { ElementFields, fieldsForTab } from './ContentTab';

const flatten = ( n ) => ( n.children || [] ).flatMap( ( c ) => [ c, ...flatten( c ) ] );

export function sectionParts( tree, node, elementMap ) {
	if ( ! tree.root.some( ( n ) => n.id === node.id ) ) {
		return [];
	}
	const found = flatten( node ).filter( ( child ) => {
		const element = elementMap[ child.type ];
		return !! element && element.category !== 'layout' && fieldsForTab( element, 'content' ).length > 0;
	} );
	const seen = {};
	return found.map( ( child ) => {
		const element = elementMap[ child.type ];
		seen[ child.type ] = ( seen[ child.type ] || 0 ) + 1;
		const many = found.filter( ( n ) => n.type === child.type ).length > 1;
		return {
			child,
			element,
			title: many ? sprintf( /* translators: 1: element name, 2: number */ __( '%1$s %2$d', 'wee-builder' ), element.label, seen[ child.type ] ) : element.label,
		};
	} );
}

function Part( { child, element, title } ) {
	const dispatch = useDispatch();
	const hideOn = Array.isArray( child.advanced?.hideOn ) ? child.advanced.hideOn : [];
	const shown = ! DEVICES.every( ( d ) => hideOn.includes( d ) );
	return (
		<AccordionSection title={ title } className="wee-section--part">
			<SlideToggle label={ __( 'Show', 'wee-builder' ) } checked={ shown } onChange={ ( on ) => dispatch( updateAdvanced( child.id, { hideOn: on ? [] : [ ...DEVICES ] } ) ) } />
			<ElementFields node={ child } element={ element } />
		</AccordionSection>
	);
}

export function SectionParts( { node } ) {
	const config = useConfig();
	const tree = useSelect( ( s ) => s.tree );
	return sectionParts( tree, node, config.elementMap ).map( ( part ) => <Part key={ part.child.id } { ...part } /> );
}
