// Expense & Budget Visualizer — application logic

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULT_CATEGORIES = ['Food', 'Transport', 'Fun'];
const STORAGE_KEY = 'expense_visualizer_state';

// ─── State ────────────────────────────────────────────────────────────────────

let state = {
  transactions: [],
  categories: [...DEFAULT_CATEGORIES],
  theme: 'light',
};

// ─── Storage ──────────────────────────────────────────────────────────────────

let storageLoadError = false;

function loadState() {
  const defaultState = {
    transactions: [],
    categories: [...DEFAULT_CATEGORIES],
    theme: 'light',
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return defaultState;

    const parsed = JSON.parse(raw);
    return {
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : defaultState.transactions,
      categories:   Array.isArray(parsed.categories)   ? parsed.categories   : defaultState.categories,
      theme:        typeof parsed.theme === 'string'    ? parsed.theme        : defaultState.theme,
    };
  } catch (err) {
    console.warn('[expense-visualizer] Failed to load state:', err);
    storageLoadError = true;
    return defaultState;
  }
}

function saveState(appState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  } catch (err) {
    // swallow — data stays in memory for this session
  }
}

// ─── Validation ───────────────────────────────────────────────────────────────

function validateTransaction(name, amount, category) {
  const errors = [];

  if (!name || name.trim() === '') {
    errors.push('Name is required');
  }

  const numericAmount = Number(amount);
  if (!isFinite(numericAmount) || numericAmount <= 0) {
    errors.push('Amount must be a positive number');
  }

  if (!category || !state.categories.includes(category)) {
    errors.push('Category is required');
  }

  return { valid: errors.length === 0, errors };
}

function validateCategory(name, existingCategories) {
  if (!name || name.trim() === '') {
    return { valid: false, error: 'Category name is required' };
  }

  const normalised = name.trim().toLowerCase();
  const isDuplicate = existingCategories.some(
    function (cat) { return cat.toLowerCase() === normalised; }
  );

  if (isDuplicate) {
    return { valid: false, error: 'Category already exists' };
  }

  return { valid: true, error: '' };
}

// ─── Aggregation ──────────────────────────────────────────────────────────────

function sumAll(transactions) {
  return transactions.reduce(function (total, tx) { return total + tx.amount; }, 0);
}

function groupByCategory(transactions) {
  return transactions.reduce(function (acc, tx) {
    acc[tx.category] = (acc[tx.category] || 0) + tx.amount;
    return acc;
  }, {});
}

function groupByMonth(transactions) {
  var map = {};
  for (var i = 0; i < transactions.length; i++) {
    var tx = transactions[i];
    var key = tx.timestamp.slice(0, 7); // "YYYY-MM"
    if (!map[key]) map[key] = [];
    map[key].push(tx);
  }

  var sortedKeys = Object.keys(map).sort(function (a, b) {
    return a < b ? 1 : -1; // newest first
  });

  var result = {};
  for (var j = 0; j < sortedKeys.length; j++) {
    result[sortedKeys[j]] = map[sortedKeys[j]];
  }
  return result;
}

// ─── Render ───────────────────────────────────────────────────────────────────

function renderCategoryOptions(categories) {
  var select = document.getElementById('tx-category');
  select.innerHTML = '';
  for (var i = 0; i < categories.length; i++) {
    var option = document.createElement('option');
    option.value = categories[i];
    option.textContent = categories[i];
    select.appendChild(option);
  }
}

function renderBalance(total) {
  var el = document.getElementById('balance-amount');
  el.textContent = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(total);
}

function renderList(transactions) {
  var ul = document.getElementById('transaction-list');
  ul.innerHTML = '';

  for (var i = 0; i < transactions.length; i++) {
    var tx = transactions[i];

    var li = document.createElement('li');
    li.className = 'tx-item';

    var nameSpan = document.createElement('span');
    nameSpan.className = 'tx-name';
    nameSpan.textContent = tx.name;

    var amountSpan = document.createElement('span');
    amountSpan.className = 'tx-amount';
    amountSpan.textContent = '$' + tx.amount.toFixed(2);

    var categorySpan = document.createElement('span');
    categorySpan.className = 'tx-category';
    categorySpan.textContent = tx.category;

    var deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'tx-delete';
    deleteBtn.textContent = '\u2715';
    deleteBtn.setAttribute('data-id', tx.id);
    deleteBtn.setAttribute('aria-label', 'Delete transaction: ' + tx.name);

    li.appendChild(nameSpan);
    li.appendChild(amountSpan);
    li.appendChild(categorySpan);
    li.appendChild(deleteBtn);
    ul.appendChild(li);
  }
}

