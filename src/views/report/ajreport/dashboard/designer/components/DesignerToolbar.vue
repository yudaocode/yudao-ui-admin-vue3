<!--
  大屏设计器的顶部按钮区：保存、预览、撤销、恢复、缩放、导入、导出。
  从设计器入口 index.vue 的模板原样拆出（W3），DOM 结构和 class 不变，样式仍由 styles/screen.scss 的 .top-button 规则提供。
  按钮只往外发事件，由 index.vue 调用原来的方法；导入仍是 el-upload 的 http-request，由 index.vue 传入原 handleUpload。
-->
<template>
  <div class="top-button">
    <span class="btn" @click="$emit('save')">
      <el-tooltip
        class="item"
        effect="dark"
        content="保存"
        placement="bottom"
      >
        <i class="iconfont iconsave"></i>
      </el-tooltip>
    </span>
    <span class="btn" @click="$emit('preview')">
      <el-tooltip
        class="item"
        effect="dark"
        content="预览"
        placement="bottom"
      >
        <i class="iconfont iconyulan"></i>
      </el-tooltip>
    </span>

    <span class="btn" @click="$emit('undo')">
      <el-tooltip
        class="item"
        effect="dark"
        content="撤销"
        placement="bottom"
      >
        <i class="iconfont iconundo"></i>
      </el-tooltip>
    </span>

    <span class="btn" @click="$emit('redo')">
      <el-tooltip
        class="item"
        effect="dark"
        content="恢复"
        placement="bottom"
      >
        <i class="iconfont iconhuifubeifen"></i>
      </el-tooltip>
    </span>

    <span
      :class="{
        btn: true,
        'btn-disable': currentSizeRangeIndex === 0,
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
        'btn-disable': currentSizeRangeIndex === defaultSizeIndex,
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
        <span> {{ parseInt(scaleNum) }}% </span>
      </el-tooltip>
    </span>
    <span
      :class="{
        btn: true,
        'btn-disable': currentSizeRangeIndex === 8,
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

    <span class="btn" v-hasPermi="['report:aj-dashboard:import']">
      <el-tooltip
        class="item"
        effect="dark"
        content="导入"
        placement="bottom"
      >
        <el-upload
          ref="upload"
          accept=".zip"
          :http-request="importRequest"
          :show-file-list="false"
          :limit="1"
        >
          <i class="iconfont icondaoru"></i>
        </el-upload>
      </el-tooltip>
    </span>
    <span class="btn border-left" v-hasPermi="['report:aj-dashboard:export']">
      <ul class="nav">
        <li>
          <i class="iconfont icondaochu"></i
          ><Icon class="btn-arrow-icon" icon="ep:arrow-down" :size="10" />
          <ul>
            <li>
              <el-tooltip
                class="item"
                effect="dark"
                content="适合当前系统"
                placement="right"
              >
                <div @click="$emit('export', 1)">导出(包含数据集)</div>
              </el-tooltip>
            </li>
            <li>
              <el-tooltip
                class="item"
                effect="dark"
                content="适合跨系统"
                placement="right"
              >
                <div @click="$emit('export', 0)">导出(不包含数据集)</div>
              </el-tooltip>
            </li>
          </ul>
        </li>
      </ul>
    </span>
  </div>
</template>

<script>
export default {
  name: "AjDesignerToolbar",
  props: {
    // 当前缩放档位在 sizeRange 里的下标；0 是最小档、8 是最大档
    currentSizeRangeIndex: {
      type: Number,
      required: true,
    },
    // 「默认比例」对应的档位下标（index.vue 的 defaultSize.index）
    defaultSizeIndex: {
      type: Number,
      required: true,
    },
    // 当前缩放百分比，可能是小数或字符串
    scaleNum: {
      type: [Number, String],
      required: true,
    },
    // el-upload 的 http-request，导入 ZIP
    importRequest: {
      type: Function,
      required: true,
    },
  },
  emits: ["save", "preview", "undo", "redo", "set-size", "export"],
  methods: {
    // 导入结束后清空已选文件（:limit="1"，不清空就选不了下一个）
    clearImportFiles() {
      if (this.$refs.upload) this.$refs.upload.clearFiles();
    },
  },
};
</script>
