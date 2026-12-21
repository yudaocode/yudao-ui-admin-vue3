<!-- 设备台账新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesDvMachineryRespVO, MesDvMachinerySaveReqVO } from '@/api/mes/dv/machinery'

import { createMachinery, getMachinery, updateMachinery } from '@/api/mes/dv/machinery'
import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import {
  BarcodeBizTypeEnum,
  DICT_TYPE,
  MesAutoCodeRuleCode,
  MesDvMachineryStatusEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { DvMachineryTypeSelect } from '@/views/mes/dv/machinery/type/components'
import { MdWorkshopSelect } from '@/views/mes/md/workstation/workshop/components'
import { BarcodeDetail } from '@/views/mes/wm/barcode/components'

import MachineryCheckRecordList from './check-record-list.vue'
import MachineryMaintenRecordList from './mainten-record-list.vue'
import MachineryRepairList from './repair-list.vue'

defineOptions({ name: 'MachineryForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 编辑；detail - 详情
const isDetail = computed(() => formType.value === 'detail')
const title = computed(() => {
  const titles: Record<string, string> = {
    create: '新增设备',
    update: '编辑设备',
    detail: '查看设备'
  }
  return titles[formType.value] || formType.value
})
const activeTab = ref('check')
const defaultData: Partial<MesDvMachineryRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  brand: undefined,
  specification: undefined,
  machineryTypeId: undefined,
  workshopId: undefined,
  status: MesDvMachineryStatusEnum.STOP,
  lastCheckTime: undefined,
  lastMaintenTime: undefined,
  remark: undefined
}
const formData = ref<Partial<MesDvMachineryRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '设备编码不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '设备名称不能为空', trigger: 'blur' }],
  machineryTypeId: [{ required: true, message: '设备类型不能为空', trigger: 'change' }],
  workshopId: [{ required: true, message: '所属车间不能为空', trigger: 'change' }],
  status: [{ required: true, message: '设备状态不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>()

/** 查看条码 */
function handleBarcode() {
  barcodeDetailRef.value?.openByBusiness(
    formData.value.id!,
    BarcodeBizTypeEnum.MACHINERY,
    formData.value.code,
    formData.value.name
  )
}

/** 生成设备编码 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.DV_MACHINERY_CODE)
}

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  // 编辑/详情时，加载数据
  if (id) {
    formLoading.value = true
    try {
      const data = await getMachinery(id)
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
    activeTab.value = 'check'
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
    const data = formData.value as MesDvMachinerySaveReqVO
    if (formType.value === 'create') {
      await createMachinery(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateMachinery(data)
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
  formRef.value?.resetFields()
  activeTab.value = 'check'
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
          <el-form-item label="设备编码" prop="code">
            <el-input v-model="formData.code" placeholder="请输入设备编码">
              <template #append>
                <el-button @click="generateCode" :disabled="formType !== 'create'">
                  生成
                </el-button>
              </template>
            </el-input>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="设备名称" prop="name">
            <el-input v-model="formData.name" placeholder="请输入设备名称" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="品牌" prop="brand">
            <el-input v-model="formData.brand" placeholder="请输入品牌" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="设备类型" prop="machineryTypeId">
            <DvMachineryTypeSelect v-model="formData.machineryTypeId" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="所属车间" prop="workshopId">
            <MdWorkshopSelect v-model="formData.workshopId" placeholder="请选择所属车间" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="设备状态" prop="status">
            <el-select v-model="formData.status" placeholder="请选择状态" class="!w-1/1">
              <el-option
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_DV_MACHINERY_STATUS)"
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
          <el-form-item label="规格型号" prop="specification">
            <el-input v-model="formData.specification" placeholder="请输入规格型号" />
          </el-form-item>
        </el-col>
        <el-col v-if="isDetail" :span="8">
          <el-form-item label="最近点检时间" prop="lastCheckTime">
            <el-date-picker
              v-model="formData.lastCheckTime"
              type="datetime"
              value-format="x"
              class="!w-1/1"
              disabled
            />
          </el-form-item>
        </el-col>
        <el-col v-if="isDetail" :span="8">
          <el-form-item label="最近保养时间" prop="lastMaintenTime">
            <el-date-picker
              v-model="formData.lastMaintenTime"
              type="datetime"
              value-format="x"
              class="!w-1/1"
              disabled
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

    <!-- 编辑/详情时显示子资源 Tab -->
    <el-tabs v-if="formType !== 'create' && formData.id" v-model="activeTab" class="mt-10px">
      <el-tab-pane label="点检记录" name="check" lazy>
        <MachineryCheckRecordList :machinery-id="formData.id" />
      </el-tab-pane>
      <el-tab-pane label="保养记录" name="mainten" lazy>
        <MachineryMaintenRecordList :machinery-id="formData.id" />
      </el-tab-pane>
      <el-tab-pane label="维修记录" name="repair" lazy>
        <MachineryRepairList :machinery-id="formData.id" />
      </el-tab-pane>
    </el-tabs>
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
