function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function arrayBufferToBase64Lines(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  const b64 = btoa(binary);
  const lines: string[] = [];
  for (let i = 0; i < b64.length; i += 76) {
    lines.push(b64.slice(i, i + 76));
  }
  return lines.join('\n');
}

export async function GET(request: Request): Promise<Response> {
  const reqUrl = new URL(request.url);
  const proto = request.headers.get('x-forwarded-proto') || reqUrl.protocol.replace(':', '') || 'https';
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || 'tis-gradesheet-studio.vercel.app';
  const origin = `${proto}://${host}`;
  const appUrl = `${origin}/?source=ios-app`;

  // Fetch the crisp 180x180 Apple Touch Icon (TIS Logo) to embed directly inside the profile
  let iconBase64 = '';
  try {
    const iconRes = await fetch(`${origin}/apple-touch-icon.png`);
    if (iconRes.ok) {
      const buf = await iconRes.arrayBuffer();
      if (buf.byteLength > 0) {
        iconBase64 = arrayBufferToBase64Lines(buf);
      }
    }
  } catch {
    // fallback without inline icon data if fetch fails in local offline test
  }

  const iconBlock = iconBase64
    ? `      <key>Icon</key>
      <data>
${iconBase64}
      </data>\n`
    : '';

  const plistXml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>FullScreen</key>
      <true/>
${iconBlock}      <key>IgnoreManifestScope</key>
      <false/>
      <key>IsRemovable</key>
      <true/>
      <key>Label</key>
      <string>TIS ពិន្ទុ</string>
      <key>PayloadDescription</key>
      <string>បង្កើត App សាលាអន្តរជាតិ ធានស៊ីន (TIS GradeSheet) លើអេក្រង់ iPhone ពេញអេក្រង់</string>
      <key>PayloadDisplayName</key>
      <string>TIS ពិន្ទុ (TIS GradeSheet)</string>
      <key>PayloadIdentifier</key>
      <string>kh.edu.tis.gradesheet.webclip</string>
      <key>PayloadType</key>
      <string>com.apple.webClip.managed</string>
      <key>PayloadUUID</key>
      <string>9E4F5E88-3A0B-4E2A-9D5E-102938475602</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
      <key>Precomposed</key>
      <true/>
      <key>URL</key>
      <string>${escapeXml(appUrl)}</string>
    </dict>
  </array>
  <key>PayloadDescription</key>
  <string>ដំឡើងកម្មវិធីបញ្ចូលពិន្ទុសិស្ស សាលាអន្តរជាតិ ធានស៊ីន (TIS) លើ iPhone ដោយឥតគិតថ្លៃ ១០០% — មិនផុតកំណត់ និងអាប់ដេតស្វ័យប្រវត្តិ។</string>
  <key>PayloadDisplayName</key>
  <string>TIS GradeSheet App</string>
  <key>PayloadIdentifier</key>
  <string>kh.edu.tis.gradesheet.profile</string>
  <key>PayloadOrganization</key>
  <string>Tian Xin International School (TIS)</string>
  <key>PayloadRemovalDisallowed</key>
  <false/>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadUUID</key>
  <string>9E4F5E88-3A0B-4E2A-9D5E-102938475601</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>
`;

  return new Response(plistXml, {
    status: 200,
    headers: {
      'Content-Type': 'application/x-apple-aspen-config; charset=utf-8',
      'Content-Disposition': 'attachment; filename="TIS-GradeSheet-iPhone.mobileconfig"',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    },
  });
}
