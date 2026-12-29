#!/bin/bash
set +x
set -e

# 设置默认WORKSPACE路径
if [ -z "$WORKSPACE" ]; then
  WORKSPACE="."
fi

FILES=$(git diff --name-only --diff-filter=ACMR HEAD^ HEAD -- src/)
echo "Files:"
echo "$FILES"

# 读取 .eslintignore 文件中的每一行
# while IFS= read -r line
# do
#   # 如果当前行为空，则跳过
#   if [ -z "$line" ]; then
#     continue
#   fi
#   # 只有FILES不为空时才过滤
#   if [ -n "$FILES" ]; then
#     # 使用 grep -v 命令排除匹配当前模式的文件
#     FILES=$(echo "$FILES" | grep -v "$line" || true)
#   fi
# done < .eslintignore

echo "Files:"
echo "$FILES"

# 确保报告目录存在
mkdir -p "${WORKSPACE}"

# 创建一个空文件，用于存储检查结果
touch ${WORKSPACE}/eslint-report.xml

if [ -n "$FILES" ]; then
  echo "Files to lint:"
  echo "$FILES"
  # npx eslint $FILES --no-fix --format checkstyle > ${WORKSPACE}/eslint-report.xml
  # npx eslint $FILES --no-fix --format checkstyle --no-warn-ignored> ${WORKSPACE}/eslint-report.xml
  npx eslint $FILES --ext .vue,.js,.jsx,.ts,.tsx --no-fix --format checkstyle --no-warn-ignored 2>/dev/null || true > ${WORKSPACE}/eslint-report.xml
else
  echo "No files specified for linting."
fi