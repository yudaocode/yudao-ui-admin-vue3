<script lang="ts" setup>
import type { HrmEmployeeCertificateRespVO } from '@/api/hrm/employee/certificate'
import type { HrmEmployeeContactRespVO } from '@/api/hrm/employee/contact'
import type { HrmEmployeeFieldConfigRespVO } from '@/api/hrm/employee/config'
import type { HrmEmployeeEducationExperienceRespVO } from '@/api/hrm/employee/education-experience'
import type { HrmEmployeeTrainingExperienceRespVO } from '@/api/hrm/employee/training-experience'
import type { HrmEmployeeWorkExperienceRespVO } from '@/api/hrm/employee/work-experience'
import type { HrmPortalEmployeeRespVO } from '@/api/hrm/portal/employee'
import { getEmployeeCertificateList } from '@/api/hrm/portal/employee/certificate'
import { getEmployeeContactList } from '@/api/hrm/portal/employee/contact'
import { getEmployeeEducationExperienceList } from '@/api/hrm/portal/employee/education-experience'
import { getEmployeeTrainingExperienceList } from '@/api/hrm/portal/employee/training-experience'
import { getEmployeeWorkExperienceList } from '@/api/hrm/portal/employee/work-experience'
import { DICT_TYPE } from '@/utils/constants'
import {
  formatEmployeeIdType,
  formatHrmDate,
  formatHrmDateTime,
  formatHrmDateRange
} from '@/views/hrm/utils'

defineOptions({ name: 'HrmPortalEmployeeBaseInfo' })

const props = defineProps<{
  employee: Partial<HrmPortalEmployeeRespVO>
  fieldConfigList: HrmEmployeeFieldConfigRespVO[]
}>()
const emit = defineEmits<{
  edit: []
}>() // 定义 edit 事件

const loading = ref(false) // 列表加载中
const educationExperienceList = ref<HrmEmployeeEducationExperienceRespVO[]>([]) // 教育经历列表
const workExperienceList = ref<HrmEmployeeWorkExperienceRespVO[]>([]) // 工作经历列表
const certificateList = ref<HrmEmployeeCertificateRespVO[]>([]) // 证书列表
const trainingExperienceList = ref<HrmEmployeeTrainingExperienceRespVO[]>([]) // 培训经历列表
const contactList = ref<HrmEmployeeContactRespVO[]>([]) // 联系人列表
const hasEditableFields = computed(() => props.fieldConfigList.some((field) => field.editable)) // 是否存在可编辑字段
const visibleFieldNames = computed(
  () => new Set(props.fieldConfigList.filter((field) => field.visible).map((field) => field.name))
)
const hasVisibleContactFields = computed(
  () => isVisible('mobile') || isVisible('email') || isVisible('address')
)
const employeeReminder = computed(() =>
  hasEditableFields.value
    ? '可编辑的信息由公司管理员设置，如有问题，请联系公司管理员。'
    : '您的编辑权限已被管理员关闭，如有问题，请联系公司管理员。'
)

/** 判断字段是否允许员工查看 */
function isVisible(name: string) {
  return visibleFieldNames.value.has(name)
}

