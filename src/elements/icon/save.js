/**
 * Saved markup of the icon: <span class="wee-icon"><svg ...>...</svg></span>.
 * An unknown or empty slug saves the span with no svg.
 */
import { useBlockProps } from '@wordpress/block-editor';
import { ICON_CLASS, IconSvg } from './shared';

export default function save( { attributes } ) {
	const blockProps = useBlockProps.save( { className: ICON_CLASS } );

	return (
		<span { ...blockProps }>
			<IconSvg slug={ attributes && attributes.slug } />
		</span>
	);
}
