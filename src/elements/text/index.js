/**
 * Registers the wee/text block in the editor.
 * The server registers the same block from build/elements/text/block.json.
 */
import { registerBlockType } from '@wordpress/blocks';
import metadata from './block.json';
import edit from './edit';
import save from './save';

registerBlockType( metadata, { edit, save } );
