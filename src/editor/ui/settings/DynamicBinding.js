/**
 * "Dynamic" control under a content field: bind the field to a dynamic tag
 * (post title, featured image, custom field, ...) that an add-on registers
 * (config.dynamicTags). The binding lives in `node.advanced.dynamic[ key ]`
 * as `{ tag, args }`; the static value stays stored and returns when the
 * binding is removed. Nothing renders when no add-on offers tags.
 */
import { __ } from '@wordpress/i18n';
import { useId } from '@wordpress/element';
import { FieldWrap } from '../fields/FieldWrap';

const RETURNS_FOR_FIELD = {
	text: 'text',
	textarea: 'text',
	richtext: 'text',
	url: 'url',
	link: 'url',
	image: 'image',
};

/**
 * Tags that can feed a field type.
 *
 * @param {Array}  tags      config.dynamicTags.
 * @param {string} fieldType Schema field type.
 * @return {Array} Compatible tags (empty for types that cannot be bound).
 */
export function tagsForField( tags, fieldType ) {
	const returns = RETURNS_FOR_FIELD[ fieldType ];
	return returns ? ( tags || [] ).filter( ( t ) => t.returns === returns ) : [];
}

/**
 * The `dynamic` map after setting or removing one field's binding.
 *
 * @param {Object|undefined} current Current map.
 * @param {string}           key     Field key.
 * @param {Object|null}      binding `{ tag, args }` or null to remove.
 * @return {Object} New map.
 */
export function nextDynamic( current, key, binding ) {
	const next = { ...( current && typeof current === 'object' ? current : {} ) };
	if ( binding ) {
		next[ key ] = binding;
	} else {
		delete next[ key ];
	}
	return next;
}

export function DynamicBinding( { field, tags, binding, onChange } ) {
	const selectId = useId();
	const argsId = useId();
	const options = tagsForField( tags, field.type );
	if ( ! options.length ) {
		return null;
	}
	const current = binding && typeof binding.tag === 'string' ? binding.tag : '';
	const tag = options.find( ( t ) => t.slug === current ) || null;
	const groups = [];
	options.forEach( ( t ) => {
		const name = t.group || __( 'Other', 'wee-builder' );
		let group = groups.find( ( g ) => g.name === name );
		if ( ! group ) {
			group = { name, tags: [] };
			groups.push( group );
		}
		group.tags.push( t );
	} );
	const setTag = ( slug ) => onChange( slug ? { tag: slug, args: {} } : null );
	const setArg = ( key, value ) => onChange( { tag: current, args: { ...( binding.args || {} ), [ key ]: value } } );
	return (
		<div className="wee-dynamic">
			<FieldWrap id={ selectId } label={ __( 'Dynamic', 'wee-builder' ) }>
				<select id={ selectId } className="wee-select" value={ current } onChange={ ( e ) => setTag( e.target.value ) }>
					<option value="">{ __( 'Static value', 'wee-builder' ) }</option>
					{ current && ! tag ? <option value={ current }>{ current }</option> : null }
					{ groups.map( ( g ) => (
						<optgroup key={ g.name } label={ g.name }>
							{ g.tags.map( ( t ) => (
								<option key={ t.slug } value={ t.slug }>
									{ t.label }
								</option>
							) ) }
						</optgroup>
					) ) }
				</select>
			</FieldWrap>
			{ tag
				? tag.args.map( ( a, i ) => (
						<FieldWrap key={ a.key } id={ argsId + i } label={ a.label }>
							<input
								id={ argsId + i }
								className="wee-input"
								type="text"
								value={ ( binding.args && binding.args[ a.key ] ) || '' }
								placeholder={ a.placeholder }
								onChange={ ( e ) => setArg( a.key, e.target.value ) }
							/>
						</FieldWrap>
				  ) )
				: null }
		</div>
	);
}

export default DynamicBinding;
