/*
  MeowFish-AutoFish
  Copyright (c) 2025 MiaoMiaoMax (2025-present)

  本作品采用知识共享署名-非商业性-相同方式共享 4.0 国际许可协议进行许可。 要查看此许可证的副本，请访问
  https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans

  This work is licensed under the Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License. To view a copy of this license, visit
  https://creativecommons.org/licenses/by-nc-sa/4.0/
*/

import { EquipmentSlot, Player, ItemStack, ContainerSlot } from "@minecraft/server";
import { EventSignal } from "./EventSignal.d.ts";

export enum equipmentSlotEnum {
  Unknown = "unknown",
  Mainhand = EquipmentSlot.Mainhand,
  Offhand = EquipmentSlot.Offhand,
}

export interface AfterItemUseEvent {
  /** 玩家 */
  readonly player: Player;
  /** 物品 */
  itemStack: ItemStack;
  /** 装备槽类型 */
  equipmentSlot: equipmentSlotEnum;
}

/** 有主副手判定的物品使用信号 */
export type afterItemUseSignal = EventSignal<AfterItemUseEvent>;
