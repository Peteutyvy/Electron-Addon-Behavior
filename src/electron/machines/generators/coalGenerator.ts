import { Block, BlockPermutation, EquipmentSlot, ItemStack, system, Vector3, world } from "@minecraft/server";
import { fN, isSameLocation, sendActionBarWarning, transferBeToCables, verifyMachineValid } from "../../misc/utils";
import { ActionFormData } from "@minecraft/server-ui";
import { CONFIG, machineJsonFlag } from "../../../CONFIG";
import { dropOrbsFromBe } from "../../misc/beOrb";

export const registeredCoalGenerators = [] as RegisteredCoalGenerator[];

system.beforeEvents.startup.subscribe(initEvent => {
  initEvent.blockComponentRegistry.registerCustomComponent('electron:coal_generator', {
    onPlayerInteract(e) {
      const player = e.player;
      if (!player) return;

      const gen = getCoalGenerator(e.block.location, e.block.dimension.id);
      if (!gen) {
        e.dimension.setBlockType(e.block.location, "minecraft:air");
        return;
      }

      const equippable = player.getComponent("minecraft:equippable");
      const item = equippable?.getEquipment(EquipmentSlot.Mainhand);
      const playDepositSound = () => {
        e.dimension.playSound("bundle.drop_contents", e.block.location);
      }

      if (item?.typeId === "minecraft:coal") {
        if (gen.coalAmount + 1 > CONFIG.coalGenerator.maxCoalAmount) {
          return sendActionBarWarning(player, "electron.machine.coal_generator.warn.full")
        }
        playDepositSound();
        gen.coalAmount += 1;
        if (item.amount == 1) {
          equippable?.setEquipment(EquipmentSlot.Mainhand);
          return;
        }
        item.amount -= 1;
        equippable?.setEquipment(EquipmentSlot.Mainhand, item);
        return;
      } else if (item?.typeId === "minecraft:charcoal") {
        if (gen.charcoalAmount + 1 > CONFIG.coalGenerator.maxCharcoalAmount) {
          return sendActionBarWarning(player, "electron.machine.coal_generator.warn.full")
        }
        playDepositSound();
        gen.charcoalAmount += 1;
        if (item.amount == 1) {
          equippable?.setEquipment(EquipmentSlot.Mainhand);
          return;
        }
        item.amount -= 1;
        equippable?.setEquipment(EquipmentSlot.Mainhand, item);
        return;
      } else if (item?.typeId === "minecraft:coal_block") {
        if (gen.coalAmount + 9 > CONFIG.coalGenerator.maxCoalAmount) {
          return sendActionBarWarning(player, "electron.machine.coal_generator.warn.full")
        }
        playDepositSound();
        gen.coalAmount += 9;
        if (item.amount == 1) {
          equippable?.setEquipment(EquipmentSlot.Mainhand);
          return;
        }
        item.amount -= 1;
        equippable?.setEquipment(EquipmentSlot.Mainhand, item);
        return;
      }

      const form = new ActionFormData()
        .title({rawtext: [{text: machineJsonFlag.get("electron:coal_generator")}, {translate: "electron.machine.coal_generator.ui.title"}]})
        .body({translate: "electron.machine.coal_generator.ui.body"})
        .label(`BE: ${fN(gen.be)}/${fN(CONFIG.coalGenerator.maxBe)}`)
        .label({rawtext: [{translate: "item.coal.name"}, {text: `: ${fN(gen.coalAmount)}/${fN(CONFIG.coalGenerator.maxCoalAmount)}`}]})
        .label({rawtext: [{translate: "item.charcoal.name"}, {text: `: ${fN(gen.charcoalAmount)}/${fN(CONFIG.coalGenerator.maxCharcoalAmount)}`}]})
        .button({translate: gen.isEnabled ? "electron.button.deactivate" : "electron.button.activate"})
        .button({translate: "electron.machine.coal_generator.ui.button.remove_fuel"})

        .button(`BE: ${fN(gen.be)}/${fN(CONFIG.coalGenerator.maxBe)}`, (100 - (gen.be / CONFIG.coalGenerator.maxBe * 100)).toFixed(0))
        .button({rawtext: [{translate: "item.coal.name"}, {text: `: ${fN(gen.coalAmount)}/${fN(CONFIG.coalGenerator.maxCoalAmount)}`}]}, (100 - (gen.coalAmount / CONFIG.coalGenerator.maxCoalAmount * 100)).toFixed(0))
        .button({rawtext: [{translate: "item.charcoal.name"}, {text: `: ${fN(gen.charcoalAmount)}/${fN(CONFIG.coalGenerator.maxCharcoalAmount)}`}]}, (100 - (gen.charcoalAmount / CONFIG.coalGenerator.maxCharcoalAmount * 100)).toFixed(0))
      form.show(player).then(r => {
        if (r.canceled) return;

        switch (r.selection) {
          case 0:
            gen.isEnabled = !gen.isEnabled;
            sendActionBarWarning(player, gen.isEnabled ? "electron.machine.coal_generator.warn.activated" : "electron.machine.coal_generator.warn.deactivated")
            break;
        
          default:
            break;
        }
      })
    },

    beforeOnPlayerPlace(e) {
      registeredCoalGenerators.push({
        dimensionId: e.dimension.id,
        location: e.block.location,
        charcoalAmount: 0,
        coalAmount: 0,
        be: 0,
        isEnabled: false,
        typeId: "electron:coal_generator"
      });
    },

    onBreak(e) {
      deleteCoalGenerator(e.block.location, e.dimension.id);
    }
  });
});

