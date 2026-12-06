# Buddj

> [!WARNING]
> **Buddj! n'est pas ouvert au public.** C'est un projet personnel, développé pour mon propre usage : il n'y a ni inscription ni compte à créer.

## Purpose

Buddj is my PWA to manage my monthly budget.

Une landing page présente tout ce que l'app sait faire : **[dimitrilahaye.github.io/buddj](https://dimitrilahaye.github.io/buddj/)** (sources dans [`site/`](site/)).

## Aperçu

Écrans types, avec des données fictives :

| Charges | Budgets | Nouveau mois | Sorties annuelles |
| :---: | :---: | :---: | :---: |
| <img src="site/public/assets/screens/charges.png" alt="Charges récurrentes" width="200"> | <img src="site/public/assets/screens/budgets.png" alt="Budgets" width="200"> | <img src="site/public/assets/screens/new-month.png" alt="Création d'un nouveau mois" width="200"> | <img src="site/public/assets/screens/annual-outflows.png" alt="Sorties annuelles" width="200"> |

| Suivi des dépenses | Épargnes | Économies | Simulations |
| :---: | :---: | :---: | :---: |
| <img src="site/public/assets/screens/spending-tracker.png" alt="Suivi des dépenses" width="200"> | <img src="site/public/assets/screens/savings-accounts.png" alt="Comptes d'épargne" width="200"> | <img src="site/public/assets/screens/savings-goals.png" alt="Économies" width="200"> | <img src="site/public/assets/screens/simulations.png" alt="Simulations" width="200"> |

## Project architecture

This repository contains both the front and the back.

- `back/` : API Node.js
- `front-v3/` : PWA (TypeScript, Web Components)
- `site/` : landing page statique publiée sur GitHub Pages
