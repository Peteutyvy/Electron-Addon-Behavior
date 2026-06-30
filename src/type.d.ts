import { Vector3 } from "@minecraft/server";

declare global {
  interface CableData {
    source: {
      location: Vector3
      dimensionId: string
    }
  }
  
  interface RegisteredCable {
    dimensionId: string
    from: Vector3
    to: Vector3
    typeId: string
    be: number
  }

  interface RegisteredCoalGenerator {
    dimensionId: string
    location: Vector3
    charcoalAmount: number
    coalAmount: number
    be: number
    isEnabled: boolean,
    typeId: string
  }

  interface RegisteredBattery {
    dimensionId: string
    location: Vector3
    typeId: string
    mode: "absorb" | "spread" | "inactive"
    be: number
  }

  interface RegisteredElectricalRefinery {
    dimensionId: string
    location: Vector3
    isEnabled: boolean
    uraniumCount: number
    refinedUraniumCount: number
    be: number,
    typeId: string
  }

  interface RegisteredNuclearReactor {
    dimensionId: string
    location: Vector3
    isEnabled: boolean
    uraniumCount: number
    refinedUraniumCount: number
    typeId: string
    be: number
  }
}
