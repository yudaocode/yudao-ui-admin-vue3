<!-- 仓库新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { WmsWarehouseSaveReqVO } from '@/api/wms/md/warehouse'

import { createWarehouse, getWarehouse, updateWarehouse } from '@/api/wms/md/warehouse'
import { generateWmsCode } from '@/views/wms/utils'

defineOptions({ name: 'WmsWarehouseForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}仓库`)
const formLoading = ref(false)
const defaultData: Partial<WmsWarehouseSaveReqVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  sort: 0,
  remark: undefined
}
const formData = ref<Partial<WmsWarehouseSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<WmsWarehouseSaveReqVO>>({
  code: [{ required: true, message: '仓库编号不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '仓库名称不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '排序不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getWarehouse(id)
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as WmsWarehouseSaveReqVO
    if (formData.value.id) {
      await updateWarehouse(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createWarehouse(data)
      message.success(t('common.createSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <el-form-item label="仓库名称" prop="name">
        <el-input v-model="formData.name" maxlength="50" placeholder="请输入仓库名称" />
      </el-form-item>
      <el-form-item label="仓库编号" prop="code">
        <el-input v-model="formData.code" maxlength="20" placeholder="请输入仓库编号">
          <template #append>
            <el-button @click="formData.code = generateWmsCode('W')">生成</el-button>
          </template>
        </el-input>
      </el-form-item>
      <el-form-item label="排序" prop="sort">
        <el-input-number
          v-model="formData.sort"
          :min="0"
          class="!w-1/1"
          controls-position="right"
        />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input
          v-model="formData.remark"
          maxlength="255"
          placeholder="请输入备注"
          type="textarea"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
