import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'

export async function createApp(quiet = false) {
  const app = await NestFactory.create(AppModule, { logger: quiet ? false : ['log', 'error', 'warn'] })
  app.setGlobalPrefix('api')
  app.enableShutdownHooks()
  return app
}
