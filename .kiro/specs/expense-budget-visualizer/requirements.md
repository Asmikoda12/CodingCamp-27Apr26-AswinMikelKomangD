# Requirements Document

## Introduction

The Expense & Budget Visualizer is a client-side web application that allows users to track personal expenses, categorize spending, and visualize their budget distribution through interactive charts. The application runs entirely in the browser with no backend server, persisting all data via the browser's Local Storage API. It is delivered as a single-page web app composed of one HTML file, one CSS file, and one JavaScript file, and may also be packaged as a browser extension.

The MVP includes an input form, a scrollable transaction list, a live total balance display, and a pie chart showing spending by category. Optional enhancements include custom categories, a monthly summary view, and a dark/light mode toggle.

---

## Glossary

- **App**: The Expense & Budget Visualizer web application.
- **Transaction**: A single expense record consisting of a name, an amount, and a category.
- **Category**: A label that classifies a transaction (e.g., Food, Transport, Fun, or a user-defined custom category).
- **Transaction_List**: The scrollable UI component that displays all stored transactions.
- **Balance_Display**: The UI component at the top of the page that shows the current total of all transaction amounts.
- **Chart**: The pie chart UI component that visualizes spending distribution by category.
- **Form**: The input form UI component used to create new transactions.
- **Storage**: The browser's Local Storage API used to persist transaction data client-side.
- **Category_Manager**: The UI component that allows users to create and manage custom categories.
- **Monthly_Summary**: The UI view that aggregates and displays transactions grouped by calendar month.
- **Theme_Toggle**: The UI control that switches the App between dark mode and light mode.

---

## Requirements

### Requirement 1: Transaction Input Form

**User Story:** As a user, I want to fill in a form with an item name, amount, and category, so that I can record a new expense quickly.

#### Acceptance Criteria

1. THE Form SHALL provide a text input field for the transaction name.
2. THE Form SHALL provide a numeric input field for the transaction amount.
3. THE Form SHALL provide a category selector containing at minimum the options: Food, Transport, and Fun.
4. WHEN the user submits the Form with all fields filled and a valid positive numeric amount, THE App SHALL add the transaction to the Transaction_List and persist it to Storage.
5. WHEN the user submits the Form with one or more empty fields, THE Form SHALL display a validation error message identifying the missing field(s) and SHALL NOT add a transaction.
6. WHEN the user submits the Form with a non-numeric or zero-or-negative amount, THE Form SHALL display a validation error message and SHALL NOT add a transaction.
7. WHEN a transaction is successfully added, THE Form SHALL reset all input fields to their default empty state.

---

### Requirement 2: Transaction List

**User Story:** As a user, I want to see a scrollable list of all my recorded transactions, so that I can review my spending history.

#### Acceptance Criteria

1. THE Transaction_List SHALL display all stored transactions, each showing the transaction name, amount, and category.
2. WHILE the number of transactions exceeds the visible area of the Transaction_List, THE Transaction_List SHALL be scrollable to reveal all entries.
3. THE Transaction_List SHALL display transactions in the order they were added, with the most recent transaction appearing at the top.
4. WHEN the App loads, THE Transaction_List SHALL populate from Storage and display all previously saved transactions.
5. WHEN the user activates the delete control on a transaction entry, THE App SHALL remove that transaction from the Transaction_List and from Storage.

---

### Requirement 3: Total Balance Display

**User Story:** As a user, I want to see my total spending balance at the top of the page, so that I always know how much I have spent in total.

#### Acceptance Criteria

1. THE Balance_Display SHALL show the sum of all transaction amounts currently in Storage.
2. WHEN a transaction is added, THE Balance_Display SHALL update to reflect the new total without requiring a page reload.
3. WHEN a transaction is deleted, THE Balance_Display SHALL update to reflect the new total without requiring a page reload.
4. WHEN Storage contains no transactions, THE Balance_Display SHALL show a total of zero.

---

### Requirement 4: Spending Distribution Chart

**User Story:** As a user, I want to see a pie chart of my spending by category, so that I can understand where my money is going at a glance.

#### Acceptance Criteria

