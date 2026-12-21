<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import type { OaAnnouncementRespVO } from '@/api/oa/announcement'
import { DICT_TYPE, OA_ANNOUNCEMENT_TYPE, OA_PRIORITY } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { createAnnouncement, getAnnouncement, updateAnnouncement } from '@/api/oa/announcement'

defineOptions({ name: 'OaAnnouncementForm' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const dialogVisible = ref(false) // 弹窗是否显示
const dialogTitle = ref('') // 弹窗标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formData = ref<OaAnnouncementRespVO>({
  type: OA_ANNOUNCEMENT_TYPE.ANNOUNCEMENT,
  priority: OA_PRIORITY.NORMAL,
  title: '',
  content: '',
  url: '',
  top: false
}) // 表单数据
const formRules = reactive<FormRules>({
  type: [{ required: true, message: '公告类型不能为空', trigger: 'change' }],
  priority: [{ required: true, message: '优先级不能为空', trigger: 'change' }],
  title: [
    { required: true, message: '公告标题不能为空', trigger: 'blur' },
    { max: 255, message: '公告标题不能超过 255 个字符', trigger: 'blur' }
  ],
  url: [{ max: 512, message: '相关链接不能超过 512 个字符', trigger: 'blur' }]
}) // 表单校验规则
const formRef = ref<FormInstance>() // 表单 Ref

const emit = defineEmits<{ success: [] }>() // 定义 success 事件，用于操作成功后的回调

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t(id ? 'action.update' : 'action.create')
  resetForm()

  // 修改时，加载公告详情
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getAnnouncement(id)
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

  // 提交请求
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createAnnouncement(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateAnnouncement(formData.value)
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
    type: OA_ANNOUNCEMENT_TYPE.ANNOUNCEMENT,
    priority: OA_PRIORITY.NORMAL,
    title: '',
    content: '',
    url: '',
    top: false
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="820px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <!-- 公告基本信息 -->
      <ElRow :gutter="20">
        <ElCol :span="8">
          <ElFormItem label="公告类型" prop="type">
            <ElSelect v-model="formData.type" class="w-full" placeholder="请选择公告类型">
              <ElOption
                v-for="item in getIntDictOptions(DICT_TYPE.OA_ANNOUNCEMENT_TYPE)"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="优先级" prop="priority">
            <ElSelect v-model="formData.priority" class="w-full" placeholder="请选择优先级">
              <ElOption
                v-for="item in getIntDictOptions(DICT_TYPE.OA_PRIORITY)"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="置顶" prop="top">
            <ElSwitch v-model="formData.top" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <!-- 公告内容 -->
      <ElFormItem label="公告标题" prop="title">
        <ElInput
          v-model="formData.title"
          maxlength="255"
          show-word-limit
          placeholder="请输入公告标题"
        />
      </ElFormItem>
      <ElFormItem label="相关链接" prop="url">
        <ElInput v-model="formData.url" maxlength="512" placeholder="请输入相关链接（可选）" />
      </ElFormItem>
      <ElFormItem label="公告内容" prop="content">
        <Editor v-model="formData.content" height="300px" />
      </ElFormItem>
    </ElForm>
    <!-- 表单操作 -->
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
