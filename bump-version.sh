#!/bin/sh
# Run before each push so browsers load the new JS/CSS instead of a cached copy.
V=$(date +%Y%m%d%H%M)
sed -i.bak -E "s/(\.js|\.css)\?v=[0-9]+/\1?v=$V/g" index.html js/*.js && rm -f index.html.bak js/*.js.bak
echo "version $V"
