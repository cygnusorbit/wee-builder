/**
 * The label that follows the pointer during a drag from the Elements panel
 * (and shows a "not allowed" state where nothing can be dropped).
 */
import { __ } from '@wordpress/i18n';
import { useDragState } from './dragHub';

export function DragGhost() {
	const { drag, point, allowed } = useDragState();
	if ( ! drag || ! point ) {
		return null;
	}
	return (
		<div
			className={ 'wee-drag-ghost' + ( allowed ? '' : ' is-denied' ) }
			style={ { left: point.x + 12 + 'px', top: point.y + 12 + 'px' } }
			aria-hidden="true"
		>
			{ drag.label || __( 'Element', 'wee-builder' ) }
		</div>
	);
}

export default DragGhost;
