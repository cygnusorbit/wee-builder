/**
 * Registers the wee/icon block in the editor.
 * The server registers the same block from build/elements/icon/block.json.
 */
import { registerBlockType } from '@wordpress/blocks';
import metadata from './block.json';
import edit from './edit';
import save from './save';

registerBlockType( metadata, { edit, save } );
