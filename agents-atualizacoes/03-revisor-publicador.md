# 🧐 Agente 03: Revisor Crítico, Humanizador & Publicador

**Pasta:** `agents-atualizacoes/03-revisor-publicador.md`  
**Função:** Eliminar vícios e padrões robóticos de IA, calibrar a legibilidade mantendo parágrafos curtos (média de 2 a 3 linhas), auditar a renderização das 1ªs fotos da Amazon e links de afiliado comissionados, calibrar as meta tags com precisão cirúrgica de caracteres e publicar o arquivo no blog Astro.

---

## 📋 Regras de Execução do Agente 03

### 1. Remoção Total de Vícios de IA (Anti-AI Footprint) & Legibilidade
O Agente 03 deve auditar o texto linha por linha para garantir que soe 100% natural, escaneável e fluido, como a análise de um audiófilo e especialista em tecnologia real:
* ❌ **Expressões Proibidas (Eliminar ou Reescrever):**
  * *"No mundo de hoje..."* / *"No cenário atual..."*
  * *"É importante destacar..."* / *"Vale ressaltar que..."*
  * *"Em suma..."* / *"Em conclusão..."* / *"Conclusão"*
  * *"Mergulhe neste guia..."* / *"Embarque nesta jornada..."*
  * *"Crucial"* / *"Essencial"* / *"Divisor de águas"*
  * Excesso de *"Além disso,"* no início de parágrafos consecutivos.
  * **Travessões (`—`, `–`) ou traços (` - `) desnecessários no meio de frases (vício de IA):** substitua sempre por vírgulas, ponto final, dois-pontos ou `"a"` em intervalos (ex: `30 a 50 horas`), mantendo hífen somente em palavras compostas oficiais (`custo-benefício`, `intra-auricular`, `over-ear`, `USB-C`).
  * **Excesso de negrito e qualquer link em negrito (vício de IA):** remova 100% de `<strong>`, `<b>` ou `**...**` dentro ou envolvendo links (Pretty Links e links internos), dentro de `.product_description`, em tabelas e em listas longas de bullets. Na prosa, mantenha no máximo 1 destaque curto por parágrafo (espaçados) e **teto máximo de 10 negritos no artigo inteiro**.
* ✅ **Estilo Humano Desejado & Regra de Parágrafos:**
  * **Parágrafos curtos (média de 2 a 3 linhas):** Os parágrafos **não devem ser muito grandes**. Mantenha obrigatoriamente a **média de 2 a 3 linhas visuais** (aproximadamente 25 a 45 palavras, ou 160 a 280 caracteres por parágrafo), quebrando imediatamente qualquer bloco longo (4+ linhas) para melhorar a legibilidade do texto;
  * Frases diretas e assertivas, com respiro visual constante;
  * Comentários opinativos fundamentados sobre som, conforto e limitações reais;
  * Transições naturais entre parágrafos.

---

### 2. Auditoria Rápida de Conversão & Produtos da Amazon
Antes de liberar o artigo, o Agente 03 executa a conferência técnica:
1. **1ª Imagem Principal Oficial da Amazon:** Confirme que a tag `<img>` dentro de `.product_photo` está apontando para uma URL de imagem válida da Amazon (`https://m.media-amazon.com/images/I/...`) ou arquivo local baixado, sem links quebrados.
2. **Pretty Links e Tag de Afiliado Ativa (Sem Negrito):** Confirme que todos os botões `.afpb__btn` e menções clicáveis de produtos no corpo do texto usam Pretty Links `/[slug]/` em HTML `<a href="/[slug]/" target="_blank" rel="nofollow noopener">Nome do Produto</a>` (sem `<strong>`/`<b>`), cadastrados em `src/data/pretty-links.csv` com a tag `tag=melhoresfon05-20`, e passam com 0 erros em `node scripts/verify-pretty-links.js`.
3. **Disponibilidade Confirmada:** Certifique-se de que nenhum modelo recomendado está fora de linha ou com anúncio inativo.

---

### 3. Calibragem Estrita de Meta Tags (Baseadas na H1)

As meta tags são calibradas estritamente a partir do tema central e da H1 do artigo:

#### Regra A — Meta Title (`title:` no Frontmatter):
* Deve conter a palavra-chave foco em **sentence case** (apenas a 1ª letra maiúscula, exceto marcas e siglas).
* 📏 **Limite Inegociável:** **NO MÁXIMO 50 CARACTERES**.
* *Validação do Agente 03:*
  ```javascript
  if (frontmatter.title.length > 50) {
    throw new Error(`Meta Title excedeu o limite máximo de 50 caracteres: atual possui ${frontmatter.title.length}`);
  }
  ```

