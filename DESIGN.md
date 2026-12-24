# SquidFlag — Design System & Frontend Implementation Specification

> **This document is the single source of truth for SquidFlag's visual identity, design principles, interaction patterns, and frontend implementation standards.**
>
> Read this document before designing, implementing, modifying, or reviewing any dashboard UI.
>
> Every screen must follow the same design language. Design decisions must be intentional, consistent, and grounded in the actual product.
>
> A successful build does not mean a screen is finished. Every implemented screen must be visually inspected in an actual browser.

---

# 1. Product Identity & Design Philosophy

## 1.1 Product

SquidFlag is a self-hosted feature flag management platform.

It provides developers and engineering teams with tools to manage feature flags, configure targeting rules, manage environments, publish configurations, and evaluate flags through SDKs.

The product is intended for:

- Individual developers.
- Small and medium engineering teams.
- Platform and DevOps engineers.
- Teams that need control over their feature-flag infrastructure.

SquidFlag must feel like a serious, mature developer product — not a generic administration template or an AI-generated SaaS dashboard.

## 1.2 Design Principles

### Clarity over decoration

Every visual element must communicate information, establish hierarchy, or provide an interaction.

Do not add decoration to fill empty space.

### Restraint over visual noise

A polished interface does not need to make every element visually prominent.

Use contrast, typography, spacing, and alignment to establish hierarchy. Reserve strong visual treatments for elements that genuinely deserve attention.

### Developer experience first

Prioritize technical readability, precise labels, information density, predictable interactions, and efficient workflows.

### Strong information hierarchy

Users should immediately understand:

- Which organization they are working in.
- Which project they are viewing.
- Which environment is selected.
- Which feature flag they are configuring.
- Whether their changes are saved or published.
- What action is available next.

### Consistency

A button, input, dropdown, table, status indicator, or dialog must look and behave consistently throughout the application.

### Progressive disclosure

Show important information immediately. Reveal advanced configuration only when needed.

Do not overwhelm users with every possible detail at once.

### Honest interface

Never display controls for operations the backend does not support.

Never simulate successful operations.

Never use placeholder functionality that looks operational.

### Intentional simplicity

Minimalism does not mean removing useful information or making everything small.

It means removing unnecessary visual complexity while preserving clarity, functionality, and personality.

## 1.3 Visual Direction

The intended visual quality draws inspiration from:

- Linear — typography, hierarchy, spacing, and restrained interface design.
- Vercel — developer-oriented product design and technical clarity.
- LaunchDarkly — feature-flag management patterns and workflows.

These are references for quality and design thinking, not templates to copy.

SquidFlag must develop its own recognizable visual identity.

The result should feel:

- Clean.
- Calm.
- Spacious.
- Precise.
- Professional.
- Modern.
- Technically sophisticated.
- Consistent.

The interface should feel designed rather than assembled from default component-library examples.

---

# 2. Functional Truth & Product Constraints

This section is mandatory reading before designing any feature.

## 2.1 Sources of Truth

There are two separate sources of truth.

**Product intent:**

`.claude/plans/pasted-content-id-be2b-we-are-enchanted-whale.md`

This describes the intended product experience and UX requirements.

**Actual functionality:**

The existing source code, API contracts, Zod schemas, backend controllers, services, guards, and tests.

These determine what the application currently supports.

When a proposed UX feature is not supported by the implementation:

1. Inspect the relevant backend implementation.
2. Determine whether the capability exists.
3. Design only the supported functionality.
4. Document missing capabilities as limitations rather than pretending they exist.

The backend implementation takes precedence over assumptions made from product plans.

## 2.2 Product Hierarchy

The fundamental hierarchy is:

Organization → Project → Environment → Feature Flag

Navigation and page context must consistently communicate this hierarchy.

## 2.3 MVP Constraints

The following constraints must be respected:

- Boolean feature flags are the MVP flag type.
- Only operators supported by the existing backend may be presented.
- Do not invent additional targeting operators.
- Draft configuration and published configuration are separate concepts.
- Publishing activates a snapshot; it is not equivalent to simply saving a form.
- SDK secrets are displayed only when created or rotated.
- There is no global search in the MVP.
- Do not design an activity or audit-log screen unless the required read API exists.
- Do not invent member invitation functionality.
- Do not expose settings that have no corresponding backend implementation.
- API URL is runtime configuration, not a normal user-editable account preference.

Before implementing any operation, inspect its actual API contract.

## 2.4 Feature Availability

Every UI operation must belong to one of these categories:

| Category            | Meaning                                           |
| ------------------- | ------------------------------------------------- |
| Supported           | Implemented and available through the current API |
| Partially supported | Some required operations exist, others do not     |
| Planned             | Defined in product plans but not implemented      |
| Unsupported         | No implementation exists                          |

Only supported operations should be presented as working functionality.

Partially supported features must clearly communicate their limitations.

Planned and unsupported features must not appear as operational controls.

---

# 3. Visual Foundations & Design Tokens

All visual styles must use centralized design tokens.

Do not introduce arbitrary colors, spacing values, radii, or shadows without a clear design reason.

When a token changes, update this document and the actual implementation.

## 3.1 Color Palette

The initial palette:

| Token              | Light     | Dark      |
| ------------------ | --------- | --------- |
| Background         | `#F9FAFC` | `#111827` |
| Surface            | `#FFFFFF` | `#18181B` |
| Primary            | `#3B82F6` | `#60A5FA` |
| Primary foreground | `#FFFFFF` | `#FFFFFF` |
| Text primary       | `#111827` | `#F9FAFC` |
| Text secondary     | `#6B7280` | `#9CA3AF` |
| Border             | `#D1D5DB` | `#3F424D` |
| Muted              | `#F3F4F6` | `#27272A` |
| Success            | `#10B981` | `#34D399` |
| Warning            | `#F59E0B` | `#FBBF24` |
| Error              | `#EF4444` | `#F87171` |

These are starting values, not permission to ignore contrast testing.

The final implementation must verify contrast ratios in both themes.

### Color rules

- Use semantic design tokens instead of hardcoded colors.
- Keep related shades within a coherent hue family.
- Avoid introducing slightly different shades of the same color without a clear purpose.
- Do not use opacity as a substitute for proper color selection.
- Avoid excessively faded text and controls.
- Maintain sufficient contrast for secondary and disabled content.
- Use accent colors selectively.
- Do not make every interactive element blue.
- Do not use color alone to communicate state.

Color should establish meaning and hierarchy, not decorate the interface.

## 3.2 Semantic Colors

Use semantic tokens rather than assigning meaning directly to arbitrary colors.

Examples:

- Success: published, completed, healthy.
- Warning: pending, draft, expiring.
- Error: failed, revoked, invalid.
- Neutral: inactive, unavailable, informational.
- Primary: selected navigation, primary actions, links.

A status must remain understandable without relying exclusively on its color.

## 3.3 Typography

