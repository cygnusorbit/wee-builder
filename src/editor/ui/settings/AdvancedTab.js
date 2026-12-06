/**
 * Advanced tab (every element): hide per device (slide toggles), CSS id and
 * CSS classes, then any schema fields with tab "advanced".
 */
import { __ } from '@wordpress/i18n';
import { useDispatch } from '../../store/context';
import { updateAdvanced } from '../../store/actions';
import { SlideToggle } from '../SlideToggle';
import { TextField } from '../fields/TextField';
import { SchemaFields } from './ContentTab';
import { DEVICES } from '../../model/tree';

export function deviceLabel( device ) {
	return {
		desktop: __( 'Hide on desktop', 'wee-builder' ),
		tablet: __( 'Hide on tablet', 'wee-builder' ),
		mobile: __( 'Hide on mobile', 'wee-builder' ),
	}[ device ];
}

export function AdvancedTab( { node, element } ) {
	const dispatch = useDispatch();
	const adv = { hideOn: [], cssId: '', cssClass: '', ...node.advanced };
	const hideOn = Array.isArray( adv.hideOn ) ? adv.hideOn : [];
	const setHide = ( device, on ) =>
		dispatch(
			updateAdvanced( node.id, {
				hideOn: on ? [ ...hideOn, device ] : hideOn.filter( ( d ) => d !== device ),
			} )
		);
	return (
		<div className="wee-advanced-tab">
			<section className="wee-section">
				<h3 className="wee-section__title">{ __( 'Visibility', 'wee-builder' ) }</h3>
				{ DEVICES.map( ( d ) => (
					<SlideToggle key={ d } label={ deviceLabel( d ) } checked={ hideOn.includes( d ) } onChange={ ( on ) => setHide( d, on ) } />
				) ) }
			</section>
			<section className="wee-section">
				<h3 className="wee-section__title">{ __( 'Attributes', 'wee-builder' ) }</h3>
				<TextField
					field={ { key: 'cssId', label: __( 'CSS ID', 'wee-builder' ), help: __( 'Letters, digits, - and _ only.', 'wee-builder' ) } }
					value={ adv.cssId }
					onChange={ ( v ) => dispatch( updateAdvanced( node.id, { cssId: v } ) ) }
				/>
				<TextField
					field={ { key: 'cssClass', label: __( 'CSS classes', 'wee-builder' ), help: __( 'Separate classes with spaces.', 'wee-builder' ) } }
					value={ adv.cssClass }
					onChange={ ( v ) => dispatch( updateAdvanced( node.id, { cssClass: v } ) ) }
				/>
			</section>
			<SchemaFields node={ node } element={ element } tab="advanced" />
		</div>
	);
}

export default AdvancedTab;
