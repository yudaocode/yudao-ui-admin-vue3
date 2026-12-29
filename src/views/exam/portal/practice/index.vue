<!-- 刷题与错题 -->
<script lang="ts" setup>
import BankPanel from './modules/bank-panel.vue'
import QuestionPanel from './modules/question-panel.vue'

defineOptions({ name: 'ExamPortalPractice' })

const router = useRouter()

const activeTab = ref('bank') // 当前的页签
const bankPanelRef = ref<InstanceType<typeof BankPanel>>()
const questionPanelRef = ref<InstanceType<typeof QuestionPanel>>()
let deactivated = false // 是否离开过页面

/** 开始刷题；题库编号为 0 表示全部错题 */
function handleStart(mode: number, bankId = 0, restart = false) {
  void router.push({
    name: 'ExamPracticeDo',
    params: { bankId },
    query: { mode },
    // 刷题页只使用一次；刷新页面时不再重新开始
    state: { practiceStart: restart ? 'restart' : 'new' }
  })
}

/** 刷题返回后，刷新列表 */
onActivated(() => {
  if (deactivated) {
    void bankPanelRef.value?.getList()
    void questionPanelRef.value?.getList()
  }
  deactivated = false
})
onDeactivated(() => (deactivated = true))
</script>

<template>
  <ContentWrap>
    <ElTabs v-model="activeTab">
      <ElTabPane label="题库练习" name="bank">
        <BankPanel ref="bankPanelRef" @start="handleStart" />
      </ElTabPane>
      <ElTabPane label="我的题本" lazy name="question">
        <QuestionPanel
          ref="questionPanelRef"
          @removed="bankPanelRef?.getList()"
          @start="handleStart"
        />
      </ElTabPane>
    </ElTabs>
  </ContentWrap>
</template>
