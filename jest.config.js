/**
 * Jest config: the wp-scripts unit-test defaults, plus folders that must
 * never be scanned for tests (build output and retired code in .retired/).
 */
const baseConfig = require( '@wordpress/scripts/config/jest-unit.config.js' );

module.exports = {
	...baseConfig,
	testPathIgnorePatterns: [
		'/node_modules/',
		'<rootDir>/vendor/',
		'<rootDir>/build/',
		'<rootDir>/.retired/',
	],
	modulePathIgnorePatterns: [ '<rootDir>/.retired/' ],
};
