import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import AutoImport from 'unplugin-auto-import/vite';
import Components from 'unplugin-vue-components/vite';
import { VantResolver } from '@vant/auto-import-resolver';
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons';

export default defineConfig((env) => {
  const viteEnv = loadEnv(env.mode, path.resolve(__dirname, '../../')) as unknown as ImportMetaEnv;
  // 移动端部署路径（与 shared/utils/gtm-device 中的 GTM_MOBILE_PATH 规则一致）
  const mobilePath = viteEnv.VITE_GTM_MOBILE_PATH || `${viteEnv.VITE_GTM_PUBLIC_PATH || '/gtm/'}m/`;

  return {
    root: path.resolve(__dirname),
    envDir: path.resolve(__dirname, '../../'),
    publicDir: path.resolve(__dirname, '../../public'),
    resolve: {
      alias: {
        '@': path.resolve(process.cwd(), 'src'),
        '@root': path.resolve(__dirname, '../../src'),
        '@chatbi/shared': path.resolve(__dirname, '../shared/src'),
      },
      dedupe: ['vue', 'pinia', 'vue-router'],
    },
    plugins: [
      vue(),
      AutoImport({
        // importStyle: false — CSS 已通过 main.ts 的 import 'vant/lib/index.css' 全量加载，
        // 若开启自动按需导入会导致 Popup CSS 重复加载并覆盖 Toast 的暗色背景（白字白底不可见）
        resolvers: [VantResolver({ importStyle: false })],
      }),
      Components({
        resolvers: [VantResolver({ importStyle: false })],
      }),
      createSvgIconsPlugin({
        iconDirs: [
          path.resolve(process.cwd(), '../shared/src/icons/chatIcons'),
          path.resolve(process.cwd(), '../shared/src/icons'),
        ],
        symbolId: 'icon-[name]',
      }),
      // basicSsl(),
    ],
    css: {
      preprocessorOptions: {
        less: {
          additionalData: `
            @import "${path.resolve(__dirname, '../shared/src/styles/common.less')}";
            @import "${path.resolve(__dirname, '../shared/src/styles/mixins.less')}";
            @import "${path.resolve(__dirname, 'src/styles/mobile-var.less')}";
            @import "${path.resolve(__dirname, '../shared/src/styles/gtm-tokens.less')}";
            @import "${path.resolve(__dirname, 'src/styles/gtm-theme.less')}";
          `,
          javascriptEnabled: true,
          modifyVars: {
            '@ant-prefix': 'chatBIWebAnt',
            '@root-entry-name': 'variable',
          },
        },
      },
    },
    server: {
      host: '0.0.0.0',
      port: 1003,
      open: false,
      watch: {
        usePolling: true,
        interval: 2000,
        binary: false,
        ignored: [
          '**/node_modules/**',
          '**/dist/**',
          '**/.git/**',
          '**/.output-artifacts/**',
          '**/jenkins/**',
          '**/openspec/**',
          '**/docs/**',
          '../web/**',
        ],
      },
      proxy: {
        // GTM 后端接口：前端 /gtm/gtm-backed/<后端接口地址> -> GTM 后端 <后端接口地址>（与 web vite.config.ts 一致）
        '/gtm/gtm-backed/': {
          target: viteEnv.VITE_GTM_GATEWAY || 'http://localhost:9999',
          changeOrigin: true,
          secure: false,
          rewrite: (urlPath: string) => urlPath.replace(/^\/gtm\/gtm-backed/, ''),
        },
        // msc 网关接口：前端 /gtm/msc/<接口地址> -> msc 网关 <接口地址>（与 web vite.config.ts 一致）
        '/gtm/msc/': {
          target: viteEnv.VITE_MSC_GATEWAY || 'http://localhost:9999',
          changeOrigin: true,
          secure: false,
          rewrite: (urlPath: string) => urlPath.replace(/^\/gtm\/msc/, ''),
        },
        // GTM 与 msc-front 共用 msc 网关（与 web vite.config.ts 的 /api 规则一致）
        '/api': {
          target: viteEnv.VITE_MSC_GATEWAY || 'http://localhost:9999',
          changeOrigin: true,
          secure: false,
          rewrite: (urlPath: string) => urlPath.replace(/^\/api/, ''),
        },
      },
    },
    build: {
      reportCompressedSize: false,
      sourcemap: false,
      commonjsOptions: {
        ignoreTryCatch: false,
      },
      assetsInlineLimit: 0,
      // 嵌套在 PC 产物下（dist/gtm/m），Nginx 只需一个 location /gtm/
      outDir: path.resolve(__dirname, '../../dist', mobilePath.replace(/^\/|\/$/g, '')),
      emptyOutDir: true,
    },
    // 部署子路径：统一入口 /gtm/ 按设备分流到 /gtm/m/
    base: mobilePath,
  };
});
