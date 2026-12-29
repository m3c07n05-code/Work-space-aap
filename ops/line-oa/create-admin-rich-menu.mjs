import { readFile } from "node:fs/promises";

const apiBase = "https://api.line.me/v2/bot";
const apiDataBase = "https://api-data.line.me/v2/bot";
const retryableUploadStatuses = new Set([429, 500, 502, 503, 504]);
const retryDelaysMs = [2_000, 4_000, 8_000];
const imagePath = new URL("./assets/CRD_RichMenu_2500x1686.jpg", import.meta.url);

function requireValue(value, name) {
  if (!value?.trim()) throw new Error(`Missing required environment value: ${name}`);
  return value.trim();
}

function redactSecrets(value, token) {
  return value
    .replace(/Bearer\s+\S+/gi, "Bearer [REDACTED]")
    .replaceAll(token, "[REDACTED]");
}

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function jpegDimensions(buffer) {
  if (buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    throw new Error("The Rich Menu image is not a JPEG.");
  }

  const frameMarkers = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
  let offset = 2;
  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset++;
      continue;
    }
    while (buffer[offset] === 0xff) offset++;
    const marker = buffer[offset++];
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      continue;
    }

    const segmentLength = buffer.readUInt16BE(offset);
    if (frameMarkers.has(marker)) {
      return {
        width: buffer.readUInt16BE(offset + 5),
        height: buffer.readUInt16BE(offset + 3),
      };
    }
    offset += segmentLength;
  }
  throw new Error("Could not read the JPEG dimensions.");
}

async function lineRequest(operation, route, options = {}, { baseUrl = apiBase, retryUpload = false } = {}) {
  const maxAttempts = retryUpload ? retryDelaysMs.length + 1 : 1;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let response;
    try {
      response = await fetch(`${baseUrl}${route}`, {
        ...options,
        headers: {
          Authorization: `Bearer ${accessToken}`,
          ...options.headers,
        },
        signal: AbortSignal.timeout(30_000),
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error(
        `LINE ${operation} failed before receiving an HTTP response (HTTP status unavailable; response body unavailable): ${redactSecrets(errorMessage, accessToken)}`,
      );
      throw error;
    }

    if (response.ok) return response;

    const responseBody = redactSecrets(await response.text(), accessToken);
    const errorMessage = `LINE ${operation} failed with HTTP ${response.status}: ${responseBody || "(empty response body)"}`;
    console.error(errorMessage);

    if (!retryUpload || !retryableUploadStatuses.has(response.status) || attempt === maxAttempts) {
      throw new Error(errorMessage);
    }

    const retryDelay = retryDelaysMs[attempt - 1];
    console.warn(`Retrying LINE ${operation} in ${retryDelay / 1_000}s (attempt ${attempt + 1}/${maxAttempts}).`);
    await delay(retryDelay);
  }
}

const accessToken = requireValue(process.env.LINE_CHANNEL_ACCESS_TOKEN, "LINE_CHANNEL_ACCESS_TOKEN");
const adminUserId = requireValue(process.env.LINE_ADMIN_USER_ID, "LINE_ADMIN_USER_ID");
const sourceRichMenuId = requireValue(process.env.SOURCE_RICH_MENU_ID, "SOURCE_RICH_MENU_ID");

const imageBuffer = await readFile(imagePath).catch(() => {
  throw new Error("Required Rich Menu image is missing: ops/line-oa/assets/CRD_RichMenu_2500x1686.jpg");
});
if (imageBuffer.byteLength > 1_048_576) {
  throw new Error(`Rich Menu image must be no larger than 1048576 bytes; found ${imageBuffer.byteLength}.`);
}
const dimensions = jpegDimensions(imageBuffer);
if (dimensions.width !== 2500 || dimensions.height !== 1686) {
  throw new Error(`Rich Menu image must be 2500x1686 pixels; found ${dimensions.width}x${dimensions.height}.`);
}

const sourceResponse = await lineRequest(
  "source Rich Menu lookup",
  `/richmenu/${encodeURIComponent(sourceRichMenuId)}`,
);
const sourceMenu = await sourceResponse.json();
if (!Array.isArray(sourceMenu.areas) || sourceMenu.areas.length !== 6) {
  throw new Error("The source Rich Menu must contain exactly six areas.");
}
if (sourceMenu.areas.some(({ action }) => !action || typeof action !== "object")) {
  throw new Error("Every source Rich Menu area must have an action.");
}

const xPositions = [1085, 1545, 2005];
const rows = [
  { y: 210, height: 715 },
  { y: 945, height: 670 },
];
const areas = rows.flatMap((row, rowIndex) =>
  xPositions.map((x, columnIndex) => ({
    bounds: { x, y: row.y, width: 435, height: row.height },
    action: sourceMenu.areas[rowIndex * xPositions.length + columnIndex].action,
  })),
);

const chatBarText = sourceMenu.chatBarText || "Menu";
if (chatBarText.length > 14) throw new Error("Source Rich Menu chatBarText exceeds LINE's 14-character limit.");

const createResponse = await lineRequest("Rich Menu creation", "/richmenu", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    size: { width: 2500, height: 1686 },
    selected: Boolean(sourceMenu.selected),
    name: "CRD Admin Rich Menu",
    chatBarText,
    areas,
  }),
});
const { richMenuId } = await createResponse.json();
if (!richMenuId) throw new Error("LINE did not return the new Rich Menu ID.");

let linked = false;
try {
  await delay(2_000);
  await lineRequest("Rich Menu image upload", `/richmenu/${encodeURIComponent(richMenuId)}/content`, {
    method: "POST",
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Length": String(imageBuffer.byteLength),
    },
    body: imageBuffer,
  }, { baseUrl: apiDataBase, retryUpload: true });
  await lineRequest(
    "Admin Rich Menu linking",
    `/user/${encodeURIComponent(adminUserId)}/richmenu/${encodeURIComponent(richMenuId)}`,
    { method: "POST" },
  );
  linked = true;
} finally {
  if (!linked) {
    await lineRequest("incomplete Rich Menu cleanup", `/richmenu/${encodeURIComponent(richMenuId)}`, {
      method: "DELETE",
    }).catch((cleanupError) => {
      console.error(`Cleanup failed; unlinked Rich Menu ${richMenuId} may remain.`);
      throw cleanupError;
    });
  }
}

console.log("Admin Rich Menu created, image uploaded, and linked successfully.");
