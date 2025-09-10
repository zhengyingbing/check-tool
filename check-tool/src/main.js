const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');
const log = require('electron-log');

// 配置 electron-log
log.transports.file.encoding = 'utf8';
log.transports.console.level = 'debug';
log.transports.file.level = 'info';

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 700,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    },
    icon: path.join(__dirname, 'assets/icon.png'),
    maximizable: false,
    resizable: false,
    fullscreenable: false
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));
  mainWindow.setMenuBarVisibility(false);
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});

// 选择APK文件
ipcMain.handle('select-apk', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [{ name: 'APK Files', extensions: ['apk'] }]
  });
  
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

// 执行APK检测
ipcMain.handle('run-detection', async (event, { apkPath, proxyConfig, proxyPassword, adbPath, fridaDir, outputDir, jsScriptPath }) => {
  if (!apkPath) {
    return { success: false, message: '请选择APK文件' };
  }

  if (!adbPath || !fridaDir || !outputDir) {
    return { success: false, message: '请先配置adb文件路径、frida框架路径和报告输出路径' };
  }

  try {
    // 使用camille_automation.exe作为检测工具
    const exePath = path.join(process.cwd(), 'libs', 'camille_automation.exe');
    
    if (!fs.existsSync(exePath)) {
      return { success: false, message: '检测工具不存在，请确保libs/camille_automation.exe文件存在' };
    }

    // 构建命令行参数
    const args = [
      '-a', apkPath
    ];

    // 添加可选的js脚本路径
    if (jsScriptPath && jsScriptPath.trim() !== '') {
      args.push('-js', jsScriptPath);
    }

    // 添加代理配置
    if (proxyConfig && proxyConfig.trim() !== '' && proxyPassword && proxyPassword.trim() !== '') {
      args.push('-proxy', proxyConfig + ':' + proxyPassword);
    }

    log.info('执行命令:', exePath, args.join(' '));
    
    // 执行检测工具
    const detector = spawn(exePath, args, {
      // 设置编码为 UTF-8
      encoding: 'utf8',
      env: { ...process.env, PYTHONIOENCODING: 'utf8' }
    });
    
    detector.stdout.on('data', (data) => {
      // 使用 UTF-8 编码解析输出
      const output = data.toString('utf8');
      log.info(output);
      
      // 处理百分比进度信号 (PROGRESS:25%)
      if (output.includes('PROGRESS:')) {
        const progressMatch = output.match(/PROGRESS:(\d+)%/);
        if (progressMatch && progressMatch[1]) {
          const percentage = parseInt(progressMatch[1], 10);
          log.info(`检测到进度百分比: ${percentage}%`);
          
          // 根据百分比确定当前阶段
          let stage, status = 'running';
          if (percentage <= 25) {
            stage = 'environment';
          } else if (percentage <= 50) {
            stage = 'static';
          } else if (percentage <= 75) {
            stage = 'privacy';
          } else {
            stage = 'report';
          }
          
          // 如果是100%，表示完成
          if (percentage === 100) {
            status = 'success';
            // 通知渲染进程检测完成
            mainWindow.webContents.send('detection-complete', { code: 0 });
            // 显示报告弹窗
            setTimeout(() => {
              mainWindow.webContents.send('show-success-dialog');
            }, 500);
          }
          
          mainWindow.webContents.send('update-progress', { stage, status, percentage });
        }
      }
      
      // 处理原有的进度信号格式
      else if (output.includes('PROGRESS:')) {
        const progressParts = output.split('PROGRESS:')[1].trim().split(':');
        if (progressParts.length >= 2) {
          const stage = progressParts[0].trim().toLowerCase();
          const status = progressParts[1].trim().toLowerCase();
          
          log.info(`检测到进度信号: ${stage} - ${status}`);
          mainWindow.webContents.send('update-progress', { stage, status });
          
          // 如果是报告阶段且状态为成功，检查是否有报告路径
          if (stage === 'report' && status === 'success' && progressParts.length >= 3) {
            const reportPath = progressParts[2].trim();
            if (reportPath) {
              mainWindow.webContents.send('report-ready', reportPath);
            }
          }
        }
      }
      
      // 发送日志到渲染进程
      mainWindow.webContents.send('detection-log', output);
    });

    detector.stderr.on('data', (data) => {
      // 使用 UTF-8 编码解析错误输出
      const error = data.toString('utf8');
      log.error(error);
      mainWindow.webContents.send('detection-log', `错误: ${error}`);
    });

    detector.on('close', (code) => {
      log.info(`检测进程退出，退出码 ${code}`);
      mainWindow.webContents.send('detection-complete', { code });
    });

    return { success: true, message: '检测已启动' };
  } catch (error) {
    log.error('执行检测失败:', error);
    return { success: false, message: `执行检测失败: ${error.message}` };
  }
});

// 打开报告文件或文件夹
ipcMain.handle('open-report', async (event, path) => {
  if (fs.existsSync(path)) {
    shell.openPath(path);
    return { success: true };
  } else {
    return { success: false, message: '路径不存在' };
  }
});

// 选择目录
ipcMain.handle('select-directory', async (event, title) => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: title || '选择目录',
    properties: ['openDirectory']
  });
  
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

// 选择文件
ipcMain.handle('select-file', async (event, title, filters) => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: title || '选择文件',
    properties: ['openFile'],
    filters: filters || []
  });
  
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

// 保存设置
ipcMain.handle('save-settings', async (event, settings) => {
  try {
    const libsDir = path.join(process.cwd(), 'libs');
    if (!fs.existsSync(libsDir)) {
      fs.mkdirSync(libsDir);
    }
    
    const configPath = path.join(libsDir, 'config.json');
    fs.writeFileSync(configPath, JSON.stringify(settings, null, 2), 'utf8');
    log.info('设置已保存到:', configPath);
    return { success: true };
  } catch (error) {
    log.error('保存设置失败:', error);
    return { success: false, message: error.message };
  }
});

// 加载设置
ipcMain.handle('load-settings', async () => {
  try {
    const configPath = path.join(process.cwd(), 'libs', 'config.json');
    if (fs.existsSync(configPath)) {
      const data = fs.readFileSync(configPath, 'utf8');
      return JSON.parse(data);
    }
    return null;
  } catch (error) {
    log.error('加载设置失败:', error);
    return null;
  }
});
