# Frontend Development Best Practices Guide 2025

*A comprehensive synthesis of current industry standards and best practices for modern frontend development*

## Table of Contents

1. [HTML Best Practices](#html-best-practices)
2. [CSS Best Practices](#css-best-practices)
3. [JavaScript Best Practices](#javascript-best-practices)
4. [Frontend Architecture Patterns](#frontend-architecture-patterns)
5. [Performance Optimization](#performance-optimization)
6. [Accessibility (A11y)](#accessibility-a11y)
7. [Security Best Practices](#security-best-practices)
8. [Testing Strategies](#testing-strategies)
9. [Build Tools & Development Workflow](#build-tools--development-workflow)
10. [Code Organization & Project Structure](#code-organization--project-structure)

---

## HTML Best Practices

### Semantic Markup
```html
<!-- ✅ Good: Semantic structure -->
<article>
  <header>
    <h1>Article Title</h1>
    <time datetime="2025-01-15">January 15, 2025</time>
  </header>
  <main>
    <section>
      <h2>Section Title</h2>
      <p>Content paragraph...</p>
    </section>
  </main>
  <footer>
    <p>Author: <cite>John Doe</cite></p>
  </footer>
</article>

<!-- ❌ Bad: Non-semantic divs -->
<div class="article">
  <div class="title">Article Title</div>
  <div class="content">...</div>
</div>
```

### Core HTML Principles

1. **Document Structure**
   - Always include `<!DOCTYPE html>`
   - Use semantic HTML5 elements (`<header>`, `<nav>`, `<main>`, `<article>`, `<section>`, `<aside>`, `<footer>`)
   - Maintain proper heading hierarchy (h1 → h2 → h3)
   - Use `<main>` for primary content (only one per page)

2. **Accessibility First**
   - Include `lang` attribute: `<html lang="en">`
   - Use ARIA labels when semantic HTML isn't sufficient
   - Provide alt text for images
   - Ensure form labels are properly associated

3. **Performance Considerations**
   - Minimize DOM depth (avoid excessive nesting)
   - Use appropriate image formats and lazy loading
   - Preload critical resources with `<link rel="preload">`

### Modern HTML Features (2024-2025)

```html
<!-- Container Queries -->
<div class="card-container">
  <div class="card">Responsive to container size</div>
</div>

<!-- Native Lazy Loading -->
<img src="image.jpg" loading="lazy" alt="Description">

<!-- Dialog Element -->
<dialog id="modal">
  <form method="dialog">
    <p>Modal content</p>
    <button>Close</button>
  </form>
</dialog>

<!-- Popover API -->
<button popovertarget="my-popover">Open Popover</button>
<div id="my-popover" popover>Popover content</div>
```

---

## CSS Best Practices

### Organization & Methodology

1. **BEM (Block Element Modifier)**
```css
/* Block */
.card { }

/* Element */
.card__title { }
.card__content { }

/* Modifier */
.card--featured { }
.card__title--large { }
```

2. **CSS Architecture - ITCSS (Inverted Triangle CSS)**
```
Settings    → Global variables, config
Tools       → Mixins and functions
Generic     → Resets, normalize
Elements    → Base HTML elements
Objects     → Layout patterns
Components  → Designed components
Utilities   → Helper classes
```

### Modern CSS Features

1. **CSS Custom Properties (Variables)**
```css
:root {
  --primary-color: #007bff;
  --spacing-unit: 1rem;
  --border-radius: 4px;
}

.button {
  background-color: var(--primary-color);
  padding: var(--spacing-unit);
  border-radius: var(--border-radius);
}
```

2. **CSS Layers (2024 Standard)**
```css
@layer reset, base, components, utilities;

@layer reset {
  * { margin: 0; padding: 0; }
}

@layer base {
  body { font-family: system-ui; }
}

@layer components {
  .button { /* component styles */ }
}
```

3. **Container Queries**
```css
.card-container {
  container-type: inline-size;
}

@container (min-width: 300px) {
  .card {
    display: flex;
  }
}
```

### Responsive Design Best Practices

```css
/* Mobile-first approach */
.component {
  /* Mobile styles */
  display: block;
}

@media (min-width: 768px) {
  .component {
    /* Tablet styles */
    display: flex;
  }
}

@media (min-width: 1024px) {
  .component {
    /* Desktop styles */
    gap: 2rem;
  }
}

/* Fluid typography */
.heading {
  font-size: clamp(1.5rem, 4vw, 3rem);
}
```

### Performance Optimization

```css
/* Use transform and opacity for animations */
.element {
  transition: transform 0.3s ease, opacity 0.3s ease;
}

.element:hover {
  transform: translateY(-4px);
  opacity: 0.9;
}

/* Prefer CSS Grid and Flexbox over floats */
.layout {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1rem;
}

/* Use will-change sparingly */
.animated-element {
  will-change: transform;
}

.animated-element.animation-complete {
  will-change: auto;
}
```

---

## JavaScript Best Practices

### ES6+ Modern Syntax

```javascript
// ✅ Use const/let instead of var
const API_URL = 'https://api.example.com';
let currentUser = null;

// ✅ Arrow functions for callbacks
const users = data.map(user => ({
  id: user.id,
  name: user.fullName
}));

// ✅ Destructuring
const { name, email, ...rest } = user;
const [first, second] = items;

// ✅ Template literals
const message = `Welcome, ${user.name}! You have ${unreadCount} messages.`;

// ✅ Optional chaining (ES2020)
const city = user?.address?.city ?? 'Unknown';

// ✅ Nullish coalescing
const theme = userTheme ?? systemTheme ?? 'light';
```

### Functional Programming Patterns

```javascript
// ✅ Pure functions
const calculateTax = (amount, rate) => amount * rate;

// ✅ Immutability
const updateUser = (user, updates) => ({
  ...user,
  ...updates,
  updatedAt: new Date().toISOString()
});

// ✅ Higher-order functions
const withLogging = (fn) => (...args) => {
  console.log(`Calling ${fn.name} with`, args);
  return fn(...args);
};

// ✅ Composition over inheritance
const withValidation = (validator) => (data) => {
  if (!validator(data)) {
    throw new Error('Validation failed');
  }
  return data;
};
```

### Error Handling

```javascript
// ✅ Async/await with proper error handling
async function fetchUserData(userId) {
  try {
    const response = await fetch(`/api/users/${userId}`);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch user data:', error);
    throw error; // Re-throw for caller to handle
  }
}

// ✅ Error boundaries pattern (React-like)
class ErrorBoundary {
  constructor(element) {
    this.element = element;
    this.errorHandler = this.handleError.bind(this);
    window.addEventListener('error', this.errorHandler);
  }

  handleError(error) {
    this.element.innerHTML = `
      <div class="error-message">
        Something went wrong. Please try again.
      </div>
    `;
  }
}
```

### Performance Best Practices

```javascript
// ✅ Debouncing for frequent events
const debounce = (func, delay) => {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
};

const handleSearch = debounce((query) => {
  searchAPI(query);
}, 300);

// ✅ Lazy loading modules
const loadModule = async () => {
  const module = await import('./heavy-module.js');
  return module.default;
};

// ✅ Web Workers for heavy computations
const worker = new Worker('./calculation-worker.js');
worker.postMessage({ data: largeDataSet });
worker.onmessage = (event) => {
  console.log('Result:', event.data);
};

// ✅ Intersection Observer for scroll events
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      loadContent(entry.target);
    }
  });
});

document.querySelectorAll('.lazy-load').forEach(el => {
  observer.observe(el);
});
```

---

## Frontend Architecture Patterns

### Component-Based Architecture

```javascript
// ✅ Single Responsibility Components
class Button {
  constructor(text, onClick, type = 'button') {
    this.text = text;
    this.onClick = onClick;
    this.type = type;
  }

  render() {
    const button = document.createElement('button');
    button.textContent = this.text;
    button.type = this.type;
    button.className = `btn btn--${this.type}`;
    button.addEventListener('click', this.onClick);
    return button;
  }
}

// ✅ Composition over inheritance
const withLoading = (Component) => {
  return class LoadingComponent extends Component {
    render() {
      const element = super.render();
      
      if (this.isLoading) {
        element.classList.add('loading');
        element.setAttribute('aria-busy', 'true');
      }
      
      return element;
    }
  };
};
```

### State Management Patterns

```javascript
// ✅ Simple state management with observers
class StateManager {
  constructor(initialState = {}) {
    this.state = { ...initialState };
    this.subscribers = new Set();
  }

  subscribe(callback) {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  setState(updates) {
    const prevState = { ...this.state };
    this.state = { ...this.state, ...updates };
    
    this.subscribers.forEach(callback => {
      callback(this.state, prevState);
    });
  }

  getState() {
    return { ...this.state };
  }
}

// Usage
const store = new StateManager({ count: 0 });
const unsubscribe = store.subscribe((state) => {
  console.log('State updated:', state);
});
```

### Module Pattern (ES Modules)

```javascript
// ✅ utils/api.js - Export specific functions
export const fetchJSON = async (url, options = {}) => {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  });
  
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  
  return response.json();
};

export const postJSON = (url, data) => 
  fetchJSON(url, {
    method: 'POST',
    body: JSON.stringify(data)
  });

// ✅ services/userService.js - Service layer
import { fetchJSON, postJSON } from '../utils/api.js';

export class UserService {
  static async getUser(id) {
    return fetchJSON(`/api/users/${id}`);
  }

  static async updateUser(id, updates) {
    return postJSON(`/api/users/${id}`, updates);
  }
}
```

---

## Performance Optimization

### Core Web Vitals (2024 Updates)

1. **Largest Contentful Paint (LCP)** - Target: < 2.5s
2. **Interaction to Next Paint (INP)** - Target: < 200ms (replaced FID in March 2024)
3. **Cumulative Layout Shift (CLS)** - Target: < 0.1

### Implementation Strategies

```javascript
// ✅ Resource loading optimization
// Preload critical resources
const link = document.createElement('link');
link.rel = 'preload';
link.href = '/critical-font.woff2';
link.as = 'font';
link.type = 'font/woff2';
link.crossOrigin = '';
document.head.appendChild(link);

// ✅ Image optimization
const img = document.createElement('img');
img.src = 'image.webp';
img.loading = 'lazy';
img.decoding = 'async';
img.sizes = '(max-width: 768px) 100vw, 50vw';
img.srcset = `
  image-400.webp 400w,
  image-800.webp 800w,
  image-1200.webp 1200w
`;

// ✅ Code splitting with dynamic imports
const loadFeature = async () => {
  try {
    const { AdvancedFeature } = await import('./advanced-feature.js');
    return new AdvancedFeature();
  } catch (error) {
    console.error('Failed to load advanced feature:', error);
    return null;
  }
};

// ✅ Virtual scrolling for large lists
class VirtualList {
  constructor(container, items, itemHeight) {
    this.container = container;
    this.items = items;
    this.itemHeight = itemHeight;
    this.visibleStart = 0;
    this.visibleEnd = 0;
    this.init();
  }

  init() {
    this.container.style.height = `${this.items.length * this.itemHeight}px`;
    this.container.addEventListener('scroll', this.handleScroll.bind(this));
    this.updateVisibleItems();
  }

  handleScroll() {
    this.updateVisibleItems();
  }

  updateVisibleItems() {
    const scrollTop = this.container.scrollTop;
    const containerHeight = this.container.clientHeight;
    
    this.visibleStart = Math.floor(scrollTop / this.itemHeight);
    this.visibleEnd = Math.min(
      this.visibleStart + Math.ceil(containerHeight / this.itemHeight) + 1,
      this.items.length
    );
    
    this.render();
  }

  render() {
    // Render only visible items
    const fragment = document.createDocumentFragment();
    
    for (let i = this.visibleStart; i < this.visibleEnd; i++) {
      const item = this.createItemElement(this.items[i], i);
      fragment.appendChild(item);
    }
    
    this.container.innerHTML = '';
    this.container.appendChild(fragment);
  }
}
```

### Bundle Optimization

```javascript
// ✅ Webpack configuration example
module.exports = {
  optimization: {
    splitChunks: {
      chunks: 'all',
      cacheGroups: {
        vendor: {
          test: /[\\/]node_modules[\\/]/,
          name: 'vendors',
          priority: 10
        },
        common: {
          name: 'common',
          minChunks: 2,
          priority: 5,
          reuseExistingChunk: true
        }
      }
    }
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src')
    }
  }
};
```

---

## Accessibility (A11y)

### WCAG 2.1 Level AA Compliance (2025 Legal Requirement)

```html
<!-- ✅ Semantic forms -->
<form>
  <fieldset>
    <legend>Personal Information</legend>
    
    <div class="form-group">
      <label for="name">Full Name *</label>
      <input
        id="name"
        type="text"
        required
        aria-describedby="name-error"
        autocomplete="name"
      >
      <div id="name-error" class="error" aria-live="polite"></div>
    </div>
  </fieldset>
</form>

<!-- ✅ Accessible navigation -->
<nav aria-label="Main navigation">
  <ul>
    <li><a href="/" aria-current="page">Home</a></li>
    <li><a href="/about">About</a></li>
    <li><a href="/contact">Contact</a></li>
  </ul>
</nav>

<!-- ✅ Skip links -->
<a href="#main-content" class="skip-link">Skip to main content</a>
```

### JavaScript A11y Implementation

```javascript
// ✅ Focus management
class Modal {
  constructor(element) {
    this.element = element;
    this.focusableElements = this.getFocusableElements();
    this.previouslyFocused = null;
  }

  open() {
    this.previouslyFocused = document.activeElement;
    this.element.style.display = 'block';
    this.element.setAttribute('aria-hidden', 'false');
    
    // Focus first focusable element
    if (this.focusableElements.length > 0) {
      this.focusableElements[0].focus();
    }
    
    // Trap focus
    this.element.addEventListener('keydown', this.handleKeydown.bind(this));
  }

  close() {
    this.element.style.display = 'none';
    this.element.setAttribute('aria-hidden', 'true');
    
    // Restore focus
    if (this.previouslyFocused) {
      this.previouslyFocused.focus();
    }
  }

  handleKeydown(event) {
    if (event.key === 'Escape') {
      this.close();
    }
    
    if (event.key === 'Tab') {
      this.trapFocus(event);
    }
  }

  trapFocus(event) {
    const firstFocusable = this.focusableElements[0];
    const lastFocusable = this.focusableElements[this.focusableElements.length - 1];

    if (event.shiftKey && document.activeElement === firstFocusable) {
      lastFocusable.focus();
      event.preventDefault();
    } else if (!event.shiftKey && document.activeElement === lastFocusable) {
      firstFocusable.focus();
      event.preventDefault();
    }
  }

  getFocusableElements() {
    const selectors = [
      'button',
      '[href]',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex]:not([tabindex="-1"])'
    ];
    
    return Array.from(this.element.querySelectorAll(selectors.join(', ')));
  }
}

// ✅ Accessible notifications
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification notification--${type}`;
  notification.setAttribute('role', 'alert');
  notification.setAttribute('aria-live', 'assertive');
  notification.textContent = message;
  
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.remove();
  }, 5000);
}
```

### Color and Contrast

```css
/* ✅ Ensure sufficient color contrast */
:root {
  --text-primary: #212121;    /* 16.74:1 ratio on white */
  --text-secondary: #757575;  /* 4.54:1 ratio on white */
  --link-color: #1976d2;      /* 5.29:1 ratio on white */
  --error-color: #d32f2f;     /* 5.14:1 ratio on white */
}

/* ✅ Focus indicators */
button:focus-visible,
input:focus-visible,
a:focus-visible {
  outline: 2px solid var(--link-color);
  outline-offset: 2px;
}

/* ✅ Reduced motion preferences */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

---

## Security Best Practices

### XSS Prevention

```javascript
// ✅ Input sanitization
const sanitizeHTML = (str) => {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
};

// ✅ Safe DOM manipulation
const updateContent = (element, userContent) => {
  // Use textContent for plain text
  element.textContent = userContent;
  
  // Or use innerHTML with sanitized content
  element.innerHTML = DOMPurify.sanitize(userContent);
};

// ✅ Content Security Policy
const cspHeader = `
  default-src 'self';
  script-src 'self' 'nonce-${nonce}';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: https:;
  font-src 'self';
  connect-src 'self' https://api.example.com;
  frame-ancestors 'none';
`;
```

### CSRF Protection

```javascript
// ✅ CSRF token handling
class APIClient {
  constructor() {
    this.csrfToken = document.querySelector('meta[name="csrf-token"]')?.content;
  }

  async request(url, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      'X-CSRF-Token': this.csrfToken,
      ...options.headers
    };

    return fetch(url, {
      ...options,
      headers,
      credentials: 'same-origin'
    });
  }
}
```

### Secure Data Handling

```javascript
// ✅ Secure local storage
class SecureStorage {
  static setItem(key, value) {
    try {
      const encrypted = btoa(JSON.stringify(value));
      localStorage.setItem(key, encrypted);
    } catch (error) {
      console.error('Failed to store data:', error);
    }
  }

  static getItem(key) {
    try {
      const encrypted = localStorage.getItem(key);
      return encrypted ? JSON.parse(atob(encrypted)) : null;
    } catch (error) {
      console.error('Failed to retrieve data:', error);
      return null;
    }
  }

  static removeItem(key) {
    localStorage.removeItem(key);
  }
}

// ✅ Environment variables for sensitive data
const API_URL = process.env.NODE_ENV === 'production' 
  ? 'https://api.production.com'
  : 'https://api.staging.com';
```

---

## Testing Strategies

### Testing Pyramid (70-20-10 Rule)

```javascript
// ✅ Unit Tests (70% - Fast, isolated)
// utils.test.js
import { formatCurrency, validateEmail } from './utils.js';

describe('formatCurrency', () => {
  test('formats positive numbers correctly', () => {
    expect(formatCurrency(1234.56)).toBe('$1,234.56');
  });

  test('handles zero correctly', () => {
    expect(formatCurrency(0)).toBe('$0.00');
  });

  test('handles negative numbers correctly', () => {
    expect(formatCurrency(-1234.56)).toBe('-$1,234.56');
  });
});

describe('validateEmail', () => {
  test('validates correct email formats', () => {
    expect(validateEmail('user@example.com')).toBe(true);
    expect(validateEmail('user.name+tag@domain.co.uk')).toBe(true);
  });

  test('rejects invalid email formats', () => {
    expect(validateEmail('invalid.email')).toBe(false);
    expect(validateEmail('@example.com')).toBe(false);
  });
});
```

```javascript
// ✅ Integration Tests (20% - Component interactions)
// components/UserForm.test.js
import { render, fireEvent, waitFor } from '@testing-library/dom';
import { UserForm } from './UserForm.js';

describe('UserForm', () => {
  test('submits form with valid data', async () => {
    const mockSubmit = jest.fn();
    const form = new UserForm({ onSubmit: mockSubmit });
    const container = render(form.render());

    fireEvent.input(container.querySelector('#name'), {
      target: { value: 'John Doe' }
    });
    fireEvent.input(container.querySelector('#email'), {
      target: { value: 'john@example.com' }
    });
    fireEvent.click(container.querySelector('button[type="submit"]'));

    await waitFor(() => {
      expect(mockSubmit).toHaveBeenCalledWith({
        name: 'John Doe',
        email: 'john@example.com'
      });
    });
  });

  test('shows validation errors for invalid data', async () => {
    const form = new UserForm();
    const container = render(form.render());

    fireEvent.click(container.querySelector('button[type="submit"]'));

    await waitFor(() => {
      expect(container.querySelector('.error')).toHaveTextContent(
        'Name is required'
      );
    });
  });
});
```

```javascript
// ✅ End-to-End Tests (10% - Full user workflows)
// e2e/user-registration.test.js
import { test, expect } from '@playwright/test';

test.describe('User Registration', () => {
  test('user can complete registration flow', async ({ page }) => {
    await page.goto('/register');

    // Fill form
    await page.fill('#name', 'John Doe');
    await page.fill('#email', 'john@example.com');
    await page.fill('#password', 'SecurePassword123!');

    // Submit form
    await page.click('button[type="submit"]');

    // Verify success
    await expect(page).toHaveURL('/dashboard');
    await expect(page.locator('.welcome-message')).toContainText('Welcome, John Doe');
  });

  test('displays validation errors for invalid input', async ({ page }) => {
    await page.goto('/register');

    // Submit empty form
    await page.click('button[type="submit"]');

    // Check error messages
    await expect(page.locator('.error')).toContainText('Name is required');
    await expect(page.locator('.error')).toContainText('Email is required');
  });
});
```

### Testing Best Practices

```javascript
// ✅ Test utilities and helpers
// test-utils.js
export const createMockUser = (overrides = {}) => ({
  id: '1',
  name: 'John Doe',
  email: 'john@example.com',
  role: 'user',
  createdAt: '2025-01-01T00:00:00Z',
  ...overrides
});

export const renderWithProviders = (component, options = {}) => {
  const { initialState = {}, ...renderOptions } = options;
  
  // Setup providers, context, etc.
  const Wrapper = ({ children }) => (
    <StateProvider initialState={initialState}>
      <Router>
        {children}
      </Router>
    </StateProvider>
  );

  return render(component, { wrapper: Wrapper, ...renderOptions });
};

// ✅ Accessible testing
import { toHaveNoViolations } from 'jest-axe';
expect.extend(toHaveNoViolations);

test('component is accessible', async () => {
  const { container } = renderWithProviders(<MyComponent />);
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});
```

---

## Build Tools & Development Workflow

### Modern Build Tool Recommendations (2025)

1. **Vite** - Recommended for new projects
2. **Webpack** - Enterprise/complex applications
3. **esbuild** - Ultra-fast bundling
4. **Rollup** - Library development

### Vite Configuration Example

```javascript
// vite.config.js
import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  root: 'src',
  base: '/app/',
  
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@components': resolve(__dirname, 'src/components'),
      '@utils': resolve(__dirname, 'src/utils')
    }
  },

  build: {
    outDir: '../dist',
    emptyOutDir: true,
    sourcemap: true,
    target: 'es2020',
    
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'src/index.html'),
        admin: resolve(__dirname, 'src/admin/index.html')
      },
      
      output: {
        manualChunks: {
          vendor: ['lodash', 'axios'],
          ui: ['@components/Button', '@components/Modal']
        }
      }
    },

    // Optimize dependencies
    optimizeDeps: {
      include: ['lodash', 'axios'],
      exclude: ['@custom/large-lib']
    }
  },

  // Development server
  server: {
    port: 3000,
    open: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      }
    }
  },

  // CSS processing
  css: {
    preprocessorOptions: {
      scss: {
        additionalData: `@import "@/styles/variables.scss";`
      }
    },
    postcss: {
      plugins: [
        require('autoprefixer'),
        require('cssnano')({ preset: 'default' })
      ]
    }
  },

  // Testing integration
  test: {
    environment: 'jsdom',
    setupFiles: ['./test/setup.js'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html']
    }
  }
});
```

### Package.json Scripts

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest",
    "test:ui": "vitest --ui",
    "test:coverage": "vitest --coverage",
    "lint": "eslint . --ext .js,.jsx,.ts,.tsx",
    "lint:fix": "eslint . --ext .js,.jsx,.ts,.tsx --fix",
    "type-check": "tsc --noEmit",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "pre-commit": "lint-staged",
    "prepare": "husky install"
  },
  "lint-staged": {
    "*.{js,jsx,ts,tsx}": ["eslint --fix", "prettier --write"],
    "*.{css,scss,md}": ["prettier --write"]
  }
}
```

### ESLint Configuration

```javascript
// .eslintrc.js
module.exports = {
  env: {
    browser: true,
    es2022: true,
    node: true
  },
  extends: [
    'eslint:recommended',
    '@typescript-eslint/recommended',
    'prettier'
  ],
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module'
  },
  plugins: ['@typescript-eslint', 'import'],
  rules: {
    // Code quality
    'no-unused-vars': 'error',
    'no-console': 'warn',
    'no-debugger': 'error',
    
    // Import rules
    'import/order': ['error', {
      groups: [
        'builtin',
        'external',
        'internal',
        'parent',
        'sibling',
        'index'
      ],
      'newlines-between': 'always'
    }],
    
    // TypeScript specific
    '@typescript-eslint/no-explicit-any': 'warn',
    '@typescript-eslint/explicit-function-return-type': 'warn',
    '@typescript-eslint/no-unused-vars': 'error'
  },
  ignorePatterns: ['dist/', 'node_modules/', '*.config.js']
};
```

---

## Code Organization & Project Structure

### Feature-Sliced Design (FSD) - Modern Architecture

```
src/
├── shared/           # Reusable resources
│   ├── api/         # API clients
│   ├── config/      # Configuration
│   ├── lib/         # Library code
│   ├── ui/          # UI components
│   └── utils/       # Utility functions
├── entities/         # Business entities
│   ├── user/
│   │   ├── model/   # State management
│   │   ├── api/     # API methods
│   │   └── ui/      # Entity components
│   └── product/
├── features/         # User features
│   ├── auth/
│   │   ├── login/
│   │   ├── register/
│   │   └── logout/
│   └── search/
├── widgets/          # Large UI blocks
│   ├── header/
│   ├── sidebar/
│   └── product-list/
├── pages/            # Application pages
│   ├── home/
│   ├── profile/
│   └── settings/
└── app/              # App configuration
    ├── providers/    # Global providers
    ├── router/       # Routing config
    └── styles/       # Global styles
```

### Component Organization

```javascript
// ✅ Component structure example
// components/Button/index.js
export { Button } from './Button.js';
export { ButtonGroup } from './ButtonGroup.js';

// components/Button/Button.js
import './Button.css';

export class Button {
  constructor(props) {
    this.props = {
      variant: 'primary',
      size: 'medium',
      disabled: false,
      ...props
    };
  }

  render() {
    const { text, onClick, variant, size, disabled } = this.props;
    
    const button = document.createElement('button');
    button.className = `btn btn--${variant} btn--${size}`;
    button.textContent = text;
    button.disabled = disabled;
    
    if (onClick && !disabled) {
      button.addEventListener('click', onClick);
    }
    
    return button;
  }
}

// components/Button/Button.test.js
import { Button } from './Button.js';

describe('Button', () => {
  test('renders with correct props', () => {
    const button = new Button({ text: 'Click me', variant: 'secondary' });
    const element = button.render();
    
    expect(element.textContent).toBe('Click me');
    expect(element.classList.contains('btn--secondary')).toBe(true);
  });
});

// components/Button/Button.css
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: var(--border-radius);
  cursor: pointer;
  font-family: inherit;
  font-weight: 600;
  text-decoration: none;
  transition: all 0.2s ease;
  
  &:focus-visible {
    outline: 2px solid var(--focus-color);
    outline-offset: 2px;
  }
  
  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
}

.btn--primary {
  background-color: var(--primary-color);
  color: white;
  
  &:hover:not(:disabled) {
    background-color: var(--primary-color-hover);
  }
}

.btn--medium {
  padding: 0.75rem 1rem;
  font-size: 1rem;
}
```

### API Layer Organization

```javascript
// ✅ API client structure
// api/client.js
class APIClient {
  constructor(baseURL) {
    this.baseURL = baseURL;
    this.interceptors = {
      request: [],
      response: []
    };
  }

  async request(endpoint, options = {}) {
    let config = {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      },
      ...options,
      url: `${this.baseURL}${endpoint}`
    };

    // Apply request interceptors
    for (const interceptor of this.interceptors.request) {
      config = await interceptor(config);
    }

    try {
      const response = await fetch(config.url, config);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      // Apply response interceptors
      let result = { data, response };
      for (const interceptor of this.interceptors.response) {
        result = await interceptor(result);
      }

      return result.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  handleError(error) {
    // Global error handling logic
    console.error('API Error:', error);
    return error;
  }
}

// api/services/userService.js
import { apiClient } from '../client.js';

export const userService = {
  async getUser(id) {
    return apiClient.request(`/users/${id}`);
  },

  async updateUser(id, data) {
    return apiClient.request(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  async deleteUser(id) {
    return apiClient.request(`/users/${id}`, {
      method: 'DELETE'
    });
  }
};
```

### Environment Configuration

```javascript
// ✅ config/environment.js
const environments = {
  development: {
    API_URL: 'http://localhost:8000/api',
    DEBUG: true,
    SENTRY_DSN: null
  },
  staging: {
    API_URL: 'https://api-staging.example.com',
    DEBUG: true,
    SENTRY_DSN: process.env.SENTRY_DSN
  },
  production: {
    API_URL: 'https://api.example.com',
    DEBUG: false,
    SENTRY_DSN: process.env.SENTRY_DSN
  }
};

const currentEnv = process.env.NODE_ENV || 'development';

export const config = {
  ...environments[currentEnv],
  environment: currentEnv
};
```

---

## Key Takeaways & Quick Reference

### Development Principles
1. **Semantic HTML First** - Use proper HTML5 elements
2. **Progressive Enhancement** - Start with functional HTML, enhance with CSS/JS
3. **Mobile-First Responsive Design** - Design for small screens first
4. **Accessibility by Default** - WCAG 2.1 AA compliance is now legally required
5. **Performance Budget** - Set and maintain performance targets
6. **Security by Design** - Consider security implications from the start

### Modern Standards (2025)
- **ES2022+ JavaScript** with TypeScript for large projects
- **CSS Grid and Flexbox** for layouts
- **CSS Custom Properties** for theming
- **Web Components** for reusable components
- **Service Workers** for offline functionality
- **Core Web Vitals** optimization

### Essential Tools
- **Build Tools**: Vite (preferred), Webpack (enterprise)
- **Testing**: Vitest/Jest + Testing Library + Playwright
- **Linting**: ESLint + Prettier
- **Version Control**: Git with conventional commits
- **CI/CD**: GitHub Actions, GitLab CI, or similar

### Performance Checklist
- [ ] Images optimized (WebP format, lazy loading)
- [ ] Critical CSS inlined
- [ ] JavaScript code split and lazy loaded
- [ ] Service Worker implemented
- [ ] Core Web Vitals < target values
- [ ] Bundle size monitored

### Accessibility Checklist
- [ ] Semantic HTML structure
- [ ] ARIA labels where needed
- [ ] Keyboard navigation support
- [ ] Color contrast compliance
- [ ] Screen reader testing
- [ ] Focus management

This guide represents current industry standards as of 2025. Frontend development continues to evolve rapidly, so staying updated with the latest best practices and browser capabilities is essential for maintaining high-quality, performant, and accessible web applications.