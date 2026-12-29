import {defineConfig} from '@playwright/test'

const crossBrowser = /draw room and wall|mobile catalog|challenge progress|copy and reorder|modal focus|keyboard precision|recover the active|build a room and wall by keyboard|edit room corners by keyboard|dimension shared walls|snap endpoints|mobile object search|wheel zoom|clipboard unavailable|move a room|trace the floor below|isolat|compact 3D|duplicate with openings|choose a light tone|hide names in image|export a scale bar|library backup includes|lock on canvas|Escape cancels the current plan|change a door swing|keyboard camera controls|retry a failed autosave|switch roof styles/

export default defineConfig({
  testDir: 'tests',
  use: {baseURL: 'http://localhost:4173'},
  projects: [
    {
      name: 'chromium',
      use: {
        browserName: 'chromium',
        launchOptions: {args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}
      }
    },
    {name: 'firefox', grep: crossBrowser, use: {browserName: 'firefox'}},
    {name: 'webkit', grep: crossBrowser, use: {browserName: 'webkit'}}
  ],
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI
  },
  workers: 2
})
