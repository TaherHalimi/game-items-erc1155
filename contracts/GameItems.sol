// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";

/// @notice Game inventory: the owner hands out items, players burn them to craft better ones.
contract GameItems is ERC1155, Ownable2Step {
    struct Recipe {
        uint256[] inputIds;
        uint256[] inputAmounts;
        uint256 outputId;
        uint256 outputAmount;
        bool enabled;
    }

    Recipe[] private _recipes;

    event RecipeAdded(uint256 indexed recipeId, uint256 indexed outputId);
    event RecipeToggled(uint256 indexed recipeId, bool enabled);
    event Crafted(address indexed player, uint256 indexed recipeId, uint256 times);

    error BadRecipe();
    error RecipeDisabled();
    error ZeroTimes();

    constructor(string memory uri_) ERC1155(uri_) Ownable(msg.sender) {}

    function mint(address to, uint256 id, uint256 amount) external onlyOwner {
        _mint(to, id, amount, "");
    }

    function setURI(string calldata uri_) external onlyOwner {
        _setURI(uri_);
    }

    /// @notice Recipes are never rewritten, so a pending craft cannot change under a player. Disable and add a new one.
    function addRecipe(
        uint256[] calldata inputIds,
        uint256[] calldata inputAmounts,
        uint256 outputId,
        uint256 outputAmount
    ) external onlyOwner returns (uint256 recipeId) {
        // No inputs or a zero amount would be a free mint.
        if (inputIds.length == 0 || inputIds.length != inputAmounts.length || outputAmount == 0) revert BadRecipe();
        for (uint256 i; i < inputAmounts.length; ++i) {
            if (inputAmounts[i] == 0) revert BadRecipe();
        }
        recipeId = _recipes.length;
        _recipes.push(Recipe(inputIds, inputAmounts, outputId, outputAmount, true));
        emit RecipeAdded(recipeId, outputId);
    }

    function setRecipeEnabled(uint256 recipeId, bool enabled) external onlyOwner {
        _recipes[recipeId].enabled = enabled;
        emit RecipeToggled(recipeId, enabled);
    }

    function craft(uint256 recipeId, uint256 times) external {
        Recipe memory r = _recipes[recipeId];
        if (!r.enabled) revert RecipeDisabled();
        if (times == 0) revert ZeroTimes();
        for (uint256 i; i < r.inputAmounts.length; ++i) {
            r.inputAmounts[i] *= times;
        }
        emit Crafted(msg.sender, recipeId, times);
        // Burn before mint: minting calls back into contract players.
        _burnBatch(msg.sender, r.inputIds, r.inputAmounts);
        _mint(msg.sender, r.outputId, r.outputAmount * times, "");
    }

    function recipe(uint256 recipeId) external view returns (Recipe memory) {
        return _recipes[recipeId];
    }

    function recipeCount() external view returns (uint256) {
        return _recipes.length;
    }
}
