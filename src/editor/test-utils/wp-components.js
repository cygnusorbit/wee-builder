/**
 * Test stand-ins for @wordpress/components (which is not installed locally).
 *
 * Load with:
 *   jest.mock( '@wordpress/components', () => require( '<rel>/test-utils/wp-components' ), { virtual: true } );
 *
 * They render plain DOM with roles and aria-labels that the real components
 * also expose, so tests written against roles and labels keep working when
 * the real package replaces these.
 */
import { useState } from '@wordpress/element';

export function TabPanel( { tabs, children, initialTabName, className } ) {
	const [ active, setActive ] = useState(
		initialTabName || ( tabs[ 0 ] && tabs[ 0 ].name )
	);
	const current = tabs.find( ( tab ) => tab.name === active ) || tabs[ 0 ];
	return (
		<div className={ className }>
			<div role="tablist">
				{ tabs.map( ( tab ) => (
					<button
						key={ tab.name }
						type="button"
						role="tab"
						aria-selected={ tab.name === current.name }
						onClick={ () => setActive( tab.name ) }
					>
						{ tab.title }
					</button>
				) ) }
			</div>
			<div role="tabpanel">{ children( current ) }</div>
		</div>
	);
}

export function PanelBody( { title, children } ) {
	return (
		<section>
			<h2>{ title }</h2>
			<div>{ children }</div>
		</section>
	);
}

export function BaseControl( { label, children } ) {
	return (
		<div>
			{ label && <span>{ label }</span> }
			{ children }
		</div>
	);
}

BaseControl.VisualLabel = function VisualLabel( { children } ) {
	return <span>{ children }</span>;
};

export function Button( { children, onClick, disabled, 'aria-label': ariaLabel } ) {
	return (
		<button
			type="button"
			onClick={ onClick }
			disabled={ disabled }
			aria-label={ ariaLabel }
		>
			{ children }
		</button>
	);
}

export function ToggleControl( { label, checked, onChange } ) {
	return (
		<div>
			<button
				type="button"
				role="switch"
				aria-label={ label }
				aria-checked={ !! checked }
				onClick={ () => onChange( ! checked ) }
			/>
			<span>{ label }</span>
		</div>
	);
}

export function TextControl( {
	label,
	value,
	onChange,
	onBlur,
	placeholder,
	help,
} ) {
	return (
		<div>
			<input
				type="text"
				aria-label={ label }
				value={ value }
				placeholder={ placeholder }
				onChange={ ( event ) => onChange( event.target.value ) }
				onBlur={ onBlur }
			/>
			{ help && <small>{ help }</small> }
		</div>
	);
}

export function SelectControl( { label, value, options, onChange } ) {
	return (
		<select
			aria-label={ label }
			value={ value }
			onChange={ ( event ) => onChange( event.target.value ) }
		>
			{ options.map( ( option ) => (
				<option key={ option.value } value={ option.value }>
					{ option.label }
				</option>
			) ) }
		</select>
	);
}

export function ColorPalette( { colors, value, onChange, 'aria-label': ariaLabel } ) {
	return (
		<div
			role="group"
			aria-label={ ariaLabel ? ariaLabel + ' palette' : 'Color palette' }
			data-value={ value || '' }
		>
			{ colors.map( ( entry ) => (
				<button
					key={ entry.name + entry.color }
					type="button"
					aria-label={ entry.name }
					aria-pressed={ entry.color === value }
					onClick={ () => onChange( entry.color ) }
				/>
			) ) }
		</div>
	);
}
