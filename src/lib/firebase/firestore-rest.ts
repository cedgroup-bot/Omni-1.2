import "server-only";

const PROJECT_ID = "omni-1-2";
const API_ROOT = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { timestampValue: string }
  | { nullValue: null }
  | { mapValue: { fields: Record<string, FirestoreValue> } }
  | { arrayValue: { values?: FirestoreValue[] } };

function encodeValue(value: unknown): FirestoreValue {
  if (value === null) return { nullValue: null };
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") return Number.isInteger(value)
    ? { integerValue: String(value) } : { doubleValue: value };
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encodeValue) } };
  if (typeof value === "object") {
    const fields: Record<string, FirestoreValue> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) fields[key] = encodeValue(item);
    return { mapValue: { fields } };
  }
  throw new Error("Unsupported Firestore value.");
}

function decodeValue(value: FirestoreValue): unknown {
  if ("stringValue" in value) return value.stringValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return value.doubleValue;
  if ("booleanValue" in value) return value.booleanValue;
  if ("timestampValue" in value) return Date.parse(value.timestampValue);
  if ("nullValue" in value) return null;
  if ("arrayValue" in value) return (value.arrayValue.values || []).map(decodeValue);
  if ("mapValue" in value) return decodeFields(value.mapValue.fields || {});
  return null;
}

function decodeFields(fields: Record<string, FirestoreValue>) {
  return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, decodeValue(value)]));
}

async function requestFirestore<T>(idToken: string, path: string, init: RequestInit = {}): Promise<T | null> {
  const response = await fetch(`${API_ROOT}/${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${idToken}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
    cache: "no-store",
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Firestore request failed (${response.status}).`);
  if (response.status === 204 || init.method === "DELETE") return null;
  const text = await response.text();
  if (!text) return null;
  return JSON.parse(text) as T;
}

type DocumentResponse = { name: string; fields?: Record<string, FirestoreValue> };
type FirestoreDocument = { id: string; [field: string]: unknown };
function mapDocument(document: DocumentResponse): FirestoreDocument {
  const id = document.name.split("/").at(-1) || "";
  return { id, ...decodeFields(document.fields || {}) };
}

export async function listOwnedProjects(idToken: string, uid: string) {
  const result = await requestFirestore<Array<{ document?: DocumentResponse }>>(
    idToken,
    ":runQuery",
    {
      method: "POST",
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: "projects" }],
          where: {
            fieldFilter: {
              field: { fieldPath: "ownerUid" },
              op: "EQUAL",
              value: { stringValue: uid },
            },
          },
          limit: 100,
        },
      }),
    },
  );
  return (result || [])
    .flatMap(item => item.document ? [mapDocument(item.document)] : [])
    .sort((a, b) => Number(b.updatedAt ?? 0) - Number(a.updatedAt ?? 0));
}

export async function getOwnedProject(idToken: string, uid: string, id: string) {
  const document = await requestFirestore<DocumentResponse>(idToken, `projects/${encodeURIComponent(id)}`);
  if (!document) return null;
  const project = mapDocument(document);
  return project.ownerUid === uid ? project : null;
}

export async function createOwnedProject(idToken: string, uid: string, input: { name: string; description: string }) {
  const id = crypto.randomUUID().replace(/-/g, "");
  const now = new Date();
  const fields = {
    ownerUid: encodeValue(uid),
    name: encodeValue(input.name),
    description: encodeValue(input.description),
    createdAt: encodeValue(now),
    updatedAt: encodeValue(now),
  };
  const document = await requestFirestore<DocumentResponse>(
    idToken,
    `projects?documentId=${id}`,
    { method: "POST", body: JSON.stringify({ fields }) },
  );
  if (!document) throw new Error("Firestore did not return the created project.");
  return mapDocument(document);
}

