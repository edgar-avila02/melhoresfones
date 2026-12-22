# 🤖 Orquestrador Geral da Esteira Editorial (Pipeline de Conteúdo)

Este documento é o guia de operação e comando rápido da esteira automatizada de produção de conteúdo do portal **Melhores Fones**. Ele integra e comanda os 3 agentes da pasta `agents-novos-artigos/`:

1. `01-pesquisador.md` (Pesquisa SERP no Google, análise de 5 concorrentes, similaridade de Títulos e Descrições da concorrência, média + 25% de palavras, similaridade de produtos e pauta Outline).
2. `02-redator.md` (Redação técnica audiófila com **mínimo de 3 imagens contextuais**, **capa de alto impacto para o Google**, **vídeo do YouTube incorporado** e layout idêntico ao site).
3. `03-revisor-publicador.md` (Humanização, criação de Title e Description superiores baseados na similaridade dos concorrentes com ajuste exato de 50-60 chars no Title e 120-140 na Description, auditoria das 3 imagens + vídeo, salvamento local em `src/content/posts/[slug].md` e **entrega obrigatória no `localhost` aguardando o "OK" do usuário antes de qualquer deploy**).

---

## ⚡ Como Acionar a Esteira com 1 Único Comando

Basta você colar no chat do Antigravity a seguinte frase substituindo pela sua palavra-chave desejada:

```text
Execute a esteira da pasta agents-novos-artigos para a palavra-chave: [SUA PALAVRA-CHAVE AQUI]
```

### Exemplos Práticos:
- **Artigo Comercial:**
  ```text
  Execute a esteira da pasta agents-novos-artigos para a palavra-chave: melhores fones bluetooth
  ```
- **Artigo de Dúvida / Tutorial:**
  ```text
  Execute a esteira da pasta agents-novos-artigos para a palavra-chave: como resetar fone bluetooth
  ```

---

## 🔄 Fluxo de Execução com Checkpoint de Afiliados, Multimídia & Aprovação em Localhost

```mermaid
graph TD
    A["Comando no Chat com Palavra-Chave"] --> B["Etapa 1: Agente 01 (Pesquisador)"]
    B -->|"Analisa 5 Concorrentes + Similaridade de Títulos/Descrições + Média +25% + Outline"| C{"O Artigo é Comercial?"}
    
    C -- Sim --> D["🛑 CHECKPOINT NO CHAT: Assistente apresenta lista de produtos e solicita os Links de Afiliado ao usuário"]
    D -->|"Usuário envia os Links de Afiliado"| E["Etapa 2: Agente 02 (Redator Multimídia)"]
    
    C -- Não (Dúvida/Tutorial) --> E
    
    E -->|"Redige artigo com Mínimo 3 Imagens + Capa Google + Vídeo YouTube"| F["Etapa 3: Agente 03 (Revisor & Publicador)"]
    F -->|"Humanização + Title (50-60ch) e Desc (120-140ch) Superiores + Auditoria Multimídia"| G["Salva em src/content/posts/[slug].md + Inicia Localhost"]
    G --> H["🛑 CHECKPOINT DE AVALIAÇÃO LOCAL: Entrega link http://localhost:4321/[slug]/ e AGUARDA OK do usuário"]
    H -->|"Usuário aprova ('OK / Pode subir')"| I["Deploy em Produção (git commit + git push)"]
```

---

### Regras Mandatórias de Cada Etapa:

#### 1. Pesquisa & Pauta (Agente 01)
- Abre o navegador integrado, descarta lojas e fóruns até encontrar **5 artigos de blog concorrentes válidos**.
- Mapeia a **similaridade de Títulos e Descrições** dos 5 primeiros colocados para identificar termos, ganchos e padrões que o Google está premiando.
- Mapeia a **similaridade de produtos** (se comercial) ou os pontos críticos da dúvida (se informacional).
- Calcula a **Meta de Palavras** (média dos concorrentes $+25\%$).

#### 2. Checkpoint de Links de Afiliados (Se Comercial)
- Se o artigo for comercial, pausa no chat, lista os modelos e aguarda você enviar os links de afiliados.

