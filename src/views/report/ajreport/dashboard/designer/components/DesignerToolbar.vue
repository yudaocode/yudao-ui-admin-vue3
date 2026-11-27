<!--
  大屏设计器的顶部按钮区：保存、预览、撤销、恢复、吸附对齐开关、缩放、导入、导出。
  按钮区的静态布局写在根元素的 UnoCSS 类上；按钮的悬停、禁用状态、箭头旋转和导出下拉菜单由 components/styles/designer.scss 的
  .top-button .btn、.nav 规则提供，这些类名和 DOM 结构要与之对应。
  按钮只往外发事件，由 index.vue 处理；导入仍是 el-upload 的 http-request，由 index.vue 传入 usePersist 的 handleUpload，
  导入结束后它通过暴露的 clearImportFiles 清空已选文件。
-->
<template>
  <div class="top-button ml-9px h-40px flex flex-row leading-40px">
    <span class="btn" @click="$emit('save')">
      <el-tooltip class="item" effect="dark" content="保存" placement="bottom">
        <i class="iconfont iconsave"></i>
      </el-tooltip>
    </span>
    <!-- 预览：点图标按等比预览；下拉可选铺满预览（查看页带 ajDashboardFit=fill，不保存） -->
    <span class="btn">
      <ul class="nav">
        <li>
          <el-tooltip class="item" effect="dark" content="预览" placement="bottom">
            <i class="iconfont iconyulan" @click="$emit('preview')"></i>
          </el-tooltip>
          <Icon class="btn-arrow-icon" icon="ep:arrow-down" :size="10" />
          <ul>
            <li>
              <el-tooltip
                class="item"
                effect="dark"
                content="等比缩放，完整显示在一屏内"
                placement="right"
              >
                <div @click="$emit('preview')">等比预览</div>
              </el-tooltip>
            </li>
            <li>
              <el-tooltip
                class="item"
                effect="dark"
                content="宽、高分别铺满窗口，可能拉伸"
                placement="right"
              >
                <div @click="$emit('preview', true)">铺满预览</div>
              </el-tooltip>
            </li>
          </ul>
        </li>
      </ul>
    </span>

    <span class="btn" @click="$emit('undo')">
      <el-tooltip class="item" effect="dark" content="撤销" placement="bottom">
        <i class="iconfont iconundo"></i>
      </el-tooltip>
    </span>

    <span class="btn" @click="$emit('redo')">
      <el-tooltip class="item" effect="dark" content="恢复" placement="bottom">
        <i class="iconfont iconhuifubeifen"></i>
      </el-tooltip>
    </span>

    <!-- 吸附对齐：默认关闭，开启后图标高亮；原生按钮，可键盘操作，aria-pressed 表示开关状态 -->
    <button
      type="button"
      class="btn bg-transparent"
      :class="{ '!text-[#409eff]': snapEnabled }"
      aria-label="吸附对齐"
      :aria-pressed="snapEnabled"
      @click="$emit('toggle-snap')"
    >
      <el-tooltip
        class="item"
        effect="dark"
        :content="
          snapEnabled
            ? '吸附对齐（已开启）：拖动单个组件靠近画布或其他组件的边缘、中心时自动对齐，点击关闭'
            : '吸附对齐（已关闭）：点击开启'
        "
        placement="bottom"
      >
        <Icon icon="ep:magnet" :size="16" />
      </el-tooltip>
    </button>

    <span
      :class="{
        btn: true,
        'btn-disable': currentSizeRangeIndex === 0
      }"
      @click="$emit('set-size', 0)"
    >
      <el-tooltip
        class="item"
        :disabled="currentSizeRangeIndex === 0"
        effect="dark"
        content="缩小"
        placement="bottom"
      >
        <Icon icon="ep:minus" :size="16" />
      </el-tooltip>
    </span>
    <span
      :class="{
        btn: true,
        'scale-num': true,
        'btn-disable': currentSizeRangeIndex === defaultSizeIndex
      }"
      @click="$emit('set-size', 2)"
    >
      <el-tooltip
        class="item"
        :disabled="currentSizeRangeIndex === defaultSizeIndex"
        effect="dark"
        content="默认比例"
        placement="bottom"
      >
        <span> {{ parseInt(String(scaleNum)) }}% </span>
      </el-tooltip>
    </span>
    <span
      :class="{
        btn: true,
        'btn-disable': currentSizeRangeIndex === 8
      }"
      @click="$emit('set-size', 1)"
    >
      <el-tooltip
        class="item"
        :disabled="currentSizeRangeIndex === 8"
        effect="dark"
        content="放大"
        placement="bottom"
      >
        <Icon icon="ep:plus" :size="16" />
      </el-tooltip>
    </span>

    <span class="btn" v-hasPermi="['report:aj:dashboard:import']">
      <el-tooltip class="item" effect="dark" content="导入" placement="bottom">
        <el-upload
          ref="uploadRef"
          accept=".zip"
          :http-request="importRequest"
          :show-file-list="false"
          :limit="1"
        >
          <i class="iconfont icondaoru"></i>
        </el-upload>
      </el-tooltip>
    </span>
    <span class="btn" v-hasPermi="['report:aj:dashboard:export']">
      <ul class="nav">
        <li>
          <i class="iconfont icondaochu"></i
          ><Icon class="btn-arrow-icon" icon="ep:arrow-down" :size="10" />
          <ul>
            <li>
              <el-tooltip class="item" effect="dark" content="适合当前系统" placement="right">
                <div @click="$emit('export', DYNAMIC)">导出(包含数据集)</div>
              </el-tooltip>
            </li>
            <li>
              <el-tooltip class="item" effect="dark" content="适合跨系统" placement="right">
                <div @click="$emit('export', STATIC)">导出(不包含数据集)</div>
              </el-tooltip>
            </li>
            <li>
              <el-tooltip
                class="item"
                effect="dark"
                :content="
                  canExportWithDataSet
                    ? '附带数据集定义（SQL、脚本），适合换环境导入'
                    : '需要数据集查询权限，当前账号没有'
                "
                placement="right"
              >
                <div @click="$emit('export', WITH_DATA_SET)">导出(完整包)</div>
              </el-tooltip>
            </li>
          </ul>
        </li>
      </ul>
    </span>
  </div>
