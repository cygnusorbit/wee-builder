/**
 * A control supplied by an add-on script: the add-on registers
 * `window.weeBuilder.fieldWidgets[ key ] = ( element, { field, value, onChange } ) => cleanup?`
 * and the editor mounts it into a plain element. The widget owns its own
 * markup (no React needed) and reports every change through onChange.
 */
import { __ } from '@wordpress/i18n';
import { useEffect, useRef } from '@wordpress/element';
import { FieldWrap } from './FieldWrap';

export function widgetFor( key, win ) {
	const w = win || ( typeof window !== 'undefined' ? window : undefined );
	const registry = w && w.weeBuilder && w.weeBuilder.fieldWidgets;
	return registry && typeof registry[ key ] === 'function' ? registry[ key ] : null;
}

export function WidgetField( { field, value, onChange, win } ) {
	const host = useRef( null );
	const widget = widgetFor( field.widget, win );
	const latest = useRef( onChange );
	latest.current = onChange;

	useEffect( () => {
		if ( ! widget || ! host.current ) {
			return undefined;
		}
		const cleanup = widget( host.current, { field, value, onChange: ( v ) => latest.current( v ) } );
		return () => {
			if ( typeof cleanup === 'function' ) {
				cleanup();
			}
			if ( host.current ) {
				host.current.textContent = '';
			}
		};
		// The widget keeps its own state after mounting; it is mounted once per field.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ field.key, field.widget ] );

	return (
		<FieldWrap label={ field.label } help={ field.help }>
			{ widget ? <div ref={ host } className="wee-widget" data-widget={ field.widget } /> : <p className="wee-panel__empty">{ __( 'This control is not available.', 'wee-builder' ) }</p> }
		</FieldWrap>
	);
}

export default WidgetField;
