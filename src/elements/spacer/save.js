/**
 * Saved markup of the spacer: <div class="wee-spacer" aria-hidden="true"></div>.
 * The height comes from weeStyle (server-side class) or the frontend.css default.
 */
import { useBlockProps } from '@wordpress/block-editor';
import { SPACER_CLASS } from './shared';

export default function save() {
	const blockProps = useBlockProps.save( { className: SPACER_CLASS } );

	return <div { ...blockProps } aria-hidden="true" />;
}
