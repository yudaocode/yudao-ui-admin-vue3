<!-- dataType：struct 结构体类型 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import { useVModel } from '@vueuse/core'

import { ThingModelFormRules } from '@/api/iot/thing-model'
import { isEmpty } from '@/utils'
import { IoTDataSpecsDataTypeEnum } from '@/utils/constants'

import ThingModelProperty from '../property.vue'

defineOptions({ name: 'ThingModelStructDataSpecs' })

const props = defineProps<{ modelValue: any }>()
const emit = defineEmits<{ 'update:modelValue': [value: any] }>()

const dataSpecsList = useVModel(props, 'modelValue', emit) as Ref<any[]>
const dialogVisible = ref(false)
const dialogTitle = ref('新增参数')
const formLoading = ref(false)
const structFormRef = ref<FormInstance>()
const formData = ref<any>({
  property: {
    dataType: IoTDataSpecsDataTypeEnum.INT,
    dataSpecs: {
      dataType: IoTDataSpecsDataTypeEnum.INT
    }
  }
})

/** 新增或编辑 struct 参数 */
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
      dataType: val.childDataType,
      dataSpecs: val.dataSpecs,
      dataSpecsList: val.dataSpecsList
    }
  }
}

/** 移除 struct 参数 */
function handleRemove(index: number) {
  dataSpecsList.value.splice(index, 1)
}

/** 添加或更新 struct 参数 */
async function submitForm() {
  const valid = await structFormRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }

  try {
    const data = unref(formData)
    // 构建数据对象
    const item = {
      identifier: data.identifier,
      name: data.name,
      description: data.description,
      dataType: IoTDataSpecsDataTypeEnum.STRUCT,
      childDataType: data.property.dataType,
      dataSpecs:
        !!data.property.dataSpecs && Object.keys(data.property.dataSpecs).length > 1
          ? data.property.dataSpecs
          : undefined,
      dataSpecsList: isEmpty(data.property.dataSpecsList) ? undefined : data.property.dataSpecsList
    }

    // 新增或修改同 identifier 的参数
    const existingIndex = dataSpecsList.value.findIndex(
      (spec) => spec.identifier === data.identifier
    )
    if (existingIndex > -1) {
      dataSpecsList.value[existingIndex] = item
    } else {
      dataSpecsList.value.push(item)
    }
  } finally {
    dialogVisible.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    property: {
      dataType: IoTDataSpecsDataTypeEnum.INT,
      dataSpecs: {
        dataType: IoTDataSpecsDataTypeEnum.INT
      }
    }
  }
  structFormRef.value?.resetFields()
}

/** 校验 struct 不能为空 */
const validateList: any = (_: any, __: any) => {
  if (isEmpty(dataSpecsList.value)) {
    return Promise.reject(new Error('struct 不能为空'))
  }
  return Promise.resolve()
}

/** 初始化 */
onMounted(async () => {
  await nextTick()
  // 预防 dataSpecsList 空指针
  isEmpty(dataSpecsList.value) && (dataSpecsList.value = [])
})
</script>

<template>
  <!-- struct 数据展示 -->
  <el-form-item
    :rules="[{ required: true, validator: validateList, trigger: 'change' }]"
    label="JSON 对象"
  >
    <div
      v-for="(item, index) in dataSpecsList"
      :key="index"
      class="w-1/1 struct-item flex justify-between px-10px mb-10px"
    >
      <span>参数名称：{{ item.name }}</span>
      <div class="btn">
        <el-button link type="primary" @click="handleForm(item)">编辑</el-button>
        <el-divider direction="vertical" />
        <el-button link type="danger" @click="handleRemove(index)">删除</el-button>
      </div>
    </div>
    <el-button link type="primary" @click="handleForm(null)">+新增参数</el-button>
  </el-form-item>

  <!-- struct 表单 -->
  <Dialog v-model="dialogVisible" :title="dialogTitle" append-to-body>
    <el-form
      ref="structFormRef"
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
      <ThingModelProperty v-model="formData.property" is-struct-data-specs />
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>

<style lang="scss" scoped>
.struct-item {
  background-color: #e4f2fd;
}
</style>
