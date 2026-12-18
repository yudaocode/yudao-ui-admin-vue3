<script lang="ts" setup>
import type { HrmRecruitChannelRespVO } from '@/api/hrm/recruit/channel'
import type { FormInstance, FormRules } from 'element-plus'
import {
  createRecruitChannel,
  getRecruitChannel,
  updateRecruitChannel
} from '@/api/hrm/recruit/channel'

defineOptions({ name: 'HrmRecruitChannelForm' })

const emit = defineEmits<{
  success: []
}>() // 定义 success 事件，用于操作成功后的回调

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formData = ref<HrmRecruitChannelRespVO>({
  id: undefined,
  name: '',
  sort: 0,
  remark: ''
})
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '渠道名称不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '显示顺序不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>() // 表单 Ref

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t(id ? 'action.update' : 'action.create')
  resetForm()
  // 修改时，设置数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getRecruitChannel(id)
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
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate()
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const data = { ...formData.value }
    delete data.systemFlag
    delete data.status
    delete data.createTime
    if (!formData.value.id) {
      await createRecruitChannel(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateRecruitChannel(data)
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
  formData.value = {
    id: undefined,
    name: '',
    sort: 0,
    remark: ''
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="620">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="92px"
    >
      <el-form-item label="渠道名称" prop="name">
        <el-input
          v-model="formData.name"
          :disabled="formData.systemFlag"
          maxlength="255"
          placeholder="请输入渠道名称"
        />
      </el-form-item>
      <el-form-item label="显示顺序" prop="sort">
        <el-input-number
          v-model="formData.sort"
          :controls="false"
          :min="0"
          class="!w-1/1"
          placeholder="请输入显示顺序"
        />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input
          v-model="formData.remark"
          :rows="3"
          maxlength="500"
          placeholder="请输入备注"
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
