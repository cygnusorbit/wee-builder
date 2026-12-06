# Wee-Builder developer API

Wee-Builder Core (free) lets plugins and themes add their own elements to the
builder. An element is a PHP class; the editor panel, the sanitizer, the canvas
and the front end all work from what that class declares. No JavaScript build
is needed for a new element.

Requirements: PHP 8.1+, Wee-Builder active. Guard calls with
`function_exists( 'wee_builder_register_element' )` so your plugin keeps
working when Wee-Builder is off.

## Registering an element

### `wee_builder_register_element( Element|string $element ): bool`

Pass an instance of a `WeeBuilder\Elements\Element` subclass, or its class
name (it is created with `new $class()`).

- Safe at any time after Wee-Builder's main file is loaded (for example in
  your plugin file, on `plugins_loaded` or on `init`). Before the element
  registry exists the element is queued; it is added when the registry is built.
- Returns `true` when the element was added or queued, `false` (with a
  `_doing_it_wrong()` notice) when the argument is not an Element, the type is
  malformed, or the type is already taken. Core types (`heading`, `button`, ...)
  cannot be replaced.

```php
if ( function_exists( 'wee_builder_register_element' ) ) {
	require __DIR__ . '/class-acme-badge-element.php';
	wee_builder_register_element( Acme_Badge_Element::class );
}
```

### Action `wee_builder_register_elements`

Fires once, when the shared registry is built, with the
`WeeBuilder\Elements\Registry` instance. Core registers its elements here at
priority 5.

```php
add_action( 'wee_builder_register_elements', function ( $registry ) {
	$registry->register( new Acme_Badge_Element() );
} );
```

## Writing an element

Extend `WeeBuilder\Elements\Element` and implement:

| Method | Purpose |
| --- | --- |
| `type(): string` | Unique type, `[a-z][a-z0-9-]{0,39}`. Prefix it with your vendor name (`acme-badge`). |
| `label(): string` | Translated name in the Elements panel. |
| `category(): string` | Panel group: `layout`, `basic`, `media`, `site` or your own. |
| `icon(): string` | Key of an icon in the editor's element icon map; unknown keys show a generic icon. |
| `schema(): array` | Ordered panel fields (see below). |
| `defaults(): array` | Content defaults; by default each field's `default`. |
| `style_groups(): array` | Style tab groups: `spacing`, `typography`, `color`, `background`, `border`, `size`, `flex`, `align`. |
| `computed_style( array $node ): array` | Optional style derived from content, in the style shape (`['desktop' => ['fontSize' => '20px']]`); the user's own style wins. |
| `scripts(): array` | Optional front-end script handles (registered by you) that pages using the element need; enqueued only on those pages. |
| `allowed_children(): ?array` | `null` (default) for a leaf element. |
| `layout_css( array $node, ?array $parent, string $selector ): string` | Optional CSS for this node only (`$selector`), for example responsive grid columns; the user's style comes after it. |
| `placeholder( array $node ): string` | Optional editor-only text shown when `render()` returns `''` (for example "choose a menu"); defaults to the label. |
| `render( array $node, string $children_html ): string` | The element's HTML. |

`render()` rules:

- Escape everything (`esc_html`, `esc_attr`, `esc_url`); content has been
  sanitized against your schema, but escape anyway.
- Return the element's own markup only. Do not add the node class
  (`wee-n-<id>`), the CSS id, extra classes or hide rules: the Renderer adds
  them to the FIRST tag of your HTML.
- Return `''` to render nothing (the editor then shows `placeholder()`).
- Read values with `$this->content( $node, 'key' )` / `$this->string( $node, 'key' )`;
  they fall back to the (filtered) defaults.

### Field types

Each field is `[ 'key', 'label', 'type', 'default', ... ]`; `tab` is `content`
(default) or `style`.

| Type | Value | Extra keys |
| --- | --- | --- |
| `text` | plain text (`sanitize_text_field`) | |
| `textarea` | multi-line plain text | |
| `richtext` | inline HTML: a, strong, em, b, i, u, br, span | |
| `select` | one of the option keys | `options` (value => label, in order) |
| `toggle` | bool (always a slide toggle in the panel) | |
| `number` | int/float within limits | `min`, `max`, `step`, `unit` |
| `url` | safe URL (http, https, mailto, tel, relative) or `''` | |
| `image` | `{ id, url, alt }` | |
| `icon` | slug from the built-in icon set | |
| `color` | `#hex`, `rgb()`, `hsl()`, named, `var(--wee-*)`, `var(--wp--preset--*)` | |
| `link` | `{ url, target, rel }` | |
| `repeater` | list of items | `item_schema` (fields of the types above), `min`, `max` (default 20), `title_key` |

