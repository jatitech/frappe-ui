---
'frappe-ui': patch
---

Tag, Password, Breadcrumbs, MobileNavItem, SidebarItem and SidebarRailItem:
their native buttons now render through `@ui-sdk/vue`, so an agent can find and
press them. Each element gets a `data-slot="button"` attribute, unless the
component already sets its own `data-slot`. Props, classes and events are
unchanged.
