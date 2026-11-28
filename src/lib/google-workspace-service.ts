import { getAccessToken } from './google-drive';

async function workspaceFetch<T = any>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('กรุณาลงชื่อเข้าใช้ด้วย Google ก่อนเรียกใช้งานเครื่องมือ Google Workspace');
  }

  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });

  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }

  if (!res.ok) {
    const apiMsg = json?.error?.message || json?.message || text || `HTTP ${res.status}`;
    if (res.status === 401) {
      throw new Error('สิทธิ์การเข้าถึงหมดอายุ กรุณากดลงชื่อเข้าใช้ Google ใหม่อีกครั้ง');
    }
    throw new Error(apiMsg);
  }

  return json as T;
}

function encodeBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// 1. Google Drive — List recent files & folders
export async function listDriveFiles(queryText = '', mimeTypeFilter = '') {
  const clauses = ['trashed = false'];
  if (mimeTypeFilter) {
    clauses.push(`mimeType = '${mimeTypeFilter}'`);
  }
  if (queryText.trim()) {
    const safe = queryText.trim().replace(/'/g, "\\'");
    clauses.push(`name contains '${safe}'`);
  }
  const q = encodeURIComponent(clauses.join(' and '));
  const data = await workspaceFetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&pageSize=12&orderBy=modifiedTime%20desc&fields=files(id,name,mimeType,modifiedTime,webViewLink)`
  );
  return data.files || [];
}

// 2. Google Sheets — List spreadsheets, read preview, or create new sheet with CRD data
export async function listGoogleSheets() {
  return listDriveFiles('', 'application/vnd.google-apps.spreadsheet');
}

export async function createGoogleSheet(title: string, rows: string[][]) {
  const created = await workspaceFetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    body: JSON.stringify({
      properties: { title },
      sheets: [{ properties: { title: 'CRD_DATA' } }],
    }),
  });

  if (created?.spreadsheetId && rows.length > 0) {
    await workspaceFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${created.spreadsheetId}/values/CRD_DATA!A1:append?valueInputOption=USER_ENTERED`,
      {
        method: 'POST',
        body: JSON.stringify({ values: rows }),
      }
    );
  }
  return created;
}

// 3. Google Docs — List docs & create official CRD document
export async function listGoogleDocs() {
  return listDriveFiles('', 'application/vnd.google-apps.document');
}

export async function createGoogleDoc(title: string, bodyText: string) {
  const docObj = await workspaceFetch('https://docs.googleapis.com/v1/documents', {
    method: 'POST',
    body: JSON.stringify({ title }),
  });

  if (docObj?.documentId && bodyText.trim()) {
    await workspaceFetch(
      `https://docs.googleapis.com/v1/documents/${docObj.documentId}:batchUpdate`,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: [
            {
              insertText: {
                location: { index: 1 },
                text: bodyText,
              },
            },
          ],
        }),
      }
    );
  }

  return {
    ...docObj,
    webViewLink: `https://docs.google.com/document/d/${docObj.documentId}/edit`,
  };
}

// 4. Google Slides — List presentations & create briefing deck
export async function listGoogleSlides() {
  return listDriveFiles('', 'application/vnd.google-apps.presentation');
}

export async function createGoogleSlideDeck(title: string) {
  const deck = await workspaceFetch('https://slides.googleapis.com/v1/presentations', {
    method: 'POST',
    body: JSON.stringify({ title }),
  });
  return {
    ...deck,
    webViewLink: `https://docs.google.com/presentation/d/${deck.presentationId}/edit`,
  };
}

