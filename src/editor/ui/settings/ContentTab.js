/**
 * Content tab: the element's schema fields (tab "content").
 */
import { __ } from '@wordpress/i18n';
import { useDispatch, useConfig } from '../../store/context';
import { updateContent, updateAdvanced } from '../../store/actions';
import { Field } from '../fields';
import { DynamicBinding, tagsForField, nextDynamic } from './DynamicBinding';

export function fieldsForTab( element, tab ) {
	return ( element.schema || [] ).filter( ( f ) => ( f.tab || 'content' ) === tab );
}

export function SchemaFields( { node, element, tab } ) {
	const dispatch = useDispatch();
	const { dynamicTags } = useConfig();
	const dynamic = ( node.advanced && node.advanced.dynamic ) || {};
	return fieldsForTab( element, tab ).map( ( field ) => {
		const has = Object.prototype.hasOwnProperty.call( node.content, field.key );
		const value = has ? node.content[ field.key ] : element.defaults[ field.key ];
		const bindable = tagsForField( dynamicTags, field.type ).length > 0;
		const binding = bindable && dynamic[ field.key ] ? dynamic[ field.key ] : null;
		const bind = ( next ) => dispatch( updateAdvanced( node.id, { dynamic: nextDynamic( dynamic, field.key, next ) } ) );
		return (
			<div key={ field.key } className={ binding ? 'wee-field-bound' : undefined }>
				{ binding ? (
					<p className="wee-field-bound__label">{ field.label }</p>
				) : (
					<Field
						field={ field }
						value={ value }
						onChange={ ( v ) => dispatch( updateContent( node.id, { [ field.key ]: v } ) ) }
					/>
				) }
				{ bindable ? <DynamicBinding field={ field } tags={ dynamicTags } binding={ binding } onChange={ bind } /> : null }
			</div>
		);
	} );
}

export function ContentTab( { node, element } ) {
	const fields = fieldsForTab( element, 'content' );
	if ( ! fields.length ) {
		return <p className="wee-panel__empty">{ __( 'This element has no content settings.', 'wee-builder' ) }</p>;
	}
	return <SchemaFields node={ node } element={ element } tab="content" />;
}

export default ContentTab;
