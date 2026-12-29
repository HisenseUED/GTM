module.exports = {
  extends: ['stylelint-config-standard', 'stylelint-config-prettier'],
  ignoreFiles: ['**/.history/**'],
  rules: {
    'declaration-no-important': true,
    'selector-pseudo-class-no-unknown': [
      true,
      {
        ignorePseudoClasses: ['global', 'deep'],
      },
    ],
    'rule-empty-line-before': [
      'always',
      {
        except: ['first-nested'], // 嵌套规则前不需要空行
        ignore: ['after-comment'], // 注释后不需要空行
        severity: 'error', // 设为错误级别
      },
    ],
  },
};
