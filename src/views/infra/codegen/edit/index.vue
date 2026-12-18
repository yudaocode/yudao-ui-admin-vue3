<!-- 代码生成配置编辑页 -->
<script lang="ts" setup>
import type { CodegenDetailRespVO, CodegenUpdateReqVO } from '@/api/infra/codegen'

import {
  createEmptyCodegenTableRespVO,
  getCodegenDetail,
  updateCodegenTable
} from '@/api/infra/codegen'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { parseId } from '@/utils'

import BasicInfoForm from '../modules/basic-info.vue'
import ColumInfoForm from '../modules/column-info.vue'
import GenerateInfoForm from '../modules/generation-info.vue'

defineOptions({ name: 'InfraCodegenEditTable' })

const { t } = useI18n()
const message = useMessage()
const { push, currentRoute } = useRouter()
const { query } = useRoute()
const { delView } = useTagsViewStore()

const formLoading = ref(false)
const activeName = ref('colum')
const basicInfoRef = ref<InstanceType<typeof BasicInfoForm>>()
const generateInfoRef = ref<InstanceType<typeof GenerateInfoForm>>()
const formData = ref<CodegenDetailRespVO>({
  table: createEmptyCodegenTableRespVO(),
  columns: []
})

/** 加载代码生成表和字段定义 */
async function getDetail() {
  const id = parseId(query.id)
  if (!id) {
    return handleClose()
  }
  formLoading.value = true
  try {
    formData.value = await getCodegenDetail(id)
  } catch (error) {
    handleClose()
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!basicInfoRef.value || !generateInfoRef.value) {
    return
  }
  if (!(await basicInfoRef.value.validate())) {
    return
  }
  if (!(await generateInfoRef.value.validate())) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    await updateCodegenTable(formData.value as CodegenUpdateReqVO)
    message.success(t('common.updateSuccess'))
    handleClose()
  } finally {
    formLoading.value = false
  }
}

/** 关闭当前标签页并返回代码生成列表 */
function handleClose() {
  delView(unref(currentRoute))
  push('/infra/codegen')
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <ContentWrap v-loading="formLoading">
    <el-tabs v-model="activeName">
      <el-tab-pane label="基本信息" name="basicInfo">
        <basic-info-form ref="basicInfoRef" :table="formData.table" />
      </el-tab-pane>
      <el-tab-pane label="字段信息" name="colum">
        <colum-info-form ref="columInfoRef" :columns="formData.columns" />
      </el-tab-pane>
      <el-tab-pane label="生成信息" name="generateInfo">
        <generate-info-form
          ref="generateInfoRef"
          :table="formData.table"
          :columns="formData.columns"
        />
      </el-tab-pane>
    </el-tabs>
    <el-form>
      <el-form-item style="float: right">
        <el-button :loading="formLoading" type="primary" @click="submitForm">保存</el-button>
        <el-button @click="handleClose">返回</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>
</template>
