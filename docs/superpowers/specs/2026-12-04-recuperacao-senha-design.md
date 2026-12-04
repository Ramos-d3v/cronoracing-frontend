# Recuperação de senha — desenho

## Objetivo

Adicionar uma página de entrada para recuperação de senha, preparando a experiência para uma futura verificação em duas etapas por e-mail. Esta entrega cobre somente a interface: não envia códigos, não verifica identidade e não altera senhas.

## Experiência

- Disponibilizar a rota `/recuperar-senha`, acessível sem autenticação.
- Reutilizar o `AuthLayout` e os padrões visuais já adotados nas páginas de login e cadastro.
- Exibir um campo obrigatório de e-mail e uma ação para iniciar a recuperação.
- Incluir no login o link “Esqueceu a senha?” para essa rota.
- Deixar explícito na página que o envio e a verificação por e-mail ainda não estão ativos.
- Validar o formato do e-mail no navegador, sem apresentar mensagens que afirmem que um código foi enviado ou que a senha foi alterada.
- Oferecer um caminho de retorno ao login.

## Limites e segurança

Esta versão é somente frontend. Não será criada uma verificação simulada, endpoint, armazenamento de código, integração com provedor de e-mail ou alteração no backend. A autenticação em duas etapas real deverá ser implementada em uma entrega posterior, com códigos de uso único, validade limitada, limites de tentativas e respostas que não revelem se um e-mail está cadastrado.

## Validação

- A rota abre diretamente e a partir do link no login.
- Campo e links mantêm o padrão visual responsivo das páginas de autenticação.
- A validação nativa rejeita um e-mail malformado.
- A página comunica claramente que a recuperação ainda não é funcional.
- Build e lint do frontend passam.
