<!-- 数据集数据转换：转换流程 + JS/Java 脚本弹窗 + 字典翻译弹窗 -->
<script lang="ts" setup>
import type { AjDataSetTransform } from '@/api/report/ajreport/data-set'
import { checkPermi } from '@/utils/permission'
import {
  AJ_DATA_SET_PERMISSION,
  AJ_SCRIPT_TRANSFORM_TYPES,
  AJ_TRANSFORM_STAGE,
  AJ_TRANSFORM_TYPE,
  DICT_TYPE
} from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'
import {
  AJ_GROOVY_TRANSFORM_TEMPLATE,
  AJ_JS_TRANSFORM_TEMPLATE,
  AJ_SCRIPT_TRANSFORM_EDITOR
} from '@/views/report/ajreport/utils'

import ScriptEditor from './script-editor.vue'

defineOptions({ name: 'ReportAjDataSetTransformList' })

/** 转换行：key 仅用于列表渲染，提交时去掉 */
type TransformRow = AjDataSetTransform & { key: number }

const transforms = defineModel<TransformRow[]>({ required: true }) // 转换列表，由父组件持有

const message = useMessage()

const hasScript = computed(() => checkPermi([AJ_DATA_SET_PERMISSION.SCRIPT])) // 有脚本权限才能新增、修改、删除 JS/Groovy 转换

/** 是否 JS、Groovy 脚本转换 */
function isScriptTransform(item: AjDataSetTransform) {
  return AJ_SCRIPT_TRANSFORM_TYPES.includes(item.type)
}

/** 没有脚本权限时，已有的脚本转换不能改类型、改内容、删除 */
function canEditTransform(item: TransformRow) {
  return hasScript.value || !isScriptTransform(item)
}

/**
 * 没有脚本权限时，转换链里有脚本转换就不能增删转换：dict 的增删会改变脚本的输入或输出，后端按脚本链变化拒绝。
 * 只有 dict 的链不受限
 */
const chainLocked = computed(() => !hasScript.value && transforms.value.some(isScriptTransform))

/** 能否删除转换 */
function canRemoveTransform(item: TransformRow) {
  return canEditTransform(item) && !chainLocked.value
}

/** 是否前置转换 */
function isBeforeStage(item?: AjDataSetTransform) {
  return item?.stage === AJ_TRANSFORM_STAGE.BEFORE
}

/**
 * 没有脚本权限时不提供脚本类型；已有的脚本转换保留自己的类型以便显示。
 * 前置处理只支持 JS、Groovy 脚本，不提供 dict
 */
function getTransformTypeOptions(item: TransformRow) {
  return getStringDictOptions(DICT_TYPE.REPORT_AJ_DATA_SET_TRANSFORM_TYPE).filter((option) => {
    if (isBeforeStage(item) && !AJ_SCRIPT_TRANSFORM_TYPES.includes(option.value)) {
      return false
    }
    return (
      hasScript.value ||
      !AJ_SCRIPT_TRANSFORM_TYPES.includes(option.value) ||
      option.value === item.type
    )
  })
}

/** 新增数据转换 */
function addTransform() {
  // key 取当前最大值 + 1，与父组件回填时生成的 key 不冲突
  const key = transforms.value.reduce((max, item) => Math.max(max, item.key), 0) + 1
  transforms.value.push({ key, type: '', transformScript: '', stage: AJ_TRANSFORM_STAGE.AFTER })
}

/** 切换阶段：改成前置时，不是脚本的类型（dict）清空，需重新选 JS 或 Groovy */
function handleStageChange(item: TransformRow, stage: string) {
  item.stage =
    stage === AJ_TRANSFORM_STAGE.BEFORE ? AJ_TRANSFORM_STAGE.BEFORE : AJ_TRANSFORM_STAGE.AFTER
  if (isBeforeStage(item) && item.type && !isScriptTransform(item)) {
    item.type = ''
    item.transformScript = ''
  }
}

/** 切换类型：换成该类型的初始内容 */
function handleTransformTypeChange(item: TransformRow) {
  switch (item.type) {
    case AJ_TRANSFORM_TYPE.JS:
      item.transformScript = AJ_JS_TRANSFORM_TEMPLATE
      break
    case AJ_TRANSFORM_TYPE.GROOVY:
      item.transformScript = AJ_GROOVY_TRANSFORM_TEMPLATE
      break
    default:
      item.transformScript = ''
  }
}

/** 排序：没有脚本权限时不和脚本转换互换位置（会改变脚本链）；两个 dict 互换不影响脚本，允许 */
function canMoveTransform(index: number, offset: number) {
  const target = index + offset
  if (target < 0 || target >= transforms.value.length) {
    return false
  }
  if (hasScript.value) {
    return true
  }
  return !isScriptTransform(transforms.value[index]) && !isScriptTransform(transforms.value[target])
}

/** 调整数据转换的顺序 */
function moveTransform(index: number, offset: number) {
  const list = transforms.value
  const [item] = list.splice(index, 1)
  list.splice(index + offset, 0, item)
}

