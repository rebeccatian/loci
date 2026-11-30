# Loci accessibility audit

November 28, 2026

The first fixes should return focus to the scrapbook name when users switch modes and let users enter all four passcode digits in one labeled field. This audit covers the home page, shared controls, scrapbook map, and memory dialogs. It combines source review with keyboard and accessibility-tree spot checks in the local app. The WCAG 2.2 criteria identify what to check during remediation. Screen-reader speech, mobile and zoom layouts, and live Places results remain unverified. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## High priority

### 1. Focus stays on the scrapbook mode switch

**Observed in browser.** Clicking “Already have a scrapbook?” leaves focus on the same button, now labeled “Create a new scrapbook.” Pressing Enter to switch back also leaves focus on the button. The name field has changed purpose and sits earlier in the tab order, so users must navigate backward to continue. Focus the name input after the new mode and label render. In both directions, verify that keyboard and pointer activation land on the input and that a screen reader announces its updated label. WCAG 2.4.3 Focus Order. [Mode handler](components/custom/inputs/sign-up-form.tsx#L46), [mode button](components/custom/inputs/log-in-button.tsx#L10)

### 2. The passcode takes 12 tab stops and the digits have no names

**Observed in browser and traced in source.** Each digit has three stops in order: Decrement, an unnamed text field, and Increase. The passcode label targets `passcode`, but the four inputs use `passcode-0` through `passcode-3`. The accessibility tree exposes four identical pairs of buttons and four unnamed fields. Typing consecutive digits leaves focus in the first field, where each keystroke replaces the current digit. The input-level change handler takes only the last digit of the value it receives, so there is no path for pasting a complete code into the group. Backspace resets the current value to zero. Typing a whole code, editing it, and knowing which position has focus all require extra work. [Passcode group](components/custom/inputs/sign-up-form.tsx#L74), [digit control](components/custom/inputs/number-input.tsx#L36)

Keep the four-wheel look and drive it from one labeled input with a numeric keyboard hint and instructions to enter four digits. Let users type or paste the full code in one tab stop, edit digits with ordinary text commands, and preserve leading zeros. If four separate fields remain, group them under a programmatic label, name each “Digit 1 of 4” through “Digit 4 of 4,” and let users tab directly between digits. Test typing `0123`, pasting it, changing the middle digit, clearing the value, and moving past the control in both directions. WCAG 1.3.1 Info and Relationships, 2.4.3 Focus Order, 3.3.2 Labels or Instructions, and 4.1.2 Name, Role, Value.

### 3. The privacy switch can announce off while the passcode is visible

**Observed in browser.** Turn on “Private scrapbook,” switch to entering a scrapbook, then return to create mode. The switch remounts unchecked while the parent still renders four passcode fields. Use the same state to drive both the switch and field visibility. Verify that they agree after switching modes twice and that a screen reader announces the correct on or off state. WCAG 4.1.2 Name, Role, Value. [Privacy state and conditional rendering](components/custom/inputs/sign-up-form.tsx#L65), [switch state](components/custom/switches/switch-text.tsx#L18)

### 4. Small text falls below minimum contrast

**Calculated from the CSS colors.** At rest, the mode-switch button’s 50% opacity gives approximately **1.46:1** in dark mode and **2.02:1** in light mode. The light-theme name instructions are about **3.99:1**, and the dark-theme “Edit” action is about **2.34:1** against the dialog background. Use colors that reach 4.5:1 for these text sizes in both themes. Check default, hover, and keyboard focus states. WCAG 1.4.3 Contrast (Minimum). [Mode button](components/custom/inputs/log-in-button.tsx#L12), [theme colors](app/globals.css#L28), [link button](components/ui/button.tsx#L4), [edit action](components/custom/map/map-modal.tsx#L129), [W3C contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

### 5. Saved memories can only be browsed through the map

**Source review and browser spot check.** Enter opened a Google Maps marker, and focus returned to that marker when the dialog closed. The app offers no list of saved entries outside the map, so readers must discover Google’s marker navigation to browse memories. If the map fails to initialize while memory data is available, the marker component has no alternate entry point. Add a labeled list of saved memories with buttons that open the same view and edit dialogs. Test with keyboard and screen reader while the map is available and while its script is blocked. [Map rendering](components/custom/map/google-map-display.tsx#L158), [marker setup](components/custom/map/memory-pin.tsx#L25)

### 6. Saved photos have no text alternatives

**Source review.** Every image in the memory viewer has `alt=""`. Uploaders have no way to describe individual photos. The memory’s description may provide context, but it cannot reliably convey what each image shows. Let users add and edit a description per photo, carry it through storage, and render it on the saved image. Provide a way to mark a photo decorative where appropriate. WCAG 1.1.1 Non-text Content. [Saved photo rendering](components/custom/map/memory-image-grid.tsx#L19), [upload interface](components/custom/map/memory-upload-dropzone.tsx#L135)

## Medium priority

### 7. The entry field lacks standard form submission and recovery

**Observed in browser and traced in source.** Pressing Enter with a valid name in the text field does nothing. The action button implements submission by click, and invalid or empty submission opens the same generic alert without focusing the name or adding a persistent field error for an untouched empty value. Use a native form and submit button, keep the mode button as `type="button"`, and link specific inline feedback to the name field. On an invalid submission, return focus to the field so the user can correct it. Test empty, invalid, and valid submissions from the field and from the submit button. WCAG 3.3.1 Error Identification and 3.3.3 Error Suggestion. [Entry action](components/custom/inputs/sign-up-form.tsx#L98), [name field semantics](components/custom/inputs/field-input.tsx#L35)

### 8. The required place selection and save feedback need clearer announcements

**Source review.** The Save button is disabled until a suggestion resolves to a location. Instructions to choose a suggestion may first appear after blur, just as focus leaves the field. An asynchronous place-resolution error or failed save renders as plain text, which may go unannounced. Give the combobox a persistent description explaining that users must select a suggestion. Make asynchronous failures perceivable through an appropriate live region, and announce a successful save when the dialog closes or returns to view. Test the result list with arrows and Enter, Escape within the dialog, lookup failure, and save failure. The Base UI combobox already supplies a keyboard pattern and status primitives. WCAG 3.3.2 Labels or Instructions and 4.1.3 Status Messages. [Combobox and status markup](components/custom/inputs/places-autocomplete/index.tsx#L65), [place validation](components/custom/inputs/places-autocomplete/use-place-autocomplete.ts#L73), [save feedback](components/custom/map/map-modal.tsx#L193), [W3C combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)

### 9. Attachment changes can remove the focused control

**Source review.** Removing an attachment unmounts its focused Remove button. Reaching six photos also removes the Browse or Add more button, which is the control used to open the native picker. The upload area has keyboard-operable buttons, but its visible section label and file limits are separate from those controls. After removal, move focus to the next attachment control or the picker if the list is empty. When the limit is reached, keep a predictable focus destination and announce the new count. Programmatically associate the image type, count, and size instructions with the upload control or group. WCAG 2.4.3 Focus Order, 3.3.2 Labels or Instructions, and 4.1.3 Status Messages. [Upload controls](components/custom/map/memory-upload-dropzone.tsx#L132), [upload section](components/custom/map/map-modal.tsx#L188)

### 10. The two routes are hard to distinguish by landmarks and titles

**Source review and browser spot check.** The home page has no `main` landmark and starts with an `h2`, followed by a tagline marked as `h3`. The scrapbook route has `main` without a page heading. Both routes use “Loci” as the browser title. Give the routes distinct titles, add a clear primary heading to each route, and put the home content in `main`. Consider a shared skip link that targets the main content on either route. WCAG 2.4.1 Bypass Blocks, 2.4.2 Page Titled, and 2.4.6 Headings and Labels. [Home structure](app/page.tsx#L3), [scrapbook structure](app/%5Bslug%5D/page.tsx#L5), [shared layout and title](app/layout.tsx#L12)

### 11. Map overlays can hide controls from sight while leaving them reachable by Tab

**Source review.** The loading overlay sits above the Add memory button while leaving that button mounted. The empty-state overlay sits over the map without removing the underlying map from the tab order. The visible map load error is plain text. Throttle or block the Maps script and check that every keyboard-focused element remains visible, including after the empty state appears. Keep available controls above the overlays or disable interaction with the covered region until it is usable. Announce load failures when they appear. WCAG 2.4.11 Focus Not Obscured (Minimum) and 4.1.3 Status Messages. [Overlay and add button](components/custom/map/google-map-display.tsx#L125), [map status](components/custom/map/google-map-display.tsx#L166)

## Behaviors to preserve

The theme and privacy switches expose accessible names, and Space toggles the privacy switch. The Add memory dialog focuses the place combobox on open and returns focus to Add memory on Escape. Opening a memory from a marker with Enter, moving into Edit, and closing with Escape returned focus to the marker. Recheck those behaviors alongside focus containment, screen-reader announcements, and small-screen zoom when implementing changes. [W3C modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)
