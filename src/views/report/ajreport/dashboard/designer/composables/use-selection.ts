import type { Ref } from 'vue'

import { computed, nextTick, onBeforeUnmount, ref, shallowRef } from 'vue'

/**
 * 设计器画布上的选中：点选、Ctrl 多选、框选多选、多选后整体拖动，以及 widgets 整体替换后清掉选中。
 * 编组（组件 value.groupId 相同、且同组至少两个）：点选、图层点选、Ctrl 多选、框选都按整组选中。
 *
 * 整组拖动（选中里含编组时）集中在这里的 startGroupDrag：按下的组件自己不移动（WidgetShell 的 externalMove），
 * 鼠标移动、松开都在 document 上处理，拖出工作区也照常跟随、结束，成员不会错开；组里有位置锁定的成员时不拖动，只选中。
 * 拖动期间（含松手时同步坐标配置的那次刷新）groupDragging 为 true，index.vue 暂停撤销记录；松手后由 onGroupDragEnd 同步坐标配置，
 * 并单独记一次撤销（不与前后的修改合并）。
 * 未编组的多选仍按原来的方式整体拖动（startMulDrag、mulWidgetMove）
 *
 * 画布上的组件实例来自 index.vue 的 v-for 模板引用（widget-shell.vue），读它暴露的 value（位置、groupId）、setActive，以及 $el（根节点）。
 */
