# Design Document: Expense & Budget Visualizer

## Overview

The Expense & Budget Visualizer is a fully client-side single-page application (SPA) delivered as three static files: `index.html`, `css/style.css`, and `js/app.js`. There is no server, no build step, and no framework. All state is held in memory during a session and persisted to `localStorage` between sessions. Chart.js is loaded from a CDN to render the spending pie chart.

The application supports four MVP features — transaction input, transaction list, balance display, and pie chart — plus three optional enhancements: custom categories, monthly summary view, and dark/light mode toggle.

### Goals

- Zero-dependency runtime (except Chart.js via CDN)
- Instant load from a local file or static host
- Predictable, testable pure-function core with thin DOM-manipulation wrappers
- Graceful degradation when `localStorage` is unavailable

---

## Architecture

The application follows a **unidirectional data flow** pattern without a framework:

```
User Action
    │
    ▼
Event Handler (js/app.js)
    │
    ▼
State Mutation (pure functions on the in-memory state array)
    │
    ├──► Storage Layer  (localStorage read/write)
    │
    └──► Render Layer   (DOM update + Chart.js update)
```

All business logic (validation, aggregation, filtering) lives in **pure functions** that take data and return data. DOM manipulation and Chart.js calls are isolated in **render functions** that are called only after state has been updated. This separation makes the logic independently testable without a browser.

### Module Boundaries (within `js/app.js`)

| Section | Responsibility |
|---|---|
| `State` | In-memory array of transactions + categories + theme preference |
| `Storage` | `loadState()` / `saveState()` wrappers around `localStorage` |
| `Validation` | Pure functions: `validateTransaction()`, `validateCategory()` |
| `Aggregation` | Pure functions: `sumAll()`, `groupByCategory()`, `groupByMonth()` |
| `Render` | DOM-mutation functions: `renderList()`, `renderBalance()`, `renderChart()`, `renderMonthlySummary()` |
| `EventHandlers` | `init()` + `addEventListener` wiring |

---

## Components and Interfaces

### HTML Structure (`index.html`)

```
<body>
  <header>
    <h1>Expense & Budget Visualizer</h1>
    <button id="theme-toggle">🌙 / ☀️</button>          <!-- Req 10 -->
  </header>

  <main>
    <!-- Balance Display -->
    <section id="balance-section">
      <span id="balance-amount">$0.00</span>             <!-- Req 3 -->
    </section>

    <!-- Input Form -->
    <section id="form-section">
      <form id="transaction-form">                        <!-- Req 1 -->
        <input id="tx-name"   type="text"   />
        <input id="tx-amount" type="number" min="0.01" step="0.01" />
        <select id="tx-category">…</select>
        <button type="submit">Add</button>
        <p id="form-error" aria-live="polite"></p>
      </form>
    </section>

    <!-- Custom Category Manager -->
    <section id="category-manager">                       <!-- Req 8 -->
      <input id="cat-name" type="text" />
      <button id="cat-add">Add Category</button>
      <p id="cat-error" aria-live="polite"></p>
    </section>

    <!-- Chart -->
    <section id="chart-section">
      <canvas id="spending-chart"></canvas>               <!-- Req 4 -->
      <p id="chart-placeholder">No data yet.</p>
    </section>

    <!-- Transaction List -->
    <section id="list-section">
      <ul id="transaction-list"></ul>                     <!-- Req 2 -->
    </section>

    <!-- Monthly Summary -->
    <section id="monthly-summary">                        <!-- Req 9 -->
      <div id="monthly-content"></div>
    </section>
  </main>
</body>
```

### JavaScript Public Interface (key functions)

```js
// Validation (pure)
validateTransaction(name, amount, category) → { valid: bool, errors: string[] }
validateCategory(name, existingCategories) → { valid: bool, error: string }

// Aggregation (pure)
sumAll(transactions) → number
groupByCategory(transactions) → { [category]: number }
groupByMonth(transactions) → { [YYYY-MM]: Transaction[] }

// Storage
loadState() → { transactions: Transaction[], categories: string[], theme: string }
saveState(state) → void   // writes to localStorage; swallows errors

// Render (side-effectful)
renderList(transactions)
renderBalance(total)
renderChart(chartInstance, groupedData, hasData)
renderMonthlySummary(groupedByMonth)
renderCategoryOptions(categories)

// Entry point
init()   // called on DOMContentLoaded
```

### Chart.js Integration

Chart.js is loaded via CDN in `index.html`:

```html
<script src="https://cdn.jsdelivr.net/npm/chart.js@4/dist/chart.umd.min.js"></script>
```

A single `Chart` instance is created on `init()` and **updated in place** (never destroyed and recreated) using `chart.data = …; chart.update()`. This avoids canvas memory leaks.

---

## Data Models

### Transaction

