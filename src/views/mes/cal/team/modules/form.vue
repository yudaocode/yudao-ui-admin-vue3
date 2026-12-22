<!-- 班组新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesCalTeamRespVO, MesCalTeamSaveReqVO } from '@/api/mes/cal/team'

import { createTeam, getTeam, updateTeam } from '@/api/mes/cal/team'
import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { DICT_TYPE, MesAutoCodeRuleCode } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

import CalTeamMemberList from './member-list.vue'

defineOptions({ name: 'CalTeamForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 修改；detail - 详情
const isDetail = computed(() => formType.value === 'detail')
const title = computed(() => {
  const titles: Record<string, string> = {
    create: '新增班组',
    update: '编辑班组',
    detail: '班组详情'
  }
  return titles[formType.value] || formType.value
})
const formLoading = ref(false)
const activeTab = ref('member')
const defaultData: Partial<MesCalTeamRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  calendarType: undefined,
  remark: undefined
}
const formData = ref<Partial<MesCalTeamRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [
    { required: true, message: '班组编码不能为空', trigger: 'blur' },
    { max: 64, message: '班组编码不能超过 64 个字符', trigger: 'blur' }
  ],
  name: [
    { required: true, message: '班组名称不能为空', trigger: 'blur' },
    { max: 100, message: '班组名称不能超过 100 个字符', trigger: 'blur' }
  ],
  calendarType: [{ required: true, message: '班组类型不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 生成班组编码 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.CAL_TEAM_CODE)
}

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  // 修改/详情时，设置数据
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getTeam(id)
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
    const data = formData.value as MesCalTeamSaveReqVO
    if (formType.value === 'create') {
      await createTeam(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateTeam(data)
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
  <Dialog :title="title" v-model="dialogVisible" width="960px">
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
          <ElFormItem label="班组编码" prop="code">
            <ElInput v-model="formData.code" placeholder="请输入班组编码" :maxlength="64">
              <template #append>
                <ElButton @click="generateCode">生成</ElButton>
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="班组名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入班组名称" :maxlength="100" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="班组类型" prop="calendarType">
            <ElSelect v-model="formData.calendarType" placeholder="请选择班组类型" class="!w-1/1">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_CAL_CALENDAR_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput
              v-model="formData.remark"
              type="textarea"
              placeholder="请输入备注"
              :maxlength="250"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <!-- 编辑/查看时显示成员管理 Tab -->
    <ElTabs v-if="formType === 'update' || isDetail" v-model="activeTab" class="mt-10px">
      <ElTabPane label="班组成员" name="member">
        <CalTeamMemberList :team-id="formData.id!" :form-type="formType" />
      </ElTabPane>
    </ElTabs>
    <template #footer>
      <ElButton v-if="!isDetail" @click="submitForm" type="primary" :disabled="formLoading">
        确 定
      </ElButton>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
