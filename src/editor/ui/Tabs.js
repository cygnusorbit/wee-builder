/**
 * Accessible tab strip: role=tablist with arrow-key navigation.
 */
export function Tabs( { label, tabs, active, onChange, idPrefix } ) {
	const onKeyDown = ( event ) => {
		const i = tabs.findIndex( ( t ) => t.key === active );
		let next = null;
		if ( event.key === 'ArrowRight' ) {
			next = tabs[ ( i + 1 ) % tabs.length ];
		} else if ( event.key === 'ArrowLeft' ) {
			next = tabs[ ( i - 1 + tabs.length ) % tabs.length ];
		}
		if ( next ) {
			event.preventDefault();
			onChange( next.key );
		}
	};
	return (
		<div className="wee-tabs" role="tablist" aria-label={ label } onKeyDown={ onKeyDown }>
			{ tabs.map( ( t ) => (
				<button
					key={ t.key }
					id={ idPrefix + '-tab-' + t.key }
					type="button"
					role="tab"
					aria-selected={ t.key === active ? 'true' : 'false' }
					aria-controls={ idPrefix + '-panel' }
					tabIndex={ t.key === active ? 0 : -1 }
					className={ 'wee-tabs__tab' + ( t.key === active ? ' is-active' : '' ) }
					onClick={ () => onChange( t.key ) }
				>
					{ t.label }
					{ t.dot ? <span className="wee-tabs__dot" role="img" aria-label={ t.dotLabel || '' } title={ t.dotLabel || '' } /> : null }
				</button>
			) ) }
		</div>
	);
}

export default Tabs;
