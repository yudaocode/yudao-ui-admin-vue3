<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="520" :fullscreen="false">
    <el-form v-if="!created" ref="formRef" :model="formData" :rules="formRules" label-width="80px">
      <el-form-item label="有效期" prop="validDays">
        <el-select v-model="formData.validDays" placeholder="请选择有效期" class="!w-full">
          <el-option
            v-for="item in AJ_SHARE_VALID_DAYS_OPTIONS"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="分享码" prop="passwordEnabled">
        <el-switch v-model="formData.passwordEnabled" />
      </el-form-item>
    </el-form>
    <el-form v-else label-width="80px">
      <el-form-item label="链接">
        <el-input v-model="result.url" readonly>
          <template #append>
            <el-button @click="copy(result.url, '链接')">复制</el-button>
          </template>
        </el-input>
      </el-form-item>
      <el-form-item v-if="result.password" label="分享码">
        <el-input v-model="result.password" readonly>
          <template #append>
            <el-button @click="copy(result.password, '分享码')">复制</el-button>
          </template>
        </el-input>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button v-if="!created" :loading="submitting" type="primary" @click="submitForm">
        创建链接
      </el-button>
      <el-button v-else type="primary" @click="copyAll">
        {{ result.password ? '复制链接和分享码' : '复制链接' }}
      </el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import * as ShareApi from '@/api/report/ajreport/share'
import type { AjReportType } from '@/api/report/ajreport/report'
import {
  AJ_SHARE_VALID_DAYS,
  AJ_SHARE_VALID_DAYS_OPTIONS,
  getShareUrlPrefix,
  resolveShareUrl
} from '../utils/constants'
// TODO @AI：代码风格，是不是要对齐下 system user form 的一些？
// TODO @AI：复制粘贴，改成项目的。
import { useClipboard } from '@/hooks/web/useClipboard'

/** 创建分享弹窗：供报表管理、大屏列表、Excel 列表共用 */
defineOptions({ name: 'ReportAjShareForm' })

const message = useMessage() // 消息弹窗
const { copy: copyText } = useClipboard() // 复制到剪贴板

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const submitting = ref(false) // 提交中
const created = ref(false) // 是否已创建，创建后展示链接和分享码
const report = ref<{ reportCode: string; reportName: string; reportType: AjReportType }>({
  reportCode: '',
  reportName: '',
  reportType: 'report_screen'
})
const formData = ref({
  validDays: AJ_SHARE_VALID_DAYS.FOREVER,
  passwordEnabled: false
})
const result = ref({ url: '', password: '' }) // 创建结果；分享码只在这里出现一次
const formRules = reactive({
  validDays: [{ required: true, message: '有效期必选', trigger: 'change' }]
})
const formRef = ref() // 表单 Ref

/** 打开弹窗 */
const open = (data: { reportCode: string; reportName: string; reportType: AjReportType }) => {
  report.value = { ...data }
  dialogTitle.value = '【' + data.reportName + '】报表分享'
  created.value = false
  formData.value = { validDays: AJ_SHARE_VALID_DAYS.FOREVER, passwordEnabled: false }
  result.value = { url: '', password: '' }
  dialogVisible.value = true
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 创建链接 */
const submitForm = async () => {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  submitting.value = true
  try {
    // TODO @AI：更 form 一点？！
    const data = await ShareApi.createShare({
      reportCode: report.value.reportCode,
      validDays: formData.value.validDays,
      urlPrefix: getShareUrlPrefix(),
      passwordEnabled: formData.value.passwordEnabled
    })
    result.value = {
      url: resolveShareUrl(data.url),
      password: data.password || ''
    }
    created.value = true
    message.success('创建链接成功！')
  } finally {
    submitting.value = false
  }
}

/** 复制单项 */
const copy = async (text: string, name: string) => {
  if (await copyText(text)) {
    message.success('已复制' + name)
  } else {
    message.error('复制失败，请手动复制')
  }
}

/** 复制链接和分享码 */
const copyAll = async () => {
  const content = result.value.password
    ? `AJ-Report分享链接：${result.value.url}  分享码：${result.value.password}`
    : `AJ-Report分享链接：${result.value.url}`
  if (await copyText(content)) {
    message.success('复制链接成功！')
  } else {
    message.error('复制失败，请手动复制')
  }
}
</script>
