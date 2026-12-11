<script lang="ts" setup>
import { cloneDeep } from 'lodash-es'
import {
  AJ_TABLE_COLUMN_DISPLAY_TYPE,
  AJ_TABLE_COLUMN_DISPLAY_TYPE_OPTIONS
} from '@/views/report/ajreport/dashboard/components/widgets/texts/table-html'
import { AJ_TABLE_CONDITION_OPERATOR_OPTIONS } from '@/views/report/ajreport/dashboard/components/widgets/texts/table-condition'

const props = defineProps({
  formData: Array as PropType<any[]>
})
const emit = defineEmits<{
  'update:formData': [value?: any[]]
  change: [value?: any[]]
}>()

/** 列的对齐方式（保存为列的 align）；不选（清空）时跟随全局的文字位置 */
const COLUMN_ALIGN_OPTIONS = [
  { label: '左对齐', value: 'left' },
  { label: '居中', value: 'center' },
  { label: '右对齐', value: 'right' }
]

const dialogVisible = ref(false)
const rowFormData = ref<Record<string, any>>({
  name: '',
  key: '',
  width: ''
})
const flag = ref(true) // true 新增， false 编辑
const indexEditor = ref(-1) // 编辑第几个数据

/** 回传修改后的数组 */
const emitFormData = () => {
  emit('update:formData', props.formData)
  emit('change', props.formData)
}

/** 新增 */
const handleAddClick = () => {
  rowFormData.value = { displayType: AJ_TABLE_COLUMN_DISPLAY_TYPE.TEXT }
  flag.value = true
  dialogVisible.value = true
}

/** 编辑：原有的列没有显示方式字段，按纯文本显示在下拉里 */
const handleEditorClick = (index, row) => {
  flag.value = false
  rowFormData.value = { displayType: AJ_TABLE_COLUMN_DISPLAY_TYPE.TEXT, ...cloneDeep(row) }
  indexEditor.value = index
  dialogVisible.value = true
}

/** 新增一条条件规则：默认「大于」，颜色留空待选 */
const handleAddRule = () => {
  if (!Array.isArray(rowFormData.value.conditions)) {
    rowFormData.value.conditions = []
  }
  rowFormData.value.conditions.push({ operator: '>', value: '', color: '', backgroundColor: '' })
}

/** 移除条件规则 */
const handleRuleRemove = (index) => {
  rowFormData.value.conditions.splice(index, 1)
}

/** 关闭 */
const handleClose = () => {
  dialogVisible.value = false
}

/** 保存 */
const handleSaveClick = () => {
  if (flag.value) {
    // 新增
    props.formData!.push(rowFormData.value)
  } else {
    // 编辑
    props.formData![indexEditor.value] = rowFormData.value
  }
  dialogVisible.value = false
  emitFormData()
}

/** 移除列 */
const handleRemove = (index) => {
  props.formData!.splice(index, 1)
  emitFormData()
}
</script>

<template>
  <div>
    <el-button type="primary" size="small" plain @click="handleAddClick">
      <Icon icon="ep:plus" />新增
    </el-button>
    <el-table :data="formData" class="w-full">
      <el-table-column prop="name" label="名称" width="60" />
      <el-table-column prop="key" label="key值" width="70" />
      <el-table-column prop="width" label="宽度" width="50" />
      <el-table-column label="操作" width="90">
        <template #default="scope">
          <div class="button-group">
            <el-button
              @click="handleEditorClick(scope.$index, scope.row)"
              link
              type="primary"
              size="small"
            >
              编辑
            </el-button>
            <el-button link type="primary" size="small" @click="handleRemove(scope.$index)">
              删除
            </el-button>
          </div>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog title="新增" v-model="dialogVisible" width="30%" :before-close="handleClose">
      <el-form :model="rowFormData" label-width="80px" @submit.prevent>
        <el-form-item label="名称:">
          <el-input v-model.trim="rowFormData['name']" placeholder="请输入名称" size="small" />
        </el-form-item>
        <el-form-item label="key值:">
          <el-input v-model.trim="rowFormData['key']" placeholder="请输入key值" size="small" />
        </el-form-item>
        <el-form-item label="宽度:">
          <el-input v-model.trim="rowFormData['width']" placeholder="请输入宽度" size="small" />
        </el-form-item>
        <!-- 该列表头和内容的对齐；不选时跟随「表头设置」「表体设置」里的文字位置 -->
        <el-form-item label="对齐方式:">
          <el-select v-model="rowFormData['align']" size="small" placeholder="跟随全局" clearable>
            <el-option
              v-for="option in COLUMN_ALIGN_OPTIONS"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>
        <!-- HTML 只保留加粗、斜体、换行，其余标签、属性在渲染和导出时去掉（见 tableHtml.ts）；
             图片只显示 http、https 或本站路径的地址（见 imageUrl.ts），导出为原值 -->
        <el-form-item label="显示方式:">
          <el-select v-model="rowFormData['displayType']" size="small">
            <el-option
              v-for="option in AJ_TABLE_COLUMN_DISPLAY_TYPE_OPTIONS"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </el-select>
        </el-form-item>
        <!-- 条件样式：按顺序匹配，第一条满足且配了颜色的规则生效；空值只匹配「为空」（见 tableCondition.ts） -->
        <el-form-item label="条件样式:">
          <div class="w-full">
            <div
              v-for="(rule, ruleIndex) in rowFormData.conditions"
              :key="ruleIndex"
              class="mb-6px flex flex-wrap items-center gap-6px"
            >
              <el-select v-model="rule.operator" size="small" class="!w-100px">
                <el-option
                  v-for="option in AJ_TABLE_CONDITION_OPERATOR_OPTIONS"
                  :key="option.value"
                  :label="option.label"
                  :value="option.value"
                />
              </el-select>
              <el-input
                v-if="rule.operator !== 'empty'"
                v-model="rule.value"
                placeholder="比较值"
                size="small"
                class="!w-100px"
              />
              <span class="text-12px">文字</span>
              <el-color-picker v-model="rule.color" size="small" show-alpha />
              <span class="text-12px">背景</span>
              <el-color-picker v-model="rule.backgroundColor" size="small" show-alpha />
              <el-button link type="danger" size="small" @click="handleRuleRemove(ruleIndex)">
                删除
              </el-button>
            </div>
            <el-button size="small" plain @click="handleAddRule">
              <Icon icon="ep:plus" />新增规则
            </el-button>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button size="small" @click="dialogVisible = false">取 消</el-button>
          <el-button size="small" type="primary" @click="handleSaveClick">确 定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>