export const useSelection = (ctx: {
  widgets: Ref<any[]> // 画布上的组件
  widgetRefs: Ref<any[]> // 画布上的组件实例（widget-shell.vue）
  grade: Ref<boolean> // 是否显示网格
  delayRun: (fn: () => void, ms: number) => void // 卸载时会清理的延时执行
  getWorkbenchPoint: (clientX: number, clientY: number) => { x: number; y: number }
  selectWidget: (index: number) => void // 右侧面板切到该组件
  selectScreen: () => void // 右侧面板切到大屏
  onGroupDragEnd: (values: Record<string, any>[]) => void // 整组拖动结束，参数为移动过的组件 value
}) => {
  const { widgets, widgetRefs, grade, delayRun, getWorkbenchPoint } = ctx

  const selectedWidgets = ref<any[]>([]) // 多选组件集合
  const selectFlag = ref(false) // 选择标识
  const boxSelectFlag = ref(false) // 框选标识
  const rect = shallowRef<HTMLElement | null>(null) // 框选矩形对象

  let moveTimes = 0 // 鼠标移动次数
  let downX = 0 // 移动开始X坐标
  let downY = 0 // 移动开始Y坐标
  let downX2 = 0 // 移动结束X坐标
  let downY2 = 0 // 移动结束Y坐标
  let openMulDrag = false // 批量拖拽开关
  let moveWidgets: Record<string, { left: number; top: number }> = {} // 记录移动的组件的起始left和top属性

  const getWorkbench = () => document.getElementById('workbench')!

  /** 同组的组件实例（含自己）；没有编组、或同组只剩自己时为空数组，按单个组件处理 */
  const getGroupMembers = (widget): any[] => {
    const groupId = widget && widget.value && widget.value.groupId
    if (!groupId) {
      return []
    }
    const members = widgetRefs.value.filter((w) => w.value.groupId === groupId)
    return members.length >= 2 ? members : []
  }

  /** 选中整组：激活组内全部组件，右侧面板切到点击的组件 */
  const selectGroup = (members: any[], index: number) => {
    selectedWidgets.value = [...members]
    boxSelectFlag.value = false
    for (let i = 0; i < widgetRefs.value.length; i++) {
      widgetRefs.value[i].setActive(members.includes(widgetRefs.value[i]))
    }
    ctx.selectWidget(index)
    grade.value = true
  }

  /** 每个编组的成员数（按组件数据），渲染时判断是否编组成员用 */
  const groupSizes = computed(() => {
    const sizes = new Map<string, number>()
    widgets.value.forEach((w) => {
      const groupId = w.value.groupId
      if (groupId) {
        sizes.set(groupId, (sizes.get(groupId) || 0) + 1)
      }
    })
    return sizes
  })

  /** 是否编组成员（同组至少两个） */
  const isGroupedValue = (value): boolean =>
    !!value && !!value.groupId && (groupSizes.value.get(value.groupId) || 0) >= 2

  /** 当前选中里是否有编组成员：有时选中的组件都由整组拖动移动 */
  const selectionHasGroup = computed(() =>
    selectedWidgets.value.some((sw) => isGroupedValue(sw.value))
  )

  /**
   * 该组件的拖动是否由整组拖动接管（index.vue 传给 WidgetShell 的 externalMove）：编组成员，以及选中里有编组时的全部选中组件。
   * 按下鼠标时组件自己不移动、不单独写回位置，避免和其他成员错开
   */
  const isGroupDragTarget = (value): boolean =>
    isGroupedValue(value) ||
    (selectionHasGroup.value && selectedWidgets.value.some((sw) => sw.value === value))

  const groupDragging = ref(false) // 整组拖动中（已经移动过）：index.vue 据此暂停撤销记录
  let finishGroupDrag: (() => void) | null = null // 进行中的整组拖动的结束处理

  /**
   * 开始整体拖动选中的组件（选中里含编组时）。只响应左键；选中的组件（编组成员或组外的）有任一位置锁定时整次不拖动，保留选中。
   * 移动按画布坐标的位移整体平移，松手（含在窗口外松开后再移动鼠标）结束
   */
  const startGroupDrag = (event: MouseEvent) => {
    finishGroupDrag?.()
    openMulDrag = false
    if (event.button !== 0) {
      return
    }
    const members = [...selectedWidgets.value] // 按下的组件也在其中
    if (members.some((w) => !!w.value.position.disabled)) {
      return
    }
    const origin = getWorkbenchPoint(event.clientX, event.clientY)
    const starts = members.map((w) => ({
      value: w.value,
      left: Number(w.value.position.left) || 0,
      top: Number(w.value.position.top) || 0
    }))
    let moved = false
    const onMove = (ev: MouseEvent) => {
      if ((ev.buttons & 1) === 0) {
        finish() // 在窗口外松开、没收到 mouseup：按已松手结束，不再跟随鼠标
        return
      }
      const point = getWorkbenchPoint(ev.clientX, ev.clientY)
      const dx = point.x - origin.x
      const dy = point.y - origin.y
      if (!moved) {
        if (dx === 0 && dy === 0) {
          return
        }
        moved = true
        groupDragging.value = true
      }
      starts.forEach((item) => {
        item.value.position.left = Number((item.left + dx).toFixed(2))
        item.value.position.top = Number((item.top + dy).toFixed(2))
      })
    }
    const finish = () => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', finish)
      finishGroupDrag = null
      if (!moved) {
        return
      }
      ctx.onGroupDragEnd(starts.map((item) => item.value))
      // 松手时同步坐标配置引起的 widgets 监听在这次刷新里执行，仍按拖动中跳过记录（快照由 onGroupDragEnd 单独记）；刷新后再结束拖动状态
      nextTick(() => {
        groupDragging.value = false
      })
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', finish)
    finishGroupDrag = finish
  }
  onBeforeUnmount(() => finishGroupDrag?.())

  /** 开始整体拖动：记下全部组件的起始位置和鼠标位置，之后按鼠标位移移动选中的组件 */
  const startMulDrag = (event) => {
    openMulDrag = true
    moveWidgets = {}
    for (let i = 0; i < widgetRefs.value.length; i++) {
      const widget = {
        left: widgetRefs.value[i].value.position.left,
        top: widgetRefs.value[i].value.position.top
      }
      moveWidgets[widgetRefs.value[i].value.widgetId] = widget
    }
    calculateMousePosition(event, true)
  }

  /** 点击画布上的组件（也用于图层栏点击，此时 event 不是组件根元素上的事件） */
  const widgetsClick = (event, index: number) => {
    //判断是否按住了Ctrl按钮，表示Ctrl多选
    let eventWidget: any = null
    // 按根元素在组件实例里找到被点击的组件；从图层栏点击（currentTarget 不是组件根元素）或查不到时为 null，走单选定位
    if (event && event.currentTarget) {
      eventWidget = widgetRefs.value.find((w) => w.$el === event.currentTarget) || null
    }
    if (eventWidget != null) {
      const group = getGroupMembers(eventWidget)
      if (event.ctrlKey) {
        // Ctrl 左键选中或取消选中；编组的整组选中或取消
        if (selectedWidgets.value.includes(eventWidget)) {
          if (group.length > 0) {
            selectedWidgets.value = selectedWidgets.value.filter((w) => !group.includes(w))
            delayRun(() => {
              group.forEach((w) => w.setActive(false))
            }, 200) // 延时设置，防止效果被覆盖
            return
          }
          selectedWidgets.value = selectedWidgets.value.filter((w) => w !== eventWidget)
          widgetRefs.value.forEach((w) => {
            if (eventWidget.value.widgetId === w.value.widgetId) {
              delayRun(() => {
                widgetRefs.value[index].setActive(false)
              }, 200) // 延时设置，防止效果被覆盖
            }
          })
          return
        }
        if (group.length > 0) {
          group.forEach((w) => {
            if (!selectedWidgets.value.includes(w)) {
              selectedWidgets.value.push(w)
            }
            w.setActive(true)
          })
          return
        }
        widgetsClickAndCtrl(event, index)
        return
      }
      if (!selectedWidgets.value.includes(eventWidget) && group.length > 0) {
        // 点到未选中的编组：选中整组，下面直接整体拖动
        selectGroup(group, index)
      }
      if (selectedWidgets.value.includes(eventWidget)) {
        // 右键菜单、批量拖拽时；选中里有编组时整组拖动（按下的组件自己不移动，见 isGroupDragTarget）
        if (isGroupDragTarget(eventWidget.value)) {
          startGroupDrag(event)
        } else {
          startMulDrag(event)
        }
        return
      }
    }
    // 图层栏点击、复制后定位：编组的同样选中整组
    const group = getGroupMembers(widgetRefs.value[index])
    if (group.length > 0) {
      selectGroup(group, index)
      return
    }
    widgetsClickFocus(index)
  }

  /** 单选：只激活这一个组件，右侧面板切到它 */
  const widgetsClickFocus = (index: number) => {
    selectedWidgets.value = [] //单选的时候需要清空
    selectedWidgets.value.push(widgetRefs.value[index]) // 保证单选的组件也在集合里，不需要按 Ctrl
    for (let i = 0; i < widgetRefs.value.length; i++) {
      widgetRefs.value[i].setActive(i == index)
    }
    ctx.selectWidget(index)
    grade.value = true
  }

  /**
   * Ctrl 鼠标点击：把该组件加入多选集合
   *
   * 第一个参数没有用到；拖入组件后的调用（index.vue 的 dragEnd）只传了一个参数，index 为空，不会选中，这是原有行为
   */
  const widgetsClickAndCtrl = (_event, index?: number) => {
    for (let i = 0; i < widgetRefs.value.length; i++) {
      if (i === index && !selectedWidgets.value.includes(widgetRefs.value[i])) {
        selectedWidgets.value.push(widgetRefs.value[i]) //选中的添加到集合
      }
    }
  }

  /** 取消画布上所有组件的激活框 */
  const handleMouseDown = () => {
    for (let i = 0; i < widgetRefs.value.length; i++) {
      widgetRefs.value[i].setActive(false)
    }
  }

  /** 计算鼠标坐标 */
  const calculateMousePosition = (event, isStart: boolean) => {
    const { x, y } = getWorkbenchPoint(event.clientX, event.clientY)
    if (isStart) {
      downX = x
      downY = y
    } else {
      downX2 = x
      downY2 = y
    }
  }

  /** 画布空白处按下鼠标：开始框选 */
  const handleCanvasMouseDown = (event) => {
    moveTimes = 0
    selectedWidgets.value = []
    openMulDrag = false
    selectFlag.value = true
    boxSelectFlag.value = false //框选标志
    // 鼠标位置
    calculateMousePosition(event, true)

    if (rect.value != null) {
      getWorkbench().removeChild(rect.value)
      rect.value = null
    }
  }

  /** 鼠标移动：画框选矩形，或多选后整体拖动 */
  const handleCanvasMouseMove = (event) => {
    // 点击组件后再点击大屏时，偶尔会触发一次 mousemove 而误生成 rect，所以用 moveTimes 计数，移动多次才算框选
    if (selectFlag.value && selectedWidgets.value.length <= 1 && moveTimes >= 1) {
      if (rect.value === null) {
        // 框选矩形在移动时才创建，不在 handleCanvasMouseDown 里创建：单纯点击也会触发 mousedown，提前创建会留下多余的 rect
        const div = document.createElement('div')
        div.style.cssText =
          'position:absolute; width:0px; height:0px; font-size:0px; margin:0px; border: 1px dashed #0099FF; background-color: #C3D5ED'
        div.id = 'selectedDiv'
        div.style.left = downX + 'px'
        div.style.top = downY + 'px'
        // 下面不带 px 的赋值浏览器会忽略（值为 0 时除外），不影响位置
        div.style.left = String(downX)
        div.style.top = String(downY)
        rect.value = div
      }
      const div = rect.value
      getWorkbench().appendChild(div)
      calculateMousePosition(event, false)

      if (div.style.display === 'none') {
        div.style.display = ''
      }
      div.style.left = Math.min(downX, downX2) + 'px'
      div.style.top = Math.min(downY, downY2) + 'px'
      div.style.width = Math.abs(downX - downX2) + 'px'
      div.style.height = Math.abs(downY - downY2) + 'px'
      if (downX2 < downX && downY2 < downY) {
        div.style.left = String(downX2)
        div.style.top = String(downY2)
      }
      if (downX2 > downX2 && downY2 < downY) {
        div.style.left = String(downX)
        div.style.top = String(downY2)
      }
      if (downX2 < downX && downY2 > downY) {
        div.style.left = String(downX2)
        div.style.top = String(downY)
      }
      if (downX2 > downX2 && downY2 > downY) {
        div.style.left = String(downX)
        div.style.top = String(downY)
      }
    }
    if (openMulDrag) {
      mulWidgetMove(event)
    }
    moveTimes++
  }

  /** 批量拖拽移动 */
  const mulWidgetMove = (event) => {
    if (openMulDrag && selectedWidgets.value.length >= 2) {
      calculateMousePosition(event, false)
      delayRun(() => {
        selectedWidgets.value.forEach((sw) => {
          for (let i = 0; i < widgetRefs.value.length; i++) {
            const widget = widgetRefs.value[i]
            if (sw.value.widgetId === widget.value.widgetId) {
              widget.value.position.left =
                moveWidgets[widget.value.widgetId].left + (downX2 - downX)
              widget.value.position.top = moveWidgets[widget.value.widgetId].top + (downY2 - downY)
            }
          }
        })
      }, 50)
    }
  }

  /** 鼠标松开：结束框选或整体拖动 */
  const handleCanvasMouseUp = (event) => {
    if (selectFlag.value && selectedWidgets.value.length === 0 && rect.value !== null) {
      calculateMousePosition(event, false)

      //计算选择框内的组件
      for (let i = 0; i < widgetRefs.value.length; i++) {
        //判断组件是否在选择框内
        const widget = widgetRefs.value[i]
        if (intersection(widget)) {
          selectedWidgets.value.push(widget)
          widget.setActive(true)
        }
      }
      // 框到编组里的组件时，补上同组的其他组件
      selectedWidgets.value.slice().forEach((widget) => {
        getGroupMembers(widget).forEach((member) => {
          if (!selectedWidgets.value.includes(member)) {
            selectedWidgets.value.push(member)
            member.setActive(true)
          }
        })
      })
      selectFlag.value = false
      boxSelectFlag.value = true //框选结束的时候
    }
    if (rect.value) {
      getWorkbench().removeChild(rect.value)
      rect.value = null
    }
    if (openMulDrag) {
      mulWidgetMove(event)
      openMulDrag = false
    }
  }

  /** 判断矩形框与组件是否相交 */
  const intersection = (widget) => {
    const { left, top, width, height } = widget.value.position
    return (
      ((left - downX) * (left - downX2) < 0 ||
        (left + width - downX) * (left + width - downX2) < 0) &&
      ((top - downY) * (top - downY2) < 0 || (top + height - downY) * (top + height - downY2) < 0)
    )
  }

  /**
   * widgets 整体被换掉（导入、撤销、重做）或删除组件后，原来的选中状态和右侧配置面板还指向旧对象：
   * 面板仍显示旧组件的配置，改值会按旧下标写到换进来的新组件上。统一回到大屏配置、清掉选中框
   */
  const resetSelectionAfterWidgetsReplaced = () => {
    selectedWidgets.value = []
    boxSelectFlag.value = false
    nextTick(() => {
      handleMouseDown() // 取消画布上所有组件的选中框
      ctx.selectScreen() // 右侧面板切到大屏配置
    })
  }

  return {
    selectedWidgets,
    selectFlag,
    boxSelectFlag,
    rect,
    groupDragging,
    getGroupMembers,
    isGroupDragTarget,
    widgetsClick,
    widgetsClickFocus,
    widgetsClickAndCtrl,
    handleMouseDown,
    handleCanvasMouseDown,
    handleCanvasMouseMove,
    handleCanvasMouseUp,
    resetSelectionAfterWidgetsReplaced
  }
}