/** 获得员工个人信息各子模块 */
async function getList() {
  loading.value = true
  try {
    const [educationExperiences, workExperiences, certificates, trainingExperiences, contacts] =
      await Promise.all([
        getEmployeeEducationExperienceList(),
        getEmployeeWorkExperienceList(),
        getEmployeeCertificateList(),
        getEmployeeTrainingExperienceList(),
        getEmployeeContactList()
      ])
    educationExperienceList.value = educationExperiences
    workExperienceList.value = workExperiences
    certificateList.value = certificates
    trainingExperienceList.value = trainingExperiences
    contactList.value = contacts
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(getList)

defineExpose({ getList })
</script>

<template>
  <div v-loading="loading">
    <ElAlert :title="employeeReminder" type="info" show-icon :closable="false" class="mb-15px" />

    <ContentWrap title="基本信息">
      <template #header>
        <ElButton
          v-if="hasEditableFields"
          v-hasPermi="['hrm:portal:employee:update']"
          class="ml-auto"
          link
          type="primary"
          @click="emit('edit')"
        >
          编辑
        </ElButton>
      </template>
      <ElDescriptions :column="4" border>
        <ElDescriptionsItem v-if="isVisible('name')" label="姓名">
          {{ employee.name }}
        </ElDescriptionsItem>
        <ElDescriptionsItem v-if="isVisible('sex')" label="性别">
          <DictTag
            v-if="employee.sex != null"
            :type="DICT_TYPE.SYSTEM_USER_SEX"
            :value="employee.sex"
          />
        </ElDescriptionsItem>
        <ElDescriptionsItem v-if="isVisible('birthday')" label="出生时间">
          {{ formatHrmDateTime(employee.birthday) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem v-if="isVisible('age')" label="年龄">
          {{ employee.age }}
        </ElDescriptionsItem>
        <ElDescriptionsItem v-if="isVisible('country')" label="国家或地区">
          {{ employee.country }}
        </ElDescriptionsItem>
        <ElDescriptionsItem v-if="isVisible('nation')" label="民族">
          {{ employee.nation }}
        </ElDescriptionsItem>
        <ElDescriptionsItem v-if="isVisible('nativePlace')" label="籍贯">
          {{ employee.nativePlace }}
        </ElDescriptionsItem>
        <ElDescriptionsItem v-if="isVisible('highestEducation')" label="最高学历">
          <DictTag
            v-if="employee.highestEducation != null"
            :type="DICT_TYPE.HRM_EMPLOYEE_EDUCATION"
            :value="employee.highestEducation"
          />
        </ElDescriptionsItem>
        <ElDescriptionsItem v-if="isVisible('idType')" label="证件类型">
          {{ formatEmployeeIdType(employee.idType) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem v-if="isVisible('idNumber')" label="证件号码">
          {{ employee.idNumber }}
        </ElDescriptionsItem>
      </ElDescriptions>
    </ContentWrap>

    <ContentWrap v-if="hasVisibleContactFields" title="通讯信息">
      <ElDescriptions :column="4" border>
        <ElDescriptionsItem v-if="isVisible('mobile')" label="手机号">
          {{ employee.mobile }}
        </ElDescriptionsItem>
        <ElDescriptionsItem v-if="isVisible('email')" label="邮箱">
          {{ employee.email }}
        </ElDescriptionsItem>
        <ElDescriptionsItem v-if="isVisible('address')" label="户籍地址" :span="4">
          {{ employee.address }}
        </ElDescriptionsItem>
      </ElDescriptions>
    </ContentWrap>

    <ContentWrap title="教育经历">
      <ElTable v-if="educationExperienceList.length" :data="educationExperienceList" border>
        <ElTableColumn label="学历" width="110">
          <template #default="{ row }">
            <DictTag :type="DICT_TYPE.HRM_EMPLOYEE_EDUCATION" :value="row.education" />
          </template>
        </ElTableColumn>
        <ElTableColumn label="毕业院校" prop="graduateSchool" min-width="160" />
        <ElTableColumn label="专业" prop="major" min-width="130" />
        <ElTableColumn label="入学日期" width="120">
          <template #default="{ row }">{{ formatHrmDate(row.admissionTime) }}</template>
        </ElTableColumn>
        <ElTableColumn label="毕业日期" width="120">
          <template #default="{ row }">{{ formatHrmDate(row.graduationTime) }}</template>
        </ElTableColumn>
      </ElTable>
      <ElEmpty v-else :image-size="70" description="暂无数据" />
    </ContentWrap>

    <ContentWrap title="工作经历">
      <ElTable v-if="workExperienceList.length" :data="workExperienceList" border>
        <ElTableColumn label="工作单位" prop="workUnit" min-width="170" />
        <ElTableColumn label="职务" prop="postName" min-width="130" />
        <ElTableColumn label="开始日期" width="120">
          <template #default="{ row }">{{ formatHrmDate(row.startTime) }}</template>
        </ElTableColumn>
        <ElTableColumn label="结束日期" width="120">
          <template #default="{ row }">{{ formatHrmDate(row.endTime) }}</template>
        </ElTableColumn>
        <ElTableColumn label="离职原因" prop="reason" min-width="180" />
      </ElTable>
      <ElEmpty v-else :image-size="70" description="暂无数据" />
    </ContentWrap>

    <ContentWrap title="证书/证件">
      <ElTable v-if="certificateList.length" :data="certificateList" border>
        <ElTableColumn label="证书名称" prop="name" min-width="160" />
        <ElTableColumn label="级别" prop="level" width="110" />
        <ElTableColumn label="证书编号" prop="no" min-width="150" />
        <ElTableColumn label="发证机构" prop="issuingAuthority" min-width="150" />
        <ElTableColumn label="发证日期" width="120">
          <template #default="{ row }">{{ formatHrmDate(row.issuingTime) }}</template>
        </ElTableColumn>
      </ElTable>
      <ElEmpty v-else :image-size="70" description="暂无数据" />
    </ContentWrap>

    <ContentWrap title="培训经历">
      <ElTable v-if="trainingExperienceList.length" :data="trainingExperienceList" border>
        <ElTableColumn label="培训课程" prop="course" min-width="150" />
        <ElTableColumn label="培训机构" prop="organizationName" min-width="150" />
        <ElTableColumn label="培训时间" min-width="230">
          <template #default="{ row }">
            {{ formatHrmDateRange(row.startTime, row.endTime) }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="培训成绩" prop="result" width="110" />
        <ElTableColumn label="培训证书" prop="certificateName" min-width="150" />
      </ElTable>
      <ElEmpty v-else :image-size="70" description="暂无数据" />
    </ContentWrap>

    <ContentWrap title="联系人">
      <ElTable v-if="contactList.length" :data="contactList" border>
        <ElTableColumn label="联系人" prop="name" width="120" />
        <ElTableColumn label="关系" prop="relation" width="100" />
        <ElTableColumn label="联系电话" prop="phone" width="140" />
        <ElTableColumn label="工作单位" prop="workUnit" min-width="150" />
        <ElTableColumn label="联系地址" prop="address" min-width="180" />
      </ElTable>
      <ElEmpty v-else :image-size="70" description="暂无数据" />
    </ContentWrap>
  </div>
</template>
