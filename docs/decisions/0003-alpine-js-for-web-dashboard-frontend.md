# ADR-0003: Alpine.js for Web Dashboard Frontend

## Status
Accepted

## Date
2026-07-26

## Context
The `dashboard` frontend microservice renders shift handover status cards, shift filters (`Shift 1`, `Shift 2`, `Shift 3`), date pickers, and interactive modal forms. The initial implementation used Vanilla JavaScript with heavy manual DOM manipulation (`document.getElementById`, `container.innerHTML = ...`), which resulted in complex imperative DOM assembly.

## Decision
Adopt **Alpine.js v3** for the `dashboard` frontend.

## Alternatives Considered

### React / Vue (SFC with Vite build step)
- **Pros**: Component ecosystem.
- **Cons**: Requires complex bundlers, node_modules build pipelines, and transpilation steps for a single-page dashboard.
- **Rejected**: Overhead outweighs benefits for this lightweight dashboard.

### Vanilla JavaScript
- **Pros**: No external dependency.
- **Cons**: Over 200 lines of imperative DOM string assembly, manual state tracking, and verbose event listeners.
- **Rejected**: High code complexity.

## Consequences
- **Pros**: Reduced frontend JavaScript by >60%, declarative UI bindings (`x-data`, `x-model`, `x-for`, `@click`), zero build step (CDN script inclusion).
- **Cons**: Dependent on Alpine.js runtime script.
