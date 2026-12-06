import { defineConfig } from '@playwright/test';

export default defineConfig({
 testDir:'./tests/browser',
 timeout:60_000,
 use:{baseURL:'http://localhost:5173', reducedMotion:'reduce', launchOptions:process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:{}},
 webServer:{command:'npm run dev',url:'http://localhost:5173',reuseExistingServer:!process.env.CI},
});
