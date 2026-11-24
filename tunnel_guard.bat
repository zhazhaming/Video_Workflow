@echo off
title Video Workflow Tunnel
REM Remote-access tunnel guard: keeps the SSH reverse tunnel
REM (server :8090 to local :5173 frontend, /api proxied to the :8000 backend)
REM alive so http://120.78.1.49:8090/?tab=pipeline stays reachable from anywhere.
REM Two guard layers: remote_tunnel.py already retries ssh every 5s internally;
REM this outer loop brings python back if the whole tool dies, and holds off
REM while the local frontend (:5173) is down (the remote page would be dead anyway).
REM Log: backend\storage\logs\tunnel.log
REM NOTE: System32 is spelled out for timeout.exe so a dev-shell PATH (Git Bash
REM / MSYS2 puts GNU coreutils timeout.exe ahead of System32) cannot shadow it.
REM NOTE: never put ">" or "->" inside echo/REM text here (cmd redirect parsing).
cd /d "%~dp0"
set "LOG=%~dp0backend\storage\logs\tunnel.log"
if not exist "%~dp0backend\storage\logs" mkdir "%~dp0backend\storage\logs"
set "SERVER=aliyun"
set "REMOTE_PORT=8090"
set "LOCAL_PORT=5173"

REM ---- one-time cleanup: a stale ssh from a previous guard still holds the
REM ---- remote :8090 bind and would make every new bind fail (ExitOnForwardFailure).
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'ssh.exe' -and $_.CommandLine -match ':8090' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }" >nul 2>&1

echo [%date% %time%] tunnel guard started (server %REMOTE_PORT% to local %LOCAL_PORT%) >> "%LOG%"

:loop
REM Bare "curl" resolves to MSYS GNU curl in a dev-shell PATH and KILLS the whole
REM batch when invoked (same shadowing hazard as timeout.exe above) — spell out System32.
%SystemRoot%\System32\curl.exe -s -o nul -m 5 http://127.0.0.1:%LOCAL_PORT%/ >nul 2>&1
if errorlevel 1 (
  echo [%date% %time%] local frontend %LOCAL_PORT% down, waiting for launch.bat frontend... >> "%LOG%"
  %SystemRoot%\System32\timeout.exe /t 15 /nobreak >nul
  goto loop
)
echo [%date% %time%] starting tunnel >> "%LOG%"
cd /d "%~dp0backend"
python -X utf8 tools\remote_tunnel.py --server %SERVER% --remote-port %REMOTE_PORT% --local-port %LOCAL_PORT% --no-build >> "%LOG%" 2>&1
cd /d "%~dp0"
echo [%date% %time%] tunnel exited, restart in 10s >> "%LOG%"
%SystemRoot%\System32\timeout.exe /t 10 /nobreak >nul
goto loop
