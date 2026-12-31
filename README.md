# MOSS · A campus clothing exchange

**[Explore MOSS](https://moss-exchange.vercel.app) · [View the current code on main](https://github.com/udishag/fashion-swap-app/tree/main)**

Students can pass on clothes they no longer wear and use the credits they earn to pick something from a different student's closet. Two people don't have to want each other's clothes at the same time.

## How a swap works

1. List a piece and set its credit value.
2. Request an item. Once the owner accepts, arrange a campus pickup in chat.
3. Reserve credits before the exchange. At pickup, the recipient shares a temporary code after inspecting the item.
4. The owner verifies the code to receive the credits.

## Engineering notes

- **Swap reliability.** The key cases to check are cancellation after reservation, incorrect or expired pickup codes, and repeated confirmation. A completed swap should transfer credits only once.
- **Recommendations.** The [machine learning work](https://github.com/udishag/fashion-swap-app/tree/main/machine-learning) explores ranking listings with Python and XGBoost. Simulated interactions support development and do not measure live member preferences.
- **Listing recovery.** An interrupted photo scan can cost someone an entire draft. Test refresh recovery with separate accounts to check that drafts stay private.

## Branches

Use **[main](https://github.com/udishag/fashion-swap-app/tree/main)** for current development. This branch, master, contains an earlier prototype. Its legacy MySQL training script requires DB_PASSWORD in the process environment. Optional settings are DB_USER, DB_HOST, DB_PORT and DB_NAME. Keep credentials out of source control.
