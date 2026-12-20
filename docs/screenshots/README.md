# Screenshot Capture Guide

No fabricated images or mockups are committed to this repository. Capture actual screenshots from a running local (or deployed) instance using dummy/demo financial data only, and save them in this directory using the filenames below.

## Required Screenshots

| Filename | View / Route | Recommended Viewport | What to Show |
| --- | --- | --- | --- |
| `dashboard.png` | `/` (Dashboard) | `1440 × 900` (Light mode) | KPI cards (including Today's spend), spending trend, category chart, budget alert card, and ML status badge. |
| `ai-parser.png` | `/parse` (AI Parser) | `1440 × 900` | Natural-language input (e.g., `"chai aur samosa 60"` or `"ordered dinner on zomato for 450"`), parsed preview with confidence/category, and confirmation action. |
| `transactions.png` | `/transactions` | `1440 × 900` | Filtered expense table showing category, source (`web`/`whatsapp`), sort/search controls, pagination, and CSV export button. |
| `budget.png` | `/budget` | `1440 × 900` | Monthly budget configuration, live utilization progress bar, and warning/exceeded state (using sample data). |
| `analytics.png` | `/analytics` | `1440 × 900` | Recharts visualizations (trend, donut, bar), period filters, and category breakdown. |
| `whatsapp-settings.png` | `/settings` | `1440 × 900` | WhatsApp linking & OTP verification section (use a fake placeholder number such as `+919876543210`; **never** capture a real phone number or live OTP). |
| `mobile-dashboard.png` | `/` or `/transactions` | `390 × 844` (DevTools Mobile) | Responsive layout with mobile navigation drawer or stacked KPI cards. |
| `dark-mode.png` | `/` (Dashboard) | `1440 × 900` (Dark mode) | Same dashboard view toggled to dark theme. |

## Capture Checklist (Privacy & Quality)

- Use **synthetic demo data** only — no personal banking records, real email addresses, real phone numbers, or OTP codes.
- Close browser bookmarks bar and developer console before desktop captures (`F11` or clean window).
- Use Chrome DevTools Device Toolbar (`Ctrl+Shift+M`) at `390 × 844` (`DPR 2`) for `mobile-dashboard.png`.
- Once saved here, replace the placeholder gallery table in `README.md` with standard Markdown image links (e.g., `![Dashboard](docs/screenshots/dashboard.png)`).
