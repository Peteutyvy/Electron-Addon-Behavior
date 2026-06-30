import { Player, system } from "@minecraft/server";
import { removeCable } from "../electricity/cable";

system.beforeEvents.startup.subscribe(initEvent => {
  initEvent.itemComponentRegistry.registerCustomComponent('electron:plier', {
    onUseOn(e) {
      const block = e.block;
      
      if (!block) return;

      if (block.typeId === "electron:cable_connector")  {
        if (removeCable(block.location, block.dimension.id)) {
          block.dimension.playSound("block.beehive.shear", block.location);
        }
      }
    }
  })
});