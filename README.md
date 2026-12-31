# MOSS · A campus clothing exchange

**[Explore MOSS](https://moss-exchange.vercel.app) · [View the current code on main](https://github.com/udishag/fashion-swap-app/tree/main)**

Students can pass on clothes they no longer wear and use the credits they earn to pick something from a different student's closet. Two people don't have to want each other's clothes at the same time.

## Personalized recommendations

How should the feed choose between two equally close listings? MOSS combines an XGBoost interaction score with a style preference rule. In a controlled example, switching from minimalist to streetwear reverses the order of two otherwise identical listings.

**[See the results and architecture](machine-learning/README.md)** · [Run the offline demo](machine-learning/evaluate.py) · [Trace the React integration](frontend/src/hooks/useMossScores.js)

The offline benchmark compares three approaches on simulated interactions. A simple tier rule narrowly led on this dataset, which makes it a useful baseline for future member testing.

## How a swap works

1. List a piece and set its credit value.
2. Request an item. Once the owner accepts, arrange a campus pickup in chat.
3. Reserve credits before the exchange. At pickup, the recipient shares a temporary code after inspecting the item.
4. The owner verifies the code to receive the credits.

## Engineering notes

- **Swap reliability.** The key cases to check are cancellation after reservation, incorrect or expired pickup codes, and repeated confirmation. A completed swap should transfer credits only once.
- **Listing recovery.** An interrupted photo scan can cost someone an entire draft. Test refresh recovery with separate accounts to check that drafts stay private.
