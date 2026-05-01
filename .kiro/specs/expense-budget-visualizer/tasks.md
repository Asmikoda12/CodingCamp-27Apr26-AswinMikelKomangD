# Implementation Plan: Expense & Budget Visualizer

## Overview

Implement the Expense & Budget Visualizer as three static files (`index.html`, `css/style.css`, `js/app.js`) using vanilla JavaScript, Chart.js via CDN, and `localStorage` for persistence. The implementation follows a unidirectional data-flow pattern: event handlers mutate in-memory state, then call render functions to update the DOM and chart.

## Tasks

- [x] 1. Create project file structure
  - Create `index.html` at the workspace root
  - Create `css/style.css` inside a `css/` directory
  - Create `js/app.js` inside a `js/` directory
  - Each file should exist as an empty (or minimal) placeholder so subsequent tasks can build on them
  - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [x] 2. Build the HTML skeleton
  - [x] 2.1 Write the full `index.html` document structure
    - Add `<meta charset>`, `<meta name="viewport">`, and `<title>` in `<head>`
    - Link `css/style.css` via `<link rel="stylesheet">`
    - Load Chart.js from CDN: `https://cdn.jsdelivr.net/npm/chart.js@4/dist/chart.umd.min.js` **before** `js/app.js`
    - Load `js/app.js` as the last `<script>` tag (deferred or at end of `<body>`)
    - Add `<header>` with `<h1>` title and `<button id="theme-toggle">`
    - Add `<section id="balance-section">` containing `<span id="balance-amount">$0.00</span>`
    - Add `<section id="form-section">` with `<form id="transaction-form">` containing: `<input id="tx-name" type="text">`, `<input id="tx-amount" type="number" min="0.01" step="0.01">`, `<select id="tx-category">`, `<button type="submit">Add</button>`, and `<p id="form-error" aria-live="polite">`
    - Add `<section id="category-manager">` with `<input id="cat-name" type="text">`, `<button id="cat-add">Add Category</button>`, and `<p id="cat-error" aria-live="polite">`
    - Add `<section id="chart-section">` with `<canvas id="spending-chart">` and `<p id="chart-placeholder">No data yet.</p>`
    - Add `<section id="list-section">` with `<ul id="transaction-list">`
    - Add `<section id="monthly-summary">` with `<div id="monthly-content">`
    - _Requirements: 1.1, 1.2, 1.3, 2.1, 3.1, 4.6, 7.1, 8.1, 9.1_

- [x] 3. Write CSS styling
  - [x] 3.1 Define CSS custom properties and base reset
    - Declare `:root` variables for light theme: `--bg`, `--surface`, `--text`, `--accent`, `--border`
    - Declare `[data-theme="dark"]` overrides for the same variables
    - Add a minimal box-sizing and margin reset
    - _Requirements: 10.3, 10.4_
  - [x] 3.2 Style layout and major sections
    - Style `body` with `font-family`, background, and text color using CSS variables
    - Style `header` as a flex row with space-between alignment for title and theme toggle
    - Style `#balance-section` to be visually prominent (large font, centered or left-aligned)
    - Style `#form-section` form as a flex column or grid with consistent spacing
    - Style `#category-manager` similarly to the form section
    - Style `#chart-section` to constrain canvas width (e.g., `max-width: 400px`) and center it
    - Style `#list-section` with `max-height` and `overflow-y: auto` to make the list scrollable
    - Style `#monthly-summary` with readable spacing between month groups
    - _Requirements: 2.2, 4.1_
  - [x] 3.3 Style transaction list items and delete button
    - Style `<li>` items as flex rows showing name, amount, category, and a delete button
    - Style the delete button to be visually distinct (e.g., red or muted icon)
    - _Requirements: 2.1, 2.5_
  - [x] 3.4 Add responsive styles
    - Add a `@media (max-width: 600px)` breakpoint that stacks layout sections vertically and adjusts font sizes
    - _Requirements: 6.1_

- [x] 4. Implement State and Storage layer in `js/app.js`
  - [x] 4.1 Define the in-memory `state` object and constants
    - Declare `const DEFAULT_CATEGORIES = ['Food', 'Transport', 'Fun']`
    - Declare `const STORAGE_KEY = 'expense_visualizer_state'`
    - Declare a mutable `let state` initialized to `{ transactions: [], categories: [...DEFAULT_CATEGORIES], theme: 'light' }`
    - _Requirements: 1.3, 5.3_
  - [x] 4.2 Implement `loadState()`
    - Read `localStorage.getItem(STORAGE_KEY)` inside a `try/catch`
    - On success: parse JSON and return the stored object (merging missing keys with defaults)
    - On `SyntaxError` or any thrown error: `console.warn` the error, return the default state, and set a flag so `init()` can show the storage-error banner
    - _Requirements: 5.3, 5.4_
  - [x] 4.3 Implement `saveState(state)`
    - Call `localStorage.setItem(STORAGE_KEY, JSON.stringify(state))` inside a `try/catch`
    - On error: swallow silently (data remains in memory for the session)
    - _Requirements: 5.1, 5.2_

