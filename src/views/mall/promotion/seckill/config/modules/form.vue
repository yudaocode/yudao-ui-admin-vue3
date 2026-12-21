<!-- 秒杀时段新增和编辑表单 -->
<script setup lang="ts">
import type { SeckillConfigSaveReqVO } from '@/api/mall/promotion/seckill/seckill-config'
import type { FormInstance } from 'element-plus'

import {
  createSeckillConfig,
  getSeckillConfig,
  updateSeckillConfig
} from '@/api/mall/promotion/seckill/seckill-config'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'SeckillConfigForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}秒杀时段`)
const formLoading = ref(false)
const formData = ref<Partial<SeckillConfigSaveReqVO>>({
  id: undefined as number | undefined,
  name: undefined as string | undefined,
  startTime: undefined as string | undefined,
  endTime: undefined as string | undefined,
  sliderPicUrls: undefined as string[] | undefined,
  status: undefined as number | undefined
})
const formRules = reactive({
  name: [{ required: true, message: '秒杀时段名称不能为空', trigger: 'blur' }],
  startTime: [{ required: true, message: '开始时间点不能为空', trigger: 'blur' }],
  endTime: [{ required: true, message: '结束时间点不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '活动状态不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const sliderPicUrls = computed({
  get: () => formData.value.sliderPicUrls || [],
  set: (val: string[]) => {
    formData.value.sliderPicUrls = val
  }
}) // 秒杀轮播图：空值按空数组交给上传组件

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getSeckillConfig(id)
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
    const data = formData.value as SeckillConfigSaveReqVO
    if (!formData.value.id) {
      await createSeckillConfig(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateSeckillConfig(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    name: undefined,
    startTime: undefined,
    endTime: undefined,
    sliderPicUrls: [],
    status: CommonStatusEnum.ENABLE
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
    >
      <ElFormItem label="秒杀时段名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入秒杀时段名称" />
      </ElFormItem>
      <ElFormItem label="开始时间点" prop="startTime">
        <ElTimePicker
          v-model="formData.startTime"
          value-format="HH:mm:ss"
          placeholder="选择开始时间点"
        />
      </ElFormItem>
      <ElFormItem label="结束时间点" prop="endTime">
        <ElTimePicker
          v-model="formData.endTime"
          value-format="HH:mm:ss"
          placeholder="选择结束时间点"
        />
      </ElFormItem>
      <ElFormItem label="秒杀轮播图" prop="sliderPicUrls">
        <ImageUpload multiple v-model="sliderPicUrls" placeholder="请输入秒杀轮播图" />
      </ElFormItem>
      <ElFormItem label="活动状态" prop="status">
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
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
