<!-- 工作站新增、编辑和详情表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesMdWorkstationRespVO, MesMdWorkstationSaveReqVO } from '@/api/mes/md/workstation'
import type { MesWmWarehouseRespVO } from '@/api/mes/wm/warehouse'
import type { MesWmWarehouseAreaRespVO } from '@/api/mes/wm/warehouse/area'
import type { MesWmWarehouseLocationRespVO } from '@/api/mes/wm/warehouse/location'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createWorkstation, getWorkstation, updateWorkstation } from '@/api/mes/md/workstation'
import { getSimpleWarehouseAreaList } from '@/api/mes/wm/warehouse/area'
import { getSimpleWarehouseLocationList } from '@/api/mes/wm/warehouse/location'
import {
  DICT_TYPE,
  CommonStatusEnum,
  BarcodeBizTypeEnum,
  MesAutoCodeRuleCode
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { MdWorkshopSelect } from '@/views/mes/md/workstation/workshop/components'
import { ProProcessSelect } from '@/views/mes/pro/process/components'
import { BarcodeDetail } from '@/views/mes/wm/barcode/components'
import { WmWarehouseSelect } from '@/views/mes/wm/warehouse/components'

import WorkstationMachineList from './machine-list.vue'
import WorkstationToolList from './tool-list.vue'
import WorkstationWorkerList from './worker-list.vue'

defineOptions({ name: 'WorkstationForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 修改；detail - 详情
const isDetail = computed(() => formType.value === 'detail')
const activeTab = ref('machine')
const locationList = ref<MesWmWarehouseLocationRespVO[]>([]) // 库区下拉列表
const areaList = ref<MesWmWarehouseAreaRespVO[]>([]) // 库位下拉列表
const defaultData: Partial<MesMdWorkstationRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  address: undefined,
  workshopId: undefined,
  processId: undefined,
  warehouseId: undefined,
  locationId: undefined,
  areaId: undefined,
  status: CommonStatusEnum.ENABLE,
  remark: undefined
}
const formData = ref<Partial<MesMdWorkstationRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '工作站编码不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '工作站名称不能为空', trigger: 'blur' }],
  workshopId: [{ required: true, message: '所在车间不能为空', trigger: 'change' }],
  processId: [{ required: true, message: '所属工序不能为空', trigger: 'change' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>()

/** 查看条码 */
function handleBarcode() {
  barcodeDetailRef.value?.openByBusiness(
    formData.value.id!,
    BarcodeBizTypeEnum.WORKSTATION,
    formData.value.code,
    formData.value.name
  )
}

/** 生成工作站编码 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.MD_WORKSTATION_CODE)
}

/** 加载库区列表 */
async function loadLocationList(warehouseId?: number) {
  if (!warehouseId) {
    locationList.value = []
    return
  }
  locationList.value = await getSimpleWarehouseLocationList(warehouseId)
}

/** 加载库位列表 */
async function loadAreaList(locationId?: number) {
  if (!locationId) {
    areaList.value = []
    return
  }
  areaList.value = await getSimpleWarehouseAreaList(locationId)
}

/** 仓库选择变化：重置库区和库位 */
async function handleWarehouseSelectChange(item: MesWmWarehouseRespVO | undefined) {
  formData.value.locationId = undefined
  formData.value.areaId = undefined
  areaList.value = []
  await loadLocationList(item?.id)
}

/** 库区改变时，重置库位 */
async function handleLocationChange(locationId?: number) {
  formData.value.areaId = undefined
  await loadAreaList(locationId)
}

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  resetForm()
  if (!id) {
    return
  }
  // 修改时，设置数据
  formLoading.value = true
  try {
    formData.value = await getWorkstation(id)
    // 修改时会回显仓库和库区，所以需要加载对应的列表
    await loadLocationList(formData.value.warehouseId)
    await loadAreaList(formData.value.locationId)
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
    const data = formData.value as MesMdWorkstationSaveReqVO
    if (formType.value === 'create') {
      await createWorkstation(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateWorkstation(data)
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
  locationList.value = []
  areaList.value = []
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
      label-width="100px"
      v-loading="formLoading"
      :disabled="isDetail"
    >
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="工作站编码" prop="code">
            <ElInput v-model="formData.code" placeholder="请输入工作站编码">
              <template #append>
                <ElButton @click="generateCode"> 生成 </ElButton>
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="工作站名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入工作站名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="所在车间" prop="workshopId">
            <MdWorkshopSelect v-model="formData.workshopId" placeholder="请选择车间" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="工作站地点" prop="address">
            <ElInput v-model="formData.address" placeholder="请输入工作站地点" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="所属工序" prop="processId">
            <ProProcessSelect
              v-model="formData.processId"
              placeholder="请选择所属工序"
              clearable
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="仓库" prop="warehouseId">
            <WmWarehouseSelect
              v-model="formData.warehouseId"
              placeholder="请选择仓库"
              clearable
              @change="handleWarehouseSelectChange"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="库区" prop="locationId">
            <ElSelect
              v-model="formData.locationId"
              placeholder="请选择库区"
              clearable
              class="!w-1/1"
              :disabled="!formData.warehouseId"
              @change="handleLocationChange"
            >
              <ElOption
                v-for="location in locationList"
                :key="location.id"
                :label="location.name"
                :value="location.id"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="库位" prop="areaId">
            <ElSelect
              v-model="formData.areaId"
              placeholder="请选择库位"
              clearable
              class="!w-1/1"
              :disabled="!formData.locationId"
            >
              <ElOption
                v-for="area in areaList"
                :key="area.id"
                :label="area.name"
                :value="area.id"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="状态" prop="status">
            <ElRadioGroup v-model="formData.status">
              <ElRadio
                v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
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
    <!-- 编辑时显示子资源 Tab -->
    <ElTabs v-if="formType !== 'create'" v-model="activeTab" class="mt-10px">
      <ElTabPane label="设备资源" name="machine">
        <WorkstationMachineList :workstation-id="formData.id!" :formType="formType" />
      </ElTabPane>
      <ElTabPane label="工装夹具" name="tool">
        <WorkstationToolList :workstation-id="formData.id!" :formType="formType" />
      </ElTabPane>
      <ElTabPane label="人力资源" name="worker">
        <WorkstationWorkerList :workstation-id="formData.id!" :formType="formType" />
      </ElTabPane>
    </ElTabs>
    <template #footer>
      <ElButton v-if="isDetail && formData.id" type="primary" plain @click="handleBarcode">
        查看条码
      </ElButton>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading" v-if="!isDetail">
        确 定
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
  <!-- 条码详情弹窗（详情模式下展示） -->
  <BarcodeDetail ref="barcodeDetailRef" />
</template>
