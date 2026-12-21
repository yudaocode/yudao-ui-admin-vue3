<!-- 生产排产 - 工单排产对话框（表单布局与 WorkOrderForm 保持一致，全部 disabled） -->
<script lang="ts" setup>
import type { MesProRouteProcessRespVO } from '@/api/mes/pro/route/process'

import { getRouteProcessListByProduct } from '@/api/mes/pro/route/process'
import { finishWorkOrder, getWorkOrder } from '@/api/mes/pro/work-order'
import {
  DICT_TYPE,
  MesProWorkOrderSourceTypeEnum,
  MesProWorkOrderTypeEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { MdClientSelect } from '@/views/mes/md/client/components'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { MdVendorSelect } from '@/views/mes/md/vendor/components'

import ProTaskList from './task-list.vue'

defineOptions({ name: 'WorkOrderForm2' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = ref('')
const formLoading = ref(false)
const formType = ref('') // 表单的类型：detail - 详情；schedule - 排产
const isReadonly = computed(() => formType.value === 'detail')
const formData = ref<any>({})

const routeProcessList = ref<MesProRouteProcessRespVO[]>([])
const activeProcessStep = ref(0)
const currentRouteId = ref(0)

/** 打开表单 */
async function open(type: string, id: number) {
  dialogVisible.value = true
  formType.value = type
  title.value = { schedule: '生产排产', detail: '工单详情' }[type] || type
  formLoading.value = true
  formData.value = {}
  routeProcessList.value = []
  activeProcessStep.value = 0
  try {
    // 加载工单详情
    const data = await getWorkOrder(id)
    if (!data) {
      message.warning('记录不存在或已删除')
      dialogVisible.value = false
      return
    }
    formData.value = data
    // 加载工艺路线工序列表
    if (formData.value.productId) {
      await loadRouteProcesses(formData.value.productId)
    }
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 完成工单 */
async function handleFinish() {
  try {
    await message.confirm('确认要完成该工单吗？完成后工单下所有任务将标记为已完成。')
    formLoading.value = true
    await finishWorkOrder(formData.value.id!)
    message.success('工单已完成')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } catch {
  } finally {
    formLoading.value = false
  }
}

/** 加载工艺路线工序列表 */
async function loadRouteProcesses(productId: number) {
  try {
    const processes = await getRouteProcessListByProduct(productId)
    if (!processes || processes.length === 0) {
      message.warning('当前产品未配置工艺路线，请先在工艺路线中维护')
      return
    }
    currentRouteId.value = processes[0].routeId
    routeProcessList.value = processes.sort((a: any, b: any) => a.sort - b.sort)
  } catch (e) {
    console.warn('加载工艺路线工序失败', e)
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="960px">
    <el-form ref="formRef" :model="formData" label-width="120px" v-loading="formLoading">
      <el-row>
        <el-col :span="12">
          <el-form-item label="工单编码" prop="code">
            <el-input v-model="formData.code" disabled />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="工单名称" prop="name">
            <el-input v-model="formData.name" disabled />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="工单来源" prop="orderSourceType">
            <el-select v-model="formData.orderSourceType" class="!w-1/1" disabled>
              <el-option
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_PRO_WORK_ORDER_SOURCE_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8" v-if="formData.orderSourceType === MesProWorkOrderSourceTypeEnum.ORDER">
          <el-form-item label="来源单据编号" prop="orderSourceCode">
            <el-input v-model="formData.orderSourceCode" disabled />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="工单类型" prop="type">
            <el-select v-model="formData.type" class="!w-1/1" disabled>
              <el-option
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_PRO_WORK_ORDER_TYPE)"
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
          <el-form-item label="产品" prop="productId">
            <MdItemSelect v-model="formData.productId" disabled />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="规格型号" prop="productSpecification">
            <el-input v-model="formData.productSpecification" disabled />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="单位" prop="unitMeasureName">
            <el-input v-model="formData.unitMeasureName" disabled />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="工单数量" prop="quantity">
            <el-input-number
              v-model="formData.quantity"
              :min="0"
              :precision="2"
              class="!w-1/1"
              disabled
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="客户" prop="clientId">
            <MdClientSelect v-model="formData.clientId" disabled />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col
          :span="8"
          v-if="
            formData.type === MesProWorkOrderTypeEnum.OUTSOURCE ||
            formData.type === MesProWorkOrderTypeEnum.PURCHASE
          "
        >
          <el-form-item label="供应商" prop="vendorId">
            <MdVendorSelect v-model="formData.vendorId" disabled />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="批次号" prop="batchCode">
            <el-input v-model="formData.batchCode" disabled />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="需求日期" prop="requestDate">
            <el-date-picker
              v-model="formData.requestDate"
              type="date"
              value-format="x"
              class="!w-1/1"
              disabled
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="工单状态" prop="status">
            <DictTag :type="DICT_TYPE.MES_PRO_WORK_ORDER_STATUS" :value="formData.status" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="24">
          <el-form-item label="备注" prop="remark">
            <el-input type="textarea" v-model="formData.remark" disabled />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <!-- 工序步骤导航 -->
    <el-steps
      v-if="routeProcessList.length && formData.id"
      :active="activeProcessStep"
      align-center
      simple
      class="my-10px"
    >
      <el-step
        v-for="(rp, index) in routeProcessList"
        :key="rp.processId"
        :title="rp.processName"
        class="cursor-pointer"
        @click="activeProcessStep = index"
      />
    </el-steps>

    <!-- 当前工序的任务列表 -->
    <el-card
      v-for="(rp, index) in routeProcessList"
      v-show="activeProcessStep === index && formData.id"
      :key="rp.processId"
      shadow="never"
    >
      <ProTaskList
        :work-order-id="formData.id!"
        :route-id="currentRouteId"
        :process-id="rp.processId"
        :item-id="formData.productId!"
        :color-code="rp.colorCode"
        :disabled="isReadonly"
      />
    </el-card>
    <template #footer>
      <el-button
        v-if="formType === 'schedule'"
        @click="handleFinish"
        type="success"
        :disabled="formLoading"
        v-hasPermi="['mes:pro-work-order:update']"
      >
        完 成
      </el-button>
      <el-button @click="dialogVisible = false">关 闭</el-button>
    </template>
  </Dialog>
</template>
