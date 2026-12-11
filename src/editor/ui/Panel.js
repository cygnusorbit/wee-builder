/**
 * Left panel (340px): tabs Elements | Settings | Interactions (page-level list).
 */
import { __ } from '@wordpress/i18n';
import { useSelect, useDispatch } from '../store/context';
import { setPanelTab } from '../store/actions';
import { Tabs } from './Tabs';
import { ElementsPanel } from './ElementsPanel';
import { SettingsPanel } from './SettingsPanel';
import { InteractionsPanel } from './InteractionsPanel';

function body( tab ) {
	if ( tab === 'settings' ) {
		return <SettingsPanel />;
	}
	return tab === 'interactions' ? <InteractionsPanel /> : <ElementsPanel />;
}

export function Panel() {
	const tab = useSelect( ( s ) => s.panelTab );
	const dispatch = useDispatch();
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
					{ key: 'interactions', label: __( 'Interactions', 'wee-builder' ) },
				] }
			/>
			<div id="wee-panel-panel" role="tabpanel" aria-labelledby={ 'wee-panel-tab-' + tab } className="wee-panel__body">
				{ body( tab ) }
			</div>
		</aside>
	);
}

export default Panel;