#### 3. Redação Multimídia no Padrão Visual do Site (Agente 02)
- **Capa Específica e Atraente:** Imagem de altíssima qualidade técnica para o Google (nunca logo genérica).
- **Mínimo de 3 Imagens com Contexto:** Capa $+ 2$ imagens no corpo do post ilustrando os passos práticos ou detalhes técnicos.
- **Vídeo do YouTube Incorporado:** Container responsivo 16:9 com tutorial ou review explicativo.
- **Se Comercial:** Botões CTA de afiliado com `.wp-block-button__link` e `rel="nofollow noopener"`.

#### 4. Humanização, SEO e Entrega em Localhost (Agente 03)
- Remove clichês de IA.
- **Engenharia Reversa de Metadados:** Cria um **Meta Title superior** (50 a 60 caracteres) e uma **Meta Description superior** (120 a 140 caracteres) superando a concorrência a partir dos padrões e similaridades identificados pelo Agente 01.
- Audita a presença da capa temática, das imagens contextuais e do vídeo funcional.
- Salva o arquivo `.md` diretamente em `src/content/posts/[slug].md` com Frontmatter completo.
- **Inicia o servidor local (`npm run dev -- --host --port 4321`)**, valida `HTTP 200 OK` e entrega obrigatoriamente o link clicável do `localhost` (`http://localhost:4321/[slug]/` e `http://127.0.0.1:4321/[slug]/`) para avaliação visual do usuário.

#### 5. 🛑 Regra Bloqueante de Deploy (Proibido Subir Sem "OK")
- **TERMINANTEMENTE PROIBIDO** executar `git commit`, `git push` ou qualquer deploy para produção antes de o usuário avaliar o artigo no `localhost` e dar aprovação explícita no chat (ex: *"OK"*, *"Pode subir"*, *"Pode fazer deploy"*).

---

## 🚨 REGRA Nº 0 DO ORQUESTRADOR (INEGOCIÁVEL): PESQUISA SEMPRE NO GOOGLE BRASIL

Esta regra é responsabilidade **exclusiva do Orquestrador**: ele conduz/aciona o Agente 01 e só libera a esteira se ela for cumprida. Os demais agentes seguem suas funções normalmente.

- A pesquisa de concorrentes é feita **SEMPRE e SÓ no Google Brasil** (`https://www.google.com.br`, com `gl=br&hl=pt-BR`), em navegador real (Chrome).
- 🚫 **JAMAIS** usar DuckDuckGo, Bing, Brave, Yahoo, `search_web` ou qualquer outro buscador/navegador para definir o Top 5.
- **Sem ferramenta de navegador:** abrir o Chrome pelo terminal (`chrome.exe --headless=new --dump-dom "https://www.google.com.br/search?q=[PALAVRA-CHAVE]&gl=br&hl=pt-BR&start=0"`, repetindo com `start=10` e `start=20`) e ler títulos e URLs dos resultados.
- **Captcha ou bloqueio:** **PARAR e avisar o usuário.** Nunca usar outra fonte nem contornar o bloqueio.
- **Conferência do Orquestrador:** antes de avançar para o Agente 02, confirmar que o relatório do Agente 01 traz os 5 concorrentes na ordem em que aparecem no Google Brasil. Se foram obtidos por outro meio, **descartar e refazer**.

---

## 🚨 REGRA Nº 0.1 DO ORQUESTRADOR (INEGOCIÁVEL): DISPONIBILIDADE REAL E ESTOQUE CONFIRMADO NA AMAZON BRASIL

Esta regra é aprendizado mandatório e dever inegociável do **Orquestrador**:
- **Estoque Ativo e Comprovado:** Todo produto sugerido em artigos comerciais **DEVE OBRIGATORIAMENTE ESTAR DISPONÍVEL PARA COMPRA IMEDIATA NA AMAZON BRASIL** (`amazon.com.br`).
- 🚫 **TERMINANTEMENTE PROIBIDO:** Incluir fones com status "Não disponível no momento", "Em falta", descontinuados, fora de linha ou com link/página de erro 404.
- **Substituição Obrigatória de Esgotados:** Se um modelo clássico ou citado por concorrentes do Top 5 estiver sem estoque na Amazon Brasil, o Orquestrador deve substituí-lo imediatamente por um modelo superior ou equivalente da mesma marca/categoria que **tenha estoque ativo confirmado na Amazon Brasil**.
- **Auditoria Prévia pelo Orquestrador:** O Orquestrador só libera a pauta e o payload para a redação após validar o ASIN, preço e a 1ª imagem oficial da Amazon em cada produto recomendado. Artigo comercial com fone indisponível é considerado falha grave do Orquestrador.

