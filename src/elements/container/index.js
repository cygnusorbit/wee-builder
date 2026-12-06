/**
 * Registers the wee/container block in the editor.
 * The server registers the same block from build/elements/container/block.json.
 */
import { registerBlockType } from '@wordpress/blocks';
import metadata from './block.json';
import edit from './edit';
import save from './save';
import variations from './variations';

registerBlockType( metadata, { edit, save, variations } );
