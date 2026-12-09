<script lang="ts" setup>
import type { CodegenPreviewRespVO } from '@/api/infra/codegen'

import { useClipboard } from '@vueuse/core'
import hljs from 'highlight.js'
import java from 'highlight.js/lib/languages/java'
import xml from 'highlight.js/lib/languages/java'
import javascript from 'highlight.js/lib/languages/javascript'
import sql from 'highlight.js/lib/languages/sql'
import typescript from 'highlight.js/lib/languages/typescript'
import 'highlight.js/styles/github.css'

import { previewCodegen } from '@/api/infra/codegen'
import { handleTree2 } from '@/utils/tree'

defineOptions({ name: 'InfraCodegenPreviewCode' })

/** 文件树节点 */
interface FileNode {
  id: string // 从根开始的完整路径
  label: string // 节点名
  parentId: string // 父节点路径，根节点为「/」
}

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const preview = reactive({
  fileTree: [], // 文件树
  activeName: '' // 当前展示的文件路径
})
const previewFiles = ref<CodegenPreviewRespVO[]>()

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  try {
    loading.value = true
    const data = await previewCodegen(id)
    previewFiles.value = data
    const files = handleFiles(data)
    preview.fileTree = handleTree2(files, 'id', 'parentId', 'children', '/')
    // 默认展示首个文件
    preview.activeName = data[0].filePath
  } finally {
    loading.value = false
  }
}

/** 点击文件节点时切换到对应代码，目录节点不处理 */
function handleNodeClick(data, node) {
  if (node && !node.isLeaf) {
    return false
  }
  preview.activeName = data.id
}

/** 把生成文件的路径转换为文件树节点，Java 包路径合并为一个节点 */
function handleFiles(datas: CodegenPreviewRespVO[]) {
  let exists = {} // key：file 的 id；value：true
  let files: FileNode[] = []
  // 遍历每个元素
  for (const data of datas) {
    let paths = data.filePath.split('/')
    let fullPath = '' // 从头开始的路径，用于生成 id
    // 特殊处理 java 文件
    if (paths[paths.length - 1].indexOf('.java') >= 0) {
      let newPaths: string[] = []
      for (let i = 0; i < paths.length; i++) {
        let path = paths[i]
        if (path !== 'java') {
          newPaths.push(path)
          continue
        }
        newPaths.push(path)
        // 特殊处理中间的 package，进行合并
        let tmp = ''
        while (i < paths.length) {
          path = paths[i + 1]
          if (
            path === 'controller' ||
            path === 'convert' ||
            path === 'dal' ||
            path === 'enums' ||
            path === 'service' ||
            path === 'vo' || // 下面三个，主要是兜底。可能考虑到有人改了包结构
            path === 'mysql' ||
            path === 'dataobject'
          ) {
            break
          }
          tmp = tmp ? tmp + '.' + path : path
          i++
        }
        if (tmp) {
          newPaths.push(tmp)
        }
      }
      paths = newPaths
    }
    // 遍历每个 path， 拼接成树
    for (let i = 0; i < paths.length; i++) {
      // 已经添加到 files 中，则跳过
      let oldFullPath = fullPath
      // 下面的 replaceAll 的原因，是因为上面包处理了，导致和 tabs 不匹配，所以 replaceAll 下
      fullPath = fullPath.length === 0 ? paths[i] : fullPath.replaceAll('.', '/') + '/' + paths[i]
      if (exists[fullPath]) {
        continue
      }
      // 添加到 files 中
      exists[fullPath] = true
      files.push({
        id: fullPath,
        label: paths[i],
        parentId: oldFullPath || '/' // "/" 为根节点
      })
    }
  }
  return files
}

/** 复制代码 */
async function handleCopy(text: string) {
  const { copy, copied, isSupported } = useClipboard({ legacy: true, source: text })
  if (!isSupported) {
    message.error(t('common.copyError'))
    return
  }
  await copy()
  if (unref(copied)) {
    message.success(t('common.copySuccess'))
  }
}

/** 高亮代码，语言取文件扩展名 */
function highlightedCode(item: CodegenPreviewRespVO) {
  const language = item.filePath.substring(item.filePath.lastIndexOf('.') + 1)
  const result = hljs.highlight(language, item.code || '', true)
  return result.value || '&nbsp;'
}

/** 初始化：注册代码高亮的语言 */
onMounted(() => {
  hljs.registerLanguage('java', java)
  hljs.registerLanguage('xml', xml)
  hljs.registerLanguage('html', xml)
  hljs.registerLanguage('vue', xml)
  hljs.registerLanguage('javascript', javascript)
  hljs.registerLanguage('sql', sql)
  hljs.registerLanguage('typescript', typescript)
})

defineExpose({ open })
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    align-center
    class="app-infra-codegen-preview-container"
    title="代码预览"
    width="80%"
  >
    <div class="flex">
      <!-- 代码目录树 -->
      <el-card
        v-loading="loading"
        :gutter="12"
        class="w-1/3"
        element-loading-text="生成文件目录中..."
        shadow="hover"
      >
        <el-scrollbar height="100%">
          <el-tree
            ref="treeRef"
            :data="preview.fileTree"
            :expand-on-click-node="false"
            default-expand-all
            highlight-current
            node-key="id"
            @node-click="handleNodeClick"
          />
        </el-scrollbar>
      </el-card>
      <!-- 代码 -->
      <el-card
        v-loading="loading"
        :gutter="12"
        class="ml-3 w-2/3"
        element-loading-text="加载代码中..."
        shadow="hover"
      >
        <el-tabs v-model="preview.activeName">
          <el-tab-pane
            v-for="item in previewFiles"
            :key="item.filePath"
            :label="item.filePath.substring(item.filePath.lastIndexOf('/') + 1)"
            :name="item.filePath"
          >
            <el-button class="float-right" type="primary" @click="handleCopy(item.code)">
              {{ t('common.copy') }}
            </el-button>
            <el-scrollbar height="600px">
              <pre><code v-dompurify-html="highlightedCode(item)" class="hljs"></code></pre>
            </el-scrollbar>
          </el-tab-pane>
        </el-tabs>
      </el-card>
    </div>
  </Dialog>
</template>
<style lang="scss">
.app-infra-codegen-preview-container {
  display: flex;
  height: 80%;
  flex-direction: column;

  > .el-dialog__header {
    border: none;

    > div {
      padding-left: 0 !important;
    }
  }

  > .el-dialog__body {
    padding: 0 !important;
    overflow: hidden;
    flex: 1;

    > div {
      height: 100%;
      overflow: hidden;

      > div.flex {
        height: 100%;
        overflow: hidden;
        box-sizing: border-box;

        > .el-card {
          .el-card__body {
            padding: 5px !important;

            .el-tabs.el-tabs--top {
              display: flex;
              height: 100%;
              overflow: hidden;
              flex-direction: column;

              .el-tabs__content {
                flex: 1;

                .el-tab-pane {
                  position: relative;
                  height: 100%;

                  > .el-button {
                    position: absolute;
                    top: 10px;
                    right: 10px;
                    z-index: 1;
                  }

                  .el-scrollbar {
                    width: 100% !important;
                    height: 100% !important;

                    .el-scrollbar__wrap {
                      height: 100% !important;
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  .el-scrollbar .el-scrollbar__wrap .el-scrollbar__view {
    display: inline-block;
    white-space: nowrap;
  }
}
</style>
