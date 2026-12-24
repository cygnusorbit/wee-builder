/**
 * The template file of the Library's Export and Import (pure helpers and the
 * two browser steps). A file is JSON:
 * `{ format: 'wee-builder-template', version: 1, title, kind, tree }`, with no
 * node ids (the server assigns new ones when it saves the import).
 */
import { stripIds } from './model';

export const FILE_FORMAT = 'wee-builder-template';
export const MAX_FILE_SIZE = 5 * 1024 * 1024;

const isObj = ( v ) => v && typeof v === 'object' && ! Array.isArray( v );

export function templateFile( template ) {
	return {
		format: FILE_FORMAT,
		version: 1,
		title: String( template.title || '' ),
		kind: template.kind === 'page' ? 'page' : 'section',
		tree: { version: ( template.tree && template.tree.version ) || 1, root: stripIds( template.tree && template.tree.root ) },
	};
}

/** A safe file name; letters and marks of any language are kept. */
export function templateFileName( title ) {
	const slug = String( title || '' )
		.toLowerCase()
		.replace( /[^\p{L}\p{M}\p{N}]+/gu, '-' )
		.replace( /^-+|-+$/g, '' )
		.slice( 0, 80 );
	return ( slug || 'template' ) + '.json';
}

/** The template in a file's text, or null when it is not a template file. */
export function parseTemplateFile( text ) {
	let data;
	try {
		data = JSON.parse( String( text ).replace( /^\uFEFF/, '' ) );
	} catch ( e ) {
		return null;
	}
	if ( ! isObj( data ) || data.format !== FILE_FORMAT || data.version !== 1 || ! isObj( data.tree ) || ! Array.isArray( data.tree.root ) || ! data.tree.root.length ) {
		return null;
	}
	return {
		title: typeof data.title === 'string' ? data.title.trim() : '',
		kind: data.kind === 'page' ? 'page' : 'section',
		tree: data.tree,
	};
}

export function countNodes( nodes ) {
	return ( Array.isArray( nodes ) ? nodes : [] ).reduce( ( sum, n ) => sum + 1 + countNodes( n && n.children ), 0 );
}

export function readFileText( file ) {
	return new Promise( ( resolve, reject ) => {
		const reader = new window.FileReader();
		reader.onload = () => resolve( String( reader.result ) );
		reader.onerror = () => reject( reader.error );
		reader.readAsText( file );
	} );
}

export function downloadTemplate( template ) {
	const blob = new window.Blob( [ JSON.stringify( templateFile( template ), null, '\t' ) ], { type: 'application/json' } );
	const url = window.URL.createObjectURL( blob );
	const link = document.createElement( 'a' );
	link.href = url;
	link.download = templateFileName( template.title );
	document.body.appendChild( link );
	link.click();
	link.remove();
	window.setTimeout( () => window.URL.revokeObjectURL( url ), 1000 );
}
