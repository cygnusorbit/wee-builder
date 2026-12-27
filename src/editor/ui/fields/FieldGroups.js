/**
 * wee-patch-1434/1435: fields that share a `group` become one collapsible section (where the first of
 * them was); fields with `cols` 2 or 3 share a row on a six-track grid.
 */
import { AccordionSection } from '../AccordionSection';

export function groupFields( fields ) {
	const out = [];
	const groups = new Map();
	fields.forEach( ( field ) => {
		if ( ! field.group ) {
			out.push( field );
			return;
		}
		let entry = groups.get( field.group );
		if ( ! entry ) {
			entry = { group: field.group, fields: [] };
			groups.set( field.group, entry );
			out.push( entry );
		}
		entry.fields.push( field );
	} );
	return out;
}

const spanClass = ( field ) => ( field.cols === 2 || field.cols === 3 ? 'wee-span-' + 6 / field.cols : undefined );

/** A run of fields; wrapped in the grid only when one of them shares a row. */
function row( fields, render, key ) {
	if ( ! fields.some( spanClass ) ) {
		return fields.map( render );
	}
	return (
		<div className="wee-grid" key={ key }>
			{ fields.map( ( field ) => <div key={ field.key } className={ spanClass( field ) }>{ render( field ) }</div> ) }
		</div>
	);
}

export function FieldGroups( { fields, render, modified } ) {
	const out = [];
	let run = [];
	const flush = () => {
		if ( run.length ) {
			out.push( row( run, render, 'run:' + run[ 0 ].key ) );
			run = [];
		}
	};
	groupFields( fields ).forEach( ( entry ) => {
		if ( ! entry.fields ) {
			run.push( entry );
			return;
		}
		flush();
		out.push(
			<AccordionSection key={ 'group:' + entry.group } title={ entry.group } className="wee-section--group" modified={ entry.fields.some( modified ) }>
				{ row( entry.fields, render, entry.group ) }
			</AccordionSection>
		);
	} );
	flush();
	return out.flat();
}

export default FieldGroups;
