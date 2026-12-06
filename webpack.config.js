/**
 * Build config: the wp-scripts defaults with one explicit entry,
 * src/editor/app.js -> build/editor/app.js (+ app.asset.php).
 * Block auto-discovery is not used (Wee-Builder has no Gutenberg blocks).
 */
const path = require( 'path' );
const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );

const entry = {
	'editor/app': path.resolve( __dirname, 'src/editor/app.js' ),
};

const withEntry = ( config ) => ( { ...config, entry } );

module.exports = Array.isArray( defaultConfig )
	? [ withEntry( defaultConfig[ 0 ] ), ...defaultConfig.slice( 1 ) ]
	: withEntry( defaultConfig );
