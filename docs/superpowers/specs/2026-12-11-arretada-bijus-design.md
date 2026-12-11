# Design Doc — Loja Online Arretada Bijus (Curimatá-PI)

**Data:** 2026-12-11  
**Status:** Pronto para aprovação  
**Escopo:** Projeto completo (Prévia funcional / MVP de catálogo online com envio de pedido para WhatsApp e painel administrativo mobile-first)

---

## 1. Intenção e Contexto (O "Porquê")

A **Arretada Bijus** (`@arretadabijus`) é uma loja física em **Curimatá-PI** (Av. Barão do Paraim) que vende bijuterias, maquiagens/skincare, acessórios e bolsas com forte apelo local e ticket acessível (grande parte dos itens entre **R$ 5,50 e R$ 22,00**). Hoje a presença digital acontece apenas pelo Instagram, onde não há link na bio, nem lista unificada de produtos, e as clientes precisam garimpar destaques e mandar DM perguntando preço e disponibilidade.

O projeto nasce como uma **prévia realista e funcional** para apresentar à dona da loja: um lugar único onde a cliente vê todo o catálogo organizado, monta sua sacolinha e envia o pedido pronto para o WhatsApp — acompanhado de um painel simples no celular para a própria dona atualizar preços, fotos, configurações e disponibilidade sem depender de desenvolvedor.

Além disso, o projeto será executado em divisão de papéis:
- **Time multi-agentes:** contratos compartilhados, banco de dados, migrations/seed e API Back-end.
- **Front-end (com auditoria em navegador):** interface da vitrine, sacolinha/WhatsApp e telas do painel `/admin`.

---

## 2. Objetivos, Não-Objetivos e Anti-Objetivos

### Objetivos (Goals)
- Reunir todos os produtos da loja em uma **vitrine mobile-first** rápida, alinhada à identidade visual da Arretada (pink/magenta vibrante, branco limpo, marrom terroso e logo regional já presente em `logo.jpg`).
- Permitir que a cliente filtre por categorias reais da loja (**Bijuterias**, **Makes**, **Acessórios**, **Bolsas**), busque por nome e acesse atalhos de venda já validados no Instagram (**Até R$ 30**, **Aço Inox**, **Infantil**).
- Permitir montagem de **sacolinha multi-itens** (escolhendo variação quando houver, como cor ou banho) e envio direto para o **WhatsApp** com mensagem estruturada (itens, variações, quantidades, subtotal, retirada/entrega e pagamento).
- Entregar um **painel `/admin` simples para uso no celular**, onde a dona liga/desliga a disponibilidade de qualquer peça em 1 toque, cadastra produtos com foto da galeria e edita configurações da loja (WhatsApp, banner de aviso, entrega, pagamentos, horários).
- Operar em **infraestrutura 100% gratuita e permitida para uso comercial**.
- Nascer com **dados iniciais de prévia (seed)** fiéis aos produtos e preços reais observados no `@arretadabijus`, deixando configurações que ainda não foram confirmadas com a dona (WhatsApp oficial, taxa exata de entrega, regras finais de pagamento) **100% editáveis no painel**.

### Não-Objetivos (Non-Goals)
- Não haverá checkout/pagamento online (Pix automático com webhook, cartão via gateway).
- Não haverá cadastro ou login de cliente final.
- Não haverá histórico/gestão de pedidos salvos no banco de dados nesta fase (**Fluxo Enxuto**: o pedido vai direto para o WhatsApp da loja).
- Não haverá controle numérico de estoque por quantidade (apenas **Disponível / Esgotado** — Opção A).
- Não haverá cálculo automático de frete via Correios/transportadora.

### Anti-Objetivos (Anti-Goals — o que tornaria o projeto um fracasso)
- **Servidor gratuito que dorme por 30–50 segundos** no primeiro acesso (faria a cliente vinda do Instagram achar que o site caiu).
- **Hospedagem com termos que proíbem uso comercial** (como Vercel Hobby) ou banco gratuito que **pausa o projeto após 7 dias sem uso** exigindo reativação manual (como Supabase free).
- **Painel administrativo burocrático** onde a dona precise preencher dezenas de campos obrigatórios ou dar baixa em quantidade a cada venda no balcão físico.

---

## 3. Restrições (Constraints)

