# 9. Códigos de desconto e descontos

Os códigos de desconto aplicam-se a atividades e eventos. Gere-os a partir do item **Códigos de desconto** no grupo **Administração** da barra lateral.

Na página de uma atividade ou de um evento, o botão **Códigos de desconto aplicáveis** abre a lista dos códigos de desconto que se aplicam a essa atividade ou evento (ativos ou não: ver a coluna **Estado**); **Mostrar todos os códigos de desconto** volta à lista completa.

## 9.1 Lista de códigos de desconto

Para cada código de desconto, a tabela mostra:
- **Código**;
- **Desconto**: percentagem ou montante em euros, com o montante mínimo, se definido;
- **Validade**: data de início e de fim (∞ se não caducar);
- **Utilizações**: inscrições guardadas com o código de desconto face ao máximo permitido (∞ se ilimitado);
- **Estado**: **Ativo** ou **Inativo**.

As ações em cada linha são **Editar** e **Eliminar**.

## 9.2 Criar um código de desconto

Prima **Adicionar código de desconto** e preencha:
- **Código de desconto** (obrigatório), p. ex. VERAO2026.
- **Descrição**.
- **Tipo de desconto**: Percentagem ou Montante fixo.
- **Valor do desconto** (obrigatório).
- **Data de início** (hoje, por predefinição) e **Data de fim**.
- **Utilizações máximas (0 para ilimitadas)**.
- **Montante mínimo**.
- **Atividades abrangidas** e **Eventos abrangidos**: seleção múltipla. Se escolher pelo menos uma atividade ou um evento, o código de desconto aplica-se apenas aos escolhidos; deixe ambas as listas vazias para que seja válido em todo o lado.
- **Ativo**.

Prima **Guardar código de desconto**.

## 9.3 Utilização

O código é introduzido no campo **Código de desconto** do formulário **Adicionar participante**, tanto nas atividades como nos eventos (sócios e convidados). Maiúsculas e minúsculas são indiferentes. Prima **Aplicar** para ver o preço, o desconto e o **montante a pagar** antes de guardar.

O preço de partida é:
- nas atividades, o custo da atividade;
- nos eventos, o preço para sócios no caso dos sócios e o preço para não sócios no caso dos convidados.

Um desconto percentual é arredondado ao cêntimo; um desconto fixo nunca ultrapassa o preço, por isso o montante a pagar nunca desce abaixo de zero.

O código de desconto é recusado, com uma mensagem, se:
- o código não existir na associação;
- não estiver **Ativo**;
- a data de hoje for anterior à **Data de início** ou posterior à **Data de fim** (a data de fim está incluída);
- tiver atingido as **Utilizações máximas** (0 = ilimitadas);
- o preço for inferior ao **Montante mínimo**;
- não se aplicar à atividade ou ao evento escolhido (ver 9.2).

Ao guardar, o programa volta a verificar o código de desconto: se entretanto deixou de ser válido, a inscrição não é guardada. Se for válido, o participante mantém o código de desconto, o desconto e o montante a pagar, e **Utilizações** aumenta 1. O código de desconto aparece como etiqueta na tabela de participantes e a **Receita** usa o montante com desconto.

> Remover um participante **não** devolve a utilização: o contador conta os códigos de desconto utilizados, incluindo em inscrições eliminadas mais tarde. Se for necessário, aumente as **Utilizações máximas** a partir do formulário de edição.
