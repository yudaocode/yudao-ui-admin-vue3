<!-- 魔方编辑器 -->
<script lang="ts" setup>
import type { Point, Rect } from './util'
import { isContains, isOverlap, createRect } from './util'

// 魔方编辑器
// 有两部分组成：
// 1. 魔方矩阵：位于底层，由方块组件的二维表格，用于创建热区
//    操作方法：
//    1.1 点击其中一个方块就会进入热区选择模式
//    1.2 再次点击另外一个方块时，结束热区选择模式
//    1.3 在两个方块中间的区域创建热区
//    如果两次点击的都是同一方块，就只创建一个格子的热区
// 2. 热区：位于顶层，采用绝对定位，覆盖在魔方矩阵上面。
defineOptions({ name: 'MagicCubeEditor' })

/**
 * 方块
 * @property active 是否激活
 */
type Cube = Point & { active: boolean }

// 定义属性
const props = withDefaults(
  defineProps<{
    modelValue?: Rect[] // 热区列表：魔方项、导航栏单元格等 Rect 的扩展类型
    rows?: number // 行数，默认 4 行
    cols?: number // 列数，默认 4 列
    cubeSize?: number // 方块大小，单位px，默认75px
  }>(),
  {
    modelValue: () => [],
    rows: 4,
    cols: 4,
    cubeSize: 75
  }
)

// 发送模型更新：载荷是调用方传入的扩展元素加上新建的 Rect，不能标成调用方的元素类型
const emit = defineEmits<{
  'update:modelValue': [value: any[]]
  hotAreaSelected: [hotArea: any, index: number] // 回传 modelValue 里的原元素（魔方项、导航栏单元格等）
}>()

const cubes = ref<Cube[][]>([]) // 魔方矩阵：所有的方块
watch(
  () => [props.rows, props.cols],
  () => {
    // 清空魔方
    cubes.value = []
    if (!props.rows || !props.cols) {
      return
    }

    // 初始化魔方
    for (let row = 0; row < props.rows; row++) {
      cubes.value[row] = []
      for (let col = 0; col < props.cols; col++) {
        cubes.value[row].push({ x: col, y: row, active: false })
      }
    }
  },
  { immediate: true }
)

// 热区列表
const hotAreas = ref<Rect[]>([])
watch(
  () => props.modelValue,
  () => (hotAreas.value = props.modelValue || []),
  { immediate: true }
)

// 热区起始方块
const hotAreaBeginCube = ref<Cube>()
/** 是否开启了热区选择模式 */
function isHotAreaSelectMode() {
  return !!hotAreaBeginCube.value
}

/**
 * 处理鼠标点击方块
 *
 * @param currentRow 当前行号
 * @param currentCol 当前列号
 */
function handleCubeClick(currentRow: number, currentCol: number) {
  const currentCube = cubes.value[currentRow]?.[currentCol]
  if (!currentCube) {
    return
  }
  // 情况1：进入热区选择模式
  if (!isHotAreaSelectMode()) {
    hotAreaBeginCube.value = currentCube
    hotAreaBeginCube.value.active = true
    return
  }

  // 情况2：结束热区选择模式
  hotAreas.value.push(createRect(hotAreaBeginCube.value!, currentCube))
  // 结束热区选择模式
  exitHotAreaSelectMode()
  // 创建后就选中热区
  let hotAreaIndex = hotAreas.value.length - 1
  handleHotAreaSelected(hotAreas.value[hotAreaIndex], hotAreaIndex)
  // 发送热区变动通知
  emitUpdateModelValue()
}

/**
 * 处理鼠标经过方块
 *
 * @param currentRow 当前行号
 * @param currentCol 当前列号
 */
function handleCellHover(currentRow: number, currentCol: number) {
  // 当前没有进入热区选择模式
  if (!isHotAreaSelectMode()) {
    return
  }

  // 当前已选的区域
  const currentCube = cubes.value[currentRow]?.[currentCol]
  if (!currentCube) {
    return
  }
  const currentSelectedArea = createRect(hotAreaBeginCube.value!, currentCube)
  // 热区不允许重叠
  for (const hotArea of hotAreas.value) {
    // 检查是否重叠
    if (isOverlap(hotArea, currentSelectedArea)) {
      // 结束热区选择模式
      exitHotAreaSelectMode()

      return
    }
  }

  // 激活选中区域内部的方块
  eachCube((_, __, cube) => {
    cube.active = isContains(currentSelectedArea, cube)
  })
}

