import path from 'path';
import type { PluginOption } from 'vite';
import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import AutoImport from 'unplugin-auto-import/vite';
import Components from 'unplugin-vue-components/vite';
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers';
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons';

function setupPlugins(env: ImportMetaEnv): PluginOption[] {
  return [
    vue(),
    AutoImport({
      resolvers: [ElementPlusResolver()],
    }),
    Components({
      resolvers: [ElementPlusResolver()],
    }),
    createSvgIconsPlugin({
      iconDirs: [
        path.resolve(process.cwd(), '../shared/src/icons/chatIcons'),
        path.resolve(process.cwd(), '../shared/src/icons'),
        path.resolve(process.cwd(), 'src/assets/chatIcons'),
      ],
      symbolId: 'icon-[name]',
    }),
  ];
}

export default defineConfig((env) => {
  const viteEnv = loadEnv(env.mode, path.resolve(__dirname, '../../')) as unknown as ImportMetaEnv;

  return {
    root: path.resolve(__dirname),
    envDir: path.resolve(__dirname, '../../'),
    publicDir: path.resolve(__dirname, '../../public'),
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
        '@root': path.resolve(__dirname, 'src'),
        '@chatbi/shared': path.resolve(__dirname, '../shared/src'),
      },
      dedupe: ['vue', 'pinia', 'vue-router'],
    },
    plugins: setupPlugins(viteEnv),
    css: {
      preprocessorOptions: {
        less: {
          additionalData: `
            @import "${path.resolve(__dirname, 'src/styles/common.less')}";
            @import "${path.resolve(__dirname, 'src/styles/mixins.less')}";
            @import "${path.resolve(__dirname, '../shared/src/styles/gtm-tokens.less')}";
            @import "${path.resolve(__dirname, '../mobile/src/styles/mobile-var.less')}";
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
      port: 1002,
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
          '../mobile/**',
        ],
      },
      proxy: {
        // GTM 后端接口：前端 /gtm/gtm-backed/<后端接口地址> -> GTM 后端 <后端接口地址>（转发时去掉 /gtm/gtm-backed）
        '/gtm/gtm-backed/': {
          target: viteEnv.VITE_GTM_GATEWAY || 'http://localhost:9999',
          changeOrigin: true,
          secure: false,
          rewrite: (urlPath: string) => urlPath.replace(/^\/gtm\/gtm-backed/, ''),
        },
        // msc 网关接口：前端 /gtm/msc/<接口地址> -> msc 网关 <接口地址>（转发时去掉 /gtm/msc）
        '/gtm/msc/': {
          target: viteEnv.VITE_MSC_GATEWAY || 'http://localhost:9999',
          changeOrigin: true,
          secure: false,
          rewrite: (urlPath: string) => urlPath.replace(/^\/gtm\/msc/, ''),
        },
        // GTM 与 msc-front 共用 msc 网关（与 msc-front vite.config.js 的 /api 规则一致）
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
      rollupOptions: {
        external: (id: string) => id.includes('@/mock/'),
        input: {
          main: path.resolve(__dirname, 'index.html'),
        },
      },
      // 产物目录与部署路径一致：dist/gtm（移动端嵌套输出到 dist/gtm/m，需先构建 PC 再构建移动端）
      outDir: path.resolve(__dirname, '../../dist', (viteEnv.VITE_GTM_PUBLIC_PATH || '/gtm/').replace(/^\/|\/$/g, '')),
      emptyOutDir: true,
    },
    // 部署子路径：msc-front 校验 appCode 后整页跳转 /<appCode>/，由 Nginx 转发到本应用（与 detailgen 一致）
    base: viteEnv.VITE_GTM_PUBLIC_PATH || '/gtm/',
  };
});
