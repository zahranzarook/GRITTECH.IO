# Nexus: SaaS dashboard theme

A complete dark SaaS dashboard in one HTML file. Frosted glass panels, KPI cards, interactive charts, a customer table with a detail panel, activity, reports, notifications, account, preferences and help.

## Open it

Open `index.html` in any modern browser. There is no build step and no install.

Upload the file to any static host to publish it.

## What's inside

| Area | What it does |
| --- | --- |
| Overview | Greeting, day selector, quick actions, KPI cards with sparklines, revenue chart, usage, plan split, status, transactions |
| Analytics | Line, area and bar charts with range and series toggles, acquisition channels, plan mix |
| Activity | Timeline filtered by category |
| Customers | Search, status filter, sortable columns, pagination, bulk select and a customer detail panel |
| Reports | Report cards with generate and weekly schedule toggles |
| Notifications | Unread state, mark all read |
| Account | Profile, security settings and billing |
| Preferences | Light and dark theme, accent colour, density, reduced motion, language |
| Help | Searchable FAQ and a contact form |

Also included: a collapsible sidebar, a mobile drawer, the `/` shortcut for search, and toast messages.

## Connect your data

All sample data sits in one object at the top of the script, `DEMO`:

- `DEMO.kpi`, `DEMO.plans`, `DEMO.tops`, `DEMO.tx`, `DEMO.act`, `DEMO.al`, `DEMO.rep`: overview and list data
- `DEMO.cust`: customer records (`name`, `co`, `plan`, `mrr`, `st`, `hp`, `j`)

Replace these with your API responses. The charts and tables read from them on every render.

Buttons that show "(demo)" in their message are placeholders for your own actions, such as export, integrations and API keys.

## Colours and type

- Colours are CSS variables in the first `:root` block (`--pri`, `--aq`, `--amb`, `--ro`, `--gr`, `--pl`) with a light variant under `:root[data-theme="light"]`
- Font: Inter, loaded from Google Fonts. Remove the link and change the `font` rule to use your own font

## Notes

- All names, companies and figures are sample data. Nothing is real customer data.
- Works in current Chrome, Edge, Safari and Firefox.
- Fonts load from Google Fonts, so keep the link or self-host the font.

## Free updates

Updates to this theme are free for buyers.
