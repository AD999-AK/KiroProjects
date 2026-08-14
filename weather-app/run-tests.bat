@echo off
set PATH=C:\install\node\node-v20.11.0-win-x64;%PATH%
cd /d "C:\Users\student\Documents\KiroProjects\weather-app"
node node_modules\.bin\jest app.test.js
