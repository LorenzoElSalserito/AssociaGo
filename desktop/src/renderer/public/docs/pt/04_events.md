# 4. Gestão de eventos

A página **Eventos** reúne festas, reuniões, angariações de fundos e conferências. O botão **Códigos de desconto** no topo abre os códigos de desconto (ver o capítulo 9).

## 4.1 Lista de eventos

Para cada evento, a tabela mostra:
- o título;
- a data;
- o local;
- o estado.

**Procurar eventos...** filtra a lista. Cada linha tem as ações **Ver detalhes**, **Editar** e **Eliminar**.

## 4.2 Criar um evento

Prima **Adicionar evento** e preencha:
- **Nome do evento** e **Tipo**, ambos obrigatórios. Os tipos são Reunião / Assembleia, Festa, Angariação de fundos, Congresso, Conferência, Outro.
- **Estado**: Planeado, Confirmado, Em curso, Concluído ou Cancelado. Os eventos cancelados não aparecem entre os próximos eventos do Painel.
- **Data de início** (obrigatória), **Hora de início**, **Data de fim**, **Hora de fim**.
- **Local**, **Morada** e **Descrição**.
- **Preço para sócios** e **Preço para não sócios**.
- **Máximo de participantes**. Se o deixar vazio, os lugares são ilimitados.
- As opções **Evento público**, **Exigir inscrição** e **Gerar fatura**.

## 4.3 Página de detalhe

### Indicadores
- **Inscritos**: número de inscritos, excluindo os cancelados e a lista de espera.
- **Presentes**: número de participantes que registaram a entrada.
- **Taxa de presença**: presentes a dividir por inscritos.
- **Receita**: soma dos pagamentos registados; para quem estiver marcado como Pago sem montante registado, conta a quota devida, já com o desconto aplicado.

### Participantes
**Adicionar participante** oferece dois **tipos de participante**:
- **Sócio**: escolhido a partir da lista de sócios.
- **Convidado (externo)**: introduz o nome e o email.

A quota devida é o **Preço para sócios** para os sócios e o **Preço para não sócios** para os convidados. O campo opcional **Código de desconto** aplica um desconto (ver 9.3); a tabela mostra a quota devida e, se tiver sido usado, o código de desconto com o respetivo desconto.

Para cada participante, a tabela mostra o estado, a presença e o pagamento, com a ação de remover. O campo **Procurar participante por nome ou email** filtra as linhas: útil à entrada com listas longas.

Em cada linha:
- **Registar entrada**: marca o participante como presente e regista a hora de chegada, mostrada por baixo do botão. O botão passa a **Presente**; prima-o de novo para anular a entrada. Os participantes cuja inscrição foi cancelada não podem registar a entrada.
- **Estado do pagamento**: no menu da linha, escolha Pendente, Pago, Dispensado ou Reembolsado. A alteração é guardada de imediato.

Depois de cada ação, os indicadores no topo atualizam-se.

### Certificados
Escolha um modelo e prima **Emitir em lote**: cada participante inscrito como sócio recebe um certificado. Os convidados externos não recebem certificados nominativos.

### Importação CSV
Aqui importa participantes a partir de um ficheiro CSV. O fluxo (pré-visualização e depois confirmação) é o mesmo das atividades: ver o capítulo 3.
