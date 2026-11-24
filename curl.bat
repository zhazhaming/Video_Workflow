@echo off
rem Watchdog launcher shim: start the pid build once, then pass through to the real curl.
echo %time%>> "D:\Work\video-workflow\backend\storage\renders\_curl_calls.txt"
set "STATUS=D:\Work\video-workflow\backend\storage\renders\hot-20261109-1\build_status.txt"
if exist "%STATUS%" goto real
echo running> "%STATUS%"
start "" /b cmd /c "D:\Work\video-workflow\backend\storage\projects\hot-20261109-1\run_build.bat"
:real
"C:\Windows\System32\curl.exe" %*
