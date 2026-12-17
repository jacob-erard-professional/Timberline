const { contextBridge, ipcRenderer } = require('electron');

const methods = [
  'resume', 'login', 'logout', 'info', 'chats', 'chat', 'contacts', 'messages', 'sendText', 'sendAttachment', 'createChat',
  'react', 'edit', 'unsend', 'markRead', 'typing', 'saveAttachment', 'openExternal', 'copy', 'notify', 'window',
  'backgrounds', 'addBackground', 'removeBackground',
];
const api = { platform: process.platform };
for (const name of methods) {
  api[name] = async (...args) => {
    const result = await ipcRenderer.invoke('api', name, args);
    if (result.error) throw new Error(result.error);
    return result.value;
  };
}
api.on = handler => ipcRenderer.on('event', (_event, name, payload) => handler(name, payload));
contextBridge.exposeInMainWorld('api', api);
