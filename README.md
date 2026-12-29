# Mirante Montanha do Juan — Gestão Integrada V11

Aplicativo estático e independente, com 21 abas, reservas, despesas, ganhos, repasses, reembolsos e controles operacionais. Uma realização Estúdio Moryá.

## 1. Publicar no GitHub Pages
1. Crie um repositório para o **site** (por exemplo, `mirante-financeiro`).
2. Descompacte o ZIP. Envie os arquivos que estão na raiz dele, incluindo `index.html`, para a raiz do repositório na branch `main`. Não é necessário instalar dependências.
3. No GitHub, abra **Settings → Pages → Build and deployment → Source: Deploy from a branch**, escolha `main` e `/(root)` e salve.
4. Abra o endereço HTTPS mostrado em Pages. O site funciona também sem conexão para edições locais após ser carregado, mas não foi configurado como PWA offline.
5. Em **Opções de salvamento → Importar backup JSON**, importe o backup atual exportado da versão anterior. Se você ainda não tiver registros novos, use o arquivo PRIVADO de dados iniciais fornecido separadamente no chat. Não envie esse arquivo ao repositório do site.

Documentação oficial: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## 2. Salvamento local
Cada edição salva automaticamente no armazenamento do navegador. O endereço do GitHub Pages tem seu próprio armazenamento; os registros da versão HTML local não aparecem automaticamente no novo endereço. Use o backup JSON para transferir os dados. O backup inclui recibos e todos os registros. O armazenamento local tem limites, especialmente para muitos recibos ou arquivos grandes.

## 3. Salvamento opcional no GitHub (cópia compartilhável)
O site e o banco de dados devem ficar em **dois repositórios diferentes**. O repositório do site contém somente código; o repositório dos dados deve ser **privado** e não pode ter GitHub Pages habilitado.

1. Crie um repositório privado, por exemplo `mirante-dados`. Marque “Add a README file” para inicializar a branch `main`.
2. Nas configurações da sua conta GitHub, abra **Developer settings → Personal access tokens → Fine-grained tokens**. Crie um token com prazo de validade e acesso **somente** ao repositório privado de dados. Em Repository permissions, escolha **Contents: Read and write**. A permissão de metadata é usada para verificar a privacidade do repositório. Não conceda acesso à conta ou aos demais repositórios. Não envie o token a ninguém.
3. No site, abra **Opções de salvamento → Salvar / carregar no GitHub**. Use a senha ADM para editar. Informe seu usuário, o repositório privado e a branch, cole seu token e crie uma frase longa de criptografia (mínimo 12 caracteres). Guarde essa frase em um gerenciador de senhas; sem ela, não é possível recuperar a cópia remota. Não use as senhas curtas do aplicativo como frase de criptografia.
4. Clique em **Conectar**. Se ainda não existir backup remoto, clique em **Salvar no GitHub**. A cópia fica no arquivo `mirante-dados.enc.json` no repositório privado, criptografada com AES-256-GCM e chave derivada por PBKDF2-SHA256 (600.000 iterações, salt e IV aleatórios).
5. Em outro dispositivo, acesse o mesmo site e conecte usando um token autorizado e a mesma frase. Faça um backup local caso existam alterações e clique em **Carregar do GitHub**. Isso substitui os registros locais pela cópia remota; depois edite e salve no GitHub.
6. Ao reabrir ou bloquear o acesso, conecte novamente: o token e a frase não são gravados no armazenamento, no ZIP nem no backup. Use **Desconectar** ao terminar.

O envio remoto é manual (não é uma colaboração simultânea). A edição local continua automática; clique em Salvar no GitHub para publicar a cópia de dados. Quando há divergência de versão, o envio é bloqueado; exporte primeiro os dados locais e carregue a última versão. Não há mesclagem automática. Não edite simultaneamente em vários dispositivos sem combinar os repasses.

GitHub mantém o histórico de commits; as cópias remotas são criptografadas, mas preserve o repositório privado. O limite implementado de arquivo criptografado é 12 MB; o limite do armazenamento local pode ser menor. A conexão requer HTTPS e internet. O aplicativo verifica que o repositório de dados é privado e não possui Pages. O token só é enviado ao domínio oficial api.github.com nas operações solicitadas.

Documentação da API:
- https://docs.github.com/en/rest/repos/contents
- https://docs.github.com/en/rest/git/blobs
- https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/creating-a-personal-access-token

## 4. Segurança e privacidade
- Os PINs 0000 (reservas) e 2501 (administração) são bloqueios de interface, não autenticação de servidor. O código de um site estático é visível; não servem como controle de acesso a uma base compartilhada.
- O ZIP não contém registros financeiros reais nem hóspedes cadastrados. Importe-os localmente, de forma privada.
- Dados locais e backups JSON baixados não são criptografados. Guarde-os em local seguro; não os envie ao repositório público.
- A criptografia protege as cópias remotas, mas não transforma o aplicativo estático em sistema multiusuário com permissões individuais. Só opere em um navegador e dispositivo confiáveis.
- Nunca publique um token ou a frase de criptografia. Se um token for divulgado, revogue-o imediatamente no GitHub.
- Testes locais simulados validaram o salvamento, recuperação, criptografia, conflito e recusa de repositório público. Não houve um teste real com sua conta nem publicação do site.
