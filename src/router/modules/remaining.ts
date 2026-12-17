import { Layout } from '@/utils/router-helper'

// 静态路由 meta.title 直接写语言 key，由菜单、页签、面包屑、页面标题展示时再翻译，
// 随语言切换更新，不依赖模块加载时 i18n 是否已初始化；中文原文标题原样展示
/**
 * redirect: noredirect        当设置 noredirect 的时候该路由在面包屑导航中不可被点击
 * name:'router-name'          设定路由的名字，一定要填写不然使用<keep-alive>时会出现各种问题
 * meta : {
 hidden: true              当设置 true 的时候该路由不会再侧边栏出现 如404，login等页面(默认 false)

 alwaysShow: true          当你一个路由下面的 children 声明的路由大于1个时，自动会变成嵌套的模式，
 只有一个时，会将那个子路由当做根路由显示在侧边栏，
 若你想不管路由下面的 children 声明的个数都显示你的根路由，
 你可以设置 alwaysShow: true，这样它就会忽略之前定义的规则，
 一直显示根路由(默认 false)

 title: 'title'            设置该路由在侧边栏和面包屑中展示的名字

 icon: 'svg-name'          设置该路由的图标

 noCache: true             如果设置为true，则不会被 <keep-alive> 缓存(默认 false)

 breadcrumb: false         如果设置为false，则不会在breadcrumb面包屑中显示(默认 true)

 affix: true               如果设置为true，则会一直固定在tag项中(默认 false)

 noTagsView: true          如果设置为true，则不会出现在tag中(默认 false)

 activeMenu: '/dashboard'  显示高亮的路由路径

 followAuth: '/dashboard'  跟随哪个路由进行权限过滤

 canTo: true               设置为true即使hidden为true，也依然可以进行路由跳转(默认 false)
 }
 **/