A repeater edits a list of items in the panel (add, duplicate, delete, move
up/down, collapse). Every item is cleaned through `item_schema`; repeaters do
not nest.

Note: the canvas offers inline text editing for an element's first `richtext`
field, or a field with the key `text` and type `text`. Use other keys if your
element should not be edited inline as a whole.

### Global styles

Site-wide tokens are available as CSS custom properties on builder pages:
`var(--wee-color-<slug>)`, `var(--wee-font-<slug>)`, `var(--wee-size-<slug>)`.
Use them as defaults (as the example's `color`) or in your own CSS.

They are stored in the option `wee_builder_global_styles` and edited in the
Site tab (`edit_theme_options`) or through REST:
`GET /wee-builder/v1/global-styles` (`{ data, theme, defaults, hasPrevious }`),
`POST /wee-builder/v1/global-styles` with `{ data }`, and
`POST /wee-builder/v1/global-styles/revert` ("Undo last save": the save before
the last one comes back; it is kept in `wee_builder_global_styles_prev`, one
level, and a second undo redoes; 409 when there is none).

## Filters

### `wee_builder_element_schema`

`apply_filters( 'wee_builder_element_schema', array $schema, string $type, Element $element )`

Change any element's panel fields. The filtered schema is what the panel shows
AND what the sanitizer keeps, so a field you add here is stored.

```php
add_filter( 'wee_builder_element_schema', function ( $schema, $type ) {
	if ( 'button' === $type ) {
		$schema[] = array( 'key' => 'tracking', 'label' => 'Tracking id', 'type' => 'text', 'default' => '' );
	}
	return $schema;
}, 10, 2 );
```

### `wee_builder_element_defaults`

`apply_filters( 'wee_builder_element_defaults', array $defaults, string $type, Element $element )`

Change the content defaults (new nodes and missing keys).

```php
add_filter( 'wee_builder_element_defaults', function ( $defaults, $type ) {
	if ( 'heading' === $type ) {
		$defaults['text'] = __( 'Our services', 'acme' );
	}
	return $defaults;
}, 10, 2 );
```

## Complete example

`class-acme-badge-element.php` (the same file is used by Wee-Builder's own
test suite, `tests/fixtures/third-party/acme-badge.php`):

```php
<?php
defined( 'ABSPATH' ) || exit;

/**
 * "Acme Badge": a short label with a colour and an optional link.
 */
final class Acme_Badge_Element extends \WeeBuilder\Elements\Element {

	public function type(): string {
		return 'acme-badge';
	}

	public function label(): string {
		return __( 'Badge', 'acme-badge' );
	}

	public function category(): string {
		return 'basic';
	}

	public function icon(): string {
		return 'icon';
	}

	public function schema(): array {
		return array(
			array(
				'key'     => 'label',
				'label'   => __( 'Label', 'acme-badge' ),
				'type'    => 'text',
				'default' => __( 'New', 'acme-badge' ),
			),
			array(
				'key'     => 'tone',
				'label'   => __( 'Tone', 'acme-badge' ),
				'type'    => 'select',
				'options' => array(
					'info'    => __( 'Info', 'acme-badge' ),
					'success' => __( 'Success', 'acme-badge' ),
				),
				'default' => 'info',
			),
			array(
				'key'     => 'color',
				'label'   => __( 'Colour', 'acme-badge' ),
				'type'    => 'color',
				'default' => 'var(--wee-color-primary)',
			),
			array(
				'key'     => 'link',
				'label'   => __( 'Link', 'acme-badge' ),
				'type'    => 'link',
				'default' => array(
					'url'    => '',
					'target' => '',
					'rel'    => '',
				),
			),
		);
	}

	public function style_groups(): array {
		return array( 'spacing', 'typography', 'border' );
	}

	public function computed_style( array $node ): array {
		$color = $this->string( $node, 'color' );

		return '' !== $color ? array( 'desktop' => array( 'backgroundColor' => $color ) ) : array();
	}

	public function render( array $node, string $children_html ): string {
		$tone  = 'success' === $this->string( $node, 'tone' ) ? 'success' : 'info';
		$label = esc_html( $this->string( $node, 'label' ) );
		$link  = \WeeBuilder\Support\Markup::link_attributes( $this->content( $node, 'link' ) );

		if ( '' !== $link ) {
			$label = '<a' . $link . '>' . $label . '</a>';
		}

		return '<span class="acme-badge acme-badge--' . $tone . '">' . $label . '</span>';
	}
}

wee_builder_register_element( Acme_Badge_Element::class );
```

The badge appears in the Elements panel under "Basic" with its own Content
fields (Label, Tone, Colour with the global colour swatches, Link) and the
Spacing, Typography and Border style groups; it renders on the canvas and the
front end like any core element.

## Templates REST API

Saved sections and pages live in the private post type `wee_template`
(title, meta `_wee_data` with the tree, meta `_wee_template_kind` =
`section` or `page`). Use the REST routes (cookie auth with an `X-WP-Nonce`
header, like the rest of `wee-builder/v1`):

| Route | Permission | Body | Response |
| --- | --- | --- | --- |
| `GET /wee-builder/v1/templates` | templates capability | | `{ templates: [summary], starters: [summary + tree] }` |
| `GET /wee-builder/v1/templates/<id>` | templates capability | | `{ template: summary + tree }` |
| `POST /wee-builder/v1/templates` | templates capability | `{ title, kind, tree }` | `201 { template: summary + tree }` |
| `DELETE /wee-builder/v1/templates/<id>` | templates capability and `delete_post` on the template | | `{ deleted: true, id }` |

The templates capability is `edit_pages` by default (editors and
administrators; authors and contributors get 403 and the editor hides the
Templates sub-tab and "Save as template"). Change it with the
`wee_builder_templates_cap` filter; an empty or non-string value falls back
to `edit_pages`:

```php
// Let authors use the library too.
add_filter( 'wee_builder_templates_cap', fn() => 'edit_posts' );

// Administrators only.
add_filter( 'wee_builder_templates_cap', fn() => 'manage_options' );
```

The editor config carries `templates: { canUse }` for the current user
(`WeeBuilder\Rest\TemplatesController::can_use()`); the REST routes check
again on every request.

`summary` = `{ id, title, kind, date, source ('saved'|'starter'), canDelete,
preview }`, where `preview` lists the element types inside (first 8, each
once). The list carries no trees for saved templates; read one with
`GET /templates/<id>`. Starters are read-only (`id` = `starter-<slug>`).

Rules:

- `title` is plain text (max 120 characters) and required (400 otherwise).
- `kind` is `section` (default: only the FIRST root container is kept) or
  `page` (every root container is kept).
- `tree` is `{ version: 1, root: [ container, ... ] }` and goes through the
  same sanitizer as pages: unknown types, wrong nesting and invalid values are
  dropped or reset. A tree without a container is refused (400). Bodies over
  2 MB are refused (413).
- Node ids are regenerated when a template is saved, and the editor gives
  the nodes fresh ids on every insert, so inserting a template twice never
  duplicates ids.
- Unknown ids and posts of other types answer 404. Deleting is permanent.

Example (browser console in the editor, where `wp.apiFetch` sends the nonce):

```js
wp.apiFetch( {
	path: '/wee-builder/v1/templates',
	method: 'POST',
	data: { title: 'Promo band', kind: 'section', tree: { version: 1, root: [ { type: 'container', children: [ { type: 'column', children: [ { type: 'heading', content: { text: 'Hello' } } ] } ] } ] } },
} ).then( ( r ) => console.log( r.template.id ) );
```

### Starter JSON format

Bundled starters are files in `assets/starters/<slug>.json`, listed by
`WeeBuilder\Templates\Starters::labels()` (slug => translated title, in
display order):

```json
{
	"version": 1,
	"kind": "section",
	"title": "Hero",
	"root": [
		{
			"type": "container",
			"content": { "tag": "section" },
			"style": { "desktop": { "backgroundColor": "#f4f6fb" } },
			"children": [
				{
					"type": "column",
					"content": { "width": "1_1" },
					"children": [
						{ "type": "heading", "content": { "text": "Build pages your visitors love", "level": "1" } },
						{ "type": "image", "content": { "image": { "id": 0, "url": "{{assets}}/starters/images/card-1.svg", "alt": "" } } }
					]
				}
			]
		}
	]
}
```

- Nodes need no `id` (the sanitizer assigns them).
- `content` only needs the keys you set; the rest get the element defaults.
  `style` uses the same per-device shape as the Style tab.
- `{{assets}}` is replaced by the plugin's `assets` URL (bundled images).
- The file's `title` is a fallback; the editor shows the translated label.
- `tests/Templates/StartersTest.php` checks that every node, content key and
  style value of every starter survives the sanitizer unchanged; add your
  file to `Starters::labels()` and the test's list.

## Uninstall

Deleting the plugin (Plugins screen) runs `uninstall.php`: it removes the
`wee_builder_global_styles` and `wee_builder_global_styles_prev` options
and every `wee_template` post (on every site of a multisite network). Pages built
with Wee-Builder are left as they are (their content keeps the rendered HTML).

## Other hooks

- `wee_builder_loaded` (action): Wee-Builder Core has booted.
- `wee_builder_tier` (filter): `free` or `pro` (used by the Pro add-on).
