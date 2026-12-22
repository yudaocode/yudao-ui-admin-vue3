<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { FmsVoucherTemplateCategoryRespVO } from '@/api/fms/config/voucher-template-category'

import {
  createVoucherTemplateCategory,
  deleteVoucherTemplateCategory,
  getVoucherTemplateCategoryList,
  updateVoucherTemplateCategory
} from '@/api/fms/config/voucher-template-category'
import { useFmsStore } from '@/views/fms/store/fms'

defineOptions({ name: 'FmsVoucherTemplateCategoryManage' })

const props = defineProps<{
  accountSetId?: number
}>()
const emit = defineEmits<{
  change: [categories: FmsVoucherTemplateCategoryRespVO[]]
  select: [categoryId: number]
}>()

const message = useMessage()
const { t } = useI18n()
const fmsStore = useFmsStore()
const dialogVisible = ref(false)
const submitting = ref(false)
const categories = ref<FmsVoucherTemplateCategoryRespVO[]>([]) // 模板分类列表
const categoryFormRef = ref<FormInstance>()
const categoryFormData = reactive({
  id: undefined as number | undefined,
  name: ''
})
const categoryFormRules = reactive<FormRules>({
  name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }]
})

/** 打开分类管理弹窗 */
async function open() {
  resetCategoryForm()
  dialogVisible.value = true
  await handleRefresh()
}

/** 刷新模板分类列表 */
async function handleRefresh() {
  if (!props.accountSetId) {
    categories.value = []
    emit('change', [])
    return
  }
  categories.value = await getVoucherTemplateCategoryList(props.accountSetId)
  emit('change', categories.value)
}

/** 编辑模板分类 */
function editCategory(row: FmsVoucherTemplateCategoryRespVO) {
  categoryFormData.id = row.id
  categoryFormData.name = row.name
  nextTick(() => categoryFormRef.value?.clearValidate())
}

/** 重置模板分类表单 */
function resetCategoryForm() {
  categoryFormData.id = undefined
  categoryFormData.name = ''
  categoryFormRef.value?.resetFields()
}

/** 保存模板分类 */
async function saveCategory() {
  if (!props.accountSetId) {
    return
  }
  const valid = await categoryFormRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }

  submitting.value = true
  try {
    if (categoryFormData.id) {
      await updateVoucherTemplateCategory({
        id: categoryFormData.id,
        accountSetId: props.accountSetId,
        name: categoryFormData.name
      })
      message.success(t('common.updateSuccess'))
    } else {
      const categoryId = await createVoucherTemplateCategory({
        accountSetId: props.accountSetId,
        name: categoryFormData.name
      })
      message.success(t('common.createSuccess'))
      await handleRefresh()
      emit('select', categoryId)
      resetCategoryForm()
      return
    }
    resetCategoryForm()
    await handleRefresh()
  } finally {
    submitting.value = false
  }
}

/** 删除模板分类 */
async function handleDelete(row: FmsVoucherTemplateCategoryRespVO) {
  if (!props.accountSetId) {
    return
  }
  try {
    await message.delConfirm('确认删除该模板分类吗？')
  } catch {
    return
  }
  await deleteVoucherTemplateCategory(props.accountSetId, row.id)
  message.success(t('common.delSuccess'))
  await handleRefresh()
}

/** 选择模板分类 */
function selectCategory(row: FmsVoucherTemplateCategoryRespVO) {
  if (!row.id) {
    return
  }
  emit('select', row.id)
  dialogVisible.value = false
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="凭证模板分类" width="560px">
    <ElForm
      ref="categoryFormRef"
      :model="categoryFormData"
      :rules="categoryFormRules"
      class="mb-16px flex w-full gap-8px [&_.el-form-item]:!mb-0 [&_.el-form-item]:flex-1"
    >
      <ElFormItem prop="name">
        <ElInput v-model="categoryFormData.name" maxlength="255" placeholder="请输入分类名称" />
      </ElFormItem>
      <div class="flex">
        <ElButton
          v-if="categoryFormData.id && fmsStore.isAccountSetWritable"
          v-hasPermi="['fms:config:voucher-template-category:update']"
          type="primary"
          :loading="submitting"
          @click="saveCategory"
        >
          保存
        </ElButton>
        <ElButton
          v-else-if="fmsStore.isAccountSetWritable"
          v-hasPermi="['fms:config:voucher-template-category:create']"
          type="primary"
          :loading="submitting"
          @click="saveCategory"
        >
          新增
        </ElButton>
        <ElButton v-if="categoryFormData.id" @click="resetCategoryForm">取消</ElButton>
      </div>
    </ElForm>
    <ElTable :data="categories" border stripe @row-dblclick="selectCategory">
      <ElTableColumn label="分类名称" prop="name" min-width="260" />
      <ElTableColumn label="操作" align="center" width="150">
        <template #default="scope">
          <ElButton
            v-if="fmsStore.isAccountSetWritable"
            v-hasPermi="['fms:config:voucher-template-category:update']"
            link
            type="primary"
            @click="editCategory(scope.row)"
          >
            编辑
          </ElButton>
          <ElButton
            v-if="fmsStore.isAccountSetWritable"
            v-hasPermi="['fms:config:voucher-template-category:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <div class="mt-10px text-12px text-[var(--el-text-color-secondary)]">双击分类可直接选中</div>
  </Dialog>
</template>
