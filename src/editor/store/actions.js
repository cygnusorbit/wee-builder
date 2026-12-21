/**
 * Action creators. The store stamps `at` (ms, from its injectable clock) on
 * every action it dispatches; history coalescing reads it.
 */

export const T = Object.freeze( {
	LOAD_TREE: 'LOAD_TREE',
	SELECT: 'SELECT',
	HOVER: 'HOVER',
	SET_DEVICE: 'SET_DEVICE',
	SET_PANEL_TAB: 'SET_PANEL_TAB',
	SET_SETTINGS_TAB: 'SET_SETTINGS_TAB',
	TOGGLE_NAVIGATOR: 'TOGGLE_NAVIGATOR',
	INSERT: 'INSERT',
	INSERT_PRESET: 'INSERT_PRESET',
	REMOVE: 'REMOVE',
	DUPLICATE: 'DUPLICATE',
	MOVE: 'MOVE',
	UPDATE_CONTENT: 'UPDATE_CONTENT',
	UPDATE_STYLE: 'UPDATE_STYLE',
	UPDATE_ADVANCED: 'UPDATE_ADVANCED',
	UNDO: 'UNDO',
	REDO: 'REDO',
	MARK_SAVED: 'MARK_SAVED',
	SET_POST_STATUS: 'SET_POST_STATUS',
	SET_SAVING: 'SET_SAVING',
	TOAST: 'TOAST',
	DISMISS_TOAST: 'DISMISS_TOAST',
	// P3: several nodes at once, drag and drop, paste, column resize.
	REMOVE_MANY: 'REMOVE_MANY',
	DUPLICATE_MANY: 'DUPLICATE_MANY',
	MOVE_MANY: 'MOVE_MANY',
	INSERT_MANY: 'INSERT_MANY',
	UPDATE_CONTENT_MANY: 'UPDATE_CONTENT_MANY',
	UPDATE_ADVANCED_MANY: 'UPDATE_ADVANCED_MANY',
	RENAME_CLASS: 'RENAME_CLASS',
	DELETE_CLASS: 'DELETE_CLASS',
	SET_INSERT_TARGET: 'SET_INSERT_TARGET',
} );

/** options.dirty: the loaded tree is not saved yet (a converted page). */
export const loadTree = ( tree, options ) => ( { type: T.LOAD_TREE, tree, dirty: !! ( options && options.dirty ) } );
/** mode 'toggle' (Shift/Ctrl/Cmd-click) adds or removes id from selectedIds. */
export const select = ( id, mode ) => ( { type: T.SELECT, id: id || null, mode: mode === 'toggle' ? 'toggle' : 'replace' } );
export const hover = ( id ) => ( { type: T.HOVER, id: id || null } );
export const setDevice = ( device ) => ( { type: T.SET_DEVICE, device } );
export const setPanelTab = ( tab ) => ( { type: T.SET_PANEL_TAB, tab } );
export const setSettingsTab = ( tab ) => ( { type: T.SET_SETTINGS_TAB, tab } );
export const toggleNavigator = ( open ) => ( { type: T.TOGGLE_NAVIGATOR, open } );
/** `node` is a node object or an element type string. parentId null = root. */
export const insert = ( parentId, index, node ) => ( { type: T.INSERT, parentId: parentId || null, index, node } );
export const insertPreset = ( key, index ) => ( { type: T.INSERT_PRESET, key, index } );
export const remove = ( id ) => ( { type: T.REMOVE, id } );
export const duplicate = ( id ) => ( { type: T.DUPLICATE, id } );
/** index: position in the target list before the node is taken out. */
export const move = ( id, parentId, index ) => ( { type: T.MOVE, id, parentId: parentId || null, index } );
export const updateContent = ( id, patch ) => ( { type: T.UPDATE_CONTENT, id, patch } );
export const updateStyle = ( id, device, patch, off ) => ( off ? { type: T.UPDATE_STYLE, id, device, patch, off } : { type: T.UPDATE_STYLE, id, device, patch } );
export const updateAdvanced = ( id, patch ) => ( { type: T.UPDATE_ADVANCED, id, patch } );
export const undo = () => ( { type: T.UNDO } );
export const redo = () => ( { type: T.REDO } );
/** revision: state.revision when the save started; tree: server's tree. */
export const markSaved = ( revision, tree ) => ( { type: T.MARK_SAVED, revision, tree } );
/** The post status after Publish / Save Draft (and the matching view link). */
export const setPostStatus = ( status, viewUrl ) => ( { type: T.SET_POST_STATUS, status: String( status ), viewUrl: viewUrl ? String( viewUrl ) : '' } );
export const setSaving = ( saving, error ) => ( { type: T.SET_SAVING, saving: !! saving, error: error || null } );
export const toast = ( message, kind ) => ( { type: T.TOAST, message: String( message ), kind: kind || 'info' } );
export const dismissToast = ( id ) => ( { type: T.DISMISS_TOAST, id } );
/** Remove / duplicate several nodes in one undo step (nested ids are skipped). */
export const removeMany = ( ids ) => ( { type: T.REMOVE_MANY, ids } );
export const duplicateMany = ( ids ) => ( { type: T.DUPLICATE_MANY, ids } );
/** Move same-parent siblings together; index as in move(). */
export const moveMany = ( ids, parentId, index ) => ( { type: T.MOVE_MANY, ids, parentId: parentId || null, index } );
/** Insert node objects (ids are replaced) at parent/index, one undo step. */
export const insertMany = ( parentId, index, nodes ) => ( { type: T.INSERT_MANY, parentId: parentId || null, index, nodes } );
/** [{ id, patch }] content patches in one undo step (column resize). */
export const updateContentMany = ( updates ) => ( { type: T.UPDATE_CONTENT_MANY, updates } );
/** patch: { hide: { device, on } } and/or { cssClass } for every id. */
/** Class Manager: rename / delete a CSS class on every element (one undo step). */
export const renameClass = ( from, to ) => ( { type: T.RENAME_CLASS, from, to } );
export const deleteClass = ( name ) => ( { type: T.DELETE_CLASS, name } );
export const updateAdvancedMany = ( ids, patch ) => ( { type: T.UPDATE_ADVANCED_MANY, ids, patch } );
/** Where the next Elements-panel click inserts ({ parentId, index } or null). */
export const setInsertTarget = ( target ) => ( { type: T.SET_INSERT_TARGET, target: target || null } );
