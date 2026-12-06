/**
 * Saved markup of the text element: <p class="wee-text">content</p>.
 *
 * Nothing derived from weeStyle or weeAdvanced is saved; the server adds the
 * hashed class and id at render time (src/Style/BlockStyles.php). The text is
 * plain HTML in the saved content, so it stays visible if the plugin is
 * deactivated.
 */
import { useBlockProps, RichText } from '@wordpress/block-editor';
import { TEXT_CLASS } from './shared';

export default function save( { attributes } ) {
	const blockProps = useBlockProps.save( { className: TEXT_CLASS } );

	return (
		<RichText.Content
			{ ...blockProps }
			tagName="p"
			value={ ( attributes && attributes.content ) || '' }
		/>
	);
}
