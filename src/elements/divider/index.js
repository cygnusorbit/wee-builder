/**
 * Registers the wee/divider block in the editor.
 * The server registers the same block from build/elements/divider/block.json.
 */
import { registerBlockType } from '@wordpress/blocks';
import metadata from './block.json';
import edit from './edit';
import save from './save';

registerBlockType( metadata, { edit, save } );
