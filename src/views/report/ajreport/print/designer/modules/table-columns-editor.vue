<!-- 表格列编辑（复杂列）：多行表头，每列的标题、字段、宽度、对齐、合并与单元格类型、底部聚合等允许属性；改完整体写回表格 -->
<script lang="ts" setup>
import { PRINT_OPTION_CATALOG } from '../option-catalog'
import OptionEditor from './option-editor.vue'
import { COLUMN_KEYS } from '../../runtime/template-safety'

defineOptions({ name: 'PrintColumnsEditor' })

const props = defineProps<{
  columns: any[][]
  fieldOptions: { label: string; value: string }[]
}>()
const emit = defineEmits<{ change: [columns: any[][]] }>()

const catalog = PRINT_OPTION_CATALOG
const COLUMN_OPTION_KEYS = [...COLUMN_KEYS].filter(
  (key) => !['title', 'field', 'width'].includes(key) && catalog[key]
) // 列属性：允许清单里除标题、字段、宽度外、目录里有的

const rows = ref<any[][]>([])
const expanded = ref<string[]>([])

/** 外部列变化（切换选中、撤销）时重建本地副本，编辑不直接改 props */
watch(
  () => props.columns,
  (columns) => {
    rows.value = JSON.parse(JSON.stringify(columns?.length ? columns : [[]]))
  },
  { immediate: true, deep: true }
)

/** 提交整份列；字段清空即未绑定，去掉 field 键（后端不接受空字段） */
function commit() {
  const columns = JSON.parse(JSON.stringify(rows.value)) as any[][]
  columns.forEach((row) =>
    row.forEach((column) => {
      if (!column.field) {
        delete column.field
      }
    })
  )
  emit('change', columns)
}

/** 修改列属性：空值恢复默认，去掉该键 */
function setColumnOption(column: Record<string, any>, key: string, value: any) {
  if (value === undefined) {
    delete column[key]
  } else {
    column[key] = value
  }
  commit()
}

/** 在表头行末尾加一列 */
function addColumn(rowIndex: number) {
  rows.value[rowIndex].push({ title: `列 ${rows.value[rowIndex].length + 1}`, width: 80 })
  commit()
}

/** 删除列 */
function removeColumn(rowIndex: number, columnIndex: number) {
  rows.value[rowIndex].splice(columnIndex, 1)
  commit()
}

/** 左移 / 右移列 */
function move(rowIndex: number, columnIndex: number, delta: number) {
  const row = rows.value[rowIndex]
  const [column] = row.splice(columnIndex, 1)
  row.splice(columnIndex + delta, 0, column)
  commit()
}

/** 在最上方加一行表头：合并下方全部列，宽度取下方未合并列的宽度和 */
function addRow() {
  const width = rows.value[0]?.reduce(
    (sum, column) => sum + (column.colspan > 1 ? 0 : column.width || 0),
    0
  )
  rows.value.unshift([{ title: '表头', width: width || 200, colspan: rows.value[0]?.length || 1 }])
  commit()
}

/** 删除表头行 */
function removeRow(rowIndex: number) {
  rows.value.splice(rowIndex, 1)
  commit()
}
</script>

<template>
  <div class="aj-print-columns-editor">
    <div v-for="(row, rowIndex) in rows" :key="rowIndex" class="columns-row">
      <div class="columns-row__header">
        <span>表头第 {{ rowIndex + 1 }} 行（{{ row.length }} 列）</span>
        <span>
          <el-button link type="primary" size="small" @click="addColumn(rowIndex)">加列</el-button>
          <el-button
            v-if="rows.length > 1"
            link
            type="danger"
            size="small"
            @click="removeRow(rowIndex)"
          >
            删行
          </el-button>
        </span>
      </div>
      <el-collapse v-model="expanded">
        <el-collapse-item
          v-for="(column, columnIndex) in row"
          :key="`${rowIndex}-${columnIndex}`"
          :name="`${rowIndex}-${columnIndex}`"
        >
          <template #title>
            <span class="truncate">
              {{ columnIndex + 1 }}. {{ column.title || '（无标题）' }}
              <span class="columns-row__field">{{ column.field || '' }}</span>
            </span>
          </template>
          <el-form label-position="top" size="small" @submit.prevent>
            <div class="grid-2">
              <el-form-item label="标题">
                <el-input v-model="column.title" @change="commit" />
              </el-form-item>
              <el-form-item label="字段">
                <el-select
                  v-model="column.field"
                  filterable
                  allow-create
                  clearable
                  default-first-option
                  class="!w-full"
                  @change="commit"
                >
                  <el-option
                    v-for="item in fieldOptions"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </el-form-item>
              <el-form-item label="宽度（pt）">
                <el-input-number
                  v-model="column.width"
                  :min="1"
                  :precision="1"
                  controls-position="right"
                  class="!w-full"
                  @change="commit"
                />
              </el-form-item>
              <el-form-item
                v-for="key in COLUMN_OPTION_KEYS"
                :key="key"
                :label="catalog[key].label"
              >
                <OptionEditor
                  :name="key"
                  :meta="catalog[key]"
                  :value="column[key]"
                  @change="(value) => setColumnOption(column, key, value)"
                />
              </el-form-item>
            </div>
            <div class="flex justify-end gap-8px">
              <el-button
                size="small"
                :disabled="columnIndex === 0"
                @click="move(rowIndex, columnIndex, -1)"
              >
                左移
              </el-button>
              <el-button
                size="small"
                :disabled="columnIndex === row.length - 1"
                @click="move(rowIndex, columnIndex, 1)"
              >
                右移
              </el-button>
              <el-button
                size="small"
                type="danger"
                plain
                :disabled="row.length <= 1"
                @click="removeColumn(rowIndex, columnIndex)"
              >
                删除列
              </el-button>
            </div>
          </el-form>
        </el-collapse-item>
      </el-collapse>
    </div>
    <el-button size="small" class="mt-8px" @click="addRow">加一行表头</el-button>
  </div>
</template>

<style lang="scss" scoped>
.aj-print-columns-editor {
  .columns-row {
    margin-bottom: 8px;
  }

  .columns-row__header {
    display: flex;
    font-size: 12px;
    color: var(--el-text-color-regular);
    justify-content: space-between;
    align-items: center;
  }

  .columns-row__field {
    color: var(--el-text-color-secondary);
  }

  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    column-gap: 8px;
  }

  :deep(.el-form-item) {
    margin-bottom: 6px;
  }
}
</style>
