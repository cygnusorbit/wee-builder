/**
 * Values shared by the spacer's edit and save.
 *
 * The height is a normal style value (weeStyle.<device>.minHeight). The 40px
 * default lives in assets/frontend.css (.wee-spacer) so the spacer has a
 * height with no style output at all; the editor mirrors it in DEFAULT_BASE.
 */

export const SPACER_CLASS = 'wee-spacer';

export const DEFAULT_HEIGHT = '40px';

// Editor-only mirror of the .wee-spacer rule in assets/frontend.css, plus a
// faint outline so an empty block can be seen and selected.
export const EDITOR_BASE =
	'min-height:' +
	DEFAULT_HEIGHT +
	';outline:1px dashed rgba(127,127,127,.35)';
