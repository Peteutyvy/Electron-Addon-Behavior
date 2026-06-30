import { EquipmentSlot, ItemStack, Player, RGBA, system, Vector3, world } from "@minecraft/server";
import { adjustCoordinates, distance, fN, isSameLocation, reverseAdjustCoordinates, sendActionBarWarning } from "../misc/utils";
import { debugDrawer, DebugLine } from "@minecraft/debug-utilities";
import { dropOrbsFromBe } from "../misc/beOrb";
import { cableLength, cableToColor } from "../../CONFIG";

export const registeredShapes = [] as DebugLine[];
export const registeredCables = [] as RegisteredCable[];
 
system.beforeEvents.startup.subscribe(initEvent => {
  initEvent.itemComponentRegistry.registerCustomComponent('electron:cable', {
    onUseOn: e => {
      if (e.block?.typeId != "electron:cable_connector") return;

      const player = e.source as Player;
      const block = e.block;
      const blockDimension = e.block.dimension;
      const item = e.itemStack;
      const playerEquippable = player.getComponent("minecraft:equippable");
      const mainHandItemTypeId = playerEquippable?.getEquipment(EquipmentSlot.Mainhand)?.typeId;

      if (e.itemStack?.getDynamicProperty("cable") && player.isSneaking && mainHandItemTypeId) {
        playerEquippable?.setEquipment(EquipmentSlot.Mainhand, new ItemStack(mainHandItemTypeId, 1));
        sendActionBarWarning(player, "electron.cable.warn.un_binded");
      }

      let cableData = item.getDynamicProperty("cable") as any;
      if (cableData) {
        cableData = JSON.parse(cableData as string) as CableData;
      }

      if (!cableData) {
        cableData = {
          source: {
            location: block.location,
            dimensionId: block.dimension.id
          }
        }

        sendActionBarWarning(player, "electron.cable.warn.binded");
        blockDimension.playSound("armor.equip_gold", block.location);

        item.setDynamicProperty("cable", JSON.stringify(cableData));

        player.getComponent("minecraft:equippable")?.setEquipment(EquipmentSlot.Mainhand, item);

      } else if (!isSameLocation(cableData.source.location, block.location)) {
        const source = cableData.source;

        const cable = registeredCables.find(cable => {
          return ((isSameLocation(cable.from, e.block.location) || isSameLocation(cable.to, e.block.location)) && (isSameLocation(cable.from, source.location) || isSameLocation(cable.to, source.location)))
        });

        const length = cableLength.get(item.typeId)!;

        if (distance(source.location, block.location) > length) {
          return sendActionBarWarning(player, "electron.cable.warn.too_far");
        } else if (source.dimensionId != block.dimension.id) {
          return sendActionBarWarning(player, "electron.cable.warn.different_dimension");
        } else if (cable) {
          return sendActionBarWarning(player, "electron.cable.warn.already_connected");
        }

        player.getComponent("minecraft:equippable")?.setEquipment(EquipmentSlot.Mainhand);

        const line = new DebugLine(adjustCoordinates(source.location), adjustCoordinates(block.location));
        line.color = cableToColor.get(item.typeId) as RGBA;
        debugDrawer.addShape(line, block.dimension);

        registeredShapes.push(line);

        registeredCables.push({
          dimensionId: source.dimensionId,
          from: source.location,
          to: block.location,
          typeId: item.typeId,
          be: 0
        })

        sendActionBarWarning(player, "electron.cable.warn.connected");
        blockDimension.playSound("armor.equip_gold", block.location);
      }
    }
  });

  initEvent.blockComponentRegistry.registerCustomComponent('electron:cable_connector', {
    onBreak(e) {
      removeCable(e.block.location, e.dimension.id);
    }
  })
});

export function removeCable(location: Vector3, dimensionId: string): boolean|undefined {
  const cable = registeredCables.find(c => {
    return ((isSameLocation(c.from, location) || isSameLocation(c.to, location)) && dimensionId == c.dimensionId)
  });

  if (!cable) return;

  for (let i = registeredCables.length - 1; i >= 0; i--) {
    const c = registeredCables[i];
    if (isSameLocation(c.from, location) || isSameLocation(c.to, location)) {
      registeredCables.splice(i, 1);

      world.getDimension(cable.dimensionId).spawnItem(new ItemStack(c.typeId, 1), adjustCoordinates(location));
      dropOrbsFromBe(location, dimensionId, c.be);
    }
  }

  for (let i = registeredShapes.length - 1; i >= 0; i--) {
    const shape = registeredShapes[i];
  
    const touches = isSameLocation(reverseAdjustCoordinates(shape.location), location) || isSameLocation(reverseAdjustCoordinates(shape.endLocation), location);
    if (touches) {
      shape.remove();
      registeredShapes.splice(i, 1);
    }
  }

  return true;
}

export function getConnectedCables(location: Vector3, dimensionId: string): RegisteredCable[] {
  return registeredCables.filter(c => {
    return ((isSameLocation(c.from, location) || isSameLocation(c.to, location)) && dimensionId == c.dimensionId);
  });
}

world.afterEvents.playerDimensionChange.subscribe(() => {
  initializeCablesVisible();
})

world.afterEvents.playerSpawn.subscribe(() => {
  system.run(() => {
    initializeCablesVisible();
  })
})

function initializeCablesVisible(): void {
  for (const line of registeredShapes) {
    const cable = registeredCables.find(cable => {
      return (isSameLocation(cable.from, reverseAdjustCoordinates(line.location)) || isSameLocation(cable.to, reverseAdjustCoordinates(line.endLocation)))
    });

    if (!cable) return;

    const visibleToPlayers = world.getDimension(cable.dimensionId).getPlayers();

    line.visibleTo = visibleToPlayers;
  }
}