Use:

- **Geist Sans** for general UI.
- **Geist Mono** for technical identifiers, keys, code, and configuration values.

Font variables:

```css
var(--font-geist-sans)
var(--font-geist-mono)
```

Do not unnecessarily mix multiple sans-serif font families.

Use one consistent primary UI typeface across the application. Avoid introducing additional fonts without a clear, documented design reason.

### Type scale

| Token | Size     | Typical usage                 |
| ----- | -------- | ----------------------------- |
| xs    | 0.75rem  | Metadata, compact helper text |
| sm    | 0.875rem | Secondary text, labels        |
| base  | 1rem     | Standard body text            |
| lg    | 1.125rem | Supporting text               |
| xl    | 1.25rem  | Section headings              |
| 2xl   | 1.5rem   | Page section titles           |
| 3xl   | 1.875rem | Major page headings           |

### Typography rules

- Establish hierarchy through size, weight, line height, and spacing.
- Do not make every heading bold.
- Avoid excessively tight letter spacing.
- Avoid negative letter spacing unless a specific large-heading treatment genuinely benefits from it.
- Do not compress text to make the interface appear more sophisticated.
- Use comfortable line heights.
- Avoid thin, low-contrast, or unnecessarily small text.
- Do not use uppercase subtitles as a generic visual treatment.
- Avoid excessive italic text.
- Do not use decorative serif fonts as a default UI typeface.
- Avoid excessive monospace typography.
- Reserve Geist Mono for information that benefits from a technical appearance.
- Use consistent font weights across equivalent components.

### Monospace rules

Appropriate uses:

- Flag keys.
- SDK keys and identifiers.
- Environment IDs.
- Configuration values.
- Code snippets.
- Technical output.

Do not use monospace for ordinary navigation labels, descriptions, headings, or every metadata field.

Do not force slashed-zero styling across the entire application. Use a readable font configuration appropriate to the displayed content.

## 3.4 Spacing

Use a consistent 4px-based spacing system.

Preferred spacing values:

`4, 8, 12, 16, 24, 32, 40, 48, 64px`

Common usage:

| Spacing | Purpose                    |
| ------- | -------------------------- |
| 4–8px   | Tightly related elements   |
| 12–16px | Component internal spacing |
| 16–24px | Related component groups   |
| 24–32px | Page sections              |
| 40–64px | Major layout separation    |

### Spacing rules

- Give unrelated content groups enough separation.
- Keep related elements visually connected.
- Maintain consistent vertical rhythm.
- Avoid compressing headings, descriptions, forms, and buttons together.
- Avoid excessive whitespace that makes the interface inefficient.
- Do not use arbitrary spacing values without a clear reason.
- Prefer consistent alignment and spacing over decorative separators.
- Do not add spacing merely to make a page look larger.

A page should breathe without wasting space.

## 3.5 Radius

Use a restrained radius system:

- Small controls: 6px.
- Inputs and buttons: 8px.
- Cards and larger surfaces: 10–12px.
- Dialogs: 12px.

Do not use excessively rounded containers throughout the dashboard.

Avoid exaggerated pill shapes and squircle-like containers unless a component's actual purpose requires them.

## 3.6 Borders & Surfaces

Borders should communicate structure, grouping, or interaction.

Rules:

- Use borders when they improve separation or orientation.
- Do not wrap every section in a bordered container.
- Avoid nested bordered containers.
- Avoid unnecessary divider lines between every element.
- Prefer spacing and background contrast when they provide sufficient separation.
- Keep borders subtle and consistent.
- Avoid multiple overlapping outlines around a single component.

Not every piece of information needs its own card.

## 3.7 Shadows

Use shadows sparingly.

- Small shadow: floating controls and subtle elevation.
- Medium shadow: dropdowns and popovers.
- Large shadow: dialogs.

When a shadow is applied to a colored surface, use a subtle tint consistent with the surface where appropriate.

Avoid generic dark shadows on every component.

Most dashboard surfaces should rely on background contrast and restrained borders rather than shadows.

## 3.8 Motion

Motion is part of the interaction design system, not decoration. It must explain a state change, preserve spatial context, provide feedback, or make an interaction feel more direct.

Use motion to communicate:

- State changes and selection.
- Opening, closing, expansion, and collapse.
- Loading and completion.
- Navigation and step progression.
- Feedback, validation, and errors.
- Changes in hierarchy, focus, or spatial position.
- Direct manipulation such as dragging, swiping, and reordering.

### Timing and easing

Use these as starting points, not rigid values:

| Motion | Starting duration | Guidance |
| --- | ---: | --- |
| Press / hover feedback | 100–150ms | Immediate and subtle |
| Small state change | 150–200ms | Fast, readable |
| Popover / menu | 150–200ms | Short travel, clear origin |
| Layout change | 180–260ms | Smoothly preserve spatial context |
| Dialog / sheet | 200–300ms | Follow the direction of the interaction |
| Large page transition | 250–350ms | Use only when it improves orientation |

- Use a fast, decisive easing for ordinary controls. A button should respond immediately rather than feel delayed.
- Use spring-based motion for direct manipulation, dragging, snapping, and interactions where momentum matters.
- Tune spring stiffness and damping to the component. Avoid a generic spring that makes every element bounce.
- Gestures must remain interruptible. A new pointer, keyboard, or navigation action must not have to wait for an old animation to finish.
- Do not use one fixed transition for every interaction.
- Avoid abrupt, mechanical transitions and exaggerated bounce.
- Avoid scaling elements from zero. Use a subtle scale-in beginning around `0.97` when scale is appropriate.
- Pressed buttons may scale to approximately `0.97` with a quick, responsive easing. Do not apply this to every clickable surface if it makes the interface feel unstable.
- Prefer `transform` and `opacity` for lightweight motion. Do not animate `top`, `left`, `width`, or `height` frame-by-frame when a transform, layout animation, or size interpolation can achieve the same result.
- Avoid animations that cause unintended layout shifts.
- Keep motion smooth under realistic application load and target the display's refresh rate. Do not treat 24fps as an acceptable target for interactive UI.
- Respect `prefers-reduced-motion`. Replace nonessential movement with immediate state changes or restrained opacity changes.

### Theme changes

Theme switching must not trigger a cascade of unrelated transitions.

- Prevent ordinary component transitions from running simultaneously during a theme change.
- If a theme-reveal effect is implemented, animate only the dedicated reveal layer; update the actual theme immediately underneath it.
- A circular wipe may originate at the theme toggle and expand like ink to reveal the new theme. Keep it brief, performant, and optional.
- Provide an instant theme-switch fallback when View Transitions or the required browser APIs are unavailable.
- Never delay theme application in a way that causes a flash of the wrong theme.
- Reduced-motion mode must switch themes without the wipe.

### Layout and gesture motion

