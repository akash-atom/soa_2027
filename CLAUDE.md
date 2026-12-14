# CLAUDE.md — soa_2027

## Overview
Custom JavaScript for a Webflow page. Published to npm as `@aw-webflow/soa_2027` and consumed via jsDelivr CDN.

## Code rules
- Use `var` and ES5 syntax only (no `let`/`const`, arrow functions, template literals) for direct-in-browser compatibility.
- All code lives in `script.js`.

## Deployment
1. Push to GitHub
2. Bump version in `package.json`
3. `npm publish --access public`
4. jsDelivr serves it at `https://cdn.jsdelivr.net/npm/@aw-webflow/soa_2027@<version>/script.min.js`
5. Update the `<script>` tag in Webflow to the new version
