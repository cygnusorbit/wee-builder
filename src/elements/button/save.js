/**
 * Saved markup of the button: a single <a class="wee-button">.
 *
 * The href is written only when safeHref() accepts the URL, so a javascript:,
 * data: or vbscript: URL never reaches the saved content. target '_blank'
 * always carries rel noopener noreferrer. The hashed class and id are added
 * by the server at render time (src/Style/BlockStyles.php).
 */
import { useBlockProps, RichText } from '@wordpress/block-editor';
import { linkProps, BUTTON_CLASS } from './shared';

export default function save( { attributes } ) {
	const blockProps = useBlockProps.save( {
		className: BUTTON_CLASS,
		...linkProps( attributes ),
	} );

	return (
		<RichText.Content
			{ ...blockProps }
			tagName="a"
			value={ ( attributes && attributes.content ) || '' }
		/>
	);
}
