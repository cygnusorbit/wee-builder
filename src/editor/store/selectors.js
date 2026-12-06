/**
 * Selectors over editor state.
 */
import { locate } from '../model/tree';

export const getSelectedNode = ( state ) => locate( state.tree, state.selectedId )?.node || null;
export const canUndo = ( state ) => state.history.past.length > 0;
export const canRedo = ( state ) => state.history.future.length > 0;
