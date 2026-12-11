/**
 * Settings tab of the left panel: the selected node's Content / Style /
 * Advanced settings; with several nodes selected, "N elements selected"
 * and their shared Advanced settings (settings/MultiSettings.js).
 */
import { __, sprintf } from '@wordpress/i18n';
import { useSelect, useDispatch, useConfig } from '../store/context';
import { setSettingsTab } from '../store/actions';
import { locate } from '../model/tree';
import { elementIcon } from '../icons/element-icons';
import { Tabs } from './Tabs';
import { ContentTab } from './settings/ContentTab';
import { StyleTab } from './settings/StyleTab';
import { AdvancedTab } from './settings/AdvancedTab';
import { MultiSettings } from './settings/MultiSettings';
import { DocumentSettings } from './settings/DocumentSettings';

const TAB_COMPONENTS = { content: ContentTab, style: StyleTab, advanced: AdvancedTab };

export function SettingsPanel() {
	const config = useConfig();
	const dispatch = useDispatch();
	const tree = useSelect( ( s ) => s.tree );
	const selectedId = useSelect( ( s ) => s.selectedId );
	const tab = useSelect( ( s ) => s.settingsTab );
	const selectedIds = useSelect( ( s ) => s.selectedIds );
	const node = locate( tree, selectedId )?.node;
	const element = node && config.elementMap[ node.type ];

	const many = ( Array.isArray( selectedIds ) ? selectedIds : [] ).map( ( id ) => locate( tree, id )?.node ).filter( Boolean );
	if ( many.length > 1 ) {
		return <MultiSettings nodes={ many } />;
	}

	if ( ! node || ! element ) {
		return (
			<div className="wee-settings wee-settings--document">
				<p className="wee-panel__empty">{ __( 'Select an element on the page to edit it.', 'wee-builder' ) }</p>
				<DocumentSettings />
			</div>
		);
	}
	const TabComponent = TAB_COMPONENTS[ tab ] || ContentTab;
	return (
		<div className="wee-settings">
			<div className="wee-settings__title">
				<span>{ sprintf( /* translators: %s: element name */ __( 'Edit %s', 'wee-builder' ), element.label ) }</span>
				{ elementIcon( element.icon ) }
			</div>
			<Tabs
				label={ __( 'Settings', 'wee-builder' ) }
				idPrefix="wee-settings"
				active={ tab }
				onChange={ ( key ) => dispatch( setSettingsTab( key ) ) }
				tabs={ [
					{ key: 'content', label: __( 'General', 'wee-builder' ) },
					{ key: 'style', label: __( 'Style', 'wee-builder' ) },
					{ key: 'advanced', label: __( 'Interactions', 'wee-builder' ) },
				] }
			/>
			<div id="wee-settings-panel" role="tabpanel" aria-labelledby={ 'wee-settings-tab-' + tab } className="wee-settings__body">
				<TabComponent key={ node.id } node={ node } element={ element } />
			</div>
		</div>
	);
}

export default SettingsPanel;
