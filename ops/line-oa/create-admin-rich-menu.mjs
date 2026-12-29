import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const apiBase = "https://api.line.me/v2/bot";
const apiDataBase = "https://api-data.line.me/v2/bot";
const retryableUploadStatuses = new Set([429, 500, 502, 503, 504]);
const retryDelaysMs = [2_000, 4_000, 8_000];

export const DEFAULT_ADMIN_LIFF_URL = "https://liff.line.me/2013484495-N2OYd1jm";
export const DEFAULT_BRANCH_LIFF_URL = "https://liff.line.me/2013484495-2dxTAju5";

const adminImagePath = new URL("./assets/CRD_RichMenu_Admin_Final_2500x1686.jpg", import.meta.url);
const userImagePath = new URL("./assets/CRD_RichMenu_User_Final_2500x1686.jpg", import.meta.url);

export function requireValue(value, name) {
  if (!value?.trim()) throw new Error(`Missing required environment value: ${name}`);
  return value.trim();
}

export function resolveHttpsUrl(value, fallback, name) {
  const resolved = (value?.trim() || fallback || "").trim();
  if (!resolved.startsWith("https://")) {
    throw new Error(`${name} must start with https://`);
  }
  return resolved;
}

export function redactSecrets(value, secrets) {
  let out = value.replace(/Bearer\s+\S+/gi, "Bearer [REDACTED]");
  for (const secret of secrets) {
    if (secret) out = out.replaceAll(secret, "[REDACTED]");
  }
  return out;
}

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export function jpegDimensions(buffer) {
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

async function loadValidatedImage(fileUrl, label) {
  const imageBuffer = await readFile(fileUrl).catch(() => {
    throw new Error(`Required Rich Menu image is missing: ${label}`);
  });
  if (imageBuffer.byteLength > 1_048_576) {
    throw new Error(`${label} must be <= 1048576 bytes; found ${imageBuffer.byteLength}.`);
  }
  const dimensions = jpegDimensions(imageBuffer);
  if (dimensions.width !== 2500 || dimensions.height !== 1686) {
    throw new Error(`${label} must be 2500x1686 pixels; found ${dimensions.width}x${dimensions.height}.`);
  }
  return imageBuffer;
}

/**
 * Maps an existing Admin 3x2 card action:
 * - CRD WEB root (`crd.nateework.cloud`) -> ADMIN_LIFF_URL (Full-Screen LIFF)
 * - CRD Branch Forms (`crd.nateework.cloud/forms`) -> BRANCH_LIFF_URL (Full-Screen LIFF)
 * - Google Sheets / Google Docs / Google Drive / Apps Script / FTC Welfare -> preserved as standard external URLs!
 */
export function mapAdminCardAction(action, { adminLiffUrl, branchLiffUrl }) {
  if (!action || typeof action !== "object") {
    throw new Error("Every source Rich Menu card area must have a valid action.");
  }
  if (action.type !== "uri" || typeof action.uri !== "string") {
    return action;
  }

  let parsed;
  try {
    parsed = new URL(action.uri);
  } catch {
    return action;
  }

  // Keep Google Sheets, Google Docs, Google Drive, Apps Script, and external portals as standard URLs
  if (parsed.hostname !== "crd.nateework.cloud") {
    return action;
  }

  if (parsed.pathname.startsWith("/forms")) {
    return { ...action, uri: branchLiffUrl };
  }

  if (parsed.pathname === "/" || parsed.pathname === "") {
    return { ...action, uri: adminLiffUrl };
  }

  return action;
}

export function buildDualRichMenuAreas({
  adminLiffUrl,
  branchLiffUrl,
  branchGroupUrl,
  sixCardActions,
}) {
  if (!Array.isArray(sixCardActions) || sixCardActions.length !== 6) {
    throw new Error("Expected exactly six Admin card actions.");
  }

  // 1. User / Branch Default Rich Menu (4 areas: Left OPEN hero + Right 1-over-2)
  const userAreas = [
    {
      bounds: { x: 0, y: 0, width: 1120, height: 1686 },
      action: { type: "uri", label: "Branch Forms", uri: branchLiffUrl },
    },
    {
      bounds: { x: 1120, y: 0, width: 1380, height: 930 },
      action: { type: "uri", label: "CRD WEB", uri: adminLiffUrl },
    },
    {
      bounds: { x: 1120, y: 930, width: 690, height: 756 },
      action: { type: "uri", label: "FTC Welfare", uri: "https://ftc-welfare.netlify.app" },
    },
    {
      bounds: { x: 1810, y: 930, width: 690, height: 756 },
      action: { type: "uri", label: "LINE Group 10 ศปง.", uri: branchGroupUrl },
    },
  ];

  // 2. Admin Per-User Rich Menu (7 areas: Left OPEN hero + Right 3x2 grid)
  const adminX = [1050, 1533, 2016];
  const adminW = [483, 483, 484];
  const adminRows = [
    { y: 0, height: 843 },
    { y: 843, height: 843 },
  ];
  const adminAreas = [
    {
      bounds: { x: 0, y: 0, width: 1050, height: 1686 },
      action: { type: "uri", label: "Branch Forms", uri: branchLiffUrl },
    },
    ...adminRows.flatMap((row, rowIndex) =>
      adminX.map((x, colIndex) => ({
        bounds: { x, y: row.y, width: adminW[colIndex], height: row.height },
        action: mapAdminCardAction(sixCardActions[rowIndex * 3 + colIndex], {
          adminLiffUrl,
          branchLiffUrl,
        }),
      })),
    ),
  ];

  return { userAreas, adminAreas };
}

export async function runDualRichMenuDeploy() {
  const accessToken = requireValue(process.env.LINE_CHANNEL_ACCESS_TOKEN, "LINE_CHANNEL_ACCESS_TOKEN");
  const adminUserId = requireValue(process.env.LINE_ADMIN_USER_ID, "LINE_ADMIN_USER_ID");
  const sourceRichMenuId = requireValue(process.env.SOURCE_RICH_MENU_ID, "SOURCE_RICH_MENU_ID");
  const adminLiffUrl = resolveHttpsUrl(process.env.ADMIN_LIFF_URL, DEFAULT_ADMIN_LIFF_URL, "ADMIN_LIFF_URL");
  const branchLiffUrl = resolveHttpsUrl(process.env.BRANCH_LIFF_URL, DEFAULT_BRANCH_LIFF_URL, "BRANCH_LIFF_URL");
  const branchGroupUrl = resolveHttpsUrl(
    process.env.LINE_BRANCH_GROUP_URL || process.env.BRANCH_GROUP_URL,
    "",
    "LINE_BRANCH_GROUP_URL",
  );
  const secretList = [accessToken, adminUserId, branchGroupUrl];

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
          `LINE ${operation} failed before receiving an HTTP response: ${redactSecrets(errorMessage, secretList)}`,
        );
        throw error;
      }

      if (response.ok) return response;

      const responseBody = redactSecrets(await response.text(), secretList);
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

  async function createUploadAndBind({ name, chatBarText, selected, areas, imageBuffer, bindRoute, bindLabel }) {
    if (chatBarText.length > 14) {
      throw new Error(`chatBarText "${chatBarText}" exceeds LINE's 14-character limit.`);
    }
    const createResponse = await lineRequest(`${name} creation`, "/richmenu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        size: { width: 2500, height: 1686 },
        selected,
        name,
        chatBarText,
        areas,
      }),
    });
    const { richMenuId } = await createResponse.json();
    if (!richMenuId) throw new Error(`LINE did not return a Rich Menu ID for ${name}.`);

    let linked = false;
    try {
      await delay(2_000);
      await lineRequest(
        `${name} image upload`,
        `/richmenu/${encodeURIComponent(richMenuId)}/content`,
        {
          method: "POST",
          headers: {
            "Content-Type": "image/jpeg",
            "Content-Length": String(imageBuffer.byteLength),
          },
          body: imageBuffer,
        },
        { baseUrl: apiDataBase, retryUpload: true },
      );

      await lineRequest(bindLabel, bindRoute.replace("{richMenuId}", encodeURIComponent(richMenuId)), {
        method: "POST",
      });
      linked = true;
      return richMenuId;
    } finally {
      if (!linked) {
        await lineRequest(`${name} cleanup`, `/richmenu/${encodeURIComponent(richMenuId)}`, {
          method: "DELETE",
        }).catch((cleanupError) => {
          console.error(`Cleanup failed; unlinked Rich Menu ${richMenuId} may remain.`);
          throw cleanupError;
        });
      }
    }
  }

  const [adminImageBuffer, userImageBuffer] = await Promise.all([
    loadValidatedImage(adminImagePath, "ops/line-oa/assets/CRD_RichMenu_Admin_Final_2500x1686.jpg"),
    loadValidatedImage(userImagePath, "ops/line-oa/assets/CRD_RichMenu_User_Final_2500x1686.jpg"),
  ]);

  const sourceResponse = await lineRequest(
    "source Rich Menu lookup",
    `/richmenu/${encodeURIComponent(sourceRichMenuId)}`,
  );
  const sourceMenu = await sourceResponse.json();
  if (!Array.isArray(sourceMenu.areas) || sourceMenu.areas.length < 6) {
    throw new Error("The source Rich Menu must contain at least six areas.");
  }
  const sixCardActions = sourceMenu.areas.slice(-6).map((item) => item?.action);

  const { userAreas, adminAreas } = buildDualRichMenuAreas({
    adminLiffUrl,
    branchLiffUrl,
    branchGroupUrl,
    sixCardActions,
  });

  const userMenuId = await createUploadAndBind({
    name: "CRD Rich Menu - User Branch",
    chatBarText: "เมนูระบบ CRD",
    selected: true,
    areas: userAreas,
    imageBuffer: userImageBuffer,
    bindRoute: "/user/all/richmenu/{richMenuId}",
    bindLabel: "Default User Rich Menu linking",
  });

  const adminMenuId = await createUploadAndBind({
    name: "CRD Rich Menu - Admin",
    chatBarText: "เมนูแอดมิน",
    selected: Boolean(sourceMenu.selected),
    areas: adminAreas,
    imageBuffer: adminImageBuffer,
    bindRoute: `/user/${encodeURIComponent(adminUserId)}/richmenu/{richMenuId}`,
    bindLabel: "Admin Per-User Rich Menu linking",
  });

  console.log(`Dual Rich Menu deploy complete: UserDefault=${userMenuId}, AdminPerUser=${adminMenuId}`);
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectExecution) {
  await runDualRichMenuDeploy();
}