```js
/**
 * @typedef {Object} Transaction
 * @property {string} id        - UUID v4 (crypto.randomUUID or Date.now fallback)
 * @property {string} name      - Non-empty display name
 * @property {number} amount    - Positive float, stored as-is (display rounds to 2dp)
 * @property {string} category  - One of the active category list
 * @property {string} timestamp - ISO 8601 string (new Date().toISOString())
 */
```

### AppState

```js
/**
 * @typedef {Object} AppState
 * @property {Transaction[]} transactions  - Ordered array, newest first
 * @property {string[]}      categories   - Active category names (includes defaults + custom)
 * @property {string}        theme        - 'light' | 'dark'
 */
```

### localStorage Schema

Key: `expense_visualizer_state`

Value: JSON-serialized `AppState` object.

```json
{
  "transactions": [
    {
      "id": "abc-123",
      "name": "Coffee",
      "amount": 3.50,
      "category": "Food",
      "timestamp": "2024-01-15T09:30:00.000Z"
    }
  ],
  "categories": ["Food", "Transport", "Fun"],
  "theme": "light"
}
```

Default categories are `["Food", "Transport", "Fun"]`. Custom categories are appended to this array and persisted in the same key.

### Validation Rules

| Field | Rule |
|---|---|
| `name` | Non-empty after trimming whitespace |
| `amount` | Parseable as a finite number AND > 0 |
| `category` | Must be a value present in the current categories list |
| Custom category name | Non-empty after trim AND not already in categories list (case-insensitive) |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

