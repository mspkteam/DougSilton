---
name: frontend-replication
description: Build the Next.js frontend that replicates DougSilton.com pixel-accurately — component architecture, responsive layouts, galleries, lightboxes, animations, accessibility, performance. Use for any UI/component/page work.
---
# Frontend replication
- Build shared components first: Header, Nav, Footer, Hero, TextSection, ImageSection, Gallery/PortfolioGrid,
  Slider, Lightbox, Forms, Buttons, animations. Pages compose components from Sanity data.
- Source of truth for styling: `docs/DESIGN_SYSTEM.md` tokens + computed styles captured by the audit.
- Verify each component against reference screenshots (`data/cache/screens/`) at mobile/tablet/desktop.
- Use `next/image` with Sanity image URLs; preserve aspect ratios and lazy-loading behaviour.
- Accessibility: semantic HTML, keyboard-operable galleries/lightbox, alt text, focus states.
- Fix discrepancies in the shared component, never with page-specific patches.
