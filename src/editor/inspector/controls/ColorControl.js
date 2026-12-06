/**
 * Colour control: the theme palette (Global Styles) plus a free text field.
 * Palette colours are stored as var(--wp--preset--color--SLUG) so they follow
 * the theme; custom values are stored as typed.
 */
import { __, sprintf } from '@wordpress/i18n';
import { useSettings } from '@wordpress/block-editor';
import { BaseControl, ColorPalette, TextControl } from '@wordpress/components';
import { ResetButton, asText } from './fields';
import { stripUnsafeChars } from './units';

const SLUG = /^[A-Za-z0-9_-]+$/;
const PRESET = /^var\(--wp--preset--color--([A-Za-z0-9_-]+)\)$/;

/**
 * Normalise whatever useSettings( 'color.palette' ) returns (a flat list, a
 * list of origin groups, or an object keyed by origin) into a flat, de-duplicated
 * list of { name, slug, color } with safe slugs.
 *
 * @param {*} settings Raw palette setting.
 * @return {Array} Palette entries.
 */
export function flattenPalette( settings ) {
	let list = [];
	if ( Array.isArray( settings ) ) {
		list = settings.flatMap( ( item ) =>
			item && Array.isArray( item.colors ) ? item.colors : [ item ]
		);
	} else if ( settings && typeof settings === 'object' ) {
		list = [ settings.theme, settings.custom, settings.default ].flatMap(
			( group ) => ( Array.isArray( group ) ? group : [] )
		);
	}

	const seen = new Set();
	const out = [];
	for ( const entry of list ) {
		if (
			! entry ||
			typeof entry.slug !== 'string' ||
			typeof entry.color !== 'string' ||
			! SLUG.test( entry.slug ) ||
			seen.has( entry.slug )
		) {
			continue;
		}
		seen.add( entry.slug );
		out.push( {
			name: typeof entry.name === 'string' ? entry.name : entry.slug,
			slug: entry.slug,
			color: entry.color,
		} );
	}
	return out;
}

export function presetValue( slug ) {
	return 'var(--wp--preset--color--' + slug + ')';
}

export default function ColorControl( { style, prop, label } ) {
	const [ rawPalette ] = useSettings( 'color.palette' );
	const palette = flattenPalette( rawPalette );
	const own = asText( style.get( prop ) );
	const inherited = asText( style.inherited( prop ) );

	const match = PRESET.exec( own );
	const selected = match
		? palette.find( ( entry ) => entry.slug === match[ 1 ] )
		: undefined;
	const paletteValueShown = selected ? selected.color : own || undefined;

	const onPalette = ( color ) => {
		if ( ! color ) {
			style.clear( prop );
			return;
		}
		const entry = palette.find(
			( item ) => item.color.toLowerCase() === String( color ).toLowerCase()
		);
		style.set( prop, entry ? presetValue( entry.slug ) : color );
	};

	return (
		<BaseControl __nextHasNoMarginBottom className="wee-color-control">
			<div role="group" aria-label={ label }>
				<BaseControl.VisualLabel>{ label }</BaseControl.VisualLabel>
				<ColorPalette
					aria-label={ label }
					colors={ palette.map( ( { name, color } ) => ( { name, color } ) ) }
					value={ paletteValueShown }
					onChange={ onPalette }
					disableCustomColors
					clearable={ false }
				/>
				<TextControl
					__nextHasNoMarginBottom
					__next40pxDefaultSize
					label={ sprintf(
						/* translators: %s: colour setting name, e.g. Text color. */
						__( '%s custom value', 'wee-builder' ),
						label
					) }
					value={ own }
					placeholder={ own === '' ? inherited : '' }
					onChange={ ( next ) => style.set( prop, stripUnsafeChars( next ) ) }
				/>
				<ResetButton style={ style } prop={ prop } label={ label } />
			</div>
		</BaseControl>
	);
}
