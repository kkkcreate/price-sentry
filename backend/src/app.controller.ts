import { Controller, Get } from '@nestjs/common'

@Controller()
export class AppController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'price-sentry-backend',
      version: '0.1.0',
      timestamp: new Date().toISOString(),
    }
  }

  @Get('capabilities')
  capabilities() {
    return {
      stage: 'scaffold',
      features: {
        database: false,
        productMonitoring: false,
        scheduledJobs: false,
        wechatNotifications: false,
        authentication: false,
      },
      message: '后端基础项目已建立，商品数据仍由前端本地管理，真实服务尚未接入。',
    }
  }
}
