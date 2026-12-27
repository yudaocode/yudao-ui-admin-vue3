import { buildVueDompurifyHTMLDirective } from 'vue-dompurify-html'

const SURVEY_HTML_PURIFY_CONFIG = {
  FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select', 'option', 'svg', 'math'],
  FORBID_ATTR: ['style', 'id', 'class', 'name'], // 禁止行内样式，避免伪造覆盖层遮挡提交按钮
  ADD_ATTR: ['target'],
  ALLOW_DATA_ATTR: false
}

/** 问卷富文本指令，模板中写 v-survey-html；配置独立，不影响全局的 v-dompurify-html */
export const vSurveyHtml = buildVueDompurifyHTMLDirective({ default: SURVEY_HTML_PURIFY_CONFIG })
