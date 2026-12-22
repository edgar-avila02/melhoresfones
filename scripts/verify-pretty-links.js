import fs from 'node:fs';
import path from 'node:path';

function parseCSV(content) {
  const lines = content.split(/\r?\n/).filter(l => l.trim().length > 0);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const tokens = [];
    let cur = '';
    let inQuotes = false;
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (ch === '"') inQuotes = !inQuotes;
      else if (ch === ',' && !inQuotes) {
        tokens.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    tokens.push(cur.trim());
    if (tokens.length >= 4) {
      rows.push({
        id: tokens[0],
        slug: tokens[1].replace(/^"|"$/g, '').trim().replace(/^\/+|\/+$/g, '').toLowerCase(),
        url: tokens[2].replace(/^"|"$/g, '').trim(),
        name: tokens[3].replace(/^"|"$/g, '').trim()
      });
    }
  }
  return rows;
}

function loadRedirects() {
  const redirPath = path.resolve('public/_redirects');
  const set = new Set();
  if (!fs.existsSync(redirPath)) return set;
  const lines = fs.readFileSync(redirPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const from = t.split(/\s+/)[0].replace(/^\/+|\/+$/g, '').toLowerCase();
    if (from) set.add(from);
  }
  return set;
}

function loadPostSlugs() {
  const set = new Set(['melhores', 'duvidas', 'sobre', 'contato', 'politica-de-privacidade', 'termos-de-servicos', 'politica-de-pagamento-e-troca', 'time-melhores-fones']);
  const wpPath = path.resolve('src/data/posts.json');
  if (fs.existsSync(wpPath)) {
    const wpPosts = JSON.parse(fs.readFileSync(wpPath, 'utf8'));
    for (const p of wpPosts) {
      if (p.slug) set.add(p.slug.trim().replace(/^\/+|\/+$/g, '').toLowerCase());
    }
  }
  const postsDir = path.resolve('src/content/posts');
  for (const f of fs.readdirSync(postsDir).filter(x => x.endsWith('.md') || x.endsWith('.mdx'))) {
    const raw = fs.readFileSync(path.join(postsDir, f), 'utf8');
    const m = raw.match(/^slug:\s*"?([^"\r\n]+)"?/m);
    const slug = (m ? m[1] : f.replace(/\.(md|mdx)$/, '')).trim().replace(/^\/+|\/+$/g, '').toLowerCase();
    set.add(slug);
  }
  return set;
}

const EDITORIAL_HINTS = /(é bom|review|guia|como |problemas|vs |ou |melhor|melhores|conectar|ligar|consertar|análise|comparativo|tutorial|clique aqui|leia mais|ranking|dicas|funciona|original|falsificado|fones |fone de|headphone)/i;
const STORE_URL_RE = /(amazon\.com|amzn\.to|mercadolivre\.com|shopee\.com|magazineluiza\.com|aliexpress\.com)/i;

const csvRows = parseCSV(fs.readFileSync(path.resolve('src/data/pretty-links.csv'), 'utf8'));
const prettySlugs = new Set(csvRows.map(r => r.slug));
const productNames = new Set(
  csvRows
    .map(r => r.name.toLowerCase().trim())
    .filter(n => n.length >= 4 && !n.includes('503') && !n.includes('| amazon'))
);
const redirectSlugs = loadRedirects();
const postSlugs = loadPostSlugs();

const filterArg = process.argv[2] ? process.argv[2].replace(/\.md$/, '') : null;
const postsDir = path.resolve('src/content/posts');
const files = fs.readdirSync(postsDir)
  .filter(f => f.endsWith('.md'))
  .filter(f => !filterArg || f.replace(/\.md$/, '') === filterArg);

let totalErrors = 0;

const MAX_BOLDS_PER_ARTICLE = 10;