const remainingRouter: AppRouteRecordRaw[] = [
  {
    path: '/redirect',
    component: Layout,
    name: 'RedirectRoot',
    children: [
      {
        path: '/redirect/:path(.*)',
        name: 'Redirect',
        component: () => import('@/views/Redirect/Redirect.vue'),
        meta: {}
      }
    ],
    meta: {
      hidden: true,
      noTagsView: true
    }
  },
  {
    path: '/',
    component: Layout,
    redirect: '/index',
    name: 'Home',
    meta: {},
    children: [
      {
        path: 'index',
        component: () => import('@/views/Home/Index.vue'),
        name: 'Index',
        meta: {
          title: 'router.home',
          icon: 'ep:home-filled',
          noCache: false,
          affix: true
        }
      }
    ]
  },
  {
    path: '/user',
    component: Layout,
    name: 'UserInfo',
    meta: {
      hidden: true
    },
    children: [
      {
        path: 'profile',
        component: () => import('@/views/Profile/Index.vue'),
        name: 'Profile',
        meta: {
          canTo: true,
          hidden: true,
          noTagsView: false,
          icon: 'ep:user',
          title: 'common.profile',
          viewKey: 'Profile' // 社交绑定回调后会去掉地址中的 code 等参数，使用稳定的页面实例标识，避免重建页面
        }
      },
      {
        path: 'notify-message',
        component: () => import('@/views/system/notify/my/index.vue'),
        name: 'MyNotifyMessage',
        meta: {
          canTo: true,
          hidden: true,
          noTagsView: false,
          icon: 'ep:message',
          title: '我的站内信'
        }
      }
    ]
  },
  {
    path: '/dict',
    component: Layout,
    name: 'dict',
    meta: {
      hidden: true
    },
    children: [
      {
        path: 'type/data/:dictType',
        component: () => import('@/views/system/dict/data/index.vue'),
        name: 'SystemDictData',
        meta: {
          title: '字典数据',
          noCache: true,
          hidden: true,
          canTo: true,
          icon: '',
          activeMenu: '/system/dict'
        }
      }
    ]
  },
  {
    path: '/fms/auxiliary',
    component: Layout,
    name: 'FmsAuxiliaryRoot',
    meta: {
      hidden: true
    },
    children: [
      {
        path: 'type/item/:auxiliaryTypeId',
        redirect: (to) => ({
          path: '/fms/config/auxiliary',
          query: { auxiliaryTypeId: to.params.auxiliaryTypeId }
        }),
        name: 'FmsAuxiliaryItem',
        meta: {
          title: '辅助核算项目',
          noCache: true,
          hidden: true,
          canTo: true,
          icon: '',
          activeMenu: '/fms/config/auxiliary'
        }
      }
    ]
  },
  {
    path: '/codegen',
    component: Layout,
    name: 'CodegenEdit',
    meta: {
      hidden: true
    },
    children: [
      {
        path: 'edit',
        component: () => import('@/views/infra/codegen/EditTable.vue'),
        name: 'InfraCodegenEditTable',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          icon: 'ep:edit',
          title: '修改生成配置',
          activeMenu: 'infra/codegen/index'
        }
      }
    ]
  },
  {
    path: '/job',
    component: Layout,
    name: 'JobL',
    meta: {
      hidden: true
    },
    children: [
      {
        path: 'job-log',
        component: () => import('@/views/infra/job/logger/index.vue'),
        name: 'InfraJobLog',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          icon: 'ep:edit',
          title: '调度日志',
          activeMenu: 'infra/job/index'
        }
      }
    ]
  },
  {
    path: '/login',
    component: () => import('@/views/Login/Login.vue'),
    name: 'Login',
    meta: {
      hidden: true,
      title: 'router.login',
      noTagsView: true
    }
  },
  {
    path: '/pms/kb/document/share/:token',
    component: () => import('@/views/pms/kb/document/share/index.vue'),
    name: 'PmsKnowledgeDocumentShare',
    meta: {
      hidden: true,
      title: '知识文档分享',
      noTagsView: true
    }
  },
  {
    path: '/report/aj/dashboard/designer',
    component: () => import('@/views/report/ajreport/dashboard/designer/index.vue'),
    name: 'ReportAjDashboardDesigner',
    meta: {
      hidden: true,
      title: '大屏设计器',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/dashboard/viewer',
    component: () => import('@/views/report/ajreport/dashboard/viewer/index.vue'),
    name: 'ReportAjDashboardViewer',
    meta: {
      hidden: true,
      title: '大屏预览',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/document/excel/designer',
    component: () => import('@/views/report/ajreport/document/excel/designer/index.vue'),
    name: 'ReportAjExcelDesigner',
    meta: {
      hidden: true,
      title: 'Excel 报表设计器',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/document/excel/viewer',
    component: () => import('@/views/report/ajreport/document/excel/viewer/index.vue'),
    name: 'ReportAjExcelViewer',
    meta: {
      hidden: true,
      title: 'Excel 报表预览',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/document/word/designer',
    component: () => import('@/views/report/ajreport/document/word/designer/index.vue'),
    name: 'ReportAjWordDesigner',
    meta: {
      hidden: true,
      title: 'Word 报表设计器',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/document/word/viewer',
    component: () => import('@/views/report/ajreport/document/word/viewer/index.vue'),
    name: 'ReportAjWordViewer',
    meta: {
      hidden: true,
      title: 'Word 报表预览',
      noTagsView: true,
      noCache: true
    }
  },
  // DONE @AI：pdf 是不是也改成 PDF 报表噢？套打有点怪；（已改：标题改为「PDF 报表设计器」「PDF 报表预览」，路径与路由名不变）
  {
    path: '/report/aj/document/pdf/designer',
    component: () => import('@/views/report/ajreport/document/pdf/designer/index.vue'),
    name: 'ReportAjPdfDesigner',
    meta: {
      hidden: true,
      title: 'PDF 报表设计器',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/document/pdf/viewer',
    component: () => import('@/views/report/ajreport/document/pdf/viewer/index.vue'),
    name: 'ReportAjPdfViewer',
    meta: {
      hidden: true,
      title: 'PDF 报表预览',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/share-link/:shareCode',
    component: () => import('@/views/report/ajreport/share/link/index.vue'),
    name: 'ReportAjShareLink',
    meta: {
      hidden: true,
      title: '报表分享',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/print/designer',
    component: () => import('@/views/report/ajreport/print/designer/index.vue'),
    name: 'ReportAjPrintDesigner',
    meta: {
      hidden: true,
      title: '打印模板设计器',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/report/aj/print/viewer',
    component: () => import('@/views/report/ajreport/print/viewer/index.vue'),
    name: 'ReportAjPrintViewer',
    meta: {
      hidden: true,
      title: '打印模板预览',
      noTagsView: true,
      noCache: true
    }
  },
  {
    path: '/sso',
    component: () => import('@/views/Login/Login.vue'),
    name: 'SSOLogin',
    meta: {
      hidden: true,
      title: 'router.login',
      noTagsView: true
    }
  },
  {
    path: '/social-login',
    component: () => import('@/views/Login/SocialLogin.vue'),
    name: 'SocialLogin',
    meta: {
      hidden: true,
      title: 'router.socialLogin',
      noTagsView: true
    }
  },
  {
    path: '/403',
    component: () => import('@/views/Error/403.vue'),
    name: 'NoAccess',
    meta: {
      hidden: true,
      title: '403',
      noTagsView: true
    }
  },
  {
    path: '/404',
    component: () => import('@/views/Error/404.vue'),
    name: 'NoFound',
    meta: {
      hidden: true,
      title: '404',
      noTagsView: true
    }
  },
  {
    path: '/500',
    component: () => import('@/views/Error/500.vue'),
    name: 'Error',
    meta: {
      hidden: true,
      title: '500',
      noTagsView: true
    }
  },
  {
    path: '/:pathMatch(.*)*',
    component: () => import('@/views/Error/404.vue'),
    name: '',
    meta: {
      title: '404',
      hidden: true,
      breadcrumb: false
    }
  },
  {
    path: '/bpm',
    component: Layout,
    name: 'bpm',
    meta: {
      hidden: true
    },
    children: [
      {
        path: 'manager/form/edit',
        component: () => import('@/views/bpm/form/editor/index.vue'),
        name: 'BpmFormEditor',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '设计流程表单',
          activeMenu: '/bpm/manager/form'
        }
      },
      {
        path: 'manager/definition',
        component: () => import('@/views/bpm/model/definition/index.vue'),
        name: 'BpmProcessDefinition',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '流程定义',
          activeMenu: '/bpm/manager/model'
        }
      },
      {
        path: 'process-instance/detail',
        component: () => import('@/views/bpm/processInstance/detail/index.vue'),
        name: 'BpmProcessInstanceDetail',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '流程详情',
          activeMenu: '/bpm/task/my'
        },
        props: (route) => ({
          id: route.query.id,
          taskId: route.query.taskId,
          activityId: route.query.activityId
        })
      },
      {
        path: 'process-instance/report',
        component: () => import('@/views/bpm/processInstance/report/index.vue'),
        name: 'BpmProcessInstanceReport',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '数据报表',
          activeMenu: '/bpm/manager/model'
        }
      },
      {
        path: 'oa/leave/create',
        component: () => import('@/views/bpm/oa/leave/create.vue'),
        name: 'OALeaveCreate',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '发起 OA 请假',
          activeMenu: '/bpm/oa/leave'
        }
      },
      {
        path: 'oa/leave/detail',
        component: () => import('@/views/bpm/oa/leave/detail.vue'),
        name: 'OALeaveDetail',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '查看 OA 请假',
          activeMenu: '/bpm/oa/leave'
        }
      },
      {
        path: 'manager/model/create',
        component: () => import('@/views/bpm/model/form/index.vue'),
        name: 'BpmModelCreate',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '创建流程',
          activeMenu: '/bpm/manager/model'
        }
      },
      {
        path: 'manager/model/:type/:id',
        component: () => import('@/views/bpm/model/form/index.vue'),
        name: 'BpmModelUpdate',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '修改流程',
          activeMenu: '/bpm/manager/model'
        }
      }
    ]
  },
  {
    path: '/mall/product', // 商品中心
    component: Layout,
    name: 'ProductCenter',
    meta: {
      hidden: true
    },
    children: [
      {
        path: 'spu/add',
        component: () => import('@/views/mall/product/spu/form/index.vue'),
        name: 'ProductSpuAdd',
        meta: {
          noCache: false, // 需要缓存
          hidden: true,
          canTo: true,
          icon: 'ep:edit',
          title: '商品添加',
          activeMenu: '/mall/product/spu'
        }
      },
      {
        path: 'spu/edit/:id(\\d+)',
        component: () => import('@/views/mall/product/spu/form/index.vue'),
        name: 'ProductSpuEdit',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          icon: 'ep:edit',
          title: '商品编辑',
          activeMenu: '/mall/product/spu'
        }
      },
      {
        path: 'spu/detail/:id(\\d+)',
        component: () => import('@/views/mall/product/spu/form/index.vue'),
        name: 'ProductSpuDetail',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          icon: 'ep:view',
          title: '商品详情',
          activeMenu: '/mall/product/spu'
        }
      },
      {
        path: 'property/value/:propertyId(\\d+)',
        component: () => import('@/views/mall/product/property/value/index.vue'),
        name: 'ProductPropertyValue',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          icon: 'ep:view',
          title: '商品属性值',
          activeMenu: '/product/property'
        }
      }
    ]
  },
  {
    path: '/mall/trade', // 交易中心
    component: Layout,
    name: 'TradeCenter',
    meta: {
      hidden: true
    },
    children: [
      {
        path: 'order/detail/:id(\\d+)',
        component: () => import('@/views/mall/trade/order/detail/index.vue'),
        name: 'TradeOrderDetail',
        meta: { title: '订单详情', icon: 'ep:view', activeMenu: '/mall/trade/order' }
      },
      {
        path: 'after-sale/detail/:id(\\d+)',
        component: () => import('@/views/mall/trade/after-sale/detail/index.vue'),
        name: 'TradeAfterSaleDetail',
        meta: { title: '退款详情', icon: 'ep:view', activeMenu: '/mall/trade/after-sale' }
      }
    ]
  },
  {
    path: '/member',
    component: Layout,
    name: 'MemberCenter',
    meta: { hidden: true },
    children: [
      {
        path: 'user/detail/:id',
        name: 'MemberUserDetail',
        meta: {
          title: '会员详情',
          noCache: true,
          hidden: true
        },
        component: () => import('@/views/member/user/detail/index.vue')
      }
    ]
  },
  {
    path: '/pay',
    component: Layout,
    name: 'pay',
    meta: { hidden: true },
    children: [
      {
        path: 'cashier',
        name: 'PayCashier',
        meta: {
          title: '收银台',
          noCache: true,
          hidden: true
        },
        component: () => import('@/views/pay/cashier/index.vue')
      }
    ]
  },
  {
    path: '/diy',
    name: 'DiyCenter',
    meta: { hidden: true },
    component: Layout,
    children: [
      {
        path: 'template/decorate/:id',
        name: 'DiyTemplateDecorate',
        meta: {
          title: '模板装修',
          noCache: false,
          hidden: true,
          activeMenu: '/mall/promotion/diy-template/diy-template'
        },
        component: () => import('@/views/mall/promotion/diy/template/decorate/index.vue')
      },
      {
        path: 'page/decorate/:id',
        name: 'DiyPageDecorate',
        meta: {
          title: '页面装修',
          noCache: false,
          hidden: true,
          activeMenu: '/mall/promotion/diy-template/diy-page'
        },
        component: () => import('@/views/mall/promotion/diy/page/decorate/index.vue')
      }
    ]
  },
  {
    path: '/oa',
    component: Layout,
    name: 'OaDetail',
    meta: { hidden: true },
    children: [
      {
        path: 'reimbursement/detail/:id',
        name: 'OaReimbursementDetail',
        component: () => import('@/views/oa/reimbursement/detail/index.vue'),
        meta: {
          title: '费用报销',
          hidden: true,
          noCache: true,
          activeMenu: '/oa/process/reimbursement'
        }
      },
      {
        path: 'overtime/detail/:id',
        name: 'OaOvertimeApplyDetail',
        component: () => import('@/views/oa/overtime/detail/index.vue'),
        meta: { title: '加班申请', hidden: true, noCache: true, activeMenu: '/oa/process/overtime' }
      },
      {
        path: 'leave/detail/:id',
        name: 'OaLeaveApplyDetail',
        component: () => import('@/views/oa/leave/detail/index.vue'),
        meta: { title: '请假申请', hidden: true, noCache: true, activeMenu: '/oa/process/leave' }
      },
      {
        path: 'regular/detail/:id',
        name: 'OaRegularApplyDetail',
        component: () => import('@/views/oa/regular/detail/index.vue'),
        meta: { title: '转正申请', hidden: true, noCache: true, activeMenu: '/oa/process/regular' }
      },
      {
        path: 'resign/detail/:id',
        name: 'OaResignApplyDetail',
        component: () => import('@/views/oa/resign/detail/index.vue'),
        meta: { title: '离职申请', hidden: true, noCache: true, activeMenu: '/oa/process/resign' }
      },
      {
        path: 'discussion/detail/:id',
        name: 'OaDiscussionDetail',
        component: () => import('@/views/oa/discussion/detail/index.vue'),
        meta: {
          title: '讨论详情',
          hidden: true,
          noCache: true,
          activeMenu: '/oa/discussion/list'
        }
      }
    ]
  },
  {
    path: '/pms',
    component: Layout,
    name: 'PmsCenter',
    meta: { hidden: true },
    children: [
      {
        path: 'pm/iteration/detail/:id(\\d+)',
        name: 'PmsIterationDetail',
        meta: {
          title: '迭代详情',
          noCache: true,
          hidden: true,
          activeMenu: '/pms/pm/project/list'
        },
        component: () => import('@/views/pms/pm/iteration/detail/index.vue')
      },
      {
        path: 'pm/project/detail/:id(\\d+)',
        name: 'PmsProjectDetail',
        meta: {
          title: '项目详情',
          noCache: true,
          hidden: true,
          viewKey: 'PmsProjectDetail',
          activeMenu: '/pms/pm/project/list'
        },
        component: () => import('@/views/pms/pm/project/detail/index.vue')
      },
      {
        path: 'pm/project/config/:id(\\d+)',
        name: 'PmsProjectConfig',
        meta: {
          title: '项目设置',
          noCache: true,
          hidden: true,
          activeMenu: '/pms/pm/project/list'
        },
        component: () => import('@/views/pms/pm/project/config/index.vue')
      },
      {
        path: 'kb/library/:libraryId(\\d+)',
        name: 'PmsKnowledgeLibraryDetail',
        meta: {
          title: '知识库详情',
          noCache: true,
          hidden: true,
          canTo: true,
          viewKey: 'PmsKnowledgeDocument',
          activeMenu: '/pms/kb/library'
        },
        component: () => import('@/views/pms/kb/document/index.vue')
      },
      {
        path: 'kb/library/:libraryId(\\d+)/folder/:folderId(\\d+)',
        name: 'PmsKnowledgeFolderDetail',
        meta: {
          title: '文件夹详情',
          noCache: true,
          hidden: true,
          canTo: true,
          viewKey: 'PmsKnowledgeDocument',
          activeMenu: '/pms/kb/library'
        },
        component: () => import('@/views/pms/kb/document/index.vue')
      },
      {
        path: 'kb/library/:libraryId(\\d+)/document/:documentId(\\d+)',
        name: 'PmsKnowledgeDocumentDetail',
        meta: {
          title: '文档详情',
          noCache: true,
          hidden: true,
          canTo: true,
          viewKey: 'PmsKnowledgeDocument',
          activeMenu: '/pms/kb/library'
        },
        component: () => import('@/views/pms/kb/document/index.vue')
      }
    ]
  },
  {
    path: '/crm',
    component: Layout,
    name: 'CrmCenter',
    meta: { hidden: true },
    children: [
      {
        path: 'clue/detail/:id',
        name: 'CrmClueDetail',
        meta: {
          title: '线索详情',
          noCache: true,
          hidden: true,
          activeMenu: '/crm/clue'
        },
        component: () => import('@/views/crm/clue/detail/index.vue')
      },
      {
        path: 'customer/detail/:id',
        name: 'CrmCustomerDetail',
        meta: {
          title: '客户详情',
          noCache: true,
          hidden: true,
          activeMenu: '/crm/customer'
        },
        component: () => import('@/views/crm/customer/detail/index.vue')
      },
      {
        path: 'business/detail/:id',
        name: 'CrmBusinessDetail',
        meta: {
          title: '商机详情',
          noCache: true,
          hidden: true,
          activeMenu: '/crm/business'
        },
        component: () => import('@/views/crm/business/detail/index.vue')
      },
      {
        path: 'contract/detail/:id',
        name: 'CrmContractDetail',
        meta: {
          title: '合同详情',
          noCache: true,
          hidden: true,
          activeMenu: '/crm/contract'
        },
        component: () => import('@/views/crm/contract/detail/index.vue')
      },
      {
        path: 'receivable-plan/detail/:id',
        name: 'CrmReceivablePlanDetail',
        meta: {
          title: '回款计划详情',
          noCache: true,
          hidden: true,
          activeMenu: '/crm/receivable-plan'
        },
        component: () => import('@/views/crm/receivable/plan/detail/index.vue')
      },
      {
        path: 'receivable/detail/:id',
        name: 'CrmReceivableDetail',
        meta: {
          title: '回款详情',
          noCache: true,
          hidden: true,
          activeMenu: '/crm/receivable'
        },
        component: () => import('@/views/crm/receivable/detail/index.vue')
      },
      {
        path: 'contact/detail/:id',
        name: 'CrmContactDetail',
        meta: {
          title: '联系人详情',
          noCache: true,
          hidden: true,
          activeMenu: '/crm/contact'
        },
        component: () => import('@/views/crm/contact/detail/index.vue')
      },
      {
        path: 'product/detail/:id',
        name: 'CrmProductDetail',
        meta: {
          title: '产品详情',
          noCache: true,
          hidden: true,
          activeMenu: '/crm/product'
        },
        component: () => import('@/views/crm/product/detail/index.vue')
      }
    ]
  },
  {
    path: '/hrm',
    component: Layout,
    name: 'HrmCenter',
    meta: { hidden: true },
    children: [
      {
        path: 'portal/opening-guide',
        name: 'HrmPortalOpeningGuide',
        meta: {
          title: '员工端开通引导',
          noCache: true,
          hidden: true,
          activeMenu: '/hrm/portal/home'
        },
        component: () => import('@/views/hrm/portal/opening-guide/index.vue')
      },
      {
        path: 'recruit/post/detail/:id',
        name: 'HrmRecruitPostDetail',
        meta: {
          title: '招聘职位详情',
          noCache: true,
          hidden: true,
          activeMenu: '/hrm/recruit/post'
        },
        component: () => import('@/views/hrm/recruit/post/detail/index.vue')
      },
      {
        path: 'recruit/candidate/detail/:id',
        name: 'HrmRecruitCandidateDetail',
        meta: {
          title: '招聘候选人详情',
          noCache: true,
          hidden: true,
          activeMenu: '/hrm/recruit/candidate'
        },
        component: () => import('@/views/hrm/recruit/candidate/detail/index.vue')
      },
      {
        path: 'employee/detail/:id',
        name: 'HrmEmployeeDetail',
        meta: {
          title: '员工档案详情',
          noCache: true,
          hidden: true,
          activeMenu: '/hrm/employee/list'
        },
        component: () => import('@/views/hrm/employee/detail/index.vue')
      },
      {
        path: 'dept/detail/:id',
        name: 'HrmDeptDetail',
        meta: {
          title: '组织详情',
          noCache: true,
          hidden: true,
          activeMenu: '/hrm/dept'
        },
        component: () => import('@/views/hrm/dept/detail/index.vue')
      },
      {
        path: 'attendance/month/detail/:employeeId',
        name: 'HrmAttendanceMonthDetail',
        meta: {
          title: '月度考勤详情',
          noCache: true,
          hidden: true,
          activeMenu: '/hrm/attendance/month'
        },
        component: () => import('@/views/hrm/attendance/month/detail/index.vue')
      },
      {
        path: 'performance/plan/detail/:id',
        name: 'HrmPerformancePlanDetail',
        meta: {
          title: '绩效计划详情',
          noCache: true,
          hidden: true,
          activeMenu: '/hrm/performance/plan'
        },
        component: () => import('@/views/hrm/performance/plan/detail/index.vue')
      },
      {
        path: 'performance/plan/form',
        name: 'HrmPerformancePlanForm',
        meta: {
          title: 'KPI 考核配置',
          noCache: true,
          hidden: true,
          canTo: true,
          activeMenu: '/hrm/performance/plan'
        },
        component: () => import('@/views/hrm/performance/plan/form/index.vue')
      },
      {
        path: 'performance/assessment/employee/:employeeId',
        name: 'HrmPerformanceAssessmentEmployee',
        meta: {
          title: '员工绩效档案',
          noCache: true,
          hidden: true,
          activeMenu: '/hrm/performance/assessment'
        },
        component: () => import('@/views/hrm/performance/assessment/employee/index.vue')
      },
      {
        path: 'performance/assessment/detail/:id',
        name: 'HrmPerformanceAssessmentDetail',
        meta: {
          title: '员工考核详情',
          noCache: true,
          hidden: true,
          activeMenu: '/hrm/performance/assessment'
        },
        component: () => import('@/views/hrm/performance/assessment/detail/index.vue')
      },
      {
        path: 'insurance/month-record/detail/:id',
        name: 'HrmInsuranceMonthRecordDetail',
        meta: {
          title: '月度社保详情',
          noCache: true,
          hidden: true,
          activeMenu: '/hrm/insurance/month-record'
        },
        component: () => import('@/views/hrm/insurance/month-record/detail/index.vue')
      },
      {
        path: 'salary/employee-info/detail/:id',
        name: 'HrmSalaryEmployeeInfoDetail',
        meta: {
          title: '薪资档案详情',
          noCache: true,
          hidden: true,
          activeMenu: '/hrm/salary/employee-info'
        },
        component: () => import('@/views/hrm/salary/employee-info/detail/index.vue')
      },
      {
        path: 'salary/history/detail/:id',
        name: 'HrmSalaryHistoryDetail',
        meta: {
          title: '历史工资详情',
          noCache: true,
          hidden: true,
          activeMenu: '/hrm/salary/history'
        },
        component: () => import('@/views/hrm/salary/month-record/detail/index.vue')
      },
      {
        path: 'salary/slip/detail/:id',
        name: 'HrmSalarySlipSendRecordDetail',
        meta: {
          title: '工资条发放详情',
          noCache: true,
          hidden: true,
          activeMenu: '/hrm/salary/slip'
        },
        component: () => import('@/views/hrm/salary/slip/send-record/detail/index.vue')
      }
    ]
  },
  {
    path: '/ai1',
    component: Layout,
    name: 'Ai',
    meta: {
      hidden: true
    },
    children: [
      {
        path: 'knowledge/document',
        component: () => import('@/views/ai1/knowledge/my/document/index.vue'),
        name: 'AiKnowledgeDocument',
        meta: {
          title: '知识库文档',
          icon: 'ep:document',
          noCache: false,
          activeMenu: '/ai1/knowledge'
        }
      },
      {
        path: 'knowledge/document/create',
        component: () => import('@/views/ai1/knowledge/my/document/form/index.vue'),
        name: 'AiKnowledgeDocumentCreate',
        meta: {
          title: '创建文档',
          icon: 'ep:plus',
          noCache: true,
          hidden: true,
          activeMenu: '/ai1/knowledge'
        }
      },
      {
        path: 'knowledge/document/update',
        component: () => import('@/views/ai1/knowledge/my/document/form/index.vue'),
        name: 'AiKnowledgeDocumentUpdate',
        meta: {
          title: '修改文档',
          icon: 'ep:edit',
          noCache: true,
          hidden: true,
          activeMenu: '/ai1/knowledge'
        }
      },
      {
        path: 'knowledge/retrieval',
        component: () => import('@/views/ai1/knowledge/my/retrieval/index.vue'),
        name: 'AiKnowledgeRetrieval',
        meta: {
          title: '文档召回测试',
          icon: 'ep:search',
          noCache: true,
          hidden: true,
          activeMenu: '/ai1/knowledge'
        }
      },
      {
        path: 'knowledge/chunk',
        component: () => import('@/views/ai1/knowledge/my/chunk/index.vue'),
        name: 'AiKnowledgeChunk',
        meta: {
          title: '知识库分段',
          icon: 'ep:tickets',
          noCache: true,
          hidden: true,
          activeMenu: '/ai1/knowledge'
        }
      },
      {
        path: 'workflow/create',
        component: () => import('@/views/ai1/workflow/form/index.vue'),
        name: 'AiWorkflowCreate',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '设计 AI 工作流',
          activeMenu: '/ai1/workflow'
        }
      },
      {
        path: 'workflow/:type/:id',
        component: () => import('@/views/ai1/workflow/form/index.vue'),
        name: 'AiWorkflowUpdate',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '设计 AI 工作流',
          activeMenu: '/ai1/workflow'
        }
      },
      {
        path: 'skill/file/:skillId',
        component: () => import('@/views/ai1/skill/file/index.vue'),
        name: 'AiSkillFile',
        meta: {
          title: '技能文件',
          noCache: true,
          hidden: true,
          activeMenu: '/ai1/skill'
        }
      },
      {
        path: 'agent/design',
        component: () => import('@/views/ai1/agent/form/index.vue'),
        name: 'AiAgentDesignCreate',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '编排 Agent',
          activeMenu: '/ai1/agent'
        }
      },
      {
        path: 'agent/design/:id',
        component: () => import('@/views/ai1/agent/form/index.vue'),
        name: 'AiAgentDesign',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          title: '编排 Agent',
          activeMenu: '/ai1/agent'
        }
      },
      // 市场：独立隐藏路由 {x}/market（创作类为 creation/{x}/market），入口为个人列表、创作页的右上按钮；
      // 页内不放返回按钮，activeMenu 指向实际入口菜单。管理页由后端菜单 {x}/manager 提供，这里不重复注册
      {
        path: 'agent/market',
        component: () => import('@/views/ai1/agent/market/index.vue'),
        name: 'AiAgentMarket',
        meta: {
          title: 'Agent 市场',
          noCache: true,
          hidden: true,
          activeMenu: '/ai1/agent'
        }
      },
      {
        path: 'skill/market',
        component: () => import('@/views/ai1/skill/market/index.vue'),
        name: 'AiSkillMarket',
        meta: {
          title: 'Skills 市场',
          noCache: true,
          hidden: true,
          activeMenu: '/ai1/skill'
        }
      },
      {
        path: 'mcp/market',
        component: () => import('@/views/ai1/mcp/market/index.vue'),
        name: 'AiMcpMarket',
        meta: {
          title: 'MCP 市场',
          noCache: true,
          hidden: true,
          activeMenu: '/ai1/mcp'
        }
      },
      {
        path: 'workflow/market',
        component: () => import('@/views/ai1/workflow/market/index.vue'),
        name: 'AiWorkflowMarket',
        meta: {
          title: '工作流广场',
          noCache: true,
          hidden: true,
          activeMenu: '/ai1/workflow'
        }
      },
      {
        path: 'tool/market',
        component: () => import('@/views/ai1/tool/market/index.vue'),
        name: 'AiToolMarket',
        meta: {
          title: '工具市场',
          noCache: true,
          hidden: true,
          activeMenu: '/ai1/tool'
        }
      },
      {
        path: 'knowledge/market',
        component: () => import('@/views/ai1/knowledge/market/index.vue'),
        name: 'AiKnowledgeMarket',
        meta: {
          title: '知识库市场',
          noCache: true,
          hidden: true,
          activeMenu: '/ai1/knowledge'
        }
      },
      {
        path: 'creation/image/market',
        component: () => import('@/views/ai1/creation/image/market/index.vue'),
        name: 'AiImageMarket',
        meta: {
          title: '图片市场',
          noCache: true,
          hidden: true,
          activeMenu: '/ai1/creation/image'
        }
      },
      {
        path: 'creation/music/market',
        component: () => import('@/views/ai1/creation/music/market/index.vue'),
        name: 'AiMusicMarket',
        meta: {
          title: '音乐市场',
          noCache: true,
          hidden: true,
          activeMenu: '/ai1/creation/music'
        }
      },
      {
        path: 'creation/video/market',
        component: () => import('@/views/ai1/creation/video/market/index.vue'),
        name: 'AiVideoMarket',
        meta: {
          title: '视频市场',
          noCache: true,
          hidden: true,
          activeMenu: '/ai1/creation/video'
        }
      },
      {
        path: 'creation/drama/market',
        component: () => import('@/views/ai1/creation/drama/market/index.vue'),
        name: 'AiDramaMarket',
        meta: {
          title: '短剧市场',
          noCache: true,
          hidden: true,
          activeMenu: '/ai1/creation/drama'
        }
      },
      // AI 创作：短剧项目表单（新建、编辑），可刷新、返回
      {
        path: 'creation/drama/project/create',
        component: () => import('@/views/ai1/creation/drama/project/form/index.vue'),
        name: 'AiDramaProjectCreate',
        meta: {
          title: '新建短剧',
          noCache: true,
          hidden: true,
          canTo: true,
          activeMenu: '/ai1/creation/drama'
        }
      },
      {
        path: 'creation/drama/project/:id',
        component: () => import('@/views/ai1/creation/drama/project/form/index.vue'),
        name: 'AiDramaProject',
        meta: {
          title: '短剧项目',
          noCache: true,
          hidden: true,
          canTo: true,
          activeMenu: '/ai1/creation/drama'
        }
      }
    ]
  },
  {
    path: '/iot',
    component: Layout,
    name: 'IOT',
    meta: {
      hidden: true
    },
    children: [
      {
        path: 'product/product/detail/:id',
        name: 'IoTProductDetail',
        meta: {
          title: '产品详情',
          noCache: true,
          hidden: true,
          activeMenu: '/iot/device/product'
        },
        component: () => import('@/views/iot/product/product/detail/index.vue')
      },
      {
        path: 'device/detail/:id',
        name: 'IoTDeviceDetail',
        meta: {
          title: '设备详情',
          noCache: true,
          hidden: true,
          activeMenu: '/iot/device/device'
        },
        component: () => import('@/views/iot/device/device/detail/index.vue')
      },
      {
        path: 'ota/operation/firmware/detail/:id',
        name: 'IoTOtaFirmwareDetail',
        meta: {
          title: '固件详情',
          noCache: true,
          hidden: true,
          activeMenu: '/iot/operation/ota/firmware'
        },
        component: () => import('@/views/iot/ota/firmware/detail/index.vue')
      }
    ]
  },
  {
    path: '/mes',
    component: Layout,
    name: 'MesWmRouter',
    meta: {
      hidden: true
    },
    children: [
      {
        path: 'wm/warehouse/location',
        component: () => import('@/views/mes/wm/warehouse/location/index.vue'),
        name: 'MesWmLocation',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          icon: '',
          title: '库区设置',
          activeMenu: '/mes/wm/warehouse'
        }
      },
      {
        path: 'wm/warehouse/area',
        component: () => import('@/views/mes/wm/warehouse/area/index.vue'),
        name: 'MesWmArea',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          icon: '',
          title: '库位设置',
          activeMenu: '/mes/wm/warehouse'
        }
      },
      {
        path: 'pro/task/gantt-edit',
        component: () => import('@/views/mes/pro/task/edit/index.vue'),
        name: 'MesProTaskGanttEdit',
        meta: {
          noCache: true,
          hidden: true,
          canTo: true,
          icon: '',
          title: '甘特图编辑',
          activeMenu: '/mes/pro/task'
        }
      }
    ]
  },
  {
    path: '/im',
    name: 'Im',
    redirect: '/im/home/conversation',
    meta: { hidden: true, title: 'IM 即时通讯' },
    children: [
      {
        path: 'home',
        component: () => import('@/views/im/home/index.vue'),
        name: 'ImHome',
        redirect: '/im/home/conversation',
        meta: { hidden: true, title: '聊天' },
        children: [
          {
            path: 'conversation',
            component: () => import('@/views/im/home/pages/conversation/index.vue'),
            name: 'ImHomeConversation',
            meta: { hidden: true, title: '消息' }
          },
          {
            path: 'contact',
            component: () => import('@/views/im/home/pages/contact/index.vue'),
            name: 'ImHomeContact',
            meta: { hidden: true, title: '通讯录' }
          }
        ]
      }
    ]
  }
]

export default remainingRouter
