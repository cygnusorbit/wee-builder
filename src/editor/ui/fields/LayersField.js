/**
 * Layers field: Elementor-style repeater ("Box shadow +", "Transform +",
 * "Transitions +", "Filter +") over a CSS string value. Each layer is a row
 * (summary, remove) that opens to its own controls. The stored value stays a
 * CSS string; see style/layers.js for the round trip.
 */
import { __, sprintf } from '@wordpress/i18n';
import { useState, useId } from '@wordpress/element';
import { FieldWrap } from './FieldWrap';
import { Dropdown } from './Dropdown';
import { uiIcon } from '../../icons/ui-icons';
import { chooseIcon } from '../../icons/choose-icons';
import { TransformSettings } from './TransformSettings';
import { TransformItems } from './TransformItems';
import { ShadowItems } from './ShadowItems';
import { TransitionItems } from './TransitionItems';
import { FilterItems } from './FilterItems';
import { ColorField } from './ColorField';
import {
	LAYER_KINDS,
	FILTER_FNS,
	TRANSFORM_FNS,
	EASINGS,
	TRANSITION_PROPS,
	parseLayers,
	mergeLayers,
	splitLayers,
} from '../../style/layers';

const opts = ( list ) => list.map( ( v ) => ( { value: v, label: v } ) );

/** Controls shown for one layer. */
export function layerControls( kind, layer ) {
	if ( layer.raw !== undefined ) {
		return [ { key: 'raw', label: __( 'CSS', 'wee-builder' ), type: 'text' } ];
	}
	switch ( kind ) {
		case 'boxShadow':
			return [
				{ key: 'inset', label: __( 'Position', 'wee-builder' ), type: 'seg', options: [ { value: false, label: __( 'Outline', 'wee-builder' ) }, { value: true, label: __( 'Inset', 'wee-builder' ) } ] },
				{ key: 'x', label: __( 'Horizontal', 'wee-builder' ), type: 'num', unit: 'px' },
				{ key: 'y', label: __( 'Vertical', 'wee-builder' ), type: 'num', unit: 'px' },
				{ key: 'blur', label: __( 'Blur', 'wee-builder' ), type: 'num', unit: 'px', min: 0 },
				{ key: 'spread', label: __( 'Spread', 'wee-builder' ), type: 'num', unit: 'px' },
				{ key: 'color', label: __( 'Color', 'wee-builder' ), type: 'color' },
			];
		case 'textShadow':
			return [
				{ key: 'x', label: __( 'Horizontal', 'wee-builder' ), type: 'num', unit: 'px' },
				{ key: 'y', label: __( 'Vertical', 'wee-builder' ), type: 'num', unit: 'px' },
				{ key: 'blur', label: __( 'Blur', 'wee-builder' ), type: 'num', unit: 'px', min: 0 },
				{ key: 'color', label: __( 'Color', 'wee-builder' ), type: 'color' },
			];
		case 'filter': {
			const d = FILTER_FNS.find( ( f ) => f.fn === layer.fn ) || FILTER_FNS[ 0 ];
			return [
				{ key: 'fn', label: __( 'Filter', 'wee-builder' ), type: 'select', options: FILTER_FNS.map( ( f ) => ( { value: f.fn, label: f.label } ) ) },
				{ key: 'value', label: __( 'Value', 'wee-builder' ), type: 'num', unit: d.unit, min: d.min, max: d.max },
			];
		}
		case 'transform': {
			const d = TRANSFORM_FNS.find( ( f ) => f.fn === layer.fn ) || TRANSFORM_FNS[ 0 ];
			return [
				{ key: 'fn', label: __( 'Type', 'wee-builder' ), type: 'select', options: TRANSFORM_FNS.map( ( f ) => ( { value: f.fn, label: f.label } ) ) },
				...d.keys.map( ( [ key, label, unit ] ) => ( { key, label, type: 'num', unit, step: d.fn === 'scale' ? 0.1 : 1 } ) ),
			];
		}
		default:
			return [
				{ key: 'property', label: __( 'Type', 'wee-builder' ), type: 'select', options: TRANSITION_PROPS.map( ( v ) => ( { value: v, label: v === 'all' ? __( 'All properties', 'wee-builder' ) : v } ) ) },
				{ key: 'duration', label: __( 'Duration', 'wee-builder' ), type: 'num', unit: 'ms', min: 0 },
				{ key: 'easing', label: __( 'Easing', 'wee-builder' ), type: 'select', options: opts( EASINGS ) },
				{ key: 'delay', label: __( 'Delay', 'wee-builder' ), type: 'num', unit: 'ms', min: 0 },
			];
	}
}

function Control( { control, layer, onSet } ) {
	const id = useId();
	const value = layer[ control.key ];
	let input;
	if ( control.type === 'select' ) {
		input = (
			<Dropdown id={ id } value={ value } onChange={ ( v ) => onSet( control.key, v ) } options={ control.options } />
		);
	} else if ( control.type === 'seg' ) {
		input = (
			<span className="wee-choose" role="group" aria-label={ control.label }>
				{ control.options.map( ( o ) => (
					<button key={ String( o.value ) } type="button" className={ 'wee-choose__btn' + ( !! value === o.value ? ' is-active' : '' ) } aria-pressed={ !! value === o.value } onClick={ () => onSet( control.key, o.value ) }>
						{ o.label }
					</button>
				) ) }
			</span>
		);
	} else if ( control.type === 'color' ) {
		return <ColorField field={ { key: control.key, label: control.label } } value={ value || '' } onChange={ ( v ) => onSet( control.key, v ) } />;
	} else if ( control.type === 'num' ) {
		input = (
			<span className="wee-number">
				<input id={ id } className="wee-input" type="number" step={ control.step || 'any' } min={ control.min } max={ control.max } value={ value === undefined ? '' : value } onChange={ ( e ) => onSet( control.key, e.target.value === '' ? 0 : parseFloat( e.target.value ) ) } />
				{ control.unit ? <span className="wee-number__unit">{ control.unit }</span> : null }
			</span>
		);
	} else {
		input = <input id={ id } className="wee-input" type="text" spellCheck="false" value={ value || '' } onChange={ ( e ) => onSet( control.key, e.target.value ) } />;
	}
	return (
		<FieldWrap className="wee-field--row" id={ id } label={ control.label }>
			{ input }
		</FieldWrap>
	);
}

