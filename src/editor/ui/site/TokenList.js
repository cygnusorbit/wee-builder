/**
 * Editable list of global style tokens of one kind (colours, fonts or
 * sizes): each row has a name, the value control and a delete button;
 * "Add" appends a token with a fresh slug. Invalid values are marked
 * (aria-invalid + message) and block saving (see SitePanel).
 */
import { __, sprintf } from '@wordpress/i18n';
import { useId } from '@wordpress/element';
import { LISTS, cleanColor, cleanFontStack, cleanSize, freeSlug, slugify } from '../../globalStyles/model';
import { toSwatch } from '../fields/ColorField';
import { uiIcon } from '../../icons/ui-icons';

const VALIDATORS = { colors: cleanColor, fonts: cleanFontStack, sizes: cleanSize };

/**
 * Whether a token's value is valid for its kind.
 *
 * @param {string} kind Kind.
 * @param {Object} item Token.
 * @return {boolean} Valid.
 */
export function isValidToken( kind, item ) {
	return VALIDATORS[ kind ]( item[ LISTS[ kind ].field ] ) !== null;
}

const NEW_VALUE = { colors: '#3858e9', fonts: 'system-ui, sans-serif', sizes: '1rem' };

function ValueControl( { kind, item, label, invalid, onChange } ) {
	const field = LISTS[ kind ].field;
	const value = typeof item[ field ] === 'string' ? item[ field ] : '';
	const text = (
		<input
			className="wee-input"
			type="text"
			spellCheck="false"
			aria-label={ label }
			aria-invalid={ invalid ? 'true' : 'false' }
			value={ value }
			onChange={ ( e ) => onChange( e.target.value ) }
		/>
	);
	if ( kind !== 'colors' ) {
		return text;
	}
	return (
		<span className="wee-color">
			<input
				className="wee-color__swatch"
				type="color"
				aria-label={ label + ' ' + __( 'picker', 'wee-builder' ) }
				value={ toSwatch( value ) }
				onChange={ ( e ) => onChange( e.target.value ) }
			/>
			{ text }
		</span>
	);
}

function Row( { kind, item, onChange, onRemove } ) {
	const id = useId();
	const invalid = ! isValidToken( kind, item );
	const hints = {
		colors: __( 'Use #hex, rgb() or hsl().', 'wee-builder' ),
		fonts: __( 'Font names and generic families (serif, sans-serif, monospace, system-ui …), separated by commas.', 'wee-builder' ),
		sizes: __( 'A length such as 16px, 1.25rem or clamp(1rem, 2vw, 2rem).', 'wee-builder' ),
	};
	return (
		<li className={ 'wee-token' + ( invalid ? ' is-invalid' : '' ) } data-slug={ item.slug }>
			<div className="wee-token__head">
				<input
					id={ id }
					className="wee-input wee-token__name"
					type="text"
					aria-label={ __( 'Name', 'wee-builder' ) }
					value={ item.name }
					onChange={ ( e ) => onChange( { ...item, name: e.target.value } ) }
				/>
				<button
					type="button"
					className="wee-icon-button"
					aria-label={ sprintf( /* translators: %s: token name */ __( 'Delete %s', 'wee-builder' ), item.name || item.slug ) }
					title={ __( 'Delete', 'wee-builder' ) }
					onClick={ onRemove }
				>
					{ uiIcon( 'trash' ) }
				</button>
			</div>
			<ValueControl
				kind={ kind }
				item={ item }
				label={ sprintf( /* translators: %s: token name */ __( 'Value of %s', 'wee-builder' ), item.name || item.slug ) }
				invalid={ invalid }
				onChange={ ( v ) => onChange( { ...item, [ LISTS[ kind ].field ]: v } ) }
			/>
			<code className="wee-token__var">{ 'var(' + LISTS[ kind ].prefix + item.slug + ')' }</code>
			{ invalid ? <p className="wee-field__help wee-field__help--error">{ hints[ kind ] }</p> : null }
		</li>
	);
}

export function TokenList( { kind, items, onChange, addLabel } ) {
	const list = Array.isArray( items ) ? items : [];
	const add = () => {
		const base = { colors: 'color', fonts: 'font', sizes: 'size' }[ kind ];
		const slug = freeSlug( list, base );
		onChange( [ ...list, { slug, name: slug, [ LISTS[ kind ].field ]: NEW_VALUE[ kind ] } ] );
	};
	return (
		<div className="wee-token-list">
			<ul className="wee-token-list__items">
				{ list.map( ( item, i ) => (
					<Row
						key={ item.slug }
						kind={ kind }
						item={ item }
						onChange={ ( next ) => onChange( list.map( ( x, j ) => ( j === i ? next : x ) ) ) }
						onRemove={ () => onChange( list.filter( ( x, j ) => j !== i ) ) }
					/>
				) ) }
			</ul>
			<button type="button" className="wee-button" onClick={ add } disabled={ list.length >= 50 }>
				{ uiIcon( 'plus' ) }
				<span>{ addLabel }</span>
			</button>
		</div>
	);
}

// Exposed for tests and the panel (new tokens from a name).
export { slugify };

export default TokenList;
