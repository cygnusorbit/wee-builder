/**
 * Saved markup of the container: a static wrapper plus inner blocks.
 *
 * Nothing derived from weeStyle or weeAdvanced is saved: no style attribute,
 * no hashed class, no id. The server adds those at render time
 * (src/Style/BlockStyles.php), so styles can change without block validation
 * errors.
 */
import { useBlockProps, InnerBlocks } from '@wordpress/block-editor';
import { safeTag, containerClassName } from './shared';

export default function save( { attributes } ) {
	const Tag = safeTag( attributes && attributes.tag );
	const blockProps = useBlockProps.save( {
		className: containerClassName( attributes && attributes.contentWidth ),
	} );

	return (
		<Tag { ...blockProps }>
			<InnerBlocks.Content />
		</Tag>
	);
}
