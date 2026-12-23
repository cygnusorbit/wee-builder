=== Wee-Builder ===
Contributors: cygnusorbit
Requires at least: 7.0
Tested up to: 7.0
Requires PHP: 8.1
Stable tag: 1.0.7
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

A free visual page builder for WordPress, part of the WeellooW family.

== Description ==

A free visual page builder for WordPress, part of the WeellooW family.

Wee-Builder is part of the WeellooW family: WeellooW (theme), Wee-Builder (builder), Wee-Builder Pro, Wee-Core and Wee-White-Label.

== Installation ==

1. Upload the plugin folder to `/wp-content/plugins/`.
2. Activate it in the WordPress admin.

== Changelog ==

= 1.0.7 =
* Test fixture: the hierarchy cases list the Checklist and Content Boxes elements (they take no children).
* The document tree nests 14 levels (was 12), so a cloned page keeps deeply nested boxes; existing documents are unchanged.
* Text settings have an Overflow wrap option (normal, break-word, anywhere), so long unbroken lines wrap inside their box.
* WeellooW shares its menu icon with the Wee Branding menu (`Shell::menu_icon()`).
* The sidebar under WeellooW lists only the main screens; Demos, Off Canvas, Clone Engine, Icons, Forms, Form Entries, Sliders, Library, AI & MCP, Extras and the two wizards open from the admin header (filter `wee_builder_admin_sidebar_hidden`).
* Navigation drop-down links take the theme text colour by default (they were a fixed dark grey on a dark panel).

= 1.0.6 =
* Editing a page's Single template from the admin bar now previews that page, not the newest blog post.
* The Edit with Wee-Builder links on the post lists and the edit screen go through the new wee_builder_entry_url filter.
* New Checklist and Content Boxes elements.
* Icon element renders Font Awesome Free icons (solid, regular and brands), loaded on demand.
* Google Font imports from every stylesheet chunk are moved to the top, so fonts load reliably.
* Admin header matches Avada: four top menus with dropdowns and a thin sub-bar (version, Registered, content screens).
* Default editor setting and Pull-out reveal.

= 1.0.5 =
* Internal: automated tests and shared fixtures brought up to date with the scrolling slider row, icon variant, Posts Grid card settings and gallery options. No change for visitors.

= 1.0.4 =
* Version aligned with the rest of the WeellooW family.

= 1.0.3 =
* Container: Scrolling slider row toggle, with an Active slide style state (Style tab, state menu) for the card in view.
* Page Options: Avada-style tabs, Add Page entry button and cleaner empty-canvas button.
* Editor: logo upload and removal fixes.

= 1.0.2 =
* Icon element: new Style variant (outline, solid, duotone) and a Duotone tint colour.
* Nav Menu: plain links take their padding from the Nav padding setting.
* Gallery: own lightbox with title and caption, bulk upload, clear all.
* Settings panel: first-row spacing and row padding tidied.
* Release: backup files (.bak) are never packed into a zip.

= 1.0.1 =
* Builder elements wiring

= 1.0.0 =
* First Version.
* Visual page builder with its own JSON document tree and full-screen editor (no Gutenberg dependency), rendered server-side in PHP.
* Structure: Container > Column > Element, with layout presets and responsive columns.
* Elements: Container, Column, Box, Heading, Text, Button, Image, Image Box, Icon, Icon Box, Spacer, Divider, Counter, Tabs, Accordion, Nav Menu, Search, Site Logo, Social Icons and Posts Grid (with pagination).
* Editor: drag and drop, direct manipulation on the canvas, undo and redo, copy and paste (Safari included), link dialog, toolbar and per-device settings.
* Global styles with undo and redo, document settings and a templates library with starter templates.
* Dynamic bindings (`advanced.dynamic`) and the `wee_builder_render_node` and `wee_builder_dynamic_tags` hooks for add-ons.
* Gutenberg-to-Wee-Builder content converter for legacy posts.
* Post lock so two users cannot edit the same document at once.
* REST API for documents, rendering, templates, global styles and document settings.
* Security: sanitised document tree, safe URL handling, KSES fallback and capability checks on every REST route.
* Feature gate that unlocks Pro features when Wee-Builder Pro is active.
* Frontend::embed() for rendering a document inside other templates.
* Version guard: shows a notice instead of a fatal error on PHP below 8.1 or WordPress below 7.0.
* Free zip build script with a Pro-code guard, Jest and PHPUnit suites, and a GitHub Actions workflow.
