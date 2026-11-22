<!-- 数据集数据转换：转换流程 + JS/Java 脚本弹窗 + 字典翻译弹窗 -->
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
            :disabled="!canEditTransform(item)"
            @click="transforms.splice(index, 1)"
          >
            <Icon icon="ep:delete" />
          </el-button>
        </div>
      </div>
      <Icon icon="ep:right" class="mx-8px text-[var(--el-text-color-secondary)]" />
    </template>
    <el-button type="success" plain @click="addTransform">
      <Icon icon="ep:plus" class="mr-5px" /> 新增转换
    </el-button>
  </div>
  <div v-if="!hasScript" class="mt-8px text-12px text-[var(--el-text-color-secondary)]">
    没有脚本权限（report:aj-data-set:script）：JS、Java 脚本只能查看，不能新增、修改、删除。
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
    <ScriptEditor
      v-model="scriptEditorValue"
      :language="scriptEditorLanguage"
      height="420px"
      :readonly="!hasScript"
    />
    <template #footer>
      <el-button v-if="hasScript" type="primary" @click="confirmScript">保 存</el-button>
      <el-button @click="scriptDialogVisible = false">{{
        hasScript ? '取 消' : '关 闭'
      }}</el-button>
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
<script lang="ts" setup>
import * as DataSetApi from '@/api/report/ajreport/dataset'
import { checkPermi } from '@/utils/permission'
import { DICT_TYPE, getStrDictOptions } from '@/utils/dict'
import {
  AJ_GROOVY_TRANSFORM_TEMPLATE,
  AJ_JS_TRANSFORM_TEMPLATE,
  AJ_PERMISSION,
  AJ_SCRIPT_TRANSFORM_TYPES,
  AJ_TRANSFORM_TYPE
} from '../../utils/constants'

defineOptions({ name: 'ReportAjDataSetTransformList' })

// Monaco 较重，异步加载
const ScriptEditor = defineAsyncComponent(() => import('./ScriptEditor.vue'))

/** 转换行：key 仅用于列表渲染，提交时去掉 */
type TransformRow = DataSetApi.AjDataSetTransformVO & { key: number }

const transforms = defineModel<TransformRow[]>({ required: true }) // 转换列表，由父组件持有

const message = useMessage() // 消息弹窗

/** 有脚本权限才能新增、修改、删除 JS/Groovy 转换 */
const hasScript = computed(() => checkPermi([AJ_PERMISSION.DATA_SET_SCRIPT]))

const isScriptTransform = (item: DataSetApi.AjDataSetTransformVO) =>
  AJ_SCRIPT_TRANSFORM_TYPES.includes(item.type)

/** 没有脚本权限时，已有的脚本转换不能改类型、改内容、删除 */
const canEditTransform = (item: TransformRow) => hasScript.value || !isScriptTransform(item)

/** 没有脚本权限时不提供脚本类型；已有的脚本转换保留自己的类型以便显示 */
const getTransformTypeOptions = (item: TransformRow) =>
  getStrDictOptions(DICT_TYPE.REPORT_AJ_DATA_SET_TRANSFORM_TYPE).filter(
    (option) =>
      hasScript.value ||
      !AJ_SCRIPT_TRANSFORM_TYPES.includes(option.value) ||
      option.value === item.type
  )

const addTransform = () => {
  // key 取当前最大值 + 1，与父组件回填时生成的 key 不冲突
  const key = transforms.value.reduce((max, item) => Math.max(max, item.key), 0) + 1
  transforms.value.push({ key, type: '', transformScript: '' })
}

/** 切换类型：换成该类型的初始内容 */
const handleTransformTypeChange = (item: TransformRow) => {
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

/** 排序：没有脚本权限时不移动脚本转换，避免脚本顺序与库里不一致 */
const canMoveTransform = (index: number, offset: number) => {
  const target = index + offset
  if (target < 0 || target >= transforms.value.length) return false
  if (hasScript.value) return true
  return !isScriptTransform(transforms.value[index]) && !isScriptTransform(transforms.value[target])
}
const moveTransform = (index: number, offset: number) => {
  const list = transforms.value
  const [item] = list.splice(index, 1)
  list.splice(index + offset, 0, item)
}

const editingTransform = ref<TransformRow>()
const openTransformEditor = (item: TransformRow) => {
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
// TODO @AI：类似 java javascript 这些，是不是走到 constants 里去引入噢？包括下面的 Java 脚本、JS 脚本这些噢；
const scriptEditorLanguage = computed(() =>
  editingTransform.value?.type === AJ_TRANSFORM_TYPE.GROOVY ? 'java' : 'javascript'
)
const scriptDialogTitle = computed(() =>
  editingTransform.value?.type === AJ_TRANSFORM_TYPE.GROOVY ? 'Java 脚本' : 'JS 脚本'
)
const confirmScript = () => {
  if (editingTransform.value) editingTransform.value.transformScript = scriptEditorValue.value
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
const newDictItem = (): DictItem => ({ name: '', value: '' })
const newDictField = (): DictField => ({ name: '', children: [newDictItem()] })

const parseDict = (dictConfig: string | undefined): DictField[] => {
  if (!dictConfig) return [newDictField()]
  try {
    const obj = JSON.parse(dictConfig) as Record<string, Record<string, any>>
    const fields = Object.keys(obj).map((name) => ({
      name,
      children: Object.keys(obj[name] ?? {}).map((key) => ({
        name: key,
        value: String(obj[name][key] ?? '')
      }))
    }))
    return fields.length ? fields : [newDictField()]
  } catch {
    message.error('字典配置不是合法的 JSON，已按空配置打开')
    return [newDictField()]
  }
}

const confirmDict = () => {
  const result: Record<string, Record<string, string>> = {}
  for (const field of dictRows.value) {
    const name = field.name.trim()
    if (!name) continue
    if (name in result) {
      message.error(`字段名重复：${name}`)
      return
    }
    result[name] = {}
    for (const item of field.children) {
      if (item.name === '' && item.value === '') continue
      result[name][item.name] = item.value
    }
  }
  if (!Object.keys(result).length) {
    message.error('请至少配置一个字段')
    return
  }
  if (editingTransform.value) editingTransform.value.transformScript = JSON.stringify(result)
  dictDialogVisible.value = false
}
</script>
