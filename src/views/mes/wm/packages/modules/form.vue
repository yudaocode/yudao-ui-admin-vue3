<!-- 装箱单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesWmPackageSaveReqVO } from '@/api/mes/wm/packages'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createPackage, finishPackage, getPackage, updatePackage } from '@/api/mes/wm/packages'
import { MdClientSelect } from '@/views/mes/md/client/components'
import { MdUnitMeasureSelect } from '@/views/mes/md/unit-measure/components'
import { MesAutoCodeRuleCode, MesWmPackageStatusEnum } from '@/utils/constants'
import { UserDialogSelect } from '@/views/system/user/components'

import PackageLineList from './package-line-list.vue'
import SubPackageList from './sub-package-list.vue'

defineOptions({ name: 'PackageForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formType = ref<string>('create') // create / update / finish / detail
const isEditable = computed(() => ['create', 'update'].includes(formType.value))
const isFinish = computed(() => formType.value === 'finish')
const isDetail = computed(() => ['detail', 'finish'].includes(formType.value)) // 表单整体只读
const isHeaderReadonly = computed(() => ['finish', 'detail'].includes(formType.value))
const dialogTitle = computed(() => {
  const titles: Record<string, string> = {
    create: '新增装箱单',
    update: '编辑装箱单',
    finish: '完成装箱单',
    detail: '查看装箱单'
  }
  return titles[formType.value] || formType.value
})
const activeTab = ref('subPackage')
const defaultData: Partial<MesWmPackageSaveReqVO> & { status?: number } = {
  id: undefined,
  code: undefined,
  status: undefined,
  packageDate: undefined,
  salesOrderCode: undefined,
  invoiceCode: undefined,
  clientId: undefined,
  length: undefined,
  width: undefined,
  height: undefined,
  sizeUnitId: undefined,
  netWeight: undefined,
  grossWeight: undefined,
  weightUnitId: undefined,
  inspectorUserId: undefined,
  remark: undefined
}
const formData = ref<typeof defaultData>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '装箱单编号不能为空', trigger: 'blur' }],
  packageDate: [{ required: true, message: '请选择装箱日期', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const originalFormData = ref<string>('') // 原始表单数据快照，用于脏检查

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  activeTab.value = 'subPackage'
  resetForm()
  // 修改、完成或详情：加载装箱单数据
  if (id) {
    formLoading.value = true
    try {
      const data = await getPackage(id)
      if (!data) {
        message.warning('记录不存在或已删除')
        dialogVisible.value = false
        return
      }
      formData.value = data as any
    } finally {
      formLoading.value = false
    }
  }
  // 保存原始数据快照
  originalFormData.value = JSON.stringify(formData.value)
}

/** 生成装箱单编号 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.WM_PACKAGE_CODE)
}

/** 提交表单（create/update 模式） */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as MesWmPackageSaveReqVO
    if (formType.value === 'create') {
      const res = await createPackage(data)
      message.success(t('common.createSuccess'))
      // 创建成功后，更新表单数据和状态为编辑模式
      formData.value.id = res
      formData.value.status = MesWmPackageStatusEnum.PREPARE
      formType.value = 'update'
    } else {
      await updatePackage(data)
      message.success(t('common.updateSuccess'))
    }
    // 更新快照
    originalFormData.value = JSON.stringify(formData.value)
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 完成操作：编辑模式下表单修改过则先保存，再完成 */
async function handleFinish() {
  try {
    await message.confirm('确认完成该装箱单？完成后将不可编辑。')
  } catch {
    return
  }
  formLoading.value = true
  try {
    // 编辑模式下，表单有修改时先保存
    if (isEditable.value && JSON.stringify(formData.value) !== originalFormData.value) {
      const valid = await formRef.value?.validate(() => undefined)
      if (!valid) {
        return
      }
      const data = formData.value as MesWmPackageSaveReqVO
      await updatePackage(data)
    }
    await finishPackage(formData.value.id!)
    message.success('完成成功')
    dialogVisible.value = false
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
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="1100px">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
      :disabled="isDetail"
    >
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="装箱单编号" prop="code">
            <ElInput
              v-model="formData.code"
              placeholder="请输入装箱单编号"
              :disabled="isHeaderReadonly"
            >
              <template #append>
                <ElButton @click="generateCode" :disabled="isHeaderReadonly"> 生成 </ElButton>
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="装箱日期" prop="packageDate">
            <ElDatePicker
              v-model="formData.packageDate"
              type="date"
              value-format="x"
              placeholder="请选择装箱日期"
              class="!w-1/1"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="检查员" prop="inspectorUserId">
            <UserDialogSelect v-model="formData.inspectorUserId" :disabled="isHeaderReadonly" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="销售订单编号" prop="salesOrderCode">
            <ElInput
              v-model="formData.salesOrderCode"
              placeholder="请输入销售订单编号"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="发票编号" prop="invoiceCode">
            <ElInput
              v-model="formData.invoiceCode"
              placeholder="请输入发票编号"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="客户" prop="clientId">
            <MdClientSelect v-model="formData.clientId" :disabled="isHeaderReadonly" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="尺寸单位" prop="sizeUnitId">
            <MdUnitMeasureSelect v-model="formData.sizeUnitId" :disabled="isHeaderReadonly" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="5">
          <ElFormItem label="箱长度" prop="length">
            <ElInputNumber
              v-model="formData.length"
              :precision="2"
              :min="0"
              controls-position="right"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="5">
          <ElFormItem label="箱宽度" prop="width">
            <ElInputNumber
              v-model="formData.width"
              :precision="2"
              :min="0"
              controls-position="right"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="5">
          <ElFormItem label="箱高度" prop="height">
            <ElInputNumber
              v-model="formData.height"
              :precision="2"
              :min="0"
              controls-position="right"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="重量单位" prop="weightUnitId">
            <MdUnitMeasureSelect v-model="formData.weightUnitId" :disabled="isHeaderReadonly" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="5">
          <ElFormItem label="净重" prop="netWeight">
            <ElInputNumber
              v-model="formData.netWeight"
              :precision="2"
              :min="0"
              controls-position="right"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="5">
          <ElFormItem label="毛重" prop="grossWeight">
            <ElInputNumber
              v-model="formData.grossWeight"
              :precision="2"
              :min="0"
              controls-position="right"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput
              v-model="formData.remark"
              type="textarea"
              placeholder="请输入备注"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <!-- 非新建模式展示子表信息 -->
    <template v-if="formData.id">
      <ElTabs v-model="activeTab" class="mt-15px">
        <ElTabPane label="子箱" name="subPackage">
          <SubPackageList :package-id="formData.id" :form-type="formType" />
        </ElTabPane>
        <ElTabPane label="装箱清单" name="packageLine">
          <PackageLineList :package-id="formData.id" :form-type="formType" />
        </ElTabPane>
      </ElTabs>
    </template>
    <template #footer>
      <ElButton v-if="isEditable" @click="submitForm" type="primary" :disabled="formLoading">
        保 存
      </ElButton>
      <ElButton
        v-if="isEditable && formData.status === MesWmPackageStatusEnum.PREPARE"
        @click="handleFinish"
        type="warning"
        :disabled="formLoading"
      >
        完 成
      </ElButton>
      <ElButton v-if="isFinish" @click="handleFinish" type="success" :disabled="formLoading">
        完 成
      </ElButton>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
