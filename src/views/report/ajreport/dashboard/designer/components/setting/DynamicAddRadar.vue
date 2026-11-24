<template>
  <div>
    <el-button type="primary" size="small" plain @click="handleAddClick">
      <Icon icon="ep:plus" />新增
    </el-button>
    <el-table :data="formData" class="w-full">
      <el-table-column prop="name" label="名称" width="90" />
      <el-table-column prop="key" label="key值" width="90" />
      <el-table-column prop="max" label="最大值" width="70" />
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
            <el-button link type="primary" size="small" @click="handleDeleteClick(scope.$index)">
              删除
            </el-button>
          </div>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog title="新增" v-model="dialogVisible" width="30%" :before-close="handleClose">
      <el-form :model="rowFormData" label-width="60px" @submit.prevent>
        <el-form-item label="名称:">
          <el-input v-model.trim="rowFormData['name']" placeholder="请输入名称" size="small" />
        </el-form-item>
        <el-form-item label="key值:">
          <el-input v-model.trim="rowFormData['key']" placeholder="请输入key值" size="small" />
        </el-form-item>
        <el-form-item label="最大值:">
          <el-input v-model.trim="rowFormData['max']" placeholder="请输入最大值" size="small" />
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
<script lang="ts" setup>
// TODO @AI：unocss？DONE：el-table 的内联 width: 100% 改成 w-full（Element Plus 表格本身就是 100% 宽）；
//  原来的滚动条、Element Plus 表格深色覆盖和 .button-group 是设计器全局共享规则（与 DynamicAddTable 相同），已合并到 designer/styles/designer.scss
import { cloneDeep } from 'lodash-es'

const props = defineProps({
  formData: Array as PropType<any[]>
})
const emit = defineEmits(['update:formData', 'change'])

const dialogVisible = ref(false)
const rowFormData = ref<Record<string, any>>({
  name: '',
  key: '',
  max: ''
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
  rowFormData.value = {}
  flag.value = true
  dialogVisible.value = true
}

/** 编辑 */
const handleEditorClick = (index, row) => {
  flag.value = false
  rowFormData.value = cloneDeep(row)
  indexEditor.value = index
  dialogVisible.value = true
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

/** 删除 */
const handleDeleteClick = (index) => {
  props.formData!.splice(index, 1)
  emitFormData()
}
</script>
