import type { Component } from 'vue'

import type { SurveyComponentName } from '../schema'

import { defineAsyncComponent } from 'vue'

import { getQuestionTypeMeta } from '../schema'
import SurveyBooking from './survey-booking.vue'
import SurveyChoice from './survey-choice.vue'
import SurveyColor from './survey-color.vue'
import SurveyDateTime from './survey-date-time.vue'
import SurveyFormula from './survey-formula.vue'
import SurveyHotspot from './survey-hotspot.vue'
import SurveyInput from './survey-input.vue'
import SurveyMatrix from './survey-matrix.vue'
import SurveyMultiBlank from './survey-multi-blank.vue'
import SurveyRandomNumber from './survey-random-number.vue'
import SurveyRate from './survey-rate.vue'
import SurveySelect from './survey-select.vue'
import SurveySignature from './survey-signature.vue'
import SurveySort from './survey-sort.vue'
import SurveyStatic from './survey-static.vue'
import SurveySubform from './survey-subform.vue'
import SurveyUpload from './survey-upload.vue'

const SurveyLocation = defineAsyncComponent(() => import('./survey-location.vue'))

const WIDGETS: Record<SurveyComponentName, Component> = {
  SurveyInput,
  SurveyColor,
  SurveyMultiBlank,
  SurveyChoice,
  SurveyHotspot,
  SurveySelect,
  SurveyRate,
  SurveySort,
  SurveyDateTime,
  SurveyMatrix,
  SurveySubform,
  SurveyBooking,
  SurveyFormula,
  SurveyUpload,
  SurveySignature,
  SurveyLocation,
  SurveyRandomNumber,
  SurveyStatic
}

export {
  SurveyBooking,
  SurveyChoice,
  SurveyColor,
  SurveyDateTime,
  SurveyFormula,
  SurveyHotspot,
  SurveyInput,
  SurveyLocation,
  SurveyMatrix,
  SurveyMultiBlank,
  SurveyRandomNumber,
  SurveyRate,
  SurveySelect,
  SurveySignature,
  SurveySort,
  SurveyStatic,
  SurveySubform,
  SurveyUpload
}

/** 获取题型对应的组件 */
export function getSurveyWidget(type: string): Component | undefined {
  const name = getQuestionTypeMeta(type)?.component
  return name ? WIDGETS[name] : undefined
}
