import { createApp } from './app'

async function bootstrap() {
  const port = Number(process.env.PORT ?? 3000)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT 必须是1至65535之间的整数。')
  }
  const host = process.env.HOST || '127.0.0.1'
  const app = await createApp()
  await app.listen(port, host)
  console.log(`价哨后端已启动：http://${host}:${port}/api/health`)
}

void bootstrap().catch(error => {
  console.error('价哨后端启动失败：', error)
  process.exitCode = 1
})
