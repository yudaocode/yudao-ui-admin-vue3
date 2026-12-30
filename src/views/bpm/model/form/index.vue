<!-- 流程模型新增和编辑页 -->
<script lang="ts" setup>
import type { BpmCategoryRespVO } from '@/api/bpm/category'
import type { BpmFormRespVO } from '@/api/bpm/form'
import type { DeptSimpleRespVO } from '@/api/system/dept'
import type { UserSimpleRespVO } from '@/api/system/user'

import { useRoute, useRouter } from 'vue-router'

import { getSimpleCategoryList } from '@/api/bpm/category'
import { getProcessDefinition } from '@/api/bpm/definition'
import { getSimpleFormList } from '@/api/bpm/form'
import { createModel, deployModel, getModel, updateModel } from '@/api/bpm/model'
import { getSimpleDeptList } from '@/api/system/dept'
import { buildStatusOptions } from '@/utils/format'
import { getSimpleUserList } from '@/api/system/user'
import { useTagsView } from '@/hooks/web/useTagsView'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { getCurrentUserId } from '@/utils/auth'
import { BpmAutoApproveType, BpmModelFormType, BpmModelType } from '@/utils/constants'

import BasicInfo from './modules/basic-info.vue'
import ExtraSettings from './modules/extra-setting.vue'
import FormDesign from './modules/form-design.vue'
import ProcessDesign from './modules/process-design.vue'

const router = useRouter()
const { delView } = useTagsViewStore()
const tagsView = useTagsView()
const route = useRoute()
const message = useMessage()

const basicInfoRef = ref<InstanceType<typeof BasicInfo>>()
const formDesignRef = ref<InstanceType<typeof FormDesign>>()
const processDesignRef = ref<InstanceType<typeof ProcessDesign>>()
const extraSettingsRef = ref<InstanceType<typeof ExtraSettings>>()

const currentStep = ref(-1) // 当前步骤，-1 表示数据初始化完成前全部不展示
const steps = [
  { title: '基本信息', validator: validateBasic },
  { title: '表单设计', validator: validateForm },
  { title: '流程设计', validator: validateProcess },
  { title: '更多设置', validator: null }
]
const formData: any = ref({
  id: undefined,
  name: '',
  key: '',
  category: undefined,
  icon: undefined,
  description: '',
  type: BpmModelType.BPMN,
  formType: BpmModelFormType.NORMAL,
  formId: '',
  formCustomCreatePath: '',
  formCustomViewPath: '',
  visible: true,
  startUserType: undefined,
  startUserIds: [],
  startDeptIds: [],
  managerUserIds: [],
  allowCancelRunningProcess: true,
  processIdRule: {
    enable: false,
    prefix: '',
    infix: '',
    postfix: '',
    length: 5
  },
  autoApprovalType: BpmAutoApproveType.NONE,
  titleSetting: {
    enable: false,
    title: ''
  },
  summarySetting: {
    enable: false,
    summary: []
  },
  allowWithdrawTask: false,
  printTemplateSetting: {
    enable: false
  }
})

const processData = ref<any>() // 流程数据：BPMN XML 或 Simple 模型
provide('processData', processData)
provide('modelData', formData)
const formList = ref<BpmFormRespVO[]>([])
const categoryList = ref<BpmCategoryRespVO[]>([])
const userList = ref<UserSimpleRespVO[]>([])
const deptList = ref<DeptSimpleRespVO[]>([])
const actionType = route.params.type as string // 打开场景：definition 恢复、update 修改、copy 复制，其余为新增
const saveLoading = ref(false)
const deployLoading = ref(false)

/** 基本信息校验 */
async function validateBasic() {
  if (!(await basicInfoRef.value?.validate())) {
    throw new Error('请完善基本信息')
  }
}

/** 表单设计校验 */
async function validateForm() {
  if (!(await formDesignRef.value?.validate())) {
    throw new Error('请完善自定义表单信息')
  }
}

/** 流程设计校验，设计器只在第三步挂载，未挂载时检查已有的流程数据 */
async function validateProcess() {
  if (processDesignRef.value) {
    await processDesignRef.value.validate()
    return
  }
  if (!processData.value) {
    throw new Error('请设计流程')
  }
}