- [x] 5. Implement Validation functions in `js/app.js`
  - [x] 5.1 Implement `validateTransaction(name, amount, category)`
    - Return `{ valid: false, errors: ['Name is required'] }` when `name.trim()` is empty
    - Return `{ valid: false, errors: ['Amount must be a positive number'] }` when `amount` is not a finite number or is ≤ 0
    - Return `{ valid: false, errors: ['Category is required'] }` when `category` is not in `state.categories`
    - Return `{ valid: true, errors: [] }` when all fields pass
    - Accumulate multiple errors into the `errors` array rather than short-circuiting
    - _Requirements: 1.5, 1.6_
  - [x] 5.2 Implement `validateCategory(name, existingCategories)`
    - Return `{ valid: false, error: 'Category name is required' }` when `name.trim()` is empty
    - Return `{ valid: false, error: 'Category already exists' }` when `name.trim().toLowerCase()` matches any entry in `existingCategories` (case-insensitive)
    - Return `{ valid: true, error: '' }` otherwise
    - _Requirements: 8.3_

- [x] 6. Implement Aggregation functions in `js/app.js`
  - [x] 6.1 Implement `sumAll(transactions)`
    - Return the arithmetic sum of all `transaction.amount` values
    - Return `0` for an empty array
    - _Requirements: 3.1, 3.4_
  - [x] 6.2 Implement `groupByCategory(transactions)`
    - Return an object `{ [categoryName]: totalAmount }` for each category present in the input
    - Categories absent from the input must not appear in the output
    - _Requirements: 4.1_
  - [x] 6.3 Implement `groupByMonth(transactions)`
    - Derive a `YYYY-MM` key from each transaction's `timestamp` field
    - Return an object `{ [YYYY-MM]: Transaction[] }` where each array contains the transactions for that month
    - The returned object's keys, when iterated in insertion order, should be sorted in reverse chronological order (most recent month first)
    - _Requirements: 9.1, 9.2, 9.3_

- [x] 7. Implement Render functions in `js/app.js`
  - [x] 7.1 Implement `renderCategoryOptions(categories)`
    - Clear and repopulate `<select id="tx-category">` with one `<option>` per category
    - _Requirements: 1.3, 8.2_
  - [x] 7.2 Implement `renderBalance(total)`
    - Set `document.getElementById('balance-amount').textContent` to the total formatted as currency (e.g., `$3.50`)
    - _Requirements: 3.1, 3.2, 3.3, 3.4_
  - [x] 7.3 Implement `renderList(transactions)`
    - Clear `<ul id="transaction-list">` and rebuild it from the `transactions` array
    - Each `<li>` must show the transaction name, amount (formatted to 2 decimal places), and category
    - Each `<li>` must include a delete `<button>` with a `data-id` attribute set to the transaction's `id`
    - Transactions must appear newest-first (the array is already stored newest-first; render in array order)
    - _Requirements: 2.1, 2.3, 2.5_
  - [x] 7.4 Implement `renderChart(chartInstance, groupedData, hasData)`
    - When `hasData` is `false`: hide `<canvas id="spending-chart">`, show `<p id="chart-placeholder">`
    - When `hasData` is `true`: show the canvas, hide the placeholder, update `chartInstance.data.labels` and `chartInstance.data.datasets[0].data` from `groupedData`, then call `chartInstance.update()`
    - Never destroy and recreate the chart instance
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_
  - [x] 7.5 Implement `renderMonthlySummary(groupedByMonth)`
    - Clear `<div id="monthly-content">` and rebuild it from `groupedByMonth`
    - For each month key (already in reverse chronological order), render a heading with the month label and a sub-list of transactions (name, amount, category)
    - Show a total for each month
    - _Requirements: 9.1, 9.2, 9.3, 9.4_

