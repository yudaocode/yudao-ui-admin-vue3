<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { PmsIterationSaveReqVO } from '@/api/pms/pm/iteration'
import type { PmsProjectMemberRespVO } from '@/api/pms/pm/project/member'

import { createIteration, getIteration, updateIteration } from '@/api/pms/pm/iteration'
import { getProjectMemberList } from '@/api/pms/pm/project/member'

defineOptions({ name: 'PmsIterationForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新建'}迭代`)
const formLoading = ref(false)
const projectId = ref(0)
const memberList = ref<PmsProjectMemberRespVO[]>([])
const formData = ref<PmsIterationSaveReqVO>(getDefaultFormData())
const formRules = reactive<FormRules<PmsIterationSaveReqVO>>({
  name: [{ required: true, message: '迭代名称不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(currentProjectId: number, id?: number) {
  dialogVisible.value = true
  projectId.value = currentProjectId
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getIteration(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
  memberList.value = await getProjectMemberList(currentProjectId)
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
  if (
    formData.value.startTime &&
    formData.value.endTime &&
    Number(formData.value.startTime) >= Number(formData.value.endTime)
  ) {
    message.warning('迭代开始时间必须早于结束时间')
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    if (!formData.value.id) {
      await createIteration(formData.value)
      message.success('创建成功')
    } else {
      await updateIteration(formData.value)
      message.success('更新成功')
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
  formData.value = getDefaultFormData()
  formRef.value?.resetFields()
}

/** 获得默认表单数据 */
function getDefaultFormData(): PmsIterationSaveReqVO {
  return {
    projectId: projectId.value,
    name: ''
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="720px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="92px"
    >
      <el-form-item label="迭代名称" prop="name">
        <el-input v-model="formData.name" maxlength="100" placeholder="请输入迭代名称" />
      </el-form-item>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="开始时间" prop="startTime">
            <el-date-picker
              v-model="formData.startTime"
              class="!w-100%"
              clearable
              placeholder="请选择开始时间"
              type="datetime"
              value-format="x"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="结束时间" prop="endTime">
            <el-date-picker
              v-model="formData.endTime"
              class="!w-100%"
              clearable
              placeholder="请选择结束时间"
              type="datetime"
              value-format="x"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-form-item label="迭代目标" prop="target">
        <el-input v-model="formData.target" maxlength="255" placeholder="请输入迭代目标" />
      </el-form-item>
      <el-form-item label="负责人" prop="ownerUserId">
        <el-select
          v-model="formData.ownerUserId"
          class="!w-100%"
          clearable
          filterable
          placeholder="请选择项目成员"
        >
          <el-option
            v-for="member in memberList"
            :key="member.userId"
            :label="member.nickname"
            :value="member.userId"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="迭代描述" prop="description">
        <el-input
          v-model="formData.description"
          :rows="4"
          maxlength="2000"
          placeholder="请输入迭代描述"
          show-word-limit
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