/** 初始化数据 */
async function initData() {
  if (actionType === 'definition') {
    // 情况一：流程定义场景（恢复）
    const definitionId = route.params.id as string
    const data = await getProcessDefinition(definitionId)
    if (!data) {
      message.error('流程定义不存在')
      handleBack()
      return
    }
    // 将 definition => model，最终赋值：modelType => type、modelId => id
    // 流程定义可能没有关联模型，此时 id 保留 undefined
    const { modelType, modelId, ...definitionData } = data
    if (definitionData.simpleModel) {
      definitionData.simpleModel = JSON.parse(definitionData.simpleModel)
    }
    formData.value = { ...definitionData, type: modelType, id: modelId }
    formData.value.startUserType =
      formData.value.startUserIds?.length > 0 ? 1 : formData.value?.startDeptIds?.length > 0 ? 2 : 0
  } else if (['update', 'copy'].includes(actionType)) {
    // 情况二：修改场景/复制场景
    const modelId = route.params.id as string
    formData.value = await getModel(modelId)
    formData.value.startUserType =
      formData.value.startUserIds?.length > 0 ? 1 : formData.value?.startDeptIds?.length > 0 ? 2 : 0

    // 特殊：复制场景
    if (route.params.type === 'copy') {
      delete formData.value.id
      if (formData.value.bpmnXml) {
        formData.value.bpmnXml = formData.value.bpmnXml.replaceAll(
          formData.value.name,
          formData.value.name + '副本'
        )
        formData.value.bpmnXml = formData.value.bpmnXml.replaceAll(
          formData.value.key,
          formData.value.key + '_copy'
        )
      }
      formData.value.name += '副本'
      formData.value.key += '_copy'
      tagsView.setTitle('复制流程')
    }
  } else {
    // 情况三：新增场景
    formData.value.startUserType = 0 // 全体
    formData.value.managerUserIds.push(getCurrentUserId())
  }

  // 获取表单列表
  formList.value = buildStatusOptions(await getSimpleFormList())
  // 获取分类列表
  categoryList.value = buildStatusOptions(await getSimpleCategoryList())
  // 获取用户列表
  userList.value = await getSimpleUserList()
  // 获取部门列表
  deptList.value = await getSimpleDeptList()

  // 最终，设置 currentStep 切换到第一步
  currentStep.value = 0

  // 兼容，以前未配置更多设置的流程
  extraSettingsRef.value?.initData()
}

/** 校验所有步骤数据是否完整 */
async function validateAllSteps() {
  try {
    // 基本信息校验
    try {
      await validateBasic()
    } catch (error) {
      currentStep.value = 0
      throw new Error('请完善基本信息')
    }

    // 表单设计校验
    try {
      await validateForm()
    } catch (error) {
      currentStep.value = 1
      throw new Error('请完善自定义表单信息')
    }

    // 流程设计校验
    try {
      await validateProcess()
    } catch (error) {
      currentStep.value = 2
      throw new Error('请设计流程')
    }

    return true
  } catch (error) {
    throw error
  }
}

/** 校验所有步骤，未通过时提示原因并返回 false */
async function checkAllSteps() {
  try {
    await validateAllSteps()
    return true
  } catch (error) {
    message.warning(error instanceof Error ? error.message : '请完善所有步骤的必填信息')
    return false
  }
}

/** 保存流程模型 */
async function handleSave() {
  if (saveLoading.value) {
    return
  }
  saveLoading.value = true
  try {
    // 保存前校验所有步骤的数据
    if (!(await checkAllSteps())) {
      return
    }

    // 更新表单数据
    const modelData = {
      ...formData.value
    }

    if (actionType === 'definition') {
      // 情况一：流程定义场景（恢复）
      await updateModel(modelData)
      // 提示成功
      message.success('恢复成功，可点击【发布】按钮，进行发布模型')
    } else if (actionType === 'update') {
      // 修改场景
      await updateModel(modelData)
      // 提示成功
      message.success('修改成功，可点击【发布】按钮，进行发布模型')
    } else if (actionType === 'copy') {
      // 情况三：复制场景
      formData.value.id = await createModel(modelData)
      // 提示成功
      message.success('复制成功，可点击【发布】按钮，进行发布模型')
    } else {
      // 情况四：新增场景
      formData.value.id = await createModel(modelData)
      // 提示成功
      message.success('新建成功，可点击【发布】按钮，进行发布模型')
    }

    // 返回列表页（排除更新的情况）
    if (actionType !== 'update') {
      await router.push({ name: 'BpmModel' })
    }
  } finally {
    saveLoading.value = false
  }
}

/** 发布流程模型 */
async function handleDeploy() {
  if (deployLoading.value) {
    return
  }
  // 修改场景下直接发布，新增场景下需要先确认
  if (!formData.value.id) {
    try {
      await message.confirm('是否确认发布该流程？')
    } catch {
      return
    }
  }
  deployLoading.value = true
  try {
    // 校验所有步骤
    if (!(await checkAllSteps())) {
      return
    }

    // 更新表单数据
    const modelData = {
      ...formData.value
    }

    // 先保存所有数据
    if (formData.value.id) {
      await updateModel(modelData)
    } else {
      formData.value.id = await createModel(modelData)
    }

    // 发布
    await deployModel(formData.value.id)
    message.success('发布成功')
    // 返回列表页
    await router.push({ name: 'BpmModel' })
  } finally {
    deployLoading.value = false
  }
}

