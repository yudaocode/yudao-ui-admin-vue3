<template>
  <div class="multi-iframe-manager">
    <el-button type="primary" size="small" plain @click="handleAddClick">
      <Icon icon="ep:plus" />
      新增地址
    </el-button>
    <el-table :data="formData" class="w-full">
      <el-table-column prop="name" label="名称" width="80">
        <template #default="scope">
          <span>{{ scope.row.name || `地址${scope.$index + 1}` }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="url" label="地址" show-overflow-tooltip>
        <template #default="scope">
          <el-tooltip :content="scope.row.url" placement="top">
            <span class="url-text">{{ scope.row.url }}</span>
          </el-tooltip>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="150" align="center">
        <template #default="scope">
          <span class="editor" @click="handleEditorClick(scope.$index, scope.row)">
            <Icon icon="ep:edit" /> 编辑
          </span>
          <span class="delete" @click="handleDeleteClick(scope.$index)">
            <Icon icon="ep:delete" /> 删除
          </span>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog
      :title="isAddFlag ? '新增iframe地址' : '修改iframe地址'"
      v-model="dialogVisible"
      width="30%"
      :before-close="handleClose"
    >
      <el-form :model="iframeForm" label-width="80px" @submit.prevent>
        <el-form-item label="名称">
          <el-input v-model="iframeForm.name" size="small" placeholder="给iframe地址一个名称" />
        </el-form-item>
        <el-form-item label="地址" required>
          <el-input v-model="iframeForm.url" size="small" placeholder="请输入iframe地址" />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button size="small" @click="handleClose">取 消</el-button>
          <el-button size="small" type="primary" @click="handleSaveClick">确 定</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
// TODO @AI：unocss？DONE：el-table 的内联 width: 100% 改成 w-full；
//  下面 scoped 的 .editor、.delete 与其他配置控件全局的 .editor 同名、样式不同，.url-text 随它们一起留给去重批处理
defineOptions({ name: 'MultiIframeManager' })

const props = defineProps({
  formData: {
    type: Array as PropType<any[]>,
    default: () => []
  }
})
const emit = defineEmits(['update:formData', 'change'])

const message = useMessage()
const isAddFlag = ref(true) // true 新增， false 编辑
const indexEditor = ref(-1) // 编辑第几个数据
const iframeForm = ref({
  name: '',
  url: ''
})
const dialogVisible = ref(false) // 显示弹窗

/** 回传修改后的数组 */
const emitFormData = () => {
  emit('update:formData', props.formData)
  emit('change', props.formData)
}

/** 重置表单 */
const resetForm = () => {
  iframeForm.value = {
    name: '',
    url: ''
  }
}

/** 弹出框关闭 */
const handleClose = () => {
  dialogVisible.value = false
  resetForm()
}

/** 新增按钮 */
const handleAddClick = () => {
  resetForm()
  isAddFlag.value = true
  dialogVisible.value = true
}

/** 修改按钮 */
const handleEditorClick = (index, row) => {
  isAddFlag.value = false
  iframeForm.value = JSON.parse(JSON.stringify(row))
  dialogVisible.value = true
  indexEditor.value = index
}

/** 删除 */
const handleDeleteClick = async (index) => {
  try {
    await message.confirm('确定要删除该地址吗?', '提示')
  } catch {
    return
  }
  props.formData.splice(index, 1)
  emitFormData()
  message.success('删除成功!')
}

/** 确定 */
const handleSaveClick = () => {
  if (!iframeForm.value.url) {
    message.error('请输入iframe地址')
    return
  }

  const obj = JSON.parse(JSON.stringify(iframeForm.value))
  // 如果没有设置名称，则使用默认名称
  if (!obj.name) {
    obj.name = isAddFlag.value ? `地址${props.formData.length + 1}` : `地址${indexEditor.value + 1}`
  }

  if (isAddFlag.value) {
    // 新增
    props.formData.push(obj)
  } else {
    // 编辑
    props.formData[indexEditor.value] = obj
  }
  dialogVisible.value = false
  emitFormData()
  resetForm()
}
</script>

<style lang="scss" scoped>
.multi-iframe-manager {
  margin-bottom: 20px;

  .editor,
  .delete {
    margin: 0 5px;
    font-size: 12px;
    color: #409eff;
    cursor: pointer;
  }

  .delete {
    color: #f56c6c;
  }

  .url-text {
    display: inline-block;
    max-width: 150px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
