<!-- 质检方案-产品关联子列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesQcTemplateItemRespVO,
  MesQcTemplateItemSaveReqVO
} from '@/api/mes/qc/template/item'

import {
  createTemplateItem,
  deleteTemplateItem,
  getTemplateItem,
  getTemplateItemPage,
  updateTemplateItem
} from '@/api/mes/qc/template/item'
import { MdItemSelect } from '@/views/mes/md/item/components'

defineOptions({ name: 'TemplateItemList' })

const props = defineProps<{ templateId: number }>()

const message = useMessage()
const { t } = useI18n()

const loading = ref(false)
const list = ref<MesQcTemplateItemRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  if (!props.templateId) {
    return
  }
  loading.value = true
  try {
    const data = await getTemplateItemPage({
      pageNo: 1,
      pageSize: 100,
      templateId: props.templateId
    })
    list.value = data.list
  } finally {
    loading.value = false
  }
}

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}产品关联`)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const defaultData: Partial<MesQcTemplateItemRespVO> = {
  id: undefined,
  templateId: undefined,
  itemId: undefined,
  quantityCheck: 1,
  quantityUnqualified: 0,
  criticalRate: 0,
  majorRate: 0,
  minorRate: 100,
  remark: undefined
}
const formData = ref<Partial<MesQcTemplateItemRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  itemId: [{ required: true, message: '产品物料不能为空', trigger: 'change' }],
  quantityCheck: [{ required: true, message: '最低检测数不能为空', trigger: 'blur' }]
})

/** 新增或编辑产品关联 */
async function handleForm(id?: number) {
  dialogVisible.value = true
  resetForm()
  formData.value.templateId = props.templateId
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getTemplateItem(id)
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
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value as MesQcTemplateItemSaveReqVO
    if (formData.value.id) {
      await updateTemplateItem(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createTemplateItem(data)
      message.success(t('common.createSuccess'))
    }
    dialogVisible.value = false
    // 刷新列表
    await handleRefresh()
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 删除产品关联 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteTemplateItem(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

watch(
  () => props.templateId,
  () => handleRefresh(),
  { immediate: true }
)
</script>

<template>
  <div>
    <!-- 操作栏 -->
    <ElRow class="mb-10px">
      <ElButton
        type="primary"
        plain
        size="small"
        @click="handleForm()"
        v-hasPermi="['mes:qc-template:create']"
      >
        <Icon icon="ep:plus" class="mr-5px" /> 新增产品关联
      </ElButton>
    </ElRow>

    <!-- 列表 -->
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="物料编码" align="center" prop="itemCode" width="130" />
      <ElTableColumn label="物料名称" align="center" prop="itemName" min-width="150" />
      <ElTableColumn label="规格型号" align="center" prop="specification" min-width="130" />
      <ElTableColumn label="计量单位" align="center" prop="unitMeasureName" width="100" />
      <ElTableColumn label="最低检测数" align="center" prop="quantityCheck" width="110" />
      <ElTableColumn label="最大不合格数" align="center" prop="quantityUnqualified" width="120">
        <template #default="scope">
          {{ scope.row.quantityUnqualified === 0 ? '不启用' : scope.row.quantityUnqualified }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="最大致命缺陷率(%)" align="center" prop="criticalRate" width="150" />
      <ElTableColumn label="最大严重缺陷率(%)" align="center" prop="majorRate" width="150" />
      <ElTableColumn label="最大轻微缺陷率(%)" align="center" prop="minorRate" width="150" />
      <ElTableColumn label="操作" align="center" width="130" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['mes:qc-template:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:qc-template:update']"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>

    <!-- 表单弹窗 -->
    <Dialog :title="title" v-model="dialogVisible" width="900px">
      <ElForm
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="120px"
        v-loading="formLoading"
      >
        <ElRow>
          <ElCol :span="24">
            <ElFormItem label="产品物料" prop="itemId">
              <MdItemSelect v-model="formData.itemId" placeholder="请选择产品物料" class="!w-1/1" />
            </ElFormItem>
          </ElCol>
        </ElRow>
        <ElRow :gutter="16">
          <ElCol :span="8">
            <ElFormItem label="最低检测数" prop="quantityCheck">
              <ElInputNumber
                v-model="formData.quantityCheck"
                placeholder="请输入最低检测数"
                :min="1"
                class="!w-1/1"
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="8">
            <ElFormItem label="最大不合格数" prop="quantityUnqualified">
              <ElTooltip content="超出最大不合格数后整批判定不合格，0表示不启用" placement="top">
                <ElInputNumber
                  v-model="formData.quantityUnqualified"
                  placeholder="0表示不启用"
                  :min="0"
                  class="!w-1/1"
                />
              </ElTooltip>
            </ElFormItem>
          </ElCol>
        </ElRow>
        <ElRow :gutter="16">
          <ElCol :span="8">
            <ElFormItem label="致命缺陷率(%)" prop="criticalRate">
              <ElTooltip content="缺陷比例超出后整批判定不合格，0表示不允许出现" placement="top">
                <ElInputNumber
                  v-model="formData.criticalRate"
                  placeholder="0表示不允许"
                  :min="0"
                  :max="100"
                  :precision="2"
                  class="!w-1/1"
                />
              </ElTooltip>
            </ElFormItem>
          </ElCol>
          <ElCol :span="8">
            <ElFormItem label="严重缺陷率(%)" prop="majorRate">
              <ElTooltip content="缺陷比例超出后整批判定不合格，0表示不允许出现" placement="top">
                <ElInputNumber
                  v-model="formData.majorRate"
                  placeholder="0表示不允许"
                  :min="0"
                  :max="100"
                  :precision="2"
                  class="!w-1/1"
                />
              </ElTooltip>
            </ElFormItem>
          </ElCol>
          <ElCol :span="8">
            <ElFormItem label="轻微缺陷率(%)" prop="minorRate">
              <ElTooltip content="缺陷比例超出后整批判定不合格，0表示不允许出现" placement="top">
                <ElInputNumber
                  v-model="formData.minorRate"
                  :min="0"
                  :max="100"
                  :precision="2"
                  class="!w-1/1"
                />
              </ElTooltip>
            </ElFormItem>
          </ElCol>
        </ElRow>
        <ElRow>
          <ElCol :span="24">
            <ElFormItem label="备注" prop="remark">
              <ElInput type="textarea" v-model="formData.remark" placeholder="请输入备注" />
            </ElFormItem>
          </ElCol>
        </ElRow>
      </ElForm>
      <template #footer>
        <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
        <ElButton @click="dialogVisible = false">取 消</ElButton>
      </template>
    </Dialog>
  </div>
</template>
