<!-- 公众号粉丝编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MpTagSimpleRespVO } from '@/api/mp/tag'
import type { MpUserUpdateReqVO } from '@/api/mp/user'

import { getSimpleTagList } from '@/api/mp/tag'
import { getUser, updateUser } from '@/api/mp/user'

defineOptions({ name: 'MpUserForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref<Partial<MpUserUpdateReqVO>>({
  id: undefined,
  nickname: undefined,
  remark: undefined,
  tagIds: [] as number[]
})
const formRules = reactive({})
const formRef = ref<FormInstance>()
const tagList = ref<MpTagSimpleRespVO[]>([])

/** 打开表单 */
async function open(id: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getUser(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
  // 加载公众号标签
  tagList.value = await getSimpleTagList()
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
    await updateUser(formData.value as MpUserUpdateReqVO)
    message.success(t('common.updateSuccess'))
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    nickname: undefined,
    remark: undefined,
    tagIds: [] as number[]
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="编辑公众号粉丝">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="昵称" prop="nickname">
        <el-input v-model="formData.nickname" placeholder="请输入昵称" />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input v-model="formData.remark" placeholder="请输入备注" />
      </el-form-item>
      <el-form-item label="标签" prop="tagIds">
        <el-select v-model="formData.tagIds" clearable multiple placeholder="请选择标签">
          <el-option
            v-for="item in tagList"
            :key="item.tagId"
            :label="item.name"
            :value="item.tagId"
          />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
