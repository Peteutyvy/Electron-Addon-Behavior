import { Block, BlockPermutation, EquipmentSlot, system, Vector3, world } from "@minecraft/server";
import { fN, isSameLocation, sendActionBarWarning, sendError, transferBeToMachine, verifyMachineValid } from "../misc/utils";
import { dropOrbsFromBe } from "../misc/beOrb";
import { CONFIG, machineJsonFlag } from "../../CONFIG";
import { ActionFormData } from "@minecraft/server-ui";

export const registeredElectricalRefineries = [] as RegisteredElectricalRefinery[];

system.beforeEvents.startup.subscribe(initEvent => {
  initEvent.blockComponentRegistry.registerCustomComponent('electron:electrical_refinery', {
    onPlayerInteract(e) {
      const player = e.player;
      if (!player) return;

      const machine = getElectricalRefinery(e.block.location, e.dimension.id);
      if (!machine) {
        sendError(player, "This machine cant be found in the database...");
        e.dimension.setBlockType(e.block.location, "minecraft:air");
        return;
      }

      const equippable = player.getComponent("minecraft:equippable");
      const item = equippable?.getEquipment(EquipmentSlot.Mainhand);
      const playDepositSound = () => {
        e.dimension.playSound("bundle.drop_contents", e.block.location);
      }

      if (item?.typeId === "electron:uranium") {
        if (machine.uraniumCount + 1 > CONFIG.electricalRefinery.maxUraniumAmount) {
          return sendActionBarWarning(player, "electron.machine.electrical_refinery.warn.full")
        }
        playDepositSound();
        machine.uraniumCount += 1;
        e.block.setPermutation(BlockPermutation.resolve("electron:electrical_refinery", {"electron:has_uranium": true}));
        if (item.amount == 1) {
          equippable?.setEquipment(EquipmentSlot.Mainhand);
          return;
        }
        item.amount -= 1;
        equippable?.setEquipment(EquipmentSlot.Mainhand, item);
        return;
      }

      const form = new ActionFormData()
        .title({rawtext: [{text: machineJsonFlag.get("electron:electrical_refinery")}, {translate: "electron.machine.electrical_refinery.ui.title"}]})
        .body({translate: "electron.machine.electrical_refinery.ui.body"})
        .label(`BE: ${fN(machine.be)}/${fN(CONFIG.electricalRefinery.maxBe)}`)
        .label({rawtext: [{translate: "item.electron:uranium"}, {text: `: ${fN(machine.uraniumCount)}/${fN(CONFIG.electricalRefinery.maxUraniumAmount)}`}]})
        .label({rawtext: [{translate: "item.electron:refined_uranium"}, {text: `: ${fN(machine.refinedUraniumCount)}/${fN(CONFIG.electricalRefinery.maxRefinedUraniumAmount)}`}]})
        .button({translate: machine.isEnabled ? "electron.button.deactivate" : "electron.button.activate"})
        .button({translate: "electron.machine.electrical_refinery.ui.button.remove_uranium"})

        .button(`BE: ${fN(machine.be)}/${fN(CONFIG.electricalRefinery.maxBe)}`, (100 - (machine.be / CONFIG.electricalRefinery.maxBe * 100)).toFixed(0))
        .button({rawtext: [{translate: "item.electron:uranium"}, {text: `: ${fN(machine.uraniumCount)}/${fN(CONFIG.electricalRefinery.maxUraniumAmount)}`}]}, (100 - (machine.uraniumCount / CONFIG.electricalRefinery.maxUraniumAmount * 100)).toFixed(0))
        .button({rawtext: [{translate: "item.electron:refined_uranium"}, {text: `: ${fN(machine.refinedUraniumCount)}/${fN(CONFIG.electricalRefinery.maxRefinedUraniumAmount)}`}]}, (100 - (machine.refinedUraniumCount / CONFIG.electricalRefinery.maxRefinedUraniumAmount * 100)).toFixed(0))
      form.show(player).then(r => {
        if (r.canceled) return;

        switch (r.selection) {
          case 0:
            machine.isEnabled = !machine.isEnabled;
            sendActionBarWarning(player, machine.isEnabled ? "electron.machine.electrical_refinery.warn.activated" : "electron.machine.electrical_refinery.warn.deactivated")
            break;
        
          default:
            break;
        }
      })
    },

    beforeOnPlayerPlace(e) {
      registeredElectricalRefineries.push({
        dimensionId: e.dimension.id,
        location: e.block.location,
        isEnabled: false,
        uraniumCount: 0,
        refinedUraniumCount: 0,
        be: 0,
        typeId: "electron:electrical_refinery"
      })
    },

    onBreak(e) {
      system.run(() => {
        deleteElectricalGenerator(e.block.location, e.dimension.id);
      });
    }
  });
});

function deleteElectricalGenerator(location: Vector3, dimensionId: string): void {
  for (let i = 0; i < registeredElectricalRefineries.length; i++) {
    const machine = registeredElectricalRefineries[i];
    if (isSameLocation(location, machine.location) && machine.dimensionId == dimensionId) {
      dropOrbsFromBe(machine.location, machine.dimensionId, machine.be);

      registeredElectricalRefineries.splice(i, 1);
    }
  }
}

export function getElectricalRefinery(blockLocation: Vector3, blockDimensionId: string): RegisteredElectricalRefinery|undefined {
  return registeredElectricalRefineries.find(b => isSameLocation(b.location, blockLocation) && b.dimensionId == blockDimensionId);
}

system.runInterval(() => {
  for (const machine of registeredElectricalRefineries) {
    if (!machine.isEnabled) continue;
    let haveGenerated = false
    const machineDimension = world.getDimension(machine.dimensionId);

    if (verifyMachineValid(machine, deleteElectricalGenerator)) continue;

    const block = machineDimension.getBlock(machine.location) as Block;
    
    if (machine.refinedUraniumCount >= CONFIG.electricalRefinery.maxRefinedUraniumAmount) continue

    if (machine.uraniumCount > 0 && machine.be >= CONFIG.electricalRefinery.refineBeCost && machine.refinedUraniumCount < CONFIG.electricalRefinery.maxRefinedUraniumAmount) {
      machine.uraniumCount -= 1;
      machine.refinedUraniumCount += 1;
      machine.be -= CONFIG.electricalRefinery.refineBeCost;
      haveGenerated = true;
    }

    if (haveGenerated) {
      block.setPermutation(BlockPermutation.resolve("electron:electrical_refinery", {"electron:active": true}));
    } else {
      block.setPermutation(BlockPermutation.resolve("electron:electrical_refinery", {"electron:active": false}));
    }

    if (machine.uraniumCount > 0 || machine.refinedUraniumCount > 0) {
      block.setPermutation(BlockPermutation.resolve("electron:electrical_refinery", {"electron:has_uranium": true}));
    } else {
      block.setPermutation(BlockPermutation.resolve("electron:electrical_refinery", {"electron:has_uranium": false}));
    }
  }
}, 100);

system.runInterval(() => {
  transferBeToMachine(registeredElectricalRefineries);
}, 20)