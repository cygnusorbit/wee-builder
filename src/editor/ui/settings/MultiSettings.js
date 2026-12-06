/**
 * Settings for several selected nodes: "N elements selected" and the
 * Advanced settings they share (hide per device as slide toggles, CSS
 * classes). A toggle is on when every selected node is hidden on that
 * device; changing it, or the classes, applies to all of them in one undo
 * step.
 */
import { __, _n, sprintf } from '@wordpress/i18n';
import { useDispatch } from '../../store/context';
import { updateAdvancedMany, select } from '../../store/actions';
import { DEVICES } from '../../model/tree';
import { SlideToggle } from '../SlideToggle';
import { TextField } from '../fields/TextField';
import { deviceLabel } from './AdvancedTab';

export function MultiSettings( { nodes } ) {
	const dispatch = useDispatch();
	const ids = nodes.map( ( n ) => n.id );
	const hideOn = ( n ) => ( Array.isArray( n.advanced?.hideOn ) ? n.advanced.hideOn : [] );
	const classes = nodes.map( ( n ) => ( typeof n.advanced?.cssClass === 'string' ? n.advanced.cssClass : '' ) );
	const sameClass = classes.every( ( c ) => c === classes[ 0 ] );

	return (
		<div className="wee-settings wee-settings--multi">
			<div className="wee-settings__title">
				<span>
					{ sprintf(
						/* translators: %d: number of selected elements */
						_n( '%d element selected', '%d elements selected', nodes.length, 'wee-builder' ),
						nodes.length
					) }
				</span>
				<button type="button" className="wee-button" onClick={ () => dispatch( select( null ) ) }>
					{ __( 'Clear selection', 'wee-builder' ) }
				</button>
			</div>
			<p className="wee-field__help">{ __( 'Only the Advanced settings shared by every selected element are shown.', 'wee-builder' ) }</p>
			<section className="wee-section">
				<h3 className="wee-section__title">{ __( 'Visibility', 'wee-builder' ) }</h3>
				{ DEVICES.map( ( d ) => (
					<SlideToggle
						key={ d }
						label={ deviceLabel( d ) }
						checked={ nodes.every( ( n ) => hideOn( n ).includes( d ) ) }
						onChange={ ( on ) => dispatch( updateAdvancedMany( ids, { hide: { device: d, on } } ) ) }
					/>
				) ) }
			</section>
			<section className="wee-section">
				<h3 className="wee-section__title">{ __( 'Attributes', 'wee-builder' ) }</h3>
				<TextField
					field={ {
						key: 'cssClass',
						label: __( 'CSS classes', 'wee-builder' ),
						help: sameClass ? __( 'Separate classes with spaces.', 'wee-builder' ) : __( 'The elements have different classes; typing here sets the same classes on all of them.', 'wee-builder' ),
					} }
					value={ sameClass ? classes[ 0 ] : '' }
					onChange={ ( v ) => dispatch( updateAdvancedMany( ids, { cssClass: v } ) ) }
				/>
			</section>
		</div>
	);
}

export default MultiSettings;