function renderChart(chartInst, groupedData, hasData) {
  var canvas = document.getElementById('spending-chart');
  var placeholder = document.getElementById('chart-placeholder');

  if (!chartInst) return;

  if (!hasData) {
    canvas.style.display = 'none';
    placeholder.style.display = '';
    return;
  }

  canvas.style.display = '';
  placeholder.style.display = 'none';

  var labels  = Object.keys(groupedData);
  var data    = Object.values(groupedData);
  var colours = labels.map(function (_, i) {
    return CHART_COLOURS[i % CHART_COLOURS.length];
  });

  chartInst.data.labels                      = labels;
  chartInst.data.datasets[0].data            = data;
  chartInst.data.datasets[0].backgroundColor = colours;
  chartInst.update();
}

function renderMonthlySummary(groupedByMonth) {
  var container = document.getElementById('monthly-content');
  container.innerHTML = '';

  var months = Object.keys(groupedByMonth);

  if (months.length === 0) {
    var empty = document.createElement('p');
    empty.textContent = 'No transactions yet.';
    container.appendChild(empty);
    return;
  }

  for (var m = 0; m < months.length; m++) {
    var monthKey = months[m];
    var txs = groupedByMonth[monthKey];

    var parts = monthKey.split('-');
    var label = new Date(Number(parts[0]), Number(parts[1]) - 1, 1)
      .toLocaleString('en-US', { month: 'long', year: 'numeric' });

    var section = document.createElement('div');
    section.className = 'month-group';

    var heading = document.createElement('h3');
    heading.className = 'month-heading';
    heading.textContent = label;
    section.appendChild(heading);

    var ul = document.createElement('ul');
    ul.className = 'month-tx-list';

    var monthTotal = 0;
    for (var t = 0; t < txs.length; t++) {
      var tx = txs[t];
      monthTotal += tx.amount;

      var li = document.createElement('li');

      var nameSpan = document.createElement('span');
      nameSpan.className = 'tx-name';
      nameSpan.textContent = tx.name;

      var amountSpan = document.createElement('span');
      amountSpan.className = 'tx-amount';
      amountSpan.textContent = '$' + tx.amount.toFixed(2);

      var categorySpan = document.createElement('span');
      categorySpan.className = 'tx-category';
      categorySpan.textContent = tx.category;

      li.appendChild(nameSpan);
      li.appendChild(amountSpan);
      li.appendChild(categorySpan);
      ul.appendChild(li);
    }

    section.appendChild(ul);

    var totalEl = document.createElement('p');
    totalEl.className = 'month-total';
    totalEl.textContent = 'Month total: $' + monthTotal.toFixed(2);
    section.appendChild(totalEl);

    container.appendChild(section);
  }
}

// ─── Theme helpers ────────────────────────────────────────────────────────────

function getCSSVar(property) {
  return getComputedStyle(document.documentElement).getPropertyValue(property).trim();
}

function updateThemeToggleLabel() {
  var btn = document.getElementById('theme-toggle');
  if (!btn) return;
  if (state.theme === 'dark') {
    btn.textContent = '\u2600\ufe0f Light';
    btn.setAttribute('aria-label', 'Switch to light mode');
  } else {
    btn.textContent = '\ud83c\udf19 Dark';
    btn.setAttribute('aria-label', 'Switch to dark mode');
  }
}

function applyChartTheme() {
  if (!chartInstance) return;
  var legendColor = getCSSVar('--chart-text');
  chartInstance.options.plugins.legend.labels = { color: legendColor };
  chartInstance.update();
}

// ─── Event handlers ───────────────────────────────────────────────────────────

function handleThemeToggle() {
  state.theme = state.theme === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', state.theme);
  updateThemeToggleLabel();
  applyChartTheme();
  saveState(state);
}

