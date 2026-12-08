# Recuperação de senha com código por e-mail — desenho

## Objetivo

Ativar a recuperação de senha iniciada em `/recuperar-senha`: enviar um código temporário por SMTP, validá-lo e permitir que o usuário defina uma nova senha. O fluxo será de duas etapas: comprovar acesso ao e-mail e então redefinir a credencial.

## Abordagem

Usar SMTP com Nodemailer e configuração por variáveis de ambiente, sem credenciais no código. Persistir as solicitações numa outbox PostgreSQL e processá-las em segundo plano; guardar os desafios numa tabela separada. Isso evita que tempo de envio SMTP varie a resposta pública e mantém fila, expiração, uso único e contagem de tentativas corretos após reinícios e entre instâncias.

Alternativas consideradas:

- Desafio em memória: menos infraestrutura, mas reinícios e múltiplas instâncias invalidam ou contornam o estado.
- Token JWT assinado: evita uma tabela de desafios, mas dificulta revogação e uso único sem persistir estado.
- Desafio persistido no PostgreSQL com envio síncrono: garante validade e consumo atômico, mas o tempo de envio pode revelar se o endereço existe.
- Outbox persistente com worker e desafios PostgreSQL: exige fila e ciclo de vida do worker, mas retorna antes do envio e minimiza diferenças observáveis entre e-mails existentes e inexistentes; escolhido.

## Fluxo e interfaces

1. A página recebe o e-mail e chama `POST /api/auth/password-reset/request` com `{ "email": "..." }`.
2. O servidor normaliza o e-mail, calcula um HMAC do endereço, aplica limite por IP e cooldown por e-mail e grava uma solicitação na outbox para endereços existentes e inexistentes. A outbox guarda somente o HMAC e um `user_id` anulável, nunca o endereço em texto claro.
3. Após gravar a solicitação, a API responde `202` com a mesma mensagem genérica, exista ou não uma conta: `{ "message": "Se houver uma conta com este e-mail, você receberá um código em breve." }`. A resposta não espera o SMTP e não confirma entrega.
4. Um worker consulta a outbox em segundo plano. Para solicitação sem conta, marca o item como processado sem enviar e-mail. Para conta elegível, cria um código de 6 dígitos com gerador criptograficamente seguro, persiste somente seu HMAC com validade de 10 minutos e envia o e-mail por SMTP.
5. A página avança para a etapa de código e nova senha. O envio poderá ser repetido após 60 segundos; cada novo código invalida o anterior.
6. A página chama `POST /api/auth/password-reset/confirm` com `{ "email": "...", "code": "123456", "new_password": "..." }`. O backend valida expiração e até 5 tentativas, atualiza o hash da senha e consome o código em uma única transação.
7. Após sucesso, a API responde `200` com `{ "message": "Senha redefinida com sucesso." }`, sem emitir token de login. A página confirma a redefinição e oferece retorno ao login.

Desafios expirados, usados, incorretos, e-mails desconhecidos e solicitações dentro do cooldown não devem expor se a conta existe. Erros de validação retornam `400`; código inválido/expirado retorna `400` com `{ "error": "Código inválido ou expirado." }`; limite por IP retorna `429` com mensagem genérica. Se SMTP ou o segredo não estiverem configurados, a solicitação retorna `503` para todos os endereços, independentemente da existência da conta. Falhas de envio após a solicitação ser aceita não alteram a resposta `202`: o worker marca o job como falho, invalida qualquer desafio relacionado e emite log operacional estruturado e sanitizado, sem e-mail, código, senha, credenciais SMTP ou conteúdo sensível. O texto informa para tentar novamente após o cooldown caso o código não chegue.

## Componentes previstos

- Backend: configuração SMTP validada, transporte Nodemailer injetável para testes, serviço de recuperação, rotas públicas, migração PostgreSQL para desafios/outbox, worker concorrente seguro e ciclo de inicialização/desligamento, e documentação da configuração.
- Frontend: estado de etapas e chamadas à API na página de recuperação, com feedback acessível de envio, código inválido/expirado, erro de conexão e sucesso.
- Testes: endpoints e serviço com pool e mailer falsos; verificar e-mail desconhecido genérico, código de uso único, validade, limite de tentativas, cooldown, atualização de senha e falha do SMTP sem vazamento de dados.

## Segurança e operação

- Armazenar somente o HMAC do código, nunca o código em texto claro; usar segredo do servidor com separação de domínio para esse propósito.
- Para cooldown e deduplicação na outbox, calcular o hash do e-mail como `HMAC-SHA-256(PASSWORD_RESET_SECRET, UTF8("cronoracing:password-reset:email:v1\0" + normalizedEmail))`.
- Limitar por IP as solicitações de código a 5 por 15 minutos e as confirmações a 10 por 15 minutos; adicionalmente, limitar reenvios por HMAC de e-mail a 60 segundos com lock transacional por endereço. Invalidar códigos anteriores e consumir o código e atualizar a senha atomicamente.
- Processar jobs com `FOR UPDATE SKIP LOCKED` para múltiplas instâncias. Manter a atualização do job, criação/consumo do desafio e envio do SMTP no mesmo fluxo transacional; se o processo encerrar antes do commit, o job permanece pendente para ser retomado.
- Consultar a fila a cada segundo, processar no máximo 10 jobs por rodada, marcar envios concluídos, endereços inexistentes e falhas como estados terminais; uma falha SMTP é registrada e o usuário pode pedir novo código após o cooldown.
- Reutilizar a política de senha já aplicada no cadastro.
- Configurar SMTP por `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` e `SMTP_FROM`, mais uma chave dedicada `PASSWORD_RESET_SECRET` com pelo menos 32 caracteres, em ambiente local/deploy; nunca commitar valores secretos.
- Armazenar `HMAC-SHA-256(PASSWORD_RESET_SECRET, UTF8("cronoracing:password-reset:v1\0" + code))`; o prefixo de domínio é parte da mensagem assinada, antes do código. Nunca usar o segredo JWT padrão de desenvolvimento.
- Documentar que o envio real depende dessas variáveis. Quando SMTP ou a chave dedicada não estiverem configurados, registrar diagnóstico operacional sanitizado e retornar `503` igualmente para qualquer endereço.

## Validação

- Testes focados do backend confirmam respostas de enfileiramento com status/JSON idênticos para e-mail existente e inexistente, processamento concorrente da outbox, código incorreto/expirado/usado, cooldown e atualização da senha.
- Lint e testes do backend passam; build e lint do frontend passam.
- Com mailer falso, teste verifica o destinatário e que o código não aparece na resposta HTTP ou logs. A resposta HTTP não espera a chamada SMTP.
- Em execução configurada com SMTP de teste, solicitar código, recebê-lo, redefinir a senha e confirmar login com a nova senha.
