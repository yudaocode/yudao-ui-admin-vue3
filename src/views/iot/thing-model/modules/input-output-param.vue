<!-- 产品的物模型表单（event、service 项里的参数） -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import { useVModel } from '@vueuse/core'

import { ThingModelFormRules } from '@/api/iot/thing-model'
import { isEmpty } from '@/utils'
import { IoTDataSpecsDataTypeEnum } from '@/utils/constants'

import ThingModelProperty from './property.vue'

defineOptions({ name: 'ThingModelInputOutputParam' })

const props = defineProps<{ modelValue: any; direction: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: any] }>()

const thingModelParams = useVModel(props, 'modelValue', emit) as Ref<any[]>
const dialogVisible = ref(false)
const formLoading = ref(false)
const paramFormRef = ref<FormInstance>()
const formData = ref<any>({
  dataType: IoTDataSpecsDataTypeEnum.INT,
  property: {
    dataType: IoTDataSpecsDataTypeEnum.INT,
    dataSpecs: {
      dataType: IoTDataSpecsDataTypeEnum.INT
    }
  }
})

/** 新增或编辑参数 */
function handleForm(val: any) {
  dialogVisible.value = true
  resetForm()
  if (isEmpty(val)) {
    return
  }
  // 编辑时回显数据
  formData.value = {
    identifier: val.identifier,
    name: val.name,
    description: val.description,
    property: {
      dataType: val.dataType,
      dataSpecs: val.dataSpecs,
      dataSpecsList: val.dataSpecsList
    }
  }
}

/** 移除参数 */
function handleRemove(index: number) {
  thingModelParams.value.splice(index, 1)
}

/** 添加或更新参数 */
async function submitForm() {
  // 初始化参数列表
  if (isEmpty(thingModelParams.value)) {
    thingModelParams.value = []
  }
  // 校验参数
  const valid = await paramFormRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  try {
    // 构建数据对象
    const data = unref(formData)
    const item = {
      identifier: data.identifier,
      name: data.name,
      description: data.description,
      dataType: data.property.dataType,
      paraOrder: 0, // TODO @puhui999: 先写死默认看看后续
      direction: props.direction,
      dataSpecs:
        !!data.property.dataSpecs && Object.keys(data.property.dataSpecs).length > 1
          ? data.property.dataSpecs
          : undefined,
      dataSpecsList: isEmpty(data.property.dataSpecsList) ? undefined : data.property.dataSpecsList
    }

    // 新增或修改同 identifier 的参数
    const existingIndex = thingModelParams.value.findIndex(
      (spec) => spec.identifier === data.identifier
    )
    if (existingIndex > -1) {
      thingModelParams.value[existingIndex] = item
    } else {
      thingModelParams.value.push(item)
    }
  } finally {
    dialogVisible.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    dataType: IoTDataSpecsDataTypeEnum.INT,
    property: {
      dataType: IoTDataSpecsDataTypeEnum.INT,
      dataSpecs: {
        dataType: IoTDataSpecsDataTypeEnum.INT
      }
    }
  }
  paramFormRef.value?.resetFields()
}
</script>

<template>
  <div
    v-for="(item, index) in thingModelParams"
    :key="index"
    class="w-1/1 param-item flex justify-between px-10px mb-10px"
  >
    <span>参数名称：{{ item.name }}</span>
    <div class="btn">
      <el-button link type="primary" @click="handleForm(item)">编辑</el-button>
      <el-divider direction="vertical" />
      <el-button link type="danger" @click="handleRemove(index)">删除</el-button>
    </div>
  </div>
  <el-button link type="primary" @click="handleForm(null)">+新增参数</el-button>

  <!-- param 表单 -->
  <Dialog v-model="dialogVisible" title="新增参数" append-to-body>
    <el-form
      ref="paramFormRef"
      v-loading="formLoading"
      :model="formData"
      :rules="ThingModelFormRules"
      label-width="100px"
    >
      <el-form-item label="参数名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入功能名称" />
      </el-form-item>
      <el-form-item label="标识符" prop="identifier">
        <el-input v-model="formData.identifier" placeholder="请输入标识符" />
      </el-form-item>
      <!-- 属性配置 -->
      <ThingModelProperty v-model="formData.property" is-params />
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>

<style lang="scss" scoped>
.param-item {
  background-color: #e4f2fd;
}
</style>
