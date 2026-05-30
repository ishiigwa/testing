// Expense & Budget Visualizer
// Main application file

(function() {
  'use strict';
  
  // Constants
  const STORAGE_KEY = 'expense-tracker-transactions';
  
  // Category configurations
  const CATEGORIES = {
    FOOD: {
      name: 'Food',
      color: '#FF6384',
      icon: '🍔'
    },
    TRANSPORT: {
      name: 'Transport',
      color: '#36A2EB',
      icon: '🚗'
    },
    FUN: {
      name: 'Fun',
      color: '#FFCE56',
      icon: '🎉'
    }
  };
  
  // ============================================================================
  // Transaction Model and Utilities
  // ============================================================================
  
  /**
   * Generate a unique transaction ID
   * @returns {string} Unique ID in format "tx_{timestamp}_{random}"
   */
  function generateId() {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substr(2, 9);
    return `tx_${timestamp}_${random}`;
  }
  
  /**
   * Create a Transaction object
   * @param {string} itemName - Name of the expense item
   * @param {number} amount - Expense amount
   * @param {string} category - Category (Food, Transport, or Fun)
   * @returns {Object} Transaction object with id, itemName, amount, category, timestamp
   */
  function createTransaction(itemName, amount, category) {
    return {
      id: generateId(),
      itemName: itemName,
      amount: amount,
      category: category,
      timestamp: Date.now()
    };
  }
  
  // ============================================================================
  // Utility Functions
  // ============================================================================
  
  /**
   * Check if Local Storage is available and accessible
   * @returns {boolean} True if Local Storage is available, false otherwise
   */
  function isLocalStorageAvailable() {
    try {
      const test = '__storage_test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch (e) {
      return false;
    }
  }
  
  // ============================================================================
  // Storage Manager
  // ============================================================================
  
  /**
   * StorageManager handles all Local Storage operations for transactions
   */
  class StorageManager {
    constructor() {
      // Check if Local Storage is available
      this.isAvailable = isLocalStorageAvailable();
      
      // Show warning if Local Storage is unavailable
      if (!this.isAvailable) {
        console.warn('Local Storage is not available. Data will not persist between sessions.');
        this.showStorageWarning();
      }
      
      // In-memory fallback storage
      this.memoryStorage = [];
    }
    
    /**
     * Show user-friendly warning if Local Storage is unavailable
     */
    showStorageWarning() {
      const warningDiv = document.createElement('div');
      warningDiv.className = 'storage-warning';
      warningDiv.textContent = 'Warning: Local Storage is unavailable. Your data will not be saved when you close this page.';
      warningDiv.style.cssText = 'background-color: #fff3cd; color: #856404; padding: 1rem; margin: 1rem; border-radius: 4px; border: 1px solid #ffeaa7;';
      
      const container = document.querySelector('.container');
      if (container) {
        container.insertBefore(warningDiv, container.firstChild);
      }
    }
    
    /**
     * Save transactions array to Local Storage
     * @param {Array} transactions - Array of transaction objects to save
     */
    saveTransactions(transactions) {
      // If Local Storage is unavailable, use in-memory storage
      if (!this.isAvailable) {
        this.memoryStorage = [...transactions];
        return;
      }
      
      try {
        const serialized = JSON.stringify(transactions);
        localStorage.setItem(STORAGE_KEY, serialized);
      } catch (error) {
        // Handle quota exceeded errors
        if (error.name === 'QuotaExceededError') {
          console.error('Local Storage quota exceeded. Unable to save transactions.', error);
          
          // Display user-friendly error message
          const errorMessage = 'Storage quota exceeded. Please clear some data or delete old transactions.';
          this.showStorageError(errorMessage);
          
          throw new Error(errorMessage);
        } else {
          console.error('Failed to save transactions to Local Storage:', error);
          throw error;
        }
      }
    }
    
    /**
     * Display user-friendly error message for storage issues
     * @param {string} message - Error message to display
     */
    showStorageError(message) {
      // Check if error message already exists
      let errorDiv = document.querySelector('.storage-error');
      
      if (!errorDiv) {
        errorDiv = document.createElement('div');
        errorDiv.className = 'storage-error';
        errorDiv.style.cssText = 'background-color: #f8d7da; color: #721c24; padding: 1rem; margin: 1rem; border-radius: 4px; border: 1px solid #f5c6cb;';
        
        const container = document.querySelector('.container');
        if (container) {
          container.insertBefore(errorDiv, container.firstChild);
        }
      }
      
      errorDiv.textContent = message;
      
      // Auto-hide after 5 seconds
      setTimeout(() => {
        if (errorDiv && errorDiv.parentNode) {
          errorDiv.remove();
        }
      }, 5000);
    }
    
    /**
     * Load transactions array from Local Storage
     * @returns {Array} Array of transaction objects, or empty array if none exist
     */
    loadTransactions() {
      // If Local Storage is unavailable, return in-memory storage
      if (!this.isAvailable) {
        return [...this.memoryStorage];
      }
      
      try {
        const data = localStorage.getItem(STORAGE_KEY);
        
        // Return empty array if no data exists
        if (!data) {
          return [];
        }
        
        // Parse and return the data
        const transactions = JSON.parse(data);
        
        // Validate that we got an array
        if (!Array.isArray(transactions)) {
          console.warn('Stored data is not an array. Returning empty array.');
          return [];
        }
        
        return transactions;
      } catch (error) {
        // Handle corrupted data - catch JSON parse errors
        console.error('Failed to load transactions from Local Storage. Data may be corrupted.', error);
        
        // Clear corrupted data
        try {
          localStorage.removeItem(STORAGE_KEY);
          console.log('Corrupted data cleared from Local Storage.');
        } catch (clearError) {
          console.error('Failed to clear corrupted data:', clearError);
        }
        
        // Return empty array for corrupted data
        return [];
      }
    }
    
    /**
     * Clear all transactions from Local Storage
     */
    clearTransactions() {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (error) {
        console.error('Failed to clear transactions from Local Storage:', error);
        throw error;
      }
    }
  }
  
  // ============================================================================
  // Transaction Manager
  // ============================================================================
  
  /**
   * TransactionManager handles all transaction business logic
   */
  class TransactionManager {
    /**
     * Create a TransactionManager instance
     * @param {StorageManager} storageManager - StorageManager instance for persistence
     */
    constructor(storageManager) {
      this.storageManager = storageManager;
      this.transactions = this.storageManager.loadTransactions();
    }
    
    /**
     * Add a new transaction
     * @param {string} itemName - Name of the expense item
     * @param {number} amount - Expense amount
     * @param {string} category - Category (Food, Transport, or Fun)
     * @returns {Object} The created transaction object
     */
    addTransaction(itemName, amount, category) {
      // Create transaction object with unique ID and timestamp
      const transaction = createTransaction(itemName, amount, category);
      
      // Add to transactions array
      this.transactions.push(transaction);
      
      // Persist to storage
      this.storageManager.saveTransactions(this.transactions);
      
      // Return the created transaction
      return transaction;
    }
    
    /**
     * Delete a transaction by ID
     * @param {string} id - Transaction ID to delete
     * @returns {boolean} True if transaction was deleted, false if not found
     */
    deleteTransaction(id) {
      // Find the index of the transaction
      const initialLength = this.transactions.length;
      
      // Filter out the transaction with matching ID
      this.transactions = this.transactions.filter(tx => tx.id !== id);
      
      // Check if a transaction was actually removed
      const wasDeleted = this.transactions.length < initialLength;
      
      // Persist to storage if a transaction was deleted
      if (wasDeleted) {
        this.storageManager.saveTransactions(this.transactions);
      }
      
      return wasDeleted;
    }
    
    /**
     * Calculate the total balance (sum of all transaction amounts)
     * @returns {number} Total balance
     */
    calculateBalance() {
      return this.transactions.reduce((sum, tx) => sum + tx.amount, 0);
    }
    
    /**
     * Calculate spending totals by category
     * @returns {Object} Object with Food, Transport, Fun properties containing totals
     */
    getCategoryTotals() {
      // Initialize totals for all categories
      const totals = {
        Food: 0,
        Transport: 0,
        Fun: 0
      };
      
      // Sum amounts by category
      this.transactions.forEach(tx => {
        if (totals.hasOwnProperty(tx.category)) {
          totals[tx.category] += tx.amount;
        }
      });
      
      return totals;
    }
    
    /**
     * Get all transactions
     * @returns {Array} Array of all transaction objects
     */
    getAllTransactions() {
      return [...this.transactions]; // Return a copy to prevent external modification
    }
  }
  
  // ============================================================================
  // Form Controller
  // ============================================================================
  
  /**
   * FormController manages the transaction input form
   */
  class FormController {
    /**
     * Create a FormController instance
     * @param {HTMLFormElement} formElement - The form element to manage
     * @param {Function} onSubmit - Callback function to call on successful form submission
     */
    constructor(formElement, onSubmit) {
      // Store form element reference
      this.form = formElement;
      
      // Store callback
      this.onSubmit = onSubmit;
      
      // Get references to form inputs
      this.itemNameInput = formElement.querySelector('#item-name');
      this.amountInput = formElement.querySelector('#amount');
      this.categorySelect = formElement.querySelector('#category');
      this.errorMessageDiv = formElement.querySelector('#error-message');
      this.submitButton = formElement.querySelector('button[type="submit"]');
      
      // Bind submit event listener
      this.form.addEventListener('submit', this.handleSubmit.bind(this));
    }
    
    /**
     * Set loading state on the form
     * @param {boolean} isLoading - Whether the form is in loading state
     */
    setLoading(isLoading) {
      if (isLoading) {
        this.submitButton.classList.add('loading');
        this.submitButton.disabled = true;
        this.itemNameInput.disabled = true;
        this.amountInput.disabled = true;
        this.categorySelect.disabled = true;
      } else {
        this.submitButton.classList.remove('loading');
        this.submitButton.disabled = false;
        this.itemNameInput.disabled = false;
        this.amountInput.disabled = false;
        this.categorySelect.disabled = false;
      }
    }
    
    /**
     * Validate form inputs
     * @returns {Object} Object with valid boolean and errors array
     */
    validate() {
      const errors = [];
      
      // Check itemName is not empty (trim whitespace)
      if (!this.itemNameInput.value.trim()) {
        errors.push('Item name is required');
      }
      
      // Check amount is greater than 0
      const amount = parseFloat(this.amountInput.value);
      if (!this.amountInput.value || isNaN(amount) || amount <= 0) {
        errors.push('Amount must be greater than 0');
      }
      
      // Check category is selected
      if (!this.categorySelect.value) {
        errors.push('Category is required');
      }
      
      return {
        valid: errors.length === 0,
        errors: errors
      };
    }
    
    /**
     * Get form data values
     * @returns {Object} Object with itemName (trimmed), amount (parsed as float), and category
     */
    getFormData() {
      return {
        itemName: this.itemNameInput.value.trim(),
        amount: parseFloat(this.amountInput.value),
        category: this.categorySelect.value
      };
    }
    
    /**
     * Clear all form fields
     */
    clearForm() {
      this.itemNameInput.value = '';
      this.amountInput.value = '';
      this.categorySelect.value = '';
    }
    
    /**
     * Display error message
     * @param {string} message - Error message text to display
     */
    showError(message) {
      this.errorMessageDiv.textContent = message;
      this.errorMessageDiv.style.display = 'block';
      // Force reflow to ensure transition works
      this.errorMessageDiv.offsetHeight;
      this.errorMessageDiv.classList.add('show');
    }
    
    /**
     * Clear error message
     */
    clearError() {
      this.errorMessageDiv.classList.remove('show');
      // Wait for transition to complete before hiding
      setTimeout(() => {
        this.errorMessageDiv.textContent = '';
        this.errorMessageDiv.style.display = 'none';
      }, 200);
    }
    
    /**
     * Handle form submission
     * @param {Event} event - Form submit event
     */
    handleSubmit(event) {
      // Prevent default form submission
      event.preventDefault();
      
      // Clear any existing errors
      this.clearError();
      
      // Validate form
      const validation = this.validate();
      
      // If invalid, show errors
      if (!validation.valid) {
        this.showError(validation.errors.join(', '));
        return;
      }
      
      // If valid, get form data
      const formData = this.getFormData();
      
      // Set loading state
      this.setLoading(true);
      
      // Use setTimeout to simulate async operation and show loading state
      setTimeout(() => {
        // Call onSubmit callback with form data
        this.onSubmit(formData);
        
        // Clear form
        this.clearForm();
        
        // Remove loading state
        this.setLoading(false);
      }, 100);
    }
  }
  
  // ============================================================================
  // Balance Controller
  // ============================================================================
  
  /**
   * BalanceController manages the balance display
   */
  class BalanceController {
    /**
     * Create a BalanceController instance
     * @param {HTMLElement} balanceElement - The element to display the balance
     */
    constructor(balanceElement) {
      // Store reference to balance display element
      this.balanceElement = balanceElement;
    }
    
    /**
     * Update the displayed balance
     * @param {number} balance - The balance amount to display
     */
    updateBalance(balance) {
      // Format balance as currency with 2 decimal places
      const formattedBalance = `$${balance.toFixed(2)}`;
      
      // Add updating class for animation
      this.balanceElement.classList.add('updating');
      
      // Update balanceElement textContent with formatted value
      this.balanceElement.textContent = formattedBalance;
      
      // Remove updating class after animation completes
      setTimeout(() => {
        this.balanceElement.classList.remove('updating');
      }, 200);
    }
  }
  
  // ============================================================================
  // Transaction List Controller
  // ============================================================================
  
  /**
   * TransactionListController manages the transaction list display
   */
  class TransactionListController {
    /**
     * Create a TransactionListController instance
     * @param {HTMLElement} listElement - The container element for the transaction list
     * @param {Function} onDelete - Callback function to call when delete button is clicked
     */
    constructor(listElement, onDelete) {
      // Store reference to list container
      this.listElement = listElement;
      
      // Store delete callback
      this.onDelete = onDelete;
    }
    
    /**
     * Render all transactions in the list
     * @param {Array} transactions - Array of transaction objects to display
     */
    render(transactions) {
      // Clear existing list content
      this.listElement.innerHTML = '';
      
      // Handle empty state
      if (!transactions || transactions.length === 0) {
        const emptyMessage = document.createElement('p');
        emptyMessage.className = 'empty-state';
        emptyMessage.textContent = 'No transactions yet';
        this.listElement.appendChild(emptyMessage);
        return;
      }
      
      // Iterate through transactions and add each one
      transactions.forEach(transaction => {
        this.addTransactionElement(transaction);
      });
    }
    
    /**
     * Add a single transaction element to the list
     * @param {Object} transaction - Transaction object to display
     */
    addTransactionElement(transaction) {
      // Create transaction item div
      const transactionItem = document.createElement('div');
      transactionItem.className = 'transaction-item';
      transactionItem.setAttribute('data-id', transaction.id);
      
      // Create item info container
      const itemInfo = document.createElement('div');
      itemInfo.className = 'transaction-info';
      
      // Create item name element
      const itemName = document.createElement('span');
      itemName.className = 'transaction-name';
      itemName.textContent = transaction.itemName;
      
      // Create amount element with formatted value
      const amount = document.createElement('span');
      amount.className = 'transaction-amount';
      amount.textContent = `$${transaction.amount.toFixed(2)}`;
      
      // Create category badge
      const categoryBadge = document.createElement('span');
      categoryBadge.className = 'transaction-category';
      categoryBadge.setAttribute('data-category', transaction.category.toLowerCase());
      categoryBadge.textContent = transaction.category;
      
      // Create delete button
      const deleteButton = document.createElement('button');
      deleteButton.className = 'btn-delete';
      deleteButton.textContent = 'Delete';
      deleteButton.setAttribute('aria-label', `Delete ${transaction.itemName}`);
      
      // Attach click event listener to delete button
      deleteButton.addEventListener('click', () => {
        this.onDelete(transaction.id);
      });
      
      // Assemble the transaction item
      itemInfo.appendChild(itemName);
      itemInfo.appendChild(amount);
      itemInfo.appendChild(categoryBadge);
      
      transactionItem.appendChild(itemInfo);
      transactionItem.appendChild(deleteButton);
      
      // Append to list container
      this.listElement.appendChild(transactionItem);
    }
    
    /**
     * Remove a transaction element from the DOM
     * @param {string} id - Transaction ID to remove
     */
    removeTransactionElement(id) {
      // Find element with matching data-id attribute
      const element = this.listElement.querySelector(`[data-id="${id}"]`);
      
      // Remove element from DOM if found
      if (element) {
        element.remove();
      }
    }
  }
  
  // ============================================================================
  // Chart Controller
  // ============================================================================
  
  /**
   * ChartController manages the Chart.js pie chart visualization
   */
  class ChartController {
    /**
     * Create a ChartController instance
     * @param {HTMLCanvasElement} canvasElement - The canvas element for the chart
     */
    constructor(canvasElement) {
      // Store reference to canvas element
      this.canvas = canvasElement;
      
      // Initialize chart instance variable as null
      this.chart = null;
    }
    
    /**
     * Initialize the Chart.js instance
     */
    initialize() {
      try {
        // Check if Chart.js is available
        if (typeof Chart === 'undefined') {
          throw new Error('Chart.js library is not loaded');
        }
        
        // Create Chart.js configuration with type 'pie'
        const config = {
          type: 'pie',
          data: {
            // Set up initial empty data structure with Food, Transport, Fun labels
            labels: ['Food', 'Transport', 'Fun'],
            datasets: [{
              data: [0, 0, 0],
              backgroundColor: [
                CATEGORIES.FOOD.color,
                CATEGORIES.TRANSPORT.color,
                CATEGORIES.FUN.color
              ],
              borderWidth: 2,
              borderColor: '#ffffff'
            }]
          },
          options: {
            // Responsive configuration
            responsive: true,
            maintainAspectRatio: true,
            
            // Plugin configurations
            plugins: {
              legend: {
                display: true,
                position: 'bottom',
                labels: {
                  padding: 15,
                  font: {
                    size: 14
                  }
                }
              },
              tooltip: {
                enabled: true,
                callbacks: {
                  label: function(context) {
                    const label = context.label || '';
                    const value = context.parsed || 0;
                    return `${label}: $${value.toFixed(2)}`;
                  }
                }
              }
            }
          }
        };
        
        // Create new Chart instance and store reference
        this.chart = new Chart(this.canvas, config);
        
      } catch (error) {
        // Catch errors in ChartController.initialize
        console.error('Failed to initialize Chart.js:', error);
        
        // Hide chart section if initialization fails
        const chartSection = this.canvas.closest('.chart-section');
        if (chartSection) {
          chartSection.style.display = 'none';
        }
        
        // Log error to console and continue app functionality
        // Don't throw - allow the app to continue without the chart
      }
    }
    
    /**
     * Update chart with new category totals
     * @param {Object} categoryTotals - Object with Food, Transport, Fun properties
     */
    updateChart(categoryTotals) {
      // Check if chart is initialized
      if (!this.chart) {
        console.warn('Chart not initialized. Call initialize() first.');
        return;
      }
      
      // Extract data values for Food, Transport, Fun categories
      const foodTotal = categoryTotals.Food || 0;
      const transportTotal = categoryTotals.Transport || 0;
      const funTotal = categoryTotals.Fun || 0;
      
      // Handle empty state when all totals are zero
      const allZero = foodTotal === 0 && transportTotal === 0 && funTotal === 0;
      
      // Update chart data with new values
      this.chart.data.datasets[0].data = [foodTotal, transportTotal, funTotal];
      
      // If all values are zero, show a subtle indication
      if (allZero) {
        // Set minimal values to show the chart structure
        this.chart.data.datasets[0].data = [0, 0, 0];
      }
      
      // Call chart.update() to re-render
      this.chart.update();
    }
  }
  
  // ============================================================================
  // App Class
  // ============================================================================
  
  /**
   * App class - Main application controller that wires all components together
   */
  class App {
    /**
     * Create an App instance and initialize all managers and controllers
     */
    constructor() {
      // Initialize StorageManager
      this.storageManager = new StorageManager();
      
      // Initialize TransactionManager with StorageManager
      this.transactionManager = new TransactionManager(this.storageManager);
      
      // Get DOM element references
      const formElement = document.getElementById('transaction-form');
      const balanceElement = document.getElementById('balance');
      const transactionListElement = document.getElementById('transaction-list');
      const chartCanvas = document.getElementById('spending-chart');
      
      // Initialize UI controllers with appropriate callbacks
      this.formController = new FormController(
        formElement,
        (formData) => this.handleAddTransaction(formData.itemName, formData.amount, formData.category)
      );
      
      this.balanceController = new BalanceController(balanceElement);
      
      this.transactionListController = new TransactionListController(
        transactionListElement,
        (id) => this.handleDeleteTransaction(id)
      );
      
      this.chartController = new ChartController(chartCanvas);
    }
    
    /**
     * Initialize the application
     * Sets up Chart.js and renders initial state from loaded transactions
     */
    init() {
      // Initialize Chart.js
      this.chartController.initialize();
      
      // Render initial state from loaded transactions
      this.updateAllViews();
    }
    
    /**
     * Handle add transaction event from form submission
     * @param {string} itemName - Name of the expense item
     * @param {number} amount - Expense amount
     * @param {string} category - Category (Food, Transport, or Fun)
     */
    handleAddTransaction(itemName, amount, category) {
      // Call transactionManager.addTransaction to create and persist transaction
      this.transactionManager.addTransaction(itemName, amount, category);
      
      // Call updateAllViews to refresh all UI components
      this.updateAllViews();
    }
    
    /**
     * Handle delete transaction event from delete button click
     * @param {string} id - Transaction ID to delete
     */
    handleDeleteTransaction(id) {
      // Call transactionManager.deleteTransaction to remove and persist
      this.transactionManager.deleteTransaction(id);
      
      // Call updateAllViews to refresh all UI components
      this.updateAllViews();
    }
    
    /**
     * Update all views (balance, transaction list, chart) with current data
     */
    updateAllViews() {
      // Get current balance from transactionManager
      const balance = this.transactionManager.calculateBalance();
      
      // Update balance display
      this.balanceController.updateBalance(balance);
      
      // Get all transactions from transactionManager
      const transactions = this.transactionManager.getAllTransactions();
      
      // Update transaction list
      this.transactionListController.render(transactions);
      
      // Get category totals from transactionManager
      const categoryTotals = this.transactionManager.getCategoryTotals();
      
      // Update chart
      this.chartController.updateChart(categoryTotals);
    }
  }
  
  // ============================================================================
  // Application Initialization
  // ============================================================================
  
  // Add DOMContentLoaded event listener to instantiate App and call init()
  document.addEventListener('DOMContentLoaded', () => {
    // Create App instance
    const app = new App();
    
    // Initialize the application
    app.init();
  });
})();