for (const file of files) {
  const fullPath = path.join(postsDir, file);
  const raw = fs.readFileSync(fullPath, 'utf8');
  const lines = raw.split(/\r?\n/);
  const errors = [];

  // Ignorar frontmatter YAML para contagem de negritos no corpo
  let bodyStartLine = 0;
  if (lines[0]?.trim() === '---') {
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].trim() === '---') {
        bodyStartLine = i + 1;
        break;
      }
    }
  }

  let totalBoldsInArticle = 0;
  let inProductDesc = false;

  lines.forEach((line, idx) => {
    const ln = idx + 1;
    if (idx < bodyStartLine) return;

    if (/<div\s+class="product_description"/i.test(line)) inProductDesc = true;

    // 1. Links HTML <a ...>
    for (const m of line.matchAll(/<a\s+([^>]*)>([\s\S]*?)<\/a>/gi)) {
      const attrs = m[1];
      const rawInner = m[2];
      const innerText = rawInner.replace(/<[^>]+>/g, '').trim();
      const hrefM = attrs.match(/href="([^"]+)"/i);

      if (/<(strong|b)\b/i.test(rawInner) || /\*\*[^*]+\*\*/.test(rawInner)) {
        errors.push(`L${ln} [LINK_EM_NEGRITO] Link HTML não pode conter negrito: "${innerText}"`);
      }

      if (!hrefM) continue;
      const href = hrefM[1].trim();

      if (STORE_URL_RE.test(href)) {
        errors.push(`L${ln} [URL_LOJA_BRUTA] Link HTML direto para loja em vez de Pretty Link: ${href}`);
        continue;
      }
      if (!href.startsWith('/')) continue;

      const slug = href.replace(/^\/+|\/+$/g, '').toLowerCase();
      const isPretty = prettySlugs.has(slug);
      const isPost = postSlugs.has(slug);

      if (isPretty) {
        if (!redirectSlugs.has(slug)) {
          errors.push(`L${ln} [REDIRECT_AUSENTE] Pretty Link /${slug}/ não está compilado em public/_redirects`);
        }
        const hasBlank = /target="_blank"/i.test(attrs);
        const hasNofollow = /rel="[^"]*nofollow[^"]*"/i.test(attrs);
        if (!hasBlank || !hasNofollow) {
          errors.push(`L${ln} [ATTR_AUSENTE] Pretty Link /${slug}/ sem target="_blank" rel="nofollow noopener"`);
        }
      } else if (isPost) {
        const cleanAnchor = innerText.toLowerCase();
        if (productNames.has(cleanAnchor) && !EDITORIAL_HINTS.test(cleanAnchor)) {
          errors.push(`L${ln} [PRODUTO_PARA_POST] Âncora de produto "${innerText}" aponta para artigo /${slug}/ em vez de Pretty Link`);
        }
      } else {
        errors.push(`L${ln} [LINK_QUEBRADO] Destino /${slug}/ não existe em pretty-links.csv nem nos posts`);
      }
    }

    // 1b. Negrito envolvendo tag <a>
    if (/<(strong|b)\b[^>]*>(?:(?!<\/\1>)[\s\S])*?<a\b/i.test(line) || /\*\*\s*<a\b/i.test(line)) {
      errors.push(`L${ln} [LINK_EM_NEGRITO] Tag <a> envolvida por negrito (<strong>/<b>/**)`);
    }

    // 2. Links Markdown [texto](url)
    for (const m of line.matchAll(/(?<!\!)\[([^\]]+)\]\(([^)]+)\)/g)) {
      const text = m[1].trim();
      const href = m[2].trim();

      if (/\*\*[^*]+\*\*/.test(text) || /<(strong|b)\b/i.test(text)) {
        errors.push(`L${ln} [LINK_EM_NEGRITO_MD] Link Markdown não pode conter negrito: [${text}](${href})`);
      }

      if (STORE_URL_RE.test(href)) {
        errors.push(`L${ln} [URL_LOJA_BRUTA_MD] Link Markdown direto para loja em vez de Pretty Link: [${text}](${href})`);
        continue;
      }
      if (!href.startsWith('/')) continue;

      const slug = href.replace(/^\/+|\/+$/g, '').toLowerCase();
      const isPretty = prettySlugs.has(slug);
      const isPost = postSlugs.has(slug);

      if (isPretty) {
        errors.push(`L${ln} [PRETTY_EM_MARKDOWN] Pretty Link [${text}](/${slug}/) deve usar HTML <a href="/${slug}/" target="_blank" rel="nofollow noopener">`);
      } else if (isPost) {
        const cleanAnchor = text.toLowerCase();
        if (productNames.has(cleanAnchor) && !EDITORIAL_HINTS.test(cleanAnchor)) {
          errors.push(`L${ln} [PRODUTO_PARA_POST_MD] Âncora de produto "[${text}](/${slug}/)" aponta para artigo em vez de Pretty Link`);
        }
      } else {
        errors.push(`L${ln} [LINK_QUEBRADO_MD] Destino /${slug}/ não existe em pretty-links.csv nem nos posts`);
      }
    }

    // 2b. Negrito Markdown envolvendo link Markdown **[texto](url)**
    if (/\*\*\s*\[[^\]]+\]\([^)]+\)\s*\*\*/.test(line)) {
      errors.push(`L${ln} [LINK_EM_NEGRITO_MD] Link Markdown envolvido por **negrito**`);
    }

    // 3. Auditoria de excesso de negrito
    const mdBolds = (line.match(/\*\*[^*\r\n]+?\*\*/g) || []).length;
    const htmlBolds = (line.match(/<(strong|b)\b[^>]*>[\s\S]*?<\/\1>/gi) || []).length;
    const lineBolds = mdBolds + htmlBolds;

    if (lineBolds > 0) {
      totalBoldsInArticle += lineBolds;

      if (inProductDesc) {
        errors.push(`L${ln} [NEGRITO_EM_CARD] Proibido usar negrito dentro de .product_description`);
      }
      if (/^\s*\|/.test(line) || /<t[dh]\b[^>]*>[\s\S]*?(<(strong|b)\b|\*\*)/i.test(line)) {
        errors.push(`L${ln} [NEGRITO_EM_TABELA] Proibido usar negrito em células de tabela`);
      }
      if (/^\s*#{1,6}\s+/.test(line) || /<h[1-6]\b[^>]*>[\s\S]*?<(strong|b)\b/i.test(line)) {
        errors.push(`L${ln} [NEGRITO_EM_CABECALHO] Proibido usar negrito dentro de títulos/cabeçalhos`);
      }
      if (lineBolds > 1) {
        errors.push(`L${ln} [EXCESSO_NEGRITO_PARAGRAFO] ${lineBolds} negritos na mesma linha/parágrafo (máximo permitido: 1)`);
      }
    }

    if (inProductDesc && /<\/div>/.test(line)) inProductDesc = false;
  });

  if (totalBoldsInArticle > MAX_BOLDS_PER_ARTICLE) {
    errors.push(`[EXCESSO_NEGRITO_ARTIGO] ${totalBoldsInArticle} negritos no artigo (máximo permitido: ${MAX_BOLDS_PER_ARTICLE})`);
  }

  if (errors.length > 0) {
    console.log(`\n❌ ${file} (${errors.length} erro(s)):`);
    for (const err of errors) console.log('   -', err);
    totalErrors += errors.length;
  }
}