1. **Custo zero e uso comercial liberado:** toda a infraestrutura de produção deve rodar em planos gratuitos que permitam site comercial de cliente final.
2. **Stack de infraestrutura definida:**
   - **Hospedagem Front + API:** Cloudflare Pages + Cloudflare Pages Functions.
   - **Banco de Dados:** Neon Postgres (driver HTTP `@neondatabase/serverless`, scale-to-zero automático em milissegundos).
   - **Armazenamento de Imagens:** Cloudinary (plano gratuito, sem exigir cartão).
3. **Compatibilidade de Runtime:** todo o código Back-end em `functions/api/` deve ser compatível com **Cloudflare Workers / Web Standards** (TypeScript, Web Crypto API, `fetch`), sem depender de APIs exclusivas de Node.js (`fs`, `net`, `tls`, drivers TCP nativos).
4. **Segredos protegidos:** nenhuma chave privada (`DATABASE_URL`, `CLOUDINARY_API_SECRET`, `ADMIN_AUTH_SECRET`, senha inicial) pode ir para o código versionado ou ser exposta no bundle do Front-end.

---

## 4. Abordagens Arquiteturais Consideradas

### Abordagem 1 (ESCOLHIDA): Monorepo único — React/Vite + Cloudflare Pages Functions
- **Como funciona:** Front-end (`src/`), API Back-end (`functions/api/` com roteador leve como Hono em TypeScript), contratos compartilhados (`shared/` com tipos + Zod) e camada de banco (`db/`) vivem no mesmo repositório e sobem em um único deploy no Cloudflare Pages.
- **Trade-offs:**
  - *Prós:* Deploy único e gratuito no Cloudflare Pages; zero CORS entre front e API; sem cold-start longo (responde rápido para quem vem do Instagram); divisão nítida de pastas entre time de Back e Front via contrato único em `shared/`.
  - *Contras:* Exige atenção do time de Back-end para usar apenas bibliotecas compatíveis com Workers/Pages Functions.

### Abordagem 2 (Descartada): Front no Cloudflare Pages + API Node tradicional (Render / Koyeb)
- **Como funciona:** Front SPA no Cloudflare Pages e servidor Node.js clássico (Fastify/Express) separado em outro host gratuito.
- **Trade-offs:**
  - *Prós:* Permite usar qualquer pacote Node.js tradicional sem restrição de runtime.
  - *Contras:* Planos gratuitos de Node hibernam e levam ~30–50s para responder no primeiro acesso — incompatível com o anti-objetivo de resposta imediata no link do Instagram; além de exigir 2 deploys e CORS.

### Abordagem 3 (Descartada): Front no Cloudflare Pages + Cloudflare Worker separado
- **Como funciona:** Mesma engine leve da Abordagem 1, porém com API em projeto/subdomínio Worker independente.
- **Trade-offs:**
  - *Prós:* Deploys independentes entre Front e Back.
  - *Contras:* Adiciona configuração de CORS, dois deploys e gestão de variáveis duplicadas sem ganho real para o porte do projeto.

**Por que a Abordagem 1 venceu:** combina resposta instantânea, custo zero comercial, um único deploy e um contrato TypeScript/Zod único (`shared/`) que coordena o time multi-agentes (Back) e o Front-end sem atrito.

---

## 5. Especificação Funcional e Decisões Fechadas

### 5.1. Identidade Visual e Conteúdo Base (do `@arretadabijus`)
- **Logo:** usar o arquivo `logo.jpg` existente (e/ou versão tratada com fundo transparente/limpo mantendo exatamente a arte: "ARRETADA" em pink/magenta, T em cacto marrom, chapéu de cangaceiro com estrelas, subtítulo "BIJUTERIAS E ACESSÓRIOS").
- **Paleta:**
  - Primária: Pink/Magenta vibrante (marca e CTAs principais).
  - Apoio regional: Marrom terroso (detalhes tipográficos/ícones sutis).
  - Superfície: Branco limpo e rosa bem suave para fundos de destaque/tags.
- **Tom de voz:** acolhedor, próximo, feminino e regional (*"Muito mais que um nome, é personalidade!"*).
- **Dados físicos iniciais:**
  - Endereço: `Av. Barão do Paraim, Curimatá-PI`
  - Horário inicial: `Seg a Sex: 08:00 às 12:30 e 14:00 às 18:00` | `Sáb: 08:00 às 14:00`

