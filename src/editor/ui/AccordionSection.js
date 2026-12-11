/**
 * Collapsible settings section with a smooth open/close. A button (not
 * <details>) so the height can animate in every browser: the panel is a grid
 * whose row goes 0fr <-> 1fr. Closed content is visibility:hidden, so it is
 * out of the tab order and hidden from screen readers.
 */
import { useId, useState } from '@wordpress/element';

export function AccordionSection( { title, defaultOpen = false, className = '', children } ) {
	const [ open, setOpen ] = useState( !! defaultOpen );
	const id = useId();
	return (
		<section className={ 'wee-section wee-accordion' + ( open ? ' is-open' : '' ) + ( className ? ' ' + className : '' ) }>
			<button
				type="button"
				className="wee-section__title"
				aria-expanded={ open }
				aria-controls={ id }
				onClick={ () => setOpen( ( o ) => ! o ) }
			>
				{ title }
			</button>
			<div className="wee-accordion__panel" id={ id }>
				<div className="wee-accordion__inner">{ children }</div>
			</div>
		</section>
	);
}

export default AccordionSection;
