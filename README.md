# Buddj

> [!WARNING]
> **Buddj! is not open to the public.** It is a personal project, built for my own use: there is no sign-up and no account to create.

## Purpose

Buddj is my PWA to manage my monthly budget.

A landing page presents everything the app can do: **[dimitrilahaye.github.io/buddj](https://dimitrilahaye.github.io/buddj/)** (sources in [`site/`](site/)).

## Preview

Screens captured from the real app, running on fictitious in-memory data (regenerate them with `npm run screens` in `site/`, after `npm install` in `site/` and `front-v3/`):

| Charges | Budgets | Templates |
| :---: | :---: | :---: |
| <img src="site/public/assets/screens/charges.png" alt="Recurring charges" width="200"> | <img src="site/public/assets/screens/budgets.png" alt="Budgets" width="200"> | <img src="site/public/assets/screens/templates.png" alt="Monthly template" width="200"> |

| New month | Yearly outflows | Spending tracker |
| :---: | :---: | :---: |
| <img src="site/public/assets/screens/new-month.png" alt="Creating a new month" width="200"> | <img src="site/public/assets/screens/annual-outflows.png" alt="Yearly outflows" width="200"> | <img src="site/public/assets/screens/spending-tracker.png" alt="Spending tracker" width="200"> |

| Savings accounts | Savings goals | Simulations |
| :---: | :---: | :---: |
| <img src="site/public/assets/screens/savings-accounts.png" alt="Savings accounts" width="200"> | <img src="site/public/assets/screens/savings-goals.png" alt="Savings goals" width="200"> | <img src="site/public/assets/screens/simulations.png" alt="Simulations" width="200"> |

## Project architecture

This repository contains both the front and the back.

- `back/`: Node.js API
- `front-v3/`: PWA (TypeScript, Web Components)
- `site/`: static landing page published on GitHub Pages
