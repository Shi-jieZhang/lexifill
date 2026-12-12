import { useEffect, useState } from "react";

export function InstallHelp() {
  const [status, setStatus] = useState("正在准备离线资源…");
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) {
      setStatus("当前环境未启用离线缓存");
      return;
    }
    let active = true;
    const registration = navigator.serviceWorker.register("./sw.js");
    registration.then(async worker => {
      await navigator.serviceWorker.ready;
      if (!active) return;
      setStatus(worker.waiting ? "新版已下载，关闭所有应用标签页后重新打开" : "已支持离线练习");
    }).catch(() => {
      if (active) setStatus("离线缓存不可用，请联网后重试");
    });
    return () => { active = false; };
  }, []);

  return (
    <details className="install-help">
      <summary>安装到手机 · {status}</summary>
      <p>iPhone 或 iPad 上用 Safari 打开，在分享菜单选择「添加到主屏幕」。Android 上用 Chrome 打开，在菜单选择「安装应用」或「添加到主屏幕」。</p>
      <p>首次打开请保持联网，直到离线资源准备完成。个人词表不会跨设备同步，换设备或清除浏览器数据前请在「我的词表 → 导出」下载备份。</p>
    </details>
  );
}