- [x] 8. Implement Event Handlers and `init()` wiring in `js/app.js`
  - [x] 8.1 Implement the form submit handler
    - Read `tx-name`, `tx-amount`, and `tx-category` values from the DOM
    - Call `validateTransaction()`; if invalid, display joined errors in `#form-error` and return
    - Build a new `Transaction` object: `{ id: crypto.randomUUID?.() ?? String(Date.now()), name, amount: parseFloat(amount), category, timestamp: new Date().toISOString() }`
    - Prepend the new transaction to `state.transactions` (newest-first)
    - Call `saveState(state)`, then call all render functions to update the UI
    - Reset the form and clear `#form-error`
    - _Requirements: 1.4, 1.5, 1.6, 1.7, 2.3, 3.2, 4.3, 5.1_
  - [x] 8.2 Implement the transaction list delete handler (event delegation)
    - Attach a single `click` listener to `<ul id="transaction-list">`
    - On click, check if `event.target` has a `data-id` attribute; if not, ignore
    - Filter `state.transactions` to remove the matching `id` (no-op if not found)
    - Call `saveState(state)`, then call all render functions
    - _Requirements: 2.5, 3.3, 4.4, 5.2_
  - [x] 8.3 Implement the custom category add handler
    - Read `cat-name` value, call `validateCategory()`; if invalid, display error in `#cat-error` and return
    - Push the trimmed name to `state.categories`
    - Call `saveState(state)`, then call `renderCategoryOptions(state.categories)`
    - Clear `#cat-error` and reset the `cat-name` input
    - _Requirements: 8.2, 8.3, 8.4_
  - [x] 8.4 Implement the theme toggle handler
    - On click of `#theme-toggle`, toggle `state.theme` between `'light'` and `'dark'`
    - Apply `document.documentElement.setAttribute('data-theme', state.theme)`
    - Call `saveState(state)`
    - _Requirements: 10.1, 10.2, 10.3, 10.4_
  - [x] 8.5 Implement `init()`
    - Call `loadState()` and assign the result to `state`
    - If `loadState()` signaled a storage error, render the dismissible error banner in the DOM
    - Apply the persisted theme via `document.documentElement.setAttribute('data-theme', state.theme)`
    - Call `renderCategoryOptions`, `renderBalance`, `renderList`, `renderMonthlySummary`
    - Create the Chart.js instance on `<canvas id="spending-chart">` and store it in a module-scoped variable; call `renderChart` with the initial data
    - If `window.Chart` is undefined (CDN failed), hide the canvas and show the CDN-failure fallback message
    - Attach all event listeners (form submit, list click, cat-add click, theme-toggle click)
    - Register `init` on `DOMContentLoaded`
    - _Requirements: 2.4, 4.6, 5.3, 5.4, 6.2_

- [x] 9. Integrate Chart.js (single instance, in-place update)
  - [x] 9.1 Create the Chart.js instance in `init()`
    - Instantiate `new Chart(canvas, { type: 'pie', data: { labels: [], datasets: [{ data: [] }] }, options: { ... } })`
    - Store the instance in a module-scoped `let chartInstance` variable
    - Configure `options.plugins.legend` and `options.plugins.tooltip` to show category name and percentage
    - _Requirements: 4.1, 4.2, 4.6_
  - [x] 9.2 Wire `renderChart` to use the single instance
    - Ensure `renderChart` only mutates `chartInstance.data` and calls `chartInstance.update()` — never `new Chart()`
    - Assign a distinct color to each category slice (define a static palette array; cycle if categories exceed palette length)
    - _Requirements: 4.1, 4.3, 4.4, 4.5_

- [x] 10. Checkpoint — verify core MVP works end-to-end
  - Open `index.html` directly in a browser (no server needed)
  - Confirm: adding a transaction updates the balance, list, and chart; deleting a transaction updates all three; refreshing the page restores all data from `localStorage`
  - Ensure all tests pass, ask the user if questions arise.

- [x] 11. Implement dark/light mode toggle (visual polish)
  - [x] 11.1 Finalize CSS variable values for both themes
    - Verify dark-theme variables produce sufficient contrast (WCAG AA minimum)
    - Ensure the chart canvas background and legend text also respect the active theme
    - _Requirements: 10.3, 10.4_
  - [x] 11.2 Update theme-toggle button label
    - Show `☀️ Light` when dark mode is active and `🌙 Dark` when light mode is active so the button describes the action, not the current state
    - Update the label inside the toggle handler implemented in task 8.4
    - _Requirements: 10.1_

- [x] 12. Implement custom categories feature
  - [x] 12.1 Ensure `renderCategoryOptions` reflects custom categories
    - Verify that after `validateCategory` passes and the category is pushed to `state.categories`, `renderCategoryOptions` immediately makes the new option available in `<select id="tx-category">`
    - _Requirements: 8.2_
  - [x] 12.2 Verify custom categories survive a page reload
    - Confirm `saveState` serializes `state.categories` and `loadState` restores it, so custom categories appear in the selector after refresh
    - _Requirements: 8.4_

- [x] 13. Implement monthly summary view
  - [x] 13.1 Ensure `groupByMonth` sorts keys newest-first
    - Sort the `YYYY-MM` keys in descending order before building the output object so `renderMonthlySummary` can iterate in insertion order
    - _Requirements: 9.3_
  - [x] 13.2 Ensure `renderMonthlySummary` is called on every state change
    - Confirm the form submit handler (8.1) and delete handler (8.2) both call `renderMonthlySummary(groupByMonth(state.transactions))`
    - _Requirements: 9.4_

- [x] 14. Final checkpoint — full feature verification
  - Open `index.html` in a browser and verify all optional features work: dark/light toggle persists across reload, custom categories appear in the form selector and persist, monthly summary updates on add/delete and shows months in reverse order
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP — none are present here because no automated test files are generated per project constraints
- Each task references specific requirements for traceability
- Checkpoints (tasks 10 and 14) are manual browser verification steps, not terminal commands
- The Chart.js instance must never be destroyed and recreated — always update in place to avoid canvas memory leaks
- `crypto.randomUUID()` is available in all modern browsers; the `Date.now()` fallback covers older environments