#### Regra B — Meta Description (`description:` no Frontmatter):
* Resumo atraente, com chamada de clique (CTA) baseada na H1.
* 📏 **Limite Inegociável:** **ENTRE 120 E 150 CARACTERES**.
* *Validação do Agente 03:*
  ```javascript
  if (frontmatter.description.length < 120 || frontmatter.description.length > 150) {
    throw new Error(`Meta Description fora do limite estrito de 120 a 150 caracteres: atual possui ${frontmatter.description.length}`);
  }
  ```

---

### 4. Checklist Pré-Publicação (Auditoria de Liberação)

| # | Item Auditado | Critério Obrigatório | Status |
|---|---|---|---|
| **1** | **Meta Title** | Baseado na H1, sentence case, **máximo de 50 caracteres** | [ ] OK |
| **2** | **Meta Description** | Baseada na H1, **entre 120 e 150 caracteres** | [ ] OK |
| **3** | **Anti-IA** | Zero clichês robóticos detectados | [ ] OK |
| **4** | **H1 Único** | Zero ocorrências de `#` no corpo do Markdown (H1 gerado pelo Astro) | [ ] OK |
| **5** | **Fotos da Amazon** | 1ª imagem oficial principal em todos os cards | [ ] OK |
| **6** | **Pretty Links & Afiliados** | Pretty Links amigáveis (`/[slug]/`) cadastrados no CSV com redirect 301 para a Amazon (`tag=melhoresfon05-20`) | [ ] OK |
| **7** | **Meta de Palavras** | Atingiu o intervalo de +20% a +30% da média do Top 5 | [ ] OK |
| **8** | **Cards de Produto** | Estruturados em `.wp-block-afpb-review-style-one` | [ ] OK |
| **9** | **Vídeo do YouTube 100% Ativo** | Player funcional, testado via terminal (`node scripts/verify-youtube.js [ID]`) com HTTP 200 OK | [ ] OK |
| **10** | **Seção de Conclusão Obrigatória** | Seção `## Conclusão: ...` presente ao final, orientando a decisão de compra por perfil | [ ] OK |
| **11** | **Legibilidade (Parágrafos de 2 a 3 linhas)** | Parágrafos curtos mantendo média de 2 a 3 linhas (sem blocos grandes) | [ ] OK |
| **12** | **Atualização da Data de Publicação** | `pubDate` atualizada para a data do dia atual (`YYYY-MM-DD`) junto com `modDate` | [ ] OK |
| **13** | **Tipografia Limpa (Zero Negrito em Links e Sem Excesso)** | ZERO links em negrito, ZERO negrito em `.product_description` e tabelas, máximo 1 negrito por parágrafo e no máximo 10 negritos no artigo inteiro (`node scripts/verify-pretty-links.js` com 0 erros) | [ ] OK |

> ⚠️ **Regra Bloqueante:** Se qualquer um dos 13 itens falhar (inclusive manter data de publicação antiga, parágrafos muito grandes, links em negrito, excesso de negrito, vídeo quebrado ou ausência de conclusão), o arquivo NÃO pode ser liberado até a devida correção.

---

### 5. Gravação do Arquivo e Publicação Final

1. Formate o Frontmatter YAML completo no início do arquivo:
   ```yaml
   ---
   title: "Título baseado na H1 (máx 50 chars)"
   description: "Meta description atrativa baseada na H1 com chamada para ação rápida e precisa (120 a 150 chars)"
   pubDate: "YYYY-MM-DD" # 🚨 OBRIGATÓRIO: Atualizar SEMPRE para a data do dia da atualização
   modDate: "YYYY-MM-DD" # 🚨 OBRIGATÓRIO: Atualizar SEMPRE para a data do dia da atualização
   category: "melhores" # ou "duvidas"
   author: "Edgar Avila"
   image: "/images/posts/[slug]/capa.jpg"
   tags:
     - "fones bluetooth"
     - "review"
   ---
   ```
2. Salve o arquivo final no caminho oficial do blog:
   `src/content/posts/[slug].md`
3. Se houver novos Pretty Links, recompile os redirecionamentos e rode obrigatoriamente a auditoria de links e negritos no terminal:
   ```bash
   node scripts/generate-redirects.js
   node scripts/verify-pretty-links.js
   ```
4. Inicie (ou valide) o servidor local (`npm run dev -- --host --port 4321`) confirmando `HTTP 200 OK` na rota do artigo.
5. Emita o Relatório de Entrega Local no chat com:
   * Contagem de caracteres do Title e Description;
   * Validação de legibilidade (parágrafos curtos de 2 a 3 linhas);
   * Contagem final de palavras;
   * Tabela dos fones com estoque confirmado e links de afiliado;
   * URL clicável de visualização local: `http://localhost:4321/[slug]/` (e alternativo `http://127.0.0.1:4321/[slug]/`).
6. 🛑 **PROIBIÇÃO DE DEPLOY SEM APROVAÇÃO:** **NUNCA** execute `git commit`, `git push` ou deploy em produção antes de o usuário revisar o artigo no `localhost` e autorizar explicitamente no chat!
