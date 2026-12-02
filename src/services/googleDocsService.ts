
/**
 * Service for interacting with Google Docs API to fill templates
 */
export async function fillGoogleDocTemplate(
  token: string,
  documentId: string,
  replacements: Record<string, string>
): Promise<void> {
  const requests = Object.entries(replacements).map(([key, value]) => ({
    replaceAllText: {
      containsText: {
        text: `{{${key}}}`,
        matchCase: false,
      },
      replaceText: value,
    },
  }));

  const res = await fetch(`https://docs.googleapis.com/v1/documents/${documentId}:batchUpdate`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ requests }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Failed to update Google Doc template: ${err}`);
  }
}

export async function copyGoogleDoc(
    token: string,
    documentId: string,
    newTitle: string,
    parentFolderId: string
  ): Promise<string> {
    const res = await fetch(`https://www.googleapis.com/drive/v3/files/${documentId}/copy`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: newTitle,
        parents: [parentFolderId],
      }),
    });
  
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Failed to copy Google Doc: ${err}`);
    }
  
    const data = await res.json();
    return data.id;
}
