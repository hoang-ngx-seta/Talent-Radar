# SETA Workforce

The look follows the "Talent Radar" design system on Claude: https://claude.ai/artifact/1cznC5RoPoo3HYe4P9bAew. It is the source of truth. `tokens.css` (type, radius, shadows) and `schemes/` (colors, one file for each scheme under review, `b.css` by default) are its copy in this repo. Use the variables; do not write new hex colors in component styles.

- Work in grayscale. Screens sit on `--background`, content on `--card`, text in `--foreground`, supporting text in `--muted-foreground`.
- `--primary` (blue) is for the one main action of a view. Never use it for links, selection, active navigation, icons, tags, charts or backgrounds. Links are dark and underlined.
- Selected rows, tabs and navigation items use `--accent`.
- Status uses the `--status-*` pairs, always with the status in words. Attached is neutral, Screening neutral-medium, Interview neutral-strong, Offer warning, Hired success, Rejected and other exits danger.
- The staffing chart uses slate for assigned seats, light blue-gray for internal capacity and hatching for the shortfall. Show numbers and labels alongside color. Keep the source data and the labels of the forecast in sync when bench inclusion changes.
- Use Geist in both languages (the files include Vietnamese).
- The logo in `Logo.jsx` and `brand.css` stays until the design system defines one.

Preserve the active role, filters and draft when changing languages. Translate interface labels and system events while preserving entered names, skills and notes. Use stable values for role IDs and workflow stages.

Open /?lang=vi or /?lang=en on port 5176. The earlier English layout is available at /?design=previous and keeps its old styling. Port 5177 at /?design compares both layouts using the same local sample data.