const editingTransform = ref<TransformRow>()

/** 打开数据转换的编辑弹窗 */
function openTransformEditor(item: TransformRow) {
  editingTransform.value = item
  if (isScriptTransform(item)) {
    scriptEditorValue.value =
      item.transformScript ||
      (item.type === AJ_TRANSFORM_TYPE.JS ? AJ_JS_TRANSFORM_TEMPLATE : AJ_GROOVY_TRANSFORM_TEMPLATE)
    scriptDialogVisible.value = true
  } else if (item.type === AJ_TRANSFORM_TYPE.DICT) {
    dictRows.value = parseDict(item.transformScript)
    dictDialogVisible.value = true
  }
}

// ==================== JS / Groovy 脚本 ====================

const scriptDialogVisible = ref(false)
const scriptEditorValue = ref('')
const scriptEditor = computed(
  () =>
    AJ_SCRIPT_TRANSFORM_EDITOR[editingTransform.value?.type ?? ''] ??
    AJ_SCRIPT_TRANSFORM_EDITOR[AJ_TRANSFORM_TYPE.JS]
)
const scriptDialogTitle = computed(
  () =>
    `${isBeforeStage(editingTransform.value) ? '前置处理' : '后置转换'} - ${scriptEditor.value.title}`
)
const scriptStageTip = computed(() =>
  isBeforeStage(editingTransform.value)
    ? '前置处理：查询前执行，data 只有 1 行，即本次查询参数（{参数名: 值}）；返回结果的第 1 行作为新的查询参数，值只能是字符串、数字、布尔或它们的数组，仍按值绑定，不能改写 loginUserId 等登录用户变量。'
    : '后置转换：查询后执行，data 是查询结果的数据行；返回的数据行交给下一个转换或作为数据集结果。'
) // 前置、后置的入参与返回值不同，弹窗内提示

/** 确认转换脚本 */
function confirmScript() {
  if (editingTransform.value) {
    editingTransform.value.transformScript = scriptEditorValue.value
  }
  scriptDialogVisible.value = false
}

// ==================== 字典翻译：{字段: {键: 显示值}} ====================

interface DictItem {
  name: string
  value: string
}
interface DictField {
  name: string
  children: DictItem[]
}
const dictDialogVisible = ref(false)
const dictRows = ref<DictField[]>([])

/** 创建字典项 */
function newDictItem(): DictItem {
  return { name: '', value: '' }
}

/** 创建字典字段 */
function newDictField(): DictField {
  return { name: '', children: [newDictItem()] }
}

function isPlainObject(value: unknown): value is Record<string, any> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** 解析字典配置：根和字段的映射都必须是 JSON 对象，否则按空配置；空映射保留一行可编辑项 */
function parseDict(dictConfig: string | undefined): DictField[] {
  if (!dictConfig) {
    return [newDictField()]
  }
  try {
    const obj = JSON.parse(dictConfig)
    if (!isPlainObject(obj)) {
      message.error('字典配置不是 JSON 对象，已按空配置打开')
      return [newDictField()]
    }
    const fields = Object.keys(obj).map((name) => {
      const valid = isPlainObject(obj[name])
      if (!valid && obj[name] !== null) {
        message.error(`字段 ${name} 的映射不是 JSON 对象，已按空映射打开`)
      }
      const mapping = valid ? obj[name] : {}
      const children = Object.keys(mapping).map((key) => ({
        name: key,
        value: String(mapping[key] ?? '')
      }))
      return { name, children: children.length ? children : [newDictItem()] }
    })
    return fields.length ? fields : [newDictField()]
  } catch {
    message.error('字典配置不是合法的 JSON，已按空配置打开')
    return [newDictField()]
  }
}

/** 确认字典配置 */
function confirmDict() {
  // 用无原型对象和 Set：toString、constructor、__proto__ 等都是合法的字段名、键，不能和 Object 原型上的属性混淆
  const result: Record<string, Record<string, string>> = Object.create(null)
  const names = new Set<string>()
  for (const field of dictRows.value) {
    const name = field.name.trim()
    if (!name) {
      continue
    }
    if (names.has(name)) {
      message.error(`字段名重复：${name}`)
      return
    }
    names.add(name)
    const mapping: Record<string, string> = Object.create(null)
    for (const item of field.children) {
      if (item.name === '' && item.value === '') {
        continue
      }
      mapping[item.name] = item.value
    }
    result[name] = mapping
  }
  if (!names.size) {
    message.error('请至少配置一个字段')
    return
  }
  if (editingTransform.value) {
    editingTransform.value.transformScript = JSON.stringify(result)
  }
  dictDialogVisible.value = false
}
</script>

