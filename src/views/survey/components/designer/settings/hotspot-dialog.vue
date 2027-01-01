<!-- 图片热点编辑：在底图上框选、移动和缩放热区，确定后一次写入题目 -->
<script lang="ts" setup>
import type { SurveyOption, SurveyQuestion } from '@/api/survey/types'

import { isEqual, isNumber, roundNumber, toPlainText } from '@/utils'
import { createSurveyOption, getProp, toText } from '@/views/survey/components/schema'
import { getHotspotStyle } from '@/views/survey/components/widgets'

import PlainInput from '../common/plain-input.vue'
import { mapList, patchObject } from '../utils'

defineOptions({ name: 'SurveyDesignerHotspotDialog' })

const props = defineProps<{
  question: SurveyQuestion // 图片热点
  apply: (question: SurveyQuestion) => Promise<boolean> // 提交修改，返回是否已应用；删除的热区被引用时需要用户确认
}>()

/** 热区的位置与大小，单位为底图宽高的百分比 */
type HotspotRect = Required<Pick<SurveyOption, 'h' | 'w' | 'x' | 'y'>>

/** 拖拽方式：新建、移动、缩放 */
type DragMode = 'create' | 'move' | 'resize'

const MAX_AREAS = 50 // 热区上限，超出后填写页难以点选
const MIN_SIZE = 1 // 热区的最小边长
const COORDINATE_SCALE = 2 // 坐标的小数位数
const DEFAULT_RECT: HotspotRect = { x: 35, y: 35, w: 30, h: 30 } // 点击添加时的位置与大小
const COORDINATE_FIELDS: { label: string; name: keyof HotspotRect }[] = [
  { name: 'x', label: '左' },
  { name: 'y', label: '上' },
  { name: 'w', label: '宽' },
  { name: 'h', label: '高' }
]

const message = useMessage()

const dialogVisible = ref(false)
const submitting = ref(false)
const areas = shallowRef<SurveyOption[]>([]) // 编辑中的热区
const selectedKey = ref<string>()
const stageRef = ref<HTMLElement>()
const drawingRect = shallowRef<HotspotRect>() // 正在框选的范围
const imageFailed = ref(false)

let drag:
  { key?: string; mode: DragMode; origin: HotspotRect; startX: number; startY: number } | undefined // 进行中的拖拽，key 为移动或缩放的热区

const image = computed(() => toText(getProp(props.question, 'image')))

/** 打开弹窗 */
function open() {
  areas.value = (props.question.options ?? []).map((option) => patchObject(option, getRect(option)))
  selectedKey.value = areas.value[0]?.key
  drag = undefined
  drawingRect.value = undefined
  imageFailed.value = false
  dialogVisible.value = true
}

/** 限制在指定范围内，并保留两位小数 */
function clamp(value: number, min: number, max: number): number {
  return roundNumber(Math.max(min, Math.min(max, value)), COORDINATE_SCALE)
}

/** 修正位置与大小，不超出底图 */
function normalizeRect(rect: HotspotRect): HotspotRect {
  const w = clamp(rect.w, MIN_SIZE, 100)
  const h = clamp(rect.h, MIN_SIZE, 100)
  return {
    x: clamp(rect.x, 0, 100 - w),
    y: clamp(rect.y, 0, 100 - h),
    w,
    h
  }
}

/** 读取热区的位置与大小，缺少时使用默认值 */
function getRect({ h, w, x, y }: SurveyOption): HotspotRect {
  return normalizeRect({
    x: x ?? DEFAULT_RECT.x,
    y: y ?? DEFAULT_RECT.y,
    w: w ?? DEFAULT_RECT.w,
    h: h ?? DEFAULT_RECT.h
  })
}

/** 修改热区 */
function handleUpdate(key: string, patch: Partial<SurveyOption>) {
  areas.value = mapList(areas.value, (area) => (area.key === key ? patchObject(area, patch) : area))
}

/** 修改单个坐标；宽高不超出底图的右侧与底部 */
function handleCoordinate(area: SurveyOption, name: keyof HotspotRect, value?: null | number) {
  if (isNumber(value)) {
    handleUpdate(area.key, normalizeRect({ ...getRect(area), [name]: value }))
  }
}

/** 获取坐标的取值范围 */
function getCoordinateRange(area: SurveyOption, name: keyof HotspotRect): [number, number] {
  const { h, w, x, y } = getRect(area)
  const max = { x: 100 - w, y: 100 - h, w: 100 - x, h: 100 - y }[name]
  return [name === 'w' || name === 'h' ? MIN_SIZE : 0, roundNumber(max, COORDINATE_SCALE)]
}

