/**
 * Jest config: the wp-scripts unit-test defaults, plus folders that must
 * never be scanned for tests (build output and retired code in .retired/).
 */
const path = require( 'path' );
const baseConfig = require( '@wordpress/scripts/config/jest-unit.config.js' );

// One copy of React: the editor sources and @wordpress/element must share it, whatever node_modules sits above this folder.
const elementDir = path.dirname( require.resolve( '@wordpress/element/package.json' ) );
const reactDir = path.dirname( require.resolve( 'react/package.json', { paths: [ elementDir ] } ) );
const reactDomDir = path.dirname( require.resolve( 'react-dom/package.json', { paths: [ elementDir ] } ) );

module.exports = {
	...baseConfig,
	moduleNameMapper: {
		'^react$': reactDir,
		'^react/(.*)$': reactDir + '/$1',
		'^react-dom$': reactDomDir,
		'^react-dom/(.*)$': reactDomDir + '/$1',
	},
	testPathIgnorePatterns: [
		'/node_modules/',
		'<rootDir>/vendor/',
		'<rootDir>/build/',
		'<rootDir>/.retired/',
	],
	modulePathIgnorePatterns: [ '<rootDir>/.retired/' ],
};