/** 步骤切换处理 */
async function handleStepClick(index: number) {
  // 数据初始化完成前（含失败）不能切换步骤
  if (currentStep.value < 0) {
    return
  }
  try {
    // 只校验当前步骤，其余步骤在保存时统一校验
    if (index !== currentStep.value) {
      await steps[currentStep.value]?.validator?.()
    }

    // 切换步骤
    currentStep.value = index
  } catch (error) {
    console.error('步骤切换失败:', error)
    message.warning('请先完善当前步骤必填信息')
  }
}

/** 返回列表页 */
function handleBack() {
  // 先删除当前页签
  delView(unref(router.currentRoute))
  // 跳转到列表页
  router.push({ name: 'BpmModel' })
}

watch(
  async () => formData.value.type,
  () => {
    if (formData.value.type === BpmModelType.BPMN) {
      processData.value = formData.value.bpmnXml
    } else if (formData.value.type === BpmModelType.SIMPLE) {
      processData.value = formData.value.simpleModel
    }
  },
  {
    immediate: true
  }
)

/** 初始化 */
onMounted(initData)

/** 卸载 */
onBeforeUnmount(() => {
  // 清理所有的引用
  basicInfoRef.value = undefined
  formDesignRef.value = undefined
  processDesignRef.value = undefined
})
</script>

<template>
  <ContentWrap>
    <div class="mx-auto">
      <!-- 头部导航栏 -->
      <div
        class="absolute top-0 left-0 right-0 h-50px bg-white border-bottom z-10 flex items-center px-20px"
      >
        <!-- 左侧标题 -->
        <div class="w-200px flex items-center overflow-hidden">
          <Icon icon="ep:arrow-left" class="cursor-pointer flex-shrink-0" @click="handleBack" />
          <span class="ml-10px text-16px truncate" :title="formData.name || '创建流程'">
            {{ formData.name || '创建流程' }}
          </span>
        </div>

        <!-- 步骤条 -->
        <div class="flex-1 flex items-center justify-center h-full">
          <div class="w-400px flex items-center justify-between h-full">
            <div
              v-for="(step, index) in steps"
              :key="index"
              class="flex items-center cursor-pointer mx-15px relative h-full"
              :class="[
                currentStep === index
                  ? 'text-[#3473ff] border-[#3473ff] border-b-2 border-b-solid'
                  : 'text-gray-500'
              ]"
              @click="handleStepClick(index)"
            >
              <div
                class="w-28px h-28px rounded-full flex items-center justify-center mr-8px border-2 border-solid text-15px"
                :class="[
                  currentStep === index
                    ? 'bg-[#3473ff] text-white border-[#3473ff]'
                    : 'border-gray-300 bg-white text-gray-500'
                ]"
              >
                {{ index + 1 }}
              </div>
              <span class="text-16px font-bold whitespace-nowrap">{{ step.title }}</span>
            </div>
          </div>
        </div>

        <!-- 右侧按钮 -->
        <div class="w-200px flex items-center justify-end gap-2">
          <ElButton
            v-if="actionType === 'update'"
            type="success"
            :loading="deployLoading"
            :disabled="currentStep < 0"
            @click="handleDeploy"
          >
            发 布
          </ElButton>
          <ElButton
            type="primary"
            :loading="saveLoading"
            :disabled="currentStep < 0"
            @click="handleSave"
          >
            <span v-if="actionType === 'definition'">恢 复</span>
            <span v-else>保 存</span>
          </ElButton>
        </div>
      </div>

      <!-- 主体内容 -->
      <div class="mt-50px">
        <!-- 第一、二步在数据初始化后常驻挂载，保存时没打开过的步骤也能校验 -->
        <template v-if="currentStep >= 0">
          <!-- 第一步：基本信息 -->
          <div v-show="currentStep === 0" class="mx-auto w-560px">
            <BasicInfo
              v-model="formData"
              :categoryList="categoryList"
              :userList="userList"
              :deptList="deptList"
              ref="basicInfoRef"
            />
          </div>

          <!-- 第二步：表单设计 -->
          <div v-show="currentStep === 1" class="mx-auto w-560px">
            <FormDesign v-model="formData" :formList="formList" ref="formDesignRef" />
          </div>
        </template>

        <!-- 第三步：流程设计 -->
        <ProcessDesign v-if="currentStep === 2" v-model="formData" ref="processDesignRef" />

        <!-- 第四步：更多设置 -->
        <div v-show="currentStep === 3" class="mx-auto w-700px">
          <ExtraSettings ref="extraSettingsRef" v-model="formData" />
        </div>
      </div>
    </div>
  </ContentWrap>
</template>

<style lang="scss" scoped>
.border-bottom {
  border-bottom: 1px solid #dcdfe6;
}

.text-primary {
  color: #3473ff;
}

.bg-primary {
  background-color: #3473ff;
}

.border-primary {
  border-color: #3473ff;
}
</style>
