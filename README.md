# Roundabuy

A grocery and errand trip planner for Suffolk County, Long Island. Make a list, and it works out which stores to stop at, what to buy at each one, and the order to drive.

**Try it:** https://senarik.github.io/roundabuy/ (works best on a phone)

![Shopping list, planned trip and meal ideas](docs/screens.png)

## What it does

- Compares three trips: the cheapest, the fastest, and a mix of both
- Fits in errands like the pharmacy, post office or gas
- Only plans stops that will be open when you get there
- Suggests dinners for a budget, or meals from what's already in your kitchen
- Reads receipts on your phone and keeps track of what you've saved

## How the route planner works

Buying everything at the nearest store costs more. Driving to every cheap store wastes gas and time. The planner finds the best tradeoff by minimizing

```
groceries + gas + time × (weight per hour)
```

The weight is close to zero for "Save money", $15 for "Best mix", and very large for "Save time".

This is a small version of the **traveling purchaser problem**. With *n* possible stops there are 2ⁿ sets of stores and up to *n*! orders for each set, so checking them all is too slow. The planner uses the **Held-Karp** dynamic program: the best way to visit a set of stops and finish at *j* builds on the best way to visit that set without *j*. That takes about 2ⁿ·n² steps, a fraction of a second for 13 stops.

Opening hours make it harder. A longer drive can be the better one if it reaches a store before it closes, so one best answer per state isn't enough. When hours matter, each state keeps every option that is either shorter or earlier than the others.

The code is in [`src/planner.js`](src/planner.js).

## Testing

The tests compare the planner with brute force, which tries every order of every set of stops, on 2,600 random trips between real store locations. They cover opening hours, errands, and both together. The dinner planner is checked the same way.

```
node --test
```

## What's measured and what's estimated

| | Source |
|---|---|
| Store locations and hours | Collected from store websites and directories, December 2026 |
| Basic groceries | Prices checked at local stores and their online shops, December 25, 2026 |
| Most other groceries | One posted King Kullen price, adjusted for how expensive each store tends to be |
| Wegmans and Costco | All estimated, from Consumer Reports' chain comparison |
| Drive times | A formula fitted to 174 real routes in Suffolk, usually within 3 minutes, without traffic |

In testing, the estimates for basic groceries missed by about 16% on average. The estimates for the other groceries haven't been checked against real shelves yet. Anything estimated is marked with a ~ in the app, and scanning a receipt replaces it with the real price.

## Project layout

```
src/        the app: planner.js is the route math, the other files are the screens and features
data/       stores, items, recipes and price history
scripts/    Python that prepares the data and builds the site
tests/      brute-force checks for the planners, plus receipt reading
index.html  the finished app, built from src/ and data/
```

To rebuild after a change:

```
python scripts/build.py
```

It's plain JavaScript with no framework and no server. Lists, trips and receipts stay on your phone.

## Credits

Errand locations and address search: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. Receipt reading: [Tesseract.js](https://github.com/naptha/tesseract.js) (Apache 2.0). Price history: U.S. Bureau of Labor Statistics, from FRED.