- Prefer transform-based movement for lifted, dragged, or repositioned elements.
- When an item is dragged, lift it subtly, increase its shadow, and allow surrounding items to make room. Do not distort the surrounding layout.
- Use spring motion for snapping after a drag. If a carousel is dragged beyond its bounds, apply restrained rubber-band resistance and return it naturally.
- Use directional slide transitions for stepper progress. Do not use a generic cross-fade when the direction of progression is meaningful.
- Accordions and collapsible content must animate their size smoothly. Do not rely on `height: auto` transitions without a supported size-interpolation strategy and fallback.
- Deleting a row may collapse its space so the list closes the gap, but preserve a clear undo opportunity when the operation is reversible.
- Never let animation delay access to content or block keyboard interaction.

Do not add animations simply because an element can animate. Every motion pattern must have a clear purpose and a reduced-motion behavior.

## 3.9 Responsive Viewport Behavior

For full-height application layouts, prefer dynamic viewport units such as `100svh` where appropriate.

Consider mobile browser chrome and changing viewport dimensions.

Avoid relying blindly on `100vh` when it produces inaccessible or clipped content on mobile devices.

Do not force the entire page into a fixed viewport if its content needs to scroll.


### 3.8.1 Motion Pattern Library

The following patterns are available design techniques. They are not a checklist to apply to every page. Select only the patterns that reinforce the task, information hierarchy, or feedback.

| Pattern | Intended behavior | Appropriate use |
| --- | --- | --- |
| Dark-mode wipe | New theme reveals outward from the theme toggle, like ink spreading | Theme switching, only when supported and reduced-motion safe |
| Number odometer | Individual digits roll into their new values instead of abruptly swapping | Meaningful changing counts or numeric summaries |
| Text-to-code / text scramble | Characters briefly scramble and resolve into the final text | A rare, deliberate headline or mode transition; never ordinary labels |
| Drag lift | Dragged item lifts, gains a stronger shadow, and nearby items make room | Reordering or drag-and-drop lists |
| Avatar fan-out | Overlapping avatars spread apart on hover or focus | Compact member/avatar groups where identities are otherwise obscured |
| Toast stack | Notifications compress into a stack and expand when inspected | Multiple concurrent notifications |
| Swipe actions | A row moves to reveal actions that follow and stretch into place | Mobile list rows with a small number of clear actions |
| Checkmark draw | Completion circle closes and the check draws into place | Confirmed success or completed tasks |
| Carousel depth | Center item stays sharp while adjacent items become smaller and subtly softer | A real carousel where neighboring items remain useful context |
| Delete collapse | Removed row folds away and the list closes the gap | Confirmed deletion or reversible removal |
| Arrow relay | An arrow or directional indicator moves through a short sequence | Navigation, submit, or progression feedback |
| Letter roll | Letters roll into a new value | Short, meaningful text changes; not static body copy |
| Square fill | A square fills to communicate selection or completion | Checkbox-like or compact selection feedback |
| Tracing outline | An outline draws around a target | Focus, selection, or a brief guided emphasis |
| Lift and tilt | A surface lifts and tilts slightly under direct pointer interaction | Interactive cards where depth clarifies direct manipulation; avoid on dense data tables |
| Closing brackets | Brackets move together to indicate a completed or closed state | Code-oriented controls or compact completion feedback |
| Button to send | A button changes shape/state into a sending or sent indicator | Submission controls with a real pending/success lifecycle |
| Selection hop | Selection indicator moves between adjacent options | Tabs, segmented controls, or compact selectors |
| Plus to cross | Plus icon rotates/transforms into a close icon | Expandable create/add controls |
| Pen underline | An underline draws beneath a selected label or link | Small emphasis on a selected or active text control |
| Cursor ring | A subtle ring follows or marks pointer focus | Optional guided interactions; never replace native cursor or keyboard focus |

Pattern-specific rules:

- Keep the final text available to assistive technology. Scramble and letter animations must not make content unreadable to screen readers.
- Do not animate live numeric values so aggressively that they become difficult to compare. Use tabular numerals where values update.
- Carousel blur must remain subtle; adjacent items must still be identifiable and accessible.
- Hover-driven patterns must also work on keyboard focus and must not be required to reveal essential actions.
- Drag and swipe patterns must have an equivalent accessible control, such as move buttons or a visible action menu.
- Never use animation to imply that an operation succeeded before the API confirms it.


---

# 4. Anti-Slop Design Principles

This section defines visual and content patterns that commonly make AI-generated interfaces feel generic, overdesigned, cramped, or artificial.

These rules apply to all new UI and redesign work.

They are not absolute bans. A pattern may be used when there is a concrete functional or visual reason.

The default should always be restraint.

## 4.1 Avoid Generic Visual Decoration

Do not add:

- Decorative gradients without a product-specific purpose.
- Unnecessary glassmorphism.
- Random background shapes.
- Dithering or noise textures used only for decoration.
- Decorative ASCII art.
- Unnecessary illustrations.
- Fake charts and statistics.
- Excessive floating elements.
- Random highlights and glow effects.
- Unnecessary visual effects behind ordinary forms.

Visual effects must support the product's identity or communicate meaningful information.

## 4.2 Avoid Excessive UI Detail

Do not make every screen look like a complex design showcase.

Avoid:

- Too many nested containers.
- Too many small labels.
- Excessive metadata.
- Multiple competing visual hierarchies.
- Too many badges and pills.
- Unnecessary status indicators.
- Excessive icons.
- Overly detailed diagrams.
- Decorative technical details that do not help the user.

Show the information users need to complete their task.

Hide secondary details until they become relevant.

## 4.3 Avoid Excessive Borders and Alignment Lines

Do not use borders and dividers as the default method of separating content.

Prefer:

- Whitespace.
- Consistent alignment.
- Typography.
- Subtle background differences.
- Logical grouping.

Use fewer alignment lines and separators.

A divider should exist because it clarifies a relationship or separates genuinely distinct sections.

## 4.4 Avoid Excessive Badges and Pills

Badges are attention-grabbing.

Use them for meaningful statuses and categories only.

Do not turn:

- Every metadata value into a badge.
- Every navigation item into a pill.
- Every heading into a label.
- Ordinary text into a colored tag.

Keep badges compact and restrained.

## 4.5 Avoid Typography Tricks

Do not use visual typography tricks as a substitute for a strong hierarchy.

Avoid:

- Excessive negative kerning.
- Excessive italics.
- Decorative serif fonts without a clear identity reason.
- Excessive uppercase text.
- Excessive monospace text.
- Very small, thin, low-contrast text.
- Unnecessary letter spacing.
- Decorative quotation marks or typography effects that reduce readability.

Typography should feel intentional, readable, and consistent.

## 4.6 Avoid Verbose Interface Copy

UI copy must be concise and useful.

Avoid:

- Redundant descriptions.
- Repeating information already visible in the interface.
- Long explanations inside ordinary forms.
- Generic marketing language inside developer workflows.
- Unnecessary urgency.
- Fake personalization.
- Repeated section descriptions.
- Unnecessary breadcrumbs or technical labels.

