import 'katex/dist/katex.min.css';
import '@chatbi/shared/styles/lib/tailwind.css';
import '@chatbi/shared/styles/lib/highlight.less';
import '@chatbi/shared/styles/lib/github-markdown.less';
import '@chatbi/shared/styles/global.less';

/** Tailwind's Preflight Style Override */
function naiveStyleOverride() {
  const meta = document.createElement('meta');
  meta.name = 'naive-ui-style';
  document.head.appendChild(meta);
}

function setupAssets() {
  naiveStyleOverride();
}

export default setupAssets;