<template>
  <div
    class="flex flex-wrap items-center gap-y-12px p-12px border border-solid border-[var(--el-border-color)] rounded-4px"
  >
    <template v-for="(item, index) in transforms" :key="item.key">
      <div
        class="flex flex-col items-center gap-4px px-12px py-8px rounded-4px bg-[var(--el-color-primary-light-9)] border border-solid border-[var(--el-color-primary-light-7)]"
      >
        <span class="text-12px text-[var(--el-text-color-secondary)]">{{ index + 1 }}</span>
        <el-select
          :model-value="item.stage || AJ_TRANSFORM_STAGE.AFTER"
          class="!w-130px"
          :disabled="!canEditTransform(item)"
          @update:model-value="(stage: string) => handleStageChange(item, stage)"
        >
          <el-option
            label="前置处理"
            :value="AJ_TRANSFORM_STAGE.BEFORE"
            :disabled="!hasScript || item.type === AJ_TRANSFORM_TYPE.DICT"
          />
          <el-option label="后置转换" :value="AJ_TRANSFORM_STAGE.AFTER" />
        </el-select>
        <el-select
          v-model="item.type"
          class="!w-130px"
          placeholder="转换类型"
          :disabled="!canEditTransform(item)"
          @change="handleTransformTypeChange(item)"
        >
          <el-option
            v-for="option in getTransformTypeOptions(item)"
            :key="option.value"
            :label="option.label"
            :value="option.value"
          />
        </el-select>
        <div class="flex items-center">
          <el-button link type="primary" :disabled="!item.type" @click="openTransformEditor(item)">
            {{ canEditTransform(item) ? '编辑' : '查看' }}
          </el-button>
          <el-button
            link
            :disabled="!canMoveTransform(index, -1)"
            @click="moveTransform(index, -1)"
          >
            <Icon icon="ep:arrow-left" />
          </el-button>
          <el-button link :disabled="!canMoveTransform(index, 1)" @click="moveTransform(index, 1)">
            <Icon icon="ep:arrow-right" />
          </el-button>
          <el-button
            link
            type="danger"
            :disabled="!canRemoveTransform(item)"
            @click="transforms.splice(index, 1)"
          >
            <Icon icon="ep:delete" />
          </el-button>
        </div>
      </div>
      <Icon icon="ep:right" class="mx-8px text-[var(--el-text-color-secondary)]" />
    </template>
    <el-button type="success" plain :disabled="chainLocked" @click="addTransform">
      <Icon icon="ep:plus" class="mr-5px" /> 新增转换
    </el-button>
  </div>
  <div v-if="!hasScript" class="mt-8px text-12px text-[var(--el-text-color-secondary)]">
    没有脚本权限（report:aj:data-set:script）：JS、Java
    脚本只能查看，不能新增、修改（含执行阶段）、删除；含脚本的转换链也不能增删、调整与脚本之间的顺序；前置处理只能是脚本。
  </div>

  <!-- 数据转换：JS / Java 脚本 -->
  <el-dialog
    v-model="scriptDialogVisible"
    :title="scriptDialogTitle"
    width="60%"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
  >
    <el-alert :closable="false" type="info" class="mb-8px" :title="scriptStageTip" />
    <ScriptEditor
      v-model="scriptEditorValue"
      :mode="scriptEditor.mode"
      height="420px"
      :readonly="!hasScript"
    />
    <template #footer>
      <el-button v-if="hasScript" type="primary" @click="confirmScript">保 存</el-button>
      <el-button @click="scriptDialogVisible = false">
        {{ hasScript ? '取 消' : '关 闭' }}
      </el-button>
    </template>
  </el-dialog>

  <!-- 数据转换：字典翻译，{字段: {键: 显示值}} -->
  <el-dialog
    v-model="dictDialogVisible"
    title="字典翻译"
    width="60%"
    append-to-body
    destroy-on-close
    :close-on-click-modal="false"
  >
    <div v-for="(field, fieldIndex) in dictRows" :key="fieldIndex" class="mb-16px">
      <div class="flex items-center mb-8px">
        <label>字段名：</label>
        <el-input v-model="field.name" class="!w-260px" placeholder="结果集中的字段名" />
        <el-button type="danger" plain class="ml-10px" @click="dictRows.splice(fieldIndex, 1)">
          <Icon icon="ep:delete" />
        </el-button>
      </div>
      <el-table :data="field.children" border>
        <el-table-column label="键" min-width="160">
          <template #default="{ row }">
            <el-input v-model="row.name" />
          </template>
        </el-table-column>
        <el-table-column label="显示值" min-width="160">
          <template #default="{ row }">
            <el-input v-model="row.value" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="110" align="center">
          <template #default="{ $index }">
            <el-button
              link
              type="success"
              @click="field.children.splice($index + 1, 0, newDictItem())"
            >
              <Icon icon="ep:plus" />
            </el-button>
            <el-button
              link
              type="danger"
              :disabled="field.children.length <= 1"
              @click="field.children.splice($index, 1)"
            >
              <Icon icon="ep:delete" />
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
    <el-button type="success" plain @click="dictRows.push(newDictField())">
      <Icon icon="ep:plus" class="mr-5px" /> 新增字段
    </el-button>
    <template #footer>
      <el-button type="primary" @click="confirmDict">保 存</el-button>
      <el-button @click="dictDialogVisible = false">取 消</el-button>
    </template>
  </el-dialog>
</template>