Use urgency only when an action genuinely requires immediate attention.

Prefer direct, understandable language.

Every sentence should help the user understand something or do something.

## 4.7 Avoid Unnecessary Numbering and Eyebrows

Do not automatically number sections.

Avoid decorative section numbering such as:

`01 — GENERAL SETTINGS`

unless the interface represents a real sequence or ordered workflow.

Avoid eyebrow labels above every heading.

A small uppercase label is appropriate only when it adds meaningful context.

Do not add decorative subtitles just to fill the space above a heading.

## 4.8 Avoid Excessive Cards and Containers

Do not put every section inside a card.

Use cards only when content represents a distinct information group or independent surface.

Avoid:

- Cards inside cards.
- Borders around every field group.
- Multiple background surfaces with almost identical colors.
- Containers that exist only to add visual complexity.
- Excessive corner rounding.

The page itself should provide the primary structure.

## 4.9 Avoid Unnecessary Gradients and Color Opacity

Gradients are not the default background treatment.

Avoid gradients on:

- Every page background.
- Every primary button.
- Every card.
- Ordinary forms.
- Navigation surfaces.

If a gradient is genuinely appropriate, it must be subtle, intentional, and consistent with the design system.

Do not create hierarchy by stacking many nearly identical opacity values.

Use a deliberate color palette with coherent shades.

## 4.10 Avoid Excessive Breadcrumbs

Breadcrumbs should communicate useful location context.

Do not add technical breadcrumbs inside every component or section.

Do not repeat hierarchy that is already obvious from the page navigation.

Use breadcrumbs only when they improve orientation.

## 4.11 Avoid Decorative Highlights

Highlights should reinforce meaningful content.

Do not make random words, borders, icons, or card edges glow or stand out without a reason.

Visual emphasis must follow information importance.

## 4.12 Avoid Unnecessary Quote Treatments

Do not add oversized decorative quotation marks or quotation effects to ordinary interface content.

If the product needs to display user-provided text, documentation, or code, prioritize readability and preserve the original content.

## 4.13 Avoid One-Line and Overflow Problems

Buttons should keep their labels readable and normally remain on one line.

Use appropriate sizing and padding.

Do not allow button labels, navigation items, or important text to wrap awkwardly.

At narrow widths, redesign the layout rather than forcing content into a single row.

Nothing should scroll horizontally accidentally.

Intentional horizontal scrolling is acceptable only for content that genuinely requires it, such as a wide data table or code block.

## 4.14 Use the Existing Design System

Before introducing a new style:

1. Check whether a token already exists.
2. Check whether a shared component already exists.
3. Reuse the existing implementation where appropriate.
4. Extend the system only when a real design requirement exists.

Do not create one-off colors, radii, typography styles, or component variants without a reason.

The application must look like one product, not a collection of independently generated screens.

## 4.15 Highlights, Focus, and Interaction

Do not confuse visual restraint with removing useful interaction feedback.

Always preserve:

- Visible keyboard focus.
- Clear hover states.
- Active states.
- Disabled states.
- Loading feedback.
- Error feedback.
- Selection states.

Focus indicators must remain visible and must not be removed for aesthetic reasons.

---

# 5. Application Layout

## 5.1 Desktop Structure

The dashboard should use a consistent application shell:

```text
┌───────────────────────────────────────────────────────┐
│ Header                                                │
├───────────────┬───────────────────────────────────────┤
│               │                                       │
│ Sidebar       │ Main content                          │
│               │                                       │
│               │ Breadcrumbs                           │
│               │ Page heading                          │
│               │ Page actions                          │
│               │                                       │
│               │ Page content                          │
│               │                                       │
└───────────────┴───────────────────────────────────────┘
```

The shell must provide consistent navigation and page context.

Do not create a different application shell for every page.

## 5.2 Sidebar

Suggested dimensions:

- Expanded: 240–256px.
- Collapsed: 64px.
- Mobile: off-canvas drawer.

The sidebar should contain only relevant navigation for the current context.

Requirements:

- Clear active state.
- Consistent icon alignment.
- Labels visible in expanded mode.
- Tooltips in collapsed mode.
- Keyboard-accessible navigation.
- No unnecessary nested navigation.
- No excessive badges or decorative indicators.

## 5.3 Header

The header should communicate application context.

Depending on the current route, it may contain:

- SquidFlag branding.
- Organization selector.
- Project selector.
- Environment selector.
- User menu.

Do not force every selector into every page.

Keep the header visually quiet.

## 5.4 Main Content

Recommended content width:

- Standard dashboard pages: approximately 1100–1200px.
- Dense configuration pages: may use additional available width.
- Dialogs: constrained by content and viewport.

Use consistent horizontal padding:

- Desktop: 24–32px.
- Tablet: 20–24px.
- Mobile: 16px.

Dashboard pages should use efficient but comfortable vertical spacing.

Avoid excessive top and bottom padding.

## 5.5 Responsive Breakpoints

Use the project's existing Tailwind breakpoints:

| Breakpoint |  Width |
| ---------- | -----: |
| sm         |  640px |
| md         |  768px |
| lg         | 1024px |
| xl         | 1280px |
| 2xl        | 1536px |

Mobile-first implementation is mandatory.

The layout must remain usable at 375px, 640px, 768px, 1024px, and desktop widths.

---

# 6. Component Design System

Build reusable components around actual recurring interface patterns.

Do not create abstractions for components that are used only once without a clear reason.

## 6.1 Buttons

Variants:

| Variant     | Usage                       |
| ----------- | --------------------------- |
| Primary     | Main page action            |
| Secondary   | Secondary action            |
| Ghost       | Low-emphasis action         |
| Destructive | Irreversible operation      |
| Link        | Navigation or inline action |

Sizes:

- Small: 32px.
- Medium: 36–40px.
- Large: 44–48px.

Requirements:

- Clear hover and focus states.
- Disabled state.
- Loading state.
- Appropriate icon spacing.
- Consistent typography.
- No ambiguous icon-only buttons without accessible labels.
- Labels should remain readable and normally stay on one line.
- Use a single visually dominant primary action per page or workflow where possible.

Do not make every button visually prominent.

## 6.2 Inputs

Requirements:

- Visible labels.
- Consistent height and padding.
- Clear focus state.
- Error state.
- Disabled state.
- Optional helper text.
- Correct association between labels and fields.

Never rely on placeholders as the only field labels.

Avoid unnecessary nested borders and decorative input backgrounds.

## 6.3 Selectors

Selectors must:

- Display the current selection clearly.
- Support keyboard navigation.
- Close with Escape.
- Close on outside interaction.
- Avoid clipping outside the viewport.
- Provide a loading and empty state when populated dynamically.

Use searchable selectors only when the number of options makes searching useful.

