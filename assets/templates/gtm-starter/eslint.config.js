import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import pluginVue from 'eslint-plugin-vue';
import * as parserVue from 'vue-eslint-parser';
import configPrettier from 'eslint-config-prettier';
import pluginPrettier from 'eslint-plugin-prettier';
import pluginImport from 'eslint-plugin-import';
import pluginPromise from 'eslint-plugin-promise';
import pluginSecurity from 'eslint-plugin-security';
import typescriptEslint from '@typescript-eslint/eslint-plugin';
import typescriptParser from '@typescript-eslint/parser';

const eslintRules = {
  'no-console': 'off',
  'no-shadow': 'error',
  eqeqeq: 'error',
  'no-duplicate-imports': 'error',
  'no-else-return': 'error',
  'no-delete-var': 'error',
  'no-eq-null': 'error',
  'array-callback-return': ['error', { allowImplicit: true }], // 强制数组方法的回调函数中有 return 语句
  complexity: [2, 15], // 限制圈复杂度，也就是类似if else能连续接多少个
  curly: [2, 'all'], // 强制所有控制语句使用一致的括号风格
  'no-alert': process.env.NODE_ENV === 'production' ? 'warn' : 'error', // 禁用 alert、confirm 和 prompt
  'no-extra-bind': 2, // 禁止不必要的 .bind() 调用
  'no-implied-eval': 2, // 禁止使用类似 eval() 的方法
  'no-magic-numbers': [1, { ignore: [0, -1, 1, 60, 100], ignoreArrayIndexes: true }], // 禁用魔术数字(3.14什么的用常量代替)
  'no-unused-expressions': ['error', { allowShortCircuit: true }], // 禁止出现未使用过的表达式
  'no-useless-call': 2, // 禁止不必要的 .call() 和 .apply()
  radix: 2, // 强制在parseInt()使用基数参数
  'no-dupe-keys': 2, // 禁止对象字面量中出现重复的 key
  'no-unexpected-multiline': 2, // 禁止出现令人困惑的多行表达式
  'no-unreachable': 2, // 禁止在return、throw、continue 和 break语句之后出现不可达代码
  'use-isnan': 2, // 要求使用 isNaN() 检查 NaN

  // 25/2/17新增
  'no-eval': 'error',
  'require-await': 'error',
  'prefer-const': 'error',
  'no-useless-computed-key': 'error',
  'no-unneeded-ternary': 'error',
  'no-proto': 'error',
  'no-new': 'error',
  'no-extend-native': 'error',
  'max-params': ['error', { max: 4 }], // ["error", { max:2 }]
  'dot-notation': ['error', { allowKeywords: true }],
  'one-var': ['error', 'never'],
  'no-constructor-return': 'error',
  'no-promise-executor-return': 'error', // 不允许从 Promise executor 函数返回值
  'no-self-compare': 'error', // 不允许自己和自己进行比较
  'no-template-curly-in-string': 'error',
  'no-unmodified-loop-condition': 'error', // 不允许未修改的循环条件，防止死循环。
  'no-unreachable-loop': 'error',
  camelcase: ['error', { properties: 'never', ignoreDestructuring: true, ignoreImports: true, ignoreGlobals: true }],
  'consistent-this': 'error',
  'guard-for-in': 'error',
  'max-nested-callbacks': ['error', 5],
  'new-cap': ['error', { properties: false }],
  'no-extra-label': 'error',
  'no-iterator': 'error',
  'no-lone-blocks': 'error',
  'no-lonely-if': 'error',
  'no-multi-assign': 'error',
  'no-multi-str': 'error',
  'no-nested-ternary': 'error', // 不允许嵌套的三元表达式
  'no-new-func': 'error',
  'no-param-reassign': 'error',
  'no-script-url': 'error',
  'no-sequences': 'error',
  'no-underscore-dangle': 'error',
  'no-useless-concat': 'error',
  'no-useless-return': 'error',
  'no-var': 'error',
  'object-shorthand': 'error',
  'prefer-rest-params': 'error',
  'prefer-spread': 'error',
  yoda: 'error',
  'no-await-in-loop': 'error',
  'no-use-before-define': ['error', 'nofunc'],
  'no-object-constructor': 'error', // 要求ESLint v8.50.0.根据情况开启
  'no-useless-assignment': 'error', // 需要v9.0.0-alpha.1.，根据情况开启
  'require-atomic-updates': ['error', { allowProperties: true }], // 低版本的不支持allowProperties属性，可以根据情况关闭
  'no-unused-vars': [
    'error',
    {
      argsIgnorePattern: '^_',
      varsIgnorePattern: '^_',
    },
  ],

  // promise 插件规则
  // 'promise/always-return': 'error',
  'promise/no-return-wrap': 'error',
  'promise/param-names': 'error',
  'promise/catch-or-return': 'error',
  'promise/no-native': 'off',
  'promise/no-callback-in-promise': 'warn',
  'promise/no-promise-in-callback': 'warn',
  'promise/no-return-in-finally': 'warn',
  'promise/valid-params': 'warn',
  // security 插件规则
  'security/detect-non-literal-regexp': 'warn',
  'security/detect-unsafe-regex': 'warn',
  'security/detect-object-injection': 'off',
};

