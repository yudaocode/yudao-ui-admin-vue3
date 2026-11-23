/**
 * 事件总线：替代源 utils/eventBus（Vue 2 实例做的总线），基于宿主已有的 mitt。
 * 保持 $on、$off、$emit 的调用方式（$emit 支持多个参数），另提供 $once、reset。
 * 设计器、查看器卸载时调用 reset() 清空全部监听。
 */
// TODO @AI：有更好的解决方案么？？？
import mitt from 'mitt'

const emitter = mitt()
// 处理函数 -> 包装函数，用于按原函数取消监听
const wrappers = new Map()

function wrap(handler) {
  let list = wrappers.get(handler)
  if (!list) {
    list = []
    wrappers.set(handler, list)
  }
  const wrapped = (args) => handler(...args)
  list.push(wrapped)
  return wrapped
}

export const eventBus = {
  $on(name, handler) {
    emitter.on(name, wrap(handler))
    return eventBus
  },
  $once(name, handler) {
    const onceHandler = (...args) => {
      eventBus.$off(name, onceHandler)
      handler(...args)
    }
    return eventBus.$on(name, onceHandler)
  },
  /** 不传参数：取消全部；只传事件名：取消该事件全部监听；传处理函数：只取消该函数 */
  $off(name, handler) {
    if (name === undefined) {
      eventBus.reset()
      return eventBus
    }
    if (handler === undefined) {
      emitter.all.delete(name)
      return eventBus
    }
    const list = wrappers.get(handler) || []
    const handlers = emitter.all.get(name) || []
    for (let i = list.length - 1; i >= 0; i--) {
      if (handlers.includes(list[i])) {
        emitter.off(name, list[i])
        list.splice(i, 1)
        break
      }
    }
    return eventBus
  },
  $emit(name, ...args) {
    emitter.emit(name, args)
    return eventBus
  },
  /** 清空全部监听 */
  reset() {
    emitter.all.clear()
    wrappers.clear()
  }
}

export default eventBus
