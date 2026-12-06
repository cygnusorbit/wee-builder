/**
 * The only on/off control of the editor: a sliding switch
 * (`<button role="switch" aria-checked>`), never a checkbox.
 *
 * Space and Enter toggle on keydown; the browser's own keyboard click is
 * cancelled (Enter on keydown, Space on keyup), so one key press toggles
 * once in Chrome, Safari, Firefox and Edge. Clicks from the mouse and from
 * assistive technology toggle through onClick.
 */
import { useId } from '@wordpress/element';

export function SlideToggle( { label, checked, onChange, disabled = false, help, hideLabel = false, className = '' } ) {
	const labelId = useId();
	const on = !! checked;
	const toggle = () => {
		if ( ! disabled ) {
			onChange( ! on );
		}
	};
	const onKeyDown = ( event ) => {
		if ( event.key === ' ' || event.key === 'Spacebar' || event.key === 'Enter' ) {
			event.preventDefault();
			toggle();
		}
	};
	const onKeyUp = ( event ) => {
		if ( event.key === ' ' || event.key === 'Spacebar' ) {
			event.preventDefault();
		}
	};
	return (
		<div className={ 'wee-toggle' + ( on ? ' is-on' : '' ) + ( className ? ' ' + className : '' ) }>
			<span id={ labelId } className={ hideLabel ? 'wee-sr-only' : 'wee-toggle__label' }>
				{ label }
			</span>
			<button
				type="button"
				role="switch"
				className="wee-toggle__switch"
				aria-checked={ on ? 'true' : 'false' }
				aria-labelledby={ labelId }
				disabled={ disabled }
				onClick={ toggle }
				onKeyDown={ onKeyDown }
				onKeyUp={ onKeyUp }
			>
				<span className="wee-toggle__track" aria-hidden="true">
					<span className="wee-toggle__thumb" />
				</span>
			</button>
			{ help ? <p className="wee-field__help">{ help }</p> : null }
		</div>
	);
}

export default SlideToggle;
