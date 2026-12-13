<!-- 条码详情页 -->
<script lang="ts" setup>
import type { MesWmBarcodeRespVO, MesWmBarcodeSaveReqVO } from '@/api/mes/wm/barcode'

import { createBarcode, getBarcodeByBusiness } from '@/api/mes/wm/barcode'
import { Barcode } from '@/components/barcode'
import { escapeHtml } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { base64ToFile, downloadFileFromBlobPart } from '@/utils/download'
import { formatDateTime } from '@/utils/date'
import { BizPrintDialog } from '@/views/report/ajreport/print/components'

import { buildBarcodePrintData } from './print-data'

defineOptions({ name: 'BarcodeDetail' })

const message = useMessage()

const dialogVisible = ref(false)
const barcodeRef = ref<InstanceType<typeof Barcode>>()
const barcodeData = ref<Partial<MesWmBarcodeRespVO>>({})
const loading = ref(false) // 按业务加载条码中：期间不能打印、下载、生成
let loadingRequest: object | undefined // 当前加载请求：改开其它条码后，旧请求的结果丢弃
const templatePrintRef = ref<InstanceType<typeof BizPrintDialog>>()

/** 打开弹窗 - 方式 1：直接传入数据 */
function open(row: Partial<MesWmBarcodeRespVO>) {
  loadingRequest = undefined
  loading.value = false
  dialogVisible.value = true
  barcodeData.value = { ...row }
}

/** 打开弹窗 - 方式 2：通过 bizId + bizType 加载 */
async function openByBusiness(bizId: number, bizType: number, bizCode?: string, bizName?: string) {
  dialogVisible.value = true
  // 先清掉上一次的条码，加载完成前不能打印
  barcodeData.value = { bizType, bizId, bizCode, bizName, content: '' }
  const request = {}
  loadingRequest = request
  loading.value = true
  try {
    const data = await getBarcodeByBusiness(bizType, bizId)
    // 加载期间已改开其它条码，丢弃旧结果
    if (loadingRequest !== request) return
    if (data) {
      barcodeData.value = { ...data }
    } else {
      message.warning('未找到对应条码数据')
    }
  } catch {
    if (loadingRequest === request) message.error('加载条码数据失败')
  } finally {
    if (loadingRequest === request) loading.value = false
  }
}

