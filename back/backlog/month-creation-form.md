# Afficher le formulaire de création de mois

Le formulaire comprend les champs suivants:

- mois
  - format YYYY-MM 
  - mois courant par défaut
- solde initial
  - 0 par défaut
- budgets par semaine
  - 5 champs 
  - 200 par défaut
- liste des sorties mensuelles

## Sorties mensuelles initiales

| label               | amount |
|---------------------|--------|
| Loyer               | 748.32 |
| Téléphonie Nova            | 24.76  |
| Énergie Plus                 | 86.45 |
| Assurance Horizon               | 61.37  |
| Mutuelle            | 44.28  |
| Tandem Léo            | 15.00  |
| Tandem Moi             | 30.00  |
| Alex Léo          | 81.50  |
| Argent de poche     | 20.00  |
| Léo                | 25.00  |
| Magazine BD              | 11.25  |
| Podcasts Plus            | 6.00   |
| Hébergeur Web | 18.00  |
| CinéMax+             | 11.99  |
| Studio IA                | 9.42   |
| StreamFlix             | 13.49  |
| Vidéo Club               | 6.99   |
| Musique Live              | 11.99  |
| Don associatif         | 5.00   |
| Essence             | 80.00  |
| Projet mensuels     | 210.00 |
| Sport 1               | 55.00  |
| Sport 2               | 55.00  |
| Cours de piano 1       | 36.00  |
| Cours de piano 2       | 36.00  |
| Abonnement train           | 210.00 |

## Draft de classes

```mermaid
classDiagram
  class MonthCreationTemplate {
    +month: Date // now
    +startingBalance: number // 0
    +weeklyBudgets: WeeklyBudgetTemplate[]
    +outflows: OutflowTemplate[]
  }
  class WeeklyBudgetTemplate {
    +name: string
    +initialBalance: float // 200
  }
  class OutflowTemplate {
    +label: string
    +amount: float
    +isChecked: boolean // false
  }
  MonthCreationTemplate -->"5" WeeklyBudgetTemplate : contains
  MonthCreationTemplate -->"at least 1" OutflowTemplate : contains
```

## Notes

* Récupérer le template via un _repository_
  * Bien qu'il ne serve à rien actuellement
* Donc juste un `await` et on a le modèle prêt

## Requirements

* MonthCreationTemplate
  * par défaut: month = now
  * par défaut: startingBalance = 0
  * weeklyBudgets doit contenir 5 items
    * numérotées de 1 à 5
  * outflows ne peut pas être vide
* WeeklyBudgetTemplate
  * par défaut: initialBalance = 200
* OutflowTemplate
  * par défaut: isChecked = false


## Historique

...
