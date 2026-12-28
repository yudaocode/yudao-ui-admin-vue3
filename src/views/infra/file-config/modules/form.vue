<!-- 文件配置新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { FileClientConfig, FileConfigSaveReqVO } from '@/api/infra/file-config'

import { createFileConfig, getFileConfig, updateFileConfig } from '@/api/infra/file-config'
import { DICT_TYPE, InfraFileStorageEnum } from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'

defineOptions({ name: 'InfraFileConfigForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}文件配置`)
const formLoading = ref(false)
const formData = ref<FileConfigSaveReqVO>(buildDefaultData())
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '配置名不能为空', trigger: 'blur' }],
  storage: [{ required: true, message: '存储器不能为空', trigger: 'change' }],
  config: {
    basePath: [{ required: true, message: '基础路径不能为空', trigger: 'blur' }],
    host: [{ required: true, message: '主机地址不能为空', trigger: 'blur' }],
    port: [{ required: true, message: '主机端口不能为空', trigger: 'blur' }],
    username: [{ required: true, message: '用户名不能为空', trigger: 'blur' }],
    password: [{ required: true, message: '密码不能为空', trigger: 'blur' }],
    mode: [{ required: true, message: '连接模式不能为空', trigger: 'change' }],
    endpoint: [{ required: true, message: '节点地址不能为空', trigger: 'blur' }],
    bucket: [{ required: true, message: '存储 bucket 不能为空', trigger: 'blur' }],
    accessKey: [{ required: true, message: 'accessKey 不能为空', trigger: 'blur' }],
    accessSecret: [{ required: true, message: 'accessSecret 不能为空', trigger: 'blur' }],
    enablePathStyleAccess: [
      { required: true, message: '是否 PathStyle 访问不能为空', trigger: 'change' }
    ],
    enablePublicAccess: [{ required: true, message: '公开访问设置不能为空', trigger: 'change' }],
    domain: [{ required: true, message: '自定义域名不能为空', trigger: 'blur' }]
  } as FormRules
})
const formRef = ref<FormInstance>()

