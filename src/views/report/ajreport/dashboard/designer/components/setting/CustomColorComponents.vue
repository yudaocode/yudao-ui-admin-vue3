<!--
 * @Descripttion: 组件右键菜单
 * @Author: qianlishi
 * @Date: 2021-6-25 14:48:27
 * @LastEditors: qianlishi
 * @LastEditTime: 2021-12-13 17:38:44
-->
<template>
  <div>
    <el-button type="primary" size="small" plain @click="handleAddClick">
      <Icon icon="ep:plus" />新增
    </el-button>
    <el-table :data="formData" class="w-full">
      <el-table-column prop="color" label="颜色" align="center">
        <template #default="scope">
          <span class="color-box" :style="{ background: scope.row.color }"></span>
        </template>
      </el-table-column>
      <el-table-column label="位置" align="center">
        <template #default="scope">
          <span class="editor" @click="handleEditorClick(scope.$index, scope.row)">
            <Icon icon="ep:edit" /> 编辑
          </span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center">
        <template #default="scope">
          <span class="editor" @click="handleDeleteClick(scope.$index)">
            <Icon icon="ep:delete" /> 删除
          </span>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog title="新增" v-model="dialogVisible" width="30%" :before-close="handleClose">
      <el-form @submit.prevent>
        <el-form-item label="颜色">
          <el-input v-model="colorValue" class="!w-200px" placeholder="请输入颜色" size="small">
            <template #append>
              <el-color-picker v-model="colorValue" :predefine="predefineColors" size="small" />
            </template>
          </el-input>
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
// TODO @AI：unocss？DONE：el-table 的内联 width: 100% 改成 w-full；颜色输入框的 width: 200px 改成 !w-200px（Element Plus 输入框的宽度规则同优先级，要加 !）；
//  色块背景由每行颜色决定，保留内联；原来的 Element Plus 表格、弹窗、取色器深色覆盖和 .editor 已合并到 designer/styles/designer.scss，
//  下面只留本组件专用的色块 .color-box（.color-box .title 无元素命中，已删）
defineOptions({ name: 'CustomColorComponents' })

const props = defineProps({
  formData: Array as PropType<any[]>
})
const emit = defineEmits(['update:formData', 'change'])

const predefineColors = [
  '#ff4500',
  '#ff8c00',
  '#ffd700',
  '#90ee90',
  '#00ced1',
  '#1e90ff',
  '#c71585'
]
const colorValue = ref('')
const dialogVisible = ref(false)
const flag = ref(true) // true 新增， false 编辑
const indexEditor = ref(-1) // 编辑第几个数据

/** 回传修改后的数组 */
const emitFormData = () => {
  emit('update:formData', props.formData)
  emit('change', props.formData)
}

/** 弹出框关闭 */
const handleClose = () => {
  dialogVisible.value = false
  colorValue.value = ''
}

/** 新增 */
const handleAddClick = () => {
  colorValue.value = ''
  flag.value = true
  dialogVisible.value = true
}

/** 确定 */
const handleSaveClick = () => {
  if (flag.value) {
    // 新增
    props.formData!.push({ color: colorValue.value })
  } else {
    // 编辑
    props.formData![indexEditor.value].color = colorValue.value
  }
  dialogVisible.value = false
  emitFormData()
}

/** 编辑 */
const handleEditorClick = (index, row) => {
  flag.value = false
  colorValue.value = row.color
  dialogVisible.value = true
  indexEditor.value = index
}

/** 删除 */
const handleDeleteClick = (index) => {
  props.formData!.splice(index, 1)
  emitFormData()
}
</script>
<style lang="scss">
.aj-dashboard-designer {
  .color-box {
    display: inline-block;
    width: 20px;
    height: 20px;
    border-radius: 5px;
  }
}
</style>
