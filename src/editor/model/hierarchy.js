/**
 * Hierarchy rules (mirror of Model\Tree in PHP): root holds containers only;
 * an element's allowedChildren lists the types it may hold ('*' = any type
 * except explicitParentOnly types such as `column`); null = no children.
 * Shared cases: tests/fixtures/model/hierarchy-cases.json (Jest + PHPUnit).
 */

export const ROOT = 'root';
export const ANY = '*';
export const ROOT_TYPES = Object.freeze( [ 'container' ] );
export const MAX_DEPTH = 14;
export const MAX_NODES = 2000;

const has = ( map, key ) => Object.prototype.hasOwnProperty.call( map, key );

/**
 * Types a parent allows, or null when it holds no children.
 *
 * @param {Object} elementMap type -> element.
 * @param {string} parentType Parent type or ROOT.
 * @return {string[]|null} Allowed list.
 */
export function allowedList( elementMap, parentType ) {
	if ( parentType === ROOT ) {
		return [ ...ROOT_TYPES ];
	}
	if ( ! has( elementMap, parentType ) ) {
		return null;
	}
	const allowed = elementMap[ parentType ].allowedChildren;
	return Array.isArray( allowed ) ? allowed : null;
}

/**
 * Whether `childType` may sit directly inside `parentType`.
 *
 * @param {Object} elementMap type -> element (from the config).
 * @param {string} parentType Parent type or ROOT.
 * @param {string} childType  Child type.
 * @return {boolean} Allowed.
 */
export function canContain( elementMap, parentType, childType ) {
	if ( typeof childType !== 'string' || ! has( elementMap, childType ) ) {
		return false;
	}
	const allowed = allowedList( elementMap, parentType );
	if ( ! allowed ) {
		return false;
	}
	if ( allowed.includes( childType ) ) {
		return true;
	}
	return allowed.includes( ANY ) && elementMap[ childType ].explicitParentOnly !== true;
}

/**
 * Whether a whole subtree is valid under `parentType` (every level).
 *
 * @param {Object} elementMap type -> element.
 * @param {string} parentType Parent type or ROOT.
 * @param {Object} node       Node.
 * @return {boolean} Valid.
 */
export function subtreeAllowed( elementMap, parentType, node ) {
	if ( ! node || ! canContain( elementMap, parentType, node.type ) ) {
		return false;
	}
	const children = Array.isArray( node.children ) ? node.children : [];
	if ( children.length && ! allowedList( elementMap, node.type ) ) {
		return false;
	}
	return children.every( ( child ) => subtreeAllowed( elementMap, node.type, child ) );
}
