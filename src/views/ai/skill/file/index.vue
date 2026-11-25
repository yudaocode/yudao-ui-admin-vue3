<template>
  <!-- 头部 -->
  <ContentWrap>
    <el-page-header @back="handleBack">
      <template #content>
        <span class="text-16px font-600">文件管理</span>
        <span class="ml-12px text-14px text-[var(--el-text-color-secondary)]">
          技能：{{ skill?.name || '-' }}
        </span>
        <el-tag v-if="readonly" type="warning" class="ml-12px">只读</el-tag>
        <el-tag v-else type="info" class="ml-12px">
          仅 SKILL.md 与 scripts/、reference/ 固定，其余可自由扩展
        </el-tag>
        <el-tag v-if="dirtyIds.length" type="danger" class="ml-12px">
          {{ dirtyIds.length }} 个文件未保存
        </el-tag>
      </template>
    </el-page-header>
  </ContentWrap>

  <!-- 文件树 + 编辑器 -->
  <ContentWrap>
    <div v-if="skillId" class="flex items-stretch gap-12px">
      <SkillFileTree
        :skill-id="skillId"
        :readonly="readonly"
        :dirty-ids="dirtyIds"
        @select="handleSelect"
        @loaded="handleLoaded"
      />
      <SkillFileEditor
        :file="selectedNode"
        :readonly="readonly"
        :default-preview="fromManager"
        :skill-id="skillId"
        :drafts="drafts"
      />
    </div>
  </ContentWrap>
</template>

<script setup lang="ts">
import { parseId } from '@/utils/id'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { SkillApi, SkillFileVO, SkillVO } from '@/api/ai/skill'
import SkillFileTree from './SkillFileTree.vue'
import SkillFileEditor from './SkillFileEditor.vue'

/** AI 技能文件管理：按文件暂存未保存的修改，离开前确认 */
defineOptions({ name: 'AiSkillFile' })

const message = useMessage() // 消息弹窗
const { params, query } = useRoute() // 路由参数

const skillId = parseId(params.skillId) // 技能编号
const readonly = query.readonly === 'true' // 是否只读：由入口页面决定，最终以后端校验为准
const fromManager = query.from === 'manager' // 是否由控制台【Skills 管理】进入：默认预览，返回管理页
const skill = ref<SkillVO>() // 技能信息
const selectedNode = ref<SkillFileVO>() // 选中的节点
const drafts = reactive<Record<number, string>>({}) // 各文件未保存的内容
const dirtyIds = computed(() => Object.keys(drafts).map(Number)) // 有未保存修改的文件编号

/** 选中节点 */
const handleSelect = (node?: SkillFileVO) => {
  selectedNode.value = node
}

/** 文件树刷新后，丢弃已被删除文件的暂存内容 */
const handleLoaded = (ids: number[]) => {
  Object.keys(drafts).forEach((key) => {
    if (!ids.includes(Number(key))) {
      delete drafts[Number(key)]
    }
  })
}

/** 关闭前确认：有未保存的修改时提示 */
let leaveConfirmed = false
const confirmDiscard = async () => {
  if (leaveConfirmed || dirtyIds.value.length === 0) {
    return true
  }
  try {
    await ElMessageBox.confirm(
      `还有 ${dirtyIds.value.length} 个文件未保存，离开后修改将丢失，是否离开？`,
      '提示',
      { type: 'warning', confirmButtonText: '离开', cancelButtonText: '继续编辑' }
    )
    leaveConfirmed = true
    return true
  } catch {
    return false
  }
}
onBeforeRouteLeave(async () => (await confirmDiscard()) !== false)
/** 刷新、关闭浏览器标签页时的原生提示：仅有未保存的修改时 */
const handleBeforeUnload = (event: BeforeUnloadEvent) => {
  if (dirtyIds.value.length > 0) {
    event.preventDefault()
    // 兼容旧版浏览器（如 Chrome 119 以前）需设置 returnValue；按结构类型赋值，不触发 lib.dom 的 @deprecated 提示
    // TODO @AI：要不还是 inline；
    const legacyEvent: { returnValue: unknown } = event
    legacyEvent.returnValue = ''
  }
}
onMounted(() => window.addEventListener('beforeunload', handleBeforeUnload))
onBeforeUnmount(() => window.removeEventListener('beforeunload', handleBeforeUnload))

/** 关闭 */
const { delView } = useTagsViewStore() // 视图操作
const { push, currentRoute } = useRouter() // 路由
const close = () => {
  delView(unref(currentRoute))
  // 返回入口页面：控制台进入时回【Skills 管理】，其它回独立的 Skills 配置
  push(fromManager ? '/ai/console/skill' : { name: 'AiSkillConfig' })
}
const handleBack = async () => {
  if (await confirmDiscard()) {
    close()
  }
}

/** 初始化 **/
onMounted(async () => {
  if (!skillId) {
    message.warning('参数错误，技能不能为空！')
    close()
    return
  }
  skill.value = await SkillApi.getSkill(skillId)
})
</script>
