<template>
  <div>
    <el-button type="primary" size="small" plain @click="handleAddClick">
      <Icon icon="ep:plus" />新增
    </el-button>
    <el-table :data="formData" style="width: 100%">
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
            <el-button link type="primary" size="small" @click="handleDeleteClick(scope.$index)">
              删除
            </el-button>
          </div>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog title="新增" v-model="dialogVisible" width="30%" :before-close="handleClose">
      <el-form :model="rowFormData" label-width="50px" @submit.prevent>
        <el-form-item label="名称:">
          <el-input v-model.trim="rowFormData['name']" placeholder="请输入名称" size="small" />
        </el-form-item>
        <el-form-item label="key值:">
          <el-input v-model.trim="rowFormData['key']" placeholder="请输入key值" size="small" />
        </el-form-item>
        <el-form-item label="宽度:">
          <el-input v-model.trim="rowFormData['width']" placeholder="请输入宽度" size="small" />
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
// TODO @AI：代码风格，要改成 vue3 么？DONE：V0 改成 <script setup>，属性、事件和模板不变；增删改仍直接改传入的数组再回传，和原来一样
// TODO @AI：unocss？
import { cloneDeep } from 'lodash-es'

const props = defineProps({
  formData: Array as PropType<any[]>
})
const emit = defineEmits(['update:formData', 'change'])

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
<style lang="scss">
.aj-dashboard-designer {
  ::-webkit-scrollbar-track-piece {
    background-color: transparent;
  }

  .el-table__body-wrapper::-webkit-scrollbar {
    width: 0; // 横向滚动条
    height: 8px; // 纵向滚动条 必写
  }
  // 滚动条的滑块
  .el-table__body-wrapper::-webkit-scrollbar-thumb {
    background-color: rgb(144 146 152 / 30%);
    border-radius: 5px;
  }

  .el-table,
  .el-table__expanded-cell,
  .el-table th,
  .el-table tr {
    font-size: 12px !important;
    color: #859094 !important;
    background-color: transparent !important;
  }

  .el-table td,
  .el-table th.is-leaf {
    line-height: 26px;
    border-bottom: none;
  }

  .el-table td.el-table__cell,
  .el-table th.el-table__cell.is-leaf {
    border-bottom: 0;
  }

  .el-table tbody tr:hover {
    background-color: #263445 !important;
  }

  .el-table tbody tr:hover > td {
    background-color: #263445 !important;
  }

  .el-table::before {
    height: 0;
  }

  .button-group .el-button {
    padding: 0;
  }
}
</style>
