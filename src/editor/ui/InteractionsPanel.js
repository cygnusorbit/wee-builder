/**
 * Page-level "Interactions" tab (replaces the Site tab): every interaction on
 * the page, in document order, one row each: "<Element>  On hover: Lift".
 * A row selects its element (Settings > Interactions); the trash button clears
 * just that interaction. Data: node.advanced.interactions (the Elementor-style
 * list) plus the older node.advanced.fx Motion fields.
 */
import { __, sprintf } from '@wordpress/i18n';
import { useSelect, useDispatch, useConfig } from '../store/context';
import { select, setSettingsTab, updateAdvanced } from '../store/actions';
import { uiIcon } from '../icons/ui-icons';
import { cleanInteractions, interactionLabel } from '../model/interactions';

const none = ( v ) => v === '' || v === false || v === null || v === undefined || v === 'none' || v === 0 || v === '0';
const words = ( v ) => {
	const t = String( v ).replace( /-/g, ' ' );
	return t.charAt( 0 ).toUpperCase() + t.slice( 1 );
};

/** [ fx key, trigger label, keys cleared with it ] */
const KINDS = [
	[ 'animIn', __( 'On scroll into view', 'wee-builder' ), [ 'animIn', 'animDelay', 'animDuration', 'animStagger', 'animRepeat' ] ],
	[ 'textReveal', __( 'Text reveal', 'wee-builder' ), [ 'textReveal' ] ],
	[ 'hoverFx', __( 'On hover', 'wee-builder' ), [ 'hoverFx' ] ],
	[ 'parallax', __( 'On scroll', 'wee-builder' ), [ 'parallax' ] ],
];

/**
 * The interactions of a tree: [ { id, type, key, text, clear } ] in document order.
 *
 * @param {Object[]} nodes Nodes.
 * @return {Object[]} Rows.
 */
export function listInteractions( nodes ) {
	const out = [];
	const walk = ( list ) => {
		for ( const node of Array.isArray( list ) ? list : [] ) {
			const fx = node.advanced && node.advanced.fx && typeof node.advanced.fx === 'object' ? node.advanced.fx : {};
			const list = cleanInteractions( node.advanced && node.advanced.interactions );
			list.forEach( ( ix, index ) => {
				out.push( { id: node.id, type: node.type, key: 'ix' + index, text: interactionLabel( ix ), ixIndex: index, list } );
			} );
			for ( const [ key, trigger, clear ] of KINDS ) {
				if ( ! none( fx[ key ] ) ) {
					const value = key === 'parallax' ? __( 'Parallax', 'wee-builder' ) + ' ' + fx[ key ] : words( fx[ key ] );
					out.push( { id: node.id, type: node.type, key, text: trigger + ': ' + value, clear } );
				}
			}
			walk( node.children );
		}
	};
	walk( nodes );
	return out;
}

export function InteractionsPanel() {
	const tree = useSelect( ( s ) => s.tree );
	const dispatch = useDispatch();
	const config = useConfig();
	const rows = listInteractions( tree && tree.root );
	const open = ( id ) => {
		dispatch( select( id ) );
		dispatch( setSettingsTab( 'advanced' ) );
	};
	return (
		<div className="wee-ix-panel">
			<h2 className="wee-site-panel__title">{ __( 'Interactions', 'wee-builder' ) }</h2>
			{ rows.length ? (
				<ul className="wee-ix-list">
					{ rows.map( ( r ) => {
						const element = config.elementMap[ r.type ];
						const label = element ? element.label : r.type;
						return (
							<li key={ r.id + r.key } className="wee-ix">
								<button type="button" className="wee-ix__open" onClick={ () => open( r.id ) }>
									<span className="wee-ix__el">{ label }</span>
									<span className="wee-ix__text">{ r.text }</span>
								</button>
								<button
									type="button"
									className="wee-ix__remove"
									aria-label={ sprintf( /* translators: 1: element, 2: interaction */ __( 'Remove %2$s from %1$s', 'wee-builder' ), label, r.text ) }
									onClick={ () =>
										dispatch(
											r.list
												? updateAdvanced( r.id, { interactions: r.list.filter( ( _, i ) => i !== r.ixIndex ) } )
												: updateAdvanced( r.id, { fx: Object.fromEntries( r.clear.map( ( k ) => [ k, '' ] ) ) } )
										)
									}
								>
									{ uiIcon( 'trash' ) }
								</button>
							</li>
						);
					} ) }
				</ul>
			) : (
				<p className="wee-panel__empty">{ __( 'No interactions on this page yet. Select an element and open Settings, then Interactions, to add one.', 'wee-builder' ) }</p>
			) }
		</div>
	);
}

export default InteractionsPanel;
