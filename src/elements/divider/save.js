/**
 * Saved markup of the divider: <hr class="wee-divider"/>.
 */
import { useBlockProps } from '@wordpress/block-editor';
import { DIVIDER_CLASS } from './shared';

export default function save() {
	const blockProps = useBlockProps.save( { className: DIVIDER_CLASS } );

	return <hr { ...blockProps } />;
}
