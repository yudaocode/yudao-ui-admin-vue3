<!-- 杂项出库新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesWmMiscIssueRespVO, MesWmMiscIssueSaveReqVO } from '@/api/mes/wm/misc-issue'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import {
  createMiscIssue,
  finishMiscIssue,
  getMiscIssue,
  submitMiscIssue,
  updateMiscIssue
} from '@/api/mes/wm/misc-issue'
import { DICT_TYPE, MesAutoCodeRuleCode, MesWmMiscIssueStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

import MiscIssueLineList from './line-list.vue'

defineOptions({ name: 'MiscIssueForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formType = ref<string>('create') // 表单的类型：create / update / finish / detail
const isEditable = computed(() => ['create', 'update'].includes(formType.value))
const isFinish = computed(() => formType.value === 'finish') // 是否为执行出库模式
const isDetail = computed(() => ['detail', 'finish'].includes(formType.value))
const isHeaderReadonly = computed(() => ['detail', 'finish'].includes(formType.value))
const dialogTitle = computed(() => {
  const titles = {
    create: '新增杂项出库单',
    update: '编辑杂项出库单',
    finish: '执行出库',
    detail: '杂项出库单详情'
  }
  return titles[formType.value] || formType.value
})
const defaultData: Partial<MesWmMiscIssueRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  type: undefined,
  status: undefined,
  issueDate: undefined,
  sourceDocType: undefined,
  sourceDocCode: undefined,
  remark: undefined
}
const formData = ref<Partial<MesWmMiscIssueRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '出库单编号不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '出库单名称不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '业务类型不能为空', trigger: 'change' }],
  issueDate: [{ required: true, message: '出库日期不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const originalFormData = ref<string>('') // 原始表单数据快照，用于脏检查

/** 生成出库单编号 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.WM_MISC_ISSUE_CODE)
}

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  // 修改/执行出库/详情时，加载数据
  if (id) {
    formLoading.value = true
    try {
      const data = await getMiscIssue(id)
      if (!data) {
        message.warning('记录不存在或已删除')
        dialogVisible.value = false
        return
      }
      formData.value = data
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
  // 保存原始数据快照
  originalFormData.value = JSON.stringify(formData.value)
}

/** 保存表单（create/update 模式） */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value as MesWmMiscIssueSaveReqVO
    if (formType.value === 'create') {
      const res = await createMiscIssue(data)
      message.success(t('common.createSuccess'))
      formData.value.id = res
      formData.value.status = MesWmMiscIssueStatusEnum.PREPARE
      formType.value = 'update'
    } else {
      await updateMiscIssue(data)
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

/** 提交操作：编辑模式下表单修改过则先保存，再提交 */
async function handleSubmit() {
  // 编辑模式下校验表单
  if (isEditable.value) {
    const valid = await formRef.value?.validate(() => undefined)
    if (!valid) {
      return
    }
  }
  try {
    await message.confirm('确认提交该杂项出库单？【提交后将不能修改】')
  } catch {
    return
  }
  formLoading.value = true
  try {
    // 编辑模式下，表单有修改时先保存
    if (isEditable.value && JSON.stringify(formData.value) !== originalFormData.value) {
      const data = formData.value as MesWmMiscIssueSaveReqVO
      await updateMiscIssue(data)
    }
    await submitMiscIssue(formData.value.id!)
    message.success('提交成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 执行出库 */
async function handleFinish() {
  try {
    await message.confirm('确认执行出库？执行后将更新库存台账。')
  } catch {
    return
  }
  formLoading.value = true
  try {
    await finishMiscIssue(formData.value.id!)
    message.success('出库成功')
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
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="960px">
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
          <ElFormItem label="出库单编号" prop="code">
            <ElInput
              v-model="formData.code"
              placeholder="请输入出库单编号"
              :disabled="isHeaderReadonly"
            >
              <template #append>
                <ElButton @click="generateCode" :disabled="isHeaderReadonly"> 生成 </ElButton>
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="出库单名称" prop="name">
            <ElInput
              v-model="formData.name"
              placeholder="请输入出库单名称"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="业务类型" prop="type">
            <ElSelect
              v-model="formData.type"
              placeholder="请选择业务类型"
              class="!w-1/1"
              :disabled="isHeaderReadonly"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_MISC_ISSUE_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="出库日期" prop="issueDate">
            <ElDatePicker
              v-model="formData.issueDate"
              type="date"
              value-format="x"
              placeholder="请选择出库日期"
              class="!w-1/1"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="来源单据类型" prop="sourceDocType">
            <ElInput
              v-model="formData.sourceDocType"
              placeholder="请输入来源单据类型"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="来源单据编号" prop="sourceDocCode">
            <ElInput
              v-model="formData.sourceDocCode"
              placeholder="请输入来源单据编号"
              :disabled="isHeaderReadonly"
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
    <!-- 非新建模式展示物料信息 -->
    <template v-if="formData.id">
      <ElDivider content-position="center">物料信息</ElDivider>
      <MiscIssueLineList :issue-id="formData.id" :form-type="formType" />
    </template>
    <template #footer>
      <ElButton v-if="isEditable" @click="submitForm" type="primary" :disabled="formLoading">
        保 存
      </ElButton>
      <ElButton
        v-if="isEditable && formData.id && formData.status === MesWmMiscIssueStatusEnum.PREPARE"
        @click="handleSubmit"
        type="warning"
        :disabled="formLoading"
      >
        提 交
      </ElButton>
      <ElButton v-if="isFinish" @click="handleFinish" type="success" :disabled="formLoading">
        执行出库
      </ElButton>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
