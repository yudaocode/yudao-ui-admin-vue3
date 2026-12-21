<!-- 排班计划新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesCalPlanRespVO, MesCalPlanSaveReqVO } from '@/api/mes/cal/plan'

import { confirmPlan, createPlan, getPlan, updatePlan } from '@/api/mes/cal/plan'
import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import {
  DICT_TYPE,
  MesAutoCodeRuleCode,
  MesCalPlanStatusEnum,
  MesCalShiftMethodEnum,
  MesCalShiftTypeEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

import CalShiftList from './shift-list.vue'
import CalPlanTeamList from './team-list.vue'

defineOptions({ name: 'CalPlanForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 修改；detail - 查看
const isDetail = computed(() => formType.value === 'detail')
const title = computed(() => {
  const titles = {
    create: '新增排班计划',
    update: '编辑排班计划',
    detail: '查看排班计划'
  }
  return titles[formType.value] || formType.value
})
const formLoading = ref(false)
const activeTab = ref('shift')
const defaultData: Partial<MesCalPlanRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  calendarType: undefined,
  startDate: undefined,
  endDate: undefined,
  shiftType: undefined,
  shiftMethod: undefined,
  shiftCount: undefined,
  status: MesCalPlanStatusEnum.PREPARE,
  remark: undefined
}
const formData = ref<Partial<MesCalPlanRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '计划编码不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '计划名称不能为空', trigger: 'blur' }],
  calendarType: [{ required: true, message: '班组类型不能为空', trigger: 'change' }],
  startDate: [{ required: true, message: '开始日期不能为空', trigger: 'change' }],
  endDate: [{ required: true, message: '结束日期不能为空', trigger: 'change' }],
  shiftType: [{ required: true, message: '轮班方式不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 轮班方式变化：单白班不倒班，清空倒班方式和倒班天数 */
watch(
  () => formData.value.shiftType,
  (newVal) => {
    if (newVal === MesCalShiftTypeEnum.SINGLE) {
      formData.value.shiftMethod = undefined
      formData.value.shiftCount = undefined
    }
  }
)

/** 倒班方式变化：仅按天倒班需要倒班天数，其他情况清空 */
watch(
  () => formData.value.shiftMethod,
  (newVal) => {
    if (newVal !== MesCalShiftMethodEnum.DAY) {
      formData.value.shiftCount = undefined
    }
  }
)

/** 生成计划编码 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.CAL_PLAN_CODE)
}

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  // 修改/查看时，设置数据
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getPlan(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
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
    const data = formData.value as MesCalPlanSaveReqVO
    if (formType.value === 'create') {
      await createPlan(data)
      message.success(t('common.createSuccess'))
    } else {
      await updatePlan(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 确认计划（先自动保存再确认） */
async function handleConfirm() {
  // 1. 先校验并保存表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    const data = formData.value as MesCalPlanSaveReqVO
    await updatePlan(data)
  } finally {
    formLoading.value = false
  }
  // 2. 再确认计划
  try {
    await message.confirm('确认该排班计划？确认后将不可修改或删除。')
  } catch {
    return
  }
  formLoading.value = true
  try {
    await confirmPlan(formData.value.id!)
    message.success('确认成功')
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
  <Dialog :title="title" v-model="dialogVisible" width="960px">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
      :disabled="isDetail"
    >
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="计划编码" prop="code">
            <ElInput v-model="formData.code" placeholder="请输入计划编码">
              <template #append>
                <ElButton @click="generateCode"> 生成 </ElButton>
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="计划名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入计划名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="班组类型" prop="calendarType">
            <ElSelect v-model="formData.calendarType" placeholder="请选择班组类型" class="!w-1/1">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_CAL_CALENDAR_TYPE)"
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
          <ElFormItem label="开始日期" prop="startDate">
            <ElDatePicker
              v-model="formData.startDate"
              type="date"
              value-format="x"
              placeholder="请选择开始日期"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="结束日期" prop="endDate">
            <ElDatePicker
              v-model="formData.endDate"
              type="date"
              value-format="x"
              placeholder="请选择结束日期"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="轮班方式" prop="shiftType">
            <ElSelect v-model="formData.shiftType" placeholder="请选择轮班方式" class="!w-1/1">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_CAL_SHIFT_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol
          :span="8"
          v-if="formData.shiftType && formData.shiftType !== MesCalShiftTypeEnum.SINGLE"
        >
          <ElFormItem label="倒班方式" prop="shiftMethod">
            <ElSelect v-model="formData.shiftMethod" placeholder="请选择倒班方式" class="!w-1/1">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_CAL_SHIFT_METHOD)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8" v-if="formData.shiftMethod === MesCalShiftMethodEnum.DAY">
          <ElFormItem label="倒班天数" prop="shiftCount">
            <ElInputNumber
              v-model="formData.shiftCount"
              :min="1"
              controls-position="right"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput v-model="formData.remark" type="textarea" placeholder="请输入备注" />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <!-- 编辑/查看时显示子资源 Tab -->
    <ElTabs v-if="formType === 'update' || isDetail" v-model="activeTab" class="mt-10px">
      <ElTabPane label="班次" name="shift">
        <CalShiftList :plan-id="formData.id!" :form-type="formType" />
      </ElTabPane>
      <ElTabPane label="班组" name="team">
        <CalPlanTeamList :plan-id="formData.id!" :form-type="formType" />
      </ElTabPane>
    </ElTabs>
    <template #footer>
      <template v-if="!isDetail">
        <!-- 确认按钮：仅草稿状态显示 -->
        <ElButton
          v-if="formType === 'update' && formData.status === MesCalPlanStatusEnum.PREPARE"
          type="warning"
          @click="handleConfirm"
          :disabled="formLoading"
        >
          确认计划
        </ElButton>
        <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
        <ElButton @click="dialogVisible = false">取 消</ElButton>
      </template>
      <template v-else>
        <ElButton @click="dialogVisible = false">关 闭</ElButton>
      </template>
    </template>
  </Dialog>
</template>
