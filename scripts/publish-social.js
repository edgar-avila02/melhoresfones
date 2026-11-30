#!/usr/bin/env node

/**
 * Script de Publicação Automática em Redes Sociais (Facebook e Pinterest)
 * Melhores Fones (melhoresfones.com)
 *
 * Modos de uso:
 *   node scripts/publish-social.js                          -> Detecta posts novos/atualizados no último commit
 *   node scripts/publish-social.js src/content/posts/x.md   -> Processa um artigo específico
 *   node scripts/publish-social.js --dry-run [arquivo.md]   -> Gera copy com IA sem publicar nas redes
 *   node scripts/publish-social.js --check-fb               -> Valida conexão e permissões da Página do Facebook
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import yaml from 'yaml';

const BASE_URL = 'https://melhoresfones.com';
const GRAPH_API_VERSION = 'v21.0';
const GEMINI_MODELS = ['gemini-3.1-flash-lite', 'gemini-flash-latest'];
const MAX_AUTO_POSTS_PER_COMMIT = 5;

// 0. Carregar .env local (se existir) sem sobrescrever variáveis já definidas no ambiente/CI
function loadLocalEnv() {
  const envPath = path.resolve('.env');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (key && !process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadLocalEnv();

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run') || process.env.DRY_RUN === 'true';
const CHECK_FB = args.includes('--check-fb');
const FORCE = args.includes('--force');
const CLI_FILE = args.find(a => !a.startsWith('--'));

// 1. Validar conexão com a Página do Facebook (--check-fb)
async function checkFacebookConnection() {
  const pageId = process.env.FB_PAGE_ID;
  const accessToken = process.env.FB_PAGE_ACCESS_TOKEN;

  if (!pageId || !accessToken) {
    console.error('❌ Faltam variáveis FB_PAGE_ID e/ou FB_PAGE_ACCESS_TOKEN (.env ou GitHub Secrets).');
    process.exit(1);
  }

  console.log(`🔍 Testando conexão com a Página do Facebook (ID: ${pageId})...`);
  const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${encodeURIComponent(pageId)}?fields=id,name,link,fan_count&access_token=${encodeURIComponent(accessToken)}`;
  const res = await fetch(url);
  const data = await res.json();

  if (!res.ok || data.error) {
    console.error('❌ Falha ao autenticar no Facebook:', data.error || data);
    process.exit(1);
  }

  console.log('✅ Conexão com o Facebook validada com sucesso!');
  console.log(`   Página: ${data.name}`);
  console.log(`   ID: ${data.id}`);
  if (data.link) console.log(`   Link: ${data.link}`);
  if (typeof data.fan_count === 'number') console.log(`   Curtidas: ${data.fan_count}`);
}

// 2. Resolver caminho de artigo passado via CLI ou workflow_dispatch (aceita caminho completo, nome .md ou slug puro)
function resolveArticlePath(input) {
  const candidates = [
    input,
    path.join('src/content/posts', input),
    path.join('src/content/posts', `${input}.md`)
  ];
  for (const c of candidates) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  }
  return null;
}

// 3. Obter lista de artigos (novo ou atualizado) a processar
function getEntriesToProcess() {
  if (CLI_FILE) {
    const resolved = resolveArticlePath(CLI_FILE);
    if (!resolved) {
      console.error(`❌ Artigo não encontrado: "${CLI_FILE}". Informe o slug (ex: qcy-ou-jbl) ou caminho (ex: src/content/posts/qcy-ou-jbl.md).`);
      process.exit(1);
    }
    const mode = args.includes('--updated') ? 'atualizado' : 'novo';
    return [{ file: resolved, changeType: mode }];
  }

  // Checar se o commit pediu [skip social] ou é manutenção em massa (ex: linkagem interna)
  try {
    const commitMsg = execSync('git log -1 --pretty=%B', { encoding: 'utf-8' }).trim();
    if (!FORCE && /\[skip social\]|seo\(links\)/i.test(commitMsg)) {
      console.log(`ℹ️ Commit ignorado automaticamente pela trava anti-spam ("${commitMsg.split('\n')[0]}").`);
      return [];
    }

    const beforeSha = process.env.GITHUB_BEFORE_SHA;
    const baseRef = beforeSha && !/^0+$/.test(beforeSha) ? beforeSha : 'HEAD~1';
    const diffOutput = execSync(`git diff --name-status --diff-filter=AM ${baseRef} HEAD`, { encoding: 'utf-8' });
    const entries = diffOutput
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(Boolean)
      .map(line => {
        const [status, ...rest] = line.split(/\s+/);
        const file = rest.join(' ');
        return { file, changeType: status.startsWith('A') ? 'novo' : 'atualizado' };
      })
      .filter(e => e.file.startsWith('src/content/posts/') && e.file.endsWith('.md') && fs.existsSync(e.file));

    if (!FORCE && entries.length > MAX_AUTO_POSTS_PER_COMMIT) {
      console.log(`⚠️ Trava anti-spam acionada: ${entries.length} artigos alterados no mesmo commit (limite automático: ${MAX_AUTO_POSTS_PER_COMMIT}). Use --force ou dispare um artigo específico se quiser postar.`);
      return [];
    }

    if (entries.length > 0) return entries;
  } catch {
    // Sem histórico git válido
  }

  return [];
}

// 3. Extrair dados do Markdown
function parseArticle(filePath, changeType) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) return null;

  const frontmatter = yaml.parse(match[1]) || {};
  const body = match[2].trim();

  const slug = frontmatter.slug || path.basename(filePath, '.md');
  const title = frontmatter.title || slug;
  const description = frontmatter.description || '';
  const category = frontmatter.category || 'duvidas';
  const image = frontmatter.image || `/images/posts/${slug}/capa.jpg`;
  const canonicalUrl = `${BASE_URL}/${slug}/`;
  const imageUrl = image.startsWith('http') ? image : `${BASE_URL}${image.startsWith('/') ? '' : '/'}${image}`;

  return {
    filePath,
    changeType,
    slug,
    title,
    description,
    category,
    image,
    imageUrl,
    canonicalUrl,
    body: body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 2600)
  };
}

// 4. Carregar instruções do agente especialista
function getSpecialistPrompt() {
  const promptPath = path.resolve('agents-social-media/01-especialista-social-media.md');
  if (fs.existsSync(promptPath)) {
    return fs.readFileSync(promptPath, 'utf-8');
  }
  return 'Você é um especialista em redes sociais do portal Melhores Fones. Crie copy otimizada para Página do Facebook.';
}

// 5. Chamar Gemini API com fallback automático entre modelos Flash ativos
async function generateSocialCopies(article, apiKey) {
  if (!apiKey) {
    console.warn('⚠️ GEMINI_API_KEY não encontrada. Usando copy padrão de fallback.');
    return generateFallbackCopies(article);
  }

  const systemInstructions = getSpecialistPrompt();
  const statusDesc = article.changeType === 'atualizado'
    ? 'ARTIGO ATUALIZADO (destaque que o guia/ranking foi revisado e atualizado agora)'
    : 'ARTIGO NOVO (destaque como novidade recém-publicada no portal)';

  const userPrompt = `
Crie as postagens para a Página do Facebook (e Pinterest) seguindo rigorosamente todas as diretrizes do agente acima.
IMPORTANTE: não use travessões (— ou –) nem traços soltos no meio das frases; use vírgulas, pontos e quebras de linha naturais.

- Tipo de publicação: ${statusDesc}
- Título: ${article.title}
- Descrição: ${article.description}
- Categoria: ${article.category}
- URL Canônica: ${article.canonicalUrl}
- Imagem: ${article.imageUrl}
- Trecho do conteúdo:
${article.body}

Retorne APENAS um objeto JSON válido com esta estrutura exata:
{
  "facebook": {
    "message": "Texto completo da postagem para a Página do Facebook (gancho forte nas 2 primeiras linhas, parágrafos curtos, bullets com emojis, pergunta para comentários, CTA para o link e 3 a 4 hashtags no final). Não repita a URL crua no meio se ela já vai no card, ou inclua de forma limpa no CTA final."
  },
  "pinterest": {
    "title": "Título SEO para Pin (máx 100 caracteres)",
    "description": "Descrição SEO para Pin (máx 500 caracteres com 4 hashtags)",
    "overlayText": "Frase curta para arte vertical 2:3",
    "suggestedBoard": "Dicas de Fones de Ouvido"
  }
}
`;

  for (const model of GEMINI_MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemInstructions}\n\n---\n\n${userPrompt}` }]
            }
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.7
          }
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        console.warn(`⚠️ Modelo ${model} retornou HTTP ${response.status}: ${errText.slice(0, 180)}`);
        continue;
      }

      const result = await response.json();
      const textOutput = result.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!textOutput) continue;

      const parsed = JSON.parse(textOutput);
      if (parsed?.facebook?.message) {
        // Garantia extra anti-travessão
        parsed.facebook.message = parsed.facebook.message.replace(/\s+[—–]\s+/g, ', ');
        console.log(`✨ Copy gerada com sucesso via ${model}.`);
        return parsed;
      }
    } catch (e) {
      console.warn(`⚠️ Erro no modelo ${model}: ${e.message}`);
    }
  }

  console.warn('⚠️ Falha nos modelos Gemini. Usando copy de fallback.');
  return generateFallbackCopies(article);
}

function generateFallbackCopies(article) {
  const header = article.changeType === 'atualizado'
    ? '🔄 Guia atualizado no Melhores Fones!'
    : '🎧 Novo artigo no ar no Melhores Fones!';
  return {
    facebook: {
      message: `${header}\n\n👉 ${article.title}\n\n${article.description}\n\nConfira todos os detalhes no nosso site:\n🔗 ${article.canonicalUrl}\n\nQual fone você usa hoje? Conta aqui nos comentários!\n\n#FoneDeOuvido #FoneBluetooth #Audio #MelhoresFones`
    },
    pinterest: {
      title: article.title.slice(0, 100),
      description: `${article.description} Leia o guia completo no Melhores Fones! #FonesDeOuvido #FoneBluetooth #Audio #Tecnologia`,
      overlayText: article.title,
      suggestedBoard: article.category === 'melhores' ? 'Melhores Fones de Ouvido' : 'Dicas de Fones de Ouvido'
    }
  };
}

// 6. Aguardar a página responder HTTP 200 em produção para o card de link do Facebook não quebrar (404)
async function waitForLiveUrl(url, maxWaitMs = 150000) {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    try {
      const r = await fetch(url, { method: 'HEAD' });
      if (r.ok) return true;
      console.log(`⏳ Aguardando publicação em produção (${url} retornou HTTP ${r.status})...`);
    } catch {
      console.log(`⏳ Aguardando resposta de ${url}...`);
    }
    await new Promise(r => setTimeout(r, 15000));
  }
  return false;
}

// 7. Publicar na Página do Facebook
async function publishToFacebook(article, fbData) {
  const pageId = process.env.FB_PAGE_ID;
  const accessToken = process.env.FB_PAGE_ACCESS_TOKEN;

  if (DRY_RUN || !pageId || !accessToken) {
    const reason = DRY_RUN ? 'MODO SIMULAÇÃO (--dry-run)' : 'Tokens FB_PAGE_ID / FB_PAGE_ACCESS_TOKEN não configurados';
    console.log(`\n🟡 [Facebook] ${reason}`);
    console.log('--------------------------------------------------');
    console.log(fbData.message);
    console.log(`\n🔗 Card de link: ${article.canonicalUrl}`);
    console.log('--------------------------------------------------\n');
    return { success: false, reason };
  }

  const isLive = await waitForLiveUrl(article.canonicalUrl);
  if (!isLive) {
    console.warn(`⚠️ [Facebook] A URL ${article.canonicalUrl} ainda não respondeu HTTP 200 após espera. Pulando publicação para evitar card quebrado — dispare manualmente no GitHub Actions assim que o deploy no Cloudflare concluir.`);
    return { success: false, reason: 'url_not_live_yet' };
  }

  console.log(`🔵 [Facebook] Publicando (${article.changeType}) na página ID: ${pageId}...`);
  const endpoint = `https://graph.facebook.com/${GRAPH_API_VERSION}/${encodeURIComponent(pageId)}/feed`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: fbData.message,
      link: article.canonicalUrl,
      access_token: accessToken
    })
  });

  const resJson = await response.json();
  if (!response.ok || resJson.error) {
    console.error('❌ [Facebook] Falha ao publicar:', resJson);
    process.exitCode = 1;
    return { success: false, error: resJson };
  }

  console.log(`✅ [Facebook] Post publicado com sucesso! Post ID: ${resJson.id}`);
  return { success: true, id: resJson.id };
}

// 8. Publicar no Pinterest (opcional — só roda quando tokens existirem)
async function publishToPinterest(article, pinData) {
  const accessToken = process.env.PINTEREST_ACCESS_TOKEN;
  const boardId = process.env.PINTEREST_BOARD_ID;

  if (DRY_RUN || !accessToken || !boardId) {
    if (!DRY_RUN) {
      console.log('ℹ️ [Pinterest] Pulado (tokens não configurados; operando somente Facebook).');
    }
    return { success: false, reason: 'skipped' };
  }

  console.log(`🔴 [Pinterest] Criando Pin no Board ID: ${boardId}...`);
  const response = await fetch('https://api.pinterest.com/v5/pins', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      board_id: boardId,
      title: pinData.title.slice(0, 100),
      description: pinData.description.slice(0, 500),
      link: article.canonicalUrl,
      media_source: {
        source_type: 'image_url',
        url: article.imageUrl
      }
    })
  });

  const resJson = await response.json();
  if (!response.ok) {
    console.error('❌ [Pinterest] Falha ao criar Pin:', resJson);
    return { success: false, error: resJson };
  }

  console.log(`✅ [Pinterest] Pin criado com sucesso! Pin ID: ${resJson.id}`);
  return { success: true, id: resJson.id };
}

// Execução Principal
async function main() {
  if (CHECK_FB) {
    await checkFacebookConnection();
    return;
  }

  console.log('🚀 Iniciando Automação de Postagens (agents-social-media)...\n');
  const entries = getEntriesToProcess();

  if (entries.length === 0) {
    console.log('ℹ️ Nenhum artigo novo ou atualizado elegível para postagem.');
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;

  for (const { file, changeType } of entries) {
    console.log(`📄 Processando artigo [${changeType.toUpperCase()}]: ${file}`);
    const article = parseArticle(file, changeType);
    if (!article) {
      console.warn(`⚠️ Não foi possível ler o frontmatter de: ${file}`);
      continue;
    }

    const socialCopies = await generateSocialCopies(article, apiKey);
    await publishToFacebook(article, socialCopies.facebook);
    await publishToPinterest(article, socialCopies.pinterest);
  }

  console.log('🏁 Processamento concluído.');
}

main().catch(err => {
  console.error('❌ Erro na execução do script:', err);
  process.exit(1);
});
