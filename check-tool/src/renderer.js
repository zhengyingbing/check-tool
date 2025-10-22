const {ipcRenderer} = require('electron');
const path = require("path");
const fs = require("fs");
const log = require("electron-log");

// 等待DOM完全加载后再执行
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

function initializeApp() {

    createDynamicDebugModal()

    // 主界面
    const apkPathInput = document.getElementById('apkPathInput');
    const proxyIpInput = document.getElementById('proxyIpInput');
    const proxyPortInput = document.getElementById('proxyPortInput');
    const proxyPasswordInput = document.getElementById('proxyPasswordInput');
    const browseButton = document.getElementById('browseButton');
    const proxySettingsButton = document.getElementById('proxySettingsButton');
    const privacyCheck = document.getElementById('privacyCheck');
    const staticAnalysis = document.getElementById('staticAnalysis')
    const dynamicDebug = document.getElementById('dynamicDebug')
    const openFolderButton = document.getElementById('openFolderButton');
    const skipButton = document.getElementById('skipButton');

    const selectDeviceModal = new bootstrap.Modal(document.getElementById('selectDeviceModal'));
    const deviceList = document.getElementById('deviceList');

    const copyLogButton = document.getElementById('copyLogButton');
    const logContent = document.getElementById('logContent');

    // 状态文本元素
    const environmentStatus = document.getElementById('environmentStatus');
    const staticStatus = document.getElementById('staticStatus');
    const privacyStatus = document.getElementById('privacyStatus');
    const reportStatus = document.getElementById('reportStatus');

    // 报告相关元素
    const reportModal = new bootstrap.Modal(document.getElementById('reportModal'));
    const reportPathElement = document.getElementById('reportPath');
    const openReportButton = document.getElementById('openReportButton');

    // 代理设置相关元素
    const proxyModal = new bootstrap.Modal(document.getElementById('proxyModal'));
    const saveProxyButton = document.getElementById('saveProxyButton');

    //动态调试
    const dynamicDebugModal = new bootstrap.Modal(document.getElementById('dynamicDebugModal'));
    const jsFileBrowseButton = document.getElementById('jsFileBrowseButton');
    const jsFilePathInput = document.getElementById('jsFilePathInput');
    const startDynamicDebug = document.getElementById('startDynamicDebug');
    const stopDebugButton = document.getElementById('stopDebugButton');

    // 重新签名
    const resignModal = new bootstrap.Modal(document.getElementById('resignModal'));
    const keystoreContainer = document.getElementById('keystoreContainer');
    const keystoreListView = document.getElementById('keystoreListView');
    const startSignButton = document.getElementById('startSignButton');



    // 签名管理
    const keystoreModal = new bootstrap.Modal(document.getElementById('keystoreModal'));
    const emptyState = document.getElementById('emptyState');
    const listContainer = document.getElementById('listContainer');
    const dataListView = document.getElementById('dataListView');
    const addKeystoreButton = document.getElementById('addKeystoreButton');

    // 添加签名
    const addKeyStoreModalOptions = {
        backdrop: 'static',    // 点击背景不关闭
        keyboard: false,     // 按ESC不关闭
        focus: true
    };
    const addKeyStoreElement = document.getElementById('addKeyStoreModal');
    const addKeyStoreModal = new bootstrap.Modal(addKeyStoreElement, addKeyStoreModalOptions);
    const keystorePath = document.getElementById('keystorePath');
    const browseKeystoreButton = document.getElementById('browseKeystoreButton');
    const fileNameInput = document.getElementById('fileNameInput');
    const ksPassInput = document.getElementById('ksPassInput');
    const aliasInput = document.getElementById('aliasInput');
    const keyPassInput = document.getElementById('keyPassInput');
    const saveKeystoreButton = document.getElementById('saveKeystoreButton');

    const deleteConfirmModal = new bootstrap.Modal(document.getElementById('deleteConfirmModal'));
    const itemToDeleteName = document.getElementById('itemToDeleteName');
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');


    // 设置相关元素
    const settingsModal = new bootstrap.Modal(document.getElementById('settingsModal'));
    const resourceDirInput = document.getElementById('resourceDirInput');
    const outputInputInput = document.getElementById('outputInput');
    const jsScriptPathInput = document.getElementById('jsScriptPathInput');
    const browseResourceButton = document.getElementById('browseResourceButton');
    const browseReportOutputButton = document.getElementById('browseReportOutputButton');
    const browseJsScriptButton = document.getElementById('browseJsScriptButton');
    const clearJsScriptButton = document.getElementById('clearJsScriptButton');
    const saveSettingsButton = document.getElementById('saveSettingsButton');

    let currentReportPath = '';
    // 签名文件列表
    let keystoreList = [];
    let currentKeystore = undefined;
    // 待删除项
    let pendingDeleteIndex = -1;
    skipButton.style.display = 'none';
    stopDebugButton.style.display = 'none';
    register_callback();

    const buttons = [privacyCheck, staticAnalysis, dynamicDebug]

    // 注册监听
    function register_callback() {
        // 更新进度UI
        ipcRenderer.on('update-progress', (event, progress) => {
            if (progress === '0') {
                step = 0;
            } else if (progress === '25') {
                step = 1;
            } else if (progress === '50') {
                skipButton.style.display = 'block';
                step = 2;
            } else if (progress === '75') {
                step = 3;
            } else if (progress === '100') {
                step = 4;
            }
            update_step_ui();
        });

        // 接收检测日志
        ipcRenderer.on('detection-log', (event, log) => {
            addLogEntry(log);
        });

        // 检测完成
        ipcRenderer.on('detection-complete', (event, {code}) => {
            enableAllButtons();
            if (code === 0) {
                addLogEntry('检测完成', 'success');
                skipButton.style.display = 'none';

            } else {
                addLogEntry(`检测异常结束，退出码: ${code}`, 'error');
                stepViews[step].textContent = '失败';
                stepViews[step].className = 'progress-step error step-icon';
            }
        });

        // 接收选择设备日志
        ipcRenderer.on('select-devices', (event, deviceData) => {
            addLogEntry(deviceData);
            deviceList.innerHTML = '';
            deviceData['device_info'].forEach(device => {

                const li = document.createElement('li');
                li.className = 'device-item';
                li.setAttribute('data-device-index', device.index);
                li.innerHTML = `
        <div class="input-group">
          <input type="text" class="form-control" id="apkPath" placeholder="设备${device.index}：${device.id}  设备名称：${device.name}" readonly/>
          <button class="btn btn-outline-secondary select-button" type="button" data-device-index="${device.index}">选择此设备</button>
        </div>
        `;

                deviceList.appendChild(li);
            });
            deviceList.addEventListener('click', (event) => {
                addLogEntry("点击选择");
                const selectButton = event.target.closest('.select-button');
                if (selectButton) {
                    event.stopPropagation(); // 阻止事件冒泡
                    const deviceIndex = parseInt(selectButton.getAttribute('data-device-index'));
                    selectDevice(deviceIndex);
                }
            });
            selectDeviceModal.show();
        });

        // 接收检测日志
        ipcRenderer.on('parse-complete', (event, log) => {
            // addLogEntry(log);
            enableAllButtons();
            printAllKeyValues(log);
        });


        // 显示成功对话框
        ipcRenderer.on('show-success-dialog', () => {
            // resetProgress();
            // 如果有报告路径，显示报告对话框
            if (currentReportPath) {
                reportPathElement.textContent = currentReportPath;
                reportModal.show();
            } else {
                // 否则显示一个通用的成功消息
                alert('检测已成功完成！');
            }
        });


        // 动态调试回调
        ipcRenderer.on('debug-complete', (event, log) => {
            addLogEntry(log);
            stopDebugButton.style.display = 'block';
        });
    }


    //TODO 初始化状态

    // 重置进度
    resetProgress();

    // 按钮组设置不可点击
    function disableAllButtons(btn, msg) {
        btn.innerHTML = '<span class="<>spinner-border spinner-border-sm</>" role="status" aria-hidden="true"></span> ' + msg;
        clearLog();
        buttons.forEach(button => {
            button.disabled = true;
        });
    }

    // 按钮组设置可点击
    function enableAllButtons() {
        staticAnalysis.textContent = '静态分析';
        privacyCheck.textContent = '隐私检测';
        dynamicDebug.textContent = '动态调试'
        buttons.forEach(button => {
            button.disabled = false;
        });
    }

    // TODO 按钮点击事件
    //隐私检测点击事件
    privacyCheck.addEventListener('click', async (event) => {
        addLogEntry('开始检测0', 'info');
        //阻止默认行为
        event.preventDefault();
        //阻止事件冒泡
        event.stopPropagation();

        const apkPath = apkPathInput.value;
        const proxyIp = proxyIpInput.value;
        const proxyPort = proxyPortInput.value;
        const proxyPassword = proxyPasswordInput.value;
        addLogEntry('开始检测0', 'info');
        // 检查APK文件是否已选择
        if (!apkPath) {
            alert('请先选择APK文件');
            return;
        }
        // 加载配置文件
        const settings = await ipcRenderer.invoke('load-settings');
        if (!settings || !settings.adb_path || !settings.frida_dir || !settings.output_dir) {
            alert('请先配置adb文件路径、frida框架路径和报告输出路径');
            addLogEntry('请先配置adb文件路径、frida框架路径和报告输出路径', 'error');
            settingsModal.show();
            return;
        }
        disableAllButtons(privacyCheck, '检测中...');
        resetProgress();
        currentReportPath = settings.output_dir;
        addLogEntry('开始检测...', 'info');
        addLogEntry(`APK路径: ${apkPath}`, 'info');
        addLogEntry(`ADB文件路径: ${settings.adb_path}`, 'info');
        addLogEntry(`Frida框架路径: ${settings.frida_dir}`, 'info');
        addLogEntry(`报告输出路径: ${settings.output_dir}`, 'info');

        // 构建代理配置
        let proxyConfig = '';
        if (proxyIp.trim()) {
            proxyConfig = `http://${proxyIp.trim()}`;
            if (proxyPort.trim()) {
                proxyConfig += `:${proxyPort.trim()}`;
            }
            if (proxyPassword.trim()) {
                addLogEntry(`代理设置: ${proxyIp.trim()}:${proxyPort.trim()} (已设置密码)`, 'info');
            } else if (proxyConfig) {
                addLogEntry(`代理设置: ${proxyConfig}`, 'info');
            }
        }

        // 调用主进程执行检测
        const result = await ipcRenderer.invoke('check_privacy', {
            apkPath,
            proxyConfig,
            proxyPassword,
            adbPath: settings.adb_path,
            fridaDir: settings.frida_dir,
            outputDir: settings.output_dir,
            jsScriptPath: settings.script_path
        });

        if (!result.success) {
            addLogEntry(result.message, 'error');
            enableAllButtons();
        } else {
            addLogEntry(result.message, 'success');
        }

    })

    // 静态分析点击事件
    staticAnalysis.addEventListener('click', async () => {
        const apkPath = apkPathInput.value;
        // 检查APK文件是否已选择
        if (!apkPath) {
            alert('请先选择APK文件');
            return;
        }
        disableAllButtons(staticAnalysis, '分析中...');

        const result = await ipcRenderer.invoke('static-parse', {apkPath,});
        if (result.success) {
            addLogEntry('程序已启动', 'info');
        }
    })

    // 动态调试-打开弹框
    dynamicDebug.addEventListener('click', () => {
        const apkPath = apkPathInput.value;
        // 检查APK文件是否已选择
        if (!apkPath) {
            alert('请先选择APK文件');
            return;
        }
        // 显示APK信息查看弹框
        dynamicDebugModal.show();
    });
    //动态调试-选择js脚本
    jsFileBrowseButton.addEventListener('click', async () => {
        const jsPath = await ipcRenderer.invoke('select-js');
        if (jsPath) {
            jsFilePathInput.value = jsPath;
        }
    })
    //动态调试-开始执行
    startDynamicDebug.addEventListener('click', async () => {
        const jsPath = jsFilePathInput.value;
        addLogEntry(`jsPath: ${jsPath}`)
        if (jsPath) {
            const apkPath = apkPathInput.value;
            dynamicDebugModal.hide();
            disableAllButtons(dynamicDebug, '调试中...');
            addLogEntry('开始动态调试', 'info');
            const result = await ipcRenderer.invoke('dynamic-debug', {apkPath, jsPath});
            if (result.success) {

            }
            // 隐藏动态调试弹框

        } else {
            addLogEntry('请选择JS脚本文件', 'error');
        }

    });

    // 打开文件位置按钮点击事件（打开设置中的报告输出目录）
    openFolderButton.addEventListener('click', async () => {
        // 加载设置获取报告输出目录
        const settings = await ipcRenderer.invoke('load-settings');
        if (settings && settings.output_dir) {
            await ipcRenderer.invoke('open-report', settings.output_dir);
        } else {
            addLogEntry('报告输出目录未设置，请先在设置中配置', 'warning');
            // 显示设置弹框
            settingsModal.show();
        }
    });

    // 点击停止调试
    stopDebugButton.addEventListener('click', async () => {
        try {
            addLogEntry('正在执行跳过操作...', 'info');
            // 执行跳过请求
            fetch("http://localhost:5000/control?action=k", {method: "POST"})
                .then(response => {
                    if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);

                    return response.text().then(text => {
                        try {
                            enableAllButtons();
                            stopDebugButton.style.display = 'none';
                            return JSON.parse(text);
                        } catch (e) {
                            return {message: text};
                        }
                    });
                })
                .then(data => {
                    console.log(data);
                    addLogEntry('跳过操作已执行', 'success');
                })
                .catch(error => {
                    console.error('跳过请求失败:', error);
                    // 即使请求失败也显示成功信息，因为服务器可能不返回JSON
                    addLogEntry('跳过请求失败:', error);
                });
        } catch (error) {
            console.error('跳过操作出错:', error);
            // 即使出错也显示成功信息，确保用户体验
            addLogEntry('跳过操作出错:', error);
        }
    })

    // 选择apk文件
    browseButton.addEventListener('click', async () => {
        const apkPath = await ipcRenderer.invoke('select-apk');
        if (apkPath) {
            apkPathInput.value = apkPath;
        }
    });

    // 设置代理
    proxySettingsButton.addEventListener('click', () => {
        proxyModal.show();
    });

    // 保存代理
    saveProxyButton.addEventListener('click', () => {
        // 检查输入是否为空，如果为空则不追加到命令中
        const proxyIp = proxyIpInput.value.trim();
        const proxyPort = proxyPortInput.value.trim();
        const proxyPassword = proxyPasswordInput.value.trim();

        if (proxyIp || proxyPort || proxyPassword) {
            addLogEntry('代理设置已保存', 'info');
        } else {
            addLogEntry('代理设置已清空', 'info');
        }

        proxyModal.hide();
    });

    // 重新签名
    startSignButton.addEventListener('click', async () => {
        if (currentKeystore === undefined) {
            addLogEntry('请先选择签名文件！', 'success');
            return;
        }
        addLogEntry('签名中，请耐心等待结果...', 'info');
        resignModal.hide();
        const settings = await ipcRenderer.invoke('load-settings');
        const result = await ipcRenderer.invoke('resign-apk', {
            apk_path: apkPathInput.value,
            apktool: settings.apktool,
            res_dir: settings.frida_dir,
            output_dir: settings.output_dir,
            keystore: currentKeystore.url,
            ksPass: currentKeystore.ksPass,
            alias: currentKeystore.alias,
            keyPass: currentKeystore.keyPass,
        });
        if (result.success) {
            addLogEntry('签名成功！', 'success');
        } else {
            addLogEntry(`签名失败：${result.message}`, 'error');
        }
    });

    // 点击完成检测
    skipButton.onclick = null; // 先清除原有事件
    skipButton.onclick = function () {
        console.log('跳过按钮被点击');
        try {
            addLogEntry('正在执行跳过操作...', 'info');
            // 执行跳过请求
            fetch("http://localhost:5000/control?action=q", {method: "POST"})
                .then(response => {
                    if (!response.ok) {
                        throw new Error(`HTTP error! Status: ${response.status}`);
                    }
                    return response.text().then(text => {
                        try {
                            return JSON.parse(text);
                        } catch (e) {
                            return {message: text};
                        }
                    });
                })
                .then(data => {
                    console.log(data);
                    addLogEntry('跳过操作已执行', 'success');
                })
                .catch(error => {
                    console.error('跳过请求失败:', error);
                    // 即使请求失败也显示成功信息，因为服务器可能不返回JSON
                    addLogEntry('跳过请求失败:', error);
                });
        } catch (error) {
            console.error('跳过操作出错:', error);
            // 即使出错也显示成功信息，确保用户体验
            addLogEntry('跳过操作出错:', error);
        }
    };

    // 复制完整日志按钮点击事件
    copyLogButton.addEventListener('click', async () => {

        const logEntries = logContent.querySelectorAll('.log-entry');
        if (logEntries.length === 0) {
            addLogEntry('没有可复制的日志', 'warning');
            return;
        }

        // 收集所有日志条目
        const logText = Array.from(logEntries)
            .map(entry => entry.textContent)
            .join('\n');
        const match = apkPathInput.value.match(/[^\\]+(?=\.\w+$)/);
        const fileName = (match ? match[0] : '') + '_' + new Date().getTime() + '.txt'
        const settings = await ipcRenderer.invoke('load-settings');
        if (settings && settings.output_dir) {
            const output_dir = settings.output_dir
            const filePath = output_dir + '\\' + fileName
            ipcRenderer.invoke('save-log-file', logText, filePath);
        } else {
            addLogEntry('您还未配置输出目录')
        }

    });

    const stepViews = [environmentStatus, staticStatus, privacyStatus, reportStatus]
    let step = 0

    function update_step_ui() {
        if (step === 0) {
            stepViews[step].textContent = '进行中';
            stepViews[step].className = 'progress-step in-progress step-icon';
        } else if (step === stepViews.length) {
            stepViews[step - 1].textContent = '成功';
            stepViews[step - 1].className = 'progress-step completed step-icon';
        } else {
            stepViews[step - 1].textContent = '成功';
            stepViews[step - 1].className = 'progress-step completed step-icon';
            stepViews[step].textContent = '进行中';
            stepViews[step].className = 'progress-step in-progress step-icon';
        }
    }

    // 选择设备
    function selectDevice(index) {
        addLogEntry('选择了设备:' + index);
        // 关闭对话框
        selectDeviceModal.hide();
        fetch("http://localhost:5000/control?action=select_device&index=" + index, {method: "POST"})
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error! Status: ${response.status}`);
                }
                return response.text().then(text => {
                    try {
                        return JSON.parse(text);
                    } catch (e) {
                        return {message: text};
                    }
                });
            })
            .then(data => {
                console.log(data);
                addLogEntry('选择设备已执行', 'success');
            })
            .catch(error => {
                console.error('选择设备失败:', error);
                // 即使请求失败也显示成功信息，因为服务器可能不返回JSON
                addLogEntry('选择设备失败:', error);
            });
    }

    // 打开报告按钮点击事件
    openReportButton.addEventListener('click', async () => {
        if (currentReportPath) {
            const result = await ipcRenderer.invoke('open-report', currentReportPath);
            if (!result.success) {
                addLogEntry(result.message, 'error');
            }
        }
    });

    // 保存签名
    saveKeystoreButton.addEventListener('click', async () => {
        const keystoreName = fileNameInput.value.trim();
        const filePath = keystorePath.value.trim();
        const ksPass = ksPassInput.value.trim();
        const alias = aliasInput.value.trim();
        const keyPass = keyPassInput.value.trim();
        if (!keystoreName || !filePath || !ksPass || !alias || !keyPass) {
            addLogEntry('请先完善签名信息', 'error');
            return;
        }
        addKeyStoreModal.hide();

        try {
            const libsDir = path.join(process.cwd(), 'libs');
            if (!fs.existsSync(libsDir)) {
                fs.mkdirSync(libsDir);
            }
            const targetDir = path.join(process.cwd(), 'keystore');
            if (!fs.existsSync(targetDir)) {
                fs.mkdirSync(targetDir);
            }
            const fileName = filePath.split('\\').pop();
            const targetFilePath = path.join(targetDir, fileName);

            fs.copyFileSync(filePath, targetFilePath);

            keystoreList.push({
                name: keystoreName, url: targetFilePath, ksPass: ksPass, alias: alias, keyPass: keyPass
            });
            const configPath = path.join(libsDir, 'keystore_config.json');
            const configData = {data: keystoreList, lastUpdate: new Date().toISOString()};
            fs.writeFileSync(configPath, JSON.stringify(configData, null, 2), 'utf8');
            log.info('签名文件设置已保存到:', configPath);
            fileNameInput.value = ""
            keystorePath.value = ""
            ksPassInput.value = "";
            aliasInput.value = ""
            keyPassInput.value = "";
            return {success: true};
        } catch (error) {
            log.error('保存设置失败:', error);
            return {success: false, message: error.message};
        }

    })

    // TODO 菜单按钮
    // 快速截图
    document.getElementById('menuApkShot').addEventListener('click', async () => {
        // 加载配置文件
        const settings = await ipcRenderer.invoke('load-settings');
        // 检查必要的配置项
        if (!settings || !settings.adb_path || !settings.output_dir) {
            alert('请先配置adb文件路径、frida框架路径和报告输出路径');
            addLogEntry('请先配置adb文件路径、frida框架路径和报告输出路径', 'error');
            settingsModal.show();
            return;
        }
        ipcRenderer.invoke('screen-shot', {
            adbPath: settings.adb_path,
            outputDir: settings.output_dir,
        });
    })
    // 反编译
    document.getElementById('menuApkExtract').addEventListener('click', async () => {
        clearLog();
        const apkPath = apkPathInput.value;

        // 检查APK文件是否已选择
        if (!apkPath) {
            alert('请先选择APK文件');
            return;
        }
        // 加载配置文件
        const settings = await ipcRenderer.invoke('load-settings');
        if (!settings || !settings.adb_path || !settings.output_dir) {
            alert('请先配置adb文件路径和报告输出路径');
            addLogEntry('请先配置adb文件路径、frida框架路径和报告输出路径', 'error');
            settingsModal.show();
            return;
        }
        addLogEntry('反编译中，请耐心等待...', 'info');
        const result = await ipcRenderer.invoke('rebuild-apk', {
            apk_path: apkPath,apktool: settings.apktool, output_dir: settings.output_dir});
        if (result.success) {
            addLogEntry('反编译成功！', 'success');
        } else {
            addLogEntry(`反编译失败：${result.message}`, 'error');
        }
    });
    // 打开签名窗口
    document.getElementById('menuApkSign').addEventListener('click', async () => {
        clearLog();
        const apkPath = apkPathInput.value;

        // 检查APK文件是否已选择
        if (!apkPath) {
            alert('请先选择APK文件');
            return;
        }
        // 加载配置文件
        const settings = await ipcRenderer.invoke('load-settings');
        if (!settings || !settings.adb_path || !settings.output_dir) {
            alert('请先配置adb文件路径和报告输出路径');
            addLogEntry('请先配置adb文件路径、frida框架路径和报告输出路径', 'error');
            settingsModal.show();
            return;
        }
        const libsDir = path.join(process.cwd(), 'libs');
        const configPath = path.join(libsDir, 'keystore_config.json');
        addLogEntry(configPath, 'info');
        if (fs.existsSync(configPath)) {
            const data = fs.readFileSync(configPath, 'utf8');
            keystoreList = JSON.parse(data).data;
        }
        keystoreListView.innerHTML = '';
        if (keystoreList.length > 0) {
            keystoreList.forEach((item, index) => {
                const itemView = `
                    <li class="list-group-item list-item d-flex justify-content-between align-items-center">
                        <div class="item-name">${item.name}</div>
                        <div class="action-buttons">
                            <button class="btn btn-primary btn-sm keystore-select-btn" data-index="${index}" style="height: 36px;">
                                <i class="fas fa-check-circle me-1"></i>选择
                            </button>
                        </div>
                    </li>
                `;
                const modalContainer = document.createElement('div');
                modalContainer.innerHTML = itemView;
                const listItem = modalContainer.firstElementChild;
                keystoreListView.appendChild(listItem);
            });
        }
        resignModal.show();
    });
    // 事件委托 - 只需要绑定一次
    keystoreListView.addEventListener('click', function(event) {

        // 检查点击的是否是选择按钮
        if (event.target.classList.contains('keystore-select-btn') ||
            event.target.closest('.keystore-select-btn')) {

            const button = event.target.classList.contains('keystore-select-btn')
                ? event.target
                : event.target.closest('.keystore-select-btn');
            const index = parseInt(button.getAttribute('data-index'));
            // 重置所有项目UI
            const allItems = keystoreListView.querySelectorAll('.list-group-item');
            const allButtons = keystoreListView.querySelectorAll('.keystore-select-btn');
            allItems.forEach(item => {
                item.style.backgroundColor = ''; // 清除背景色
                item.style.transition = '';
            });
            allButtons.forEach(item => {
                item.classList.remove('btn-success');
                item.classList.add('btn-primary');
                item.innerHTML = '<i class="fas fa-check-circle me-1"></i>选择';
            });
            // 更新选中项目UI
            button.classList.add('btn-success');
            button.innerHTML = '<i class="fas fa-check-circle me-1"></i>已选择';
            const item = button.closest('.list-group-item');
            // 改变整个item的背景色
            item.style.backgroundColor = '#f8f9fa'; // 浅灰色
            // 可选：添加视觉反馈
            item.style.transition = 'background-color 0.3s ease';
            currentKeystore = keystoreList[index];
        }
    });

    // 改版本号
    document.getElementById('menuUpdateVersion').addEventListener('click', () => {
        clearLog();
        addLogEntry('APK改版本号功能尚未实现', 'warning');
    });
    // 签名文件管理
    document.getElementById('menuKeystoreSettings').addEventListener('click', () => {
        clearLog();
        keystoreModal.show();
        updateKeystoreList();

    });
    // 设置菜单点击事件
    document.getElementById('menuSettings').addEventListener('click', async () => {
        // 加载配置文件
        const settings = await ipcRenderer.invoke('load-settings');
        if (settings) {
            resourceDirInput.value = settings.frida_dir || '';
            outputInputInput.value = settings.output_dir || '';
            jsScriptPathInput.value = settings.script_path || '';
        }
        // 显示设置弹框
        settingsModal.show();
    });
    // 关于
    document.getElementById('menuAbout').addEventListener('click', () => {
        clearLog();
        addLogEntry('APK隐私检测工具 v1.0.0', 'info');
        addLogEntry('Copyright © 2025', 'info');
    });

    // 配置资源路径
    browseResourceButton.addEventListener('click', async () => {
        const path = await ipcRenderer.invoke('select-directory', '选择frida-server所在文件夹');
        if (path) {
            resourceDirInput.value = path;
        }
    });
    // apk签名 - 选择签名文件
    browseKeystoreButton.addEventListener('click', async () => {
        const path = await ipcRenderer.invoke('select-file', '选择keystore签名文件', [{
            name: 'Keystore Files',
            extensions: ['keystore']
        }]);
        if (path) {
            keystorePath.value = path;
        }
    });

    // 设置 - 输出目录
    browseReportOutputButton.addEventListener('click', async () => {
        const path = await ipcRenderer.invoke('select-directory', '选择报告输出目录');
        if (path) {
            outputInputInput.value = path;
        }
    });

    // 设置 - js脚本文件
    browseJsScriptButton.addEventListener('click', async () => {
        const path = await ipcRenderer.invoke('select-file', '选择js脚本文件', [{
            name: 'JavaScript Files',
            extensions: ['js']
        }]);
        if (path) {
            jsScriptPathInput.value = path;
        }
    });
    // 设置 - 清空js配置
    clearJsScriptButton.addEventListener('click', async () => {
        jsScriptPathInput.value = ''
        const settings = {
            adb_path: resourceDirInput.value + '\\adb.exe',
            apktool: resourceDirInput.value + '\\apktool.jar',
            frida_dir: resourceDirInput.value,
            output_dir: outputInputInput.value,
            jsScriptPath: ''
        };
        ipcRenderer.invoke('save-settings', settings);
    });

    // 设置 - 保存
    saveSettingsButton.addEventListener('click', async () => {
        const adbPath = resourceDirInput.value + '\\adb.exe';
        const apktool = resourceDirInput.value + '\\apktool.jar';
        const fridaServerDir = resourceDirInput.value;
        const outputInput = outputInputInput.value;
        const jsScriptPath = jsScriptPathInput.value;

        // 验证必填项
        if (!adbPath) {
            addLogEntry('请选择adb文件路径', 'error');
            return;
        }

        if (!fridaServerDir) {
            addLogEntry('请选择frida-server所在文件夹', 'error');
            return;
        }

        if (!outputInput) {
            addLogEntry('请选择报告输出目录', 'error');
            return;
        }

        const settings = {
            adb_path: adbPath,
            apktool: apktool,
            frida_dir: fridaServerDir,
            output_dir: outputInput,
            script_path: jsScriptPath
        };

        const result = await ipcRenderer.invoke('save-settings', settings);

        if (result.success) {
            addLogEntry('设置已保存', 'success');
            settingsModal.hide();
        } else {
            addLogEntry(`保存设置失败: ${result.message}`, 'error');
        }
    });

    // 日志函数
    function addLogEntry(message, type = '') {
        const entry = document.createElement('div');
        entry.className = `log-entry ${type}`;
        entry.textContent = message;
        logContent.appendChild(entry);

        // 确保滚动条滚动到底部，使用setTimeout确保在DOM更新后执行
        setTimeout(() => {
            logContent.scrollTo({
                top: element.scrollHeight,
                behavior: 'smooth'
            });
        }, 10);
    }

    // 清空日志
    function clearLog() {
        addLogEntry('清除日志')
        logContent.innerHTML = '';
    }

    //重置进度
    function resetProgress() {
        // 重置所有步骤为等待状态
        [environmentStatus, staticStatus, privacyStatus, reportStatus].forEach(step => {
            step.textContent = '等待中';
            step.className = 'progress-step waiting step-icon';
        });

    }

    // 打印静态分析结果
    function printAllKeyValues(obj, prefix = '', depth = 0) {
        if (obj === null || obj === undefined) {
            addLogEntry(`${prefix}: null`);
            return;
        }

        const type = typeof obj;

        // 如果是基本数据类型或null
        if (type !== 'object') {
            if (prefix.trim() === '') {
                addLogEntry(`    ${obj}`);
            } else {
                addLogEntry(`${prefix}:${obj}`);
            }
            return;
        }

        // 如果是数组
        if (Array.isArray(obj)) {
            addLogEntry(`${prefix}`);
            obj.forEach((item, index) => {
                printAllKeyValues(item, '    ', depth + 1);
            });
            return;
        }

        // 如果是对象
        if (prefix === '基础信息') {
            addLogEntry(prefix, 'info');
        } else if (prefix === '警告信息') {
            addLogEntry(prefix, 'warning');
        } else if (prefix === '错误信息') {
            addLogEntry(prefix, 'error');
        } else {
            addLogEntry(`${prefix === '' ? '' : prefix}`);
        }

        Object.entries(obj).forEach(([key, value]) => {
            const newPrefix = prefix === '' ? key : `${key}`;
            printAllKeyValues(value === '' ? '无数据' : value, newPrefix, depth + 1);
        });
    }

    // 更新签名管理界面
    function updateKeystoreList() {
        const libsDir = path.join(process.cwd(), 'libs');
        const configPath = path.join(libsDir, 'keystore_config.json');

        if (fs.existsSync(configPath)) {
            addLogEntry(configPath, 'info');
            const data = fs.readFileSync(configPath, 'utf8');
            keystoreList = JSON.parse(data).data;
        }
        dataListView.innerHTML = '';
        if (keystoreList.length === 0) {
            addLogEntry("暂无数据", 'info');
            emptyState.style.display = "block";
            listContainer.style.display = "none";
        } else {
            emptyState.style.display = "none";
            listContainer.style.display = "block";
            keystoreList.forEach((item, index) => {
                const itemView = `
                    <li class="list-group-item list-item d-flex justify-content-between align-items-center">
                        <div class="item-name">${item.name}</div>
                        <div class="action-buttons">
                            <button class="btn btn-danger btn-sm delete-btn keystore_delete_btn" data-index="${index}">
                                <i class="fas fa-trash-alt me-1"></i>删除
                            </button>
                        </div>
                    </li>
                `;
                const modalContainer = document.createElement('div');
                modalContainer.innerHTML = itemView;
                dataListView.appendChild(modalContainer.firstElementChild);
            });


        }
    }
    // 事件委托 - 只需要绑定一次
    dataListView.addEventListener('click', function(event) {
        // 检查点击的是否是选择按钮
        if (event.target.classList.contains('keystore_delete_btn') ||
            event.target.closest('.keystore_delete_btn')) {
            const button = event.target.classList.contains('keystore_delete_btn')
                ? event.target : event.target.closest('.keystore_delete_btn');
            const index = parseInt(button.getAttribute('data-index'));
            addLogEntry(`index = ${index}`, 'info');
            showDeleteDialog(index);
        }
    });

    // 显示删除签名弹框
    function showDeleteDialog(index) {
        addLogEntry(`01`, 'info');
        // keystoreModal.hide();

        deleteConfirmModal.show();
        addLogEntry(keystoreList[index].name, 'info');
        itemToDeleteName.textContent = keystoreList[index].name;
        pendingDeleteIndex = index;
    }

    // 执行删除签名
    confirmDeleteBtn.addEventListener('click', () => {
        if (pendingDeleteIndex !== -1) {
            deleteConfirmModal.hide();

            const libsDir = path.join(process.cwd(), 'libs');
            keystoreList.splice(pendingDeleteIndex, 1);
            const configPath = path.join(libsDir, 'keystore_config.json');
            const configData = {data: keystoreList, lastUpdate: new Date().toISOString()};
            fs.writeFileSync(configPath, JSON.stringify(configData, null, 2), 'utf8');
            pendingDeleteIndex = -1;
            updateKeystoreList();
        }
    })
    addKeystoreButton.addEventListener('click', () => {
        keystoreModal.hide();
        addKeyStoreModal.show();
    })

}

// 创建动态调试模态框
function createDynamicDebugModal() {
    // 检查是否已存在模态框
    if (document.getElementById('dynamicDebugModal')) return;

    // 创建模态框HTML
    const dynamicDebugHtml = `
      <div class="modal fade" id="dynamicDebugModal" tabindex="-1" aria-labelledby="apkInfoModalLabel" aria-hidden="true">
        <div class="modal-dialog modal-lg modal-dialog-scrollable">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title" id="apkInfoModalLabel">动态调试</h5>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="关闭"></button>
            </div>
            <div class="modal-body">
              <div class="mb-3 row">
                <div class="col">
                  <div class="input-group">
                    <input type="text" class="form-control" id="jsFilePathInput" placeholder="选择JS脚本文件..." readonly>
                    <button class="btn btn-outline-secondary" type="button" id="jsFileBrowseButton">选择文件</button>
                  </div>
                </div>
              </div>
             
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-primary" id="startDynamicDebug">开始动态调试</button>
            </div>
          </div>
        </div>
      </div>
    `;
    // 将模态框添加到DOM
    const modalContainer = document.createElement('div');
    modalContainer.innerHTML = dynamicDebugHtml;
    document.body.appendChild(modalContainer.firstElementChild);
}

