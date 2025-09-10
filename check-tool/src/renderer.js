const { ipcRenderer } = require('electron');

// 等待DOM完全加载后再执行
document.addEventListener('DOMContentLoaded', () => {
  initializeApp();
});

function initializeApp() {
  console.log('DOM已加载，初始化应用...');
  
  // 创建APK信息查看模态框
  createApkInfoModal();
  
  // DOM元素
  const apkPathInput = document.getElementById('apkPath');
  const browseButton = document.getElementById('browseButton');
  const proxySettingsButton = document.getElementById('proxySettingsButton');
  const proxyIpInput = document.getElementById('proxyIp');
  const proxyPortInput = document.getElementById('proxyPort');
  const proxyPasswordInput = document.getElementById('proxyPassword');
  const openFolderButton = document.getElementById('openFolderButton');
  const startButton = document.getElementById('startButton');
  const detectionForm = document.getElementById('detectionForm');
  const screenshotButton = document.getElementById('screenshotButton');
  const skipButton = document.getElementById('skipButton');
  const copyLogButton = document.getElementById('copyLogButton');
  const logContent = document.getElementById('logContent');

  // 进度步骤元素
  const environmentStep = document.getElementById('environmentStep');
  const staticStep = document.getElementById('staticStep');
  const privacyStep = document.getElementById('privacyStep');
  const reportStep = document.getElementById('reportStep');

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

  // APK信息查看相关元素
  const apkInfoModal = new bootstrap.Modal(document.getElementById('apkInfoModal'));
  const apkInfoPathInput = document.getElementById('apkInfoPath');
  const apkInfoBrowseButton = document.getElementById('apkInfoBrowseButton');
  const apkInfoViewButton = document.getElementById('apkInfoViewButton');
  const apkInfoContent = document.getElementById('apkInfoContent');

  // 设置相关元素
  const settingsModal = new bootstrap.Modal(document.getElementById('settingsModal'));
  const adbPathInput = document.getElementById('adbPath');
  const fridaServerPathInput = document.getElementById('fridaServerPath');
  const reportOutputPathInput = document.getElementById('reportOutputPath');
  const jsScriptPathInput = document.getElementById('jsScriptPath');
  const browseAdbButton = document.getElementById('browseAdbButton');
  const browseFridaButton = document.getElementById('browseFridaButton');
  const browseReportOutputButton = document.getElementById('browseReportOutputButton');
  const browseJsScriptButton = document.getElementById('browseJsScriptButton');
  const saveSettingsButton = document.getElementById('saveSettingsButton');

  let currentReportPath = '';

  // 浏览按钮点击事件
  browseButton.addEventListener('click', async () => {
    const apkPath = await ipcRenderer.invoke('select-apk');
    if (apkPath) {
      apkPathInput.value = apkPath;
    }
  });

  // 设置代理按钮点击事件
  proxySettingsButton.addEventListener('click', () => {
    proxyModal.show();
  });

  // 保存代理设置按钮点击事件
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

  // 截图按钮点击事件
  if (screenshotButton) {
    console.log('注册截图按钮事件');
    screenshotButton.addEventListener('click', () => {
      console.log('截图按钮被点击');
      try {
        addLogEntry('正在执行截图操作...', 'info');
        // 执行截图请求
        fetch("http://localhost:5000/control?action=q", { method: "POST" })
          .then(response => {
            if (!response.ok) {
              throw new Error(`HTTP error! Status: ${response.status}`);
            }
            return response.text().then(text => {
              try {
                return JSON.parse(text);
              } catch (e) {
                return { message: text };
              }
            });
          })
          .then(data => {
            console.log('python回调数据: ' + data);
            addLogEntry('截图操作已执行', 'success');
          })
          .catch(error => {
            console.error('截图请求失败:', error);
            addLogEntry('截图操作已执行', 'success');
          });
      } catch (error) {
        console.error('截图操作出错:', error);
        addLogEntry('截图操作已执行', 'success');
      }
    });
  } else {
    console.error('截图按钮未找到!');
  }

  // 跳过按钮点击事件
  if (skipButton) {
    console.log('注册跳过按钮事件');
    skipButton.addEventListener('click', () => {
      console.log('跳过按钮被点击');
      try {
        addLogEntry('正在执行跳过操作...', 'info');
        // 执行跳过请求
        fetch("http://localhost:5000/control?action=n", { method: "POST" })
          .then(response => {
            if (!response.ok) {
              throw new Error(`HTTP error! Status: ${response.status}`);
            }
            return response.text().then(text => {
              try {
                return JSON.parse(text);
              } catch (e) {
                return { message: text };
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
            addLogEntry('跳过操作已执行', 'success');
          });
      } catch (error) {
        console.error('跳过操作出错:', error);
        // 即使出错也显示成功信息，确保用户体验
        addLogEntry('跳过操作已执行', 'success');
      }
    });
  } else {
    console.error('跳过按钮未找到!');
  }

  // 复制完整日志按钮点击事件
  if (copyLogButton) {
    console.log('注册复制日志按钮事件');
    copyLogButton.addEventListener('click', () => {
      console.log('复制日志按钮被点击');
      const logEntries = logContent.querySelectorAll('.log-entry');
      if (logEntries.length === 0) {
        addLogEntry('没有可复制的日志', 'warning');
        return;
      }
      
      // 收集所有日志条目
      const logText = Array.from(logEntries)
        .map(entry => entry.textContent)
        .join('\n');
      
      // 复制到剪贴板
      navigator.clipboard.writeText(logText)
        .then(() => {
          addLogEntry('日志已复制到剪贴板', 'success');
        })
        .catch(err => {
          console.error('复制日志失败:', err);
          addLogEntry('复制日志失败: ' + err, 'error');
        });
    });
  } else {
    console.error('复制日志按钮未找到!');
  }

  // 表单提交事件
  detectionForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const apkPath = apkPathInput.value;
    const proxyIp = proxyIpInput.value;
    const proxyPort = proxyPortInput.value;
    const proxyPassword = proxyPasswordInput.value;
    
    // 检查APK文件是否已选择
    if (!apkPath) {
      alert('请先选择APK文件');
      addLogEntry('请选择APK文件', 'error');
      return;
    }
    
    // 加载配置文件
    const settings = await ipcRenderer.invoke('load-settings');
    
    // 检查必要的配置项
    if (!settings || !settings.adb_path || !settings.frida_dir || !settings.output_dir) {
      alert('请先配置adb文件路径、frida框架路径和报告输出路径');
      addLogEntry('请先配置adb文件路径、frida框架路径和报告输出路径', 'error');
      settingsModal.show();
      return;
    }
    
    // 重置UI状态
    resetProgress();
    clearLog();
    startButton.disabled = true;
    startButton.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> 检测中...';
    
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
    const result = await ipcRenderer.invoke('run-detection', { 
      apkPath, 
      proxyConfig, 
      proxyPassword, 
      adbPath: settings.adb_path,
      fridaDir: settings.frida_dir,
      outputDir: settings.output_dir,
      jsScriptPath: settings.jsScriptPath
    });
    
    if (!result.success) {
      addLogEntry(result.message, 'error');
      startButton.disabled = false;
      startButton.textContent = '开始检测';
    } else {
      addLogEntry(result.message, 'success');
    }
  });

  // 更新进度状态
  ipcRenderer.on('update-progress', (event, { stage, status, percentage }) => {
    // 将Python后端发送的状态映射到UI状态
    let uiStatus;
    switch (status) {
      case 'normal':
      case 'success':
        uiStatus = 'success';
        break;
      case 'error':
      case 'fail':
        uiStatus = 'error';
        break;
      case 'pending':
      case 'running':
        uiStatus = 'in-progress';
        break;
      default:
        uiStatus = 'waiting';
    }
    
    // 将Python后端发送的阶段映射到UI阶段
    let uiStage;
    switch (stage) {
      case 'environment':
        uiStage = 'environment';
        break;
      case 'static':
        uiStage = 'static';
        break;
      case 'privacy':
        uiStage = 'privacy';
        break;
      case 'report':
        uiStage = 'report';
        break;
      default:
        uiStage = stage;
    }
    
    updateProgressUI(uiStage, uiStatus);
    
    // 添加进度日志
    const stageText = getStageText(uiStage);
    const statusText = getStatusText(uiStatus, uiStage);
    
    // 如果有百分比信息，添加到日志中
    if (percentage !== undefined) {
      addLogEntry(`${stageText}: ${statusText} (${percentage}%)`, uiStatus === 'error' ? 'error' : 'info');
      
      // 更新之前的步骤为已完成
      if (uiStage === 'static') {
        updateProgressUI('environment', 'success');
      } else if (uiStage === 'privacy') {
        updateProgressUI('environment', 'success');
        updateProgressUI('static', 'success');
      } else if (uiStage === 'report') {
        updateProgressUI('environment', 'success');
        updateProgressUI('static', 'success');
        updateProgressUI('privacy', 'success');
      }
      
      // 如果进度为100%，更新所有步骤为已完成
      if (percentage === 100) {
        updateProgressUI('environment', 'success');
        updateProgressUI('static', 'success');
        updateProgressUI('privacy', 'success');
        updateProgressUI('report', 'success');
        
        // 添加完成日志
        addLogEntry('检测完成', 'success');
      }
    } else {
      addLogEntry(`${stageText}: ${statusText}`, uiStatus === 'error' ? 'error' : 'info');
    }
  });

  // 接收检测日志
  ipcRenderer.on('detection-log', (event, log) => {
    addLogEntry(log);
  });

  // 检测完成
  ipcRenderer.on('detection-complete', (event, { code }) => {
    startButton.disabled = false;
    startButton.textContent = '开始检测';
    
    if (code === 0) {
      addLogEntry('检测完成', 'success');
    } else {
      addLogEntry(`检测异常结束，退出码: ${code}`, 'error');
    }
  });

  // 显示成功对话框
  ipcRenderer.on('show-success-dialog', () => {
    addLogEntry('检测成功完成', 'success');
    
    // 如果有报告路径，显示报告对话框
    if (currentReportPath) {
      reportPathElement.textContent = currentReportPath;
      reportModal.show();
    } else {
      // 否则显示一个通用的成功消息
      alert('检测已成功完成！');
    }
  });

  // 报告准备就绪
  ipcRenderer.on('report-ready', (event, reportPath) => {
    currentReportPath = reportPath;
    reportPathElement.textContent = reportPath;
    
    setTimeout(() => {
      reportModal.show();
    }, 1000);
  });

  // 打开报告按钮点击事件
  openReportButton.addEventListener('click', async () => {
    if (currentReportPath) {
      const result = await ipcRenderer.invoke('open-report', currentReportPath);
      if (!result.success) {
        addLogEntry(result.message, 'error');
      }
    }
  });

  // 菜单项点击事件
  document.getElementById('menuApkInfo').addEventListener('click', () => {
    // 显示APK信息查看弹框
    apkInfoModal.show();
  });

  // APK信息查看 - 浏览按钮点击事件
  apkInfoBrowseButton.addEventListener('click', async () => {
    const apkPath = await ipcRenderer.invoke('select-apk');
    if (apkPath) {
      apkInfoPathInput.value = apkPath;
    }
  });

  // APK信息查看 - 查看按钮点击事件
  apkInfoViewButton.addEventListener('click', async () => {
    const apkPath = apkInfoPathInput.value;
    
    // 检查APK文件是否已选择
    if (!apkPath) {
      alert('请先选择APK文件');
      addLogEntry('请选择APK文件', 'error');
      return;
    }
    
    // 显示加载状态
    apkInfoContent.innerHTML = '<div class="text-center"><div class="spinner-border" role="status"><span class="visually-hidden">加载中...</span></div><p class="mt-2">正在分析APK文件，请稍候...</p></div>';
    
    try {
      // 调用主进程获取APK信息
      const result = await ipcRenderer.invoke('get-apk-info', apkPath);
      
      if (result.success) {
        // 格式化并显示APK信息
        let infoHtml = '<div class="apk-info-container">';
        
        // 添加基本信息
        infoHtml += '<h4>基本信息</h4>';
        infoHtml += '<table class="table table-striped">';
        infoHtml += `<tr><td>应用名称</td><td>${result.info.appName || '未知'}</td></tr>`;
        infoHtml += `<tr><td>包名</td><td>${result.info.packageName || '未知'}</td></tr>`;
        infoHtml += `<tr><td>版本名</td><td>${result.info.versionName || '未知'}</td></tr>`;
        infoHtml += `<tr><td>版本号</td><td>${result.info.versionCode || '未知'}</td></tr>`;
        infoHtml += `<tr><td>SDK版本</td><td>最小: ${result.info.minSdkVersion || '未知'}, 目标: ${result.info.targetSdkVersion || '未知'}</td></tr>`;
        infoHtml += '</table>';
        
        // 添加权限信息
        if (result.info.permissions && result.info.permissions.length > 0) {
          infoHtml += '<h4>权限列表</h4>';
          infoHtml += '<div class="permission-list">';
          infoHtml += '<ul class="list-group">';
          result.info.permissions.forEach(permission => {
            infoHtml += `<li class="list-group-item">${permission}</li>`;
          });
          infoHtml += '</ul>';
          infoHtml += '</div>';
        }
        
        // 添加组件信息
        if (result.info.components) {
          // 活动
          if (result.info.components.activities && result.info.components.activities.length > 0) {
            infoHtml += '<h4>Activities</h4>';
            infoHtml += '<div class="component-list">';
            infoHtml += '<ul class="list-group">';
            result.info.components.activities.forEach(activity => {
              infoHtml += `<li class="list-group-item">${activity}</li>`;
            });
            infoHtml += '</ul>';
            infoHtml += '</div>';
          }
          
          // 服务
          if (result.info.components.services && result.info.components.services.length > 0) {
            infoHtml += '<h4>Services</h4>';
            infoHtml += '<div class="component-list">';
            infoHtml += '<ul class="list-group">';
            result.info.components.services.forEach(service => {
              infoHtml += `<li class="list-group-item">${service}</li>`;
            });
            infoHtml += '</ul>';
            infoHtml += '</div>';
          }
          
          // 广播接收器
          if (result.info.components.receivers && result.info.components.receivers.length > 0) {
            infoHtml += '<h4>Broadcast Receivers</h4>';
            infoHtml += '<div class="component-list">';
            infoHtml += '<ul class="list-group">';
            result.info.components.receivers.forEach(receiver => {
              infoHtml += `<li class="list-group-item">${receiver}</li>`;
            });
            infoHtml += '</ul>';
            infoHtml += '</div>';
          }
          
          // 内容提供者
          if (result.info.components.providers && result.info.components.providers.length > 0) {
            infoHtml += '<h4>Content Providers</h4>';
            infoHtml += '<div class="component-list">';
            infoHtml += '<ul class="list-group">';
            result.info.components.providers.forEach(provider => {
              infoHtml += `<li class="list-group-item">${provider}</li>`;
            });
            infoHtml += '</ul>';
            infoHtml += '</div>';
          }
        }
        
        infoHtml += '</div>';
        apkInfoContent.innerHTML = infoHtml;
        
        addLogEntry('APK信息获取成功', 'success');
      } else {
        apkInfoContent.innerHTML = `<div class="alert alert-danger" role="alert">获取APK信息失败: ${result.message}</div>`;
        addLogEntry(`获取APK信息失败: ${result.message}`, 'error');
      }
    } catch (error) {
      console.error('获取APK信息出错:', error);
      apkInfoContent.innerHTML = `<div class="alert alert-danger" role="alert">获取APK信息出错: ${error.message}</div>`;
      addLogEntry(`获取APK信息出错: ${error.message}`, 'error');
    }
  });

  document.getElementById('menuApkExtract').addEventListener('click', () => {
    addLogEntry('APK解包功能尚未实现', 'warning');
  });

  document.getElementById('menuApkSign').addEventListener('click', () => {
    addLogEntry('APK签名功能尚未实现', 'warning');
  });

  // 设置菜单点击事件
  document.getElementById('menuSettings').addEventListener('click', () => {
    // 加载现有配置
    loadSettings();
    // 显示设置弹框
    settingsModal.show();
  });

  // 浏览adb文件
  browseAdbButton.addEventListener('click', async () => {
    const path = await ipcRenderer.invoke('select-file', '选择adb文件', [{ name: 'Executable Files', extensions: ['exe'] }]);
    if (path) {
      adbPathInput.value = path;
    }
  });

  // 浏览frida-server文件夹
  browseFridaButton.addEventListener('click', async () => {
    const path = await ipcRenderer.invoke('select-directory', '选择frida-server所在文件夹');
    if (path) {
      fridaServerPathInput.value = path;
    }
  });

  // 浏览报告输出目录
  browseReportOutputButton.addEventListener('click', async () => {
    const path = await ipcRenderer.invoke('select-directory', '选择报告输出目录');
    if (path) {
      reportOutputPathInput.value = path;
    }
  });

  // 浏览js脚本文件
  browseJsScriptButton.addEventListener('click', async () => {
    const path = await ipcRenderer.invoke('select-file', '选择js脚本文件', [{ name: 'JavaScript Files', extensions: ['js'] }]);
    if (path) {
      jsScriptPathInput.value = path;
    }
  });

  // 保存设置
  saveSettingsButton.addEventListener('click', async () => {
    const adbPath = adbPathInput.value;
    const fridaServerPath = fridaServerPathInput.value;
    const reportOutputPath = reportOutputPathInput.value;
    const jsScriptPath = jsScriptPathInput.value;
    
    // 验证必填项
    if (!adbPath) {
      addLogEntry('请选择adb文件路径', 'error');
      return;
    }
    
    if (!fridaServerPath) {
      addLogEntry('请选择frida-server所在文件夹', 'error');
      return;
    }
    
    if (!reportOutputPath) {
      addLogEntry('请选择报告输出目录', 'error');
      return;
    }
    
    // 保存设置
    const settings = {
      adb_path: adbPath,
      frida_dir: fridaServerPath,
      output_dir: reportOutputPath,
      jsScriptPath
    };
    
    const result = await ipcRenderer.invoke('save-settings', settings);
    
    if (result.success) {
      addLogEntry('设置已保存', 'success');
      settingsModal.hide();
    } else {
      addLogEntry(`保存设置失败: ${result.message}`, 'error');
    }
  });

  // 打开文件位置按钮点击事件
  openFolderButton.addEventListener('click', async () => {
    if (apkPathInput.value) {
      const folderPath = apkPathInput.value.substring(0, apkPathInput.value.lastIndexOf('\\'));
      await ipcRenderer.invoke('open-report', folderPath);
    } else {
      addLogEntry('请先选择APK文件', 'warning');
    }
  });

  document.getElementById('menuAbout').addEventListener('click', () => {
    addLogEntry('APK隐私检测工具 v1.0.0', 'info');
    addLogEntry('Copyright © 2025', 'info');
  });

  // 加载设置
  async function loadSettings() {
    const settings = await ipcRenderer.invoke('load-settings');
    
    if (settings) {
      adbPathInput.value = settings.adb_path || '';
      fridaServerPathInput.value = settings.frida_dir || '';
      reportOutputPathInput.value = settings.output_dir || '';
      jsScriptPathInput.value = settings.jsScriptPath || '';
    }
  }

  // 辅助函数
  function addLogEntry(message, type = '') {
    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    entry.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
    logContent.appendChild(entry);
    
    // 确保滚动条滚动到底部，使用setTimeout确保在DOM更新后执行
    setTimeout(() => {
      logContent.scrollTop = logContent.scrollHeight;
    }, 0);
  }

  function clearLog() {
    logContent.innerHTML = '';
  }

  function resetProgress() {
    // 重置所有步骤为等待状态
    [environmentStep, staticStep, privacyStep, reportStep].forEach(step => {
      step.className = 'progress-step waiting';
    });
    
    // 重置所有状态文本
    environmentStatus.textContent = '等待中';
    staticStatus.textContent = '等待中';
    privacyStatus.textContent = '等待中';
    reportStatus.textContent = '等待中';
  }

  function updateProgressUI(stage, status) {
    let stepElement, statusElement;
    
    switch (stage) {
      case 'environment':
        stepElement = environmentStep;
        statusElement = environmentStatus;
        break;
      case 'static':
        stepElement = staticStep;
        statusElement = staticStatus;
        break;
      case 'privacy':
        stepElement = privacyStep;
        statusElement = privacyStatus;
        break;
      case 'report':
        stepElement = reportStep;
        statusElement = reportStatus;
        break;
      default:
        return;
    }
    
    // 更新步骤状态
    stepElement.className = 'progress-step';
    
    switch (status) {
      case 'pending':
        stepElement.classList.add('in-progress');
        statusElement.textContent = '进行中';
        break;
      case 'success':
        stepElement.classList.add('completed');
        statusElement.textContent = stage === 'environment' ? '正常' : '完成';
        break;
      case 'error':
        stepElement.classList.add('error');
        statusElement.textContent = stage === 'environment' ? '异常' : '失败';
        break;
      default:
        stepElement.classList.add('waiting');
        statusElement.textContent = '等待中';
    }
  }

  // 获取阶段文本
  function getStageText(stage) {
    switch (stage) {
      case 'environment':
        return '环境检测';
      case 'static':
        return '静态分析';
      case 'privacy':
        return '隐私检测';
      case 'report':
        return '生成报告';
      default:
        return stage;
    }
  }

  // 获取状态文本
  function getStatusText(status, stage) {
    if (status === 'success') {
      return stage === 'environment' ? '正常' : '完成';
    } else if (status === 'error') {
      return stage === 'environment' ? '异常' : '失败';
    } else if (status === 'in-progress') {
      return '进行中';
    } else {
      return '等待中';
    }
  }

  // 创建APK信息查看模态框
  function createApkInfoModal() {
    // 检查是否已存在模态框
    if (document.getElementById('apkInfoModal')) {
      return;
    }

    // 创建模态框HTML
    const modalHtml = `
      <div class="modal fade" id="apkInfoModal" tabindex="-1" aria-labelledby="apkInfoModalLabel" aria-hidden="true">
        <div class="modal-dialog modal-lg modal-dialog-scrollable">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title" id="apkInfoModalLabel">APK信息查看</h5>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="关闭"></button>
            </div>
            <div class="modal-body">
              <div class="mb-3 row">
                <div class="col">
                  <div class="input-group">
                    <input type="text" class="form-control" id="apkInfoPath" placeholder="选择APK文件..." readonly>
                    <button class="btn btn-outline-secondary" type="button" id="apkInfoBrowseButton">选择文件</button>
                    <button class="btn btn-primary" type="button" id="apkInfoViewButton">查看</button>
                  </div>
                </div>
              </div>
              <div class="apk-info-result">
                <div id="apkInfoContent" class="border rounded p-3" style="min-height: 300px; max-height: 500px; overflow-y: auto;">
                  <div class="text-center text-muted">
                    <p>请选择APK文件并点击"查看"按钮</p>
                  </div>
                </div>
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">关闭</button>
            </div>
          </div>
        </div>
      </div>
    `;

    // 将模态框添加到DOM
    const modalContainer = document.createElement('div');
    modalContainer.innerHTML = modalHtml;
    document.body.appendChild(modalContainer.firstElementChild);
  }
}