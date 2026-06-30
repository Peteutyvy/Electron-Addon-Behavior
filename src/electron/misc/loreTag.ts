import { world } from "@minecraft/server";

world.afterEvents.playerInventoryItemChange.subscribe(e => {
  const item = e.itemStack;
  if (!item) return;

  if (item.typeId.startsWith("electron:") || item.getLore().length < 1) {
    item.setLore(["§r§1Electron Addon"]);

    const inventory = e.player.getComponent("inventory");
    if (!inventory) return;
    inventory.container.setItem(e.slot, item);
  }
});