1. THE Chart SHALL render as a pie chart displaying each category's share of total spending as a proportional segment.
2. THE Chart SHALL label each segment with the corresponding category name and its percentage of total spending.
3. WHEN a transaction is added, THE Chart SHALL update to reflect the new spending distribution without requiring a page reload.
4. WHEN a transaction is deleted, THE Chart SHALL update to reflect the new spending distribution without requiring a page reload.
5. WHEN Storage contains no transactions, THE Chart SHALL display an empty or placeholder state indicating no data is available.
6. THE App SHALL use Chart.js or an equivalent lightweight chart library loaded via CDN to render the Chart.

---

### Requirement 5: Data Persistence

**User Story:** As a user, I want my transactions to be saved between browser sessions, so that I do not lose my expense history when I close or refresh the page.

#### Acceptance Criteria

1. WHEN a transaction is added, THE App SHALL write the updated transaction list to Storage immediately.
2. WHEN a transaction is deleted, THE App SHALL write the updated transaction list to Storage immediately.
3. WHEN the App initializes, THE App SHALL read all transactions from Storage and restore the Transaction_List, Balance_Display, and Chart to reflect the persisted data.
4. IF Storage is unavailable or returns a parse error, THEN THE App SHALL initialize with an empty transaction list and display an informational message to the user.

---

### Requirement 6: Browser and Deployment Compatibility

**User Story:** As a user, I want the App to work in any modern browser and optionally as a browser extension, so that I can use it in my preferred environment.

#### Acceptance Criteria

1. THE App SHALL function correctly in the current stable releases of Chrome, Firefox, Edge, and Safari.
2. THE App SHALL be deliverable as a standalone HTML file that can be opened directly in a browser without a server.
3. WHERE the App is packaged as a browser extension, THE App SHALL operate using only APIs available in the browser extension environment.

---

### Requirement 7: File and Code Structure

**User Story:** As a developer, I want the codebase to follow a strict single-file-per-type structure, so that the project remains simple and maintainable.

#### Acceptance Criteria

1. THE App SHALL contain exactly one HTML file as the entry point.
2. THE App SHALL contain exactly one CSS file located inside a `css/` directory.
3. THE App SHALL contain exactly one JavaScript file located inside a `js/` directory.
4. THE App SHALL NOT require any build tools, package managers, or compilation steps to run.

---

### Requirement 8: Custom Categories (Optional)

**User Story:** As a user, I want to define my own spending categories, so that I can tailor the App to my personal budgeting needs.

#### Acceptance Criteria

1. WHERE custom categories are enabled, THE Category_Manager SHALL provide an input field and a submit control for adding a new category name.
2. WHERE custom categories are enabled, WHEN the user submits a non-empty, unique category name, THE Category_Manager SHALL add the new category to the category selector in the Form.
3. WHERE custom categories are enabled, WHEN the user submits an empty or duplicate category name, THE Category_Manager SHALL display a validation error and SHALL NOT add the category.
4. WHERE custom categories are enabled, THE App SHALL persist custom categories to Storage so that they are available after a page reload.

---

### Requirement 9: Monthly Summary View (Optional)

**User Story:** As a user, I want to view a summary of my spending grouped by month, so that I can track how my expenses change over time.

#### Acceptance Criteria

1. WHERE the monthly summary view is enabled, THE Monthly_Summary SHALL display the total spending amount for each calendar month in which at least one transaction was recorded.
2. WHERE the monthly summary view is enabled, THE Monthly_Summary SHALL list each month's transactions individually, showing name, amount, and category for each entry.
3. WHERE the monthly summary view is enabled, WHEN the user navigates to the Monthly_Summary, THE App SHALL display months in reverse chronological order (most recent first).
4. WHERE the monthly summary view is enabled, WHEN a transaction is added or deleted, THE Monthly_Summary SHALL reflect the change if it is currently visible.

---

### Requirement 10: Dark/Light Mode Toggle (Optional)

**User Story:** As a user, I want to switch between dark and light display modes, so that I can use the App comfortably in different lighting conditions.

#### Acceptance Criteria

1. WHERE the theme toggle is enabled, THE Theme_Toggle SHALL switch the App's visual theme between dark mode and light mode when activated.
2. WHERE the theme toggle is enabled, THE App SHALL persist the user's theme preference to Storage so that the selected theme is restored on the next page load.
3. WHERE the theme toggle is enabled, WHILE dark mode is active, THE App SHALL apply a dark background with light foreground text and UI elements throughout all components.
4. WHERE the theme toggle is enabled, WHILE light mode is active, THE App SHALL apply a light background with dark foreground text and UI elements throughout all components.
