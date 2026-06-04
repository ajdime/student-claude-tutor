const fs = require('fs');

const VAULT_MARK = '/vault/';
const ZONES = ['_raw/', '_archive/', 'resources/', 'library/', 'history/'];
const ROOT_FILES = ['.env', '.manifest.json'];
const ALLOWED_MANIFEST_KEYS = ['version', 'sources'];
const REQUIRED_SOURCE_FIELDS = ['hash', 'track', 'destination_path', 'ingested_at'];
const VALID_TRACKS = ['transient', 'authoritative'];

function vaultRelative(p) {
  const i = p.indexOf(VAULT_MARK);
  return i === -1 ? null : p.slice(i + VAULT_MARK.length); // e.g. "resources/evidence/x"
}

function evaluate(input, fileExists = fs.existsSync) {
  const tool = input.tool_name || '';
  const fp = (input.tool_input && input.tool_input.file_path) || '';
  const content = (input.tool_input && (input.tool_input.content ?? input.tool_input.new_string)) || '';

  const rel = vaultRelative(fp);
  if (rel === null) return { block: false, message: '' };           // R1 non-vault

  if (rel.startsWith('_raw/'))                                       // R3 inbox
    return { block: true, message: '_raw/ is the user inbox — never author into it. Move files out via Bash; distil into library/ or resources/.' };

  if (rel.startsWith('resources/')) {                               // R2 verbatim
    if (tool === 'Edit')
      return { block: true, message: 'resources/ is authoritative and verbatim — never edit it. Cite it; do not rewrite it.' };
    if (tool === 'Write' && fileExists(fp))
      return { block: true, message: 'This resources/ file already exists and is verbatim — do not overwrite it.' };
    return { block: false, message: '' };
  }

  if (rel === '.manifest.json' && typeof content === 'string' && content.trim().startsWith('{')) {  // R4
    let parsed;
    try { parsed = JSON.parse(content); } catch { return { block: false, message: '' }; } // partial edit
    const badKeys = Object.keys(parsed).filter(k => !ALLOWED_MANIFEST_KEYS.includes(k));
    if (badKeys.length) return { block: true, message: `Manifest has unknown top-level keys: ${badKeys.join(', ')}. Allowed: ${ALLOWED_MANIFEST_KEYS.join(', ')}.` };
    for (const [id, s] of Object.entries(parsed.sources || {})) {
      const missing = REQUIRED_SOURCE_FIELDS.filter(f => !(f in s));
      if (missing.length) return { block: true, message: `Manifest source "${id}" missing: ${missing.join(', ')}.` };
      if (!VALID_TRACKS.includes(s.track)) return { block: true, message: `Manifest source "${id}" has invalid track "${s.track}" (must be transient|authoritative).` };
    }
    return { block: false, message: '' };
  }

  if (ROOT_FILES.includes(rel)) return { block: false, message: '' };
  if (ZONES.some(z => rel.startsWith(z))) return { block: false, message: '' };

  return { block: true, message: `"${rel}" is not a known vault zone. Write only under _raw/ (no), _archive/, resources/, library/, history/, or .env/.manifest.json.` };  // R5
}

module.exports = { evaluate };

if (require.main === module) {
  let raw = '';
  process.stdin.on('data', d => raw += d);
  process.stdin.on('end', () => {
    try {
      const input = JSON.parse(raw);
      const { block, message } = evaluate(input);
      if (block) { process.stderr.write(`BLOCKED: ${message}`); process.exit(2); }
    } catch { /* never block on hook error */ }
    process.exit(0);
  });
}
