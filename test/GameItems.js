const { expect } = require("chai");
const { ethers } = require("hardhat");

const [WOOD, IRON, SWORD] = [1n, 2n, 100n];

async function setup() {
  const [, alice] = await ethers.getSigners();
  const g = await ethers.deployContract("GameItems", ["https://example.com/items/{id}.json"]);
  await g.mint(alice.address, WOOD, 10n);
  await g.mint(alice.address, IRON, 5n);
  await g.addRecipe([WOOD, IRON], [2n, 1n], SWORD, 1n);
  return { g, alice, player: g.connect(alice) };
}

describe("GameItems", () => {
  it("crafting burns the inputs and mints the output", async () => {
    const { g, alice, player } = await setup();
    await expect(player.craft(0, 3)).to.emit(g, "Crafted").withArgs(alice.address, 0, 3);
    expect(await g.balanceOf(alice.address, WOOD)).to.equal(4n);
    expect(await g.balanceOf(alice.address, IRON)).to.equal(2n);
    expect(await g.balanceOf(alice.address, SWORD)).to.equal(3n);
  });

  it("missing materials revert and burn nothing", async () => {
    const { g, alice, player } = await setup();
    await expect(player.craft(0, 6)).to.be.revertedWithCustomError(g, "ERC1155InsufficientBalance");
    expect(await g.balanceOf(alice.address, WOOD)).to.equal(10n);
  });

  it("duplicate inputs must all be paid", async () => {
    const { g, player } = await setup();
    await g.addRecipe([IRON, IRON], [3n, 3n], SWORD, 1n); // needs 6, has 5
    await expect(player.craft(1, 1)).to.be.revertedWithCustomError(g, "ERC1155InsufficientBalance");
  });

  it("rejects recipes that would mint for free", async () => {
    const { g } = await setup();
    for (const [ids, amts, out] of [[[], [], 1n], [[WOOD], [], 1n], [[WOOD], [0n], 1n], [[WOOD], [1n], 0n]])
      await expect(g.addRecipe(ids, amts, SWORD, out)).to.be.revertedWithCustomError(g, "BadRecipe");
  });

  it("zero and overflowing craft counts revert", async () => {
    const { g, player } = await setup();
    await expect(player.craft(0, 0)).to.be.revertedWithCustomError(g, "ZeroTimes");
    await expect(player.craft(0, ethers.MaxUint256)).to.be.revertedWithPanic(0x11);
  });

  it("recipes can be disabled and re-enabled", async () => {
    const { g, player } = await setup();
    await g.setRecipeEnabled(0, false);
    await expect(player.craft(0, 1)).to.be.revertedWithCustomError(g, "RecipeDisabled");
    await g.setRecipeEnabled(0, true);
    await player.craft(0, 1);
  });

  it("only the owner mints, sets the URI and manages recipes", async () => {
    const { g, alice, player } = await setup();
    for (const call of [
      () => player.mint(alice.address, SWORD, 1n),
      () => player.setURI("x"),
      () => player.addRecipe([WOOD], [1n], SWORD, 1n),
      () => player.setRecipeEnabled(0, false),
    ])
      await expect(call()).to.be.revertedWithCustomError(g, "OwnableUnauthorizedAccount");
  });
});
