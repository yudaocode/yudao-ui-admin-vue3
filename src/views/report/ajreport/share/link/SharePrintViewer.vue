<!--
 * 匿名分享的打印模板只读预览：凭分享令牌取模板版式和数据，交给 PrintPreview 渲染。
 * 只读：没有编辑、设计、保存入口，不接收页面外传入的业务数据；数据只来自模板关联的数据集（服务端取数）。
 * 模板没有关联数据集或数据为空时，仍用空数据展示模板版式。
 !-->
<!-- TODO @AI：为什么不能和其它的 viewer 一样，需要单独搞噢。有点怪，可以尽量保持一致么？（待讨论）

TODO @AI：要不还是对齐吧！
 其它类型的 viewer 本身就是只读查看页，直接加 shareToken 复用；打印的 print/viewer 是试打工具页（样例 JSON、查询条件、打印方式、下载 PDF），
 取数接口按 id + version，分享走令牌且只读，所以先单独做了。可以对齐：print/viewer 加 shareToken、fileName、refreshToken，
 分享时隐藏侧栏、改走分享接口；改动集中在试打页，需要真实浏览器复验后再并入，确认后处理 -->
<template>
  <div class="h-100vh w-full flex flex-col overflow-hidden bg-white">
    <div
      class="flex flex-[0_0_44px] items-center justify-between border-b border-b-[#e8eaec] border-b-solid px-16px"
    >
      <div class="truncate text-15px font-600">
        <Icon icon="ep:printer" class="mr-6px" />{{ title }}
      </div>
      <div class="flex items-center gap-8px">
        <el-button :disabled="!rendered" @click="handlePrint">
          <Icon icon="ep:printer" class="mr-5px" /> 浏览器打印
        </el-button>
      </div>
    </div>
    <div class="min-h-0 flex-auto p-12px">
      <el-alert
        v-if="loadError"
        class="mb-12px"
        type="error"
        :title="loadError"
        :closable="false"
        show-icon
      >
        <el-button size="small" type="primary" plain @click="load">重试</el-button>
      </el-alert>
      <el-alert
        v-else-if="emptyData"
        class="mb-12px"
        type="info"
        title="没有可展示的数据，当前只显示模板版式"
        :closable="false"
        show-icon
      />
      <div v-loading="loading" class="h-full">
        <PrintPreview
          v-if="content && data"
          ref="previewRef"
          :key="renderKey"
          :content="content"
          :data="data"
          @rendered="rendered = true"
          @error="rendered = false"
        />
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import * as ShareAccessApi from '@/api/report/ajreport/share/access'
import PrintPreview from '../../print/components/PrintPreview.vue'
import { validatePrintContent, type PrintContent } from '../../print/runtime/templateSafety'
import { buildPrintDataSetData } from '../../print/runtime/printDataSet'
import type { PrintSampleData } from '../../print/runtime/printSample'
import { AJ_SHARE_LINK_INVALID_CODE } from '../../utils/constants'

defineOptions({ name: 'ReportAjSharePrintViewer' })

const props = defineProps({
  // 匿名分享令牌
  shareToken: {
    type: String,
    required: true
  },
  // 模板名称（分享信息里的报表名称），取到模板前先显示
  fileName: {
    type: String,
    default: ''
  },
  // 访问令牌被服务端判为失效时，换取新令牌的方法；换不到会抛错
  refreshToken: {
    type: Function as PropType<() => Promise<string>>,
    default: null
  }
})

const loading = ref(false)
const loadError = ref('')
const title = ref(props.fileName || '打印模板')
const content = ref<PrintContent>()
const data = ref<PrintSampleData>()
const emptyData = ref(false) // 没有关联数据集或数据为空：用空数据展示版式
const rendered = ref(false)
const renderKey = ref(0)
const previewRef = ref<InstanceType<typeof PrintPreview>>()

/** 匿名请求：令牌失效时先换一次新令牌再重试一次；换不到则由分享页切到失效状态 */
const withShareToken = async <T,>(request: (token: string) => Promise<T>): Promise<T> => {
  try {
    return await request(props.shareToken)
  } catch (error: any) {
    const invalid =
      String(error?.code) === AJ_SHARE_LINK_INVALID_CODE || /失效/.test(error?.message || '')
    if (!props.refreshToken || !invalid) throw error
    const token = await props.refreshToken()
    return await request(token)
  }
}

/** 加载模板版式，模板关联了数据集时再取数，然后渲染 */
const load = async () => {
  loading.value = true
  loadError.value = ''
  rendered.value = false
  emptyData.value = false
  content.value = undefined
  data.value = undefined
  try {
    const print = await withShareToken((token) => ShareAccessApi.getSharePrint(token))
    if (!print || !print.content) {
      loadError.value = '打印模板不存在或还没有保存过内容'
      return
    }
    if (print.reportName) title.value = print.reportName
    let validated: PrintContent
    try {
      validated = validatePrintContent(JSON.parse(print.content))
    } catch (error: any) {
      loadError.value = `模板内容无法预览：${error?.message || String(error)}`
      return
    }
    let rows: Record<string, any>[] = []
    if (print.dataSetBound) {
      rows = await withShareToken((token) => ShareAccessApi.getSharePrintData(token, {}))
    }
    // 单份方式：首行字段、表格为全部行；没有数据时用空数据，仍展示模板版式
    const built = buildPrintDataSetData(rows, 'single')
    emptyData.value = !built
    content.value = validated
    data.value = built ?? {}
    renderKey.value++
    await nextTick()
    await previewRef.value?.render()
  } catch (error: any) {
    loadError.value = error?.message || '打印模板加载失败'
  } finally {
    loading.value = false
  }
}

/** 浏览器打印：用预览时的同一份数据 */
const handlePrint = () => {
  previewRef.value?.print()
}

onMounted(load)
</script>