/** 新增热区并选中 */
function addArea(rect: HotspotRect) {
  if (areas.value.length >= MAX_AREAS) {
    message.warning(`最多 ${MAX_AREAS} 个热区`)
    return
  }
  const area: SurveyOption = {
    ...createSurveyOption(`区域 ${areas.value.length + 1}`),
    ...normalizeRect(rect)
  }
  areas.value = [...areas.value, area]
  selectedKey.value = area.key
}

/** 删除热区 */
function handleRemove(key: string) {
  areas.value = areas.value.filter((area) => area.key !== key)
  if (selectedKey.value === key) {
    selectedKey.value = undefined
  }
}

/** 获取指针在底图上的位置，单位为百分比 */
function getPoint(event: PointerEvent): { x: number; y: number } {
  const rect = stageRef.value?.getBoundingClientRect()
  if (!rect?.width || !rect.height) {
    return {
      x: 0,
      y: 0
    }
  }
  return {
    x: clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100),
    y: clamp(((event.clientY - rect.top) / rect.height) * 100, 0, 100)
  }
}

/** 开始拖拽：空白处为新建，热区上为移动，右下角为缩放 */
function handlePointerDown(event: PointerEvent, mode: DragMode, area?: SurveyOption) {
  if (drag || event.button !== 0) {
    return
  }
  const { x, y } = getPoint(event)
  drag = {
    mode,
    key: area?.key,
    origin: area ? getRect(area) : { x, y, w: 0, h: 0 },
    startX: x,
    startY: y
  }
  selectedKey.value = area?.key
  // 指针移出底图后仍能继续拖拽
  stageRef.value?.setPointerCapture(event.pointerId)
}

/** 拖拽中：更新框选范围或热区 */
function handlePointerMove(event: PointerEvent) {
  if (!drag) {
    return
  }
  const { key, mode, origin, startX, startY } = drag
  const { x, y } = getPoint(event)
  if (mode === 'create') {
    drawingRect.value = {
      x: Math.min(startX, x),
      y: Math.min(startY, y),
      w: Math.abs(x - startX),
      h: Math.abs(y - startY)
    }
  } else if (key) {
    const offsetX = x - startX
    const offsetY = y - startY
    const rect =
      mode === 'move'
        ? { ...origin, x: origin.x + offsetX, y: origin.y + offsetY }
        : {
            ...origin,
            w: Math.min(origin.w + offsetX, 100 - origin.x),
            h: Math.min(origin.h + offsetY, 100 - origin.y)
          }
    handleUpdate(key, normalizeRect(rect))
  }
}

/** 结束拖拽；框选范围过小时视为点击空白处，不新建 */
function handlePointerUp() {
  const rect = drawingRect.value
  drag = undefined
  drawingRect.value = undefined
  if (rect && rect.w >= MIN_SIZE && rect.h >= MIN_SIZE) {
    addArea(rect)
  }
}

/** 拖拽被系统中断：放弃框选，移动与缩放保留当前结果 */
function handlePointerCancel() {
  drag = undefined
  drawingRect.value = undefined
}

/** 提交热区；用户取消确认时保留弹窗，便于继续修改 */
async function handleSubmit() {
  if (areas.value.some((area) => !toPlainText(area.label))) {
    message.warning('请填写全部热区的名称')
    return
  }
  if (!isEqual(areas.value, props.question.options ?? [])) {
    submitting.value = true
    try {
      if (!(await props.apply(patchObject(props.question, { options: areas.value })))) {
        return
      }
    } finally {
      submitting.value = false
    }
  }
  dialogVisible.value = false
}

