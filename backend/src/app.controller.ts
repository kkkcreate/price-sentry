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
      stage: 'share-resolution',
      features: {
        database: false,
        productMonitoring: false,
        scheduledJobs: false,
        wechatNotifications: false,
        authentication: false,
        shareLinkParsing: true,
        taobaoProviderConfigured: Boolean(process.env.DATAOKE_APP_KEY && process.env.DATAOKE_APP_SECRET),
        jdCommandParsing: false,
      },
      message: '支持分享链接解析和公开商品信息读取；淘宝纯口令需要数据接口配置。持续监控和微信通知尚未接入。',
    }
  }
}
