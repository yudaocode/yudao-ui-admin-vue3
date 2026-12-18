<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { AjShareCreateReqVO } from '@/api/report/ajreport/share'
import { createShare } from '@/api/report/ajreport/share'
import { DICT_TYPE, AJ_REPORT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { useClipboard } from '@/hooks/web/useClipboard'
import { resolveShareUrl } from '@/views/report/ajreport/utils'
import { Qrcode } from '@/components/qrcode'

/** 创建分享弹窗：供数据报表、大屏、打印模板三个列表共用 */
defineOptions({ name: 'ReportAjShareForm' })

const { t } = useI18n()
const message = useMessage()
const { copy: copyText } = useClipboard()
const router = useRouter() // 路由：按部署路径补全分享链接

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const created = ref(false) // 是否已创建：创建后展示链接和分享码
const formData = ref<{
  reportCode: string
  validDays?: number
  passwordEnabled: boolean
  password: string
}>({
  reportCode: '',
  validDays: undefined,
  passwordEnabled: false,
  password: ''
})
const formRules = reactive<FormRules>({
  validDays: [{ required: true, message: '有效期不能为空', trigger: 'change' }],
  // 自定义分享码
  password: [{ pattern: /^[0-9a-zA-Z]{4,10}$/, message: '4 ~ 10 位字母或数字', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const result = ref({ url: '', password: '' }) // 创建结果；分享码只在这里出现一次
const shareText = computed(() =>
  result.value.password
    ? `AJ-Report分享链接：${result.value.url}  分享码：${result.value.password}`
    : `AJ-Report分享链接：${result.value.url}`
) // 「复制链接和分享码」的内容

/** 打开弹窗 */
function open(report: { reportCode: string; reportName: string; reportType: string }) {
  dialogVisible.value = true
  // 打印模板显示为「打印模板」，其余类型沿用「报表」
  const typeName = report.reportType === AJ_REPORT_TYPE.PRINT ? '打印模板' : '报表'
  dialogTitle.value = '【' + report.reportName + '】' + typeName + '分享'
  resetForm()
  formData.value.reportCode = report.reportCode
}

/** 提交表单：创建分享链接 */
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
    // 没开启分享码时不提交自定义分享码
    const { password, ...form } = formData.value
    const data = {
      ...form,
      password: form.passwordEnabled && password ? password : undefined
    } as AjShareCreateReqVO
    const share = await createShare(data)
    result.value = { url: resolveShareUrl(router, share.url), password: share.password || '' }
    created.value = true
    message.success(t('common.createSuccess'))
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  created.value = false
  formData.value = {
    reportCode: '',
    validDays: getIntDictOptions(DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS)[0]?.value, // 默认字典第一项
    passwordEnabled: false,
    password: ''
  }
  result.value = { url: '', password: '' }
}

/** 复制到剪贴板 */
async function copy(text: string) {
  if (await copyText(text)) {
    message.success(t('common.copySuccess'))
  } else {
    message.error(t('common.copyError'))
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="520" :fullscreen="false">
    <el-form
      v-if="!created"
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="有效期" prop="validDays">
        <el-select v-model="formData.validDays" placeholder="请选择有效期" class="!w-full">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="分享码" prop="passwordEnabled">
        <el-switch v-model="formData.passwordEnabled" />
      </el-form-item>
      <el-form-item v-if="formData.passwordEnabled" label="自定义" prop="password">
        <el-input
          v-model="formData.password"
          maxlength="10"
          clearable
          placeholder="4 ~ 10 位字母或数字，区分大小写；不填则随机生成"
        />
      </el-form-item>
    </el-form>
    <el-form v-else label-width="80px">
      <el-form-item label="链接">
        <el-input v-model="result.url" readonly>
          <template #append>
            <el-button @click="copy(result.url)">复制</el-button>
          </template>
        </el-input>
      </el-form-item>
      <el-form-item v-if="result.password" label="分享码">
        <el-input v-model="result.password" readonly>
          <template #append>
            <el-button @click="copy(result.password)">复制</el-button>
          </template>
        </el-input>
      </el-form-item>
      <!-- 二维码：内容同复制的链接，不含分享码；设置了分享码时扫码后仍要输入 -->
      <el-form-item label="二维码">
        <Qrcode :text="result.url" :width="160" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button v-if="!created" :disabled="formLoading" type="primary" @click="submitForm">
        创建链接
      </el-button>
      <el-button v-else type="primary" @click="copy(shareText)">
        {{ result.password ? '复制链接和分享码' : '复制链接' }}
      </el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
