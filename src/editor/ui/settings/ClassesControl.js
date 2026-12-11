/**
 * The Classes control: "Classes" label with the Class Manager button, then a box with
 * the "local" chip (pin icon, picks which state is edited) + its overflow menu, one
 * chip per CSS class of the element, and the "Type class name" input.
 */
import { __ } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import { useDispatch } from '../../store/context';
import { updateAdvanced } from '../../store/actions';
import { splitClasses, addClass, removeClass } from '../../style/classes';
import { uiIcon } from '../../icons/ui-icons';
import { ClassManager } from './ClassManager';

export function ClassesControl( { node, state, states, onState } ) {
	const dispatch = useDispatch();
	const [ menu, setMenu ] = useState( false );
	const [ manager, setManager ] = useState( false );
	const [ draft, setDraft ] = useState( '' );
	const value = ( node.advanced && node.advanced.cssClass ) || '';
	const set = ( v ) => dispatch( updateAdvanced( node.id, { cssClass: v } ) );
	const commitDraft = () => {
		if ( draft.trim() ) {
			set( addClass( value, draft ) );
		}
		setDraft( '' );
	};
	const current = states.find( ( c ) => c.key === state );
	return (
		<div className="wee-classes">
			<div className="wee-classes__head">
				<label className="wee-classes__label" htmlFor="wee-classes-input">
					{ __( 'Classes', 'wee-builder' ) }
				</label>
				<button type="button" className="wee-icon-button wee-classes__manager" aria-label={ __( 'Class Manager', 'wee-builder' ) } title={ __( 'Class Manager', 'wee-builder' ) } onClick={ () => setManager( true ) }>
					{ uiIcon( 'folder' ) }
				</button>
			</div>
			<div className="wee-classes__box">
				<span className="wee-classes__chip-wrap">
					<span className={ 'wee-classes__local' + ( state ? ' has-state' : '' ) }>
						<span className="wee-classes__chip" aria-label={ __( 'Local class', 'wee-builder' ) }>
							{ uiIcon( 'pin' ) }
							<span>{ __( 'local', 'wee-builder' ) }</span>
							{ state && current ? <span className="wee-classes__state">{ current.label }</span> : null }
						</span>
						<button type="button" className="wee-classes__more" aria-label={ __( 'Open CSS Class Menu', 'wee-builder' ) } aria-haspopup="menu" aria-expanded={ menu } onClick={ () => setMenu( ( o ) => ! o ) }>
							{ uiIcon( 'more' ) }
						</button>
					</span>
					{ menu ? (
						<div className="wee-classes__menu" role="menu" aria-label={ __( 'Local class menu', 'wee-builder' ) }>
							<div className="wee-classes__menu-head">{ __( 'Local Class', 'wee-builder' ) }</div>
							<button type="button" role="menuitem" className="wee-classes__item" disabled aria-disabled="true" title={ __( 'Global classes are not available yet', 'wee-builder' ) }>
								{ __( 'Convert to global class', 'wee-builder' ) }
							</button>
							<hr className="wee-classes__sep" />
							<div className="wee-classes__menu-head">{ __( 'States', 'wee-builder' ) }</div>
							{ states.map( ( c ) => (
								<button
									key={ c.key || 'normal' }
									type="button"
									role="menuitemradio"
									aria-checked={ state === c.key ? 'true' : 'false' }
									className={ 'wee-classes__item' + ( state === c.key ? ' is-active' : '' ) }
									onClick={ () => {
										onState( c.key );
										setMenu( false );
									} }
								>
									{ c.label }
								</button>
							) ) }
						</div>
					) : null }
				</span>
				{ splitClasses( value ).map( ( name ) => (
					<span key={ name } className="wee-classes__tag">
						<span>{ name }</span>
						<button type="button" className="wee-classes__tag-x" aria-label={ __( 'Remove class', 'wee-builder' ) + ' ' + name } onClick={ () => set( removeClass( value, name ) ) }>
							{ uiIcon( 'close' ) }
						</button>
					</span>
				) ) }
				<input
					id="wee-classes-input"
					className="wee-classes__input"
					type="text"
					value={ draft }
					placeholder={ __( 'Type class name', 'wee-builder' ) }
					onChange={ ( e ) => setDraft( e.target.value.endsWith( ',' ) ? e.target.value.slice( 0, -1 ) + ' ' : e.target.value ) }
					onBlur={ commitDraft }
					onKeyDown={ ( e ) => {
						if ( e.key === 'Enter' || e.key === ' ' ) {
							e.preventDefault();
							commitDraft();
						} else if ( e.key === 'Backspace' && ! draft ) {
							const list = splitClasses( value );
							if ( list.length ) {
								set( removeClass( value, list[ list.length - 1 ] ) );
							}
						}
					} }
				/>
			</div>
			{ manager ? <ClassManager onClose={ () => setManager( false ) } /> : null }
		</div>
	);
}

export default ClassesControl;