/**
 * 处理热区删除
 *
 * @param index 热区索引
 */
function handleDeleteHotArea(index: number) {
  hotAreas.value.splice(index, 1)
  // 结束热区选择模式
  exitHotAreaSelectMode()
  // 发送热区变动通知
  emitUpdateModelValue()
}

/** 发送热区变动通知：回传数组本身，不回传 ref */
function emitUpdateModelValue() {
  return emit('update:modelValue', hotAreas.value)
}

// 热区选中
const selectedHotAreaIndex = ref(0)

/** 选中热区并通知父组件 */
function handleHotAreaSelected(hotArea: Rect, index: number) {
  selectedHotAreaIndex.value = index
  emit('hotAreaSelected', hotArea, index)
}

/**
 * 结束热区选择模式
 */
function exitHotAreaSelectMode() {
  // 移除方块激活标记
  eachCube((_, __, cube) => {
    if (cube.active) {
      cube.active = false
    }
  })

  // 清除起点
  hotAreaBeginCube.value = undefined
}

/**
 * 迭代魔方矩阵
 * @param callback 回调
 */
function eachCube(callback: (x: number, y: number, cube: Cube) => void) {
  for (let x = 0; x < cubes.value.length; x++) {
    for (let y = 0; y < cubes.value[x].length; y++) {
      callback(x, y, cubes.value[x][y])
    }
  }
}
</script>

<template>
  <div class="relative">
    <table class="cube-table">
      <!-- 底层：魔方矩阵 -->
      <tbody>
        <tr v-for="(rowCubes, row) in cubes" :key="row">
          <td
            v-for="(cube, col) in rowCubes"
            :key="col"
            :class="['cube', { active: cube.active }]"
            :style="{
              width: `${cubeSize}px`,
              height: `${cubeSize}px`
            }"
            @click="handleCubeClick(row, col)"
            @mouseenter="handleCellHover(row, col)"
          >
            <Icon icon="ep-plus" />
          </td>
        </tr>
      </tbody>
      <!-- 顶层：热区 -->
      <div
        v-for="(hotArea, index) in hotAreas"
        :key="index"
        class="hot-area"
        :style="{
          top: `${cubeSize * hotArea.top}px`,
          left: `${cubeSize * hotArea.left}px`,
          height: `${cubeSize * hotArea.height}px`,
          width: `${cubeSize * hotArea.width}px`
        }"
        @click="handleHotAreaSelected(hotArea, index)"
        @mouseover="exitHotAreaSelectMode"
      >
        <!-- 右上角热区删除按钮 -->
        <div
          v-if="selectedHotAreaIndex === index && hotArea.width && hotArea.height"
          class="btn-delete"
          @click="handleDeleteHotArea(index)"
        >
          <Icon icon="ep:circle-close-filled" />
        </div>
        <span v-if="hotArea.width">{{ `${hotArea.width}×${hotArea.height}` }}</span>
      </div>
    </table>
  </div>
</template>

<style lang="scss" scoped>
.cube-table {
  position: relative;
  border-collapse: collapse;
  border-spacing: 0;

  .cube {
    color: var(--el-text-color-secondary);
    text-align: center;
    cursor: pointer;
    border: 1px solid var(--el-border-color);
    box-sizing: border-box;

    &.active {
      background: var(--el-color-primary-light-9);
    }
  }

  .hot-area {
    position: absolute;
    display: flex;
    color: var(--el-color-primary);
    cursor: pointer;
    background: var(--el-color-primary-light-8);
    border: 1px solid var(--el-color-primary);
    border-collapse: collapse;
    border-spacing: 0;
    box-sizing: border-box;
    align-items: center;
    justify-content: center;

    .btn-delete {
      position: absolute;
      top: -8px;
      right: -8px;
      z-index: 1;
      display: flex;
      width: 16px;
      height: 16px;
      background-color: #fff;
      border-radius: 50%;
      align-items: center;
      justify-content: center;
    }
  }
}
</style>