---

## 🚨 REGRA Nº 0.2 DO ORQUESTRADOR (INEGOCIÁVEL): PRETTY LINKS OBRIGATÓRIOS EM BOTÕES E NO CORPO DO TEXTO (SLUG DO PRODUTO + REDIRECT 301)

Esta regra é aprendizado mandatório e dever inegociável do **Orquestrador**, do **Agente 02** e do **Agente 03**:
- **Pretty Links em 100% dos Links de Produtos (Botões E Texto Corrido):** Todos os botões de conversão `.afpb__btn` **e todas as menções clicáveis a produtos no meio do texto** (comparativos, cards, FAQs e veredito final) **DEVEM obrigatoriamente usar Pretty Links internos** no formato HTML completo **SEM negrito**:
  ```html
  <a href="/[slug-do-produto]/" target="_blank" rel="nofollow noopener">Nome do Produto</a>
  ```
- 🚫 **TERMINANTEMENTE PROIBIDO:**
  1. Colocar URLs brutas da Amazon (`https://www.amazon.com.br/dp/...`) ou encurtadores externos (`amzn.to`) em botões ou no corpo do texto.
  2. Escrever Pretty Links de produtos em Markdown simples (`[QCY T13](/qcy-t13/)` ou `**[QCY T13](/qcy-t13/)**`), pois o Markdown não adiciona `target="_blank" rel="nofollow noopener"`.
  3. Colocar `<strong>`, `<b>` ou `**...**` dentro ou envolvendo qualquer link (seja Pretty Link de produto ou link interno editorial).
  4. Usar o **nome seco de um produto** como âncora apontando para um artigo do blog (ex: `[QCY T13](/fone-qcy-t13-e-bom/)` ❌). Quando o texto âncora for um modelo de produto, o destino **DEVE** ser o Pretty Link de afiliado do produto (`<a href="/qcy-t13/" target="_blank" rel="nofollow noopener">QCY T13</a>` ✅).
  5. Inventar um slug de Pretty Link sem cadastrá-lo em `src/data/pretty-links.csv` e compilar `public/_redirects`.
- **Separação Clara: Link de Produto vs Linkagem Interna Editorial:**
  - **Link de Produto (Compra/Afiliado):** âncora com o nome do modelo -> Pretty Link com `target="_blank" rel="nofollow noopener"` e **sem negrito** (ex: `<a href="/qcy-t13-pro-anc/" target="_blank" rel="nofollow noopener">QCY T13 Pro ANC</a>`).
  - **Linkagem Interna (Outro Artigo do Blog):** âncora editorial deixando claro que se trata de um guia/review/comparativo -> link Markdown para o slug do post, **sem negrito** (ex: `veja nossa análise se o [fone QCY T13 é bom](/fone-qcy-t13-e-bom/)`).
- **Cadastro Obrigatório no CSV:** Cada novo produto selecionado deve ter seu slug cadastrado em `src/data/pretty-links.csv`, mapeando o slug limpo para a URL oficial da Amazon comissionada com `tag=melhoresfon05-20` (redirecionamento 301).
- **Compilação e Auditoria Automática Obrigatórias:** Sempre que novos links ou artigos forem criados/editados, o Orquestrador deve executar em sequência antes de liberar o `localhost`:
  ```bash
  node scripts/generate-redirects.js
  node scripts/verify-pretty-links.js
  ```
  Se `verify-pretty-links.js` reportar qualquer erro (link bruto de loja, Pretty Link ausente do CSV/`_redirects`, Pretty Link em Markdown sem `target="_blank" rel="nofollow noopener"`, nome seco de produto apontando para artigo, link em negrito ou excesso de negrito), a entrega fica **BLOQUEADA** até 100% de correção.