export async function updateOwnedProject(idToken: string, id: string, input: { name: string; description: string }) {
  const fields = {
    name: encodeValue(input.name),
    description: encodeValue(input.description),
    updatedAt: encodeValue(new Date()),
  };
  const query = new URLSearchParams();
  for (const field of Object.keys(fields)) query.append("updateMask.fieldPaths", field);
  const document = await requestFirestore<DocumentResponse>(
    idToken,
    `projects/${encodeURIComponent(id)}?${query.toString()}`,
    { method: "PATCH", body: JSON.stringify({ fields }) },
  );
  if (!document) throw new Error("Project disappeared during update.");
  return mapDocument(document);
}

export async function deleteOwnedProject(idToken: string, id: string) {
  await requestFirestore(idToken, `projects/${encodeURIComponent(id)}`, { method: "DELETE" });
}


type QueryDocumentResponse = { document?: DocumentResponse };

export async function listOwnedConversations(idToken: string, uid: string) {
  const result = await requestFirestore<QueryDocumentResponse[]>(idToken, ":runQuery", {
    method: "POST",
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: "aiConversations" }],
        where: { fieldFilter: { field: { fieldPath: "ownerUid" }, op: "EQUAL", value: { stringValue: uid } } },
        orderBy: [{ field: { fieldPath: "updatedAt" }, direction: "DESCENDING" }],
        limit: 50,
      },
    }),
  });
  return (result || []).flatMap(item => {
    if (!item.document) return [];
    const conversation = mapDocument(item.document);
    return [{ id: conversation.id, title: typeof conversation.title === "string" ? conversation.title : "New conversation", updatedAt: Number(conversation.updatedAt ?? 0) }];
  });
}

export async function createOwnedConversation(idToken: string, uid: string, input: { title?: string } = {}) {
  const id = crypto.randomUUID().replace(/-/g, "");
  const now = new Date();
  const title = input.title?.trim() || "New conversation";
  const document = await requestFirestore<DocumentResponse>(idToken, `aiConversations?documentId=${id}`, {
    method: "POST",
    body: JSON.stringify({ fields: {
      ownerUid: encodeValue(uid), title: encodeValue(title),
      createdAt: encodeValue(now), updatedAt: encodeValue(now),
    } }),
  });
  if (!document) throw new Error("Firestore did not return the created conversation.");
  return { id: document.name.split("/").at(-1) || id, title };
}

export async function getOwnedConversation(idToken: string, uid: string, id: string) {
  const document = await requestFirestore<DocumentResponse>(idToken, `aiConversations/${encodeURIComponent(id)}`);
  if (!document) return null;
  const conversation = mapDocument(document);
  if (conversation.ownerUid !== uid) return null;
  return { id: conversation.id, title: typeof conversation.title === "string" ? conversation.title : "New conversation" };
}

export async function listOwnedConversationMessages(idToken: string, id: string) {
  // Firestore's REST runQuery method is a database-level endpoint. The
  // conversation document is supplied as the query parent, not appended to
  // the endpoint path.
  const result = await requestFirestore<QueryDocumentResponse[]>(idToken, ":runQuery", {
    method: "POST",
    body: JSON.stringify({
      parent: `projects/${PROJECT_ID}/databases/(default)/documents/aiConversations/${encodeURIComponent(id)}`,
      structuredQuery: {
        from: [{ collectionId: "messages" }],
        orderBy: [{ field: { fieldPath: "createdAt" }, direction: "ASCENDING" }],
        limit: 100,
      },
    }),
  });
  return (result || []).flatMap(item => {
    if (!item.document) return [];
    const message = mapDocument(item.document);
    return [{ id: message.id, role: message.role, content: message.content, createdAt: Number(message.createdAt ?? 0) }];
  });
}

export async function getOwnedProfile(idToken: string, uid: string) {
  const document = await requestFirestore<DocumentResponse>(idToken, `profiles/${encodeURIComponent(uid)}`);
  if (!document) return null;
  return mapDocument(document);
}