const vueRules = {
  'vue/no-v-html': 'off',
  'vue/attribute-hyphenation': 'off',
  'vue/v-on-event-hyphenation': 'off',
  'vue/multi-word-component-names': 'off',
  'vue/valid-model-definition': 'off',
  'vue/no-v-model-argument': 'off',
  'vue/no-v-for-template-key': 'off',
  'vue/script-setup-uses-vars': 'error',
};

export default defineConfig([
  globalIgnores([
    '*.d.ts',
    'public/*',
    'src/assets/**',
    'src/**/iconfont/**',
    'node_modules',
    'dist',
    'mock',
    'test',
    'build',
    'public',
    '.eslintrc.js',
    'locales',
    'src/**/*.less',
    'src/**/*.css',
    'src/assets/svgIcon',
    'src/assets/img',
    'src/assets/envAssets',
    'scripts',
    'eslint.config.js',
    'vite.config.ts',
  ]),
  // Base JS configuration
  {
    ...js.configs.recommended,
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
      },
      globals: {
        // index.d.ts
        RefType: 'readonly',
        EmitType: 'readonly',
        TargetContext: 'readonly',
        ComponentRef: 'readonly',
        ElRef: 'readonly',
        ForDataType: 'readonly',
        AnyFunction: 'readonly',
        PropType: 'readonly',
        Writable: 'readonly',
        Nullable: 'readonly',
        NonNullable: 'readonly',
        Recordable: 'readonly',
        ReadonlyRecordable: 'readonly',
        Indexable: 'readonly',
        DeepPartial: 'readonly',
        Without: 'readonly',
        Exclusive: 'readonly',
        TimeoutHandle: 'readonly',
        IntervalHandle: 'readonly',
        Effect: 'readonly',
        ChangeEvent: 'readonly',
        WheelEvent: 'readonly',
        ImportMetaEnv: 'readonly',
        Fn: 'readonly',
        PromiseFn: 'readonly',
        ComponentElRef: 'readonly',
        parseInt: 'readonly',
        parseFloat: 'readonly',
      },
    },
    plugins: {
      prettier: pluginPrettier,
      import: pluginImport,
      promise: pluginPromise,
      security: pluginSecurity,
    },
    settings: {
      'import/resolver': {
        node: {
          extensions: ['.js', '.jsx', '.ts', '.tsx', '.vue'],
        },
        typescript: {
          alwaysTryTypes: true,
        },
      },
      'import/ignore': ['vite', '\\.(css|less|scss|svg)$'],
      'import/extensions': ['.js', '.jsx', '.ts', '.tsx', '.vue'],
    },
    rules: {
      ...configPrettier.rules,
      'prettier/prettier': [
        'error',
        {
          singleQuote: true,
          printWidth: 120,
          tabWidth: 2,
          useTabs: false,
          semi: true,
        },
      ],
      ...eslintRules,
    },
  },
  // TypeScript configuration
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        project: './tsconfig.eslint.json',
      },
    },
    plugins: {
      '@typescript-eslint': typescriptEslint,
    },
    rules: {
      ...typescriptEslint.configs.recommended.rules,
      'no-unused-vars': 'off', // Disable the base rule
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/no-use-before-define': ['error', 'nofunc'],
      'no-shadow': 'off',
      '@typescript-eslint/no-shadow': ['error'],
    },
  },
  // Vue configuration
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: parserVue,
      parserOptions: {
        parser: {
          js: 'espree',
          jsx: 'espree',
          ts: '@typescript-eslint/parser',
          tsx: '@typescript-eslint/parser',
        },
        ecmaVersion: 'latest',
        sourceType: 'module',
        extraFileExtensions: ['.vue'],
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    plugins: {
      vue: pluginVue,
      '@typescript-eslint': typescriptEslint,
    },
    rules: {
      ...pluginVue.configs['vue3-recommended'].rules,
      ...pluginVue.configs.recommended.rules,
      ...vueRules,
      // 添加 TypeScript 相关规则
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': 'error',
    },
  },
]);
