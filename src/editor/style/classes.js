/**
 * CSS class helpers for the Classes control and the Class Manager. Classes are the
 * plain `advanced.cssClass` tokens of each node (no separate global-class store).
 */
export const MAX_CLASSES = 20;

/** Keep letters, digits, "_" and "-" (what the server accepts as a class token). */
export const cleanClass = ( raw ) => String( raw || '' ).trim().replace( /[^A-Za-z0-9_-]+/g, '' ).slice( 0, 60 );

export function splitClasses( value ) {
	const seen = new Set();
	const out = [];
	String( value || '' )
		.split( /\s+/ )
		.map( cleanClass )
		.forEach( ( c ) => {
			if ( c && ! seen.has( c ) ) {
				seen.add( c );
				out.push( c );
			}
		} );
	return out;
}

export const joinClasses = ( list ) => splitClasses( ( list || [] ).join( ' ' ) ).slice( 0, MAX_CLASSES ).join( ' ' );

/** Add a token (or several, space separated). Returns the new cssClass string. */
export const addClass = ( value, raw ) => joinClasses( [ ...splitClasses( value ), ...splitClasses( raw ) ] );

export const removeClass = ( value, name ) => joinClasses( splitClasses( value ).filter( ( c ) => c !== name ) );

export const renameClass = ( value, from, to ) => joinClasses( splitClasses( value ).map( ( c ) => ( c === from ? to : c ) ) );

/** [ { name, count } ] over every node of the tree, most used first, then A-Z. */
export function collectClasses( tree ) {
	const counts = new Map();
	const walk = ( list ) =>
		( list || [] ).forEach( ( node ) => {
			splitClasses( node.advanced && node.advanced.cssClass ).forEach( ( c ) => counts.set( c, ( counts.get( c ) || 0 ) + 1 ) );
			walk( node.children );
		} );
	walk( tree && tree.root );
	return [ ...counts.entries() ].map( ( [ name, count ] ) => ( { name, count } ) ).sort( ( a, b ) => b.count - a.count || a.name.localeCompare( b.name ) );
}

/**
 * Apply `fn( cssClass ) -> cssClass` to every node. Unchanged nodes and lists keep
 * their identity, so an untouched tree is returned as is.
 */
export function mapClasses( tree, fn ) {
	const walk = ( list ) => {
		let changed = false;
		const next = list.map( ( node ) => {
			let out = node;
			const cur = ( node.advanced && node.advanced.cssClass ) || '';
			if ( cur ) {
				const value = fn( cur );
				if ( value !== cur ) {
					out = { ...out, advanced: { ...node.advanced, cssClass: value } };
				}
			}
			if ( Array.isArray( node.children ) && node.children.length ) {
				const kids = walk( node.children );
				if ( kids !== node.children ) {
					out = { ...out, children: kids };
				}
			}
			if ( out !== node ) {
				changed = true;
			}
			return out;
		} );
		return changed ? next : list;
	};
	const root = walk( tree.root || [] );
	return root === tree.root ? tree : { ...tree, root };
}

export const renameClassInTree = ( tree, from, to ) => ( cleanClass( to ) && from !== cleanClass( to ) ? mapClasses( tree, ( v ) => renameClass( v, from, cleanClass( to ) ) ) : tree );

export const deleteClassInTree = ( tree, name ) => mapClasses( tree, ( v ) => removeClass( v, name ) );
