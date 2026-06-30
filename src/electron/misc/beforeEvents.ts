import { EquipmentSlot, world } from "@minecraft/server";

world.beforeEvents.playerPlaceBlock.subscribe(e => {
  const item = e.player.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot.Mainhand);
  
  if (e.block.typeId == "electron:coal_generator" && item?.typeId === "minecraft:coal_block") {
    e.cancel = true;
  }
})