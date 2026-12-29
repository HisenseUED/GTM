#!/bin/bash

set +x
set -e

export NODE_HOME=/var/node-v20.18.3-linux-x64
export PATH=$NODE_HOME/bin:$PATH

TOOL_PATH=`dirname $0`

cd $TOOL_PATH

chmod +x ./lint_report.sh
chmod +x ./lint_security.sh

npm run lint:report

npm run security
