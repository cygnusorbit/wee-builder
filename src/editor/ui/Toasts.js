/**
 * Short notices (role=status, polite). Each closes after TOAST_MS or by its
 * close button.
 */
import { __ } from '@wordpress/i18n';
import { useEffect } from '@wordpress/element';
import { useSelect, useDispatch } from '../store/context';
import { dismissToast } from '../store/actions';
import { uiIcon } from '../icons/ui-icons';

export const TOAST_MS = 4000;

function Toast( { toast } ) {
	const dispatch = useDispatch();
	useEffect( () => {
		const t = setTimeout( () => dispatch( dismissToast( toast.id ) ), TOAST_MS );
		return () => clearTimeout( t );
	}, [ toast.id, dispatch ] );
	return (
		<div className={ 'wee-toast wee-toast--' + toast.kind }>
			<span>{ toast.message }</span>
			<button type="button" className="wee-icon-button" aria-label={ __( 'Dismiss', 'wee-builder' ) } onClick={ () => dispatch( dismissToast( toast.id ) ) }>
				{ uiIcon( 'close' ) }
			</button>
		</div>
	);
}

export function Toasts() {
	const toasts = useSelect( ( s ) => s.toasts );
	return (
		<div className="wee-toasts" role="status" aria-live="polite">
			{ toasts.map( ( t ) => (
				<Toast key={ t.id } toast={ t } />
			) ) }
		</div>
	);
}

export default Toasts;