## 6.4 Badges

Use badges for meaningful statuses and categories.

Examples:

- Active.
- Disabled.
- Draft.
- Published.
- Revoked.
- Failed.

Badges should be compact and restrained.

Do not turn every piece of metadata into a badge.

## 6.5 Tables

Tables should prioritize readability and information density.

Requirements:

- Clear column alignment.
- Consistent row height.
- Subtle separators.
- Useful hover state.
- Meaningful empty state.
- Responsive overflow handling.
- Accessible sorting controls where sorting exists.

Do not use zebra striping by default.

Use alternating backgrounds only if a specific dense table demonstrably benefits from them.

Do not make an entire row clickable when it contains multiple independent actions.

Avoid excessive vertical and horizontal divider lines.

## 6.6 Cards

Cards should group related information, not wrap every section.

Use cards for:

- Distinct summary information.
- Independent content groups.
- Important configuration sections.

Avoid nested cards and excessive surface boundaries.

A simple section with a heading and content does not automatically need a card.

## 6.7 Dialogs

Requirements:

- Clear title and description.
- Appropriate width.
- Focus management.
- Escape behavior when safe.
- Explicit destructive confirmation.
- Clear primary and secondary actions.
- Mobile-friendly layout.

Destructive confirmation dialogs should not close accidentally through outside clicks.

## 6.8 Feedback

Implement consistent:

- Toast notifications.
- Inline validation.
- Loading indicators.
- Skeletons.
- Empty states.
- Error states.

Feedback must reflect actual API results.

Never show success before the operation succeeds.

## 6.9 Empty States

Every data-driven screen must have a designed empty state.

A good empty state contains:

1. A concise title.
2. A short explanation.
3. One relevant next action, if supported.

Avoid large decorative illustrations and unnecessary explanatory paragraphs.

---

# 7. Navigation & Information Architecture

## 7.1 Hierarchy

```text
Organization
  └── Project
       └── Environment
            └── Feature Flags
```

The application should preserve this hierarchy throughout navigation.

## 7.2 Organization Overview

Purpose:

Provide an entry point to the user's accessible organizations and projects.

The page should make it easy to understand which organization is selected and which projects are available.

Only display organization and project operations that are implemented in the backend.

## 7.3 Project Navigation

The project workspace should expose the currently supported project-level functionality.

Navigation should remain consistent across project pages.

Potential sections, subject to actual implementation:

- Overview / Feature Flags.
- SDK Keys.
- Evaluation Playground.
- Project Settings.

Do not expose nonfunctional navigation items.

## 7.4 Environment Context

Environment selection must be visible whenever the current screen operates on environment-specific data.

Changing environments must update the relevant data and page context.

Never leave the user uncertain about which environment they are editing or publishing.

## 7.5 Breadcrumbs

Use breadcrumbs when they improve orientation.

Example:

`Organization / Project / Feature Flags / checkout-redesign`

Do not make every breadcrumb segment clickable unless a corresponding navigation destination exists.

Avoid duplicating context already communicated by the sidebar, header, or page title.

---

# 8. Page Specifications

These specifications describe intended page experiences. Before implementation, verify every operation against the existing API.

## 8.1 Application Shell

Responsibilities:

- Global navigation.
- Organization and project context.
- Authentication state.
- Theme handling.
- Responsive layout.

Requirements:

- Consistent header and sidebar.
- Main content landmark.
- Skip-to-content link.
- Loading state during authentication initialization.
- Appropriate unauthorized and error handling.

## 8.2 Authentication Pages

Authentication pages include Login and Register.

They should feel like part of the same product while remaining focused on the user's immediate task.

### Visual direction

- Minimal, calm, spacious composition.
- Clear and prominent heading.
- Readable supporting text.
- Comfortable form width.
- Consistent alignment.
- Strong but restrained primary action.
- Clear secondary navigation.
- No unnecessary decoration.

### Typography

Authentication headings should be visually prominent without being oversized.

Supporting text should have comfortable line height and sufficient contrast.

Labels must remain distinct from input text and helper text.

Do not compress text vertically.

### Layout

- Authentication content max-width: approximately 420px.
- Centered layout with responsive page padding.
- Form fields stacked vertically.
- Consistent vertical rhythm.
- Primary CTA full-width where appropriate.
- Secondary links separated from the main form.

### Spacing

| Element                | Recommended spacing |
| ---------------------- | ------------------: |
| Page vertical padding  | 48–96px, responsive |
| Heading to description |              8–12px |
| Description to form    |             28–32px |
| Label to input         |                 8px |
| Field to field         |             20–24px |
| Last field to CTA      |                24px |
| CTA to footer link     |                24px |

### Form components

**Labels**

- Visible above inputs.
- Medium weight.
- Consistent size.
- Never replaced by placeholders.

**Inputs**

- Consistent height: approximately 48–56px.
- Comfortable horizontal padding.
- 8px radius.
- Clear focus ring.
- Readable input text.
- No unnecessary decoration.

**Validation errors**

- Displayed directly below the relevant field.
- Associated programmatically with that field.
- Use semantic destructive color.
- Do not unnecessarily shift unrelated content.

**Primary button**

- Full width within the form.
- Approximately 44–48px high.
- Clear label.
- Consistent loading and disabled states.

**Secondary links**

- Clearly distinguishable.
- Underline on hover where appropriate.
- Visible keyboard focus.
- Comfortable separation from surrounding text.

### Theme

All authentication elements must work in both light and dark themes.

Do not introduce separate authentication-only colors that conflict with the global system.

## 8.3 Organization Overview

Purpose:

Allow users to understand their organization context and access their projects.

Information hierarchy:

1. Organization identity.
2. Available projects.
3. Relevant project metadata.
4. Supported project actions.

The project list should be the primary content.

Use a compact grid or list depending on the actual amount of project metadata.

Do not invent member counts, activity statistics, or organization capabilities that are not available from the API.

Empty state:

"No projects yet" with a create-project action only if project creation is supported.

## 8.4 Project Dashboard / Feature Flags

Purpose:

Provide the main workspace for managing feature flags.

Information hierarchy:

1. Project identity.
2. Current environment.
3. Feature flag list.
4. Relevant flag actions.

The flag list should be the visual focus.

Use a clear table or list with only meaningful fields supported by the API.

Possible information:

- Flag key.
- Name.
- Enabled state.
- Default value.
- Relevant rule summary.
- Available actions.

Avoid fabricated analytics and summary metrics.

The main action should be creating a feature flag, if supported.

Include useful loading, empty, error, and populated states.

## 8.5 Feature Flag Detail

Purpose:

Allow users to inspect and configure a feature flag.

Information hierarchy:

1. Flag identity and metadata.
2. Enabled state and default value.
3. Targeting rules.
4. Draft and published state.
5. Available actions.

### Flag Metadata

Display the information returned by the actual API.

Technical identifiers and flag keys should use Geist Mono selectively.

