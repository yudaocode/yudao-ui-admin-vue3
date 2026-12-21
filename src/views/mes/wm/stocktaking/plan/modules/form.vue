<!-- 盘点方案新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesWmStockTakingPlanRespVO,
  MesWmStockTakingPlanSaveReqVO
} from '@/api/mes/wm/stocktaking/plan'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import {
  createStockTakingPlan,
  getStockTakingPlan,
  updateStockTakingPlan
} from '@/api/mes/wm/stocktaking/plan'
import { DICT_TYPE, MesAutoCodeRuleCode, MesWmStockTakingTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

import StockTakingPlanParamList from './param-list.vue'

defineOptions({ name: 'StockTakingPlanForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formType = ref('create') // create - 新增；update - 修改；detail - 详情
const isDetail = computed(() => formType.value === 'detail') // 详情模式只读
const dialogTitle = computed(() => {
  const titles: Record<string, string> = {
    create: '新增盘点方案',
    update: '编辑盘点方案',
    detail: '盘点方案详情'
  }
  return titles[formType.value] || formType.value
})
const defaultData: Partial<MesWmStockTakingPlanRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  type: undefined,
  startTime: undefined,
  endTime: undefined,
  blindFlag: false,
  frozen: false,
  remark: undefined
}
const formData = ref<Partial<MesWmStockTakingPlanRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '方案编码不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '方案名称不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '盘点类型不能为空', trigger: 'change' }],
  startTime: [{ required: true, message: '开始时间不能为空', trigger: 'change' }],
  endTime: [
    { required: true, message: '结束时间不能为空', trigger: 'change' },
    {
      validator: (_rule, value, callback) => {
        const startTime = formData.value.startTime
        if (value && startTime && Number(value) <= Number(startTime)) {
          callback(new Error('结束时间必须晚于开始时间'))
          return
        }
        callback()
      },
      trigger: 'change'
    }
  ]
}) // 开始、结束时间只在动态盘点时渲染并参与校验
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getStockTakingPlan(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
}

/** 生成方案编码 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.WM_STOCK_TAKING_PLAN_CODE)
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
    const data = formData.value as MesWmStockTakingPlanSaveReqVO
    if (formType.value === 'create') {
      const res = await createStockTakingPlan(data)
      message.success(t('common.createSuccess'))
      formData.value.id = res
      formType.value = 'update'
    } else {
      await updateStockTakingPlan(data)
      message.success(t('common.updateSuccess'))
      dialogVisible.value = false
    }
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
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="1100px">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="方案编码" prop="code">
            <ElInput v-model="formData.code" placeholder="请输入方案编码" :disabled="isDetail">
              <template #append>
                <ElButton @click="generateCode">生成</ElButton>
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="方案名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入方案名称" :disabled="isDetail" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="盘点类型" prop="type">
            <ElSelect
              v-model="formData.type"
              placeholder="请选择盘点类型"
              class="!w-full"
              :disabled="isDetail"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_STOCK_TAKING_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12" v-if="formData.type === MesWmStockTakingTypeEnum.DYNAMIC">
          <ElFormItem label="开始时间" prop="startTime">
            <ElDatePicker
              v-model="formData.startTime"
              type="datetime"
              value-format="x"
              placeholder="请选择开始时间"
              class="!w-full"
              :disabled="isDetail"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12" v-if="formData.type === MesWmStockTakingTypeEnum.DYNAMIC">
          <ElFormItem label="结束时间" prop="endTime">
            <ElDatePicker
              v-model="formData.endTime"
              type="datetime"
              value-format="x"
              placeholder="请选择结束时间"
              class="!w-full"
              :disabled="isDetail"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="是否盲盘" prop="blindFlag">
            <ElSwitch v-model="formData.blindFlag" :disabled="isDetail" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="冻结库存" prop="frozen">
            <ElSwitch v-model="formData.frozen" :disabled="isDetail" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput
              v-model="formData.remark"
              type="textarea"
              placeholder="请输入备注"
              :disabled="isDetail"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>

    <!-- 编辑或详情时展示盘点参数 -->
    <template v-if="(formType === 'update' || formType === 'detail') && formData.id">
      <ElDivider content-position="center">盘点参数</ElDivider>
      <StockTakingPlanParamList :plan-id="formData.id" :disabled="formType === 'detail'" />
    </template>

    <template #footer>
      <ElButton v-if="!isDetail" @click="submitForm" type="primary" :disabled="formLoading">
        确 定
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
