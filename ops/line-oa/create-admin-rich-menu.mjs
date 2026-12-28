import { readFile } from "node:fs/promises";

const apiBase = "https://api.line.me/v2/bot";
const imagePath = new URL("./assets/CRD_RichMenu_2500x1686.jpg", import.meta.url);

function requireValue(value, name) {
  if (!value?.trim()) throw new Error(`Missing required environment value: ${name}`);
  return value.trim();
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

async function lineRequest(operation, route, options = {}) {
  const response = await fetch(`${apiBase}${route}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...options.headers,
    },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`LINE ${operation} failed with HTTP ${response.status}.`);
  return response;
}

const accessToken = requireValue(process.env.LINE_CHANNEL_ACCESS_TOKEN, "LINE_CHANNEL_ACCESS_TOKEN");
const adminUserId = requireValue(process.env.LINE_ADMIN_USER_ID, "LINE_ADMIN_USER_ID");
const sourceRichMenuId = requireValue(process.env.SOURCE_RICH_MENU_ID, "SOURCE_RICH_MENU_ID");

const image = await readFile(imagePath).catch(() => {
  throw new Error("Required Rich Menu image is missing: ops/line-oa/assets/CRD_RichMenu_2500x1686.jpg");
});
const dimensions = jpegDimensions(image);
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
  await lineRequest("Rich Menu image upload", `/richmenu/${encodeURIComponent(richMenuId)}/content`, {
    method: "POST",
    headers: { "Content-Type": "image/jpeg" },
    body: image,
  });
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
