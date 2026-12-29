#!/bin/bash
JOB_NAME=${JOB_NAME:-default_job_name}

echo $JOB_NAME

# 检查JOB_NAME是否包含_Sonarqube
# if [[ "$JOB_NAME" != *"_Sonarqube"* ]]; then
#     echo "JOB_NAME 不包含 _Sonarqube, 退出脚本"
#     exit 0
# fi
if [ -z "$JOB_NAME" ]; then
    echo "JOB_NAME 为空, 退出脚本"
    exit 0
fi

# 设置变量
RESULTS_DIR="../coverage/lcov-report"
RENAMED_DIR="../coverage/judata-chatBI-web"
ARCHIVE_NAME="coverage.tar.gz"
UPLOAD_URL="${UT_UPLOAD_URL:-http://upload.example.com/upload-ut}"  # 单测报告上传地址，按环境用 UT_UPLOAD_URL 覆盖

# 检查allure-results目录是否存在
if [ ! -d "$RESULTS_DIR" ]; then
    echo "错误: $RESULTS_DIR 目录不存在"
    exit 1
fi

# 重命名目录
echo "正在将 $RESULTS_DIR 重命名为 $RENAMED_DIR..."
mv "$RESULTS_DIR" "$RENAMED_DIR"

# 检查重命名是否成功
if [ ! -d "$RENAMED_DIR" ]; then
    echo "错误: 重命名失败"
    exit 1
fi

# 创建tar.gz文件
echo "正在打包 $RESULTS_DIR..."
tar -czf "$ARCHIVE_NAME" -C "../coverage" judata-chatBI-web

# 检查打包是否成功
if [ ! -f "$ARCHIVE_NAME" ]; then
    echo "错误: 打包失败"
    exit 1
fi

# 上传文件
echo "正在上传文件到 $UPLOAD_URL..."
curl -X POST -F "file=@$ARCHIVE_NAME" "$UPLOAD_URL"

# 检查上传状态
if [ $? -eq 0 ]; then
    echo "上传成功"
    # 清理临时文件
    rm "$ARCHIVE_NAME"
else
    echo "错误: 上传失败"
    exit 0
fi