function handleFormSubmit(event) {
  event.preventDefault();

  var nameInput     = document.getElementById('tx-name');
  var amountInput   = document.getElementById('tx-amount');
  var categoryInput = document.getElementById('tx-category');
  var formError     = document.getElementById('form-error');

  var name     = nameInput.value;
  var amount   = amountInput.value;
  var category = categoryInput.value;

  var result = validateTransaction(name, amount, category);

  if (!result.valid) {
    formError.textContent = result.errors.join(' \u00b7 ');
    return;
  }

  var transaction = {
    id: (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : String(Date.now()),
    name:      name.trim(),
    amount:    parseFloat(amount),
    category:  category,
    timestamp: new Date().toISOString(),
  };

  state.transactions.unshift(transaction);
  saveState(state);

  var grouped = groupByCategory(state.transactions);
  renderBalance(sumAll(state.transactions));
  renderList(state.transactions);
  renderChart(chartInstance, grouped, state.transactions.length > 0);
  renderMonthlySummary(groupByMonth(state.transactions));

  event.target.reset();
  formError.textContent = '';
}

function handleListClick(event) {
  var id = event.target.dataset.id;
  if (!id) return;

  state.transactions = state.transactions.filter(function (tx) {
    return tx.id !== id;
  });
  saveState(state);

  var grouped = groupByCategory(state.transactions);
  renderBalance(sumAll(state.transactions));
  renderList(state.transactions);
  renderChart(chartInstance, grouped, state.transactions.length > 0);
  renderMonthlySummary(groupByMonth(state.transactions));
}

function handleCategoryAdd() {
  var catInput = document.getElementById('cat-name');
  var catError = document.getElementById('cat-error');
  var name     = catInput.value;

  var result = validateCategory(name, state.categories);

  if (!result.valid) {
    catError.textContent = result.error;
    return;
  }

  state.categories.push(name.trim());
  saveState(state);
  renderCategoryOptions(state.categories);

  catError.textContent = '';
  catInput.value = '';
}

// ─── Chart instance & palette ─────────────────────────────────────────────────

var chartInstance = null;

var CHART_COLOURS = [
  '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0',
  '#9966FF', '#FF9F40', '#C9CBCF', '#E7E9ED',
];

var canvasBgPlugin = {
  id: 'canvasBgPlugin',
  beforeDraw: function (chart) {
    var ctx = chart.canvas.getContext('2d');
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = getCSSVar('--chart-bg') || '#ffffff';
    ctx.fillRect(0, 0, chart.width, chart.height);
    ctx.restore();
  },
};

// ─── init ─────────────────────────────────────────────────────────────────────

function init() {
  state = loadState();

  // Storage error banner
  if (storageLoadError) {
    var banner = document.createElement('div');
    banner.id = 'storage-error-banner';
    banner.setAttribute('role', 'alert');
    banner.style.cssText = 'background:#e53e3e;color:#fff;padding:0.75rem 1rem;text-align:center;';
    banner.innerHTML = 'Could not load saved data. Storage may be unavailable. '
      + '<button id="dismiss-banner" style="margin-left:1rem;background:none;border:1px solid #fff;color:#fff;cursor:pointer;padding:0.2rem 0.5rem;border-radius:4px;">Dismiss</button>';
    document.body.insertAdjacentElement('afterbegin', banner);
    document.getElementById('dismiss-banner').addEventListener('click', function () {
      banner.remove();
    });
  }

  // Apply persisted theme
  document.documentElement.setAttribute('data-theme', state.theme);
  updateThemeToggleLabel();

  // Initial renders
  renderCategoryOptions(state.categories);
  renderBalance(sumAll(state.transactions));
  renderList(state.transactions);
  renderMonthlySummary(groupByMonth(state.transactions));

  // Chart.js init
  var canvas = document.getElementById('spending-chart');

  if (typeof window.Chart === 'undefined') {
    canvas.style.display = 'none';
    var placeholder = document.getElementById('chart-placeholder');
    placeholder.textContent = 'Chart unavailable \u2014 could not load charting library.';
    placeholder.style.display = '';
  } else {
    var grouped       = groupByCategory(state.transactions);
    var labels        = Object.keys(grouped);
    var data          = Object.values(grouped);
    var hasData       = state.transactions.length > 0;
    var initialColours = labels.map(function (_, i) {
      return CHART_COLOURS[i % CHART_COLOURS.length];
    });

    chartInstance = new window.Chart(canvas, {
      type: 'pie',
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: initialColours,
        }],
      },
      options: {
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: { color: getCSSVar('--chart-text') },
          },
          tooltip: {
            callbacks: {
              label: function (context) {
                var total = context.dataset.data.reduce(function (s, v) { return s + v; }, 0);
                var pct   = total > 0
                  ? ((context.parsed / total) * 100).toFixed(1)
                  : '0.0';
                return context.label + ': $' + context.parsed.toFixed(2) + ' (' + pct + '%)';
              },
            },
          },
        },
      },
      plugins: [canvasBgPlugin],
    });

    renderChart(chartInstance, grouped, hasData);
  }

  // Event listeners
  document.getElementById('transaction-form').addEventListener('submit', handleFormSubmit);
  document.getElementById('transaction-list').addEventListener('click', handleListClick);
  document.getElementById('cat-add').addEventListener('click', handleCategoryAdd);
  document.getElementById('theme-toggle').addEventListener('click', handleThemeToggle);
}

document.addEventListener('DOMContentLoaded', init);
