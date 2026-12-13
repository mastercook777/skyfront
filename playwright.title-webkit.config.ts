import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./e2e',testMatch:'title-webkit.spec.ts',timeout:45000,use:{browserName:'webkit',baseURL:'http://127.0.0.1:4173',headless:true,hasTouch:true,isMobile:true},webServer:{command:'npm run preview -- --port 4173',url:'http://127.0.0.1:4173',reuseExistingServer:!process.env.CI}});
