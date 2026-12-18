<!-- 业绩目标新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { CrmPerformanceConfigSaveReqVO } from '@/api/crm/performance/config'
import type { UserSimpleRespVO } from '@/api/system/user'

import { PerformanceConfigObjectTypeEnum, BizTypeEnum } from '@/utils/constants'
import {
  createPerformanceConfig,
  getPerformanceConfig,
  updatePerformanceConfig
} from '@/api/crm/performance/config'
import { getSimpleDeptList } from '@/api/system/dept'
import { getSimpleUserList } from '@/api/system/user'
import { formatYuan } from '@/utils'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'CrmPerformanceConfigForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const bizTypeOptions = [
  { label: '销售目标', value: BizTypeEnum.CRM_CONTRACT },
  { label: '回款目标', value: BizTypeEnum.CRM_RECEIVABLE }
]
const objectTypeOptions = [
  { label: '部门', value: PerformanceConfigObjectTypeEnum.DEPT },
  { label: '员工', value: PerformanceConfigObjectTypeEnum.USER }
]
const monthFields = [
  { label: '一月', prop: 'januaryTargetPrice' },
  { label: '二月', prop: 'februaryTargetPrice' },
  { label: '三月', prop: 'marchTargetPrice' },
  { label: '四月', prop: 'aprilTargetPrice' },
  { label: '五月', prop: 'mayTargetPrice' },
  { label: '六月', prop: 'juneTargetPrice' },
  { label: '七月', prop: 'julyTargetPrice' },
  { label: '八月', prop: 'augustTargetPrice' },
  { label: '九月', prop: 'septemberTargetPrice' },
  { label: '十月', prop: 'octoberTargetPrice' },
  { label: '十一月', prop: 'novemberTargetPrice' },
  { label: '十二月', prop: 'decemberTargetPrice' }
] as const

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}业绩目标`)
const formLoading = ref(false)
const formData = ref<any>(buildDefaultData()) // 表单数据；年份选择器的值是 YYYY 文本，提交前转成数字
const formRules = reactive<FormRules>({
  year: [{ required: true, message: '年份不能为空', trigger: 'change' }],
  bizType: [{ required: true, message: '目标类型不能为空', trigger: 'change' }],
  objectType: [{ required: true, message: '对象类型不能为空', trigger: 'change' }],
  objectId: [{ required: true, message: '目标对象不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const deptList = ref<Tree[]>([])
const userList = ref<UserSimpleRespVO[]>([])

const yearTargetPrice = computed(() =>
  monthFields.reduce((sum, item) => sum + Number(formData.value[item.prop] || 0), 0)
)
const yearTargetPriceText = computed(() => formatYuan(yearTargetPrice.value))

/** 构建表单默认值，年份取当前年 */
function buildDefaultData() {
  return {
    id: undefined,
    objectId: undefined,
    objectType: PerformanceConfigObjectTypeEnum.DEPT,
    year: String(new Date().getFullYear()),
    bizType: BizTypeEnum.CRM_CONTRACT,
    januaryTargetPrice: 0,
    februaryTargetPrice: 0,
    marchTargetPrice: 0,
    aprilTargetPrice: 0,
    mayTargetPrice: 0,
    juneTargetPrice: 0,
    julyTargetPrice: 0,
    augustTargetPrice: 0,
    septemberTargetPrice: 0,
    octoberTargetPrice: 0,
    novemberTargetPrice: 0,
    decemberTargetPrice: 0
  }
}

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  formData.value.id = id
  formLoading.value = true
  try {
    await loadOptions()
    if (!id) {
      return
    }
    const data = await getPerformanceConfig(id)
    formData.value = {
      ...data,
      year: String(data.year)
    }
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
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = {
      ...formData.value,
      year: Number(formData.value.year)
    } as CrmPerformanceConfigSaveReqVO
    if (!formData.value.id) {
      await createPerformanceConfig(data)
      message.success(t('common.createSuccess'))
    } else {
      await updatePerformanceConfig(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 对象类型变化时重置目标对象 */
function handleObjectTypeChange() {
  formData.value.objectId = undefined
}

/** 加载部门树和员工选项 */
async function loadOptions() {
  if (!deptList.value.length) {
    deptList.value = handleTree(await getSimpleDeptList())
  }
  if (!userList.value.length) {
    userList.value = await getSimpleUserList()
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = buildDefaultData()
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="960px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <el-row :gutter="16">
        <el-col :span="8">
          <el-form-item label="年份" prop="year">
            <el-date-picker
              v-model="formData.year"
              class="!w-100%"
              type="year"
              value-format="YYYY"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="目标类型" prop="bizType">
            <el-select v-model="formData.bizType" class="!w-100%" placeholder="请选择目标类型">
              <el-option
                v-for="item in bizTypeOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="对象类型" prop="objectType">
            <el-select
              v-model="formData.objectType"
              class="!w-100%"
              placeholder="请选择对象类型"
              @change="handleObjectTypeChange"
            >
              <el-option
                v-for="item in objectTypeOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <el-form-item label="目标对象" prop="objectId">
        <el-tree-select
          v-if="formData.objectType === PerformanceConfigObjectTypeEnum.DEPT"
          v-model="formData.objectId"
          :data="deptList"
          :props="defaultProps"
          check-strictly
          class="!w-100%"
          node-key="id"
          placeholder="请选择部门"
        />
        <el-select
          v-else
          v-model="formData.objectId"
          class="!w-100%"
          filterable
          placeholder="请选择员工"
        >
          <el-option
            v-for="user in userList"
            :key="user.id"
            :label="user.nickname"
            :value="user.id"
          />
        </el-select>
      </el-form-item>
      <el-divider />
      <el-row :gutter="16">
        <el-col v-for="item in monthFields" :key="item.prop" :span="6">
          <el-form-item :label="item.label" :prop="item.prop">
            <el-input-number
              v-model="formData[item.prop]"
              :min="0"
              :precision="2"
              :step="1000"
              class="!w-100%"
              controls-position="right"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-form-item label="年度目标">
        <el-input :model-value="yearTargetPriceText" disabled />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="primary" :disabled="formLoading" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
