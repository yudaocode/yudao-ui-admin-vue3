<!-- 产品的物模型表单 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { IotProductRespVO } from '@/api/iot/product/product'
import type {
  IotThingModelSaveReqVO,
  ThingModelEvent as IotThingModelEvent,
  ThingModelParam as IotThingModelParam,
  ThingModelProperty as IotThingModelProperty,
  ThingModelService as IotThingModelService
} from '@/api/iot/thing-model'

import { cloneDeep, isEmpty } from '@/utils'

import {
  ThingModelFormRules,
  createThingModel,
  getThingModel,
  updateThingModel
} from '@/api/iot/thing-model'
import { DICT_TYPE, IoTDataSpecsDataTypeEnum, IoTThingModelTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { IOT_PROVIDE_KEY } from '@/views/iot/utils'

import ThingModelEvent from './event.vue'
import ThingModelProperty from './property.vue'
import ThingModelService from './service.vue'

defineOptions({ name: 'IoTThingModelForm' })
const emit = defineEmits<{ success: [] }>()

/** 物模型表单数据：新增时功能名称、标识符等尚未填写，产品信息在提交时补全 */
interface ThingModelFormData extends Partial<IotThingModelSaveReqVO> {
  dataType?: string // 数据类型，与所选功能的 dataType 一致；随提交发送，后端忽略该顶层字段
}

const product = inject<Ref<IotProductRespVO>>(IOT_PROVIDE_KEY.PRODUCT) // 注入产品信息

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}物模型`)
const formLoading = ref(false)
const formData = ref<ThingModelFormData>(buildDefaultData())
const formRef = ref<FormInstance>()

/** 构建表单默认值，含嵌套对象，每次返回新对象 */
function buildDefaultData(): ThingModelFormData {
  return {
    type: IoTThingModelTypeEnum.PROPERTY,
    dataType: IoTDataSpecsDataTypeEnum.INT,
    property: {
      dataType: IoTDataSpecsDataTypeEnum.INT,
      dataSpecs: {
        dataType: IoTDataSpecsDataTypeEnum.INT
      }
    } as IotThingModelProperty,
    service: {} as IotThingModelService,
    event: {} as IotThingModelEvent
  }
}

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getThingModel(id)
      // 情况一：属性初始化
      if (isEmpty(formData.value.property)) {
        formData.value.dataType = IoTDataSpecsDataTypeEnum.INT
        formData.value.property = {
          dataType: IoTDataSpecsDataTypeEnum.INT,
          dataSpecs: {
            dataType: IoTDataSpecsDataTypeEnum.INT
          }
        } as IotThingModelProperty
      }
      // 情况二：服务初始化
      if (isEmpty(formData.value.service)) {
        formData.value.service = {
          inputParams: [] as IotThingModelParam[],
          outputParams: [] as IotThingModelParam[]
        } as IotThingModelService
      } else {
        formData.value.service!.inputParams ??= []
        formData.value.service!.outputParams ??= []
      }
      // 情况三：事件初始化
      if (isEmpty(formData.value.event)) {
        formData.value.event = { outputParams: [] as IotThingModelParam[] } as IotThingModelEvent
      } else {
        formData.value.event!.outputParams ??= []
      }
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
}

/** 关闭表单 */
function close() {
  dialogVisible.value = false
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
    const data = cloneDeep(formData.value) as IotThingModelSaveReqVO // 表单校验已保证功能名称、标识符
    // 信息补全
    data.productId = product!.value.id
    data.productKey = product!.value.productKey
    fillExtraAttributes(data)
    // 提交请求
    if (!formData.value.id) {
      await createThingModel(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateThingModel(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 填写额外的属性（处理不同类型的情况） */
function fillExtraAttributes(data: any) {
  // 属性
  if (data.type === IoTThingModelTypeEnum.PROPERTY) {
    removeDataSpecs(data.property)
    data.dataType = data.property.dataType
    data.property.identifier = data.identifier
    data.property.name = data.name
    delete data.service
    delete data.event
  }
  // 服务
  if (data.type === IoTThingModelTypeEnum.SERVICE) {
    removeDataSpecs(data.service)
    data.dataType = data.service.dataType
    data.service.identifier = data.identifier
    data.service.name = data.name
    delete data.property
    delete data.event
  }
  // 事件
  if (data.type === IoTThingModelTypeEnum.EVENT) {
    removeDataSpecs(data.event)
    data.dataType = data.event.dataType
    data.event.identifier = data.identifier
    data.event.name = data.name
    delete data.property
    delete data.service
  }
}

/** 处理 dataSpecs 为空的情况 */
function removeDataSpecs(val: any) {
  if (isEmpty(val.dataSpecs)) {
    delete val.dataSpecs
  }
  if (isEmpty(val.dataSpecsList)) {
    delete val.dataSpecsList
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = buildDefaultData()
  formRef.value?.resetFields()
}

defineExpose({ open, close })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="ThingModelFormRules"
      label-width="100px"
    >
      <el-form-item label="功能类型" prop="type">
        <el-radio-group v-model="formData.type">
          <el-radio-button
            v-for="dict in getIntDictOptions(DICT_TYPE.IOT_THING_MODEL_TYPE)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio-button>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="功能名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入功能名称" />
      </el-form-item>
      <el-form-item label="标识符" prop="identifier">
        <el-input v-model="formData.identifier" placeholder="请输入标识符" />
      </el-form-item>
      <!-- 属性配置 -->
      <ThingModelProperty
        v-if="formData.type === IoTThingModelTypeEnum.PROPERTY"
        v-model="formData.property"
      />
      <!-- 服务配置 -->
      <ThingModelService
        v-if="formData.type === IoTThingModelTypeEnum.SERVICE"
        v-model="formData.service"
      />
      <!-- 事件配置 -->
      <ThingModelEvent
        v-if="formData.type === IoTThingModelTypeEnum.EVENT"
        v-model="formData.event"
      />
      <el-form-item label="描述" prop="description">
        <el-input
          v-model="formData.description"
          :maxlength="200"
          :rows="3"
          placeholder="请输入属性描述"
          type="textarea"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
