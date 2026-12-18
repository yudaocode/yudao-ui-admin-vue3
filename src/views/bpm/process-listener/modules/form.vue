<!-- 流程监听器新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { BpmProcessListenerSaveReqVO } from '@/api/bpm/process-listener'

import {
  createProcessListener,
  getProcessListener,
  updateProcessListener
} from '@/api/bpm/process-listener'
import {
  DICT_TYPE,
  BPM_PROCESS_LISTENER_EXECUTION_EVENT_OPTIONS,
  BPM_PROCESS_LISTENER_TASK_EVENT_OPTIONS,
  CommonStatusEnum
} from '@/utils/constants'
import { getIntDictOptions, getStringDictOptions } from '@/utils/dict'

defineOptions({ name: 'ProcessListenerForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}流程监听器`)
const formLoading = ref(false)
const defaultData: Partial<BpmProcessListenerSaveReqVO> = {
  id: undefined,
  name: undefined,
  type: undefined,
  status: CommonStatusEnum.ENABLE,
  event: undefined,
  valueType: undefined,
  value: undefined
}
const formData = ref<Partial<BpmProcessListenerSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<BpmProcessListenerSaveReqVO>>({
  name: [{ required: true, message: '名字不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '类型不能为空', trigger: 'change' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }],
  event: [{ required: true, message: '监听事件不能为空', trigger: 'blur' }],
  valueType: [{ required: true, message: '值类型不能为空', trigger: 'change' }],
  value: [{ required: true, message: '值不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

const eventOptions = computed(() =>
  formData.value.type === 'execution'
    ? BPM_PROCESS_LISTENER_EXECUTION_EVENT_OPTIONS
    : BPM_PROCESS_LISTENER_TASK_EVENT_OPTIONS
) // 当前类型可选的监听事件

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getProcessListener(id)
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
    const data = formData.value as BpmProcessListenerSaveReqVO
    if (!formData.value.id) {
      await createProcessListener(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateProcessListener(data)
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
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <el-form-item label="名字" prop="name">
        <el-input v-model="formData.name" placeholder="请输入名字" />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="类型" prop="type">
        <el-select
          v-model="formData.type"
          placeholder="请选择类型"
          @change="formData.event = undefined"
        >
          <el-option
            v-for="dict in getStringDictOptions(DICT_TYPE.BPM_PROCESS_LISTENER_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="事件" prop="event">
        <el-select v-model="formData.event" placeholder="请选择事件">
          <el-option
            v-for="event in eventOptions"
            :label="event.label"
            :value="event.value"
            :key="event.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="值类型" prop="valueType">
        <el-select v-model="formData.valueType" placeholder="请选择值类型">
          <el-option
            v-for="dict in getStringDictOptions(DICT_TYPE.BPM_PROCESS_LISTENER_VALUE_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="类路径" prop="value" v-if="formData.type == 'class'">
        <el-input v-model="formData.value" placeholder="请输入类路径" />
      </el-form-item>
      <el-form-item label="表达式" prop="value" v-else>
        <el-input v-model="formData.value" placeholder="请输入表达式" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
