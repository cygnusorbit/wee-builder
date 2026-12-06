/**
 * Saved markup of the heading: <hN class="wee-heading">content</hN>.
 *
 * The level is clamped to 1 to 6 (anything else saves as h2). Nothing derived
 * from weeStyle or weeAdvanced is saved; the server adds the hashed class and
 * id at render time (src/Style/BlockStyles.php). The text is plain HTML in the
 * saved content, so it stays visible if the plugin is deactivated.
 */
import { useBlockProps, RichText } from '@wordpress/block-editor';
import { headingTag, HEADING_CLASS } from './shared';

export default function save( { attributes } ) {
	const blockProps = useBlockProps.save( { className: HEADING_CLASS } );

	return (
		<RichText.Content
			{ ...blockProps }
			tagName={ headingTag( attributes && attributes.level ) }
			value={ ( attributes && attributes.content ) || '' }
		/>
	);
}
