/**
 * Style tab: one section per style group of the element, values for the
 * current device. A device icon next to each label shows which device is
 * being edited; it is highlighted when this device has its own value. Empty
 * fields show the inherited value as placeholder.
 */
import { __, sprintf } from '@wordpress/i18n';
import { useSelect, useDispatch } from '../../store/context';
import { updateStyle } from '../../store/actions';
import { Field } from '../fields';
import { styleGroups, inheritedValue } from '../../style/styleGroups';
import { uiIcon } from '../../icons/ui-icons';
import { SchemaFields, fieldsForTab } from './ContentTab';

export function DeviceIndicator( { device, active } ) {
	return (
		<span
			className={ 'wee-device-indicator' + ( active ? ' is-set' : '' ) }
			title={ sprintf( /* translators: %s: device name */ __( 'Value for %s', 'wee-builder' ), device ) }
		>
			{ uiIcon( device ) }
			<span className="wee-sr-only">{ device }</span>
		</span>
	);
}

export function StyleTab( { node, element } ) {
	const device = useSelect( ( s ) => s.device );
	const dispatch = useDispatch();
	const groups = styleGroups();
	const own = ( node.style && node.style[ device ] ) || {};
	const keys = element.styleGroups.filter( ( g ) => Object.prototype.hasOwnProperty.call( groups, g ) );

	return (
		<div className="wee-style-tab">
			{ keys.map( ( key ) => (
				<details key={ key } className="wee-section" open>
					<summary className="wee-section__title">{ groups[ key ].label }</summary>
					{ groups[ key ].fields.map( ( field ) => {
						const has = Object.prototype.hasOwnProperty.call( own, field.key );
						return (
							<Field
								key={ field.key }
								field={ field }
								value={ has ? own[ field.key ] : undefined }
								placeholder={ inheritedValue( node.style, device, field.key ) }
								indicator={ <DeviceIndicator device={ device } active={ has } /> }
								onChange={ ( v ) =>
									dispatch( updateStyle( node.id, device, { [ field.key ]: v === '' ? null : v } ) )
								}
							/>
						);
					} ) }
				</details>
			) ) }
			{ fieldsForTab( element, 'style' ).length ? <SchemaFields node={ node } element={ element } tab="style" /> : null }
			{ ! keys.length ? <p className="wee-panel__empty">{ __( 'This element has no style settings.', 'wee-builder' ) }</p> : null }
		</div>
	);
}

export default StyleTab;
