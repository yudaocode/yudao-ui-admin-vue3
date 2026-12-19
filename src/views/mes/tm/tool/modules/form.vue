<!-- 工具台账新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesTmToolRespVO, MesTmToolSaveReqVO } from '@/api/mes/tm/tool'
import type { MesTmToolTypeRespVO } from '@/api/mes/tm/tool/type'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createTool, getTool, updateTool } from '@/api/mes/tm/tool'
import {
  BarcodeBizTypeEnum,
  DICT_TYPE,
  MesAutoCodeRuleCode,
  MesMaintenTypeEnum,
  MesToolStatusEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { TmToolTypeSelect } from '@/views/mes/tm/tool/type/components'
import { BarcodeDetail } from '@/views/mes/wm/barcode/components'

defineOptions({ name: 'ToolForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 编辑；detail - 详情
const isDetail = computed(() => formType.value === 'detail')
const title = computed(() => {
  const titles: Record<string, string> = {
    create: '新增工具',
    update: '编辑工具',
    detail: '查看工具'
  }
  return titles[formType.value] || formType.value
})
const formLoading = ref(false)
const defaultData: Partial<MesTmToolRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  brand: undefined,
  specification: undefined,
  toolTypeId: undefined,
  quantity: 1,
  availableQuantity: 1,
  maintenType: undefined,
  nextMaintenPeriod: undefined,
  nextMaintenDate: undefined,
  status: MesToolStatusEnum.STORE,
  remark: undefined
}
const formData = ref<Partial<MesTmToolRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '工具编码不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '工具名称不能为空', trigger: 'blur' }],
  toolTypeId: [{ required: true, message: '工具类型不能为空', trigger: 'change' }],
  quantity: [{ required: true, message: '数量不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>()
const selectedToolType = ref<MesTmToolTypeRespVO>()

/** 查看条码 */
function handleBarcode() {
  barcodeDetailRef.value?.openByBusiness(
    formData.value.id!,
    BarcodeBizTypeEnum.TOOL,
    formData.value.code,
    formData.value.name
  )
}

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  // 修改/详情时，设置数据
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getTool(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
}

/** 生成工具编码 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.TM_TOOL_CODE)
}

/** 库存数量变更：新增时联动同步可用数量 */
function handleQuantityChange(val: number) {
  if (formType.value === 'create') {
    formData.value.availableQuantity = val
  }
}

/** 工具类型变更 */
function handleToolTypeChange(item: MesTmToolTypeRespVO | undefined) {
  selectedToolType.value = item
  // 如果是编码管理，数量锁定为 1
  if (item?.codeFlag === true) {
    formData.value.quantity = 1
    formData.value.availableQuantity = 1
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
    const data = formData.value as MesTmToolSaveReqVO
    if (formType.value === 'create') {
      await createTool(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateTool(data)
      message.success(t('common.updateSuccess'))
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
  selectedToolType.value = undefined
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="960px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
      :disabled="isDetail"
    >
      <el-row>
        <el-col :span="24">
          <el-form-item label="工具编码" prop="code">
            <el-input
              v-model="formData.code"
              placeholder="请输入工具编码"
              :disabled="formType !== 'create'"
            >
              <template v-if="formType === 'create'" #append>
                <el-button @click="generateCode"> 生成 </el-button>
              </template>
            </el-input>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="工具名称" prop="name">
            <el-input v-model="formData.name" placeholder="请输入工具名称" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="工具类型" prop="toolTypeId">
            <TmToolTypeSelect
              v-model="formData.toolTypeId"
              placeholder="请选择工具类型"
              @change="handleToolTypeChange"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="品牌" prop="brand">
            <el-input v-model="formData.brand" placeholder="请输入品牌" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="型号规格" prop="specification">
            <el-input v-model="formData.specification" placeholder="请输入型号规格" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="库存数量" prop="quantity">
            <el-input-number
              v-model="formData.quantity"
              :min="1"
              :disabled="selectedToolType?.codeFlag === true"
              class="!w-1/1"
              @change="handleQuantityChange"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="可用数量" prop="availableQuantity">
            <el-input-number
              v-model="formData.availableQuantity"
              :min="0"
              disabled
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="状态" prop="status">
            <el-select v-model="formData.status" placeholder="请选择状态" disabled class="!w-1/1">
              <el-option
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_TM_TOOL_STATUS)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="保养维护类型" prop="maintenType">
            <el-select
              v-model="formData.maintenType"
              placeholder="请选择保养维护类型"
              clearable
              class="!w-1/1"
            >
              <el-option
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_TM_MAINTEN_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8" v-if="formData.maintenType === MesMaintenTypeEnum.REGULAR">
          <el-form-item label="下次保养日期" prop="nextMaintenDate">
            <el-date-picker
              v-model="formData.nextMaintenDate"
              type="datetime"
              placeholder="请选择下次保养日期"
              value-format="x"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8" v-if="formData.maintenType === MesMaintenTypeEnum.USAGE">
          <el-form-item label="下次保养周期" prop="nextMaintenPeriod">
            <el-input-number
              v-model="formData.nextMaintenPeriod"
              :min="1"
              placeholder="次数"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="24">
          <el-form-item label="备注" prop="remark">
            <el-input type="textarea" v-model="formData.remark" placeholder="请输入备注" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button v-if="isDetail && formData.id" type="primary" plain @click="handleBarcode">
        查看条码
      </el-button>
      <el-button v-if="!isDetail" @click="submitForm" type="primary" :disabled="formLoading">
        确 定
      </el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
  <!-- 条码详情弹窗（详情模式下展示） -->
  <BarcodeDetail ref="barcodeDetailRef" />
</template>
