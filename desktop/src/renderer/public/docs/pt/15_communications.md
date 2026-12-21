# 15. Comunicações

A página **Comunicações** (barra lateral, grupo **Governação**) serve para preparar e enviar emails aos sócios. Tem dois separadores: **Mensagens** e **Modelos**; junto a cada um, um contador mostra quantos elementos contém.

## 15.1 Modelos

No separador **Modelos**, prima **Novo modelo** e preencha:
- **Nome** (obrigatório; sem ele, o botão **Criar** fica desativado);
- **Assunto**;
- **Texto da mensagem**: a mensagem, escrita com os botões de formatação por cima do campo: título, negrito, itálico, lista com marcas e numerada, ligação (apenas endereços web ou de correio eletrónico) e limpar formatação. **Inserir campo** acrescenta `{{name}}` (nome próprio e apelido do destinatário) ou `{{associationName}}` (nome da associação) na posição do cursor; são preenchidos no envio. O texto colado chega sem formatação e, a partir do texto, Alt+F10 leva aos botões.

A tabela mostra **Nome do modelo** e **Assunto**. As ações em cada linha são editar (lápis e depois **Guardar**) e eliminar (caixote do lixo, com confirmação).

## 15.2 Criar uma mensagem

No separador **Mensagens**, prima **Nova mensagem**.
- **Aplicar modelo**: aparece apenas se existir pelo menos um modelo e apenas para mensagens novas. Copia o assunto e o corpo do modelo para a mensagem.
- **Assunto** (obrigatório).
- **Nome do remetente** e **Email do remetente**. O email passa a ser o remetente da mensagem; se o deixar vazio, é usado `noreply@associago.local`. O nome do remetente é guardado, mas não aparece no email.
- **Filtro de segmento**: campo de texto livre. Se contiver a palavra `active`, a mensagem vai apenas para os sócios com uma inscrição ativa; qualquer outro texto, ou um campo vazio, significa todos os sócios da associação com endereço de email.
- **Finalidade da mensagem**: **Institucional** (convocatórias, quotas, prazos e vida da associação) chega a todos os sócios; **Informativa ou promocional** (boletins e promoções) chega apenas a quem tem um consentimento válido para receber e-mails informativos (capítulo 2, Consentimentos). Uma mensagem nova começa como Institucional. Se mudar a finalidade ou o filtro de um rascunho, os destinatários são determinados de novo.
- **Texto da mensagem**, com o mesmo editor e os mesmos campos dos modelos.

Prima **Criar**. A mensagem começa no estado **Rascunho**.

A tabela das mensagens mostra **Assunto**, **Estado**, número de **Destinatários** e **Data** de criação. Só os rascunhos podem ser editados (lápis); o caixote do lixo elimina a mensagem depois de uma confirmação.

## 15.3 Destinatários e envio

Clique numa mensagem para abrir o respetivo detalhe. Para um rascunho:
1. prima **Determinar destinatários**: a aplicação constrói a lista a partir dos sócios da associação, com base no Filtro de segmento, e mostra quantos destinatários encontrou. Cada endereço de email aparece uma só vez; se premir de novo, a lista é reconstruída do zero. Numa mensagem informativa, quem não tem um consentimento válido fica na lista com o estado **Excluído: sem consentimento** e não recebe nada; o consentimento é verificado de novo no momento do envio. No fim de um e-mail informativo, a aplicação acrescenta uma linha que explica por que razão a pessoa o recebe e como deixar de o receber;
2. prima **Enviar** (ativo apenas depois de determinar os destinatários) e confirme.

O email é enviado como texto simples: o conteúdo escrito no editor é convertido mantendo os parágrafos e as quebras de linha, sem formatação. Antes de uma comunicação importante, experimente enviar uma para o seu próprio endereço.

## 15.4 Detalhe e estatísticas

No topo, quatro caixas: **Total de destinatários**, **Entregues**, **Falhados** e **Enviado em**. Por baixo, encontra o **Conteúdo da mensagem** e a tabela **Destinatários** com nome, email, estado (Pendente, Enviado, Falhado ou Excluído: sem consentimento) e hora de envio.

«Entregues» significa que o servidor de correio aceitou o email, não que este chegou à caixa de correio do sócio.

Quando o envio termina, a mensagem passa a **Enviado**; se nenhum email tiver sido aceite pelo servidor, passa a **Falhado**. Nos envios parciais, verifique a caixa **Falhados** e a coluna de estado dos destinatários.

## 15.5 Configurar o servidor de correio

Não existe nenhum ecrã na aplicação para o servidor de email: o seu administrador configura-o definindo estas variáveis de ambiente antes de iniciar o AssociaGo.

| Variável | Para que serve | Valor se estiver em falta |
|---|---|---|
| `SMTP_HOST` | endereço do servidor de correio de saída | `localhost` |
| `SMTP_PORT` | porta do servidor (normalmente 587 ou 25) | `25` |
| `SMTP_USER` | nome de utilizador da caixa de correio | vazio |
| `SMTP_PASSWORD` | palavra-passe da caixa de correio | vazio |
| `SMTP_AUTH` | `true` se o servidor exigir nome de utilizador e palavra-passe | `false` |
| `SMTP_TLS` | `true` para usar a ligação cifrada STARTTLS | `false` |

Sem estas definições, a aplicação procura um servidor de correio no próprio computador: quase nunca existe, por isso todos os emails acabam como **Falhado**.
