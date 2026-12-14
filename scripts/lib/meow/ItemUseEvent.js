/*
  MeowFish-AutoFish
  Copyright (c) 2025 MiaoMiaoMax (2025-present)

  本作品采用知识共享署名-非商业性-相同方式共享 4.0 国际许可协议进行许可。 要查看此许可证的副本，请访问
  https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans

  This work is licensed under the Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License. To view a copy of this license, visit
  https://creativecommons.org/licenses/by-nc-sa/4.0/
*/

import * as mc from "@minecraft/server";
import { EventSignal } from "./EventSignal.js";
import { detectFishingRodHand } from "./FishingRodHandDetector.js";

class ItemUseEventManager {
  /**
   * 有主副手判定的物品使用信号
   * @beta 目前为钓鱼竿定制版，非通用
   * @type {import("../@types/ItemUseEvent").afterItemUseSignal}
   */
  afterItemUse = new EventSignal();

  constructor() {
    this.#init();
  }

  #init() {
    mc.world.afterEvents.itemUse.subscribe((event) => {
      const player = event.source;
      if (!player?.isValid) return;

      // 只处理钓鱼竿
      if (event.itemStack?.typeId !== "minecraft:fishing_rod") {
        return;
      }

      const equipmentSlot = detectFishingRodHand(
        player,
        event.itemStack
      );

      this.afterItemUse.trigger({
        player,
        itemStack: event.itemStack,
        equipmentSlot,
      });
    });
  }
}

export const itemUseEvents = new ItemUseEventManager();