The pure-function core of this application (validation, aggregation, storage serialization) is well-suited to property-based testing. The properties below are derived from the acceptance criteria and are intended to be implemented using a property-based testing library (e.g., [fast-check](https://github.com/dubzzz/fast-check) for JavaScript).

---

### Property 1: Valid transaction addition round-trip

*For any* valid transaction (non-empty name, positive numeric amount, known category), calling `addTransaction()` should increase the transaction list length by exactly one, and the new transaction should be retrievable from the state with all its original field values intact.

**Validates: Requirements 1.4, 5.1**

---

### Property 2: Invalid transaction input is rejected

*For any* transaction input where at least one field is invalid — including an empty or whitespace-only name, a zero or negative amount, a non-numeric amount string, or a missing category — `validateTransaction()` should return `valid: false` and the transaction list should remain unchanged.

**Validates: Requirements 1.5, 1.6**

---

### Property 3: Transaction list renders all entries in newest-first order

*For any* non-empty array of transactions with distinct timestamps, `renderList()` should produce DOM output that contains every transaction's name, amount, and category, and the entries should appear in reverse chronological order (most recent timestamp first).

**Validates: Requirements 2.1, 2.3**

---

### Property 4: Delete transaction round-trip

*For any* list of two or more transactions, deleting a transaction by its `id` should result in that transaction being absent from both the in-memory state and from the value returned by `loadState()`, while all other transactions remain present and unchanged.

**Validates: Requirements 2.5, 5.2**

---

### Property 5: Persistence round-trip

*For any* valid `AppState` object (arbitrary transactions, categories, and theme), serializing it with `saveState()` and then deserializing it with `loadState()` should produce a state that is deeply equal to the original.

**Validates: Requirements 2.4, 5.3**

---

### Property 6: Balance sum correctness

*For any* array of transactions with positive numeric amounts, `sumAll()` should return a value equal to the arithmetic sum of all `amount` fields, and `sumAll([])` should return exactly `0`.

**Validates: Requirements 3.1, 3.4**

---

### Property 7: Category aggregation correctness

*For any* array of transactions spanning one or more categories, `groupByCategory()` should return an object where each key is a category name present in the input and each value equals the sum of `amount` fields for transactions in that category. No category absent from the input should appear in the output.

**Validates: Requirements 4.1**

---

### Property 8: Custom category validation and persistence round-trip

*For any* non-empty, non-duplicate category name, `validateCategory()` should return `valid: true`, the category should be added to the categories list, and after `saveState()` / `loadState()` the category should still be present. Conversely, for any empty, whitespace-only, or duplicate name, `validateCategory()` should return `valid: false` and the categories list should be unchanged.

**Validates: Requirements 8.2, 8.3, 8.4**

---

### Property 9: Monthly grouping correctness and ordering

*For any* array of transactions with timestamps spanning multiple calendar months, `groupByMonth()` should return an object where each key is a `YYYY-MM` string, each key's transaction array contains exactly the transactions whose timestamp falls in that month, and the keys — when sorted — appear in reverse chronological order (most recent month first).

**Validates: Requirements 9.1, 9.2, 9.3**

---

### Property 10: Theme toggle persistence round-trip

*For any* initial theme value (`'light'` or `'dark'`), toggling the theme should switch it to the other value; toggling again should return to the original value. Additionally, after `saveState()` / `loadState()`, the theme value should equal the value that was saved.

**Validates: Requirements 10.1, 10.2**

---

## Error Handling

### localStorage Unavailability

`saveState()` and `loadState()` are wrapped in `try/catch`. If `localStorage` throws (e.g., in a sandboxed iframe, private browsing with storage blocked, or quota exceeded), the app:

- On load: initializes with the default empty state and renders a dismissible banner: *"Could not load saved data. Storage may be unavailable."*
- On save: silently swallows the error (data is still in memory for the current session) and optionally shows a non-blocking toast: *"Changes could not be saved."*

### JSON Parse Errors

If `localStorage` contains a value that is not valid JSON (e.g., corrupted data), `loadState()` catches the `SyntaxError`, logs it to `console.warn`, and returns the default empty state. The same informational banner is shown.

### Chart.js CDN Failure

If the Chart.js CDN script fails to load (network error, ad blocker), the `<canvas>` element is hidden and a fallback message is shown: *"Chart unavailable — could not load charting library."* The rest of the app continues to function normally.

### Form Validation Errors

Validation errors are displayed inline in a `<p id="form-error">` element with `aria-live="polite"` so screen readers announce them. Errors are cleared on the next successful submission or when the user begins editing a field.

### Invalid Transaction ID on Delete

If a delete is triggered for an `id` that does not exist in the current state (e.g., a race condition or stale DOM), the operation is a no-op and no error is shown.

---

## Testing Strategy

> **Note:** Per the project constraints, no test files are generated as part of this spec. The testing strategy below describes how the correctness properties and acceptance criteria *should* be verified if a test suite is added in the future.

### Approach

The application's pure-function core is designed to be testable without a browser. The recommended approach is:

1. **Property-based tests** for the ten correctness properties above, using [fast-check](https://github.com/dubzzz/fast-check).
2. **Example-based unit tests** for specific scenarios (form reset after add, balance update after delete, empty-state placeholder).
3. **Smoke / manual tests** for structural, visual, and cross-browser requirements.

### Why PBT Applies Here

The core logic functions (`validateTransaction`, `validateCategory`, `sumAll`, `groupByCategory`, `groupByMonth`, `saveState`/`loadState`) are pure or near-pure functions with well-defined input/output contracts. Input variation is meaningful — different amounts, names, categories, timestamps, and combinations of these reveal edge cases that example-based tests would miss. Running 100+ iterations per property is cost-effective because all operations are in-memory.

### Property Test Configuration

- Minimum **100 iterations** per property test.
- Each test tagged with: `Feature: expense-budget-visualizer, Property N: <property_text>`
- Mock `localStorage` using a simple in-memory map to keep tests environment-independent.

### Unit Test Focus Areas

| Area | Test Type | Notes |
|---|---|---|
| Form reset after successful add | Example | Verify all fields cleared |
| Balance updates reactively | Example | Add then check displayed value |
| Chart placeholder on empty state | Example | Verify placeholder visible |
| Monthly summary updates on add/delete | Example | Verify summary reflects change |
| Storage error banner display | Edge case | Mock localStorage to throw |
| JSON parse error recovery | Edge case | Write invalid JSON to localStorage key |

### Smoke / Manual Tests

| Check | Method |
|---|---|
| DOM structure (inputs, selectors, canvas) | Browser DevTools or automated DOM query |
| Chart.js CDN loads | Network tab inspection |
| Cross-browser (Chrome, Firefox, Edge, Safari) | Manual testing |
| Standalone file open (no server) | Open index.html directly |
| Dark/light mode visual appearance | Manual visual inspection |
| Scrollable transaction list | Manual with many entries |

### Mermaid: Test Coverage Map

```mermaid
graph TD
    P1[Property 1: Add round-trip] --> R1_4[Req 1.4]
    P1 --> R5_1[Req 5.1]
    P2[Property 2: Invalid input rejected] --> R1_5[Req 1.5]
    P2 --> R1_6[Req 1.6]
    P3[Property 3: List renders newest-first] --> R2_1[Req 2.1]
    P3 --> R2_3[Req 2.3]
    P4[Property 4: Delete round-trip] --> R2_5[Req 2.5]
    P4 --> R5_2[Req 5.2]
    P5[Property 5: Persistence round-trip] --> R2_4[Req 2.4]
    P5 --> R5_3[Req 5.3]
    P6[Property 6: Balance sum] --> R3_1[Req 3.1]
    P6 --> R3_4[Req 3.4]
    P7[Property 7: Category aggregation] --> R4_1[Req 4.1]
    P8[Property 8: Custom category] --> R8_2[Req 8.2]
    P8 --> R8_3[Req 8.3]
    P8 --> R8_4[Req 8.4]
    P9[Property 9: Monthly grouping] --> R9_1[Req 9.1]
    P9 --> R9_2[Req 9.2]
    P9 --> R9_3[Req 9.3]
    P10[Property 10: Theme toggle] --> R10_1[Req 10.1]
    P10 --> R10_2[Req 10.2]
```
