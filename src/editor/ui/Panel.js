/**
 * Left panel (340px): tabs Elements | Settings | Site (global styles, P4a).
 * The Elements tab has its own sub-tabs Elements | Templates (P4b).
 */
import { __ } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import { useSelect, useDispatch } from '../store/context';
import { setPanelTab } from '../store/actions';
import { Tabs } from './Tabs';
import { ElementsPanel } from './ElementsPanel';
import { SettingsPanel } from './SettingsPanel';
import { SitePanel } from './site/SitePanel';

function body( tab, view, setView ) {
	if ( tab === 'settings' ) {
		return <SettingsPanel />;
	}
	return tab === 'site' ? <SitePanel /> : <ElementsPanel view={ view } onView={ setView } />;
}

export function Panel() {
	const tab = useSelect( ( s ) => s.panelTab );
	const dispatch = useDispatch();
	// Elements | Templates sub-tab of the Elements tab (kept while other tabs are open).
	const [ view, setView ] = useState( 'elements' );
	return (
		<aside className="wee-panel" aria-label={ __( 'Editor panel', 'wee-builder' ) }>
			<Tabs
				label={ __( 'Panel', 'wee-builder' ) }
				idPrefix="wee-panel"
				active={ tab }
				onChange={ ( key ) => dispatch( setPanelTab( key ) ) }
				tabs={ [
					{ key: 'elements', label: __( 'Elements', 'wee-builder' ) },
					{ key: 'settings', label: __( 'Settings', 'wee-builder' ) },
					{ key: 'site', label: __( 'Site', 'wee-builder' ) },
				] }
			/>
			<div id="wee-panel-panel" role="tabpanel" aria-labelledby={ 'wee-panel-tab-' + tab } className="wee-panel__body">
				{ body( tab, view, setView ) }
			</div>
		</aside>
	);
}

export default Panel;