// 4. Auditoria de links em negrito em src/data/posts.json (quando rodando auditoria geral)
if (!filterArg) {
  const wpPath = path.resolve('src/data/posts.json');
  if (fs.existsSync(wpPath)) {
    const wpPosts = JSON.parse(fs.readFileSync(wpPath, 'utf8'));
    for (const p of wpPosts) {
      const html = p.content?.rendered || '';
      const hasLinkBold =
        /<a\b[^>]*>(?:(?!<\/a>)[\s\S])*?<(strong|b)\b/i.test(html) ||
        /<(strong|b)\b[^>]*>(?:(?!<\/\1>)[\s\S])*?<a\b/i.test(html);
      if (hasLinkBold) {
        console.log(`\n❌ posts.json [${p.slug}]:`);
        console.log('   - [LINK_EM_NEGRITO_JSON] Link em negrito encontrado em src/data/posts.json');
        totalErrors++;
      }
    }
  }
}

if (totalErrors === 0) {
  console.log(`✅ PASS: ${files.length} artigo(s) auditado(s) com 0 erros de Pretty Links e Tipografia (negritos)!`);
  process.exit(0);
} else {
  console.log(`\n🚫 FAIL: ${totalErrors} erro(s) encontrado(s). Corrija antes de liberar o localhost/deploy.`);
  process.exit(1);
}