### 5.2. Catálogo e Experiência da Cliente (Vitrine)
- **Categorias fixas no MVP (decisão de escopo):** apenas as **4 categorias iniciais no seed**, sem CRUD nem reordenação de categorias no `/admin` nesta fase (mantém o painel da dona e o Back-end enxutos; se a loja precisar de novas categorias no futuro, entram na v2):
  1. `Bijuterias`
  2. `Makes`
  3. `Acessórios`
  4. `Bolsas`
- **Filtros e Atalhos rápidos na vitrine:**
  - Busca textual por nome/descrição do produto.
  - Filtro por categoria + chips rápidos: **Até R$ 30** (`price_cents <= 3000`), **Aço Inox** (tag), **Infantil** (tag).
  - **Visibilidade de esgotados (decisão de design):** produtos marcados como esgotados (`is_available = false`) **não aparecem na vitrine pública** para evitar frustração na prévia, permanecendo visíveis apenas no `/admin` para reativação em 1 toque.
- **Detalhe do produto e Variações:**
  - Cada produto possui: `nome`, `preço` (em centavos), `categoria`, `imagem`, `descrição curta` (opcional), `tags` opcionais (ex.: `aco-inox`, `hipoalergenico`, `infantil`, `kit`), `variações` opcionais (ex.: `["Marrom", "Verde-oliva", "Preta", "Caramelo"]` ou `["Dourado", "Prateado"]`) e status `is_available`.
  - Se o produto tiver variações cadastradas, a cliente **precisa escolher uma variação** antes de adicionar à sacolinha. Se não tiver variações, adiciona em 1 toque.
- **Sacolinha (Estado local no navegador):**
  - Persiste em `localStorage` para a cliente não perder a seleção se atualizar a página.
  - Agrupa itens por `(product_id + variation)`. Se um produto for removido ou marcado como esgotado no servidor enquanto está na sacolinha, validar/avisar na abertura da sacolinha (ou revalidar preços via catálogo atual).
- **Finalização e Mensagem do WhatsApp (Fluxo Enxuto):**
  - Campos na gaveta/tela de finalizar pedido:
    - **Nome da cliente** (opcional ou curto, para a dona saber com quem fala).
    - **Recebimento:** `Retirar na loja (Av. Barão do Paraim)` ou `Entrega em Curimatá`.
      - Ao marcar `Entrega em Curimatá`, abre campo obrigatório de **Endereço / Bairro / Ponto de referência** e exibe a nota configurada pela dona (padrão inicial: *"Taxa de entrega a combinar pelo WhatsApp"*).
    - **Forma de pagamento:** seleção entre as formas ativas nas configurações (padrão inicial: `Pix`, `Cartão`, `Dinheiro`).
    - **Observação** (opcional).
  - Ao clicar em **Enviar pedido no WhatsApp**:
    - Gera URL `https://wa.me/<whatsapp_number>?text=<texto>` com resumo limpo em português (lista de peças com variação, quantidade, valor unitário, total dos itens, forma de entrega + endereço se entrega, pagamento e observação).
    - **Comportamento na prévia sem WhatsApp real configurado:** se a configuração `whatsapp_number` ainda estiver vazia/modo prévia, o botão exibe um modal claro de **"Prévia da mensagem do WhatsApp"** mostrando exatamente o texto que seria enviado (com opção de copiar), evitando abrir um link quebrado durante a demonstração para a dona.

### 5.3. Painel Administrativo (`/admin`)
- **Acesso:**
  - 1 usuário administrador da loja (e-mail/usuário + senha definidos por configuração/variável de ambiente no seed, sem tela pública de cadastro).
  - Autenticação via `POST /api/admin/login` emitindo cookie `HttpOnly`, `SameSite=Lax`, `Secure` (em produção), assinado com HMAC-SHA256 / JWT compatível com Web Crypto API.