/** 打印条码：条码配置绑定了打印模板时按模板打印，否则走原条码打印 */
function handlePrint() {
  // 情况一：条码配置绑定了打印模板，按模板打印
  if (barcodeData.value.printTemplateCode && barcodeData.value.content) {
    handleTemplatePrint()
    return
  }
  // 情况二：未绑定（或条码未生成），走原条码打印
  if (!barcodeRef.value) {
    message.warning('条码组件未加载')
    return
  }
  const base64 = barcodeRef.value.getImageBase64?.()
  if (!base64) {
    message.warning('条码生成失败，无法打印')
    return
  }

  // 创建打印窗口
  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    message.error('无法打开打印窗口，请检查浏览器设置')
    return
  }

  try {
    const html = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8">
    <title>打印条码</title>
    <style>
      * { margin: 0; padding: 0; }
      body { font-family: Arial, sans-serif; padding: 20px; }
      .print-container { text-align: center; }
      .barcode-img { max-width: 100%; margin: 20px 0; }
      .info { margin-top: 20px; text-align: left; font-size: 12px; }
      .info p { margin: 5px 0; }
      @media print {
        body { padding: 0; }
        .print-container { padding: 20px; }
      }
    </style>
  </head>
  <body>
    <div class="print-container">
      <img src="${base64}" class="barcode-img" alt="条码" />
      <div class="info">
        <p><strong>业务编码:</strong> ${escapeHtml(barcodeData.value.bizCode || '')}</p>
        <p><strong>业务名称:</strong> ${escapeHtml(barcodeData.value.bizName || '')}</p>
        <p><strong>条码内容:</strong> ${escapeHtml(barcodeData.value.content || '')}</p>
      </div>
    </div>
  </body>
</html>`
    printWindow.document.write(html)
    printWindow.document.close()

    // 延迟打印，确保内容加载完成
    printWindow.onload = () => {
      setTimeout(() => {
        printWindow.print()
      }, 500)
    }
  } catch (error) {
    console.error('打印失败:', error)
    message.error('打印失败，请重试')
  }
}

/** 模板打印：用弹窗里已加载的条码数据构造打印数据，按绑定的模板编码自动预览 */
function handleTemplatePrint() {
  templatePrintRef.value?.open(
    buildBarcodePrintData(barcodeData.value),
    barcodeData.value.printTemplateCode!
  )
}

/** 下载条码 */
function handleDownload() {
  if (!barcodeRef.value) {
    message.warning('条码组件未加载')
    return
  }
  const base64 = barcodeRef.value.getImageBase64?.()
  if (!base64) {
    message.warning('条码生成失败，无法下载')
    return
  }

  try {
    // 扩展名取自 base64 的真实 MIME
    const file = base64ToFile(
      base64,
      `barcode_${barcodeData.value.bizCode || 'unknown'}_${Date.now()}`
    )
    downloadFileFromBlobPart({ fileName: file.name, source: file })
    message.success('下载成功')
  } catch (error) {
    console.error('下载失败:', error)
    message.error('下载失败，请重试')
  }
}

/** 生成条码（当无条码数据时） */
async function handleGenerate() {
  const { bizType, bizId, bizCode, bizName } = barcodeData.value
  if (!bizType || !bizId) {
    message.warning('缺少业务类型或业务编号，无法生成条码')
    return
  }
  try {
    // 调用创建接口（后端会自动根据条码配置生成 content）
    await createBarcode({
      bizType,
      bizId,
      bizCode: bizCode || '',
      bizName: bizName || ''
    } as MesWmBarcodeSaveReqVO)
    message.success('条码生成成功')
    // 重新加载条码数据
    const data = await getBarcodeByBusiness(bizType, bizId)
    if (data) {
      barcodeData.value = { ...data }
    }
  } catch (error: any) {
    message.error(error?.message || '条码生成失败，请重试')
  }
}

defineExpose({ open, openByBusiness })
</script>

<template>
  <Dialog title="查看条码" v-model="dialogVisible" width="500px">
    <div v-loading="loading">
      <!-- 条码显示区域 -->
      <div class="flex justify-center items-center min-h-200px p-20px bg-[#f5f7fa] rounded mb-20px">
        <div v-if="barcodeData.content" class="flex justify-center items-center">
          <Barcode
            ref="barcodeRef"
            :content="barcodeData.content"
            :format="barcodeData.format"
            :width="400"
            :height="150"
          />
        </div>
        <el-empty v-else description="暂无条码数据" />
      </div>

      <el-descriptions :column="1" border>
        <el-descriptions-item label="条码格式" label-align="left" align="left">
          <DictTag
            v-if="barcodeData.format"
            :type="DICT_TYPE.MES_WM_BARCODE_FORMAT"
            :value="barcodeData.format"
          />
        </el-descriptions-item>
        <el-descriptions-item label="业务类型" label-align="left" align="left">
          <DictTag
            v-if="barcodeData.bizType"
            :type="DICT_TYPE.MES_WM_BARCODE_BIZ_TYPE"
            :value="barcodeData.bizType"
          />
        </el-descriptions-item>
        <el-descriptions-item label="条码内容" label-align="left" align="left">
          <el-tooltip :content="barcodeData.content" placement="top">
            <span
              class="inline-block max-w-300px overflow-hidden text-ellipsis whitespace-nowrap break-all"
            >
              {{ barcodeData.content }}
            </span>
          </el-tooltip>
        </el-descriptions-item>
        <el-descriptions-item label="业务编码" label-align="left" align="left">
          {{ barcodeData.bizCode || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="业务名称" label-align="left" align="left">
          {{ barcodeData.bizName || '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="状态" label-align="left" align="left">
          <DictTag
            v-if="barcodeData.status !== undefined"
            :type="DICT_TYPE.COMMON_STATUS"
            :value="barcodeData.status"
          />
        </el-descriptions-item>
        <el-descriptions-item label="创建时间" label-align="left" align="left">
          {{ formatDateTime(barcodeData.createTime) }}
        </el-descriptions-item>
      </el-descriptions>
    </div>

    <template #footer>
      <el-button
        v-if="!barcodeData.content"
        type="warning"
        :disabled="loading"
        @click="handleGenerate"
      >
        <Icon icon="ep:magic-stick" class="mr-5px" /> 生成
      </el-button>
      <el-button type="primary" :disabled="loading" @click="handlePrint">
        <Icon icon="ep:printer" class="mr-5px" /> 打印
      </el-button>
      <el-button :disabled="loading" @click="handleDownload">
        <Icon icon="ep:download" class="mr-5px" /> 下载
      </el-button>
      <el-button @click="dialogVisible = false">关 闭</el-button>
    </template>
  </Dialog>

  <!-- 模板打印（HiPrint 打印模板）：条码配置绑定了打印模板时，「打印」走这里 -->
  <BizPrintDialog ref="templatePrintRef" title="MES 仓储条码" />
</template>
