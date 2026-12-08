# Recuperação de senha com código por e-mail — desenho

## Objetivo

Ativar a recuperação de senha iniciada em `/recuperar-senha`: enviar um código temporário por SMTP, validá-lo e permitir que o usuário defina uma nova senha. O fluxo será de duas etapas: comprovar acesso ao e-mail e então redefinir a credencial.

## Abordagem

Usar SMTP com Nodemailer e configuração por variáveis de ambiente, sem credenciais no código. Persistir os desafios no PostgreSQL em uma tabela própria, em vez de mantê-los somente em memória; assim, expiração, uso único e contagem de tentativas continuam corretos após reinícios e entre instâncias.

Alternativas consideradas:

- Desafio em memória: menos infraestrutura, mas reinícios e múltiplas instâncias invalidam ou contornam o estado.
- Token JWT assinado: evita uma tabela de desafios, mas dificulta revogação e uso único sem persistir estado.
- Desafio persistido no PostgreSQL: adiciona uma migração, mas garante validade, tentativas e consumo atômico; escolhido.

## Fluxo e interfaces

1. A página recebe o e-mail e chama `POST /api/auth/password-reset/request` com `{ "email": "..." }`.
2. O servidor normaliza o e-mail, aplica limite por IP e cooldown por e-mail. Para e-mail válido e serviço configurado, responde `202` com a mesma mensagem genérica, exista ou não uma conta: `{ "message": "Se houver uma conta com este e-mail, você receberá um código em breve." }`. A mensagem não confirma entrega.
3. Para uma conta elegível, o servidor cria um código numérico de 6 dígitos com gerador criptograficamente seguro, persiste somente o hash com validade de 10 minutos e o envia por SMTP.
4. A página avança para a etapa de código e nova senha. O envio poderá ser repetido após 60 segundos; cada novo código invalida o anterior.
5. A página chama `POST /api/auth/password-reset/confirm` com `{ "email": "...", "code": "123456", "new_password": "..." }`. O backend valida expiração e até 5 tentativas, atualiza o hash da senha e consome o código em uma única transação.
6. Após sucesso, a API responde `200` com `{ "message": "Senha redefinida com sucesso." }`, sem emitir token de login. A página confirma a redefinição e oferece retorno ao login.

Desafios expirados, usados, incorretos, e-mails desconhecidos e solicitações dentro do cooldown não devem expor se a conta existe. Erros de validação retornam `400`; código inválido/expirado retorna `400` com `{ "error": "Código inválido ou expirado." }`; limite por IP retorna `429` com mensagem genérica. Se o SMTP não estiver configurado, a solicitação retorna `503` para todos os endereços, independentemente da existência da conta. Falhas de envio após a solicitação ser aceita não alteram a resposta `202`: o desafio é invalidado e o servidor emite log operacional estruturado e sanitizado, sem e-mail, código, senha, credenciais SMTP ou conteúdo sensível. O texto informa para tentar novamente após o cooldown caso o código não chegue.

## Componentes previstos

- Backend: configuração SMTP validada, transporte Nodemailer injetável para testes, serviço de recuperação, rotas públicas, migração PostgreSQL e documentação da configuração.
- Frontend: estado de etapas e chamadas à API na página de recuperação, com feedback acessível de envio, código inválido/expirado, erro de conexão e sucesso.
- Testes: endpoints e serviço com pool e mailer falsos; verificar e-mail desconhecido genérico, código de uso único, validade, limite de tentativas, cooldown, atualização de senha e falha do SMTP sem vazamento de dados.

## Segurança e operação

- Armazenar somente o HMAC do código, nunca o código em texto claro; usar segredo do servidor com separação de domínio para esse propósito.
- Limitar por IP as solicitações de código a 5 por 15 minutos e as confirmações a 10 por 15 minutos; adicionalmente, limitar reenvios por e-mail a 60 segundos. Invalidar códigos anteriores e consumir o código e atualizar a senha atomicamente.
- Reutilizar a política de senha já aplicada no cadastro.
- Configurar SMTP por `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` e `SMTP_FROM`, mais uma chave dedicada `PASSWORD_RESET_SECRET` com pelo menos 32 caracteres, em ambiente local/deploy; nunca commitar valores secretos.
- Armazenar `HMAC-SHA-256(PASSWORD_RESET_SECRET, UTF8("cronoracing:password-reset:v1\0" + code))`; o prefixo de domínio é parte da mensagem assinada, antes do código. Nunca usar o segredo JWT padrão de desenvolvimento.
- Documentar que o envio real depende dessas variáveis. Quando SMTP ou a chave dedicada não estiverem configurados, registrar diagnóstico operacional sanitizado e retornar `503` igualmente para qualquer endereço.

## Validação

- Testes focados do backend confirmam respostas genéricas para e-mail existente e inexistente, código incorreto/expirado/usado, cooldown e atualização da senha.
- Lint e testes do backend passam; build e lint do frontend passam.
- Com mailer falso, teste verifica o destinatário e que o código não aparece na resposta HTTP ou logs.
- Em execução configurada com SMTP de teste, solicitar código, recebê-lo, redefinir a senha e confirmar login com a nova senha.
