/**
 * NATEE / User Custom Backend Gateway Service
 * 
 * บริการเชื่อมต่อและส่งคำสั่ง/ข้อมูลตรงไปยัง "ระบบหลังบ้านส่วนตัวของผู้ใช้"
 * รองรับทั้ง Custom REST API, Webhook, Google Cloud Run, VPS หรือ Google Apps Script
 */

const STORAGE_KEY_BACKEND_CONFIG = 'user_custom_backend_config';

// ค่าเริ่มต้น: ดึงจาก Environment Variable หรือ Fallback ไปยัง Proxy ภายใน
const DEFAULT_CONFIG = {
  baseUrl: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_BACKEND_API_URL) || '',
  apiKey: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_BACKEND_API_KEY) || '',
  webhookUrl: '',
  headers: {
    'Content-Type': 'application/json',
    'X-Client-Platform': 'NATEE-Enterprise-Client'
  },
  timeoutMs: 10000
};

/**
 * ดึงการตั้งค่าหลังบ้านของผู้ใช้จาก LocalStorage
 */
export function getUserBackendConfig() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_BACKEND_CONFIG);
    if (saved) {
      return { ...DEFAULT_CONFIG, ...JSON.parse(saved) };
    }
  } catch (e) {
    console.warn('Could not read user backend config from storage:', e);
  }
  return DEFAULT_CONFIG;
}

/**
 * บันทึกการตั้งค่าหลังบ้านของผู้ใช้
 */
export function saveUserBackendConfig(newConfig) {
  try {
    const merged = { ...getUserBackendConfig(), ...newConfig };
    localStorage.setItem(STORAGE_KEY_BACKEND_CONFIG, JSON.stringify(merged));
    return merged;
  } catch (e) {
    console.error('Failed to save backend config:', e);
    return null;
  }
}

/**
 * ฟังก์ชันหลักในการส่งคำสั่ง/ข้อมูลไปยัง "ระบบหลังบ้านของผู้ใช้"
 * @param {string} endpoint - เช่น '/api/contact', '/api/orders', หรือ action name
 * @param {object} payload - ข้อมูลคำสั่งที่ต้องการส่ง
 * @returns {Promise<object>} ผลลัพธ์ตอบกลับจากหลังบ้าน
 */
export async function sendToUserBackend(endpoint, payload = {}) {
  const config = getUserBackendConfig();
  const timestamp = new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' });
  
  // กำหนด Target URL: หากผู้ใช้ระบุ Webhook หรือ Custom Base URL ให้ยิงตรงไปที่นั่น
  let targetUrl = '';
  if (config.webhookUrl && config.webhookUrl.trim()) {
    targetUrl = config.webhookUrl.trim();
  } else if (config.baseUrl && config.baseUrl.trim()) {
    const base = config.baseUrl.trim().replace(/\/+$/, '');
    const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    targetUrl = `${base}${path}`;
  } else {
    // หากยังไม่กำหนด URL ภายนอก ให้ยิงเข้า Gateway ภายในของระบบนี้
    targetUrl = endpoint.startsWith('/') ? endpoint : `/api/${endpoint}`;
  }

  const enrichedPayload = {
    ...payload,
    _clientMeta: {
      source: 'NATEE_WEB_CLIENT',
      timestamp,
      origin: typeof window !== 'undefined' ? window.location.origin : '',
      clientVersion: '2.6.0'
    }
  };

  const headers = {
    'Content-Type': 'application/json',
    ...(config.apiKey ? { 'Authorization': `Bearer ${config.apiKey.trim()}` } : {}),
    ...(config.headers || {})
  };

  console.log(`[User Backend Dispatch] 🚀 กำลังส่งคำสั่งไปยังหลังบ้านของคุณ: ${targetUrl}`, enrichedPayload);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), config.timeoutMs || 10000);

    const response = await fetch(targetUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(enrichedPayload),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    let responseData = {};
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      responseData = await response.json();
    } else {
      const text = await response.text();
      responseData = { rawText: text };
    }

    if (!response.ok) {
      throw new Error(responseData?.error || responseData?.message || `HTTP ${response.status} ${response.statusText}`);
    }

    console.log(`[User Backend Dispatch] ✅ หลังบ้านตอบรับสำเร็จ (${response.status}):`, responseData);

    return {
      success: true,
      statusCode: response.status,
      targetUrl,
      timestamp,
      data: responseData
    };

  } catch (error) {
    console.error(`[User Backend Dispatch] ❌ เกิดข้อผิดพลาดในการเชื่อมต่อหลังบ้าน:`, error);
    
    // หากเชื่อมต่อไปยัง URL ภายนอกไม่ผ่าน ให้ส่งข้อมูลสรุปกลับไปเพื่อให้ UI แจ้งเตือนผู้ใช้
    return {
      success: false,
      targetUrl,
      timestamp,
      error: error.message || 'ไม่สามารถเชื่อมต่อไปยัง URL หลังบ้านที่คุณกำหนดได้ โปรดตรวจสอบการอนุญาต CORS หรือความพร้อมของเซิร์ฟเวอร์',
      isCustomBackend: Boolean(config.baseUrl || config.webhookUrl)
    };
  }
}

/**
 * ทดสอบยิง Ping ทดสอบการเชื่อมต่อไปยังระบบหลังบ้านของผู้ใช้
 */
export async function testUserBackendConnection() {
  const config = getUserBackendConfig();
  if (!config.baseUrl && !config.webhookUrl) {
    return {
      success: false,
      error: 'ยังไม่ได้ระบุ URL หรือ Webhook ระบบหลังบ้านของคุณ'
    };
  }

  return await sendToUserBackend('/api/ping', {
    action: 'PING_HEALTH_CHECK',
    testTime: new Date().toISOString()
  });
}
