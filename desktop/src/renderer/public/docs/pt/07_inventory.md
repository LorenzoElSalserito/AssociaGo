# 7. Gestão de inventário

Abra **Inventário** a partir do grupo **Administração** da barra lateral. Aqui regista os bens e o equipamento da associação e os empréstimos aos sócios.

## 7.1 Lista de artigos

Para cada artigo, a tabela mostra:
- o nome e o código de inventário;
- a categoria;
- a quantidade;
- o estado.

**Procurar artigos...** filtra por nome. Clique numa linha ou em **Ver detalhes** para abrir a página de detalhe; as outras ações são **Editar** e **Eliminar**.

## 7.2 Adicionar um artigo

Prima **Adicionar artigo** e preencha:
- **Nome do artigo** (obrigatório) e **Código de inventário** (p. ex. INV-001).
- **Descrição**.
- **Categoria**: texto livre, é o utilizador que escolhe as categorias.
- **Quantidade** e **Local**.
- **Forma de aquisição**: Compra, Doação, Empréstimo ou Desconhecido.
- **Atribuído a**: opcional, escolha uma pessoa da associação na lista.
- **Valor atual** e **Anos de amortização**, opcionais.
- **Condição**: Novo, Bom, Razoável, Mau ou Avariado.
- **Estado**: Disponível, Em utilização, Emprestado, Perdido ou Abatido.
- **Notas**.

A condição e a situação são independentes: a primeira descreve o estado físico, a segunda onde o artigo está ou como é usado.

### Compra
Com **Compra**, aparecem **Preço de compra** e **Data de compra**. Na criação, se o preço for superior a zero, o AssociaGo regista automaticamente uma despesa em Finanças com esse montante e a data de compra (ou a data de hoje).

> A despesa só é criada quando adiciona o artigo: se mais tarde alterar o preço, o movimento não é atualizado.

### Valor e amortização
O valor atual é recalculado a partir do preço de compra: se o preço, a data de compra e os anos de amortização estiverem todos presentes, é subtraído um montante fixo por cada ano decorrido, até chegar a zero; caso contrário, é igual ao preço de compra.

> Um valor introduzido à mão em **Valor atual** não é mantido: na leitura, é substituído pelo valor calculado.

Prima **Criar** (ou **Atualizar** na edição).

## 7.3 Página de detalhe

No topo encontra o botão **Editar** e três indicadores: **Quantidade**, **Condição** e **Estado**. Por baixo aparecem o nome, a categoria e o local.

### Histórico de empréstimos
Prima **Registar empréstimo** e indique:
- **Selecionar sócio** (obrigatório);
- **Data do empréstimo** e **Data prevista de devolução**;
- **Estado no empréstimo**: Novo, Bom, Razoável, Mau ou Avariado;
- **Notas**.

A tabela mostra **ID do sócio**, **Data do empréstimo**, **Data de devolução** (ou a data prevista seguida de «(prevista)» até o artigo voltar) e o estado. Nos empréstimos em curso, prima **Devolver** e confirme: fica registada a data de hoje.

> Registar ou encerrar um empréstimo não altera o estado nem a quantidade do artigo: atualize-os à mão com **Editar**. O estado na devolução não é registado.
