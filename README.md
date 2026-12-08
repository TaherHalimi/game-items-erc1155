# game-items-erc1155

A game inventory with crafting. Two wood and one iron in, one sword out: the inputs are burned and the output is minted in one transaction.

> Educational and **unaudited**. Use on testnets only.

## How it works

- Every item type is an ERC-1155 id, so players can hold and trade many items in one contract.
- `mint(to, id, amount)`: owner only, for loot and rewards.
- `addRecipe(inputIds, inputAmounts, outputId, outputAmount)`: owner only. Recipes that cost nothing are rejected.
- `craft(recipeId, times)`: any player with the materials.
- `setRecipeEnabled(recipeId, enabled)`: recipes are switched off, never rewritten.

## Limits

- The owner can mint any amount of anything, so scarcity depends on trusting the owner.
- Nothing stops an owner adding recipes that loop (A to 2B, B to A) and inflate supply. Check your recipe list.
- The metadata URL is whatever you pass at deploy; host your own `{id}.json` files.

## Run

```bash
npm install
npx hardhat test
```

## Stack

Solidity 0.8.24, Hardhat 2, OpenZeppelin Contracts 5.

## License

MIT