</template>

<script lang="ts" setup>
import type { UploadInstance, UploadRequestOptions } from 'element-plus'
import { checkPermi } from '@/utils/permission'
import { AJ_DASHBOARD_EXPORT_TYPE } from '@/views/report/ajreport/utils/constants'

defineOptions({ name: 'AjDesignerToolbar' })

defineProps({
  // 当前缩放档位在 sizeRange 里的下标；0 是最小档、8 是最大档
  currentSizeRangeIndex: {
    type: Number,
    required: true
  },
  // 「默认比例」对应的档位下标（index.vue 的 defaultSize.index）
  defaultSizeIndex: {
    type: Number,
    required: true
  },
  // 当前缩放百分比，可能是小数或字符串
  scaleNum: {
    type: [Number, String],
    required: true
  },
  // el-upload 的 http-request，导入 ZIP
  importRequest: {
    type: Function as PropType<(options: UploadRequestOptions) => Promise<unknown>>,
    required: true
  },
  // 吸附对齐是否开启
  snapEnabled: {
    type: Boolean,
    default: false
  }
})
defineEmits(['save', 'preview', 'undo', 'redo', 'toggle-snap', 'set-size', 'export'])

const uploadRef = ref<UploadInstance>()
const { STATIC, DYNAMIC, WITH_DATA_SET } = AJ_DASHBOARD_EXPORT_TYPE // 导出方式，即接口参数 showDataSet
const canExportWithDataSet = checkPermi(['report:aj:data-set:query']) // 完整包需要数据集查询权限

/** 导入结束后清空已选文件（:limit="1"，不清空就选不了下一个） */
const clearImportFiles = () => {
  uploadRef.value?.clearFiles()
}

defineExpose({ clearImportFiles })
</script>
