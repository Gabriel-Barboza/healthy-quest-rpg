import { put, get } from '@vercel/blob';

function sanitizeCode(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 36);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    const code = sanitizeCode(req.query?.code);
    if (code.length < 4) {
      return res.status(400).json({ error: 'Código deve ter pelo menos 4 caracteres.' });
    }
    try {
      const result = await get(`saves/${code}.json`, { access: 'private', useCache: false });
      if (!result || result.statusCode !== 200) {
        return res.status(404).json({ error: 'Nenhum save encontrado para esse código.' });
      }
      const text = await new Response(result.stream).text();
      return res.status(200).json({ ok: true, state: JSON.parse(text) });
    } catch (err) {
      return res.status(404).json({ error: 'Nenhum save encontrado ainda.', detail: String(err?.message || '') });
    }
  }

  if (req.method === 'POST') {
    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      const code = sanitizeCode(body?.code);
      if (code.length < 4) {
        return res.status(400).json({ error: 'Código deve ter pelo menos 4 caracteres.' });
      }
      if (!body?.state || typeof body.state !== 'object') {
        return res.status(400).json({ error: 'Dados de save inválidos.' });
      }
      const payload = JSON.stringify(body.state);
      if (payload.length > 500000) {
        return res.status(413).json({ error: 'Save muito grande.' });
      }
      await put(`saves/${code}.json`, payload, {
        access: 'private',
        allowOverwrite: true,
        addRandomSuffix: false,
        contentType: 'application/json'
      });
      return res.status(200).json({ ok: true, syncedAt: new Date().toISOString() });
    } catch (err) {
      return res.status(500).json({ error: 'Erro ao salvar na nuvem.', detail: String(err?.message || '') });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
