import { system, Vector3 } from "@minecraft/server";
import { isSameLocation, sendError } from "../../misc/utils";
import { dropOrbsFromBe } from "../../misc/beOrb";

export const registeredNuclearReactors = [] as RegisteredElectricalRefinery[];

system.beforeEvents.startup.subscribe(initEvent => {
  initEvent.blockComponentRegistry.registerCustomComponent('electron:nuclear_reactor', {
    onPlayerInteract(e) {
      const player = e.player;
      if (!player) return;

      const battery = getNuclearReactor(e.block.location, e.dimension.id);
      if (!battery) {
        sendError(player, "This machine cant be found in the database...");
        e.dimension.setBlockType(e.block.location, "minecraft:air");
        return;
      }
    },

    beforeOnPlayerPlace(e) {
      registeredNuclearReactors.push({
        dimensionId: e.dimension.id,
        location: e.block.location,
        isEnabled: false,
        uraniumCount: 0,
        refinedUraniumCount: 0,
        be: 0,
        typeId: "electron:nuclear_reactor"
      })
    },

    onBreak(e) {
      system.run(() => {
        deleteNuclearReactor(e.block.location, e.dimension.id);
      });
    }
  });
});

function deleteNuclearReactor(location: Vector3, dimensionId: string): void {
  for (let i = 0; i < registeredNuclearReactors.length; i++) {
    const machine = registeredNuclearReactors[i];
    if (isSameLocation(location, machine.location) && machine.dimensionId == dimensionId) {
      dropOrbsFromBe(machine.location, machine.dimensionId, machine.be);

      registeredNuclearReactors.splice(i, 1);
    }
  }
}

export function getNuclearReactor(blockLocation: Vector3, blockDimensionId: string): RegisteredElectricalRefinery|undefined {
  return registeredNuclearReactors.find(b => isSameLocation(b.location, blockLocation) && b.dimensionId == blockDimensionId);
}