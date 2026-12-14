/*
  MeowFish-AutoFish
  Copyright (c) 2025 MiaoMiaoMax (2025-present)

  本作品采用知识共享署名-非商业性-相同方式共享 4.0 国际许可协议进行许可。 要查看此许可证的副本，请访问
  https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans

  This work is licensed under the Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License. To view a copy of this license, visit
  https://creativecommons.org/licenses/by-nc-sa/4.0/
*/

/**
 * 事件信号类，用于管理事件的订阅、取消订阅和触发
 *
 * @template T 事件对象类型
 */
export class EventSignal<T = unknown> {
  constructor();
  subscribe(callback: (arg: T) => void): (arg: T) => void;
  unsubscribe(callback: (arg: T) => void): void;
  trigger(arg: T): void;
}
