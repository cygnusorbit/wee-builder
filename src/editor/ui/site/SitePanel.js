/**
 * "Site" tab: the site-wide global styles (Style\GlobalStyles). Colours
 * (with a "Show theme colours" slide toggle and the theme.json palette,
 * read-only, labelled "Theme"), font stacks and sizes. Edits are a draft:
 * the canvas re-renders with it at once; "Save global styles" stores it for
 * the whole site (edit_theme_options), "Discard" goes back, "Undo last save"
 * (P5) restores the save before the last one (one level).
 */
import { __ } from '@wordpress/i18n';
import { useGlobalStyles } from '../../globalStyles/context';
import { SlideToggle } from '../SlideToggle';
import { TokenList, isValidToken } from './TokenList';

function ThemeTokens( { items, kind } ) {
	if ( ! items.length ) {
		return <p className="wee-panel__empty">{ __( 'The active theme defines none.', 'wee-builder' ) }</p>;
	}
	return (
		<ul className="wee-theme-tokens" aria-label={ __( 'Theme', 'wee-builder' ) }>
			{ items.map( ( t ) => (
				<li key={ t.slug } className="wee-theme-tokens__item">
					{ kind === 'colors' ? <span className="wee-swatch" style={ { background: t.color || t.value } } aria-hidden="true" /> : null }
					<span className="wee-theme-tokens__name">{ t.name }</span>
					<span className="wee-badge">{ __( 'Theme', 'wee-builder' ) }</span>
				</li>
			) ) }
		</ul>
	);
}

export function SitePanel() {
	const gs = useGlobalStyles();
	if ( ! gs ) {
		return null;
	}
	const { state, theme, canEdit, store } = gs;
	const data = state.data;
	const invalid = [ 'colors', 'fonts', 'sizes' ].some( ( k ) => data[ k ].some( ( item ) => ! isValidToken( k, item ) ) );

	if ( ! canEdit ) {
		return (
			<div className="wee-site-panel">
				<h2 className="wee-site-panel__title">{ __( 'Global styles', 'wee-builder' ) }</h2>
				<p className="wee-panel__empty">{ __( 'Only users who can change the site design can edit the global styles. Their colours are offered in every colour field.', 'wee-builder' ) }</p>
			</div>
		);
	}

	return (
		<div className="wee-site-panel">
			<h2 className="wee-site-panel__title">{ __( 'Global styles', 'wee-builder' ) }</h2>
			<p className="wee-field__help">{ __( 'Site-wide colours, fonts and sizes. Every Wee-Builder page uses them.', 'wee-builder' ) }</p>

			<details className="wee-section" open>
				<summary className="wee-section__title">{ __( 'Colours', 'wee-builder' ) }</summary>
				<TokenList kind="colors" items={ data.colors } addLabel={ __( 'Add colour', 'wee-builder' ) } onChange={ ( colors ) => store.update( { colors } ) } />
				<SlideToggle
					label={ __( 'Show theme colours', 'wee-builder' ) }
					checked={ data.showThemeColors }
					onChange={ ( on ) => store.update( { showThemeColors: on } ) }
				/>
				{ data.showThemeColors ? <ThemeTokens items={ theme.colors } kind="colors" /> : null }
			</details>

			<details className="wee-section" open>
				<summary className="wee-section__title">{ __( 'Fonts', 'wee-builder' ) }</summary>
				<TokenList kind="fonts" items={ data.fonts } addLabel={ __( 'Add font', 'wee-builder' ) } onChange={ ( fonts ) => store.update( { fonts } ) } />
				{ theme.fonts.length ? <ThemeTokens items={ theme.fonts } kind="fonts" /> : null }
			</details>

			<details className="wee-section" open>
				<summary className="wee-section__title">{ __( 'Sizes', 'wee-builder' ) }</summary>
				<TokenList kind="sizes" items={ data.sizes } addLabel={ __( 'Add size', 'wee-builder' ) } onChange={ ( sizes ) => store.update( { sizes } ) } />
				{ theme.sizes.length ? <ThemeTokens items={ theme.sizes } kind="sizes" /> : null }
			</details>

			<div className="wee-site-panel__actions">
				{ invalid ? <p className="wee-field__help wee-field__help--error" role="alert">{ __( 'Fix the marked values before saving.', 'wee-builder' ) }</p> : null }
				{ state.error ? (
					<p className="wee-field__help wee-field__help--error" role="alert">
						{ state.failed === 'undo' && __( 'The last save could not be undone.', 'wee-builder' ) }
						{ state.failed === 'redo' && __( 'The undone save could not be brought back.', 'wee-builder' ) }
						{ state.failed !== 'undo' && state.failed !== 'redo' && __( 'The global styles could not be saved.', 'wee-builder' ) }
					</p>
				) : null }
				<button
					type="button"
					className="wee-button wee-button--primary"
					disabled={ ! state.dirty || state.saving || invalid }
					onClick={ () => store.save() }
				>
					{ state.saving ? __( 'Saving…', 'wee-builder' ) : __( 'Save global styles', 'wee-builder' ) }
				</button>
				<button type="button" className="wee-button" disabled={ ! state.dirty || state.saving } onClick={ () => store.revert() }>
					{ __( 'Discard changes', 'wee-builder' ) }
				</button>
				<button
					type="button"
					className="wee-button"
					disabled={ ! state.hasPrevious || state.dirty || state.saving }
					title={ state.dirty ? __( 'Save or discard your changes first.', 'wee-builder' ) : undefined }
					onClick={ () => store.undoLastSave() }
				>
					{ __( 'Undo last save', 'wee-builder' ) }
				</button>
				<button
					type="button"
					className="wee-button"
					disabled={ ! state.hasNext || state.dirty || state.saving }
					title={ state.dirty ? __( 'Save or discard your changes first.', 'wee-builder' ) : undefined }
					onClick={ () => store.redoLastUndo() }
				>
					{ __( 'Redo save', 'wee-builder' ) }
				</button>
				{ ! state.dirty && ! state.saving ? <span className="wee-site-panel__saved">{ __( 'All changes saved', 'wee-builder' ) }</span> : null }
			</div>
		</div>
	);
}

export default SitePanel;
