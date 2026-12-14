<!-- AI 技能导入：上传 ZIP（先解析确认再导入）、从 Git 拉取（一次性，不做持续同步） -->
<!-- TODO @AI：我们一般叫 importForm！ -->
<template>
  <Dialog title="导入 Skill" v-model="dialogVisible" width="640px">
    <el-tabs v-model="activeTab">
      <!-- 上传 ZIP -->
      <el-tab-pane label="上传 ZIP" name="zip">
        <el-upload
          drag
          action="#"
          accept=".zip,application/zip"
          :auto-upload="false"
          :show-file-list="false"
          :disabled="parsing || importing"
          :on-change="handleFileChange"
        >
          <Icon
            icon="ep:upload-filled"
            :size="36"
            class="text-[var(--el-text-color-placeholder)]"
          />
          <div class="el-upload__text">将 ZIP 文件拖到此处，或 <em>点击上传</em></div>
          <template #tip>
            <div class="el-upload__tip">
              仅支持 .zip，不超过 {{ ZIP_SIZE_MAX_MB }} MB；包内根目录或一级子目录需含 SKILL.md
            </div>
          </template>
        </el-upload>

        <!-- 已选的文件与解析状态 -->
        <div
          v-if="zipFile"
          class="mt-12px flex items-center gap-8px rounded-6px bg-[var(--el-fill-color-light)] px-12px py-8px text-13px"
        >
          <Icon icon="ep:document" :size="16" class="flex-shrink-0" />
          <span class="min-w-0 flex-1 truncate" :title="zipFile.name">{{ zipFile.name }}</span>
          <span class="flex-shrink-0 text-[var(--el-text-color-secondary)]">
            {{ formatFileSize(zipFile.size) }}
          </span>
          <el-tag v-if="parsing" type="info" size="small">解析中</el-tag>
          <el-tag v-else-if="preview" type="success" size="small">解析成功</el-tag>
          <el-tag v-else type="danger" size="small">解析失败</el-tag>
        </div>

        <!-- 解析结果 -->
        <template v-if="preview">
          <el-descriptions class="mt-12px" :column="2" size="small" border>
            <el-descriptions-item label="名称">{{ preview.name }}</el-descriptions-item>
            <el-descriptions-item label="版本">{{ preview.version }}</el-descriptions-item>
            <el-descriptions-item label="内容" :span="2">
              {{ preview.fileCount }} 个文件 · {{ preview.directoryCount }} 个目录
            </el-descriptions-item>
            <el-descriptions-item label="简介" :span="2">
              {{ preview.description }}
            </el-descriptions-item>
          </el-descriptions>
          <div class="mt-12px mb-6px flex items-center text-13px">
            <span class="font-600">SKILL.md 预览</span>
            <span class="ml-auto text-12px text-[var(--el-text-color-secondary)]">
              导入后按目录层级写入技能文件树
            </span>
          </div>
          <pre class="skill-import__content">{{ preview.content }}</pre>
          <el-checkbox v-if="preview.exists" v-model="zipOverwrite" class="mt-8px">
            覆盖我已有的同名技能（不勾选则新建一个）
          </el-checkbox>
        </template>
      </el-tab-pane>

      <!-- 从 Git 拉取 -->
      <el-tab-pane label="从 Git 拉取" name="git">
        <el-form ref="gitFormRef" :model="gitForm" :rules="gitRules" label-width="90px">
          <el-form-item label="仓库地址" prop="url">
            <el-input
              v-model="gitForm.url"
              placeholder="https://github.com/yudaocode/ai-skills.git"
              maxlength="500"
              clearable
            />
          </el-form-item>
          <el-form-item label="分支" prop="branch">
            <el-input
              v-model="gitForm.branch"
              placeholder="留空取仓库的默认分支"
              maxlength="200"
              clearable
            />
          </el-form-item>
          <el-form-item label="子目录" prop="directory">
            <el-input
              v-model="gitForm.directory"
              placeholder="skills/sql-daily-report"
              maxlength="500"
              clearable
            />
            <div class="skill-import__help">留空表示仓库根目录；该目录下需包含 SKILL.md</div>
          </el-form-item>
          <el-form-item label="访问令牌" prop="token">
            <el-input
              v-model="gitForm.token"
              type="password"
              show-password
              autocomplete="new-password"
              placeholder="公开仓库不用填写"
              maxlength="500"
            />
            <div class="skill-import__help">
              私有仓库填写 Personal Access Token，仅本次拉取使用，不落库
            </div>
          </el-form-item>
          <el-form-item label-width="90px">
            <el-checkbox v-model="gitForm.overwrite">
              覆盖我已有的同名技能（不勾选则新建一个）
            </el-checkbox>
          </el-form-item>
        </el-form>
        <el-alert type="info" :closable="false" show-icon>
          <div>一次性拉取：浅克隆指定分支，读取子目录后写入文件树。</div>
          <div>不做持续同步；仓库更新后可再次导入覆盖。</div>
          <div>只导入 {{ FILE_TYPES }} 文本文件，脚本、图片等其它文件会跳过。</div>
        </el-alert>
      </el-tab-pane>
    </el-tabs>
    <template #footer>
      <el-button
        type="primary"
        :loading="importing"
        :disabled="activeTab === 'zip' && !preview"
        @click="submit"
      >
        导 入
      </el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import type { UploadFile } from 'element-plus'