- **Tela de Produtos (foco em agilidade no celular):**
  - Busca rápida + filtro por categoria/disponibilidade.
  - Card de produto com **interruptor (toggle) em 1 toque: `Disponível / Esgotado`** (`PATCH /api/admin/products/:id/availability`).
  - Botões de **Novo produto**, **Editar** e **Excluir** (ou arquivar/excluir definitivamente — na prévia/MVP, exclusão simples com confirmação).
  - **Formulário de produto:**
    - Upload de foto direto do celular para o Cloudinary (Back-end fornece assinatura segura em `POST /api/admin/upload-signature`, e o Front envia o arquivo direto ao Cloudinary com redimensionamento/compressão automática do Cloudinary ou prévia local; guarda `image_url` e `image_public_id`).
    - Nome, preço (`R$`), categoria, descrição curta, variação em lista simples (ex.: adicionar/remover chips de cores/opções), checkboxes de selos/tags (`Aço Inox`, `Infantil`, `Kit / Mimo`), checkbox `Disponível`.
- **Tela de Configurações da Loja:**
  - `store_name` (padrão: `Arretada Bijus`)
  - `whatsapp_number` (vazio por padrão na prévia ou configurável — apenas dígitos `55899...`)
  - `promo_banner` (texto opcional + toggle ativo/inativo para aviso no topo da vitrine)
  - `address` (padrão: `Av. Barão do Paraim, Curimatá-PI`)
  - `opening_hours` (texto editável; padrão: `Seg a Sex: 08:00–12:30 / 14:00–18:00 · Sáb: 08:00–14:00`)
  - `delivery_note` (padrão: `Retirada na loja ou entrega em Curimatá (taxa a combinar no WhatsApp)`)
  - `payment_methods` (lista editável; padrão: `["Pix", "Cartão", "Dinheiro"]`)

---

## 6. Estrutura de Dados e Contratos (Front ↔ Back)

### Tabelas no Neon Postgres (`db/`)
1. `categories`: `id` (uuid/serial), `slug` (único), `name`, `sort_order`.
2. `products`: `id` (uuid), `category_id` (FK), `name`, `description` (text nullable), `price_cents` (integer >= 0), `image_url` (text), `image_public_id` (text nullable), `variations` (jsonb `string[]`, padrão `[]`), `tags` (jsonb `string[]`, padrão `[]`), `is_available` (boolean, padrão `true`), `created_at`, `updated_at`.
3. `store_settings`: registro único (`id = 1`) com `store_name`, `whatsapp_number` (nullable), `promo_banner` (nullable), `promo_banner_active` (boolean), `address`, `opening_hours`, `delivery_note`, `payment_methods` (jsonb `string[]`), `updated_at`.
4. `admin_users` *(ou credencial única configurada no banco com hash de senha PBKDF2/WebCrypto — preferência por tabela `admin_users` com hash+salt via Web Crypto API para permitir troca de senha futura sem redeploy).*

### Endpoints da API (`functions/api/`)
- **Públicos (sem auth):**
  - `GET /api/health` — verifica conectividade com Neon.
  - `GET /api/catalog` — retorna `{ settings, categories, products }` (apenas `products` com `is_available = true`, ordenados por categoria/recentes).
- **Admin (protegidos por middleware de sessão):**
  - `POST /api/admin/login` — valida credenciais, seta cookie `HttpOnly`.
  - `POST /api/admin/logout` — limpa cookie.
  - `GET /api/admin/me` — valida se a sessão atual está autenticada.
  - `GET /api/admin/products` — lista **todos** os produtos (disponíveis e esgotados).
  - `POST /api/admin/products` — cria produto.
  - `PUT /api/admin/products/:id` — atualiza produto.
  - `PATCH /api/admin/products/:id/availability` — alterna `is_available` em 1 chamada leve.
  - `DELETE /api/admin/products/:id` — remove produto (e opcionalmente limpa imagem no Cloudinary se `image_public_id` existir).
  - `POST /api/admin/upload-signature` — gera timestamp + assinatura SHA-1 do Cloudinary para upload seguro direto do browser.
  - `PUT /api/admin/settings` — atualiza configurações da loja.

### Contratos Compartilhados (`shared/`)
- Schemas **Zod** e tipos TypeScript inferidos para entrada/saída de todas as rotas acima, além de helpers puros compartilháveis se útil (ex.: formatação de preço ou validação de número de WhatsApp).

