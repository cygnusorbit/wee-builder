/**
 * Saved markup of the image: <img class="wee-image" src="..." alt=""/>.
 *
 * The alt attribute is always written (empty when there is no alt text). A URL
 * that fails the safeHref check is dropped: the image is saved without src.
 */
import { useBlockProps } from '@wordpress/block-editor';
import { IMAGE_CLASS, imageSrc, imageAlt } from './shared';

export default function save( { attributes } ) {
	const blockProps = useBlockProps.save( { className: IMAGE_CLASS } );
	const src = imageSrc( attributes && attributes.url );
	const srcProps = src ? { src } : {};

	return (
		<img
			{ ...blockProps }
			{ ...srcProps }
			alt={ imageAlt( attributes && attributes.alt ) }
		/>
	);
}