function deleteCoalGenerator(location: Vector3, dimensionId: string): void {
  for (let i = 0; i < registeredCoalGenerators.length; i++) {
    const gen = registeredCoalGenerators[i];
    const genDimension = world.getDimension(gen.dimensionId);
    if (isSameLocation(location, gen.location) && gen.dimensionId == dimensionId) {
      if (gen.coalAmount > 0) {
        genDimension.spawnItem(new ItemStack("minecraft:coal", gen.coalAmount), gen.location);
      } 
      if (gen.charcoalAmount > 0) {
        genDimension.spawnItem(new ItemStack("minecraft:charcoal", gen.charcoalAmount), gen.location);
      }
      
      dropOrbsFromBe(gen.location, gen.dimensionId, gen.be);

      registeredCoalGenerators.splice(i, 1);
    }
  }
}

export function getCoalGenerator(blockLocation: Vector3, blockDimensionId: string): RegisteredCoalGenerator|undefined {
  return registeredCoalGenerators.find(g => isSameLocation(g.location, blockLocation) && g.dimensionId == blockDimensionId);
}

system.runInterval(() => {
  for (const gen of registeredCoalGenerators) {
    let haveGenerated = false
    const genDimension = world.getDimension(gen.dimensionId);
    if (verifyMachineValid(gen, deleteCoalGenerator)) continue;
    const block = genDimension.getBlock(gen.location) as Block;
    
    if (gen.be >= CONFIG.coalGenerator.maxBe || !gen.isEnabled) {
      if (block.permutation.getState("electron:active" as any)) {
        block.setPermutation(BlockPermutation.resolve("electron:coal_generator", {"electron:active": false}));
      }
      continue;
    }

    if (gen.coalAmount > 0) {
      gen.coalAmount -= 1;
      gen.be = Math.min(gen.be + 10, CONFIG.coalGenerator.maxBe);
      haveGenerated = true;
    }

    if (gen.charcoalAmount > 0) {
      gen.charcoalAmount -= 1;
      gen.be = Math.min(gen.be + 10, CONFIG.coalGenerator.maxBe);
      haveGenerated = true;
    }

    if (haveGenerated) {
      for (let i = 0; i < 2 * Math.PI; i += Math.PI / 4) {
        genDimension.spawnParticle("minecraft:white_smoke_particle", {x: gen.location.x + 0.5 + (Math.sin(i) / 3), y: gen.location.y + 1, z: gen.location.z + 0.5 + (Math.cos(i) / 3)});
      }
      genDimension.playSound("block.blastfurnace.fire_crackle", gen.location, {volume: 3});
      block.setPermutation(BlockPermutation.resolve("electron:coal_generator", {"electron:active": true}));
      continue;
    }

    block.setPermutation(BlockPermutation.resolve("electron:coal_generator", {"electron:active": false}));
  }

  transferBeToCables(registeredCoalGenerators);
}, 20);