/** 构建表单默认值，config 是嵌套对象，每次返回新对象 */
function buildDefaultData(): FileConfigSaveReqVO {
  return {
    id: undefined,
    name: '',
    storage: undefined!,
    remark: '',
    config: {} as FileClientConfig
  }
}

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
    formData.value = await getFileConfig(id)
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
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value
    if (data.id) {
      await updateFileConfig(data)
    } else {
      await createFileConfig(data)
    }
    message.success('操作成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = buildDefaultData()
  formRef.value?.clearValidate()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="130px"
    >
      <ElFormItem label="配置名" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入配置名" />
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput v-model="formData.remark" placeholder="请输入备注" />
      </ElFormItem>
      <ElFormItem label="存储器" prop="storage">
        <ElSelect
          v-model="formData.storage"
          :disabled="formData.id !== undefined"
          placeholder="请选择存储器"
        >
          <ElOption
            v-for="dict in getStringDictOptions(DICT_TYPE.INFRA_FILE_STORAGE)"
            :key="dict.value"
            :label="dict.label"
            :value="parseInt(dict.value)"
          />
        </ElSelect>
      </ElFormItem>
      <!-- Local / FTP / SFTP -->
      <ElFormItem
        v-if="
          formData.storage >= InfraFileStorageEnum.LOCAL &&
          formData.storage <= InfraFileStorageEnum.SFTP
        "
        label="基础路径"
        prop="config.basePath"
      >
        <ElInput v-model="formData.config.basePath" placeholder="请输入基础路径" />
      </ElFormItem>
      <ElFormItem
        v-if="
          formData.storage >= InfraFileStorageEnum.FTP &&
          formData.storage <= InfraFileStorageEnum.SFTP
        "
        label="主机地址"
        prop="config.host"
      >
        <ElInput v-model="formData.config.host" placeholder="请输入主机地址" />
      </ElFormItem>
      <ElFormItem
        v-if="
          formData.storage >= InfraFileStorageEnum.FTP &&
          formData.storage <= InfraFileStorageEnum.SFTP
        "
        label="主机端口"
        prop="config.port"
      >
        <ElInputNumber v-model="formData.config.port" :min="0" placeholder="请输入主机端口" />
      </ElFormItem>
      <ElFormItem
        v-if="
          formData.storage >= InfraFileStorageEnum.FTP &&
          formData.storage <= InfraFileStorageEnum.SFTP
        "
        label="用户名"
        prop="config.username"
      >
        <ElInput v-model="formData.config.username" placeholder="请输入密码" />
      </ElFormItem>
      <ElFormItem
        v-if="
          formData.storage >= InfraFileStorageEnum.FTP &&
          formData.storage <= InfraFileStorageEnum.SFTP
        "
        label="密码"
        prop="config.password"
      >
        <ElInput v-model="formData.config.password" placeholder="请输入密码" />
      </ElFormItem>
      <ElFormItem
        v-if="formData.storage === InfraFileStorageEnum.FTP"
        label="连接模式"
        prop="config.mode"
      >
        <ElRadioGroup v-model="formData.config.mode">
          <ElRadio key="Active" value="Active">主动模式</ElRadio>
          <ElRadio key="Passive" value="Passive">被动模式</ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <!-- S3 -->
      <ElAlert
        v-if="formData.id && formData.storage === InfraFileStorageEnum.S3"
        class="mb-16px"
        type="warning"
        show-icon
        :closable="false"
        title="访问地址变更后，保存时会自动更新历史文件地址。更换存储桶前，请先按原路径迁移文件。"
      />
      <ElFormItem
        v-if="formData.storage === InfraFileStorageEnum.S3"
        label="节点地址"
        prop="config.endpoint"
      >
        <ElInput v-model="formData.config.endpoint" placeholder="请输入节点地址" />
      </ElFormItem>
      <ElFormItem
        v-if="formData.storage === InfraFileStorageEnum.S3"
        label="存储 bucket"
        prop="config.bucket"
      >
        <ElInput v-model="formData.config.bucket" placeholder="请输入 bucket" />
      </ElFormItem>
      <ElFormItem
        v-if="formData.storage === InfraFileStorageEnum.S3"
        label="accessKey"
        prop="config.accessKey"
      >
        <ElInput v-model="formData.config.accessKey" placeholder="请输入 accessKey" />
      </ElFormItem>
      <ElFormItem
        v-if="formData.storage === InfraFileStorageEnum.S3"
        label="accessSecret"
        prop="config.accessSecret"
      >
        <ElInput v-model="formData.config.accessSecret" placeholder="请输入 accessSecret" />
      </ElFormItem>
      <ElFormItem
        v-if="formData.storage === InfraFileStorageEnum.S3"
        label="是否 Path Style"
        prop="config.enablePathStyleAccess"
      >
        <ElRadioGroup v-model="formData.config.enablePathStyleAccess">
          <ElRadio key="true" :value="true">启用</ElRadio>
          <ElRadio key="false" :value="false">禁用</ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem
        v-if="formData.storage === InfraFileStorageEnum.S3"
        label="公开访问"
        prop="config.enablePublicAccess"
      >
        <ElRadioGroup v-model="formData.config.enablePublicAccess">
          <ElRadio key="true" :value="true">公开</ElRadio>
          <ElRadio key="false" :value="false">私有</ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem v-if="formData.storage === InfraFileStorageEnum.S3" label="区域">
        <!-- 选填，无需参数校验 -->
        <ElInput v-model="formData.config.region" placeholder="请填写区域，一般仅 AWS 需要填写" />
      </ElFormItem>
      <!-- 通用 -->
      <ElFormItem v-if="formData.storage === InfraFileStorageEnum.S3" label="自定义域名">
        <!-- 无需参数校验，所以去掉 prop -->
        <ElInput v-model="formData.config.domain" placeholder="请输入自定义域名" />
      </ElFormItem>
      <ElFormItem v-else-if="formData.storage" label="自定义域名" prop="config.domain">
        <ElInput v-model="formData.config.domain" placeholder="请输入自定义域名" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