### Rule Builder

The rule builder is one of the most important interfaces in SquidFlag.

It must be precise, readable, and easy to understand.

A condition should visually communicate:

`Attribute` → `Operator` → `Value`

Requirements:

- Only supported operators.
- Only supported attributes and value types.
- Clear condition grouping.
- Clear rule priority.
- Easy rule removal.
- Explicit empty conditions behavior.
- Appropriate validation feedback.

Do not introduce unsupported rule types or operators.

### Draft Workflow

Draft editing must communicate the difference between:

- Saved draft.
- Unsaved local changes.
- Published configuration.

The user should always understand whether their current changes are saved.

### Publish Workflow

Publishing must be treated as a significant operation.

The UI must communicate:

- What is being published.
- Which environment is affected.
- That the published snapshot becomes active.
- Whether the operation succeeded or failed.

Handle lock conflicts and publication failures with actionable messages.

Do not present publishing as a normal save operation.

## 8.6 SDK Keys

Purpose:

Manage SDK authentication keys.

The interface should prioritize security and clarity.

Display only key metadata that is available through the API.

### Key Creation

The creation flow must:

1. Collect supported configuration.
2. Submit the creation request.
3. Display the returned secret only when provided by the creation operation.
4. Clearly warn that the secret cannot be retrieved later.
5. Provide an easy copy action.

### Key Rotation

Rotation must clearly communicate that a new secret is being generated.

Display the new secret only when returned by the rotation operation.

### Key Revocation

Use a destructive confirmation dialog.

Clearly communicate the consequences of revocation.

Never implement a fake reveal action for an existing key.

## 8.7 Evaluation Playground

Purpose:

Allow developers to test feature flag evaluation.

The interface should contain:

1. Flag selection.
2. Environment context.
3. Evaluation context input.
4. Evaluate action.
5. Result presentation.

The result should clearly distinguish the returned evaluation value and reason.

Only expose context properties and evaluation operations supported by the actual evaluation API.

Use a developer-friendly presentation for technical results.

Do not fabricate evaluation output.

## 8.8 Settings

Settings pages must be limited to functionality confirmed in the implementation.

Potential settings areas should only be included when their API operations exist.

Examples of functionality that must not be assumed:

- Organization member invitations.
- Audit-log browsing.
- Notification preferences.
- Password changes.
- Arbitrary API URL editing.

Theme selection and profile-related functionality may be included only according to their actual implementation.

Runtime API configuration is not a normal user-editable setting.

---

# 9. Interaction & State Patterns

## 9.1 Forms

- Use existing Zod schemas and shared contracts where applicable.
- Validate at appropriate interaction points.
- Associate errors with their fields.
- Preserve user input after recoverable errors.
- Disable submission while a request is pending.
- Prevent duplicate submissions.
- Keep validation feedback close to the relevant field.
- Do not display multiple redundant error messages for the same problem.

## 9.2 Loading States

Every asynchronous page or component must have an intentional loading state.

Prefer skeletons that resemble the final content.

Avoid replacing an entire page with a generic spinner when the layout can be rendered immediately.

Do not animate every skeleton excessively.

## 9.3 Error States

Errors should explain:

- What failed.
- Whether user input was preserved.
- Whether retry is possible.
- What the user can do next.

Never expose internal stack traces or sensitive backend details in normal UI.

## 9.4 Success States

Success feedback must be based on a confirmed successful operation.

Use:

- Toasts for completed actions.
- Updated status labels for persistent state changes.
- Inline confirmation for important workflows.

## 9.5 Destructive Operations

Examples include deletion, revocation, and archiving when supported.

Use explicit confirmation.

Clearly identify the affected resource.

Never make irreversible operations look like ordinary secondary actions.

## 9.6 Keyboard Interaction

All interactive controls must support logical keyboard navigation.

Dropdowns, dialogs, tabs, and custom controls must implement appropriate keyboard behavior.

Do not build custom interactive controls when an accessible native element or existing component is sufficient.

## 9.7 Hover, Focus, and Active States

Interactive elements must have clear and consistent states.

- Hover: subtle visual feedback.
- Focus: visible keyboard indicator.
- Active: clear pressed or selected feedback.
- Disabled: visually unavailable and non-interactive.
- Loading: clearly communicates pending work.

Do not remove focus rings to achieve a cleaner appearance.

Hover states must not be the only way to communicate important information.

## 9.7 Microinteractions and Motion Behavior

Apply these patterns only when the component and task justify them.

### Buttons and feedback

- Buttons must provide immediate press feedback. A subtle scale to `0.97` is acceptable; avoid scaling from zero or using a slow, theatrical animation.
- A submit button may transition through idle, pending, success, or error states only when those states reflect the real request lifecycle.
- A failed password submission should show a clear inline error and may use a short horizontal shake to draw attention to the relevant field or form. Do not rely on the shake or red color alone; preserve the error text and accessible announcement.
- A success check may draw into place after the operation succeeds.
- A plus icon may transform into a close icon when the same control genuinely toggles an expandable surface.

### Menus, tooltips, and selection

- Delay only the first tooltip in a hover/focus sequence (a starting delay of roughly 400–500ms is appropriate). Subsequent tooltips in the same sequence should appear quickly or immediately.
- Tooltips must not be the only source of an action's label or meaning.
- Hover menus must remain usable while the pointer moves from the trigger to the menu. For triangular pointer corridors (sometimes called the Amazon safe-triangle pattern), keep the menu open while the pointer travels through the safe region; do not make the user race a closing timer.
- Selection indicators may move between options with a short hop or shared transition, but the selected state must update immediately.
- Shortcut hints should be discoverable in command menus and relevant tooltips. Shortcuts must not be the only way to invoke an action.

### Stepper, accordion, and list changes

- Stepper transitions should slide in the direction of progression or regression. Avoid fading between steps when direction and sequence matter.
- Accordions should interpolate their content size smoothly. Prefer native size interpolation such as `interpolate-size: allow-keywords` when supported, with a tested fallback (for example a grid-row or measured-size strategy). Do not assume every browser can animate `height: auto`.
- Reordering should use stable item identity keys so React and the animation layer preserve the correct item identity. Never use array indexes as keys for reorderable or changing lists.
- Deleting a row may animate the row closed and allow surrounding items to move into place. Offer undo only when the backend operation and current product behavior genuinely support reversal.
- Swipe-to-reveal actions and swipe-to-dismiss sheets must have visible, accessible alternatives and must not conflict with vertical scrolling.

### Direct manipulation and navigation

- Dragged cards or rows may lift, gain shadow, and subtly tilt. Keep the effect restrained and return the item with a spring that matches its movement.
- Carousel edges may apply rubber-band resistance. Do not allow the carousel to get stuck outside its bounds.
- Sheets and dialogs should support swipe-to-dismiss only where dismissal is safe. Destructive or unsaved workflows require confirmation or a clear unsaved-changes guard.
- View Transitions may be used for route changes when they improve continuity. They must not block navigation, expose private content, or become a requirement for the page to render.
- Predictive back behavior should follow the platform's navigation conventions where the app/browser supports it. Always retain a reliable browser back path.