// 5. Google Calendar — List upcoming events & create event
export async function listCalendarEvents() {
  const now = encodeURIComponent(new Date().toISOString());
  const data = await workspaceFetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${now}&maxResults=10&singleEvents=true&orderBy=startTime`
  );
  return data.items || [];
}

export async function createCalendarEvent(input: {
  summary: string;
  description: string;
  startIso: string;
  endIso: string;
}) {
  return workspaceFetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST',
    body: JSON.stringify({
      summary: input.summary,
      description: input.description,
      start: { dateTime: input.startIso, timeZone: 'Asia/Bangkok' },
      end: { dateTime: input.endIso, timeZone: 'Asia/Bangkok' },
    }),
  });
}

// 6. Gmail — List recent messages & create draft / send email
export async function listGmailMessages() {
  const list = await workspaceFetch(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=8'
  );
  const refs: Array<{ id: string }> = list.messages || [];
  const details = await Promise.all(
    refs.slice(0, 6).map(async (m) => {
      const msg = await workspaceFetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${m.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`
      );
      const headers = msg.payload?.headers || [];
      const getHeader = (name: string) =>
        headers.find((h: any) => h.name?.toLowerCase() === name.toLowerCase())?.value || '';
      return {
        id: msg.id,
        subject: getHeader('Subject') || '(ไม่มีหัวข้อ)',
        from: getHeader('From') || '-',
        date: getHeader('Date') || '',
        snippet: msg.snippet || '',
      };
    })
  );
  return details;
}

export async function createGmailDraft(input: {
  to: string;
  subject: string;
  body: string;
}) {
  const rawEmail = [
    `To: ${input.to}`,
    `Subject: =?UTF-8?B?${btoa(unescape(encodeURIComponent(input.subject)))}?=`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    input.body,
  ].join('\r\n');

  return workspaceFetch('https://gmail.googleapis.com/gmail/v1/users/me/drafts', {
    method: 'POST',
    body: JSON.stringify({
      message: {
        raw: encodeBase64Url(rawEmail),
      },
    }),
  });
}

// 7. Google Meet — Create instant meeting space
export async function createGoogleMeetSpace() {
  return workspaceFetch('https://meet.googleapis.com/v2/spaces', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

// 8. Google Chat — List spaces & recent messages
export async function listGoogleChatSpaces() {
  const data = await workspaceFetch('https://chat.googleapis.com/v1/spaces?pageSize=10');
  return data.spaces || [];
}

export async function listGoogleChatMessages(spaceName: string) {
  const data = await workspaceFetch(
    `https://chat.googleapis.com/v1/${spaceName}/messages?pageSize=10`
  );
  return data.messages || [];
}

// 9. Google Tasks — List tasks & create task
export async function listGoogleTasks() {
  const listsData = await workspaceFetch(
    'https://tasks.googleapis.com/tasks/v1/users/@me/lists?maxResults=5'
  );
  const lists = listsData.items || [];
  const defaultListId = lists[0]?.id || '@default';
  const tasksData = await workspaceFetch(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(defaultListId)}/tasks?maxResults=12&showCompleted=true`
  );
  return {
    listId: defaultListId,
    listTitle: lists[0]?.title || 'My Tasks',
    items: tasksData.items || [],
  };
}

export async function createGoogleTask(listId: string, title: string, notes = '') {
  return workspaceFetch(
    `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(listId || '@default')}/tasks`,
    {
      method: 'POST',
      body: JSON.stringify({ title, notes }),
    }
  );
}

// 10. Google Forms — List forms (via Drive) & create form + read responses
export async function listGoogleForms() {
  return listDriveFiles('', 'application/vnd.google-apps.form');
}

export async function createGoogleForm(title: string, documentTitle?: string) {
  const created = await workspaceFetch('https://forms.googleapis.com/v1/forms', {
    method: 'POST',
    body: JSON.stringify({
      info: {
        title,
        documentTitle: documentTitle || title,
      },
    }),
  });
  return {
    ...created,
    responderUri: created.responderUri || `https://docs.google.com/forms/d/${created.formId}/edit`,
  };
}

export async function getGoogleFormResponses(formId: string) {
  const data = await workspaceFetch(
    `https://forms.googleapis.com/v1/forms/${encodeURIComponent(formId)}/responses`
  );
  return data.responses || [];
}
