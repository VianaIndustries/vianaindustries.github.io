@echo off
setlocal
cd /d "%~dp0"

echo === Upload website to GitHub ===
where git >nul 2>nul
if errorlevel 1 (
  echo Git was not found. Install Git for Windows, then run this file again.
  pause
  exit /b 1
)

if not exist ".git" (
  echo Initializing Git in %CD%
  git init
  if errorlevel 1 goto failed
  git branch -M main
)

set "GITHUB_URL=https://github.com/VianaIndustries/vianaindustries.github.io.git"
set "REMOTE_URL="
for /f "delims=" %%R in ('git remote get-url origin 2^>nul') do set "REMOTE_URL=%%R"
if defined REMOTE_URL if /I not "%REMOTE_URL%"=="%GITHUB_URL%" goto wrong_remote
if defined REMOTE_URL goto remote_ready
git remote add origin "%GITHUB_URL%"
if errorlevel 1 goto failed

:remote_ready

git add -A
if errorlevel 1 goto failed

git diff --cached --quiet
if errorlevel 1 goto commit_changes

git rev-parse --verify HEAD >nul 2>nul
if errorlevel 1 (
  echo No files are staged for the first commit.
  pause
  exit /b 1
)
echo No new file changes; pushing any commits that have not been uploaded.
goto push_changes

:commit_changes
echo.
set "GIT_AUTHOR_NAME="
for /f "delims=" %%N in ('git config user.name 2^>nul') do set "GIT_AUTHOR_NAME=%%N"
if defined GIT_AUTHOR_NAME goto author_name_ready
set /p "GIT_AUTHOR_NAME=Git commit name: "
if not defined GIT_AUTHOR_NAME (
  echo A commit name is required.
  goto failed
)
git config user.name "%GIT_AUTHOR_NAME%"
if errorlevel 1 goto failed

:author_name_ready
set "GIT_AUTHOR_EMAIL="
for /f "delims=" %%E in ('git config user.email 2^>nul') do set "GIT_AUTHOR_EMAIL=%%E"
if defined GIT_AUTHOR_EMAIL goto author_email_ready
set /p "GIT_AUTHOR_EMAIL=Git commit email: "
if not defined GIT_AUTHOR_EMAIL (
  echo A commit email is required.
  goto failed
)
git config user.email "%GIT_AUTHOR_EMAIL%"
if errorlevel 1 goto failed

:author_email_ready
set "COMMIT_MESSAGE="
set /p "COMMIT_MESSAGE=Commit message (Enter for Website update): "
if not defined COMMIT_MESSAGE set "COMMIT_MESSAGE=Website update"
git commit -m "%COMMIT_MESSAGE%"
if errorlevel 1 (
  echo Commit failed. Check your Git name and email with git config.
  goto failed
)

:push_changes
echo Syncing with the latest GitHub main branch...
git pull --rebase origin main
if errorlevel 1 (
  if exist ".git\rebase-merge" git rebase --abort
  if exist ".git\rebase-apply" git rebase --abort
  echo Could not sync automatically. No push was made and the remote was not changed.
  goto failed
)

git push -u origin HEAD
if errorlevel 1 (
  echo Push failed. Check GitHub access and make sure the remote repository is empty on first upload.
  goto failed
)
echo.
echo Upload complete.
pause
exit /b 0

:failed
echo.
echo Upload did not complete. Review the Git message above.
pause
exit /b 1

:wrong_remote
echo This folder's origin remote does not match the GitHub repository configured in this script.
echo Current origin: %REMOTE_URL%
echo Expected origin: %GITHUB_URL%
goto failed
