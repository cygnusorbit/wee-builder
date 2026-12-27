/**
 * Font family for the Style tab (typography group), laid out like Avada's
 * font picker: a search box on top, then "Typography Sets" (the global fonts,
 * `var(--wee-font-<slug>)`, and the theme's `var(--wp--preset--font-family--<slug>)`)
 * and "Standard Fonts" (Avada's web-safe stacks). Stored as the token, or as
 * the stack with the quotes removed (the compiler drops quoted names);
 * "Default" removes it. Any other stored value is kept and shown as "Custom".
 */
import { __, sprintf } from '@wordpress/i18n';
import { useId } from '@wordpress/element';
import { FieldWrap } from './FieldWrap';
import { Dropdown } from './Dropdown';
import { useGlobalStyles } from '../../globalStyles/context';
import { tokenValue } from '../../globalStyles/model';
import { googleOptions } from './googleFonts';
import standardFonts from '../../../../assets/standard-fonts.json';

/** Avada "Standard Fonts" (same order and text as its font picker); the list is assets/standard-fonts.json, also read by PHP and by Options. */
export const STANDARD_FONTS = standardFonts;

/** Stored value of a stack: quotes removed (see Compiler rule 10). */
export const stackValue = ( stack ) => stack.replace( /['"]/g, '' );

/** Typography-set field -> element style key -> CSS variable suffix (see GlobalStyles::css). */
const SET_PROPS = [
	[ 'variant', 'fontWeight', 'weight' ],
	[ 'size', 'fontSize', 'size' ],
	[ 'lineHeight', 'lineHeight', 'lh' ],
	[ 'letterSpacing', 'letterSpacing', 'ls' ],
	[ 'transform', 'textTransform', 'tt' ],
];

const SET_REF = 'var(--wee-fontset-';

/**
 * The style values a chosen font applies besides font-family: when it is a
 * typography set, each field the set defines becomes a reference to the set's
 * variable (the element can still override it afterwards); references left
 * from a previous set are cleared. Returns [ [ styleKey, value|'' ] ].
 *
 * @param {Object|null} gs    useGlobalStyles() result.
 * @param {string}      value Chosen font-family value.
 * @param {Object}      own   The element's own style (this device).
 * @return {Array[]} Patches.
 */
export function setPatches( gs, value, own ) {
	const m = /^var\(--wee-font-([a-z0-9-]+)\)$/.exec( value || '' );
	const set = m && gs ? gs.state.data.fonts.find( ( f ) => f.slug === m[ 1 ] ) : null;
	const out = [];
	for ( const [ key, prop, suffix ] of SET_PROPS ) {
		if ( set && set[ key ] !== undefined ) {
			out.push( [ prop, SET_REF + set.slug + '-' + suffix + ')' ] );
		} else if ( own && typeof own[ prop ] === 'string' && own[ prop ].startsWith( SET_REF ) ) {
			out.push( [ prop, '' ] );
		}
	}
	return out;
}

/**
 * Picker options for the uploaded custom fonts (one per family name).
 *
 * @param {Object|null} gs useGlobalStyles() result.
 * @return {Object[]} Options { value, label, group }.
 */
export function customFontOptions( gs ) {
	const names = ( ( gs && gs.state.data.customFonts ) || [] ).map( ( f ) => f.name ).filter( ( n ) => typeof n === 'string' && n !== '' );
	return [ ...new Set( names ) ].map( ( n ) => ( { value: n, label: n, group: __( 'Custom Fonts', 'wee-builder' ) } ) );
}

/**
 * Options { value, label } for the font select (global + theme fonts).
 *
 * @param {Object|null} gs useGlobalStyles() result.
 * @return {Object[]} Options (without the empty "Default").
 */
export function fontOptions( gs ) {
	if ( ! gs ) {
		return [];
	}
	return gs.state.data.fonts
		.map( ( f ) => ( { value: tokenValue( 'fonts', f.slug ), label: f.name } ) )
		.concat(
			gs.theme.fonts.map( ( f ) => ( {
				value: f.value,
				label: sprintf( /* translators: %s: font name */ __( '%s (Theme)', 'wee-builder' ), f.name ),
			} ) )
		);
}

/**
 * The families of the canvas text toolbar (wee-patch-1311), same groups as the
 * Style tab picker.
 *
 * @param {Object|null} gs useGlobalStyles() result.
 * @return {Object[]} { value, label, group, google }.
 */
export function canvasFonts( gs ) {
	const group = __( 'Typography Sets', 'wee-builder' );
	const standard = __( 'Standard Fonts', 'wee-builder' );
	return [
		...fontOptions( gs ).map( ( o ) => ( { value: o.value, label: o.label, group } ) ),
		...customFontOptions( gs ),
		...STANDARD_FONTS.map( ( s ) => ( { value: stackValue( s ), label: s, group: standard } ) ),
		...googleOptions().map( ( o ) => ( { ...o, google: true } ) ),
	].filter( ( o ) => /^(?:var\(--wee-font-[a-z0-9-]+\)|[a-z0-9 ,_-]+)$/i.test( o.value ) );
}

export function FontField( { field, value, onChange, onPatch, own, placeholder, indicator } ) {
	const id = useId();
	const gs = useGlobalStyles();
	const options = fontOptions( gs );
	const standard = STANDARD_FONTS.map( ( s ) => ( { value: stackValue( s ), label: s, group: __( 'Standard Fonts', 'wee-builder' ) } ) );
	const google = googleOptions();
	const custom = customFontOptions( gs );
	const raw = typeof value === 'string' && value !== 'inherit' ? value : ''; // wee-patch-1461: old Accordion value
	const legacy = /^[a-z]+$/.test( raw ) ? 'var(--wee-font-' + raw + ')' : ''; // wee-patch-1442
	const current = legacy && options.some( ( o ) => o.value === legacy ) ? legacy : raw;
	const known = current === '' || options.some( ( o ) => o.value === current ) || standard.some( ( o ) => o.value === current ) || google.some( ( o ) => o.value === current ) || custom.some( ( o ) => o.value === current );
	const inherited = options.find( ( o ) => o.value === placeholder );
	const sets = __( 'Typography Sets', 'wee-builder' );
	return (
		<FieldWrap className="wee-field--row" id={ id } label={ field.label } help={ field.help } indicator={ indicator }>
			<Dropdown
				id={ id }
				value={ current }
				onChange={ ( v ) => {
					onChange( v );
					if ( onPatch ) {
						setPatches( gs, v, own ).forEach( ( [ k, val ] ) => onPatch( k, val ) );
					}
				} }
				searchable
				searchPlaceholder={ __( 'Search Font Families', 'wee-builder' ) }
				menuClass="wee-dd__menu--font"
				options={ [
					{ value: '', label: field.blank ? '' : inherited ? sprintf( /* translators: %s: inherited font */ __( 'Default (%s)', 'wee-builder' ), inherited.label ) : __( 'Default', 'wee-builder' ) },
					...options.map( ( o ) => ( { value: o.value, label: o.label, group: sets } ) ),
					...custom,
					...standard,
					...google,
					...( known ? [] : [ { value: current, label: __( 'Custom', 'wee-builder' ) } ] ),
				] }
			/>
		</FieldWrap>
	);
}

export default FontField;
