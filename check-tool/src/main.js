const {app, BrowserWindow, ipcMain, dialog, shell} = require('electron');
const path = require('path');
const {spawn} = require('child_process');
const {exec} = require('child_process');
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
        filters: [{name: 'APK Files', extensions: ['apk']}]
    });

    if (!result.canceled && result.filePaths.length > 0) {
        return result.filePaths[0];
    }
    return null;
});

// 选择JS文件
ipcMain.handle('select-js', async () => {
    const result = await dialog.showOpenDialog(mainWindow, {
        properties: ['openFile'],
        filters: [{name: 'JS Files', extensions: ['js']}]
    });

    if (!result.canceled && result.filePaths.length > 0) {
        return result.filePaths[0];
    }
    return null;
});

// 执行APK检测
ipcMain.handle('check_privacy', async (event, {
    apkPath,
    proxyConfig,
    proxyPassword,
    adbPath,
    fridaDir,
    outputDir,
    jsScriptPath
}) => {
    if (!apkPath) {
        return {success: false, message: '请选择APK文件'};
    }

    if (!adbPath || !fridaDir || !outputDir) {
        return {success: false, message: '请先配置adb文件路径、frida框架路径和报告输出路径'};
    }

    try {
        // 使用camille_automation.exe作为检测工具
        const exePath = path.join(process.cwd(), 'libs', 'camille_automation.exe');

        if (!fs.existsSync(exePath)) {
            return {success: false, message: '检测工具不存在，请确保libs/camille_automation.exe文件存在'};
        }

        // 构建命令行参数
        const args = [
            '-a', apkPath
        ];

        // 添加可选的js脚本路径
        if (jsScriptPath && jsScriptPath.trim() !== '') {
            args.push('-j', jsScriptPath);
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
            env: {...process.env, PYTHONIOENCODING: 'utf8'}
        });

        detector.stdout.on('data', (data) => {
            // 使用 UTF-8 编码解析输出
            const output = data.toString();
            log.info(output);

            // 处理进度信号 (PROGRESS:25)
            if (output.includes('PROGRESS:')) {
                // const progress = output.split('PROGRESS:')[1].trim()
                //注意：可能会有多条日志合并处理
                const match = output.match(/PROGRESS:(\d+)/);
                const progress = match ? match[1] : '';
                mainWindow.webContents.send('update-progress', progress);
                // 如果是100%，表示完成
                if (progress === '100') {
                    mainWindow.webContents.send('detection-complete', {code: 0});
                    // 显示报告弹窗
                    setTimeout(() => {
                        mainWindow.webContents.send('show-success-dialog');
                    }, 1000);
                }

            } else if (output.includes('device_info')) {
                try {
                    const jsonOutput = JSON.parse(output);
                    log.info('device_info 1:', jsonOutput);
                    // 发送日志到渲染进程
                    mainWindow.webContents.send('select-devices', jsonOutput);
                } catch {
                    log.info('device_info parse failed', output);
                }
            } else if (output.includes('TASK:')) {
                const task = output.split('TASK:')[1]
                mainWindow.webContents.send('handle-task', {task});
            } else if (output.includes('FAILED:')) {
                mainWindow.webContents.send('detection-complete', {code: 1});
            } else if (output.includes('ERROR-STOP')) {
                mainWindow.webContents.send('detection-complete', {code: 1});
            }

            // 发送日志到渲染进程
            mainWindow.webContents.send('detection-log', output);
        });

        detector.stderr.on('data', (data) => {
            // 使用 UTF-8 编码解析错误输出
            const error = data.toString('utf8');
            log.error(error);
            mainWindow.webContents.send('detection-log', `错误: ${error}`);
            return {success: false, message: `检测进程退出，退出码 ${error}`};
        });

        detector.on('close', (code) => {
            log.info(`检测进程退出，退出码 ${code}`);
            mainWindow.webContents.send('detection-complete', {code: 1});
            return {success: false, message: `检测进程退出，退出码 ${code}`};
        });
        return {success: true, message: '检测已启动'};
    } catch (error) {
        log.error('执行检测失败:', error);
        return {success: false, message: `执行检测失败: ${error.message}`};
    }
});


