import { BlockPermutation, EquipmentSlot, system, Vector3, world } from "@minecraft/server";
import { dropOrbsFromBe } from "../misc/beOrb";
import { fN, getKeyFromValue, isSameLocation, sendActionBarWarning, sendError } from "../misc/utils";
import { ModalFormData } from "@minecraft/server-ui";
import { getConnectedCables, registeredShapes } from "../electricity/cable";
import { batteryCapacity, batteryStep, cableCapacity, cableStep, machineJsonFlag, orbTiers } from "../../CONFIG";

export const registeredBatteries = [] as RegisteredBattery[];

const modeToIndex = {
  "spread": 0,
  "absorb": 1,
  "inactive": 2
}

system.beforeEvents.startup.subscribe(initEvent => {
  initEvent.blockComponentRegistry.registerCustomComponent('electron:battery', {
    onPlayerInteract(e) {
      const player = e.player;
      if (!player) return;

      const battery = getBattery(e.block.location, e.dimension.id);
      if (!battery) {
        sendError(player, "This battery cant be found in the database...");
        e.dimension.setBlockType(e.block.location, "minecraft:air");
        return;
      }
      const equippable = player.getComponent("minecraft:equippable");
      const item = equippable?.getEquipment(EquipmentSlot.Mainhand);
      const capacity = batteryCapacity.get(battery.typeId)!;
      const percentage = battery.be / (batteryCapacity.get(battery.typeId) ?? 0) * 100

      const orb = orbTiers.find(o => o.id === item?.typeId);
      if (item && orb) {
        if (battery.be + orb.value > capacity) return sendActionBarWarning(player, "electron.machine.battery.warn.full");

        battery.be += orb.value;

        if (item.amount == 1) {
          equippable?.setEquipment(EquipmentSlot.Mainhand);
          return;
        }

        item.amount -= 1;
        equippable?.setEquipment(EquipmentSlot.Mainhand, item);
        return;
      }

      const form = new ModalFormData()
        .title({rawtext: [{text: machineJsonFlag.get(e.block.typeId)}, {translate: `electron.machine.${e.block.typeId.replace("electron:", "")}.ui.title`}]})

        .label({translate: `electron.machine.${e.block.typeId.replace("electron:", "")}.ui.body`})
        .label({rawtext: [
          {text: `BE: ${fN(battery.be)}/${fN(batteryCapacity.get(battery.typeId) ?? 0)}\n`},
          {translate: "electron.misc.mode"},
          {text: ": "},
          {translate: `electron.machine.battery.modes.${battery.mode}`}
        ]})

        .dropdown({translate: "electron.machine.battery.ui.mode_selection"}, [
          {translate: "electron.machine.battery.modes.spread"},
          {translate: "electron.machine.battery.modes.absorb"},
          {translate: "electron.machine.battery.modes.inactive"}
        ], {defaultValueIndex: modeToIndex[battery.mode]})

        .textField({translate: "electron.machine.battery.ui.be_to_item"}, "100")

        .label((100 - percentage).toFixed(0))
        .label(`${fN(battery.be)}/${fN(batteryCapacity.get(battery.typeId) ?? 0)} (${percentage.toFixed(1)}%%)`)

        .submitButton({translate: "electron.button.apply"})
      form.show(player).then(r => {
        if (!r.formValues || !getBattery(e.block.location, e.dimension.id)) return;

        const modeIndexChoice = r.formValues[2] as number;
        const modeChoice = getKeyFromValue(modeToIndex, modeIndexChoice) as "absorb" | "spread" | "inactive";
        if (!modeChoice) return sendError(player, "This mode doesn't exist");
        battery.mode = modeChoice;

        const removeCountStr = r.formValues[3];
        if (removeCountStr !== "") {
          let removeCount = Number(removeCountStr);
          if (isNaN(removeCount)) {
            return sendActionBarWarning(player, "electron.misc.ui.warn.invalid_number");
          } else if (removeCount < 100) {
            return sendActionBarWarning(player, "electron.machine.battery.warn.remove_rule");
          } else if (removeCount > battery.be) {
            return sendActionBarWarning(player, "electron.machine.battery.warn.not_enough_be");
          }

          removeCount = Math.floor(removeCount / 100) * 100;

          battery.be -= removeCount;
          dropOrbsFromBe(player.location, battery.dimensionId, removeCount);
        }
      })
    },

    beforeOnPlayerPlace(e) {
      registeredBatteries.push({
        dimensionId: e.dimension.id,
        location: e.block.location,
        typeId: e.permutationToPlace.type.id,
        mode: "absorb",
        be: 0
      })
    },

    onBreak(e) {
      system.run(() => {
        deleteBattery(e.block.location, e.dimension.id);
      });
    }
  });
});

function deleteBattery(location: Vector3, dimensionId: string): void {
  for (let i = 0; i < registeredBatteries.length; i++) {
    const bat = registeredBatteries[i];
    if (isSameLocation(location, bat.location) && bat.dimensionId == dimensionId) {
      dropOrbsFromBe(bat.location, bat.dimensionId, bat.be);

      registeredBatteries.splice(i, 1);
    }
  }
}

export function getBattery(blockLocation: Vector3, blockDimensionId: string): RegisteredBattery|undefined {
  return registeredBatteries.find(b => isSameLocation(b.location, blockLocation) && b.dimensionId == blockDimensionId);
}

system.runInterval(() => {
  for (let i = 0; i < registeredBatteries.length; i++) {

    const battery = registeredBatteries[i];
    const dimension = world.getDimension(battery.dimensionId);

    if (dimension.isChunkLoaded(battery.location) == false) continue;

    const block = dimension.getBlock(battery.location);

    if (!block) continue;
    if (block.isAir) {
      deleteBattery(battery.location, battery.dimensionId);
      continue;
    }

    const capacity = batteryCapacity.get(block.typeId)!;

    let level = Math.floor((battery.be / capacity) * 8);
    if (battery.be > 0) level = Math.max(level, 1);
    if (level > 8 || isNaN(level)) level = 8;

    block.setPermutation(
      BlockPermutation.resolve(battery.typeId, {
        "electron:charge_level": level
      })
    );

    if (battery.mode === "inactive") continue;
    const aboveBlock = block.above();
    if (!aboveBlock || aboveBlock.typeId !== "electron:cable_connector") continue;

    const connectedCables = getConnectedCables(aboveBlock?.location, dimension.id);

    if (battery.mode === "spread") {
      for (const cable of connectedCables) {
        const cap = cableCapacity.get(cable.typeId)!;
        const space = cap - cable.be;
        const step = batteryStep.get(battery.typeId)!;
    
        if (battery.be <= 0) break;
        if (space <= 0) continue;
    
        const amount = Math.min(step, space, battery.be);
    
        cable.be += amount;
        battery.be -= amount;
      }
    } else if (battery.mode === "absorb") {
      for (const cable of connectedCables) {
        const space = capacity - battery.be;
        const step = cableStep.get(cable.typeId)!;
    
        if (space <= 0) break;
    
        if (space < step && cable.be > 0) {
          battery.be += space;
          cable.be -= space;
        } 
        else if (cable.be >= step) {
          battery.be += step;
          cable.be -= step;
        } 
        else if (cable.be > 0) {
          battery.be += cable.be;
          cable.be = 0;
        }
      }
    }
  }
}, 20);