// wee-patch-155: per-layer eye toggle (hidden layers live in advanced.layersOff).
export function LayersField( { field, value, onChange, indicator, hidden, own, onPatch } ) {
	const kind = LAYER_KINDS[ field.kind ] ? field.kind : 'boxShadow';
	const def = LAYER_KINDS[ kind ];
	const items = mergeLayers( kind, parseLayers( kind, value ), hidden );
	const [ open, setOpen ] = useState( -1 );
	const commit = ( next ) => {
		const r = splitLayers( kind, next );
		onChange( r.value, r.hidden );
	};
	const setKey = ( i, key, v ) => {
		const cur = items[ i ].layer;
		let next;
		if ( key === 'raw' ) {
			next = { raw: v };
		} else if ( key === 'fn' && kind === 'filter' ) {
			const d = FILTER_FNS.find( ( f ) => f.fn === v );
			next = { fn: v, value: d ? d.def : 0 };
		} else if ( key === 'fn' && kind === 'transform' ) {
			const d = TRANSFORM_FNS.find( ( f ) => f.fn === v );
			next = { fn: v, ...( d ? d.def : {} ) };
		} else {
			next = { ...cur, [ key ]: v };
		}
		commit( items.map( ( x, j ) => ( j === i ? { ...x, layer: next } : x ) ) );
	};
	return (
		<fieldset className="wee-field wee-layers">
			<div className="wee-layers__head">
				<legend className="wee-field__label"><span>{ field.label }</span>{ indicator || null }</legend>
				{ field.settings && onPatch ? <TransformSettings own={ own || {} } onPatch={ onPatch } /> : null }
				<button type="button" className="wee-icon-button wee-layers__add" aria-label={ sprintf( /* translators: %s: field label */ __( 'Add %s', 'wee-builder' ), field.label ) } onClick={ () => { commit( [ ...items, { layer: def.blank(), off: false } ] ); setOpen( items.length ); } }>
					{ uiIcon( 'plus' ) }
				</button>
			</div>
			{ items.length && kind === 'transform' ? (
				<TransformItems items={ items } def={ def } open={ open } setOpen={ setOpen } commit={ commit } setKey={ setKey } />
			) : null }
			{ items.length && kind === 'boxShadow' ? (
				<ShadowItems items={ items } def={ def } open={ open } setOpen={ setOpen } commit={ commit } setKey={ setKey } />
			) : null }
			{ items.length && kind === 'transition' ? (
				<TransitionItems items={ items } def={ def } open={ open } setOpen={ setOpen } commit={ commit } setKey={ setKey } />
			) : null }
			{ items.length && kind === 'filter' ? (
				<FilterItems items={ items } def={ def } open={ open } setOpen={ setOpen } commit={ commit } setKey={ setKey } />
			) : null }
			{ items.length && ! [ 'transform', 'boxShadow', 'transition', 'filter' ].includes( kind ) ? (
				<ol className="wee-layers__list">
					{ items.map( ( { layer, off }, i ) => (
						// eslint-disable-next-line react/no-array-index-key -- layers have no ids.
						<li key={ i } className={ 'wee-layers__item' + ( open === i ? ' is-open' : '' ) + ( off ? ' is-off' : '' ) }>
							<div className="wee-layers__row">
								<button type="button" className="wee-layers__toggle" aria-expanded={ open === i } onClick={ () => setOpen( open === i ? -1 : i ) }>
									<span className="wee-layers__chevron" aria-hidden="true">{ chooseIcon( 'chevron' ) }</span>
									<span className="wee-layers__title">{ def.summary( layer ) }</span>
								</button>
								<button
									type="button"
									className={ 'wee-icon-button wee-layers__eye' + ( off ? ' is-off' : '' ) }
									aria-pressed={ off }
									aria-label={ off ? __( 'Show', 'wee-builder' ) : __( 'Hide', 'wee-builder' ) }
									title={ off ? __( 'Show', 'wee-builder' ) : __( 'Hide', 'wee-builder' ) }
									onClick={ () => commit( items.map( ( x, j ) => ( j === i ? { ...x, off: ! x.off } : x ) ) ) }
								>
									{ uiIcon( off ? 'eyeOff' : 'eye' ) }
								</button>
								<button type="button" className="wee-icon-button wee-layers__remove" aria-label={ __( 'Remove', 'wee-builder' ) } onClick={ () => { commit( items.filter( ( x, j ) => j !== i ) ); setOpen( -1 ); } }>
									{ uiIcon( 'trash' ) }
								</button>
							</div>
							{ open === i ? (
								<div className="wee-layers__body">
									{ layerControls( kind, layer ).map( ( c ) => (
										<Control key={ c.key } control={ c } layer={ layer } onSet={ ( k, v ) => setKey( i, k, v ) } />
									) ) }
								</div>
							) : null }
						</li>
					) ) }
				</ol>
			) : null }
		</fieldset>
	);
}

export default LayersField;
