/**
 * Swatches of the global colours (Site tab) and, when "Show theme colours"
 * is on, of the theme.json palette. A click applies the token
 * (`var(--wee-color-<slug>)` or `var(--wp--preset--color--<slug>)`).
 * Renders nothing outside a GlobalStylesProvider or without colours.
 */
import { __, sprintf } from '@wordpress/i18n';
import { useGlobalStyles } from '../../globalStyles/context';
import { tokenValue } from '../../globalStyles/model';

/**
 * Swatch entries { key, value, name, color, theme } for the current tokens.
 *
 * @param {Object|null} gs useGlobalStyles() result.
 * @return {Object[]} Swatches.
 */
export function colorSwatches( gs ) {
	if ( ! gs ) {
		return [];
	}
	const managed = gs.managed || {};
	const labels = gs.managedLabels || {};
	const own = gs.state.data.colors.map( ( c ) => ( {
		key: 'wee-' + c.slug,
		value: tokenValue( 'colors', c.slug ),
		name: labels[ c.slug ] || c.name,
		color: managed[ c.slug ] || c.value,
		theme: false,
	} ) );
	// Colours that only the Options page defines (e.g. link, heading) are offered too.
	Object.keys( managed ).forEach( ( slug ) => {
		const name = labels[ slug ] || slug;
		if ( ! gs.state.data.colors.some( ( c ) => c.slug === slug ) && ! own.some( ( o ) => o.name === name ) ) {
			own.push( { key: 'wee-' + slug, value: tokenValue( 'colors', slug ), name, color: managed[ slug ], theme: false } );
		}
	} );
	const theme = gs.state.data.showThemeColors
		? gs.theme.colors.map( ( c ) => ( { key: 'wp-' + c.slug, value: c.value, name: c.name, color: c.color || c.value, theme: true } ) )
		: [];
	return own.concat( theme );
}

/**
 * The colour a value shows: a token's own colour, else the value.
 *
 * @param {Object[]} swatches Swatches.
 * @param {string}   value    Field value.
 * @return {string} Colour.
 */
export function resolveColor( swatches, value ) {
	const hit = swatches.find( ( s ) => s.value === value );
	return hit ? hit.color : value;
}

export function GlobalSwatches( { value, onChange, swatches } ) {
	if ( ! swatches.length ) {
		return null;
	}
	return (
		<div className="wee-swatches" role="group" aria-label={ __( 'Global colours', 'wee-builder' ) }>
			{ swatches.map( ( s ) => {
				const label = s.theme
					? sprintf( /* translators: %s: colour name */ __( '%s (Theme)', 'wee-builder' ), s.name )
					: s.name;
				return (
					<button
						key={ s.key }
						type="button"
						className={ 'wee-swatch-button' + ( value === s.value ? ' is-selected' : '' ) + ( s.theme ? ' is-theme' : '' ) }
						aria-label={ label }
						aria-pressed={ value === s.value ? 'true' : 'false' }
						title={ label + ' \u00b7 ' + s.color }
						onClick={ () => onChange( s.value ) }
					>
						<span className="wee-swatch" style={ { background: s.color } } aria-hidden="true" />
					</button>
				);
			} ) }
		</div>
	);
}

export default GlobalSwatches;
