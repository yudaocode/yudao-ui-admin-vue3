<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

defineOptions({ name: 'MultiIframeManager' })

const props = withDefaults(
  defineProps<{
    formData?: any[]
  }>(),
  {
    formData: () => []
  }
)
const emit = defineEmits<{
  'update:formData': [value?: any[]]
  change: [value?: any[]]
}>()

const message = useMessage()
const isAddFlag = ref(true) // true 新增， false 编辑
const indexEditor = ref(-1) // 编辑第几个数据
const iframeForm = ref({
  name: '',
  url: ''
})
const formRef = ref<FormInstance>()
const dialogVisible = ref(false)

/** 回传修改后的数组 */
function emitFormData() {
  emit('update:formData', props.formData)
  emit('change', props.formData)
}

/** 重置表单 */
function resetForm() {
  iframeForm.value = {
    name: '',
    url: ''
  }
  formRef.value?.clearValidate()
}

/** 弹出框关闭 */
function handleClose() {
  dialogVisible.value = false
  resetForm()
}

/** 新增按钮 */
function handleAddClick() {
  resetForm()
  isAddFlag.value = true
  dialogVisible.value = true
}

/** 修改按钮 */
function handleEditorClick(index, row) {
  isAddFlag.value = false
  iframeForm.value = JSON.parse(JSON.stringify(row))
  dialogVisible.value = true
  indexEditor.value = index
}

/** 移除地址 */
async function handleRemove(index) {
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
async function handleSaveClick() {
  // 校验表单：地址必填只用提示框提示
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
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

<template>
  <div class="mb-20px">
    <ElButton type="primary" size="small" plain @click="handleAddClick">
      <Icon icon="ep:plus" />
      新增地址
    </ElButton>
    <ElTable :data="formData" class="w-full">
      <ElTableColumn prop="name" label="名称" width="80">
        <template #default="scope">
          <span>{{ scope.row.name || `地址${scope.$index + 1}` }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn prop="url" label="地址" show-overflow-tooltip>
        <template #default="scope">
          <ElTooltip :content="scope.row.url" placement="top">
            <span class="inline-block max-w-150px truncate">{{ scope.row.url }}</span>
          </ElTooltip>
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" width="150" align="center">
        <template #default="scope">
          <span
            class="mx-5px cursor-pointer text-12px text-[#409eff]"
            @click="handleEditorClick(scope.$index, scope.row)"
          >
            <Icon icon="ep:edit" /> 编辑
          </span>
          <span
            class="mx-5px cursor-pointer text-12px text-[#f56c6c]"
            @click="handleRemove(scope.$index)"
          >
            <Icon icon="ep:delete" /> 删除
          </span>
        </template>
      </ElTableColumn>
    </ElTable>

    <ElDialog
      :title="isAddFlag ? '新增iframe地址' : '修改iframe地址'"
      v-model="dialogVisible"
      width="30%"
      :before-close="handleClose"
    >
      <ElForm ref="formRef" :model="iframeForm" label-width="80px" @submit.prevent>
        <ElFormItem label="名称">
          <ElInput v-model="iframeForm.name" size="small" placeholder="给iframe地址一个名称" />
        </ElFormItem>
        <ElFormItem label="地址" prop="url" required :show-message="false">
          <ElInput
            v-model="iframeForm.url"
            size="small"
            placeholder="请输入iframe地址"
            :validate-event="false"
          />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <span class="dialog-footer">
          <ElButton size="small" @click="handleClose">取 消</ElButton>
          <ElButton size="small" type="primary" @click="handleSaveClick">确 定</ElButton>
        </span>
      </template>
    </ElDialog>
  </div>
</template>
