=== Wee-Builder ===
Contributors: cygnusorbit
Requires at least: 7.0
Tested up to: 7.0
Requires PHP: 8.1
Stable tag: 1.0.10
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

= 1.0.10 =
* Avada content boxes holding only text convert to a Text element.
* Converted Avada columns take the site's own Column Margins setting.
* Converted Avada sections keep the title, paragraph and column side spacing.
* Converted Avada buttons keep the button font; footnotes keep their size and colour.
* Test fixtures cover the new container, button, checklist and content box options.
* Converted Avada toggles use the plain list style with heading-font titles.
* Converted Avada text keeps paragraph breaks, and shortcodes in text keep working.
* Centred Avada buttons and icons are centred, and buttons use the Avada button font.
* Converted Avada titles that show the page title no longer keep the placeholder text.
* Menu drop-down text aligns left; underline menus have an active colour and drop-down link padding.
* Converted Avada rows stay full width; menus keep their font, centring and dropdown arrows.
* Checklist and Content Boxes take an icon colour; Content Boxes can outline icons. Gradient-only Avada sections and grey footnotes convert.
* Checklist icons follow the theme primary colour; converted content boxes without an icon no longer get a star.
* The Avada converter turns a typed WPML selector shortcode into a Language Switcher.
* Converted Avada sections keep side space on phones and tablets.
* Fixed: a full-background container could be wider than the screen.
* The Avada converter carries card column spacing; theme link underlines no longer reach buttons.
* The Avada converter carries the button icon side.
* The Avada converter keeps card columns (border, corners, shadow, width); Button has a new Icon position setting.
* The Avada converter keeps gradient overlays, centred menus and menu underlines; full-background containers keep their columns at site width.
* Container width has a new choice: full-width background with boxed content.
* The Avada converter gives default-colour buttons the global button style.
* Fixed: converted Avada documents shared element ids, so page styles could override header styles.
* The Avada converter keeps the width of columns set as a percentage.
* The Avada converter maps menus, social links and the WPML language selector.
* New abilities convert an Avada page where it is, keeping its address and shortcodes, and undo it.
* Avada converter also carries over accordions and toggles, icons, pricing tables, blog, portfolio, FAQ, search and image groups (patch 1253).
* With another theme active the admin menu is named Wee Builder, the header shows Extras in place of the Options menu, and the old Design Tokens address opens the dashboard (patch 1500).
* Admin header keeps Layouts highlighted on Layout Sections (patch 1209).
* Exit in the editor no longer opens an error page for content types without a WordPress list (patch 1232).
* Logo at the top left of the builder, before Exit; white label replaces it (patch 1233).
* Admin header can stay on edit screens that belong to a WeellooW screen (patch 1235).
* Sliders in the header opens a dropdown: Sliders, Slides, Export / Import Sliders (patch 1239).
* Exit is a labelled button; on phones the top bar keeps the logo and hides device preview, title, Library, Search and shortcuts (patch 1234).
* Layout Sections opens under the Layouts tab (patch 1210).
* The Layouts tab has a drop down with Layout Builder and Layout Section Builder (patch 1214).
* Header drop downs match the measured size and colours (patch 1215).
* Drop down descriptions stay on one line (patch 1216).
* Admin: Templates, Studio and Theme Builder keep a right margin on wide screens (patch 1207).

= 1.0.9 =
* Editor: the section ruler now starts at the top of the canvas, without the empty strip above it.
* Continuous integration starts its test site again, so the PHPUnit tests run after each push.
* Google Fonts: pages now load the bold face and the other weights they use. Before, only the regular face was requested for most families, so bold text was drawn from it.

= 1.0.8 =
* Library: every saved template has an Export button that downloads it as a JSON file, and Import template (in the Library header) adds such a file as a saved template, with a notice when this site lacks some of its elements (patch 1198).
* Library: on screens up to 600 px wide the tabs sit on their own row, so the header buttons stay on screen (patch 1199).
* New ability `wee-builder/convert-avada` (POST, stores nothing): converts Avada (Fusion Builder) page content into a Wee-Builder tree and lists everything that has no counterpart; the image url is read from the element's text, as Avada keeps it, and Content Boxes are converted to the `content-boxes` element with layout, columns, icon size and link text (patches 1195, 1196, 1197).
* The Google Fonts @import and the custom-font @font-face use font-display from the filter `wee_builder_font_display` (default swap) (patch 1194).
* The Standard Fonts list of the font pickers is one file, `assets/standard-fonts.json`, read by the editor and by PHP (`GoogleFonts::standard()`); Options uses it too (patch 1192).
* Links to a page of the site (`/about`) go through the filter `wee_builder_local_url`, and so do the page links of Posts Grid, so an add-on can keep them inside a demo (patch 1185).
* Settings panel: a Save as default button at the bottom saves the open element's settings as the starting values of every new element of that type (site-wide, needs edit_theme_options), and a small dot marks every section and tab that differs from the saved default (or the built-in default) (patch 1180).
* Admin shell: Templates, Studio and Theme Builder wraps start at the same x and width as the header (22 px offset, 1100 px max) (patch 1178).
* System Status and the admin shell: below 782 px the cards use 22.4 px padding, the two notices stack and the heading is 22.4 px (patch 1177).
* Admin header links, version label and sub-bar icons use the Avada spacing and type sizes (22 px between items, 14.4 px links, 17 px icons).
* Admin screens use the Avada dashboard font (Noto Sans 400 and 700, loaded from Google Fonts like Avada does).
* System Status follows the Avada layout: heading card with Get System Report and Copy For Support, version card, WordPress Environment, Server Environment and Active Plugins cards.
* Admin header and screens are 1100 px wide like the Avada dashboard (Options stays full width); the sub-bar row is 81 px high and cards sit 27 px apart.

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
