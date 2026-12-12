import {defineConfig,devices} from '@playwright/test';
export default defineConfig({testDir:'./qa',timeout:70000,use:{baseURL:'http://127.0.0.1:4174',...devices['iPhone 13'],browserName:'webkit',headless:true},webServer:{command:'npx vite --host 127.0.0.1 --port 4174',url:'http://127.0.0.1:4174',reuseExistingServer:false}});