### Seed Inicial de Prévia e Origem das Fotos
- Deve popular as 4 categorias (`Bijuterias`, `Makes`, `Acessórios`, `Bolsas`), as configurações iniciais da Arretada (com horários reais da captura e endereço da Av. Barão do Paraim), 1 conta admin inicial (credenciais lidas de variáveis de ambiente do script de seed, nunca fixas em código de produção) e ~10–14 produtos de exemplo baseados nos itens reais do Instagram (com preços reais onde havia preço visível nos destaques e preços ilustrativos nos itens sem etiqueta como bolsas).
- **Estratégia de fotos do seed (sem depender de scrapers/downloaders de Instagram):**
  - **Makes & Skincare:** buscar/baixar imagens reais dos produtos das **mesmas marcas observadas nos destaques** (ex.: Dermachem, Vivai, Dapop, Belle Angel, Sarah's Beauty, Griffty), salvas em `public/seed/` (ou enviadas ao Cloudinary quando configurado).
  - **Bolsas, Acessórios e Bijuterias:** usar fotos reais caso o usuário forneça na pasta do projeto (ex.: capturas/arquivos locais) **ou** imagens ilustrativas livres de direitos fiéis às peças observadas (ex.: bracelete dourado aço inox, bolsa tote com lenço, escova polvo, maxibrinco dourado) salvas em `public/seed/` até a dona subir as fotos oficiais pelo `/admin`.
  - **Compatibilidade de `image_url`:** o catálogo e eventuais regras de CSP devem aceitar tanto URLs `https://res.cloudinary.com/...` quanto caminhos locais `/seed/...` para os itens iniciais da prévia.

### Ambiente de Desenvolvimento, Credenciais e Modo Local
- **Variáveis de ambiente (nunca versionadas; `.dev.vars` e `.env` no `.gitignore`):**
  - `DATABASE_URL` — connection string do Neon Postgres (recomendado usar um *branch* `dev` separado do `main` de produção).
  - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — credenciais do Cloudinary.
  - `ADMIN_AUTH_SECRET` — segredo HMAC-SHA256 para assinar cookies de sessão do `/admin`.
  - `ADMIN_EMAIL` e `ADMIN_INITIAL_PASSWORD` — usadas exclusivamente no script de seed da conta admin inicial.
- **Execução local e testes sem bloqueio por chaves externas:**
  - Os testes automatizados da API (`vitest`) devem rodar **100% offline/isolados** (mockando a camada de repositório/DB ou usando substituto local, sem depender de conexão ao Neon ou Cloudinary reais).
  - Para desenvolvimento local (`wrangler pages dev`) e auditoria do Front-end no navegador: quando `CLOUDINARY_*` ainda não estiver preenchido em `.dev.vars`, a API em modo dev deve oferecer um fallback seguro (stub de upload local retornando imagem placeholder ou caminho em `public/seed/`) para não travar a verificação da tela de cadastro de produtos antes das chaves reais entrarem.

---

## 7. Divisão de Responsabilidades (Time Multi-Agentes + Front-end)

1. **Contratos & Schemas (`shared/`):** definição dos tipos e schemas Zod para catálogo, produtos, login e settings.
2. **Back-end & Banco (`db/`, `functions/api/`):** migrations Neon, script de seed, autenticação com Web Crypto API (PBKDF2 + HMAC cookie), CRUD de produtos, toggle de disponibilidade, settings, assinatura Cloudinary e testes automatizados das rotas/validações.
3. **Front-end (`src/`):** vitrine mobile-first fiel à identidade da Arretada, busca/filtros/tags, seleção de variação, sacolinha persistida e gerador de mensagem WhatsApp (com fallback de prévia), painel `/admin` responsivo para celular e auditoria visual/funcional completa em navegador real.

---

## 8. O que fica a critério dos executores (Left to the Builder)

- Estrutura exata de pastas dentro de `src/` e organização interna de componentes React/Tailwind.
- Escolha do roteador leve dentro de `functions/api/` (sugestão: `hono` com `hono/cloudflare-pages`) e biblioteca de testes (ex.: `vitest`).
- Estratégia exata de hash/sessão usando exclusivamente Web Crypto API compatível com Cloudflare Workers.
- Textos finais dos produtos de exemplo no seed (desde que coerentes com os itens e faixas de preço observados no `@arretadabijus`).
- Detalhes visuais de layout, animações, ícones e micro-interações no Front-end, respeitando a paleta e logo da loja.
