<!-- 定时任务新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { AiAutomationSaveReqVO } from '@/api/ai/automation'

import { createAutomation, getAutomation, updateAutomation } from '@/api/ai/automation'
import { CronTab } from '@/components/cron-tab'
import { AiAutomationTargetTypeEnum, CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { AgentSelect } from '@/views/ai/agent/components'
import { ChannelSelect } from '@/views/ai/channel/components'
import { WorkflowSelect } from '@/views/ai/workflow/components'

defineOptions({ name: 'AiAutomationForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}定时任务`)
const formLoading = ref(false)
const defaultData: Partial<AiAutomationSaveReqVO> = {
  name: '',
  description: undefined,
  cronExpression: '0 0 9 * * ?',
  targetType: AiAutomationTargetTypeEnum.AGENT,
  targetId: undefined,
  inputPayload: undefined,
  notifyChannelId: undefined,
  status: CommonStatusEnum.ENABLE
}
const formData = ref<Partial<AiAutomationSaveReqVO>>({ ...defaultData })
const isAgent = computed(() => formData.value.targetType === AiAutomationTargetTypeEnum.AGENT)
const formRules = reactive<FormRules<AiAutomationSaveReqVO>>({
  name: [{ required: true, whitespace: true, message: '任务名称不能为空', trigger: 'blur' }],
  targetType: [{ required: true, message: '目标类型不能为空', trigger: 'change' }],
  targetId: [{ required: true, message: '目标不能为空', trigger: 'change' }],
  inputPayload: [
    {
      // Agent 必填；工作流可为空，填写时必须是 JSON 对象
      validator: (_rule, value: string | undefined, callback) => {
        const text = value?.trim()
        if (isAgent.value) {
          callback(text ? undefined : new Error('Agent 的触发输入不能为空'))
          return
        }
        if (!text) {
          callback()
          return
        }
        try {
          const parsed = JSON.parse(text)
          const valid = parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
          callback(valid ? undefined : new Error('工作流的触发输入必须是 JSON 对象'))
        } catch {
          callback(new Error('工作流的触发输入必须是 JSON 对象'))
        }
      },
      trigger: 'blur'
    }
  ],
  cronExpression: [
    { required: true, whitespace: true, message: 'Cron 表达式不能为空', trigger: 'blur' }
  ],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
let otherTargetId: number | undefined // 另一种执行对象已选的目标编号，切回时恢复

/** 打开表单 */
async function open(id?: number) {
  resetForm()
  dialogVisible.value = true
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getAutomation(id)
    // 任务已删除或不属于当前用户时，接口返回空
    if (!data) {
      message.error('定时任务不存在')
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
}

/** 切换执行对象：保留触发输入；Agent 和工作流的编号互不通用，暂存当前目标，切回时恢复 */
function handleTargetTypeChange() {
  const targetId = formData.value.targetId
  formData.value.targetId = otherTargetId
  otherTargetId = targetId
  nextTick(() => formRef.value?.clearValidate(['targetId', 'inputPayload']))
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
    const data = formData.value as AiAutomationSaveReqVO
    if (data.id) {
      await updateAutomation(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createAutomation(data)
      message.success(t('common.createSuccess'))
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
  otherTargetId = undefined
  formRef.value?.clearValidate()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="800">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="120px"
    >
      <el-form-item label="任务名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入任务名称" maxlength="128" />
      </el-form-item>
      <el-form-item label="任务描述" prop="description">
        <el-input v-model="formData.description" placeholder="请输入任务描述" maxlength="512" />
      </el-form-item>
      <el-form-item label="执行对象" prop="targetType">
        <el-radio-group v-model="formData.targetType" @change="handleTargetTypeChange">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_AUTOMATION_TARGET_TYPE)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item :label="isAgent ? 'Agent' : '工作流'" prop="targetId">
        <AgentSelect v-if="isAgent" v-model="formData.targetId" :admin="false" />
        <WorkflowSelect v-else v-model="formData.targetId" />
      </el-form-item>
      <el-form-item label="输入内容" prop="inputPayload">
        <el-input
          v-model="formData.inputPayload"
          type="textarea"
          :rows="4"
          maxlength="10000"
          :placeholder="
            isAgent
              ? '请输入每次执行时发送给 Agent 的消息'
              : '请输入开始节点的参数，JSON 对象，例如：{&quot;city&quot;: &quot;杭州&quot;}'
          "
        />
      </el-form-item>
      <el-form-item label="CRON 表达式" prop="cronExpression">
        <CronTab v-model="formData.cronExpression" />
      </el-form-item>
      <el-form-item label="推送渠道" prop="notifyChannelId">
        <ChannelSelect
          v-model="formData.notifyChannelId"
          placeholder="请选择推送渠道，不选时不推送"
          clearable
        />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_AUTOMATION_STATUS)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
