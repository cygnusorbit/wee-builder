/**
 * Interactions tab (every element): motion and the other node features, then
 * any schema fields with tab "advanced". ID, Attributes and Display Conditions
 * live in the General tab, like Elementor.
 */
import { __ } from '@wordpress/i18n';
import { createElement } from '@wordpress/element';
import { useDispatch, useConfig } from '../../store/context';
import { updateAdvanced } from '../../store/actions';
import { Field } from '../fields';
import { AccordionSection } from '../AccordionSection';
import { InteractionsEditor } from './InteractionsEditor';
import { defaultInteraction } from '../../model/interactions';
import { SchemaFields } from './ContentTab';
import { fxChanged } from '../../model/defaults';
export { deviceLabel } from './GeneralExtras';

const interactionsIcon = createElement(
	'svg',
	{ xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 24 24', width: 32, height: 32, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false' },
	createElement( 'rect', { x: 8, y: 3, width: 12, height: 12, rx: 3 } ),
	createElement( 'path', { d: 'M16 15v2a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3h1' } )
);

function InteractionsHero( { onCreate } ) {
	return (
		<div className="wee-interactions-hero">
			<span className="wee-interactions-hero__icon">{ interactionsIcon }</span>
			<h3 className="wee-interactions-hero__title">{ __( 'Animate elements with Interactions', 'wee-builder' ) }</h3>
			<p className="wee-interactions-hero__text">
				{ __( 'Add entrance animations and effects triggered by user interactions such as page load or scroll.', 'wee-builder' ) }
			</p>
			<button type="button" className="wee-interactions-hero__button" onClick={ onCreate }>
				{ __( 'Create an interaction', 'wee-builder' ) }
			</button>
		</div>
	);
}

export function AdvancedTab( { node, element } ) {
	const dispatch = useDispatch();
	const { nodeFeatures } = useConfig();
	const adv = { ...node.advanced };
	const fx = adv.fx && typeof adv.fx === 'object' ? adv.fx : {};
	const isMotion = ( section ) => /motion|animation/i.test( section.key + ' ' + section.label );
	const hasValue = ( v ) => v !== '' && v !== false && v !== null && v !== undefined && v !== 'none';
	const features = nodeFeatures || [];
	const motion = features.filter( isMotion );
	const others = features.filter( ( s ) => ! isMotion( s ) );
	const hasMotion = motion.some( ( s ) => s.fields.some( ( f ) => hasValue( fx[ f.key ] ) ) );
	const list = Array.isArray( adv.interactions ) ? adv.interactions : [];
	const showHero = ! list.length && ! hasMotion;

	const renderFeature = ( section, open ) => (
		<AccordionSection key={ section.key } title={ section.label } defaultOpen={ open } modified={ fxChanged( node, element, section.fields.map( ( f ) => f.key ) ) }>
			{ section.fields.map( ( field ) => (
				<Field
					key={ field.key }
					field={ field }
					value={ fx[ field.key ] }
					onChange={ ( v ) => dispatch( updateAdvanced( node.id, { fx: { [ field.key ]: v } } ) ) }
				/>
			) ) }
		</AccordionSection>
	);
	return (
		<div className="wee-advanced-tab">
			{ showHero ? <InteractionsHero onCreate={ () => dispatch( updateAdvanced( node.id, { interactions: [ defaultInteraction() ] } ) ) } /> : <InteractionsEditor key={ node.id } node={ node } /> }
			{ hasMotion ? motion.map( ( section ) => renderFeature( section, true ) ) : null }
			{ others.map( ( section ) => renderFeature( section, false ) ) }
			<SchemaFields node={ node } element={ element } tab="advanced" />
		</div>
	);
}

export default AdvancedTab;
