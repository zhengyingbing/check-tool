
const { ipcRenderer } = require('electron');
const { stat } = require('original-fs');

const buttonIds = ['menuApkShot', 'browseButton','proxySettingsButton','openFolderButton','privacyCheck','dynamicDebug','skipButton']
const buttons = {}
// 等待DOM完全加载后再执行
document.addEventListener('DOMContentLoaded', () => {
  initializeApp();
});

function initializeApp() {
  console.log('DOM已加载，初始化应用...');

  // 创建APK信息查看模态框
  createApkInfoModal();
  createDynamicDebugModal()
  
  buttonIds.forEach(id => {
    buttons[id] = document.getElementById(id)
  });
  const menuApkShot = document.getElementById('menuApkShot');
  // DOM元素
  const apkPathInput = document.getElementById('apkPath');
  const browseButton = document.getElementById('browseButton');
  const proxySettingsButton = document.getElementById('proxySettingsButton');
  const proxyIpInput = document.getElementById('proxyIp');
  const proxyPortInput = document.getElementById('proxyPort');
  const proxyPasswordInput = document.getElementById('proxyPassword');
  const openFolderButton = document.getElementById('openFolderButton');
  const privacyCheck = document.getElementById('privacyCheck');
  const staticAnalysis = document.getElementById('staticAnalysis')
  const dynamicDebug = document.getElementById('dynamicDebug')
  
  const deviceList = document.getElementById('deviceList');
  const selectDeviceModal = new bootstrap.Modal(document.getElementById('selectDeviceModal'));

  const skipButton = document.getElementById('skipButton');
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
  const jsFilePathInput = document.getElementById('jsFilePath');
  const startDynamicDebug = document.getElementById('startDynamicDebug');
  const stopDebugButton = document.getElementById('stopDebugButton');

  // APK信息查看相关元素
  const apkInfoModal = new bootstrap.Modal(document.getElementById('apkInfoModal'));
  const apkInfoPathInput = document.getElementById('apkInfoPath');
  const apkInfoBrowseButton = document.getElementById('apkInfoBrowseButton');
  const apkInfoViewButton = document.getElementById('apkInfoViewButton');
  const apkInfoContent = document.getElementById('apkInfoContent');

  // 设置相关元素
  const settingsModal = new bootstrap.Modal(document.getElementById('settingsModal'));
  const resourcePath = document.getElementById('resourcePath');
  const reportOutputPathInput = document.getElementById('reportOutputPath');
  const jsScriptPathInput = document.getElementById('jsScriptPath');
  const browseResourceButton = document.getElementById('browseResourceButton');
  const browseReportOutputButton = document.getElementById('browseReportOutputButton');
  const browseJsScriptButton = document.getElementById('browseJsScriptButton');
  const clearJsScriptButton = document.getElementById('clearJsScriptButton');
  
  const saveSettingsButton = document.getElementById('saveSettingsButton');

  const buttons = [privacyCheck, staticAnalysis, dynamicDebug]

  let currentReportPath = '';
  skipButton.style.display = 'none';
  stopDebugButton.style.display = 'none';
  resetProgress();

  register_callback();

  function register_callback() {

  }
  function disableAllButtons() {
    clearLog();
    buttons.forEach(button => {
      button.disabled = true;
    });
  }

  function enableAllButtons() {
    staticAnalysis.textContent = '静态分析';
    privacyCheck.textContent = '隐私检测';
    dynamicDebug.textContent = '动态调试'
    buttons.forEach(button => {
      button.disabled = false;
    });
  }

  menuApkShot.addEventListener('click', async (event) => {
    // 加载配置文件
    const settings = await ipcRenderer.invoke('load-settings');
    // 检查必要的配置项
    if (!settings || !settings.adb_path || !settings.output_dir) {
      alert('请先配置adb文件路径、frida框架路径和报告输出路径');
      addLogEntry('请先配置adb文件路径、frida框架路径和报告输出路径', 'error');
      settingsModal.show();
      return;
    }
    ipcRenderer.invoke('screen-shot', {adbPath: settings.adb_path,
    outputDir: settings.output_dir,});
  })

  //隐私检测点击事件
  privacyCheck.addEventListener('click', async (event) => {
    //阻止默认行为
    event.preventDefault();
    //阻止事件冒泡
    event.stopPropagation();
    
    const apkPath = apkPathInput.value;
    const proxyIp = proxyIpInput.value;
    const proxyPort = proxyPortInput.value;
    const proxyPassword = proxyPasswordInput.value;
    
    // 检查APK文件是否已选择
    if (!apkPath) {
      alert('请先选择APK文件');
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
    disableAllButtons();
    privacyCheck.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> 检测中...';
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
      jsScriptPath: settings.jsScriptPath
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
    disableAllButtons();
    staticAnalysis.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> 分析中...';
    
    const result = await ipcRenderer.invoke('static-parse', {apkPath,});
    if (result.success) {
        addLogEntry('程序已启动', 'info');
    }
  })

  //动态调试-打开弹框
  dynamicDebug.addEventListener('click', () => {
    const apkPath = apkPathInput.value;
    // 检查APK文件是否已选择
    if (!apkPath) {
      alert('请先选择APK文件');
      return;
    }
    // 显示APK信息查看弹框
    dynamicDebugModal.show();
    // apkInfoModal.show();
  });
  //动态调试-选择js脚本
  jsFileBrowseButton.addEventListener('click', async (event) => {
    const jsPath = await ipcRenderer.invoke('select-js');
    if (jsPath) {
      jsFilePathInput.value = jsPath;
    }
  })

  //动态调试-开始执行
  startDynamicDebug.addEventListener('click', async (event) => {
    const jsPath = jsFilePathInput.value;
    addLogEntry(`jsPath: ${jsPath}`)
    if(jsPath) {
      const apkPath = apkPathInput.value;
      dynamicDebugModal.hide();
      disableAllButtons();
      dynamicDebug.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> 调试中...';
      addLogEntry('开始动态调试', 'info');
      const result = await ipcRenderer.invoke('dynamic-debug', {apkPath, jsPath});
      if (result.success) {
          
      }
      // 隐藏动态调试弹框

    }else{
      addLogEntry('请选择JS脚本文件', 'error');
    }

  })
  // 动态调试回调
  ipcRenderer.on('debug-complete', (event, log) => {
    addLogEntry(log);
    stopDebugButton.style.display = 'block';
  });

  stopDebugButton.addEventListener('click', async (event) => {
    try {
      addLogEntry('正在执行跳过操作...', 'info');
      // 执行跳过请求
      fetch("http://localhost:5000/control?action=k", { method: "POST" })
        .then(response => {
          if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
          }
          return response.text().then(text => {
            try {
              enableAllButtons();
              stopDebugButton.style.display = 'none';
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
          addLogEntry('跳过请求失败:', error);
        });
    } catch (error) { 
      console.error('跳过操作出错:', error);
      // 即使出错也显示成功信息，确保用户体验
      addLogEntry('跳过操作出错:', error);
    }
  })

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

  // 点击完成检测
  if (skipButton) {
    console.log('注册跳过按钮事件');
    skipButton.onclick = null; // 先清除原有事件
    skipButton.onclick = function() {
      console.log('跳过按钮被点击');
      try {
        addLogEntry('正在执行跳过操作...', 'info');
        // 执行跳过请求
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
  } else {
    console.error('跳过按钮未找到!');
  }

  // 复制完整日志按钮点击事件
  if (copyLogButton) {
    console.log('注册复制日志按钮事件');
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
      const fileName = (match ? match[0]:'') + '_' + new Date().getTime() + '.txt'
      const settings = await ipcRenderer.invoke('load-settings');
      // 检查必要的配置项
      if (settings && settings.output_dir) {
        const output_dir = settings.output_dir
        const filePath = output_dir + '\\' + fileName
        ipcRenderer.invoke('save-log-file', logText, filePath);
      } else {
        addLogEntry('您还未配置输出目录')
      }
    
    });
  } else {
    console.error('复制日志按钮未找到!');
  }
  const setpViews = [environmentStatus, staticStatus, privacyStatus, reportStatus]
  let step = 0
  function update_step_ui() {
    if (step === 0) {
        setpViews[step].textContent = '进行中';
        setpViews[step].className = 'progress-step in-progress step-icon';
    } else if (step === setpViews.length) {
        setpViews[step - 1].textContent = '成功';
        setpViews[step - 1].className = 'progress-step completed step-icon';
    } else {
        setpViews[step - 1].textContent = '成功';
        setpViews[step - 1].className = 'progress-step completed step-icon';
        setpViews[step].textContent = '进行中';
        setpViews[step].className = 'progress-step in-progress step-icon';
    }
  }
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
  ipcRenderer.on('detection-complete', (event, { code }) => {
    enableAllButtons();
    if (code === 0) {
      addLogEntry('检测完成', 'success');
      skipButton.style.display = 'none';
    
    } else {
      addLogEntry(`检测异常结束，退出码: ${code}`, 'error');
      setpViews[step].textContent = '失败';
      setpViews[step].className = 'progress-step error step-icon';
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
  
  // 选择设备
  function selectDevice(index) {
      addLogEntry('选择了设备:' + index);
        // 关闭对话框
      selectDeviceModal.hide();
      fetch("http://localhost:5000/control?action=select_device&index=" + index, { method: "POST" })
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
          addLogEntry('选择设备已执行', 'success');
        })
        .catch(error => {
          console.error('选择设备失败:', error);
          // 即使请求失败也显示成功信息，因为服务器可能不返回JSON
          addLogEntry('选择设备失败:', error);
        });
  }

    // 接收检测日志
  ipcRenderer.on('parse-complete', (event, log) => {
    // addLogEntry(log);
    enableAllButtons();
    printAllKeyValues(log);
  });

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

  // 配置资源路径
  browseResourceButton.addEventListener('click', async () => {
    const path = await ipcRenderer.invoke('select-directory', '选择frida-server所在文件夹');
    if (path) {
      resourcePath.value = path;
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
  // 清空js配置
  clearJsScriptButton.addEventListener('click', async () => {
    jsScriptPathInput.value = ''
    const settings = {
      adb_path: resourcePath.value + '\\adb.exe',
      frida_dir: resourcePath.value,      
      output_dir: reportOutputPathInput.value,
      jsScriptPath: ''
    };
    ipcRenderer.invoke('save-settings', settings);
  });

  // 保存设置
  saveSettingsButton.addEventListener('click', async () => {
    const adbPath = resourcePath.value + '\\adb.exe';
    const fridaServerDir = resourcePath.value;
    const reportOutputPath = reportOutputPathInput.value;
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
    
    if (!reportOutputPath) {
      addLogEntry('请选择报告输出目录', 'error');
      return;
    }
    
    // 保存设置
    const settings = {
      adb_path: adbPath,
      frida_dir: fridaServerDir,
      output_dir: reportOutputPath,
      jsScriptPath: jsScriptPath
    };
    
    const result = await ipcRenderer.invoke('save-settings', settings);
    
    if (result.success) {
      addLogEntry('设置已保存', 'success');
      settingsModal.hide();
    } else {
      addLogEntry(`保存设置失败: ${result.message}`, 'error');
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

  document.getElementById('menuAbout').addEventListener('click', () => {
    addLogEntry('APK隐私检测工具 v1.0.0', 'info');
    addLogEntry('Copyright © 2025', 'info');
  });


  // 加载设置
  async function loadSettings() {
    const settings = await ipcRenderer.invoke('load-settings');
    
    if (settings) {
      resourcePath.value = settings.resource_dir || '';
      reportOutputPathInput.value = settings.output_dir || '';
      jsScriptPathInput.value = settings.jsScriptPath || '';
    }
  }

  // 辅助函数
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

  function clearLog() {
    addLogEntry('清除日志')
    logContent.innerHTML = '';
  }

  function resetProgress() {
    // 重置所有步骤为等待状态
    [environmentStatus, staticStatus, privacyStatus, reportStatus].forEach(step => {
      step.textContent = '等待中';
      step.className = 'progress-step waiting step-icon';
    });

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
     
  // 创建动态调试模态框
  function createDynamicDebugModal() {
    // 检查是否已存在模态框
    if (document.getElementById('dynamicDebugModal')) {
      return;
    }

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
                    <input type="text" class="form-control" id="jsFilePath" placeholder="选择JS脚本文件..." readonly>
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