import { formatFileSize } from '@/utils/file'
import { SkillApi, SkillImportZipPreviewRespVO } from '@/api/ai1/skill'

/** AI 技能导入弹窗：上传 ZIP、从 Git 拉取 */
defineOptions({ name: 'AiSkillImportDialog' })

const ZIP_SIZE_MAX_MB = 4 // 压缩包的最大体积，与后端 AiSkillUtils.ZIP_SIZE_MAX 一致
const FILE_TYPES = 'md、txt、json、yaml、yml、csv' // 允许导入的文件类型，与后端 AiSkillUtils.FILE_TYPES 一致

const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const activeTab = ref<'zip' | 'git'>('zip') // 当前的导入方式
const importing = ref(false) // 导入中

// ========== 上传 ZIP ==========

const zipFile = ref<File>() // 已选的压缩包
const parsing = ref(false) // 解析中
const preview = ref<SkillImportZipPreviewRespVO>() // 解析结果；解析失败时为空
const zipOverwrite = ref(true) // 已有同名技能时是否覆盖
let parseSeq = 0 // 解析的序号：连续选择文件时，只采用最后一次的结果 TODO @AI：不要类似 seq这种，都去掉；ai 其它模块有类似的，也去掉！

/** 选择了压缩包：先解析，确认后再导入 */
const handleFileChange = async (uploadFile: UploadFile) => {
  const file = uploadFile.raw
  if (!file) {
    return
  }
  if (!file.name.toLowerCase().endsWith('.zip')) {
    message.warning('请选择 .zip 文件')
    return
  }
  if (file.size > ZIP_SIZE_MAX_MB * 1024 * 1024) {
    message.warning(`压缩包不能超过 ${ZIP_SIZE_MAX_MB} MB`)
    return
  }
  const seq = ++parseSeq
  zipFile.value = file
  preview.value = undefined
  zipOverwrite.value = true
  parsing.value = true
  try {
    const data = await SkillApi.previewSkillZipImportMy(file)
    if (seq === parseSeq) {
      preview.value = data
    }
  } catch {
    // 失败原因已由请求层提示，这里只保留「解析失败」的状态
  } finally {
    if (seq === parseSeq) {
      parsing.value = false
    }
  }
}

// ========== 从 Git 拉取 ==========

const gitFormRef = ref() // Git 表单 Ref
const gitForm = ref({
  url: '',
  branch: '',
  directory: '',
  token: '',
  overwrite: true
})
const gitRules = reactive({
  url: [
    { required: true, message: '仓库地址不能为空', trigger: 'blur' },
    { pattern: /^https?:\/\/\S+$/i, message: '只支持 http / https 地址', trigger: 'blur' }
  ]
})

// ========== 弹窗 ==========

/** 打开弹窗 */
const open = () => {
  dialogVisible.value = true
  activeTab.value = 'zip'
  parseSeq++
  zipFile.value = undefined
  preview.value = undefined
  parsing.value = false
  zipOverwrite.value = true
  gitForm.value = { url: '', branch: '', directory: '', token: '', overwrite: true }
  gitFormRef.value?.clearValidate()
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 导入 */
const emit = defineEmits(['success']) // 定义 success 事件，用于导入成功后的回调
const submit = async () => {
  if (activeTab.value === 'zip') {
    await submitZip()
  } else {
    await submitGit()
  }
}

/** 导入已解析的压缩包 */
const submitZip = async () => {
  if (!zipFile.value || !preview.value) {
    return
  }
  importing.value = true
  try {
    await SkillApi.importSkillZipMy(zipFile.value, preview.value.exists && zipOverwrite.value)
    message.success('导入成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    importing.value = false
  }
}

/** 从 Git 拉取并导入 */
const submitGit = async () => {
  await gitFormRef.value.validate()
  importing.value = true
  try {
    const form = gitForm.value
    const result = await SkillApi.importSkillGitMy({
      url: form.url.trim(),
      branch: form.branch.trim() || undefined,
      directory: form.directory.trim() || undefined,
      token: form.token || undefined,
      overwrite: form.overwrite
    })
    dialogVisible.value = false
    emit('success')
    // 有没导入的文件时，列出来让用户知道
    if (result.skippedCount > 0) {
      const paths = result.skippedPaths || []
      const more = result.skippedCount > paths.length ? ` 等 ${result.skippedCount} 个` : ''
      message.alertWarning(
        `技能 ${result.name} 导入成功：${result.fileCount} 个文件。` +
          `有 ${result.skippedCount} 个文件没有导入（类型不支持、符号链接或子模块）：${paths.join('、')}${more}`
      )
    } else {
      message.success(`技能 ${result.name} 导入成功：${result.fileCount} 个文件`)
    }
  } finally {
    importing.value = false
  }
}
</script>

<style scoped lang="scss">
.skill-import__content {
  max-height: 220px;
  padding: 10px 12px;
  margin: 0;
  overflow: auto;
  font-family: var(--el-font-family-monospace, ui-monospace, monospace);
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-regular);
  word-break: break-all;
  white-space: pre-wrap;
  background: var(--el-fill-color-lighter);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
}

.skill-import__help {
  width: 100%;
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-secondary);
}
</style>
