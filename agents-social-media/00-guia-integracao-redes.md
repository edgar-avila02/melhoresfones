# 📱 Guia de Integração: Publicação Automática no Facebook (Melhores Fones)

Este documento explica como funciona a automação de **novos artigos e atualizações** do portal `melhoresfones.com` para a **Página do Facebook**, usando o agente [`01-especialista-social-media.md`](./01-especialista-social-media.md), o script [`scripts/publish-social.js`](../scripts/publish-social.js) e o workflow [`.github/workflows/social-media.yml`](../.github/workflows/social-media.yml).

*(O suporte ao Pinterest continua pronto no código como opcional e fica pausado automaticamente enquanto os tokens do Pinterest não forem cadastrados.)*

---

## ⚙️ Como a Automação Funciona

1. **Publicação automática no `git push` para `main`:**
   - Sempre que você criar (`A`) ou atualizar (`M`) de 1 a 5 artigos em `src/content/posts/*.md`, o GitHub Actions dispara automaticamente.
   - O script identifica se cada artigo é **NOVO** ou **ATUALIZADO** e adapta o gancho da copy na IA (`gemini-3.1-flash-lite`).
   - Antes de postar, o script aguarda até 2m30s até que a URL em `melhoresfones.com` responda `HTTP 200` (evitando cards quebrados 404 enquanto o site faz build).
2. **Travas anti-spam integradas:**
   - Commits com `[skip social]` ou `seo(links)` na mensagem são ignorados automaticamente.
   - Commits alterando **mais de 5 artigos** de uma vez (como atualizações em massa de linkagem interna) são ignorados automaticamente para não lotar a página.
3. **Disparo manual com 1 clique (`workflow_dispatch`):**
   - No GitHub, acesse **Actions > Publicação Automática no Facebook (Social Media) > Run workflow**.
   - Informe apenas o slug (ex: `qcy-ou-jbl`), escolha `novo` ou `atualizado` e opcionalmente marque `dry_run` para testar a copy antes de publicar.
   - Ideal para quando o deploy no Cloudflare for disparado manualmente depois do `git push`.

---

## 🔑 Secrets Necessários no GitHub

Acesse **Settings > Secrets and variables > Actions > New repository secret** no repositório e cadastre estas 3 chaves obrigatórias:

| Nome do Secret | Obrigatório? | Descrição |
| :--- | :---: | :--- |
| `GEMINI_API_KEY` | Sim | Chave da API do Google AI Studio para gerar as copys |
| `FB_PAGE_ID` | Sim | ID numérico da sua Página do Facebook (`61557478115290`) |
| `FB_PAGE_ACCESS_TOKEN` | Sim | Token permanente da Página no Meta for Developers |
| `PINTEREST_ACCESS_TOKEN` | Opcional | Só cadastrar se quiser ativar o Pinterest depois |
| `PINTEREST_BOARD_ID` | Opcional | ID da pasta do Pinterest (opcional) |

> **Segurança:** nunca salve tokens em arquivos versionados no Git. Para testes locais, use o arquivo `.env` na raiz do projeto (já ignorado pelo `.gitignore`).

---

## 🛠️ Como Obter o `FB_PAGE_ACCESS_TOKEN` Permanente

> **Dica antes de começar:** entre primeiro em [facebook.com](https://www.facebook.com/) no mesmo navegador (sem bloqueador de pop-ups) com a conta que é **administradora** da Página `Melhores Fones`.

### Caminho 1 (Mais rápido): Graph API Explorer + Token Debugger
1. Abra [developers.facebook.com/apps/](https://developers.facebook.com/apps/). Se for seu primeiro acesso, conclua o cadastro rápido de desenvolvedor.
2. Clique em **Criar aplicativo** > selecione **Outro** > tipo **Empresa** > dê o nome `Melhores Fones Auto` e crie.
3. Abra o **Explorador da Graph API**: [developers.facebook.com/tools/explorer/](https://developers.facebook.com/tools/explorer/).
4. No painel direito:
   - Em **Aplicativo da Meta**, selecione `Melhores Fones Auto`.
   - Em **Usuário ou Página**, deixe **Token de usuário** inicialmente.
   - Em **Permissões**, adicione:
     - `pages_show_list`
     - `pages_read_engagement`
     - `pages_manage_posts`
5. Clique em **Gerar token de acesso**, aceite as permissões e selecione a página **Melhores Fones**.
6. Copie esse token de usuário e abra o **Depurador de Token de Acesso**: [developers.facebook.com/tools/debug/accesstoken/](https://developers.facebook.com/tools/debug/accesstoken/).
7. Cole o token, clique em **Depurar** e, lá embaixo, clique em **Estender token de acesso** (isso converte o token de usuário para 60 dias).
8. Volte ao **Explorador da Graph API**, cole esse token estendido no campo **Token de acesso** e faça um `GET` em:
   ```text
   me/accounts
   ```
9. Na resposta JSON, localize a página **Melhores Fones** e copie o campo `access_token` dela.
10. Confira esse token no **Depurador de Token de Acesso**: o campo **Expira** deve mostrar **Nunca** (*Never*). Salve esse token em `FB_PAGE_ACCESS_TOKEN` nos GitHub Secrets.

### Caminho 2 (Alternativo): Usuário do Sistema no Meta Business Suite
Se preferir gerar um token permanente sem passar pelo Explorer:
1. Acesse [business.facebook.com/settings/system-users](https://business.facebook.com/settings/system-users).
2. Crie um **Usuário do sistema** com função **Administrador**.
3. Clique em **Atribuir ativos** > selecione sua Página do Facebook (controle total) e o App criado.
4. Clique em **Gerar novo token**, marque `pages_show_list`, `pages_read_engagement` e `pages_manage_posts`, escolha expiração **Nunca** e salve o token como `FB_PAGE_ACCESS_TOKEN`.

---

## 🧪 Comandos de Teste Local

Crie um `.env` local (nunca commitado):

```env
GEMINI_API_KEY=sua_chave_gemini
FB_PAGE_ID=61557478115290
FB_PAGE_ACCESS_TOKEN=seu_token_permanente_da_pagina
```

Comandos úteis no terminal:

```bash
# 1. Testar se a conexão e o token da Página do Facebook estão válidos
node scripts/publish-social.js --check-fb

# 2. Simular geração de copy para artigo NOVO (não publica no Facebook)
node scripts/publish-social.js qcy-ou-jbl --dry-run

# 3. Simular geração de copy para artigo ATUALIZADO (não publica no Facebook)
node scripts/publish-social.js melhores-fones-bluetooth-qcy --updated --dry-run

# 4. Publicar um artigo específico de verdade na Página do Facebook
node scripts/publish-social.js qcy-ou-jbl
```
