#!/bin/bash
set -x
set -e

# 获取暂存的文件列表
STAGED_FILES=$(git diff --cached --name-only --diff-filter=ACMR)

# 只检查package.json是否被修改
PACKAGE_JSON_CHANGED=$(echo "$STAGED_FILES" | grep -E "^package.json$" || true)

# if [ -n "$PACKAGE_JSON_CHANGED" ]; then
#   # package.json被修改时执行压缩命令
#   npm run zip:module || {
#     echo "压缩 node_modules 失败"
#     exit 1
#   }  
# fi
