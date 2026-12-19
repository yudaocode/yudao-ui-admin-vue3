import type { Ref } from 'vue'
import type { useSelection } from './use-selection'

import { markRaw, nextTick, ref } from 'vue'

import { cloneDeep } from '@/utils'
import { Revoke } from '@/views/report/ajreport/dashboard/designer/utils'

/** 右键菜单的对齐方式 */
export type LayerAlign =
  'left' | 'right' | 'horizontal_center' | 'top' | 'bottom' | 'vertical_center'

/**
 * 设计器的图层操作：右键菜单（删除、锁定、复制、置顶置底、上下移、对齐、编组、解除编组）、图层栏拖动排序、撤销重做、
 * 操作历史跳转，以及快捷键用的「对选中组件」复制、删除、锁定（见 useShortcuts）。
 *
 * 撤销记录在这里创建；往里记录（widgets 变化时 push）的监听在 index.vue。
 * 编组只是给成员组件记同一个 value.groupId（保存时写进 setup.groupId，见 usePersist），不嵌套、不改变成员的位置、层级和渲染；
 * 整组选中、整体拖动见 useSelection
 */
export const useLayer = (ctx: {
  widgets: Ref<any[]> // 画布上的组件
  widgetIndex: Ref<number> // 当前选中组件的下标
  widgetRefs: Ref<any[]> // 画布上的组件实例（widget-shell.vue）
  selection: ReturnType<typeof useSelection>
  layerClick: (event, index: number) => void // 按图层点击的方式选中组件
}) => {
  const { widgets, widgetIndex, widgetRefs, selection } = ctx
  const { selectedWidgets, boxSelectFlag } = selection
  const message = useMessage()

  const revoke = markRaw(new Revoke()) // 处理历史记录
  const styleObj = ref<Record<string, any>>({ left: 0, top: 0 }) // 右键菜单的位置和是否显示
  const visibleContentMenu = ref(false)

  let rightClickIndex = -1
  let rightClickWidget: any = null

  /** 撤销 */
  const handleUndo = () => {
    const record = revoke.undo()
    if (!record) {
      return false
    }
    widgets.value = record
    selection.resetSelectionAfterWidgetsReplaced()
  }

  /** 恢复 */
  const handleRedo = () => {
    const record = revoke.redo()
    if (!record) {
      return false
    }
    widgets.value = record
    selection.resetSelectionAfterWidgetsReplaced()
  }

  /** 操作历史：跳到第 index 步（见 Revoke.goTo），同撤销重做一样换上快照、清掉选中 */
  const jumpHistory = (index: number) => {
    const record = revoke.goTo(index)
    if (!record) {
      return false
    }
    widgets.value = record
    selection.resetSelectionAfterWidgetsReplaced()
  }

  // ========== 快捷键：作用于当前选中的组件（见 useShortcuts） ==========

  /** 当前选中的组件在 widgets 里的下标，按画布顺序 */
  const getSelectedIndexes = () =>
    selectedWidgets.value
      .map((sw) => widgets.value.findIndex((w) => w.value === sw.value))
      .filter((index) => index >= 0)
      .sort((a, b) => a - b)

  /** 有没有选中的组件 */
  const hasSelection = () => getSelectedIndexes().length > 0

  /** 复制选中的组件：单选同右键「复制图层」，多选同多选复制 */
  const copySelection = () => {
    const indexes = getSelectedIndexes()
    if (!indexes.length) {
      return false
    }
    rightClickIndex = indexes[0]
    rightClickWidget = widgets.value[indexes[0]]
    copyLayer()
    return true
  }

  /** 删除选中的组件（调用方已确认）：同右键删除，删除后清掉选中、右侧面板回到大屏设置 */
  const deleteSelection = () => {
    const values = new Set(getSelectedIndexes().map((index) => widgets.value[index].value))
    if (!values.size) {
      return false
    }
    widgets.value = widgets.value.filter((w) => !values.has(w.value))
    pruneGroups()
    selection.resetSelectionAfterWidgetsReplaced()
    return true
  }

  /** 锁定、解锁选中的组件；返回改动的个数 */
  const setSelectionLocked = (locked: boolean) => {
    let count = 0
    getSelectedIndexes().forEach((index) => {
      const position = widgets.value[index].value.position
      if (!!position.disabled !== locked) {
        position.disabled = locked
        count++
      }
    })
    return count
  }

  /** 右键：记下右键的组件，按单选、多选显示对应的菜单项 */
  const rightClick = (event: MouseEvent, index: number) => {
    rightClickIndex = index
    rightClickWidget = widgets.value[index]
    const left = event.clientX
    const top = event.clientY
    if (left || top) {
      styleObj.value = {
        left: left + 'px',
        top: top + 'px',
        display: 'block'
      }
    }
    // 多选、单选时展示各自的菜单项
    document.getElementsByName('singleSelect').forEach((e) => {
      e.style.display = selectedWidgets.value.length >= 2 ? 'none' : 'block'
    })
    document.getElementsByName('mulSelect').forEach((e) => {
      e.style.display = selectedWidgets.value.length >= 2 ? 'block' : 'none'
    })
    // 解除编组：右键的组件或选中的组件里有编组时显示
    document.getElementsByName('grouped').forEach((e) => {
      e.style.display = getSelectedGroupIds().size > 0 ? 'block' : 'none'
    })
    visibleContentMenu.value = true
    return false
  }

  /** 图层栏拖动排序后，画布上的组件按同样的两个下标互换（不是插入到新位置，原有行为） */
  const handleLayerSort = (evt) => {
    evt.preventDefault()
    const arr = widgets.value
    arr[evt.oldIndex] = arr.splice(evt.newIndex, 1, arr[evt.oldIndex])[0]
  }

  /**
   * 删除：右键的组件，以及多选中的组件。
   * 删除后下标整体前移，右侧面板若还是被删组件的配置，再改值会按旧下标写到相邻组件上；
   * 所以同撤销重做一样清掉选中、右侧面板回到大屏配置（画布删空时同样回到大屏配置）
   */
  const deleteLayer = () => {
    widgets.value.splice(rightClickIndex, 1)
    selectedWidgets.value.forEach((sw) => {
      widgets.value = widgets.value.filter((w) => w.value.widgetId !== sw.value.widgetId)
    })
    pruneGroups()
    selection.resetSelectionAfterWidgetsReplaced()
  }

  /** 同组只剩一个组件（其余被删除）时，去掉它的 groupId */
  const pruneGroups = () => {
    const counts = new Map<string, number>()
    widgets.value.forEach((w) => {
      const groupId = w.value.groupId
      if (groupId) {
        counts.set(groupId, (counts.get(groupId) || 0) + 1)
      }
    })
    widgets.value.forEach((w) => {
      if (w.value.groupId && counts.get(w.value.groupId)! < 2) {
        delete w.value.groupId
      }
    })
  }

  /** 右键的组件和选中的组件所在的编组 */
  const getSelectedGroupIds = () => {
    const groupIds = new Set<string>()
    const rightClickGroupId = rightClickWidget && rightClickWidget.value.groupId
    if (rightClickGroupId) {
      groupIds.add(rightClickGroupId)
    }
    selectedWidgets.value.forEach((sw) => {
      if (sw.value.groupId) {
        groupIds.add(sw.value.groupId)
      }
    })
    return groupIds
  }

  /** 编组：选中的组件（至少两个）记同一个新的 groupId；原来分属其他编组的并入新组，不嵌套 */
  const groupLayer = () => {
    if (selectedWidgets.value.length <= 1) {
      message.error('请至少选择两个组件编组')
      return
    }
    const groupId = newWidgetId()
    selectedWidgets.value.forEach((sw) => {
      sw.value.groupId = groupId
    })
    pruneGroups() // 原编组里没被选中的组件只剩一个时，去掉它的 groupId
    message.success('已编组，点击组内任一组件可整组选中、拖动')
  }

  /** 解除编组：右键的组件和选中的组件所在编组全部解散，组件保持原位置、原层级 */
  const ungroupLayer = () => {
    const groupIds = getSelectedGroupIds()
    if (groupIds.size === 0) {
      message.warning('所选组件没有编组')
      return
    }
    widgets.value.forEach((w) => {
      if (groupIds.has(w.value.groupId)) {
        delete w.value.groupId
      }
    })
    message.success('已解除编组')
  }

  /** 锁定 */
  const lockLayer = () => {
    const obj = widgets.value[rightClickIndex]
    obj.value.position['disabled'] = true
  }

  /** 解除锁定 */
  const unlockLayer = () => {
    const obj = widgets.value[rightClickIndex]
    obj.value.position['disabled'] = false
  }

  /** 复制组件用的新 widgetId */
  const newWidgetId = () => Number(Math.random().toString().substr(2)).toString(36)

  /** 复制：单选时复制右键的组件，多选时复制全部选中的组件；复制出的组件不加入原编组 */
  const copyLayer = () => {
    if (selectedWidgets.value.length === 1) {
      // 单选复制
      const obj = cloneDeep(widgets.value[rightClickIndex])
      obj.value.position.top += 40 // 复制的元素向右下角偏移一点
      obj.value.position.left += 40
      obj.value.widgetId = newWidgetId()
      delete obj.value.groupId
      widgets.value.splice(widgets.value.length, 0, obj)
      nextTick(() => {
        const index = widgets.value.length - 1
        ctx.layerClick(null, index) // 复制后定位到最新的组件；event 传 null，按单选定位
        // 选中不经鼠标按下，新组件的隐藏输入框拿不到焦点，方向键不响应；这里补上（锁定的副本不处理）
        widgetRefs.value[index]?.focusKeyboard()
      })
      return
    }
    // 多选复制
    selection.handleMouseDown()
    const copied: any[] = []
    widgets.value.forEach((c) => {
      selectedWidgets.value.forEach((d) => {
        if (c.value.widgetId === d.value.widgetId) {
          copied.push(c)
        }
      })
    })
    selectedWidgets.value = []
    // 同一编组复制出两个及以上时，副本编成新组（新的 groupId）；只复制出一个的不编组
    const groupCounts = new Map<string, number>()
    copied.forEach((c) => {
      const groupId = c.value.groupId
      if (groupId) {
        groupCounts.set(groupId, (groupCounts.get(groupId) || 0) + 1)
      }
    })
    const newGroupIds = new Map<string, string>()
    copied.forEach((sw) => {
      const newSw = cloneDeep(sw)
      newSw.value.position.left += 100
      newSw.value.widgetId = newWidgetId()
      const groupId = sw.value.groupId
      if (groupId && groupCounts.get(groupId)! >= 2) {
        if (!newGroupIds.has(groupId)) {
          newGroupIds.set(groupId, newWidgetId())
        }
        newSw.value.groupId = newGroupIds.get(groupId)
      } else {
        delete newSw.value.groupId
      }
      widgets.value.push(newSw)
      nextTick(() => {
        widgetRefs.value.forEach((select) => {
          if (select.value.widgetId === newSw.value.widgetId) {
            nextTick(() => {
              select.setActive(true)
              selectedWidgets.value.push(select)
            })
          }
        })
      })
    })
  }

  /** 层级调整后，重新选中右键的组件 */
  const focusRightClickWidget = () => {
    widgetIndex.value = widgets.value.indexOf(rightClickWidget)
    selection.widgetsClickFocus(widgetIndex.value)
  }

  /** 置顶 */
  const moveLayerToTop = () => {
    if (rightClickIndex + 1 < widgets.value.length) {
      const temp = widgets.value.splice(rightClickIndex, 1)[0]
      widgets.value.push(temp)
    }
    focusRightClickWidget()
  }

  /** 置底 */
  const moveLayerToBottom = () => {
    if (rightClickIndex != 0) {
      widgets.value.unshift(widgets.value.splice(rightClickIndex, 1)[0])
    }
    focusRightClickWidget()
  }

  /** 上移一层 */
  const moveLayerUp = () => {
    if (rightClickIndex != 0) {
      widgets.value[rightClickIndex] = widgets.value.splice(
        rightClickIndex - 1,
        1,
        widgets.value[rightClickIndex]
      )[0]
    } else {
      widgets.value.push(widgets.value.shift())
    }
    focusRightClickWidget()
  }

  /** 下移一层 */
  const moveLayerDown = () => {
    if (rightClickIndex != widgets.value.length - 1) {
      widgets.value[rightClickIndex] = widgets.value.splice(
        rightClickIndex + 1,
        1,
        widgets.value[rightClickIndex]
      )[0]
    } else {
      widgets.value.unshift(widgets.value.splice(rightClickIndex, 1)[0])
    }
    focusRightClickWidget()
  }

  /** 对齐：框选时以最上、最左的组件为准，Ctrl 多选时以第一个选中的组件为准 */
  const alignment = (align: LayerAlign) => {
    if (selectedWidgets.value.length <= 1) {
      message.error('请至少选择两个组件对齐')
      return
    }
    let topWidget = selectedWidgets.value[0] // 最上组件（左右对齐使用）
    let leftWidget = selectedWidgets.value[0] // 最左组件（上下对齐使用）
    let minTop = selectedWidgets.value[0].value.position.top
    let minLeft = selectedWidgets.value[0].value.position.left
    // 框选时以最上、最左的组件为准；Ctrl 多选时以第一个选中的组件为准；组合多选按框选逻辑
    if (boxSelectFlag.value) {
      for (let i = 0; i < selectedWidgets.value.length; i++) {
        const widget = selectedWidgets.value[i]
        if (minTop > widget.value.position.top) {
          minTop = widget.value.position.top
          topWidget = widget
        }
        if (minLeft > widget.value.position.left) {
          minLeft = widget.value.position.left
          leftWidget = widget
        }
      }
    }
    const topPosition = topWidget.value.position
    const leftPosition = leftWidget.value.position
    for (let i = 0; i < selectedWidgets.value.length; i++) {
      const widget = selectedWidgets.value[i]
      widgetRefs.value.forEach((w) => {
        if (w.value.widgetId === widget.value.widgetId) {
          w.setActive(false)
        }
      })
      widgets.value.forEach((w) => {
        if (w.value.widgetId !== widget.value.widgetId) {
          return
        }
        const position = w.value.position
        switch (align) {
          case 'left': //左对齐
            position.left = topPosition.left
            break
          case 'right': //右对齐
            position.left = topPosition.left + topPosition.width - position.width
            break
          case 'horizontal_center': //左右居中对齐
            position.left = topPosition.left + topPosition.width / 2 - position.width / 2
            break
          case 'top': //上对齐
            position.top = leftPosition.top
            break
          case 'bottom': //下对齐
            position.top = leftPosition.top + leftPosition.height - position.height
            break
          case 'vertical_center': //上下居中对齐
            position.top = leftPosition.top + leftPosition.height / 2 - position.height / 2
            break
        }
      })
    }
    selectedWidgets.value = []
    if (selection.rect.value) {
      document.getElementById('workbench')!.removeChild(selection.rect.value)
    }
    boxSelectFlag.value = false
  }

  return {
    revoke,
    styleObj,
    visibleContentMenu,
    handleUndo,
    handleRedo,
    jumpHistory,
    hasSelection,
    copySelection,
    deleteSelection,
    setSelectionLocked,
    rightClick,
    handleLayerSort,
    deleteLayer,
    lockLayer,
    unlockLayer,
    copyLayer,
    moveLayerToTop,
    moveLayerToBottom,
    moveLayerUp,
    moveLayerDown,
    alignment,
    groupLayer,
    ungroupLayer
  }
}