## 9.8 Perceived Performance and Data Feedback

The interface should feel responsive even when the network or backend is slow. Perceived performance must never misrepresent the actual state of data.

### Loading and rendering

- Use skeleton loaders that match the shape and approximate dimensions of the content being loaded.
- Keep stable page structure visible while data loads. Avoid replacing a complete page with a generic spinner when its shell can render immediately.
- Use blur-hash or low-resolution placeholders only for real images that need them. Do not add fake image placeholders to text-only developer interfaces.
- Pre-render static, non-user-specific structure where appropriate. Never statically expose authenticated, organization-specific, or otherwise private data.
- Avoid layout shifts when loaded content replaces placeholders.

### Caching and optimistic updates

- Use stale-while-revalidate behavior where appropriate: show cached data promptly, refresh it in the background, and communicate meaningful stale or pending states when they affect decisions.
- Do not flash empty states while a background refresh is in progress if usable cached data exists.
- Optimistic updates are allowed only when the expected result is predictable and the UI can safely roll back on failure.
- On failure, restore the previous state and show a useful error. Never leave optimistic data looking confirmed after a failed request.
- For high-impact operations such as publishing, revoking keys, or destructive changes, prefer confirmed server responses unless the operation has a well-defined safe optimistic model.

### Notifications and recovery

- Toast notifications should form a compact stack and remain readable. Do not let stacked toasts cover primary controls or important content.
- Undo toasts may be offered only when a real undo operation exists and remains valid for the relevant resource.
- Notifications must not be the only place where persistent or critical state is communicated.
- A command menu may expose supported navigation and actions. It must not imply that global search exists in the MVP or surface unsupported operations.
- Command menus must support keyboard navigation, clear shortcut hints, and a useful empty state.

## 9.9 Touch, Mobile, and Platform Interaction

- Design touch targets with a preferred target size of approximately 44×44px. Smaller visual controls may use a larger invisible hit area where layout permits.
- Use hit slop to make compact icon controls easier to tap without changing their visual size or causing overlap with neighboring controls.
- Respect device safe areas with `env(safe-area-inset-*)` where content reaches screen edges, especially for bottom sheets, fixed actions, and mobile navigation.
- Swipe gestures must not be the only way to access an action. Provide visible controls and keyboard-accessible equivalents.
- Use one-time-code autofill attributes only on an actual one-time-code flow supported by the authentication API. Do not add OTP fields or imply OTP support when the product does not provide it.
- Use predictive back only where supported by the platform and consistent with the app's navigation model.
- Keep browser-native scrolling and back behavior predictable. Do not hijack gestures unnecessarily.

## 9.10 Typography and Numeric Stability

- Use tabular numerals for values that update or need vertical alignment, such as counts, durations, timestamps, and numeric table columns.
- Use balanced headline wrapping (for example `text-wrap: balance`) for short page headings where it improves line breaks. Do not apply it indiscriminately to paragraphs or dense technical content.
- Maintain the existing radius system. Corners should look visually continuous and consistent across nested surfaces, but do not introduce exaggerated squircle shapes or a new radius style solely for visual novelty.
- Keep technical values readable and stable when they update. Avoid digit animation for rapidly changing values where it harms scanning or comparison.

---

# 10. Accessibility

Target WCAG 2.2 AA.

Requirements:

- 4.5:1 contrast for normal text.
- 3:1 contrast for large text.
- Visible focus indicators.
- Semantic HTML.
- Keyboard-accessible functionality.
- Accessible form labels.
- Programmatically associated validation messages.
- Accessible dialog focus management.
- Screen-reader announcements for meaningful asynchronous changes.
- Reduced-motion support.
- No accidental horizontal overflow.
- Appropriate touch target sizes.
- Accessible names for icon-only controls.

Do not rely on color alone to communicate state.

Avoid unnecessary ARIA. Prefer correct native HTML semantics.

Accessibility must be checked in both light and dark themes.

---

# 11. Frontend Implementation Standards

## 11.1 Existing Architecture

Before modifying frontend architecture, inspect the existing dashboard implementation.

Use existing project conventions and dependencies.

Do not introduce a new styling system, component library, state-management library, or form library without a concrete technical reason.

The actual repository structure takes precedence over examples in this document.

## 11.2 Reusable Components

Prefer reusable components for recurring UI patterns.

Potential component groups:

- UI primitives.
- Layout.
- Navigation.
- Forms.
- Data display.
- Feedback.

These are organizational suggestions, not mandatory folders.

Do not create unnecessary abstraction layers.

## 11.3 Styling

- Use the existing Tailwind CSS setup.
- Centralize design tokens.
- Avoid arbitrary hardcoded colors.
- Keep theme behavior consistent.
- Avoid repeated long utility combinations when a reusable component is appropriate.
- Reuse existing component variants.
- Avoid introducing one-off visual patterns without a clear reason.

## 11.4 Theme Support

Support light, dark, and system themes if confirmed by the existing implementation.

Theme switching must:

- Update the complete application consistently.
- Persist the selected preference using the existing preference mechanism.
- Avoid flashes of incorrect theme during initialization.
- Preserve readable contrast.

Do not assume a specific localStorage key or theme architecture without inspecting the existing code.

## 11.5 TypeScript

- Avoid `any`.
- Prefer existing shared types and API contracts.
- Use narrow, explicit component props.
- Handle asynchronous operations correctly.
- Avoid floating promises.
- Handle loading, success, and error states explicitly.

## 11.6 API Integration

The frontend must consume the existing API contracts.

Do not:

- Invent endpoints.
- Guess request or response shapes.
- Hardcode fake backend data as real data.
- Bypass authorization behavior.
- Assume permissions not confirmed by the backend.

If an API capability is missing, document the gap instead of simulating it.

## 11.8 Animation and Interaction Implementation

- Inspect the existing animation dependencies and patterns before introducing another library.
- Prefer CSS transitions for simple state changes and the project's existing animation solution for coordinated layout or gesture motion.
- Animate `transform` and `opacity` for lightweight effects. Use layout/size animation APIs only when the visual result requires actual reflow.
- Avoid animating `top`, `left`, or other layout-affecting properties on every frame.
- Use stable, data-derived React keys for lists. Reorderable, filterable, or animated collections must never use array indexes as keys.
- Ensure animations can be interrupted and do not leave stale state, duplicated elements, or focus in removed content.
- Keep animation code scoped to the component that owns the interaction. Do not introduce a global animation system for a single isolated effect.
- Test size interpolation and View Transitions in supported browsers and provide a functional fallback.
- Disable nonessential transitions during theme changes, except for the dedicated theme-reveal layer when that effect is enabled.
- Test pointer, keyboard, and touch behavior. A hover-only interaction is incomplete.
- Implement reduced-motion behavior as part of the component, not as a final global patch.