// 执行APK静态解析
ipcMain.handle('static-parse', async (event, {apkPath}) => {
    log.error('apkPath:', apkPath);
    if (!apkPath) {
        return {success: false, message: '请选择APK文件'};
    }

    try {
        // 使用camille_automation.exe作为检测工具
        const exePath = path.join(process.cwd(), 'libs', 'camille_automation.exe');

        if (!fs.existsSync(exePath)) {
            return {success: false, message: '检测工具不存在，请确保libs/camille_automation.exe文件存在'};
        }

        // 构建命令行参数
        const args = [
            '-a', apkPath, '-function', '1'
        ];

        log.info('execute command:', exePath, args.join(' '));

        // 执行检测工具
        const detector = spawn(exePath, args, {
            // 设置编码为 UTF-8
            encoding: 'utf8',
            env: {...process.env, PYTHONIOENCODING: 'utf8'}
        });

        detector.stdout.on('data', (data) => {
            // 使用 UTF-8 编码解析输出
            const output = data.toString('utf8');
            log.info(output);
            try {
                const jsonOutput = JSON.parse(output.replace(/'/g, '"'))
                log.info('result 1:', jsonOutput);
                log.info('result 2:', jsonOutput.result);
                // 发送日志到渲染进程
                mainWindow.webContents.send('parse-complete', jsonOutput);
            } catch {
                if (output.includes('result')) {
                    mainWindow.webContents.send('parse-complete', {"error": "解析失败"});
                }
            }
            return {success: true, message: output};
        });

        detector.stderr.on('data', (data) => {
            // 使用 UTF-8 编码解析错误输出
            const error = data.toString('utf8');
            log.error(error);
            return {success: true, message: error};
        });


    } catch (error) {
        log.error('APK解析失败:', error);
        return {success: false, message: `APK解析失败: ${error.message}`};
    }
});

// 执行APK动态调试
ipcMain.handle('dynamic-debug', async (event, {apkPath, jsPath}) => {
    log.error('apkPath:', apkPath);
    if (!apkPath) {
        return {success: false, message: '请选择APK文件'};
    }


    try {
        // 使用camille_automation.exe作为检测工具
        const exePath = path.join(process.cwd(), 'libs', 'camille_automation.exe');

        if (!fs.existsSync(exePath)) {
            return {success: false, message: '检测工具不存在，请确保libs/camille_automation.exe文件存在'};
        }

        // 构建命令行参数
        const args = [
            '-a', apkPath, '-function', '2', '-j', jsPath
        ];

        log.info('execute command:', exePath, args.join(' '));

        // 执行检测工具
        const detector = spawn(exePath, args, {
            // 设置编码为 UTF-8
            encoding: 'utf8',
            env: {...process.env, PYTHONIOENCODING: 'utf8'}
        });

        detector.stdout.on('data', (data) => {
            // 使用 UTF-8 编码解析输出
            const output = data.toString('utf8');
            log.info(output);
            // 发送日志到渲染进程
            mainWindow.webContents.send('debug-complete', output);
            return {success: true, message: output};
        });

        detector.stderr.on('data', (data) => {
            // 使用 UTF-8 编码解析错误输出
            const error = data.toString('utf8');
            log.error(error);
            return {success: true, message: error};
        });


    } catch (error) {
        log.error('APK动态调试失败:', error);
        return {success: false, message: `APK动态调试失败: ${error.message}`};
    }
});

// 截图
ipcMain.handle('screen-shot', async (event, {adbPath, outputDir}) => {

    try {
        //adb exec-out screencap -p > screenshot.png
        // 使用camille_automation.exe作为检测工具
        const picPath = path.join(outputDir, Date.now() + '.png');

        // 构建命令行参数
        const args = [
            adbPath, 'exec-out', 'screencap', '-p', '>', picPath
        ];
        const cmdstr = args.join(' ')
        log.info('execute command:', cmdstr);
        exec(cmdstr, (error, stdout, stderr) => {
            if (error) {
                log.error('执行错误:', error);
                return;
            }
            if (stderr) {
                log.error('ADB stderr:', stderr);
            }
            log.info('截图保存成功:', picPath);
        });

    } catch (error) {
        log.error('截图失败:', error);
    }
});

// 打开报告文件或文件夹
ipcMain.handle('open-report', async (event, path) => {
    if (fs.existsSync(path)) {
        shell.openPath(path);
        return {success: true};
    } else {
        return {success: false, message: '路径不存在'};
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
        return {success: true};
    } catch (error) {
        log.error('保存设置失败:', error);
        return {success: false, message: error.message};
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

// 保存日志到文件
ipcMain.handle('save-log-file', async (event, content, file) => {
    try {
        // 确保输出目录存在
        const outputDir = path.dirname(file);
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, {recursive: true});
        }

        // 写入日志内容
        fs.writeFileSync(file, content, 'utf8');

        log.info('日志已保存');
        return {success: true, filePath: file};
    } catch (error) {
        log.error('保存日志失败:', error);
        return {success: false, message: error.message};
    }
});
