import {defineConfig} from '@playwright/test'
export default defineConfig({
 testDir:'tests',
 use:{baseURL:'http://localhost:4173',launchOptions:{args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}},
 webServer:{command:'npm run preview -- --port 4173 --strictPort',url:'http://localhost:4173',reuseExistingServer:!process.env.CI},
 workers:2,
})
