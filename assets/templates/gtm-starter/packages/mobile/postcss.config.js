export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
    '@minko-fe/postcss-pxtorem': {
      rootValue: 37.5,
      propList: ['*', '!border*'],
      // backToBottom: 置底按钮几何固定（圆圈 40px/间距 8px），与内联 24px 图标及 Web 端一致，不参与 rem 缩放
      selectorBlackList: ['.van-', 'backToBottom'],
      minPixelValue: 2,
    },
  },
};