## 11.7 Metadata & Sharing

The application should provide appropriate document metadata.

Where relevant, configure:

- Page title.
- Page description.
- Application metadata.
- Favicon.
- Open Graph metadata.
- Social preview image.

Use accurate product information.

Do not invent marketing claims or add unnecessary metadata to authenticated internal pages.

Preview images should be intentional and consistent with SquidFlag's visual identity.

---

# 12. Screen-by-Screen Implementation Workflow

This section is mandatory.

## Before implementing a screen

Claude must:

1. Read this entire `DESIGN.md`.
2. Read the original UX planning document.
3. Inspect the current dashboard implementation.
4. Inspect the relevant API contracts and backend functionality.
5. Read and apply the relevant installed design skills.
6. Review previously approved screens for consistency.
7. Identify the exact scope of the requested screen.

Relevant available skills may include:

- `/impeccable`
- `/design-taste-frontend`
- `/design-systems`
- `/ui-designer`
- `/frontend-design`
- `/frontend-implementation`
- `/interaction-design`
- `/design-critique`
- `/accessibility-engineer`
- `/accessibility-audit`
- `/ux-writing`
- `/vercel-react-best-practices`

Use skills when relevant. Merely listing their names does not count as applying them.

Do not invoke every skill mechanically for every small change. Select the relevant skills based on the task.

## During implementation

- Implement only the requested screen or approved scope.
- Reuse the established design system.
- Do not redesign previously approved screens without permission.
- Do not add unsupported functionality.
- Do not create fake data that appears real.
- Keep the code maintainable.
- Ensure all visible controls have meaningful behavior.
- Preserve accessibility and responsive behavior.
- Avoid unnecessary dependencies and abstractions.

## After implementation

The screen must be run in the actual application.

Perform browser-based visual inspection at:

- Desktop: 1440px.
- Laptop: 1280px.
- Tablet: 768px.
- Mobile: 375px.

Check:

- Visual hierarchy.
- Spacing and alignment.
- Typography.
- Component consistency.
- Overflow and responsive behavior.
- Loading, empty, and error states where applicable.
- Motion timing, easing, and interruption behavior.
- Reduced-motion behavior.
- Pointer, keyboard, and touch alternatives for gesture interactions.
- No layout thrashing or avoidable layout shifts during animation.
- Keyboard interaction.
- Console errors.
- Light and dark themes.
- Hover, focus, active, and disabled states.

Use `/design-critique` to identify visual problems and correct them.

A textual description of the rendered page is not visual verification.

A successful build is not visual verification.

A screenshot or actual browser inspection is required.

If browser tooling is unavailable, explicitly report that visual verification could not be performed. Never claim otherwise.

## Approval Process

Implement one screen at a time.

After finishing:

1. Report what was implemented.
2. Report the files changed.
3. Report tests and checks.
4. Show actual screenshots when available.
5. Identify known limitations.
6. Stop and wait for approval.

Do not automatically continue to the next screen.

---

# 13. Visual Quality Checklist

Before declaring a screen complete:

## Design

- [ ] Follows the established design system.
- [ ] Uses consistent spacing.
- [ ] Has a clear visual hierarchy.
- [ ] Typography is readable and intentional.
- [ ] Avoids unnecessary decoration.
- [ ] Avoids excessive badges, borders, and containers.
- [ ] Uses consistent component variants.
- [ ] Looks coherent in both themes.
- [ ] Does not look like a generic AI-generated template.
- [ ] Has enough breathing room without wasting space.

## Functionality

- [ ] All visible actions work.
- [ ] No fake functionality.
- [ ] No unsupported API operations.
- [ ] Loading states are implemented.
- [ ] Empty states are implemented.
- [ ] Errors are handled.
- [ ] Success feedback reflects actual operation results.

## Responsive Design

- [ ] Works at 375px.
- [ ] Works at 640px.
- [ ] Works at 768px.
- [ ] Works at 1024px.
- [ ] Works at 1280px and above.
- [ ] No accidental horizontal overflow.
- [ ] Navigation remains usable.
- [ ] Text and buttons do not wrap awkwardly.

## Accessibility

- [ ] Keyboard navigation works.
- [ ] Focus indicators are visible.
- [ ] Inputs have labels.
- [ ] Errors are accessible.
- [ ] Dialogs manage focus correctly.
- [ ] Color contrast is sufficient.
- [ ] Reduced motion is respected.
- [ ] Motion communicates a real state change or interaction.
- [ ] No essential action depends only on hover, swipe, or animation.
- [ ] Touch targets and hit areas are usable.
- [ ] Safe areas are respected on mobile where needed.
- [ ] Theme switching does not trigger conflicting transitions.
- [ ] Animated lists use stable item identity keys.

## Technical Quality

- [ ] TypeScript checks pass.
- [ ] Relevant lint checks pass.
- [ ] Relevant tests pass.
- [ ] No unexpected console errors.
- [ ] No unnecessary dependencies.
- [ ] Existing functionality remains intact.
- [ ] Animations use performant properties where possible.
- [ ] Optimistic updates roll back correctly on failure.
- [ ] Cached data does not produce misleading UI states.
- [ ] No unnecessary animation dependency was introduced.

## Browser Verification

- [ ] Actual browser rendering inspected.
- [ ] Desktop screenshot inspected.
- [ ] Mobile screenshot inspected.
- [ ] Light theme inspected.
- [ ] Dark theme inspected.
- [ ] Visual issues corrected.
- [ ] Final result reviewed with design critique.

---

# 14. Design System Change Policy

This document evolves with the product.

When a design decision changes:

1. Identify why the existing specification is insufficient.
2. Update the relevant section of `DESIGN.md`.
3. Ensure previously implemented screens remain consistent.
4. Avoid introducing conflicting tokens or component variants.
5. Document any unresolved design decisions.

Do not silently introduce a second design system.

When a screen exposes a genuine gap in the design system, improve the system rather than adding an isolated workaround.

---

# 15. Final Design Principles

SquidFlag should look and behave like one coherent, professionally designed developer product.

The interface must prioritize:

1. Clarity over decoration.
2. Typography over visual tricks.
3. Spacing over unnecessary divider lines.
4. Meaningful color over arbitrary color variation.
5. Useful information over verbose copy.
6. Consistency over one-off creativity.
7. Real functionality over visual simulation.
8. Accessibility over aesthetic shortcuts.
9. Intentional, interruptible motion over decorative animation.
10. Perceived performance without misrepresenting real data.
11. Accessible touch, keyboard, and pointer interactions.
12. Actual browser verification over assumptions.

**The final standard:** Every screen should feel calm, deliberate, readable, and professionally crafted. Nothing should exist merely because an AI-generated design usually includes it.
