# Mirante Montanha do Juan — Gestão Integrada V12
Uma realização Estúdio Moryá.

A V12 mantém as 21 abas e o backup JSON da V11. Agora os sócios usam apenas o link do site e uma chave compartilhada da equipe, sem conta nem token GitHub. Depois da primeira publicação da base, cada edição válida é salva no navegador e enviada automaticamente ao repositório de dados em aproximadamente um segundo (mais o tempo da conexão). A base é carregada ao entrar, receber foco e a cada minuto quando não há edição pendente ou formulário aberto.

## A. Antes de atualizar
1. No site V11, exporte o backup JSON atualizado para não perder registros.
2. Na raiz do repositório público do site, substitua index.html e adicione config.js e sync-client.js deste pacote. Não publique o backup JSON de clientes.
3. O site continua funcionando localmente enquanto o servidor não está configurado. Os PINs de interface 2501 e 0000 permanecem iguais.

## B. Configuração única pelo responsável
Não é necessário instalar programas. Use o painel web do Cloudflare Workers como ponte entre o navegador e o GitHub. O responsável precisa de uma conta Cloudflare e GitHub; os sócios não precisam de nenhuma dessas contas.

### 1. Prepare o GitHub
- Crie ou reutilize um repositório **privado**, separado do repositório do site, com GitHub Pages desativado. Inicialize a branch com um README.
- Em https://github.com/settings/personal-access-tokens/new crie um token fine-grained limitado exclusivamente ao repositório de dados (Contents: Read and write). Escolha um prazo e lembre-se de renovar.
- Não cole o token no HTML, config.js, WhatsApp ou repositório. Se já o publicou, revogue-o e gere outro.

### 2. Crie o Worker
- Acesse https://dash.cloudflare.com/ → Workers & Pages → Create application → Worker. Crie um Worker (por exemplo, mirante-sync).
- No editor do Worker, substitua o código inicial pelo conteúdo de worker.mjs deste pacote e faça Deploy.
- Em Worker → Settings → Variables and Secrets, adicione os campos abaixo e faça Deploy. Os dois primeiros devem ser do tipo **Secret**, não Text.

| Nome | Tipo | Valor |
|---|---|---|
| GITHUB_TOKEN | Secret | Token fine-grained do responsável |
| TEAM_KEY | Secret | Chave forte aleatória compartilhada só com os sócios, pelo menos 16 caracteres (ideal 24 ou mais) |
| GITHUB_OWNER | Text | Usuário ou organização que possui o repositório privado |
| GITHUB_REPO | Text | Nome do repositório privado, sem URL |
| GITHUB_BRANCH | Text | main (ou branch criada) |
| SITE_ORIGIN | Text | Origem exata do site, ex.: https://seuusuario.github.io (SEM /nomedorepositorio, sem barra final) |

Se estiver usando domínio próprio, SITE_ORIGIN deve ser a origem desse domínio (https://...). Copie o endereço HTTPS do Worker, por exemplo https://mirante-sync.sua-conta.workers.dev. A raiz do Worker pode exibir rota inexistente, pois somente /sync está habilitada.

### 3. Configure o link do site
No arquivo config.js, preencha a URL pública do Worker:
```js
window.MIRANTE_SYNC_URL = "https://mirante-sync.sua-conta.workers.dev";
```
Não adicione /sync ao endereço. Envie config.js atualizado ao repositório do site. Apenas index.html, config.js e sync-client.js são necessários no GitHub Pages. O worker.mjs é código do servidor, não precisa ficar no repositório do site.

### 4. Primeira publicação
- Abra o site atualizado. Se necessário, importe o backup atual exportado da V11 antes de configurar a conexão.
- Clique em Salvamento online, digite a TEAM_KEY e marque “Lembrar neste aparelho de confiança” se desejar.
- Se a base online está vazia, clique em Salvar online agora para publicar os dados iniciais. O sistema não publica automaticamente uma base vazia na primeira conexão.
- O servidor cria mirante-dados.json no repositório privado. É JSON normal, sem criptografia adicional de aplicação.
- Se já havia backup V11 criptografado (mirante-dados.enc.json), recupere-o na V11 e exporte JSON, depois importe na V12. O V12 não substitui o arquivo criptografado antigo.
- Em outro aparelho, abra o mesmo link, informe a chave da equipe uma única vez (se marcar lembrar) e confira a base.

## Uso diário
- As alterações são salvas localmente imediatamente. O painel mostra “Salvando online”, “Salvo online” ou alterações pendentes.
- Não feche o navegador antes de ver a confirmação online.
- Se não houver conexão, os registros permanecem locais; a sincronização tenta novamente periodicamente quando conectada.
- Para atualizar manualmente: Salvamento online → Carregar versão online. Essa opção substitui a base local; exporte um backup previamente.
- Se outra pessoa salvou antes, o sistema impede sobrescrever a revisão. Exporte o backup local, carregue a última versão e refaça as alterações que não foram enviadas. Não há mesclagem automática.
- Desconectar remove a chave do navegador, mas mantém o cache local. Em aparelhos públicos não marque “Lembrar”.

## Limites e segurança
- O GitHub Pages por si só não consegue efetuar gravações remotas sem credencial. O Worker centraliza a credencial.
- O arquivo JSON tem limite de 4 MB nesta implementação, incluindo recibos. O navegador também tem limites de armazenamento; exporte backups regularmente.
- O token é armazenado como secret no Worker e jamais entregue ao navegador. A chave da equipe é necessária para ler e salvar. O JSON fica legível no repositório privado aos colaboradores autorizados. Não há criptografia adicional do JSON.
- Os PINs antigos continuam sendo bloqueios de interface, não permissões verificadas pelo servidor. Qualquer pessoa com a chave de equipe pode ler e modificar toda a base via API. Não use esta versão como sistema de controle granular de acessos; a chave deve ficar somente com sócios confiáveis. Nomes de hóspedes e recibos também podem conter informações pessoais.
- O repositório mantém o histórico de commits. Revogue/renove token e chave se vazarem. O Worker e GitHub têm limites de uso; consulte os planos e quotas vigentes.
- Testes simulados com dois navegadores validaram importação, primeiro envio, leitura, salvamento, bloqueio de conflito e recuperação. A conta Cloudflare, o Worker real e o repositório do usuário não foram configurados ou testados nesta entrega.

Documentação:
- https://developers.cloudflare.com/workers/configuration/secrets/
- https://docs.github.com/en/rest/repos/contents
- https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens
