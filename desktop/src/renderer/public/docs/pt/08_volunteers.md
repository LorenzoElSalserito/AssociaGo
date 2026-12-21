# 8. Gestão de voluntários

Abra **Voluntários** a partir do grupo **Pessoas** da barra lateral. Aqui atribui aos sócios a função de voluntário, regista os turnos e gere os reembolsos de despesas.

## 8.1 Lista de voluntários

Para cada voluntário, a tabela mostra:
- o nome e o email do sócio;
- as competências;
- as horas;
- o estado.

**Procurar voluntários...** filtra por nome. As ações em cada linha são **Ver detalhes**, **Editar** e **Eliminar**.

A coluna **Horas** soma as **Horas realizadas** de todos os turnos do voluntário; **Estado** mostra Ativo ou Inativo.

## 8.2 Adicionar um voluntário

Prima **Adicionar voluntário** e preencha:
- **Sócio** (obrigatório): escolha o sócio em **Selecione um sócio...**;
- **Competências**: texto livre, p. ex. Primeiros socorros, Logística, Comunicação;
- **Disponibilidade**: texto livre, p. ex. Fins de semana, Noites;
- **Estado**: Ativo ou Inativo;
- **Notas**.

Prima **Criar** (ou **Atualizar** na edição).

> Na edição, o sócio ligado não muda: para ligar um sócio diferente, crie um novo voluntário.

## 8.3 Página de detalhe

O cabeçalho mostra **Voluntário** com o respetivo número e o **ID do sócio**, além do botão **Editar**. Três caixas mostram **Estado**, **Competências** e **Disponibilidade**. Por baixo há dois separadores.

### Turnos
Prima **Adicionar turno** e preencha:
- **Hora de início** e **Hora de fim** (data e hora, obrigatórias);
- **Função**;
- **Evento (opcional)** ou **Atividade (opcional)**, para ligar o turno;
- **Horas realizadas** e **Valor por hora (€)**;
- **Estado**: Agendado, Concluído ou Falhado;
- **Descrição / Notas**.

Prima **Guardar turno**. A tabela mostra o início, o fim, a função, as horas e o estado; o ícone de edição reabre o turno.

> As horas realizadas não são calculadas a partir dos horários: introduza-as manualmente. O valor por hora é guardado, mas não é usado em nenhum resumo. Na edição, apenas os horários, a função, as horas e o estado são atualizados; o evento, a atividade, o valor por hora e as notas mantêm os valores originais. Os turnos não podem ser eliminados.

### Despesas (reembolsos de despesas)
Prima **Adicionar despesa** e indique **Data**, **Descrição** e **Montante (€)**, todos obrigatórios, e depois **Guardar despesa**. A despesa começa pendente de aprovação.

As ações dependem do estado da despesa:
- pendente: **Aprovar** ou **Rejeitar**;
- aprovada: **Marcar como pago**.

Quando marca uma despesa como paga, o AssociaGo regista automaticamente uma despesa em Finanças, com a data de hoje e a categoria Reimbursement, na associação com que iniciou sessão.

> As despesas não podem ser editadas nem eliminadas, e não é possível anexar comprovativos.
