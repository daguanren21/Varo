import { env } from 'node:process'
import manifest from './app.manifest.json'

export default {
  ...manifest,
  ...(env.WEAPP_ROBOT_CHAT === '1'
    ? {
        pages: ['pages/robot/index', ...manifest.pages],
        plugins: {
          varoRobot: { version: '1.1.15', provider: 'wx8c631f7e9f2465e1' },
        },
      }
    : {}),
}