---

## 🚨 REGRA Nº 0.3 DO ORQUESTRADOR (INEGOCIÁVEL): ATUALIZAÇÃO OBRIGATÓRIA DA DATA DE PUBLICAÇÃO (PUBDATE)

Esta regra é aprendizado mandatório e dever inegociável do **Orquestrador**:
- **Renovação da Data de Publicação:** Sempre que houver uma atualização em qualquer artigo, a data de publicação (`pubDate:`) **DEVE ser obrigatoriamente atualizada para a data do dia da atualização** (`YYYY-MM-DD`), junto com `modDate:`.
- 🚫 **TERMINANTEMENTE PROIBIDO:** Deixar a data original antiga nos artigos atualizados. A `pubDate` renovada é vital para o frescor de SEO (Google Freshness) e para o leitor saber que as recomendações são atuais.

---

## 🚨 REGRA Nº 0.4 DO ORQUESTRADOR (INEGOCIÁVEL): ENGENHARIA REVERSA DE TÍTULOS E DESCRIÇÕES DOS 5 PRIMEIROS COLOCADOS

Esta regra é aprendizado mandatório e dever inegociável do **Orquestrador**:
- **Mapeamento Obrigatório de Títulos e Snippets:** Na pesquisa da SERP conduzida pelo Agente 01, o Orquestrador deve assegurar que sejam extraídos com precisão os **Títulos (Meta Titles)** e as **Descrições (Meta Descriptions / Snippets)** de cada um dos **5 artigos de blog concorrentes válidos**.
- **Análise de Similaridade e Padrões da SERP:** O Agente 01 deve mapear quais termos, promessas, ganchos (hooks), palavras de poder e intenções de clique se repetem entre os concorrentes que ocupam as primeiras posições do Google.
- **Criação de Título e Descrição Superiores pelo Agente 03:** O Agente 03 tem a obrigação de utilizar essa análise de similaridade para conceber um **Título mais atraente, claro e persuasivo** e uma **Meta Description superior**, que responda à intenção de busca com mais força que a concorrência.
- **Régua Estrita de Caracteres Já Definida (Sem Exceções):**
  - **Meta Title:** Exatamente entre **50 e 60 caracteres** (contando espaços e pontuação).
  - **Meta Description:** Exatamente entre **120 e 140 caracteres** (contando espaços e pontuação).
- 🚫 **TERMINANTEMENTE PROIBIDO:** Criar títulos ou descrições aleatórias sem antes analisar os 5 primeiros colocados, ou desrespeitar a contagem estrita de caracteres (menos de 50 ou mais de 60 no Title; menos de 120 ou mais de 140 na Description).

---

## 🚨 REGRA Nº 0.5 DO ORQUESTRADOR (INEGOCIÁVEL): ZERO NEGRITO EM LINKS E USO CIRÚRGICO DE NEGRITO NO TEXTO

Esta regra é aprendizado mandatório e dever inegociável do **Orquestrador**, do **Agente 02** e do **Agente 03**:
- **ZERO Negrito em Links:** Nunca colocar `<strong>`, `<b>` ou `**...**` dentro ou envolvendo links (`<a>` ou `[texto](url)`), sejam Pretty Links de afiliado ou links internos editoriais. A cor e o estilo do link já garantem o destaque visual.
- **Zero Poluição Visual (Vício de IA):** Proibido usar negrito em descrições de cards (`.product_description`), células de tabela (`| ... |` / `<td>`), cabeçalhos (`H2`/`H3`/`H4`) e em listas longas de bullets repetitivos.
- **Uso Moderado e Estratégico na Prosa:** Usar negrito apenas de forma pontual e espaçada (no máximo **1 termo curto por parágrafo** e **teto máximo de 10 negritos no artigo inteiro**).
- **Trava Automática Obrigatória:** O script `node scripts/verify-pretty-links.js` audita automaticamente tanto os Pretty Links quanto as regras de negrito, bloqueando a liberação do artigo se houver qualquer link em negrito ou excesso de negrito.
