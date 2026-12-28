/* =====================================================================
   浏览器端 Web Crypto API 解密模块（PBKDF2-SHA256 + AES-256-GCM）
   纯本地解密，零后端请求，与 scripts/encrypt_payload.mjs 一一对应。
   ===================================================================== */

(function () {
  function base64ToBytes(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  async function decryptPayload(encryptedObj, passcode) {
    if (!window.crypto || !window.crypto.subtle) {
      const err = new Error("当前浏览器环境不支持 Web Crypto API，请通过 https:// 线上链接或 http://127.0.0.1:8765 打开。");
      err.code = "ERR_INSECURE_CONTEXT";
      throw err;
    }

    const cleanCode = String(passcode || "").trim();
    if (!cleanCode) {
      const err = new Error("请输入纪念日暗号。");
      err.code = "ERR_EMPTY";
      throw err;
    }

    const enc = new TextEncoder();
    const salt = base64ToBytes(encryptedObj.salt);
    const iv = base64ToBytes(encryptedObj.iv);
    const ct = base64ToBytes(encryptedObj.ct);
    const iterations = Number(encryptedObj.iter || 150000);

    const keyMaterial = await window.crypto.subtle.importKey(
      "raw",
      enc.encode(cleanCode),
      "PBKDF2",
      false,
      ["deriveKey"]
    );

    const aesKey = await window.crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt,
        iterations,
        hash: "SHA-256",
      },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );

    const plainBuf = await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      aesKey,
      ct
    );

    const jsonStr = new TextDecoder().decode(plainBuf);
    return JSON.parse(jsonStr);
  }

  window.CHAT_CRYPTO = { decryptPayload };
})();