/** 供父组件打开热区编辑弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="编辑热区" width="min(1080px, calc(100vw - 32px))">
    <div class="flex flex-wrap items-start gap-16px">
      <!-- 底图 -->
      <div class="min-w-300px flex-1">
        <div class="mb-8px text-13px text-[var(--el-text-color-secondary)]">
          在图片空白处拖拽框选新热区；拖动热区可移动，拖动右下角可调整大小
        </div>
        <ElAlert
          v-if="imageFailed"
          title="底图加载失败，请检查图片地址后重新打开"
          type="error"
          :closable="false"
        />
        <div v-else class="max-h-60vh overflow-auto bg-[var(--el-fill-color-light)]">
          <div
            ref="stageRef"
            class="hotspot-dialog__stage"
            @pointerdown="handlePointerDown($event, 'create')"
            @pointermove="handlePointerMove"
            @pointerup="handlePointerUp"
            @pointercancel="handlePointerCancel"
          >
            <img
              class="block h-auto max-w-full"
              :src="image"
              alt="底图"
              draggable="false"
              @error="imageFailed = true"
            />
            <div
              v-for="(area, index) in areas"
              :key="area.key"
              class="hotspot-dialog__area"
              :class="{ 'is-active': area.key === selectedKey }"
              :style="getHotspotStyle(area)"
              @pointerdown.stop="handlePointerDown($event, 'move', area)"
            >
              <span class="hotspot-dialog__label">
                {{ index + 1 }}. {{ toPlainText(area.label) }}
              </span>
              <span
                class="hotspot-dialog__handle"
                @pointerdown.stop="handlePointerDown($event, 'resize', area)"
              ></span>
            </div>
            <div
              v-if="drawingRect"
              class="hotspot-dialog__area is-drawing"
              :style="getHotspotStyle({ key: '', label: '', ...drawingRect })"
            ></div>
          </div>
        </div>
      </div>

      <!-- 热区列表 -->
      <div class="w-320px max-w-full flex-none">
        <div class="mb-8px flex items-center justify-between">
          <span class="text-13px">共 {{ areas.length }} 个热区</span>
          <ElButton link type="primary" @click="addArea(DEFAULT_RECT)">
            <Icon icon="ep:plus" class="mr-2px" />添加热区
          </ElButton>
        </div>
        <ElScrollbar max-height="60vh">
          <div
            v-for="(area, index) in areas"
            :key="area.key"
            class="mb-8px border border-[var(--el-border-color-lighter)] rounded-4px border-solid p-8px"
            :class="{ '!border-[var(--el-color-primary)]': area.key === selectedKey }"
            @click="selectedKey = area.key"
            @focusin="selectedKey = area.key"
          >
            <div class="flex items-center gap-6px">
              <span class="w-20px flex-none text-right text-13px tabular-nums">{{
                index + 1
              }}</span>
              <PlainInput
                :model-value="area.label"
                placeholder="热区名称"
                class="min-w-0 flex-1"
                @update:model-value="(label) => handleUpdate(area.key, { label })"
              />
              <ElButton
                link
                title="删除热区"
                aria-label="删除热区"
                @click.stop="handleRemove(area.key)"
              >
                <Icon icon="ep:delete" />
              </ElButton>
            </div>
            <div v-if="area.key === selectedKey" class="mt-8px grid grid-cols-4 gap-6px">
              <div v-for="field in COORDINATE_FIELDS" :key="field.name">
                <div class="text-12px leading-20px text-[var(--el-text-color-secondary)]">
                  {{ field.label }}（%）
                </div>
                <ElInputNumber
                  :model-value="area[field.name]"
                  :min="getCoordinateRange(area, field.name)[0]"
                  :max="getCoordinateRange(area, field.name)[1]"
                  :precision="COORDINATE_SCALE"
                  :controls="false"
                  size="small"
                  :aria-label="`${field.label}，百分比`"
                  class="!w-full"
                  @change="(value) => handleCoordinate(area, field.name, value)"
                />
              </div>
            </div>
          </div>
          <ElEmpty v-if="areas.length === 0" :image-size="60" description="还没有热区" />
        </ElScrollbar>
      </div>
    </div>
    <template #footer>
      <ElButton type="primary" :loading="submitting" @click="handleSubmit">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>

<style lang="scss" scoped>
.hotspot-dialog {
  // 与底图等大，百分比坐标才能与底图对齐；isolation 避免热区的层级影响弹窗
  &__stage {
    position: relative;
    width: fit-content;
    max-width: 100%;
    cursor: crosshair;
    user-select: none;
    isolation: isolate;
    touch-action: none;
  }

  &__area {
    position: absolute;
    cursor: move;
    background: rgb(64 158 255 / 20%);
    border: 2px solid var(--el-color-primary-light-3);
    box-sizing: border-box;

    &.is-active {
      background: rgb(64 158 255 / 35%);
      border-color: var(--el-color-primary);
      outline: 2px solid #fff;
    }

    &.is-drawing {
      pointer-events: none;
      border-style: dashed;
    }
  }

  &__label {
    display: block;
    width: fit-content;
    max-width: 100%;
    padding: 0 6px;
    overflow: hidden;
    font-size: 12px;
    line-height: 20px;
    color: #fff;
    text-overflow: ellipsis;
    white-space: nowrap;
    pointer-events: none;
    background: rgb(0 0 0 / 60%);
  }

  &__handle {
    position: absolute;
    right: -2px;
    bottom: -2px;
    width: 12px;
    height: 12px;
    cursor: nwse-resize;
    background: var(--el-color-primary);
    border: 2px solid #fff;
    box-sizing: border-box;
  }
}
</style>
